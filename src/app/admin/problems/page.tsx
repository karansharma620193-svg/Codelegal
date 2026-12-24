import Link from "next/link";
import { Area, Delete, Field } from "@/components/admin";
import { Flash, Table } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { col, like, noId } from "@/lib/db";
import { importAction, saveProblemAction } from "../actions";

const SIZE = 50;
export default async function Page({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string; edit?: string; page?: string; q?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const id = Number(sp.edit) || 0;
  const p = id ? await col("problems").findOne<any>({ id }, noId) : null;
  const tests = p ? p.tests : [{ input: "2 3\n", expected: "5", sample: true }];
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);
  const text = String(sp.q ?? "");
  const filter = text ? { $or: [{ title: like(text) }, ...(/^\d+$/.test(text) ? [{ number: Number(text) }] : [])] } : {};
  const total = await col("problems").countDocuments(filter);
  const rows = await col("problems").find(filter, { projection: { _id: 0, id: 1, number: 1, slug: 1, title: 1, difficulty: 1, published: 1 } })
    .sort({ number: 1 }).skip((page - 1) * SIZE).limit(SIZE).toArray();
  return <div className="space-y-6">
    <Flash ok={sp.ok} error={sp.error} />
    <form action={importAction} className="card space-y-3">
      <h2 className="h2">Upload questions in bulk</h2>
      <p className="text-sm text-muted">A JSON file (up to 4 MB). A question with an existing slug is updated. <a className="text-brand underline" href="/question-template.json" download>Download the template</a></p>
      <input type="file" name="file" accept=".json,application/json" className="input" aria-label="JSON file" />
      <Area label="…or paste JSON" name="json" rows={3} />
      <button className="btn">Upload</button>
    </form>
    <details className="card" open={!!p} key={p?.id ?? "new"}>
      <summary className="h2 cursor-pointer">{p ? `Edit question ${p.number}` : "Add one question"}</summary>
      <form action={saveProblemAction} className="space-y-3">
        <input type="hidden" name="id" value={p?.id ?? ""} />
        <div className="grid gap-3 md:grid-cols-3">
          <Field label="Number (blank = next)" name="number" type="number" value={p?.number} />
          <Field label="Title" name="title" value={p?.title} required />
          <Field label="Slug (blank = from title)" name="slug" value={p?.slug} />
          <label className="text-sm text-muted">Difficulty<select name="difficulty" className="input mt-1" defaultValue={p?.difficulty ?? "Easy"}><option>Easy</option><option>Medium</option><option>Hard</option></select></label>
          <Field label="Topics (comma separated)" name="tags" value={p?.tags.join(", ")} />
          <Field label="Companies (comma separated)" name="companies" value={p?.companies.join(", ")} />
          <Field label="Source" name="source" value={p?.source ?? "Added by Code Legal"} />
          <Field label="Time limit (ms)" name="timeLimitMs" type="number" value={p?.time_limit_ms ?? 3000} />
        </div>
        <Area label="Statement" name="statement" rows={8} value={p?.statement} required />
        <Area label="Editorial" name="editorial" value={p?.editorial} />
        <Area label='Test cases: [{"input":"…","expected":"…","sample":true}]. Samples are shown to users; the rest stay hidden.' name="tests" rows={8} value={JSON.stringify(tests, null, 2)} required />
        <label className="flex gap-2 text-sm"><input type="checkbox" name="published" defaultChecked={p?.published ?? true} /> Published</label>
        <button className="btn">Save question</button>
      </form>
    </details>
    <form className="flex gap-2"><input className="input" name="q" defaultValue={sp.q} placeholder="Search title or number" aria-label="Search" /><button className="btn">Search</button></form>
    <Table head={["#", "Title", "Difficulty", "Published", "", ""]} empty={!rows.length}>
      {rows.map((r) => <tr key={r.id}><td>{r.number}</td><td><Link href={`/problems/${r.slug}`}>{r.title}</Link></td><td>{r.difficulty}</td><td>{r.published ? "Yes" : "No"}</td>
        <td><Link className="text-brand" href={`?edit=${r.id}`}>Edit</Link></td><td><Delete kind="problems" id={r.id} /></td></tr>)}
    </Table>
    <div className="flex gap-2">{page > 1 && <Link className="btn-ghost" href={`?page=${page - 1}&q=${encodeURIComponent(sp.q ?? "")}`}>Previous</Link>}
      {page * SIZE < total && <Link className="btn-ghost" href={`?page=${page + 1}&q=${encodeURIComponent(sp.q ?? "")}`}>Next</Link>}</div>
  </div>;
}
