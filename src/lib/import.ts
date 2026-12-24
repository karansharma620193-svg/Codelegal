import { z } from "zod";
import type { ClientSession } from "mongodb";
import { col, isDuplicate, nextId, tx } from "./db";

export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

const Test = z.object({ input: z.string(), expected: z.string(), sample: z.boolean().default(false) });
export const Problem = z.object({
  number: z.number().int().positive().max(1_000_000).optional(),
  slug: z.string().regex(/^[a-z0-9-]{1,80}$/, "slug: lowercase letters, numbers and dashes").optional(),
  title: z.string().trim().min(1).max(150),
  difficulty: z.enum(["Easy", "Medium", "Hard"]),
  tags: z.array(z.string().trim().min(1)).default([]),
  companies: z.array(z.string().trim().min(1)).default([]),
  source: z.string().default("Added by Code Legal"),
  statement: z.string().min(1),
  editorial: z.string().default(""),
  timeLimitMs: z.number().int().min(500).max(15000).default(3000),
  published: z.boolean().default(true),
  tests: z.array(Test).min(1, "at least one test case is needed").max(100),
});
export type ProblemInput = z.input<typeof Problem>;

/** Writes one problem. Test cases live inside the problem document. */
export async function saveProblem(session: ClientSession, input: z.output<typeof Problem>, id?: number) {
  const problems = col("problems");
  const slug = input.slug || slugify(input.title);
  if (!slug) throw new Error(`"${input.title}": add a slug`);
  const old = id ? await problems.findOne({ id }, { session }) : null;
  const number = input.number ?? old?.number ??
    ((await problems.findOne({}, { session, sort: { number: -1 } }))?.number ?? 0) + 1;
  const { timeLimitMs, ...rest } = input;
  const doc = { ...rest, number, slug, time_limit_ms: timeLimitMs };
  if (old) {
    await problems.updateOne({ id }, { $set: doc }, { session });
    return id!;
  }
  const newId = await nextId("problems");
  await problems.insertOne({ ...doc, id: newId, created_at: new Date() }, { session });
  return newId;
}

/** All or nothing: one bad row rejects the whole file, with its position. */
export async function importProblems(json: string) {
  let data: unknown;
  try { data = JSON.parse(json); } catch { throw new Error("That is not valid JSON."); }
  if (!Array.isArray(data) || !data.length) throw new Error("Expected a JSON array of problems.");
  const parsed = data.map((row, i) => {
    const r = Problem.safeParse(row);
    if (!r.success) throw new Error(`Problem ${i + 1}: ${r.error.issues[0].path.join(".")} ${r.error.issues[0].message}`);
    return r.data;
  });
  await tx(async (session) => {
    // an existing slug is updated in place and keeps its number unless the file says otherwise
    for (const [i, p] of parsed.entries()) {
      try {
        const old = await col("problems").findOne({ slug: p.slug || slugify(p.title) }, { session });
        await saveProblem(session, p, old?.id);
      } catch (e) {
        // MongoDB's own retry signals must pass through untouched
        if ((e as { errorLabels?: string[] }).errorLabels?.length) throw e;
        throw new Error(`Problem ${i + 1}: ${isDuplicate(e) ? "number or slug is already used" : (e as Error).message}`);
      }
    }
  });
  return parsed.length;
}
