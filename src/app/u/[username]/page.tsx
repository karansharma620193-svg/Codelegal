import Link from "next/link";
import { notFound } from "next/navigation";
import { diffColor, Table, verdictColor, when } from "@/components/ui";
import { col, noId } from "@/lib/db";
import { reservedProblemIds } from "@/lib/queries";
import { streaks } from "@/lib/streak";

export default async function Page({ params }: { params: Promise<{ username: string }> }) {
  const u = await col("users").findOne<any>({ username: (await params).username }, { projection: { _id: 0, id: 1, username: 1, name: 1, rating: 1, contests_played: 1 } });
  if (!u) notFound();
  const solvedIds = await col("submissions").distinct("problem_id", { user_id: u.id, verdict: "Accepted" });
  const solved = (await col("problems").aggregate([
    { $match: { id: { $in: solvedIds } } }, { $group: { _id: "$difficulty", n: { $sum: 1 } } },
  ]).toArray()).map((r) => ({ difficulty: r._id, n: r.n }));
  const days = (await col("submissions").aggregate([
    { $match: { user_id: u.id } },
    { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$created_at", timezone: "Asia/Kolkata" } }, n: { $sum: 1 } } },
  ]).toArray()).map((r) => ({ d: r._id as string, n: r.n as number }));
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const s = streaks(days.map((d) => d.d), today);
  const counts = new Map(days.map((d) => [d.d, d.n]));
  const cells = Array.from({ length: 26 * 7 }, (_, i) => {
    const date = new Date(Date.parse(today) - (26 * 7 - 1 - i) * 86_400_000).toISOString().slice(0, 10);
    return { date, n: counts.get(date) ?? 0 };
  });
  const rated = await col("entries").find({ user_id: u.id, rating_after: { $ne: null } }, noId).toArray();
  const contests = await col("contests").find({ id: { $in: rated.map((e) => e.contest_id) } }, noId).sort({ ends_at: -1 }).limit(20).toArray();
  const history = contests.map((c) => {
    const e = rated.find((x) => x.contest_id === c.id)!;
    return { title: c.title, slug: c.slug, final_rank: e.final_rank, rating_after: e.rating_after };
  });
  // other people's recent activity never shows problem code, or problems still reserved for a contest
  const subs = await col("submissions").find({ user_id: u.id, problem_id: { $nin: await reservedProblemIds() } },
    { projection: { _id: 0, problem_id: 1, verdict: 1, created_at: 1 } }).sort({ id: -1 }).limit(10).toArray();
  const names = await col("problems").find({ id: { $in: subs.map((s) => s.problem_id) }, published: true }, { projection: { _id: 0, id: 1, title: 1, slug: 1 } }).toArray();
  const recent = subs.flatMap((s) => {
    const p = names.find((x) => x.id === s.problem_id);
    return p ? [{ title: p.title, slug: p.slug, verdict: s.verdict, created_at: s.created_at }] : [];
  });
  const stat = (l: string, v: number | string) => <div className="card text-center"><p className="text-2xl font-bold text-brand">{v}</p><p className="text-sm text-muted">{l}</p></div>;
  return (
    <div className="space-y-6">
      <h1 className="h1">{u.name} <span className="text-muted">@{u.username}</span></h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{stat("Contest rating", u.rating)}{stat("Contests", u.contests_played)}{stat("Current streak", s.current)}{stat("Best streak", s.best)}</div>
      <div className="card flex gap-8">{["Easy", "Medium", "Hard"].map((d) => <p key={d} className={diffColor[d]}>{d}: <b>{solved.find((r) => r.difficulty === d)?.n ?? 0}</b></p>)}</div>
      <div className="card overflow-x-auto"><h2 className="h2">Activity, last 26 weeks</h2>
        <div className="grid w-max grid-flow-col grid-rows-7 gap-1">{cells.map((c) => <div key={c.date} title={`${c.date}: ${c.n} submissions`} className="h-3 w-3 rounded-sm" style={{ background: c.n ? `rgba(52,211,153,${Math.min(1, 0.35 + c.n * 0.2)})` : "#163333" }} />)}</div></div>
      <Table head={["Contest", "Rank", "Rating after"]} empty={!history.length}>{history.map((h) => <tr key={h.slug}><td><Link href={`/contests/${h.slug}`}>{h.title}</Link></td><td>{h.final_rank}</td><td>{h.rating_after}</td></tr>)}</Table>
      <Table head={["Recent submission", "Verdict", "When"]} empty={!recent.length}>{recent.map((r, i) => <tr key={i}><td><Link href={`/problems/${r.slug}`}>{r.title}</Link></td><td className={verdictColor(r.verdict)}>{r.verdict}</td><td className="text-muted">{when(r.created_at)}</td></tr>)}</Table>
    </div>
  );
}
