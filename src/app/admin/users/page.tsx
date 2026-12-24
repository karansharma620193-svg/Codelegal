import { Flash, Table } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { col, like, noId } from "@/lib/db";
import { grantAction } from "../actions";

export default async function Page({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string; q?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const text = like(String(sp.q ?? ""));
  const users = await col("users").find({ $or: [{ email: text }, { username: text }] }, { projection: { _id: 0, password_hash: 0 } })
    .sort({ id: -1 }).limit(100).toArray();
  const active = await col("subscriptions").find({ user_id: { $in: users.map((u) => u.id) }, ends_at: { $gt: new Date() } }, noId).toArray();
  const rows = users.map((u) => ({ ...u, plans: [...new Set(active.filter((s) => s.user_id === u.id).map((s) => s.plan))].join(", ") || null }) as any);
  return <div className="space-y-4"><Flash ok={sp.ok} error={sp.error} />
    <form className="flex gap-2"><input className="input" name="q" defaultValue={sp.q} placeholder="Search email or username" aria-label="Search" /><button className="btn">Search</button></form>
    <Table head={["User", "Email", "Role", "Active plans", "Grant one year"]} empty={!rows.length}>{rows.map((u) => <tr key={u.id}><td>{u.username}</td><td>{u.email}</td><td>{u.role}</td><td>{u.plans ?? "—"}</td>
      <td><form action={grantAction} className="flex gap-2"><input type="hidden" name="userId" value={u.id} /><select name="plan" aria-label="Plan" className="input w-36"><option value="oa">OA Premium</option><option value="projects">Dev Projects</option></select><button className="btn-ghost">Grant</button></form></td></tr>)}</Table>
  </div>;
}
