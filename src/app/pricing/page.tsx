import Checkout from "@/components/Checkout";
import { when } from "@/components/ui";
import { activeUntil } from "@/lib/access";
import { currentUser } from "@/lib/auth";
import { FREE_PROBLEM_LIMIT, PLANS, rupees, type PlanId } from "@/lib/plans";

export const metadata = { title: "Pricing" };
export default async function Page() {
  const user = await currentUser();
  const until = async (p: PlanId) => (user ? activeUntil(user.id, p) : null);
  return (
    <div><h1 className="h1 text-center">Plans</h1>
      <div className="mx-auto grid max-w-4xl gap-4 md:grid-cols-3">
        <div className="card"><h2 className="h2">Free</h2><p className="mb-4 text-3xl font-bold">₹0</p>
          <ul className="space-y-2 text-sm text-muted"><li>First {FREE_PROBLEM_LIMIT} problems</li><li>Rated contests</li><li>Compiler and DSA sheet</li><li>Job applications</li></ul></div>
        {await Promise.all((Object.keys(PLANS) as PlanId[]).map(async (id) => {
          const p = PLANS[id], end = await until(id);
          return <div key={id} className="card flex flex-col border-brand/50">
            <h2 className="h2">{p.name}</h2><p className="mb-4 text-3xl font-bold">{rupees(p.amount)}<span className="text-sm text-muted"> / year</span></p>
            <ul className="mb-4 flex-1 space-y-2 text-sm text-muted">{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
            {end && <p className="mb-2 text-sm text-brand">Active until {when(end)}</p>}
            <Checkout plan={id} label={end ? "Renew for a year" : "Buy for a year"} />
          </div>;
        }))}
      </div>
      <p className="mt-4 text-center text-xs text-muted">One-time payment for 365 days. No automatic renewal.</p>
    </div>
  );
}
