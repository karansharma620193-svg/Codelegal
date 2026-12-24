import Link from "next/link";
import { col, noId } from "@/lib/db";
import { PLANS, rupees } from "@/lib/plans";

export const metadata = { title: "Projects" };
export const dynamic = "force-dynamic";
export default async function Page() {
  const rows = await col("projects").find({ published: true }, { projection: { _id: 0, content: 0, download_url: 0 } }).sort({ id: -1 }).toArray();
  return <><h1 className="h1">Developer projects</h1>
    <p className="mb-4 text-muted">Portfolio projects with build guides. {PLANS.projects.name}: {rupees(PLANS.projects.amount)} a year. <Link className="text-brand" href="/pricing">Subscribe</Link></p>
    <div className="grid gap-4 md:grid-cols-3">{rows.map((p) => <Link key={p.slug} href={`/projects/${p.slug}`} className="card hover:border-brand">
      <p className="font-semibold">{p.title}</p><p className="my-2 text-sm text-muted">{p.summary}</p>
      <span className="tag mr-1">{p.level}</span>{p.stack.map((s: string) => <span key={s} className="tag mr-1">{s}</span>)}</Link>)}
      {!rows.length && <p className="text-muted">Projects are coming soon.</p>}</div></>;
}
