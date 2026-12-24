import type { ReactNode } from "react";

/** A small, safe Markdown subset. Builds React elements only, so no raw HTML gets through. */
function inline(s: string): ReactNode[] {
  return s.split(/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g).map((p, i) => {
    if (p.startsWith("`") && p.endsWith("`") && p.length > 1) return <code key={i} className="rounded bg-black/40 px-1 text-brand">{p.slice(1, -1)}</code>;
    if (p.startsWith("**") && p.endsWith("**") && p.length > 4) return <strong key={i}>{p.slice(2, -2)}</strong>;
    const a = p.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
    if (a) return <a key={i} className="text-brand underline" href={a[2]} target="_blank" rel="noopener noreferrer">{a[1]}</a>;
    return p;
  });
}
export default function Markdown({ text }: { text: string }) {
  const out: ReactNode[] = [];
  text.replace(/\r/g, "").split(/```/).forEach((chunk, i) => {
    if (i % 2) {
      out.push(<pre key={i} className="my-3 overflow-x-auto rounded-lg bg-black/40 p-3 text-sm">{chunk.replace(/^\w*\n/, "")}</pre>);
      return;
    }
    chunk.split(/\n{2,}/).forEach((block, j) => {
      const b = block.trim(), key = `${i}-${j}`;
      if (!b) return;
      const h = b.match(/^#{1,3}\s+(.*)/);
      const lines = b.split("\n");
      if (h && lines.length === 1) out.push(<h3 key={key} className="mt-4 mb-2 font-semibold">{inline(h[1])}</h3>);
      else if (lines.every((l) => l.startsWith("- "))) out.push(<ul key={key} className="my-2 list-disc pl-5">{lines.map((l, k) => <li key={k}>{inline(l.slice(2))}</li>)}</ul>);
      else out.push(<p key={key} className="my-2 whitespace-pre-line leading-relaxed">{inline(b)}</p>);
    });
  });
  return <div className="text-sm">{out}</div>;
}
