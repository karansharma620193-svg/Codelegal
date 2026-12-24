import Link from "next/link";
import { when } from "@/components/ui";
import { col, noId } from "@/lib/db";

export const metadata = { title: "Contests" };
export const dynamic = "force-dynamic";
export default async function Page() {
  const now = new Date();
  const all = await col("contests").find({}, noId).sort({ starts_at: -1 }).limit(50).toArray();
  const rows = all.map((c) => ({ ...c, state: now < c.starts_at ? "Upcoming" : now < c.ends_at ? "Live" : "Ended" }) as any)
    .sort((a, b) => Number(a.state === "Ended") - Number(b.state === "Ended"));
  return <><h1 className="h1">Contests</h1><div className="grid gap-3 md:grid-cols-2">
    {rows.map((c) => <Link key={c.slug} href={`/contests/${c.slug}`} className="card hover:border-brand">
      <p className="font-semibold">{c.title} <span className="tag ml-2">{c.state}</span></p>
      <p className="text-sm text-muted">{when(c.starts_at)} → {when(c.ends_at)}</p></Link>)}
    {!rows.length && <p className="text-muted">No contests scheduled yet.</p>}
  </div></>;
}
