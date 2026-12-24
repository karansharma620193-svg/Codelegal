import Link from "next/link";
import { Table } from "@/components/ui";
import { col, noId } from "@/lib/db";

export const metadata = { title: "Leaderboard" };
export const dynamic = "force-dynamic";
export default async function Page() {
  const top = await col("users").find({ role: "user" }, noId).sort({ rating: -1, id: 1 }).limit(100).toArray();
  const solved = new Map((await col("submissions").aggregate([
    { $match: { user_id: { $in: top.map((u) => u.id) }, verdict: "Accepted" } },
    { $group: { _id: "$user_id", problems: { $addToSet: "$problem_id" } } },
  ]).toArray()).map((r) => [r._id, r.problems.length]));
  const rows = top.map((u) => ({ username: u.username, rating: u.rating, contests_played: u.contests_played, solved: solved.get(u.id) ?? 0 }));
  return <><h1 className="h1">Leaderboard</h1><Table head={["Rank", "User", "Rating", "Contests", "Solved"]} empty={!rows.length}>
    {rows.map((r, i) => <tr key={r.username}><td>{i + 1}</td><td><Link href={`/u/${r.username}`}>{r.username}</Link></td><td className="text-brand">{r.rating}</td><td>{r.contests_played}</td><td>{r.solved}</td></tr>)}
  </Table></>;
}
