import { POSTPONED_HOURS, START_POINTS, WEEKLY_POINTS } from "./config.ts";
import { wins } from "./markets.ts";
import type { Bet, Fixture, Leg, LegStatus, Season } from "./types.ts";

// Nothing about results is stored on a bet. Status and points are always worked out from
// the bets and the scores, so a corrected score fixes every wallet by itself.

export function legStatus(leg: Leg, f: Fixture | undefined): LegStatus {
  if (!f) return "open";
  if (!f.ko || Date.parse(f.ko) - Date.parse(leg.ko) > POSTPONED_HOURS * 3600e3) return "void";
  if (!f.done || f.hs === null || f.as === null) return "open";
  return wins(leg.pick, f.hs, f.as) ? "won" : "lost";
}

export function totalOdds(legs: { odds: number }[]): number {
  return legs.reduce((x, l) => x * l.odds, 1);
}

export const returns = (stake: number, odds: number) => Math.floor(stake * odds + 1e-6);

export function betStatus(bet: Bet, fixtures: Map<string, Fixture>) {
  const legs = bet.legs.map((l) => legStatus(l, fixtures.get(l.fixture)));
  const status: LegStatus = legs.includes("lost") ? "lost"
    : legs.includes("open") ? "open"
    : legs.includes("won") ? "won" : "void";
  const live = bet.legs.filter((_, i) => legs[i] !== "void");
  const payout = status === "lost" || status === "open" ? 0 : returns(bet.stake, totalOdds(live));
  return { legs, status, payout };
}

export function standing(name: string, bets: Bet[], season: Season, startGw: number, now: number) {
  const fx = new Map(season.fixtures.map((f) => [f.id, f]));
  const weeks = season.deadlines.filter((d) => d.gw >= startGw && Date.parse(d.at) <= now).length;
  let points = START_POINTS + WEEKLY_POINTS * weeks;
  let inPlay = 0, won = 0, settled = 0, profit = 0;
  for (const b of bets) {
    if (b.user !== name) continue;
    const s = betStatus(b, fx);
    points += s.payout - b.stake;
    if (s.status === "open") { inPlay += b.stake; continue; }
    profit += s.payout - b.stake;
    if (s.status === "void") continue;
    settled++;
    if (s.status === "won") won++;
  }
  return { name, points, inPlay, won, settled, profit };
}
