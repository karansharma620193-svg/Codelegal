/**
 * OnlineCompiler.io — https://onlinecompiler.io/docs
 * "Run" uses run-code-sync (full output). "Submit" uses run-tests (their checker compares).
 */
const BASE = () => process.env.ONLINECOMPILER_URL || "https://api.onlinecompiler.io";
const COMPILERS = { cpp: "g++-15", java: "openjdk-25", python: "python-3.14", javascript: "nodejs-24" } as const;
export type OcLang = keyof typeof COMPILERS;

// TEST KEY: remove before going live
export const OC_KEY = "c7af7a7f8ba5a525b26ced6ea3b40c52";

export class JudgeBusy extends Error {}

async function call(path: string, body: object) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${BASE()}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: OC_KEY },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(75_000),
    });
    if (res.ok) return res.json();
    // 429/503 run nothing, so retrying is safe. A short Retry-After is worth waiting for.
    if (res.status === 429 || res.status === 503) {
      const wait = Number(res.headers.get("retry-after") || NaN);
      if (attempt < 3 && wait >= 0 && wait <= 10) {
        await new Promise((r) => setTimeout(r, wait * 1000));
        continue;
      }
      throw new JudgeBusy(`OnlineCompiler limit reached (${res.status})`);
    }
    throw new Error(`OnlineCompiler responded ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }
}

export async function ocRun(lang: OcLang, code: string, input: string, limitMs: number) {
  const d = await call("/api/run-code-sync/", { compiler: COMPILERS[lang], code, input, time_limit: limitMs / 1000 });
  return {
    status: d.exit_code === 0 ? ("ok" as const) : d.exit_code === 124 ? ("tle" as const) : ("runtime_error" as const),
    stdout: String(d.output ?? ""),
    stderr: String(d.error ?? ""),
    timeMs: Math.round(Number(d.time ?? 0) * 1000),
  };
}

const VERDICTS: Record<string, string> = {
  wrong_answer: "Wrong Answer", compilation_error: "Compile Error", runtime_error: "Runtime Error",
  time_limit_exceeded: "Time Limit Exceeded", memory_limit_exceeded: "Memory Limit Exceeded",
  output_limit_exceeded: "Output Limit Exceeded",
};
// The free plan allows 32 tests per request; smaller batches also fit slow languages in their 60s budget.
const BATCH = 16;

export async function ocJudge(lang: OcLang, code: string, tests: { input: string; expected: string }[], limitMs: number) {
  let passed = 0, runtimeMs = 0;
  for (let at = 0; at < tests.length; at += BATCH) {
    const d = await call("/api/run-tests/", {
      compiler: COMPILERS[lang], code, time_limit: limitMs / 1000,
      checker: "trim", stop_on_failure: true,
      tests: tests.slice(at, at + BATCH).map((t) => ({ input: t.input, expected_output: t.expected })),
    });
    for (const t of d.tests ?? []) runtimeMs = Math.max(runtimeMs, Math.round(Number(t.time ?? 0) * 1000));
    passed += Number(d.passed ?? 0);
    if (d.verdict !== "accepted") {
      const failed = (d.tests ?? []).find((t: { verdict: string }) => t.verdict !== "accepted");
      return {
        verdict: VERDICTS[d.verdict] ?? "Judge Error", passed, total: tests.length, runtimeMs,
        error: String(d.compile_error ?? failed?.error ?? ""),
      };
    }
  }
  const all = tests.length > 0 && passed === tests.length;
  return { verdict: all ? "Accepted" : "Judge Error", passed, total: tests.length, runtimeMs, error: "" };
}