import Link from "next/link";
import { notFound } from "next/navigation";
import Markdown from "@/components/Markdown";
import { Flash } from "@/components/ui";
import { currentUser } from "@/lib/auth";
import { col, noId } from "@/lib/db";
import { applyJob } from "../../actions";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const id = Number((await params).id);
  const j = Number.isSafeInteger(id) ? await col("jobs").findOne<any>({ id }, noId) : null;
  if (!j) notFound();
  const sp = await searchParams;
  const user = await currentUser();
  const applied = user && (await col("applications").findOne({ job_id: j.id, user_id: user.id }));
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="h1">{j.title} · {j.company}</h1>
      <p className="text-muted">{[j.location, j.type, j.salary].filter(Boolean).join(" · ")}</p>
      <div className="card"><Markdown text={j.description} /></div>
      <Flash ok={sp.ok} error={sp.error} />
      {!j.active ? <p className="card">This opening is closed.</p>
        : j.apply_url ? <a className="btn" href={j.apply_url} target="_blank" rel="noopener noreferrer">Apply on company site</a>
        : applied ? <p className="card">You applied. Status: <b className="text-brand">{applied.status}</b></p>
        : !user ? <Link className="btn" href={`/login?next=/jobs/${j.id}`}>Sign in to apply</Link>
        : <form action={applyJob} className="card space-y-3"><h2 className="h2">Apply</h2><input type="hidden" name="jobId" value={j.id} />
            <input className="input" name="phone" placeholder="Phone" aria-label="Phone" required />
            <input className="input" name="resume" type="url" placeholder="Resume link (Drive, website…)" aria-label="Resume link" required />
            <textarea className="input" name="note" placeholder="Anything to add (optional)" aria-label="Note" />
            <button className="btn">Send application</button></form>}
    </div>
  );
}
