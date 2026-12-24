import { col } from "./db";
import type { User } from "./auth";
import { FREE_PROBLEM_LIMIT, type PlanId } from "./plans";

export async function activeUntil(userId: number, plan: PlanId): Promise<Date | null> {
  const s = await col("subscriptions").findOne({ user_id: userId, plan, ends_at: { $gt: new Date() } }, { sort: { ends_at: -1 } });
  return (s?.ends_at as Date) ?? null;
}
export async function hasPlan(user: User | null, plan: PlanId) {
  if (!user) return false;
  return user.role === "admin" || (await activeUntil(user.id, plan)) !== null;
}

export type ProblemAccess = { ok: boolean; reason?: "hidden" | "premium"; contestId: number | null };

/** The one place that decides who may open and submit a problem. */
export async function problemAccess(
  p: { id: number; number: number; published: boolean }, user: User | null,
): Promise<ProblemAccess> {
  const now = new Date();
  if (user) {
    // Registered contestants get the contest's problems while it runs.
    const live = await col("contests").find({ "problems.problemId": p.id, starts_at: { $lte: now }, ends_at: { $gt: now } }).toArray();
    const entry = live.length
      ? await col("entries").findOne({ user_id: user.id, contest_id: { $in: live.map((c) => c.id) } })
      : null;
    if (entry) return { ok: true, contestId: entry.contest_id };
  }
  if (user?.role === "admin") return { ok: true, contestId: null };
  // A problem reserved for a contest stays hidden until that contest ends.
  const reserved = await col("contests").findOne({ "problems.problemId": p.id, ends_at: { $gt: now } });
  if (reserved || !p.published) return { ok: false, reason: "hidden", contestId: null };
  if (p.number <= FREE_PROBLEM_LIMIT || (await hasPlan(user, "oa"))) return { ok: true, contestId: null };
  return { ok: false, reason: "premium", contestId: null };
}
