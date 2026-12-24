import Link from "next/link";
import { ArrowRight, Briefcase, Building2, Code2, FolderGit2, Play, Sparkles, Terminal, Trophy, Unlock } from "lucide-react";
import CodeWindow from "@/components/CodeWindow";
import { col, noId } from "@/lib/db";
import { reservedProblemIds } from "@/lib/queries";
import { FREE_PROBLEM_LIMIT, PLANS, rupees } from "@/lib/plans";

export const dynamic = "force-dynamic";

export default async function Home() {
  const open = { published: true, id: { $nin: await reservedProblemIds() } };
  const s = {
    problems: await col("problems").countDocuments(open),
    jobs: await col("jobs").countDocuments({ active: true }),
    projects: await col("projects").countDocuments({ published: true }),
  };
  // the same free problem for everyone on a given day in India
  const free = { ...open, number: { $lte: FREE_PROBLEM_LIMIT } };
  const count = await col("problems").countDocuments(free);
  const day = Math.floor((Date.now() + 19_800_000) / 86_400_000);
  const daily = count ? await col("problems").findOne<any>(free, { ...noId, sort: { number: 1 }, skip: day % count }) : null;
  const stats = [
    [s.problems, "Questions", Code2, "/problems"], [s.projects, "Projects", FolderGit2, "/projects"],
    [s.jobs, "Open jobs", Briefcase, "/jobs"], [FREE_PROBLEM_LIMIT, "Free to solve", Unlock, "/pricing"],
  ] as const;
  const features = [["Rated contests", Trophy], ["Online judge", Terminal], ["Company-wise OA", Building2], ["Job portal", Briefcase]] as const;
  return (
    <div>
      <section className="bg-[radial-gradient(circle_at_50%_50%,rgba(52,211,153,0.08),transparent_55%)]">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 lg:grid-cols-2">
          <div className="space-y-7">
            <p className="flex items-center gap-3 text-lg font-semibold tracking-wide text-brand"><Sparkles className="h-6 w-6" /> Next-Gen Coding Platform</p>
            <h1 className="text-5xl font-bold leading-tight lg:text-7xl">
              <span className="bg-gradient-to-r from-[#e6ffff] to-brand bg-clip-text text-transparent">Crack Your</span><br />
              <span className="bg-gradient-to-r from-[#cceeee] to-[#5eead4] bg-clip-text text-transparent">Online</span><br />
              <span className="bg-gradient-to-r from-brand to-[#0f766e] bg-clip-text text-transparent">Assessment</span>
            </h1>
            <p className="max-w-xl text-xl leading-relaxed text-muted">Practise OA-style questions, compete in rated contests, build projects and apply for jobs in one place.</p>
            <div className="grid grid-cols-2 gap-4">
              {features.map(([label, Icon]) => <div key={label} className="flex items-center gap-3 rounded-xl border border-line bg-head p-4 text-sm font-medium"><Icon className="h-6 w-6 text-brand" />{label}</div>)}
            </div>
            <div className="flex flex-col gap-4 sm:flex-row">
              <Link href="/problems" className="flex items-center justify-center gap-3 rounded-xl border border-edge bg-raised px-8 py-4 text-lg font-bold text-brand hover:border-brand"><Play className="h-6 w-6" /> Start Coding Now <ArrowRight className="h-5 w-5" /></Link>
              <Link href="/contests" className="flex items-center justify-center gap-3 rounded-xl border border-line bg-head px-8 py-4 text-lg font-semibold hover:border-edge"><Trophy className="h-6 w-6 text-brand" /> View Contests</Link>
            </div>
            <div className="grid grid-cols-2 gap-6 pt-4 sm:grid-cols-4">
              {stats.map(([n, label, Icon, href]) => <Link key={label} href={href} className="text-center"><Icon className="mx-auto mb-2 h-8 w-8 text-brand" /><p className="text-3xl font-bold">{n}</p><p className="text-sm text-muted">{label}</p></Link>)}
            </div>
          </div>
          <CodeWindow />
        </div>
      </section>
      <section className="mx-auto max-w-7xl space-y-4 px-4 pb-16">
        {daily && <Link href={`/problems/${daily.slug}`} className="card flex items-center justify-between hover:border-brand">
          <span><span className="text-brand">Daily challenge</span> · {daily.title}</span><span className="text-muted">{daily.difficulty} →</span></Link>}
        <p className="text-center text-muted">The first {FREE_PROBLEM_LIMIT} problems are free. {PLANS.oa.name} {rupees(PLANS.oa.amount)}/year · {PLANS.projects.name} {rupees(PLANS.projects.amount)}/year. <Link className="text-brand" href="/pricing">Compare</Link></p>
      </section>
    </div>
  );
}
