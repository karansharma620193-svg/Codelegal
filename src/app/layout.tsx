import "./globals.css";
import Link from "next/link";
import type { ReactNode } from "react";
import Shell from "@/components/Shell";
import { currentUser } from "@/lib/auth";
import { logout } from "./actions";

export const metadata = { title: { default: "Code Legal", template: "%s · Code Legal" }, description: "OA practice, contests, projects and jobs." };

export default async function Layout({ children }: { children: ReactNode }) {
  const user = await currentUser();
  const account = user ? <>
    {user.role === "admin" && <Link href="/admin" className="text-brand">Admin</Link>}
    <Link href={`/u/${user.username}`} className="flex items-center gap-2">
      <span className="grid h-7 w-7 place-items-center rounded-full border border-edge bg-raised text-xs font-bold uppercase text-brand">{user.username.slice(0, 2)}</span>
      <span className="hidden sm:inline xl:hidden 2xl:inline">{user.username} · {user.rating}</span></Link>
    <Link href="/account" className="text-muted hover:text-ink">Account</Link>
    <form action={logout}><button className="cursor-pointer text-muted hover:text-ink">Sign out</button></form>
  </> : <><Link href="/login">Sign in</Link><Link href="/register" className="btn">Sign up</Link></>;
  return <html lang="en"><body className="antialiased"><Shell account={account}>{children}</Shell></body></html>;
}
