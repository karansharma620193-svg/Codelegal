import { notFound } from "next/navigation";
import Markdown from "@/components/Markdown";
import { Upgrade } from "@/components/ui";
import { hasPlan } from "@/lib/access";
import { currentUser } from "@/lib/auth";
import { col, noId } from "@/lib/db";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await col("projects").findOne<any>({ slug, published: true }, noId);
  if (!p) notFound();
  const ok = await hasPlan(await currentUser(), "projects");
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="h1">{p.title}</h1><p className="text-muted">{p.summary}</p>
      <p><span className="tag mr-1">{p.level}</span>{p.stack.map((s: string) => <span key={s} className="tag mr-1">{s}</span>)}</p>
      {ok ? <div className="card"><Markdown text={p.content} />{p.download_url && <a className="btn mt-4" href={`/projects/${p.slug}/download`}>Get source code</a>}</div>
        : <Upgrade what="The build guide and source are for subscribers" plan="Dev Projects" />}
    </div>
  );
}
