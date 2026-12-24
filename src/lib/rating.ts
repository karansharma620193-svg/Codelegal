export type Ranked = { userId: number; rating: number; played: number; rank: number };

/**
 * Multi-player Elo. Each player's score is the share of opponents they beat
 * (ties count half), compared with what their rating predicted.
 */
export function rateContest(players: Ranked[]) {
  const n = players.length;
  return players.map((p) => {
    if (n < 2) return { ...p, newRating: p.rating };
    let expected = 0, actual = 0;
    for (const o of players) {
      if (o.userId === p.userId) continue;
      expected += 1 / (1 + 10 ** ((o.rating - p.rating) / 400));
      actual += p.rank < o.rank ? 1 : p.rank === o.rank ? 0.5 : 0;
    }
    const k = p.played < 6 ? 160 : 80;
    return { ...p, newRating: Math.max(0, Math.round(p.rating + (k * (actual - expected)) / (n - 1))) };
  });
}

export type Sub = { userId: number; problemId: number; verdict: string; atMs: number };

/** Score first, then penalty: minute of each solve + 5 minutes per earlier wrong try. */
export function standings(subs: Sub[], points: Map<number, number>, startMs: number) {
  const users = new Map<number, Map<number, { wrong: number; solvedAt?: number }>>();
  for (const s of [...subs].sort((a, b) => a.atMs - b.atMs)) {
    const mine = users.get(s.userId) ?? new Map();
    users.set(s.userId, mine);
    const cell = mine.get(s.problemId) ?? { wrong: 0 };
    mine.set(s.problemId, cell);
    if (cell.solvedAt !== undefined || s.verdict === "Compile Error" || s.verdict === "Judge Error") continue;
    if (s.verdict === "Accepted") cell.solvedAt = Math.floor((s.atMs - startMs) / 60000);
    else cell.wrong++;
  }
  const rows = [...users].map(([userId, cells]) => {
    let score = 0, penalty = 0;
    for (const [pid, c] of cells) {
      if (c.solvedAt === undefined) continue;
      score += points.get(pid) ?? 0;
      penalty += c.solvedAt + 5 * c.wrong;
    }
    return { userId, score, penalty, cells, rank: 0 };
  });
  rows.sort((a, b) => b.score - a.score || a.penalty - b.penalty);
  rows.forEach((r, i) => {
    const prev = rows[i - 1];
    r.rank = prev && prev.score === r.score && prev.penalty === r.penalty ? prev.rank : i + 1;
  });
  return rows;
}
