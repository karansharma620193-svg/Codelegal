import Link from "next/link";
import { ArrowRight, Shield } from "lucide-react";

// Only pages that exist. Add Terms, Privacy, Refunds and social links here once you have them.
const COLUMNS = [
  {
    title: "Practice",
    links: [
      ["Problems", "/problems"],
      ["Contests", "/contests"],
      ["Leaderboard", "/leaderboard"],
      ["Compiler", "/compiler"],
    ],
  },
  {
    title: "Prepare",
    links: [
      ["DSA Sheet", "/dsa-sheet"],
      ["Interview experiences", "/companies"],
      ["Projects", "/projects"],
      ["Jobs", "/jobs"],
    ],
  },
  {
    title: "Code Legal",
    links: [
      ["About", "/about"],
      ["Pricing", "/pricing"],
      ["My account", "/account"],
    ],
  },
];

export default function Footer() {
  return (
    <footer className="relative mt-16 overflow-hidden border-t border-line bg-head">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[40rem] -translate-x-1/2 rounded-full bg-brand/10 blur-3xl"
      />
      <div className="relative mx-auto max-w-7xl px-4">
        <div className="flex flex-col items-start justify-between gap-5 border-b border-line py-10 md:flex-row md:items-center">
          <div>
            <p className="text-2xl font-bold">
              Ready for your next online assessment?
            </p>
            <p className="mt-1 text-sm text-muted">
              Pick a problem and start practising.
            </p>
          </div>
          <Link
            href="/problems"
            className="btn flex items-center gap-2 rounded-xl px-6 py-3"
          >
            Start solving <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-8 py-10 md:grid-cols-5">
          <div className="col-span-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-lg font-bold"
            >
              <Shield className="h-7 w-7 text-brand" /> Code Legal
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted">
              OA-style problems, rated contests, developer projects and job
              openings in one place.
            </p>
          </div>
          {COLUMNS.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <p className="mb-3 text-sm font-semibold">{c.title}</p>
              <ul className="space-y-2 text-sm">
                {c.links.map(([label, href]) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="text-muted transition hover:text-brand"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <p className="border-t border-line py-5 text-center text-xs text-muted">
          © {new Date().getFullYear()} Code Legal. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
