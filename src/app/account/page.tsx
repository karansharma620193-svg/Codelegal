import Link from "next/link";
import { Flash, Table, when } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { col, noId } from "@/lib/db";
import { PLANS, rupees, type PlanId } from "@/lib/plans";

export const metadata = { title: "Account" };
export default async function Page({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const u = await requireUser("/account");
  const subs = await col("subscriptions").find({ user_id: u.id }, noId).sort({ ends_at: -1 }).toArray();
  const pays = await col("payments").find({ user_id: u.id, status: "paid" }, noId).sort({ id: -1 }).toArray();
  const sent = await col("applications").find({ user_id: u.id }, noId).sort({ id: -1 }).toArray();
  const jobs = await col("jobs").find({ id: { $in: sent.map((a) => a.job_id) } }, noId).toArray();
  const apps = sent.flatMap((a) => {
    const j = jobs.find((x) => x.id === a.job_id);
    return j ? [{ id: j.id, title: j.title, company: j.company, status: a.status, created_at: a.created_at }] : [];
  });
  return (
    <div className="space-y-6"><Flash ok={(await searchParams).ok} />
      <h1 className="h1">{u.name}<span className="ml-2 text-sm text-muted">{u.email}</span></h1>
      <div><h2 className="h2">Plans</h2><Table head={["Plan", "From", "Until"]} empty={!subs.length}>{subs.map((s, i) => <tr key={i}><td>{PLANS[s.plan as PlanId].name}</td><td>{when(s.starts_at)}</td><td>{when(s.ends_at)}</td></tr>)}</Table></div>
      <div><h2 className="h2">Payments</h2><Table head={["Plan", "Amount", "Payment ID", "Date"]} empty={!pays.length}>{pays.map((p, i) => <tr key={i}><td>{PLANS[p.plan as PlanId].name}</td><td>{rupees(p.amount)}</td><td>{p.payment_id}</td><td>{when(p.created_at)}</td></tr>)}</Table></div>
      <div><h2 className="h2">Job applications</h2><Table head={["Role", "Company", "Status", "Applied"]} empty={!apps.length}>{apps.map((a) => <tr key={a.id}><td><Link href={`/jobs/${a.id}`}>{a.title}</Link></td><td>{a.company}</td><td>{a.status}</td><td>{when(a.created_at)}</td></tr>)}</Table></div>
    </div>
  );
}
