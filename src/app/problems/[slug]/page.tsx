import Link from "next/link";
import { notFound } from "next/navigation";
import Markdown from "@/components/Markdown";
import { diffColor, Table, Upgrade, verdictColor, when } from "@/components/ui";
import Workspace from "@/components/Workspace";
import Split from "@/components/Split";
import Timer from "@/components/Timer";
import { reservedProblemIds } from "@/lib/queries";
import { ChevronLeft, ChevronRight, ListChecks, Shuffle } from "lucide-react";
import { problemAccess } from "@/lib/access";
import { currentUser } from "@/lib/auth";
import { col, noId } from "@/lib/db";
import { usersById } from "@/lib/queries";
import { addComment, saveNote, toggleBookmark, voteComment } from "../../actions";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ tab?: string }> };
const TABS = ["description", "editorial", "discussion", "submissions", "notes"];

export default async function Page({ params, searchParams }: Props) {
  const { slug } = await params;
  const tab = (await searchParams).tab ?? "description";
  const user = await currentUser();
  const p = await col("problems").findOne<any>({ slug }, noId);
  if (!p) notFound();
  const access = await problemAccess(p, user);
  if (access.reason === "hidden") notFound();
  if (!access.ok) return <div className="mx-auto max-w-xl py-16"><h1 className="h1 text-center">{p.number}. {p.title}</h1><Upgrade what="This is a premium problem" plan="OA Premium" /></div>;

  const samples: { input: string; expected: string }[] = p.tests.filter((t: { sample: boolean }) => t.sample);
  const uid = user?.id ?? 0;
  const mine = await col("userProblems").findOne({ user_id: uid, problem_id: p.id });
  const saved = !!mine?.bookmarked;
  const hidden = <input type="hidden" name="problemId" value={p.id} />;
  // no editorials or discussion while the contest is running
  const locked = access.contestId !== null;

  let body;
  if (tab === "editorial") body = locked ? <p className="text-muted">Available after the contest.</p> : <Markdown text={p.editorial || "No editorial yet."} />;
  else if (tab === "discussion") {
    const found = locked ? [] : await col("comments").aggregate([
      { $match: { problem_id: p.id } }, { $addFields: { votes: { $size: "$voters" } } },
      { $sort: { votes: -1, id: -1 } }, { $limit: 100 }, { $project: { _id: 0 } },
    ]).toArray();
    const authors = await usersById(found.map((c) => c.user_id));
    const comments = found.map((c) => ({ ...c, username: authors.get(c.user_id)?.username ?? "deleted" })) as any[];
    body = locked ? <p className="text-muted">Discussion opens after the contest.</p> : <div className="space-y-3">
      {user && <form action={addComment} className="space-y-2">{hidden}<textarea className="input" name="body" aria-label="Comment" placeholder="Share your approach" required maxLength={2000} /><button className="btn">Post</button></form>}
      {comments.map((c) => <div key={c.id} className="border-t border-line pt-2 text-sm">
        <p className="text-muted"><Link href={`/u/${c.username}`} className="text-brand">{c.username}</Link> · {when(c.created_at)}</p>
        <p className="whitespace-pre-wrap break-words">{c.body}</p>
        <form action={voteComment}>{hidden}<input type="hidden" name="commentId" value={c.id} /><button className="cursor-pointer text-muted">▲ {c.votes}</button></form>
      </div>)}
      {!comments.length && <p className="text-muted">No comments yet.</p>}
    </div>;
  } else if (tab === "submissions") {
    const subs = await col("submissions").find({ user_id: uid, problem_id: p.id }, noId).sort({ id: -1 }).limit(30).toArray();
    body = <div className="space-y-2">{subs.map((s) => <details key={s.id} className="border-b border-line pb-2 text-sm">
      <summary><span className={verdictColor(s.verdict)}>{s.verdict}</span> · {s.language} · {s.passed}/{s.total} · {s.runtime_ms} ms · <span className="text-muted">{when(s.created_at)}</span></summary>
      <pre className="mt-2 overflow-x-auto rounded bg-black/40 p-3">{s.code}</pre></details>)}
      {!subs.length && <p className="text-muted">No submissions yet.</p>}</div>;
  } else if (tab === "notes") {
    body = user ? <form action={saveNote} className="space-y-2">{hidden}<textarea className="input h-48" name="body" aria-label="Private note" placeholder="Only you can see this" defaultValue={mine?.note} /><button className="btn">Save note</button></form> : <p className="text-muted">Sign in to keep notes.</p>;
  } else body = <>
    <Markdown text={p.statement} />
    {samples.map((s, i) => <div key={i} className="mt-4 text-sm"><p className="font-semibold">Example {i + 1}</p>
      <pre className="overflow-x-auto rounded-lg bg-black/40 p-3">Input:{"\n"}{s.input}{"\n\n"}Output:{"\n"}{s.expected}</pre></div>)}
    <p className="mt-4 text-xs text-muted">Time limit {p.time_limit_ms / 1000}s · Source: {p.source}</p>
  </>;

  // previous / next / shuffle skip anything still held back for a contest
  const open = { published: true, id: { $nin: await reservedProblemIds() } };
  const only = { projection: { _id: 0, slug: 1 } };
  const prev = await col("problems").findOne({ ...open, number: { $lt: p.number } }, { ...only, sort: { number: -1 } });
  const next = await col("problems").findOne({ ...open, number: { $gt: p.number } }, { ...only, sort: { number: 1 } });
  const [random] = await col("problems").aggregate([{ $match: { ...open, id: { $nin: [p.id, ...open.id.$nin] } } }, { $sample: { size: 1 } }, { $project: { _id: 0, slug: 1 } }]).toArray();
  const solved = !!(await col("submissions").findOne({ user_id: uid, problem_id: p.id, verdict: "Accepted" }));
  const step = (to: { slug: string } | null | undefined, label: string, icon: React.ReactNode) =>
    to ? <Link href={`/problems/${to.slug}`} aria-label={label} title={label} className="text-muted hover:text-ink">{icon}</Link> : <span className="text-line">{icon}</span>;

  const left = (
    <section className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-line bg-panel">
      <nav className="scroll-thin flex shrink-0 gap-4 overflow-x-auto border-b border-line bg-raised/60 px-3 py-2 text-sm font-medium capitalize">
        {TABS.map((t) => <Link key={t} href={`?tab=${t}`} scroll={false} className={t === tab ? "text-ink underline decoration-brand decoration-2 underline-offset-8" : "text-muted hover:text-ink"}>{t}</Link>)}
      </nav>
      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto p-5">
        {tab === "description" && <>
          <div className="flex items-start justify-between gap-2">
            <h1 className="text-2xl font-bold">{p.number}. {p.title}</h1>
            {solved && <span className="shrink-0 text-sm text-brand">Solved ✓</span>}
          </div>
          <div className="my-3 flex flex-wrap items-center gap-2 text-xs">
            <span className={`rounded-full bg-raised px-3 py-1 ${diffColor[p.difficulty]}`}>{p.difficulty}</span>
            {p.tags.map((t: string) => <Link key={t} href={`/problems?tag=${encodeURIComponent(t)}`} className="tag">{t}</Link>)}
            {p.companies.map((c: string) => <Link key={c} href={`/problems?company=${encodeURIComponent(c)}`} className="tag text-brand">{c}</Link>)}
            {user && <form action={toggleBookmark}>{hidden}<button className="tag cursor-pointer" aria-pressed={saved}>{saved ? "★ Saved" : "☆ Save"}</button></form>}
          </div>
        </>}
        {body}
      </div>
    </section>
  );

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <div className="flex shrink-0 items-center gap-4 px-1">
        <Link href="/problems" className="flex items-center gap-1.5 text-sm font-medium"><ListChecks className="h-4 w-4 text-brand" /> Problem List</Link>
        {step(prev, "Previous problem", <ChevronLeft className="h-5 w-5" />)}
        {step(next, "Next problem", <ChevronRight className="h-5 w-5" />)}
        {step(random as { slug: string } | undefined, "Random problem", <Shuffle className="h-4 w-4" />)}
        <div className="ml-auto"><Timer /></div>
      </div>
      <div className="min-h-0 flex-1">
        <Split initial={45} first={left} second={<Workspace key={p.id} problemId={p.id} signedIn={!!user} samples={samples} />} />
      </div>
    </div>
  );
}
