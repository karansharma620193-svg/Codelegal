import Link from "next/link";
import type { ReactNode } from "react";

export const diffColor = { Easy: "text-emerald-400", Medium: "text-amber-400", Hard: "text-rose-400" } as Record<string, string>;
export const verdictColor = (v: string) => (v === "Accepted" ? "text-emerald-400" : "text-rose-400");
export const when = (d: Date | string) =>
  new Date(d).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) + " IST";

export function Flash({ error, ok }: { error?: string; ok?: string }) {
  if (!error && !ok) return null;
  return <p role="alert" className={`mb-4 rounded-lg border px-3 py-2 text-sm ${error ? "border-rose-500/50 text-rose-300" : "border-brand/50 text-brand"}`}>{error ?? ok}</p>;
}
export function Table({ head, children, empty }: { head: string[]; children: ReactNode; empty?: boolean }) {
  return (
    <div className="card overflow-x-auto p-0">
      <table><thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table>
      {empty && <p className="p-5 text-sm text-muted">Nothing here yet.</p>}
    </div>
  );
}
export function Upgrade({ what, plan }: { what: string; plan: string }) {
  return (
    <div className="card text-center">
      <p className="mb-1 text-lg font-semibold">🔒 {what}</p>
      <p className="mb-4 text-sm text-muted">Included in {plan}.</p>
      <Link className="btn" href="/pricing">See plans</Link>
    </div>
  );
}
