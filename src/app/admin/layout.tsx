import Link from "next/link";
import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/auth";

export default async function Layout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return <div className="space-y-5">
    <nav className="flex flex-wrap gap-2 text-sm">{[["Overview", "/admin"], ["Questions", "/admin/problems"], ["Contests", "/admin/contests"], ["Jobs", "/admin/jobs"], ["Projects", "/admin/projects"], ["Users", "/admin/users"]]
      .map(([n, h]) => <Link key={h} className="btn-ghost" href={h}>{n}</Link>)}</nav>
    {children}
  </div>;
}
