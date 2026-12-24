import Link from "next/link";
import { diffColor } from "./ui";

type Props = {
  progress: { d: string; all: number; done: number }[]; activeDays: Set<string>;
  companies: { _id: string; n: number }[]; signedIn: boolean; premium: boolean;
};

export default function Sidebar({ progress, activeDays, companies, signedIn, premium }: Props) {
  const done = progress.reduce((n, p) => n + p.done, 0), all = progress.reduce((n, p) => n + p.all, 0);
  const R = 52, C = 2 * Math.PI * R;
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const [y, m, day] = today.split("-").map(Number);
  const blanks = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const length = new Date(Date.UTC(y, m, 0)).getUTCDate();
  let offset = 0;
  return (
    <aside className="space-y-4">
      <div className="card">
        <h2 className="mb-3 text-sm font-semibold">Your progress</h2>
        <div className="flex items-center gap-4">
          <svg viewBox="0 0 120 120" className="h-28 w-28 shrink-0" role="img" aria-label={`${done} of ${all} solved`}>
            <circle cx="60" cy="60" r={R} fill="none" stroke="#163333" strokeWidth="8" />
            {progress.map((p, i) => {
              const length = all ? (p.done / all) * C : 0, at = offset;
              offset += length;
              return <circle key={p.d} cx="60" cy="60" r={R} fill="none" strokeWidth="8" stroke={["#34d399", "#fbbf24", "#fb7185"][i]}
                strokeDasharray={`${length} ${C - length}`} strokeDashoffset={-at} transform="rotate(-90 60 60)" />;
            })}
            <text x="60" y="60" textAnchor="middle" fill="#e6ffff" fontSize="24" fontWeight="700">{done}</text>
            <text x="60" y="78" textAnchor="middle" fill="#8fa8a8" fontSize="11">/ {all} solved</text>
          </svg>
          <ul className="flex-1 space-y-1.5 text-xs">
            {progress.map((p) => <li key={p.d} className="flex justify-between rounded-lg bg-raised px-2 py-1.5"><span className={diffColor[p.d]}>{p.d}</span><span>{p.done}/{p.all}</span></li>)}
          </ul>
        </div>
        {!signedIn && <p className="mt-3 text-xs text-muted"><Link href="/login" className="text-brand">Sign in</Link> to track your progress.</p>}
      </div>
      <div className="card">
        <h2 className="mb-3 text-sm font-semibold">{new Date(Date.UTC(y, m - 1, 1)).toLocaleString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" })}</h2>
        <div className="grid grid-cols-7 gap-1 text-center text-xs">
          {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <span key={i} className="text-muted">{d}</span>)}
          {Array.from({ length: blanks }, (_, i) => <span key={`b${i}`} />)}
          {Array.from({ length }, (_, i) => {
            const date = `${today.slice(0, 8)}${String(i + 1).padStart(2, "0")}`;
            return <span key={date} title={activeDays.has(date) ? "You submitted on this day" : ""}
              className={`grid h-7 place-items-center rounded-full ${activeDays.has(date) ? "bg-brand font-bold text-bg" : i + 1 === day ? "border border-brand" : "text-muted"}`}>{i + 1}</span>;
          })}
        </div>
      </div>
      {companies.length > 0 && <div className="card">
        <h2 className="mb-3 text-sm font-semibold">Trending companies</h2>
        <div className="flex flex-wrap gap-2">
          {companies.map((c) => <Link key={c._id} href={`/problems?company=${encodeURIComponent(c._id)}`} className="rounded-full bg-raised px-3 py-1 text-xs hover:text-brand">{c._id} <span className="ml-1 rounded-full bg-brand px-1.5 text-bg">{c.n}</span></Link>)}
        </div>
      </div>}
      {!premium && <Link href="/pricing" className="card block border-brand/50 text-sm"><p className="font-semibold text-brand">Unlock OA Premium</p><p className="text-muted">Every question beyond the free ones.</p></Link>}
    </aside>
  );
}
