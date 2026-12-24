import type { ProblemInput } from "../src/lib/import";

/** 250 dummy questions built from a few templates. Every test case is computed, so they really judge. */
type T = { name: string; tag: string; difficulty: "Easy" | "Medium" | "Hard"; ask: (k: number) => string; solve: (a: number[], k: number) => number };
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

export const templates: T[] = [
  { name: "Array Sum", tag: "Array", difficulty: "Easy", ask: (k) => `Print the sum of all elements, plus ${k}.`, solve: (a, k) => sum(a) + k },
  { name: "Count Above", tag: "Array", difficulty: "Easy", ask: (k) => `Print how many elements are greater than ${k}.`, solve: (a, k) => a.filter((x) => x > k).length },
  { name: "Scaled Maximum", tag: "Math", difficulty: "Easy", ask: (k) => `Print the largest element multiplied by ${k}.`, solve: (a, k) => Math.max(...a) * k },
  { name: "Distinct Remainders", tag: "Hash Table", difficulty: "Medium", ask: (k) => `Print the number of distinct values of |x| mod ${k + 1}.`, solve: (a, k) => new Set(a.map((x) => Math.abs(x) % (k + 1))).size },
  { name: "Best Window", tag: "Sliding Window", difficulty: "Medium", ask: (k) => `Print the largest sum of ${(k % 3) + 2} consecutive elements.`, solve: (a, k) => { const w = (k % 3) + 2; return Math.max(...a.slice(0, a.length - w + 1).map((_, i) => sum(a.slice(i, i + w)))); } },
  { name: "Best Subarray", tag: "Dynamic Programming", difficulty: "Hard", ask: (k) => `Print the largest sum of a non-empty contiguous subarray, plus ${k}.`, solve: (a, k) => { let best = -Infinity, cur = 0; for (const x of a) { cur = Math.max(x, cur + x); best = Math.max(best, cur); } return best + k; } },
];
const arrays = [[4, -2, 7, 1, 9], [5, 5, 5, 5], [-8, -3, -10, -1, -6], [12, 0, -4, 6, 3, 8, -9, 2], [100, -50, 25, 75, -125, 60, 10]];
const companies = ["Acme (Demo)", "Globex (Demo)", "Initech (Demo)", "Umbrella (Demo)"];

export function demoProblems(count = 250): ProblemInput[] {
  return Array.from({ length: count }, (_, i) => {
    const t = templates[i % templates.length], k = Math.floor(i / templates.length) + 1;
    return {
      number: i + 1, slug: `demo-${i + 1}`, title: `${t.name} ${k}`, difficulty: t.difficulty, tags: [t.tag],
      companies: i % 3 === 0 ? [companies[i % companies.length]] : [], source: "Dummy data",
      statement: `This is a **dummy question** for testing the platform.\n\n${t.ask(k)}\n\n**Input:** the first line has n, the second has n space separated integers.\n\n**Constraints:**\n\n- 4 ≤ n ≤ 100000\n- -10000 ≤ each element ≤ 10000`,
      editorial: "Dummy editorial. A single pass, or a sliding window for window questions, is enough.",
      tests: arrays.map((a, j) => ({ input: `${a.length}\n${a.join(" ")}\n`, expected: String(t.solve(a, k)), sample: j === 0 })),
    };
  });
}
