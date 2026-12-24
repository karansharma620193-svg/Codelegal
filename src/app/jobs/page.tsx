import Link from "next/link";
import { col, like, noId } from "@/lib/db";

export const metadata = { title: "Jobs" };
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; type?: string }> }) {
  const sp = await searchParams;
  const text = like(String(sp.q ?? ""));
  const rows = await col("jobs").find({
    active: true, $or: [{ title: text }, { company: text }, { location: text }], ...(sp.type ? { type: String(sp.type) } : {}),
  }, noId).sort({ id: -1 }).limit(200).toArray();
  return <><h1 className="h1">Job openings</h1>
    <form className="mb-4 flex gap-2"><input className="input" name="q" defaultValue={sp.q} placeholder="Role, company or city" aria-label="Search jobs" />
      <select className="input w-44" name="type" aria-label="Type" defaultValue={sp.type ?? ""}><option value="">All types</option><option>Full-time</option><option>Internship</option><option>Contract</option></select>
      <button className="btn">Search</button></form>
    <div className="space-y-3">{rows.map((j) => <Link key={j.id} href={`/jobs/${j.id}`} className="card block hover:border-brand">
      <p className="font-semibold">{j.title} · {j.company}</p><p className="text-sm text-muted">{[j.location, j.type, j.salary].filter(Boolean).join(" · ")}</p></Link>)}
      {!rows.length && <p className="text-muted">No openings match right now.</p>}</div></>;
}
