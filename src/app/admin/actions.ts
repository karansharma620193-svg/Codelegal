"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { grant } from "@/lib/billing";
import { col, isDuplicate, nextId, tx } from "@/lib/db";
import { importProblems, Problem, saveProblem, slugify } from "@/lib/import";
import { isPlan } from "@/lib/plans";

// Every action calls requireAdmin itself: actions are public endpoints.
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const list = (f: FormData, k: string) => str(f, k).split(",").map((s) => s.trim()).filter(Boolean);
const link = z.union([z.literal(""), z.url({ protocol: /^https?$/ })]);

async function run(path: string, work: () => Promise<string>) {
  await requireAdmin();
  let query: string;
  try {
    query = `ok=${encodeURIComponent(await work())}`;
  } catch (e) {
    const x = e as { message: string; issues?: { path: string[]; message: string }[] };
    const msg = x.issues ? `${x.issues[0].path.join(".")} ${x.issues[0].message}`
      : isDuplicate(e) ? "That number or slug is already used." : x.message;
    query = `error=${encodeURIComponent(msg.slice(0, 300))}`;
  }
  revalidatePath("/", "layout");
  redirect(`${path}?${query}`);
}

export async function importAction(f: FormData) {
  await run("/admin/problems", async () => {
    const file = f.get("file");
    const text = file instanceof File && file.size ? await file.text() : str(f, "json");
    return `Imported ${await importProblems(text)} problems.`;
  });
}

export async function saveProblemAction(f: FormData) {
  const id = Number(f.get("id")) || undefined;
  await run("/admin/problems", async () => {
    let tests: unknown;
    try { tests = JSON.parse(str(f, "tests")); } catch { throw new Error("Test cases are not valid JSON."); }
    const data = Problem.parse({
      number: Number(f.get("number")) || undefined, slug: str(f, "slug") || undefined, title: str(f, "title"),
      difficulty: str(f, "difficulty"), tags: list(f, "tags"), companies: list(f, "companies"),
      source: str(f, "source"), statement: str(f, "statement"), editorial: str(f, "editorial"),
      timeLimitMs: Number(f.get("timeLimitMs")) || 3000, published: f.get("published") === "on", tests,
    });
    await tx((s) => saveProblem(s, data, id));
    return "Problem saved.";
  });
}

const TABLES = { problems: "problems", contests: "contests", jobs: "jobs", projects: "projects" } as const;
/** MongoDB has no cascading deletes, so related documents are removed here. */
async function remove(kind: keyof typeof TABLES, id: number) {
  await tx(async (session) => {
    const o = { session };
    await col(kind).deleteOne({ id }, o);
    if (kind === "problems") {
      for (const name of ["submissions", "userProblems", "comments"] as const) await col(name).deleteMany({ problem_id: id }, o);
      await col("contests").updateMany({}, { $pull: { problems: { problemId: id } } as any }, o);
    }
    if (kind === "contests") {
      await col("entries").deleteMany({ contest_id: id }, o);
      await col("submissions").updateMany({ contest_id: id }, { $set: { contest_id: null } }, o);
    }
    if (kind === "jobs") await col("applications").deleteMany({ job_id: id }, o);
  });
}
export async function removeAction(f: FormData) {
  const kind = str(f, "kind") as keyof typeof TABLES;
  if (!Object.hasOwn(TABLES, kind)) redirect("/admin");
  await run(`/admin/${kind}`, async () => {
    if (f.get("confirm") !== "on") throw new Error("Tick the box to confirm the delete.");
    await remove(TABLES[kind], Number(f.get("id")));
    return "Deleted.";
  });
}

export async function saveContestAction(f: FormData) {
  await run("/admin/contests", async () => {
    // datetime-local has no zone; the dashboard is in IST
    const start = new Date(str(f, "starts") + ":00+05:30"), end = new Date(str(f, "ends") + ":00+05:30");
    if (!(end > start)) throw new Error("The end must be after the start.");
    const numbers = list(f, "problems").map(Number);
    const title = str(f, "title");
    if (!title || !numbers.length) throw new Error("Add a title and at least one problem number.");
    const found = await col("problems").find({ number: { $in: numbers } }, { projection: { _id: 0, id: 1, number: 1 } }).toArray();
    if (found.length !== numbers.length) throw new Error("Unknown or repeated problem number.");
    await col("contests").insertOne({
      id: await nextId("contests"), slug: slugify(title), title, description: str(f, "description"), starts_at: start, ends_at: end, rated_at: null,
      problems: numbers.map((n, i) => ({ problemId: found.find((p) => p.number === n)!.id, points: (i + 1) * 100 })),
    });
    return "Contest created.";
  });
}

export async function saveJobAction(f: FormData) {
  await run("/admin/jobs", async () => {
    const d = z.object({ title: z.string().min(1), company: z.string().min(1), location: z.string().min(1), type: z.enum(["Full-time", "Internship", "Contract"]), salary: z.string(), description: z.string().min(1), apply_url: link })
      .parse(Object.fromEntries(["title", "company", "location", "type", "salary", "description", "apply_url"].map((k) => [k, str(f, k)])));
    const doc = { ...d, active: f.get("active") === "on" };
    const id = Number(f.get("id"));
    if (id) await col("jobs").updateOne({ id }, { $set: doc });
    else await col("jobs").insertOne({ ...doc, id: await nextId("jobs"), created_at: new Date() });
    return "Job saved.";
  });
}

export async function applicationStatusAction(f: FormData) {
  await run("/admin/jobs", async () => {
    const status = z.enum(["Applied", "Shortlisted", "Interview", "Rejected", "Hired"]).parse(str(f, "status"));
    await col("applications").updateOne({ id: Number(f.get("id")) }, { $set: { status } });
    return "Status updated.";
  });
}

export async function saveProjectAction(f: FormData) {
  await run("/admin/projects", async () => {
    const title = str(f, "title"), summary = str(f, "summary"), content = str(f, "content");
    if (!title || !summary || !content) throw new Error("Title, summary and guide are required.");
    const doc = { title, summary, content, level: str(f, "level") || "Intermediate", stack: list(f, "stack"),
      download_url: link.parse(str(f, "download_url")), published: f.get("published") === "on" };
    const id = Number(f.get("id"));
    if (id) await col("projects").updateOne({ id }, { $set: doc });
    else await col("projects").insertOne({ ...doc, slug: slugify(title), id: await nextId("projects"), created_at: new Date() });
    return "Project saved.";
  });
}

export async function grantAction(f: FormData) {
  await run("/admin/users", async () => {
    const plan = str(f, "plan");
    if (!isPlan(plan)) throw new Error("Unknown plan.");
    const userId = Number(f.get("userId"));
    if (!(await col("users").findOne({ id: userId }))) throw new Error("User not found.");
    await tx((s) => grant(s, userId, plan, null));
    return "Plan granted for one year.";
  });
}
