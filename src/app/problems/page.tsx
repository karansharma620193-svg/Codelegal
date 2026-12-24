import Link from "next/link";
import Sidebar from "@/components/Sidebar";
import { diffColor } from "@/components/ui";
import { hasPlan } from "@/lib/access";
import { currentUser } from "@/lib/auth";
import { col, like, noId } from "@/lib/db";
import { reservedProblemIds } from "@/lib/queries";
import { FREE_PROBLEM_LIMIT } from "@/lib/plans";

export const metadata = { title: "Problems" };
const SIZE = 50;
type SP = { q?: string; difficulty?: string; tag?: string; company?: string; status?: string; page?: string };

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const user = await currentUser();
  const premium = await hasPlan(user, "oa");
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);
  const uid = user?.id ?? 0;
  const solvedIds: number[] = await col("submissions").distinct("problem_id", { user_id: uid, verdict: "Accepted" });
  const and: object[] = [{ published: true }, { id: { $nin: await reservedProblemIds() } }];
  if (sp.q) {
    const text = String(sp.q);
    and.push({ $or: [{ title: like(text) }, ...(/^\d+$/.test(text) ? [{ number: Number(text) }] : [])] });
  }
  if (sp.difficulty) and.push({ difficulty: String(sp.difficulty) });
  if (sp.tag) and.push({ tags: String(sp.tag) });
  if (sp.company) and.push({ companies: String(sp.company) });
  if (sp.status === "solved") and.push({ id: { $in: solvedIds } });
  if (sp.status === "todo") and.push({ id: { $nin: solvedIds } });
  if (sp.status === "saved") and.push({ id: { $in: await col("userProblems").distinct("problem_id", { user_id: uid, bookmarked: true }) } });

  const filter = { $and: and };
  const total = await col("problems").countDocuments(filter);
  const found = await col("problems").find(filter, { projection: { _id: 0, tests: 0, statement: 0, editorial: 0 } })
    .sort({ number: 1 }).skip((page - 1) * SIZE).limit(SIZE).toArray();
  const stats = new Map((await col("submissions").aggregate([
    { $match: { problem_id: { $in: found.map((p) => p.id) } } },
    { $group: { _id: "$problem_id", all: { $sum: 1 }, ok: { $sum: { $cond: [{ $eq: ["$verdict", "Accepted"] }, 1, 0] } } } },
  ]).toArray()).map((s) => [s._id, Math.round((100 * s.ok) / s.all)]));
  const rows = found.map((p) => ({ ...p, solved: solvedIds.includes(p.id), acceptance: stats.get(p.id) ?? null })) as any[];
  const facet = async (field: string, kind: string) =>
    (await col("problems").distinct(field, { published: true })).sort().map((v: string) => ({ kind, v }));
  const facets = [...(await facet("tags", "tag")), ...(await facet("companies", "company"))];
  const link = (n: number) => `?${new URLSearchParams({ ...sp, page: String(n) } as Record<string, string>)}`;
  const select = (name: keyof SP, label: string, options: string[][]) => (
    <select name={name} aria-label={label} defaultValue={sp[name] ?? ""} className="input md:w-44">
      <option value="">{label}</option>{options.map(([v, l]) => <option key={v} value={v}>{l ?? v}</option>)}
    </select>);
  const companies = facets.filter((f) => f.kind === "company");

  // sidebar: the signed-in user's progress, this month, and company counts
  const visible = { published: true, id: { $nin: await reservedProblemIds() } };
  const byLevel = await col("problems").aggregate([
    { $match: visible }, { $group: { _id: "$difficulty", all: { $sum: 1 }, done: { $sum: { $cond: [{ $in: ["$id", solvedIds] }, 1, 0] } } } },
  ]).toArray();
  const progress = ["Easy", "Medium", "Hard"].map((d) => ({ d, all: 0, done: 0, ...byLevel.find((x) => x._id === d) }));
  const companyCounts = await col("problems").aggregate([
    { $match: visible }, { $unwind: "$companies" }, { $group: { _id: "$companies", n: { $sum: 1 } } }, { $sort: { n: -1, _id: 1 } }, { $limit: 20 },
  ]).toArray();
  const tagCounts = await col("problems").aggregate([
    { $match: visible }, { $unwind: "$tags" }, { $group: { _id: "$tags", n: { $sum: 1 } } }, { $sort: { n: -1, _id: 1 } },
  ]).toArray();
  const activeDays = new Set((await col("submissions").aggregate([
    { $match: { user_id: uid } },
    { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$created_at", timezone: "Asia/Kolkata" } } } },
  ]).toArray()).map((r) => r._id as string));
  const chip = (name: keyof SP, value: string) => `?${new URLSearchParams(value ? { [name]: value } : {})}`;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="min-w-0 space-y-4">
        <h1 className="sr-only">Problems</h1>
        <div className="scroll-thin flex gap-2 overflow-x-auto pb-1 text-sm">
          <Link href="/problems" className={`shrink-0 rounded-full px-4 py-1.5 font-medium ${sp.tag ? "bg-raised" : "bg-brand text-bg"}`}>All Topics</Link>
          {tagCounts.map((t) => <Link key={t._id} href={chip("tag", t._id)} className={`shrink-0 rounded-full px-4 py-1.5 ${sp.tag === t._id ? "bg-brand text-bg" : "bg-raised"}`}>{t._id} <span className="opacity-60">{t.n}</span></Link>)}
        </div>
        <form className="flex flex-col gap-2 md:flex-row">
          <input name="q" defaultValue={sp.q} key={sp.q} placeholder="Search questions" aria-label="Search" className="input rounded-full px-4" />
          {sp.tag && <input type="hidden" name="tag" value={sp.tag} />}
          {select("difficulty", "Difficulty", [["Easy"], ["Medium"], ["Hard"]])}
          {companies.length > 0 && select("company", "Company", companies.map((f) => [f.v]))}
          {user && select("status", "Status", [["solved", "Solved"], ["todo", "Unsolved"], ["saved", "Bookmarked"]])}
          <button className="btn">Filter</button>
        </form>
        <div className="overflow-x-auto rounded-xl border border-line">
          <table>
            <thead><tr><th className="w-10">Status</th><th>Title</th><th className="w-28">Acceptance</th><th className="w-24">Difficulty</th><th className="w-8" /></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.number} className="odd:bg-panel hover:bg-raised">
                  <td title={p.solved ? "Solved" : ""} className="text-brand">{p.solved ? "✓" : ""}</td>
                  <td><Link className="font-medium hover:text-brand" href={`/problems/${p.slug}`}>{p.number}. {p.title}</Link>
                    {p.companies.map((c: string) => <span key={c} className="tag ml-2 hidden md:inline">{c}</span>)}</td>
                  <td className="text-muted">{p.acceptance === null ? "—" : `${p.acceptance}%`}</td>
                  <td className={diffColor[p.difficulty]}>{p.difficulty === "Medium" ? "Med." : p.difficulty}</td>
                  <td>{p.number > FREE_PROBLEM_LIMIT && !premium && <span title="OA Premium">🔒</span>}</td>
                </tr>))}
            </tbody>
          </table>
          {!rows.length && <p className="p-5 text-sm text-muted">No problems match these filters.</p>}
        </div>
        <div className="flex items-center gap-3 text-sm text-muted">
          <span>{total} problems</span>
          {page > 1 && <Link className="btn-ghost" href={link(page - 1)}>Previous</Link>}
          {page * SIZE < total && <Link className="btn-ghost" href={link(page + 1)}>Next</Link>}
        </div>
      </div>
      <Sidebar progress={progress} activeDays={activeDays} companies={companyCounts as { _id: string; n: number }[]} signedIn={!!user} premium={premium} />
    </div>
  );
}
