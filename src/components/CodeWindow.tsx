"use client";
import { useEffect, useState } from "react";

const CODE = `def two_sum(nums, target):
    seen = {}
    for i, num in enumerate(nums):
        need = target - num
        if need in seen:
            return [seen[need], i]
        seen[num] = i
    return []`;

/** The typing code window from the original home page. */
export default function CodeWindow() {
  const [n, setN] = useState(CODE.length);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let i = 0;
    const t = setInterval(() => { i = i > CODE.length + 40 ? 0 : i + 1; setN(i); }, 45);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="min-w-0 overflow-hidden rounded-2xl border border-line bg-head shadow-2xl shadow-brand/10">
      <div className="flex items-center gap-2 border-b border-line px-5 py-4">
        {["bg-red-500", "bg-yellow-400", "bg-green-500"].map((c) => <span key={c} className={`h-3 w-3 rounded-full ${c}`} />)}
        <span className="ml-3 font-mono text-sm">&gt;_ Two Sum Problem - Python</span>
      </div>
      <pre aria-label="Sample Python solution" className="h-72 overflow-x-auto p-6 font-mono text-sm leading-7">{CODE.slice(0, n)}<span className="cursor-blink bg-brand"> </span></pre>
    </div>
  );
}
