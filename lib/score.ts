import { BANKER, POINTS } from "./config.ts";
import type { Fixture, Grade, Standing, Tip } from "./types.ts";

// Nothing about results is stored with a prediction. Points are always worked out from
// the predictions and the scores, so a corrected score fixes the table by itself.

export function grade(tip: Tip, hs: number, as: number): Grade {
  if (tip.h === hs && tip.a === as) return "exact";
  if (Math.sign(tip.h - tip.a) !== Math.sign(hs - as)) return "miss";
  return tip.h - tip.a === hs - as ? "margin" : "result";
}

export const points = (g: Grade, banker: boolean) => (g === "miss" ? 0 : POINTS[g]) * (banker ? BANKER : 1);

export const tipKey = (user: string, fixture: string) => `${user}|${fixture}`;
export const bankerKey = (user: string, gw: number) => `${user}|${gw}`;

type Books = { tips: Record<string, Tip>; bankers: Record<string, string> };

export const isBanker = (b: Books, user: string, f: Fixture) => f.gw !== null && b.bankers[bankerKey(user, f.gw)] === f.id;

/** Points for each gameweek and player, from finished matches only. */
export function weekly(players: readonly string[], fixtures: Fixture[], b: Books) {
  const weeks: Record<number, Record<string, number>> = {};
  for (const f of fixtures) {
    if (!f.done || f.gw === null || f.hs === null || f.as === null) continue;
    const w = (weeks[f.gw] ??= Object.fromEntries(players.map((p) => [p, 0])));
    for (const p of players) {
      const t = b.tips[tipKey(p, f.id)];
      if (t) w[p] += points(grade(t, f.hs, f.as), isBanker(b, p, f));
    }
  }
  return weeks;
}

/** The table: most points first, then most exact scores. */
export function standings(players: readonly string[], fixtures: Fixture[], b: Books): Standing[] {
  const weeks = weekly(players, fixtures, b);
  const open = new Set(fixtures.filter((f) => f.gw !== null && !f.done).map((f) => f.gw));
  const rows = players.map((name) => {
    const row: Standing = { name, points: 0, exact: 0, right: 0, played: 0, weeksWon: 0 };
    for (const f of fixtures) {
      const t = b.tips[tipKey(name, f.id)];
      if (!t || !f.done || f.hs === null || f.as === null) continue;
      const g = grade(t, f.hs, f.as);
      row.played++;
      row.points += points(g, isBanker(b, name, f));
      if (g === "exact") row.exact++;
      if (g !== "miss") row.right++;
    }
    // A week is won once all its matches are over. A tie at the top is shared.
    for (const [gw, w] of Object.entries(weeks)) {
      const best = Math.max(...Object.values(w));
      if (!open.has(+gw) && best > 0 && w[name] === best) row.weeksWon++;
    }
    return row;
  });
  return rows.sort((x, y) => y.points - x.points || y.exact - x.exact);
}
