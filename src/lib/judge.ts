import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { LANGUAGES, type Lang } from "./languages";
import { ocJudge, ocRun, OC_KEY } from "./onlinecompiler";

export type Run = { status: "ok" | "compile_error" | "runtime_error" | "tle" | "judge_error"; stdout: string; stderr: string; timeMs: number };
export type Executor = (inputs: string[], stopIf: (r: Run, i: number) => boolean) => Promise<Run[]>;

const MAX_OUTPUT = 100_000;
const result = (status: Run["status"], stdout = "", stderr = "", timeMs = 0): Run => ({
  status, stdout: stdout.slice(0, MAX_OUTPUT), stderr: stderr.slice(0, 4000), timeMs,
});

export const normalize = (s: string) => s.replace(/\r/g, "").split("\n").map((l) => l.trimEnd()).join("\n").replace(/\n+$/, "");

/* ---------- Judge0 (hosted or self-hosted) ---------- */
function judge0(lang: Lang, code: string, limitMs: number): Executor {
  const url = process.env.JUDGE0_URL!;
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (process.env.JUDGE0_KEY) {
    headers["X-RapidAPI-Key"] = process.env.JUDGE0_KEY;
    headers["X-RapidAPI-Host"] = new URL(url).host;
  }
  if (process.env.JUDGE0_TOKEN) headers["X-Auth-Token"] = process.env.JUDGE0_TOKEN;
  const b64 = (s: string) => Buffer.from(s).toString("base64");
  const text = (s?: string | null) => (s ? Buffer.from(s, "base64").toString() : "");
  return async (inputs, stopIf) => {
    const out: Run[] = [];
    for (const [i, stdin] of inputs.entries()) {
      const res = await fetch(`${url}/submissions?base64_encoded=true&wait=true`, {
        method: "POST", headers, signal: AbortSignal.timeout(limitMs + 30_000),
        body: JSON.stringify({
          language_id: LANGUAGES[lang].judge0, source_code: b64(code), stdin: b64(stdin),
          cpu_time_limit: limitMs / 1000,
        }),
      });
      if (!res.ok) throw new Error(`Judge0 responded ${res.status}`);
      const d = await res.json();
      const id: number = d.status?.id;
      const status = id === 3 ? "ok" : id === 5 ? "tle" : id === 6 ? "compile_error" : id >= 7 && id <= 12 ? "runtime_error" : "judge_error";
      const r = result(status, text(d.stdout), text(d.compile_output) || text(d.stderr) || text(d.message), Math.round(Number(d.time ?? 0) * 1000));
      out.push(r);
      if (stopIf(r, i)) break;
    }
    return out;
  };
}

/* ---------- Self-hosted Piston ---------- */
function piston(lang: Lang, code: string, limitMs: number): Executor {
  const l = LANGUAGES[lang];
  return async (inputs, stopIf) => {
    const out: Run[] = [];
    for (const [i, stdin] of inputs.entries()) {
      const started = Date.now();
      const res = await fetch(`${process.env.PISTON_URL}/api/v2/execute`, {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(limitMs + 30_000),
        body: JSON.stringify({ language: l.piston, version: "*", files: [{ name: l.file, content: code }], stdin, run_timeout: limitMs }),
      });
      if (!res.ok) throw new Error(`Piston responded ${res.status}: ${await res.text()}`);
      const d = await res.json();
      const r =
        d.compile && d.compile.code !== 0 ? result("compile_error", "", d.compile.output)
        : d.run.signal === "SIGKILL" ? result("tle")
        : result(d.run.code === 0 ? "ok" : "runtime_error", d.run.stdout, d.run.stderr, d.run.wall_time ?? Date.now() - started);
      out.push(r);
      if (stopIf(r, i)) break;
    }
    return out;
  };
}

