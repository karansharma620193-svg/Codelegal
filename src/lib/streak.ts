/** `days` are ISO dates (yyyy-mm-dd) with at least one submission. A streak survives until a full day is missed. */
export function streaks(days: string[], today: string) {
  const set = new Set(days.map((d) => Date.parse(d) / 86_400_000));
  let best = 0;
  for (const d of set) if (!set.has(d - 1)) { let n = 1; while (set.has(d + n)) n++; best = Math.max(best, n); }
  let d = Date.parse(today) / 86_400_000, current = 0;
  if (!set.has(d)) d--;
  while (set.has(d - current)) current++;
  return { current, best };
}
