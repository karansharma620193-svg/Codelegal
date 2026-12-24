import Link from "next/link";
import { Area, Delete, Field } from "@/components/admin";
import { Flash, Table } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { col, noId } from "@/lib/db";
import { usersById } from "@/lib/queries";
import { applicationStatusAction, saveJobAction } from "../actions";

export default async function Page({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string; edit?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const j = Number(sp.edit) ? await col("jobs").findOne<any>({ id: Number(sp.edit) }, noId) : null;
  const jobs = await col("jobs").find({}, noId).sort({ id: -1 }).toArray();
  const sent = await col("applications").find({}, noId).sort({ id: -1 }).limit(200).toArray();
  const users = await usersById(sent.map((a) => a.user_id));
  const apps = sent.map((a) => {
    const u = users.get(a.user_id), job = jobs.find((x) => x.id === a.job_id);
    return { ...a, name: u?.name, email: u?.email, title: job?.title, company: job?.company } as any;
  });
  return <div className="space-y-5"><Flash ok={sp.ok} error={sp.error} />
    <form action={saveJobAction} className="card space-y-3" key={j?.id ?? "new"}><h2 className="h2">{j ? "Edit job" : "Post a job"}</h2>
      <input type="hidden" name="id" value={j?.id ?? ""} />
      <div className="grid gap-3 md:grid-cols-2"><Field label="Title" name="title" value={j?.title} required /><Field label="Company" name="company" value={j?.company} required />
        <Field label="Location" name="location" value={j?.location} required /><Field label="Salary" name="salary" value={j?.salary} />
        <label className="text-sm text-muted">Type<select name="type" className="input mt-1" defaultValue={j?.type ?? "Full-time"}><option>Full-time</option><option>Internship</option><option>Contract</option></select></label>
        <Field label="External apply link (blank = apply here)" name="apply_url" type="url" value={j?.apply_url} /></div>
      <Area label="Description" name="description" value={j?.description} required />
      <label className="flex gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={j?.active ?? true} /> Open for applications</label>
      <button className="btn">Save job</button></form>
    <Table head={["Job", "Company", "Open", "", ""]} empty={!jobs.length}>{jobs.map((r) => <tr key={r.id}><td>{r.title}</td><td>{r.company}</td><td>{r.active ? "Yes" : "No"}</td><td><Link className="text-brand" href={`?edit=${r.id}`}>Edit</Link></td><td><Delete kind="jobs" id={r.id} /></td></tr>)}</Table>
    <h2 className="h2">Applications</h2>
    <Table head={["Candidate", "Job", "Resume", "Status"]} empty={!apps.length}>{apps.map((a) => <tr key={a.id}>
      <td>{a.name}<br /><span className="text-muted">{a.email} · {a.phone}</span>{a.note && <p className="text-muted">{a.note}</p>}</td><td>{a.title}, {a.company}</td>
      <td><a className="text-brand" href={a.resume_url} target="_blank" rel="noopener noreferrer">Open</a></td>
      <td><form action={applicationStatusAction} className="flex gap-2"><input type="hidden" name="id" value={a.id} />
        <select key={a.status} name="status" aria-label="Status" className="input w-36" defaultValue={a.status}>{["Applied", "Shortlisted", "Interview", "Rejected", "Hired"].map((s) => <option key={s}>{s}</option>)}</select>
        <button className="btn-ghost">Set</button></form></td></tr>)}</Table>
  </div>;
}