/* ---------- Local runner: NO SANDBOX, development only ---------- */
function proc(cmd: string, args: string[], cwd: string, stdin: string, timeoutMs: number) {
  return new Promise<{ code: number | null; out: string; err: string; ms: number; timedOut: boolean }>((resolve) => {
    const started = Date.now();
    // Do not leak server secrets to submitted code through the environment.
    const child = spawn(cmd, args, { cwd, env: { PATH: process.env.PATH ?? "" } as unknown as NodeJS.ProcessEnv, detached: true });
    let out = "", err = "", timedOut = false;
    const kill = () => { try { process.kill(-child.pid!, "SIGKILL"); } catch {} };
    const timer = setTimeout(() => { timedOut = true; kill(); }, timeoutMs);
    child.stdout.on("data", (d) => { out += d; if (out.length > MAX_OUTPUT) kill(); });
    child.stderr.on("data", (d) => { if (err.length < 4000) err += d; });
    child.stdin.on("error", () => {});
    child.stdin.end(stdin);
    child.on("error", (e) => { clearTimeout(timer); resolve({ code: 1, out, err: e.message, ms: 0, timedOut }); });
    child.on("close", (code) => { clearTimeout(timer); resolve({ code, out, err, ms: Date.now() - started, timedOut }); });
  });
}

function local(lang: Lang, code: string, limitMs: number): Executor {
  return async (inputs, stopIf) => {
    const dir = await mkdtemp(join(tmpdir(), "judge-"));
    try {
      const { file, localCompile, localRun } = LANGUAGES[lang];
      await writeFile(join(dir, file), code);
      if (localCompile) {
        const c = await proc(localCompile[0], localCompile.slice(1), dir, "", 30_000);
        if (c.code !== 0) return inputs.length ? [result("compile_error", "", c.err || c.out)] : [];
      }
      const out: Run[] = [];
      for (const [i, stdin] of inputs.entries()) {
        const p = await proc(localRun[0], localRun.slice(1), dir, stdin, limitMs);
        const r = result(p.timedOut ? "tle" : p.code === 0 ? "ok" : "runtime_error", p.out, p.err, p.ms);
        out.push(r);
        if (stopIf(r, i)) break;
      }
      return out;
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  };
}

function onlineCompiler(lang: Lang, code: string, limitMs: number): Executor {
  return async (inputs, stopIf) => {
    const out: Run[] = [];
    for (const [i, stdin] of inputs.entries()) {
      const d = await ocRun(lang, code, stdin, limitMs);
      const r = result(d.status, d.stdout, d.stderr, d.timeMs);
      out.push(r);
      if (stopIf(r, i)) break;
    }
    return out;
  };
}

export function executor(lang: Lang, code: string, limitMs: number): Executor {
  if (OC_KEY) return onlineCompiler(lang, code, limitMs);
  if (process.env.JUDGE0_URL) return judge0(lang, code, limitMs);
  if (process.env.PISTON_URL) return piston(lang, code, limitMs);
  if (process.env.ALLOW_UNSAFE_LOCAL_JUDGE === "true") return local(lang, code, limitMs);
  throw new Error("No judge configured. Set ONLINECOMPILER_KEY, JUDGE0_URL or PISTON_URL.");
}

const VERDICT = { ok: "Wrong Answer", compile_error: "Compile Error", runtime_error: "Runtime Error", tle: "Time Limit Exceeded", judge_error: "Judge Error" } as const;

export async function judge(lang: Lang, code: string, tests: { input: string; expected: string }[], limitMs: number) {
  if (OC_KEY) return ocJudge(lang, code, tests, limitMs);
  const passes = (r: Run, i: number) => r.status === "ok" && normalize(r.stdout) === normalize(tests[i].expected);
  const runs = await executor(lang, code, limitMs)(tests.map((t) => t.input), (r, i) => !passes(r, i));
  const failed = runs.findIndex((r, i) => !passes(r, i));
  const passed = failed === -1 ? runs.length : failed;
  const bad = runs[failed];
  const verdict = bad ? VERDICT[bad.status] : tests.length && passed === tests.length ? "Accepted" : "Judge Error";
  return { verdict, passed, total: tests.length, runtimeMs: Math.max(0, ...runs.map((r) => r.timeMs)), error: bad?.status === "ok" ? "" : bad?.stderr ?? "" };
}