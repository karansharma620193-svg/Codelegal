import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { validSignature } from "../src/lib/billing";
import { judge } from "../src/lib/judge";
import { Problem } from "../src/lib/import";
import { rateContest, standings } from "../src/lib/rating";
import { streaks } from "../src/lib/streak";
import { demoProblems, templates } from "../scripts/demo-data";

test("template answers match hand-worked values", () => {
  assert.deepEqual(templates.map((t) => t.solve([4, -2, 7, 1, 9], 1)), [20, 3, 9, 2, 17, 20]);
});
test("demo questions are valid and unique", () => {
  const all = demoProblems();
  all.forEach((p) => Problem.parse(p));
  assert.equal(new Set(all.map((p) => p.slug)).size, 250);
});
test("standings: score, then penalty; compile errors are free", () => {
  const s = (userId: number, verdict: string, min: number) => ({ userId, problemId: 1, verdict, atMs: min * 60000 });
  const t = standings([s(1, "Wrong Answer", 1), s(1, "Compile Error", 2), s(1, "Accepted", 10), s(2, "Accepted", 12), s(3, "Wrong Answer", 3)], new Map([[1, 100]]), 0);
  assert.deepEqual(t.map((r) => [r.userId, r.score, r.penalty, r.rank]), [[2, 100, 12, 1], [1, 100, 15, 2], [3, 0, 0, 3]]);
});
test("rating: winner gains, loser drops, equal players are zero-sum", () => {
  const [a, b] = rateContest([{ userId: 1, rating: 1500, played: 0, rank: 1 }, { userId: 2, rating: 1500, played: 0, rank: 2 }]);
  assert.equal(a.newRating, 1580);
  assert.equal(b.newRating, 1420);
});
test("streaks", () => {
  assert.deepEqual(streaks(["2026-01-01", "2026-01-02", "2026-01-03", "2026-01-09"], "2026-01-10"), { current: 1, best: 3 });
});
test("payment signature", () => {
  const sig = createHmac("sha256", "s").update("order|pay").digest("hex");
  assert.ok(validSignature("order|pay", sig, "s"));
  assert.ok(!validSignature("order|other", sig, "s"));
});
test("local judge verdicts in all four languages", async () => {
  process.env.ALLOW_UNSAFE_LOCAL_JUDGE = "true";
  const tests = [{ input: "2 3\n", expected: "5" }];
  const ok = {
    python: "print(sum(map(int,input().split())))",
    javascript: "console.log(require('fs').readFileSync(0,'utf8').trim().split(' ').reduce((a,b)=>a+ +b,0))",
    cpp: "#include <iostream>\nint main(){int a,b;std::cin>>a>>b;std::cout<<a+b;}",
    java: "public class Main{public static void main(String[] x){var s=new java.util.Scanner(System.in);System.out.println(s.nextInt()+s.nextInt());}}",
  } as const;
  for (const [lang, code] of Object.entries(ok))
    assert.equal((await judge(lang as keyof typeof ok, code, tests, 5000)).verdict, "Accepted", lang);
  assert.equal((await judge("python", "print(6)", tests, 3000)).verdict, "Wrong Answer");
  assert.equal((await judge("python", "1/0", tests, 3000)).verdict, "Runtime Error");
  assert.equal((await judge("python", "while True: pass", tests, 1000)).verdict, "Time Limit Exceeded");
  assert.equal((await judge("cpp", "int main(){", tests, 3000)).verdict, "Compile Error");
});
