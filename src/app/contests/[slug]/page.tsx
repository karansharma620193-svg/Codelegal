import Link from "next/link";
import { notFound } from "next/navigation";
import Markdown from "@/components/Markdown";
import { Table, when } from "@/components/ui";
import { currentUser } from "@/lib/auth";
import { contestStandings, finalizeContest } from "@/lib/contest";
import { col, noId } from "@/lib/db";
import { usersById } from "@/lib/queries";
import { joinContest } from "../../actions";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const found = await col("contests").findOne<any>({ slug }, noId);
  if (!found) notFound();
  await finalizeContest(found.id);
  const doc = (await col("contests").findOne<any>({ id: found.id }, noId))!;
  const c = { ...doc, started: new Date() >= doc.starts_at, ended: new Date() >= doc.ends_at } as any;
  const user = await currentUser();
  const joined = !!(await col("entries").findOne({ contest_id: c.id, user_id: user?.id ?? 0 }));
  const listed = await col("problems").find({ id: { $in: c.problems.map((p: any) => p.problemId) } }, { projection: { _id: 0, id: 1, slug: 1, title: 1 } }).toArray();
  const problems = c.problems.flatMap((cp: any) => {
    const p = listed.find((x) => x.id === cp.problemId);
    return p ? [{ ...p, points: cp.points } as any] : [];
  });
  const table = c.started ? await contestStandings(c.id) : [];
  const entries = await col("entries").find({ contest_id: c.id }, noId).toArray();
  const users = await usersById(entries.map((e) => e.user_id));
  const people = new Map(entries.map((e) => [e.user_id, { username: users.get(e.user_id)?.username, rating_before: e.rating_before, rating_after: e.rating_after }]));
  const showProblems = c.ended || (c.started && (joined || user?.role === "admin"));
  return (
    <div className="space-y-6">
      <div><h1 className="h1">{c.title}</h1><p className="text-sm text-muted">{when(c.starts_at)} → {when(c.ends_at)}</p><Markdown text={c.description} />
        {!c.ended && (joined ? <p className="text-brand">You are registered.</p> :
          <form action={joinContest}><input type="hidden" name="contestId" value={c.id} /><button className="btn">Register</button></form>)}
      </div>
      {showProblems ? <Table head={["Problem", "Points"]}>{problems.map((p: any) => <tr key={p.id}><td><Link className="hover:text-brand" href={`/problems/${p.slug}`}>{p.title}</Link></td><td>{p.points}</td></tr>)}</Table>
        : <p className="card text-muted">{problems.length} problems. {c.started ? "Register to see them." : "They appear when the contest starts."}</p>}
      {c.started && <div><h2 className="h2">Standings {c.ended && !c.rated_at && <span className="text-sm text-muted">· ratings update a few minutes after the end</span>}</h2>
        <Table head={["Rank", "User", "Score", "Penalty (min)", "Rating"]} empty={!table.length}>
          {table.slice(0, 200).map((r) => { const u = people.get(r.userId); return u && <tr key={r.userId}>
            <td>{r.rank}</td><td><Link href={`/u/${u.username}`}>{u.username}</Link></td><td>{r.score}</td><td>{r.penalty}</td>
            <td>{u.rating_after === null ? "—" : `${u.rating_after} (${u.rating_after >= u.rating_before ? "+" : ""}${u.rating_after - u.rating_before})`}</td></tr>; })}
        </Table></div>}
    </div>
  );
}
