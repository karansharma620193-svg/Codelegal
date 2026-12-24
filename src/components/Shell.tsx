"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Briefcase,
  Code2,
  CreditCard,
  FolderGit2,
  Home,
  ListChecks,
  Map,
  Shield,
  Trophy,
  BarChart3,
} from "lucide-react";
import type { ReactNode } from "react";
import Footer from "./Footer";

const NAV = [
  ["Home", "/", Home],
  ["Problems", "/problems", ListChecks],
  ["Contests", "/contests", Trophy],
  ["Leaderboard", "/leaderboard", BarChart3],
  ["Projects", "/projects", FolderGit2],
  ["Jobs", "/jobs", Briefcase],
  ["DSA Sheet", "/dsa-sheet", Map],
  ["Compiler", "/compiler", Code2],
  ["Pricing", "/pricing", CreditCard],
] as const;

/** The solving screen is full-height like an IDE, so it gets a slim header and no footer. */
export default function Shell({
  account,
  children,
}: {
  account: ReactNode;
  children: ReactNode;
}) {
  const path = usePathname();
  const ide = /^\/problems\/.+/.test(path);
  const wide = ide || path === "/" || path === "/dsa-sheet";
  return (
    <div
      className={
        ide
          ? "flex min-h-screen flex-col lg:h-screen lg:overflow-hidden"
          : "flex min-h-screen flex-col"
      }
    >
      <header className="relative z-30 border-b border-line bg-head shadow-xl">
        <div
          className={`flex flex-wrap items-center xl:flex-nowrap gap-x-3 gap-y-2 px-4 ${ide ? "py-1.5" : "mx-auto max-w-[1440px] py-3"}`}
        >
          <Link href="/" className="flex items-center gap-3">
            <span className="relative">
              <Shield
                className={ide ? "h-6 w-6 text-brand" : "h-8 w-8 text-brand"}
              />
              <span className="absolute -right-1 -top-1 h-2.5 w-2.5 animate-pulse rounded-full bg-brand" />
            </span>
            {!ide && (
              <span>
                <span className="block text-lg font-bold leading-tight">
                  Code Legal
                </span>
                <span className="block text-xs text-muted">
                  OA &amp; contest platform
                </span>
              </span>
            )}
          </Link>
          <nav className="order-last flex w-full gap-1 overflow-x-auto text-sm xl:order-none xl:w-auto xl:min-w-0 xl:flex-1">
            {NAV.map(([name, href, Icon]) => {
              const on = href === "/" ? path === "/" : path.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={on ? "page" : undefined}
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2 py-1.5 ${on ? "border-edge bg-raised text-brand" : "border-transparent text-muted hover:bg-panel hover:text-ink"}`}
                >
                  {!ide && <Icon className="hidden h-4 w-4 2xl:block" />}
                  {name}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-3 whitespace-nowrap text-sm">
            {account}
          </div>
        </div>
      </header>
      <main
        className={
          ide
            ? "min-h-0 flex-1 p-2"
            : wide
              ? "flex-1"
              : "mx-auto w-full max-w-7xl flex-1 px-4 py-8"
        }
      >
        {children}
      </main>
      {!ide && <Footer />}
    </div>
  );
}
