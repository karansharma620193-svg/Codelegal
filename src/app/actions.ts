"use server";
import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { problemAccess } from "@/lib/access";
import { endSession, requireUser, startSession } from "@/lib/auth";
import { col, isDuplicate, nextId, noId } from "@/lib/db";
import { allow } from "@/lib/ratelimit";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const err = (path: string, message: string): never => redirect(`${path}?error=${encodeURIComponent(message)}`);
// only same-site paths, so ?next= cannot send people elsewhere
const safeNext = (s: string) => (/^\/(?![\/\\])[\w\-/?=&.]*$/.test(s) ? s : "/problems");
const ip = async () => (await headers()).get("x-forwarded-for")?.split(",")[0] ?? "local";

export async function register(f: FormData) {
  const parsed = z.object({
    name: z.string().min(2, "Enter your name").max(60),
    username: z.string().regex(/^[a-z0-9_]{3,20}$/, "Username: 3-20 lowercase letters, numbers or _"),
    email: z.email("Enter a valid email"),
    password: z.string().min(8, "Password needs at least 8 characters").max(72),
  }).safeParse({ name: str(f, "name"), username: str(f, "username").toLowerCase(), email: str(f, "email").toLowerCase(), password: String(f.get("password") ?? "") });
  if (!parsed.success) err("/register", parsed.error.issues[0].message);
  if (!allow(`register:${await ip()}`, 5, 600_000)) err("/register", "Too many attempts. Try later.");
  const d = parsed.data!;
  const id = await nextId("users");
  try {
    await col("users").insertOne({ id, email: d.email, username: d.username, name: d.name, password_hash: await bcrypt.hash(d.password, 12),
      role: "user", rating: 1500, contests_played: 0, created_at: new Date() });
  } catch (e) {
    if (!isDuplicate(e)) throw e;
    err("/register", "That email or username is already taken.");
  }
  await startSession(id);
  redirect("/problems");
}

export async function login(f: FormData) {
  const email = str(f, "email").toLowerCase();
  if (!allow(`login:${email}`, 8, 600_000) || !allow(`login:${await ip()}`, 30, 600_000)) err("/login", "Too many attempts. Try again in a few minutes.");
  const u = await col("users").findOne({ email });
  if (!u || !(await bcrypt.compare(String(f.get("password") ?? ""), u.password_hash))) err("/login", "Wrong email or password.");
  await startSession(u!.id);
  redirect(safeNext(str(f, "next")));
}

export async function logout() {
  await endSession();
  redirect("/");
}

async function openProblem(f: FormData) {
  const user = await requireUser("/problems");
  const p = await col("problems").findOne<any>({ id: Number(f.get("problemId")) }, { projection: { _id: 0, id: 1, number: 1, slug: 1, published: 1 } });
  if (!p || !(await problemAccess(p, user)).ok) redirect("/problems");
  return { user, p: p! };
}

export async function toggleBookmark(f: FormData) {
  const { user, p } = await openProblem(f);
  const key = { user_id: user.id, problem_id: p.id };
  const current = await col("userProblems").findOne(key);
  await col("userProblems").updateOne(key, { $set: { bookmarked: !current?.bookmarked } }, { upsert: true });
  revalidatePath(`/problems/${p.slug}`);
}

export async function saveNote(f: FormData) {
  const { user, p } = await openProblem(f);
  await col("userProblems").updateOne({ user_id: user.id, problem_id: p.id }, { $set: { note: str(f, "body").slice(0, 5000) } }, { upsert: true });
  revalidatePath(`/problems/${p.slug}`);
}

export async function addComment(f: FormData) {
  const { user, p } = await openProblem(f);
  const body = str(f, "body").slice(0, 2000);
  if (body && allow(`comment:${user.id}`, 5, 60_000))
    await col("comments").insertOne({ id: await nextId("comments"), problem_id: p.id, user_id: user.id, body, voters: [], created_at: new Date() });
  revalidatePath(`/problems/${p.slug}`);
}

export async function voteComment(f: FormData) {
  const { user, p } = await openProblem(f);
  const match = { id: Number(f.get("commentId")), problem_id: p.id };
  const removed = await col("comments").updateOne({ ...match, voters: user.id }, { $pull: { voters: user.id } as any });
  if (!removed.modifiedCount) await col("comments").updateOne(match, { $addToSet: { voters: user.id } });
  revalidatePath(`/problems/${p.slug}`);
}

export async function joinContest(f: FormData) {
  const user = await requireUser("/contests");
  const c = await col("contests").findOne<any>({ id: Number(f.get("contestId")), ends_at: { $gt: new Date() } }, noId);
  if (!c) redirect("/contests");
  await col("entries").updateOne({ contest_id: c!.id, user_id: user.id },
    { $setOnInsert: { final_rank: null, rating_before: null, rating_after: null } }, { upsert: true });
  revalidatePath(`/contests/${c!.slug}`);
}

export async function applyJob(f: FormData) {
  const job = await col("jobs").findOne<any>({ id: Number(f.get("jobId")), active: true }, noId);
  if (!job) redirect("/jobs");
  const path = `/jobs/${job!.id}`;
  const user = await requireUser(path);
  const parsed = z.object({
    phone: z.string().regex(/^\+?[0-9 ()-]{8,20}$/, "Enter a valid phone number"),
    resume: z.url({ protocol: /^https?$/, error: "Resume link must start with http:// or https://" }).max(500),
  }).safeParse({ phone: str(f, "phone"), resume: str(f, "resume") });
  if (!parsed.success) err(path, parsed.error.issues[0].message);
  try {
    await col("applications").insertOne({ id: await nextId("applications"), job_id: job!.id, user_id: user.id, phone: parsed.data!.phone,
      resume_url: parsed.data!.resume, note: str(f, "note").slice(0, 2000), status: "Applied", created_at: new Date() });
  } catch (e) {
    if (!isDuplicate(e)) throw e; // already applied
  }
  redirect(`${path}?ok=Application+sent`);
}
