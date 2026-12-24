import { redirect, notFound } from "next/navigation";
import { hasPlan } from "@/lib/access";
import { currentUser } from "@/lib/auth";
import { col } from "@/lib/db";

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!(await hasPlan(await currentUser(), "projects"))) redirect("/pricing");
  const p = await col("projects").findOne({ slug, published: true });
  if (!p?.download_url) notFound();
  redirect(p.download_url);
}
