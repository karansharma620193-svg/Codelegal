import { z } from "zod";
import { currentUser } from "@/lib/auth";
import { problemAccess } from "@/lib/access";
import { col, nextId, noId } from "@/lib/db";
import { executor, judge, normalize } from "@/lib/judge";
import { LANG_IDS, type Lang } from "@/lib/languages";
import { JudgeBusy } from "@/lib/onlinecompiler";
import { allow } from "@/lib/ratelimit";

const Body = z.object({
  mode: z.enum(["run", "submit"]),
  problemId: z.number().int().positive().optional(),
  language: z.enum(LANG_IDS as [Lang, ...Lang[]]),
  code: z.string().min(1).max(50_000),
  input: z.string().max(20_000).optional(),
});
const fail = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return fail("Sign in to run code.", 401);
  // browsers send Origin on POST; refuse other sites
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.headers.get("host")) return fail("Bad origin.", 403);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Invalid request. Code must be under 50,000 characters.", 400);
  const { mode, problemId, language, code, input } = parsed.data;
  if (!allow(`judge:${user.id}`, 12, 60_000)) return fail("Too many runs. Wait a minute.", 429);

  let problem, contestId: number | null = null;
  if (problemId) {
    problem = await col("problems").findOne<any>({ id: problemId }, noId);
    if (!problem) return fail("Problem not found.", 404);
    const access = await problemAccess(problem, user);
    if (!access.ok) return fail(access.reason === "premium" ? "This problem needs OA Premium." : "Problem not found.", 403);
    contestId = access.contestId;
  }
  try {
    const limit = problem?.time_limit_ms ?? 3000;
    if (mode === "submit") {
      if (!problem) return fail("Nothing to submit.", 400);
      const tests: { input: string; expected: string }[] = [...problem.tests].sort((a, b) => Number(b.sample) - Number(a.sample));
      // stamp when the code arrived, so a slow judge never pushes a solve past the contest end
      const receivedAt = new Date();
      const r = await judge(language, code, tests, limit);
      await col("submissions").insertOne({
        id: await nextId("submissions"), user_id: user.id, problem_id: problem.id, contest_id: contestId, language, code,
        verdict: r.verdict, passed: r.passed, total: r.total, runtime_ms: r.runtimeMs, created_at: receivedAt });
      // hidden test details never leave the server; compile errors are safe to show
      return Response.json({ ...r, error: r.verdict === "Compile Error" ? r.error : "" });
    }
    const samples: { input: string; expected?: string }[] =
      input !== undefined || !problem ? [{ input: input ?? "" }]
      : problem.tests.filter((t: { sample: boolean }) => t.sample);
    const runs = await executor(language, code, limit)(samples.map((s) => s.input), () => false);
    return Response.json({
      results: runs.map((r, i) => {
        const expected = samples[i].expected;
        return { ...r, expected, ok: expected === undefined ? undefined : r.status === "ok" && normalize(r.stdout) === normalize(expected) };
      }),
    });
  } catch (e) {
    console.error("judge failed", e);
    if (e instanceof JudgeBusy) return fail("The judge is busy. Wait a minute and try again.", 429);
    return fail("The code judge is unavailable right now. Please try again.", 503);
  }
}