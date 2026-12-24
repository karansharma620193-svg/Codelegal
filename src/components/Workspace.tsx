"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CloudUpload, Code2, Play, RotateCcw, SquareCheck, Terminal } from "lucide-react";
import Editor from "./Editor";
import Split from "./Split";
import { LANGUAGES, LANG_IDS, type Lang } from "@/lib/languages";

const store = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch {} },
};
type Case = { input: string; expected?: string };

/** Code editor on top, test cases and results below. With no problemId it is the free-form compiler. */
export default function Workspace({ problemId, signedIn, samples = [] }: { problemId?: number; signedIn: boolean; samples?: Case[] }) {
  const [lang, setLang] = useState<Lang>("cpp");
  const [code, setCode] = useState(LANGUAGES.cpp.template);
  const [tab, setTab] = useState<"case" | "result">("case");
  const [active, setActive] = useState(0);
  const [input, setInput] = useState(samples[0]?.input ?? "");
  const [edited, setEdited] = useState(!problemId);
  const [busy, setBusy] = useState<"" | "run" | "submit">("");
  const [out, setOut] = useState<any>(null);
  const router = useRouter();
  const key = (l: Lang) => `code:${problemId ?? "scratch"}:${l}`;

  useEffect(() => { setLang((store.get("lang") as Lang) in LANGUAGES ? (store.get("lang") as Lang) : "cpp"); }, []);
  useEffect(() => { setCode(store.get(key(lang)) ?? LANGUAGES[lang].template); /* eslint-disable-next-line */ }, [lang, problemId]);
  const edit = (v: string) => { setCode(v); store.set(key(lang), v); };

  async function send(mode: "run" | "submit") {
    if (!signedIn || busy) return;
    setBusy(mode); setOut(null); setTab("result");
    try {
      const res = await fetch("/api/judge", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, problemId, language: lang, code, input: edited ? input : undefined }),
      });
      setOut(await res.json());
      if (mode === "submit" && res.ok) router.refresh();
    } catch { setOut({ error: "Could not reach the server. Check your connection and try again." }); }
    setBusy("");
  }

  // Ctrl/Cmd + ' runs, Ctrl/Cmd + Enter submits; capture phase so the editor does not swallow them
  const sendRef = useRef(send);
  sendRef.current = send;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || (e.key !== "'" && e.key !== "Enter")) return;
      e.preventDefault(); e.stopPropagation();
      sendRef.current(e.key === "Enter" && problemId ? "submit" : "run");
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [problemId]);

  const pick = (i: number) => { setActive(i); setInput(samples[i].input); setEdited(false); };
  const tabClass = (on: boolean) => `flex cursor-pointer items-center gap-1.5 text-sm font-medium ${on ? "text-ink" : "text-muted"}`;
  const bar = "flex shrink-0 items-center gap-3 border-b border-line bg-raised/60 px-3 py-1.5";

  const editor = (
    <div className="flex h-[60vh] flex-col overflow-hidden rounded-lg border border-line bg-panel lg:h-full">
      <div className={bar}>
        <span className="flex items-center gap-1.5 text-sm font-medium"><Code2 className="h-4 w-4 text-brand" /> Code</span>
        <select aria-label="Language" className="cursor-pointer rounded border border-line bg-bg px-2 py-0.5 text-sm" value={lang}
          onChange={(e) => { setLang(e.target.value as Lang); store.set("lang", e.target.value); }}>
          {LANG_IDS.map((l) => <option key={l} value={l}>{LANGUAGES[l].label}</option>)}
        </select>
        <button className="ml-auto cursor-pointer text-muted hover:text-ink" title="Reset to the starting code" aria-label="Reset code" onClick={() => edit(LANGUAGES[lang].template)}><RotateCcw className="h-4 w-4" /></button>
      </div>
      <div className="min-h-0 flex-1"><Editor language={LANGUAGES[lang].monaco} value={code} onChange={edit} /></div>
    </div>
  );

  const console_ = (
    <div className="flex h-96 flex-col overflow-hidden rounded-lg border border-line bg-panel lg:h-full">
      <div className={bar}>
        <button className={tabClass(tab === "case")} onClick={() => setTab("case")}><SquareCheck className="h-4 w-4 text-brand" /> Testcase</button>
        <button className={tabClass(tab === "result")} onClick={() => setTab("result")}><Terminal className="h-4 w-4 text-brand" /> Test Result</button>
        <div className="ml-auto flex gap-2">
          {signedIn ? <>
            <button className="btn-ghost flex items-center gap-1.5 py-1" title="Ctrl + '" disabled={!!busy} onClick={() => send("run")}><Play className="h-3.5 w-3.5" />Run</button>
            {problemId && <button className="btn flex items-center gap-1.5 py-1" title="Ctrl + Enter" disabled={!!busy} onClick={() => send("submit")}><CloudUpload className="h-4 w-4" />Submit</button>}
          </> : <a className="btn py-1" href="/login">Sign in to run code</a>}
        </div>
      </div>
      <div className="scroll-thin min-h-0 flex-1 overflow-auto p-3 text-sm" aria-live="polite">
        {tab === "case" ? <div className="space-y-2">
          {samples.length > 0 && <div className="flex flex-wrap gap-2">
            {samples.map((_, i) => <button key={i} onClick={() => pick(i)} className={`cursor-pointer rounded-lg px-3 py-1 ${!edited && i === active ? "bg-raised text-ink" : "text-muted"}`}>Case {i + 1}</button>)}
            {edited && <span className="rounded-lg bg-raised px-3 py-1">Custom</span>}
          </div>}
          <p className="text-muted">Input</p>
          <textarea aria-label="Standard input" className="input h-24 font-mono" value={input} onChange={(e) => { setInput(e.target.value); setEdited(true); }} />
          {!edited && samples[active]?.expected !== undefined && <><p className="text-muted">Expected output</p><pre className="rounded-lg bg-black/40 p-2">{samples[active].expected}</pre></>}
        </div>
        : busy ? <p className="animate-pulse text-muted">{busy === "submit" ? "Judging on all test cases…" : "Running…"}</p>
        : !out ? <p className="text-muted">Run your code to see the result here.</p>
        : out.verdict ? <div className="space-y-2">
            <p className={`text-xl font-bold ${out.verdict === "Accepted" ? "text-emerald-400" : "text-rose-400"}`}>{out.verdict}</p>
            <p className="text-muted">{out.passed} / {out.total} test cases passed · Runtime {out.runtimeMs} ms</p>
            <div className="h-1.5 overflow-hidden rounded bg-line"><div className={out.verdict === "Accepted" ? "h-full bg-brand" : "h-full bg-rose-400"} style={{ width: `${(100 * out.passed) / Math.max(1, out.total)}%` }} /></div>
            {out.error && <pre className="whitespace-pre-wrap rounded-lg bg-rose-500/10 p-2 text-rose-300">{out.error}</pre>}
          </div>
        : out.results ? out.results.map((r: any, i: number) => (
            <div key={i} className="mb-3 space-y-1 font-mono">
              <p className={`font-sans font-semibold ${r.ok === false || r.status !== "ok" ? "text-rose-400" : "text-emerald-400"}`}>
                {r.expected === undefined ? (r.status === "ok" ? "Finished" : r.status.replace("_", " ")) : `Case ${i + 1}: ${r.ok ? "passed" : "failed"}`} · {r.timeMs} ms</p>
              <pre className="whitespace-pre-wrap rounded-lg bg-black/40 p-2">{r.stdout || "(no output)"}</pre>
              {r.expected !== undefined && !r.ok && <pre className="whitespace-pre-wrap rounded-lg bg-black/40 p-2 text-muted">expected:{"\n"}{r.expected}</pre>}
              {r.stderr && <pre className="whitespace-pre-wrap rounded-lg bg-rose-500/10 p-2 text-rose-300">{r.stderr}</pre>}
            </div>))
        : <p className="text-rose-300">{out.error}</p>}
      </div>
    </div>
  );
  return <Split vertical initial={62} first={editor} second={console_} />;
}
