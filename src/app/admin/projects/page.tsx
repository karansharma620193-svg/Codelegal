import Link from "next/link";
import { Area, Delete, Field } from "@/components/admin";
import { Flash, Table } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { col, noId } from "@/lib/db";
import { saveProjectAction } from "../actions";

export default async function Page({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string; edit?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const p = Number(sp.edit) ? await col("projects").findOne<any>({ id: Number(sp.edit) }, noId) : null;
  const rows = await col("projects").find({}, noId).sort({ id: -1 }).toArray();
  return <div className="space-y-5"><Flash ok={sp.ok} error={sp.error} />
    <form action={saveProjectAction} className="card space-y-3" key={p?.id ?? "new"}><h2 className="h2">{p ? "Edit project" : "Add a project"}</h2>
      <input type="hidden" name="id" value={p?.id ?? ""} />
      <Field label="Title" name="title" value={p?.title} required /><Field label="Summary" name="summary" value={p?.summary} required />
      <div className="grid gap-3 md:grid-cols-2"><Field label="Level" name="level" value={p?.level ?? "Intermediate"} /><Field label="Tech stack (comma separated)" name="stack" value={p?.stack.join(", ")} /></div>
      <Area label="Build guide (subscribers only)" name="content" rows={8} value={p?.content} required />
      <Field label="Source code link (subscribers only)" name="download_url" type="url" value={p?.download_url} />
      <label className="flex gap-2 text-sm"><input type="checkbox" name="published" defaultChecked={p?.published ?? true} /> Published</label>
      <button className="btn">Save project</button></form>
    <Table head={["Title", "Level", "Published", "", ""]} empty={!rows.length}>{rows.map((r) => <tr key={r.id}><td>{r.title}</td><td>{r.level}</td><td>{r.published ? "Yes" : "No"}</td><td><Link className="text-brand" href={`?edit=${r.id}`}>Edit</Link></td><td><Delete kind="projects" id={r.id} /></td></tr>)}</Table>
  </div>;
}
