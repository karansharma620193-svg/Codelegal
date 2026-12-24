import { col, tx } from "./db";
import { rateContest, standings } from "./rating";

export async function contestStandings(contestId: number) {
  const contest = await col("contests").findOne({ id: contestId });
  if (!contest) return [];
  const subs = await col("submissions").find(
    { contest_id: contestId, created_at: { $gte: contest.starts_at, $lt: contest.ends_at } },
    { projection: { _id: 0, user_id: 1, problem_id: 1, verdict: 1, created_at: 1 } }).toArray();
  return standings(
    subs.map((s) => ({ userId: s.user_id, problemId: s.problem_id, verdict: s.verdict, atMs: +s.created_at })),
    new Map(contest.problems.map((p: { problemId: number; points: number }) => [p.problemId, p.points])), +contest.starts_at);
}

/** Applies ratings exactly once, shortly after the contest ends. Safe to call repeatedly. */
export async function finalizeContest(contestId: number) {
  // the grace period lets submissions still being judged land first
  const due = { id: contestId, rated_at: null, ends_at: { $lt: new Date(Date.now() - 180_000) } };
  if (!(await col("contests").findOne(due))) return;
  const table = await contestStandings(contestId);
  await tx(async (session) => {
    // only one transaction can claim the contest
    const claim = await col("contests").updateOne(due, { $set: { rated_at: new Date() } }, { session });
    if (!claim.modifiedCount) return;
    const users = await col("users").find({ id: { $in: table.map((r) => r.userId) } }, { session }).toArray();
    const byId = new Map(users.map((u) => [u.id, u]));
    const rated = rateContest(table.filter((r) => byId.has(r.userId)).map((r) => ({
      userId: r.userId, rank: r.rank, rating: byId.get(r.userId)!.rating, played: byId.get(r.userId)!.contests_played,
    })));
    for (const r of rated) {
      await col("users").updateOne({ id: r.userId }, { $set: { rating: r.newRating }, $inc: { contests_played: 1 } }, { session });
      await col("entries").updateOne({ contest_id: contestId, user_id: r.userId },
        { $set: { final_rank: r.rank, rating_before: r.rating, rating_after: r.newRating } }, { session });
    }
  });
}
