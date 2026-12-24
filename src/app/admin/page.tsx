import { requireAdmin } from "@/lib/auth";
import { col } from "@/lib/db";
import { rupees } from "@/lib/plans";

export default async function Page() {
  await requireAdmin();
  const [paid] = await col("payments").aggregate([{ $match: { status: "paid" } }, { $group: { _id: null, total: { $sum: "$amount" } } }]).toArray();
  const s = {
    users: await col("users").countDocuments(), problems: await col("problems").countDocuments(),
    submissions: await col("submissions").countDocuments(), applications: await col("applications").countDocuments(),
    subscribers: (await col("subscriptions").distinct("user_id", { ends_at: { $gt: new Date() } })).length,
    revenue: paid?.total ?? 0,
  };
  return <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
    {[["Users", s.users], ["Subscribers", s.subscribers], ["Revenue", rupees(s.revenue)], ["Questions", s.problems], ["Submissions", s.submissions], ["Job applications", s.applications]]
      .map(([l, v]) => <div key={l} className="card"><p className="text-2xl font-bold text-brand">{v}</p><p className="text-sm text-muted">{l}</p></div>)}
  </div>;
}
