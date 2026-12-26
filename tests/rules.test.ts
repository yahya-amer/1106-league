import assert from "node:assert/strict";
import { test } from "node:test";
import { clubCode, readBook } from "../lib/football.ts";
import { chance, fit, grid, priceAll, rate } from "../lib/odds.ts";
import { betStatus, standing } from "../lib/settle.ts";
import { ALL_PICKS, wins } from "../lib/markets.ts";
import type { Bet, Fixture, Season } from "../lib/types.ts";

const KO = "2026-12-26T15:00:00Z";
const fx = (id: string, hs: number | null, as: number | null, o: Partial<Fixture> = {}): Fixture =>
  ({ id, gw: 18, ko: KO, h: id.slice(0, 3), a: id.slice(4), hs, as, started: hs !== null, done: hs !== null, ...o });
const map = (...f: Fixture[]) => new Map(f.map((x) => [x.id, x]));
const bet = (stake: number, ...legs: [string, string, number][]): Bet =>
  ({ id: "x", user: "Aley", at: 0, stake, legs: legs.map(([fixture, pick, odds]) => ({ fixture, pick, odds, ko: KO })) });

test("a single pays stake times odds", () => {
  const s = betStatus(bet(100, ["ARS-CHE", "1", 2.35]), map(fx("ARS-CHE", 2, 0)));
  assert.deepEqual([s.status, s.payout], ["won", 235]);
});
test("a combo multiplies the odds and one miss loses it", () => {
  const b = bet(100, ["ARS-CHE", "1", 2], ["LIV-EVE", "O2.5", 1.8]);
  assert.equal(betStatus(b, map(fx("ARS-CHE", 1, 0), fx("LIV-EVE", 2, 1))).payout, 360);
  assert.equal(betStatus(b, map(fx("ARS-CHE", 1, 0), fx("LIV-EVE", 1, 1))).status, "lost");
  assert.equal(betStatus(b, map(fx("ARS-CHE", 0, 0), fx("LIV-EVE", null, null))).status, "lost");
  assert.equal(betStatus(b, map(fx("ARS-CHE", 1, 0), fx("LIV-EVE", null, null))).status, "open");
});
test("a postponed match is refunded, and drops out of a combo", () => {
  const off = fx("LIV-EVE", null, null, { ko: null, gw: null });
  assert.deepEqual(betStatus(bet(50, ["LIV-EVE", "1", 3]), map(off)), { legs: ["void"], status: "void", payout: 50 });
  assert.equal(betStatus(bet(50, ["LIV-EVE", "1", 3], ["ARS-CHE", "1", 2]), map(off, fx("ARS-CHE", 1, 0))).payout, 100);
  const late = fx("LIV-EVE", 3, 0, { ko: "2027-02-02T20:00:00Z" });
  assert.equal(betStatus(bet(50, ["LIV-EVE", "1", 3]), map(late)).status, "void");
});
test("a live match does not settle early", () => {
  assert.equal(betStatus(bet(10, ["ARS-CHE", "2", 3]), map(fx("ARS-CHE", 4, 0, { done: false }))).status, "open");
});
test("wallet: opening points, weekly points, stakes and winnings", () => {
  const season = { key: "2026", teams: {}, ids: {}, at: 0, teamsAt: 0,
    deadlines: [17, 18, 19].map((gw) => ({ gw, at: `2026-12-${gw + 6}T10:00:00Z` })),
    fixtures: [fx("ARS-CHE", 2, 0), fx("LIV-EVE", null, null)] } as Season;
  const bets = [bet(100, ["ARS-CHE", "1", 2.35]), bet(60, ["LIV-EVE", "1", 2]), bet(40, ["ARS-CHE", "X", 3])];
  const s = standing("Aley", bets, season, 18, Date.parse("2026-12-24T12:00:00Z"));
  assert.deepEqual(s, { name: "Aley", points: 1000 + 200 - 200 + 235, inPlay: 60, won: 1, settled: 2, profit: 95 });
});
test("every pick is priced with a small edge against the player", () => {
  const e = { h: 1.7, a: 1.1 }, g = grid(e), p = priceAll(e);
  for (const k of ALL_PICKS) {
    assert.ok(p[k] > 1, k);
    if (p[k] < 100) assert.ok(p[k] * chance(k, g) < 1, k);
  }
  for (let h = 0; h < 6; h++) for (let a = 0; a < 6; a++) {
    assert.equal([..."1X2"].filter((k) => wins(k, h, a)).length, 1);
    assert.notEqual(wins("O2.5", h, a), wins("U2.5", h, a));
    assert.notEqual(wins("BY", h, a), wins("BN", h, a));
  }
});
test("fit recovers expected goals from bookmaker prices", () => {
  const e = fit(priceAll({ h: 2.1, a: 0.9 }));
  assert.ok(Math.abs(e.h - 2.1) < 0.12 && Math.abs(e.a - 0.9) < 0.12, JSON.stringify(e));
});
test("a winning club is rated above a losing one", () => {
  const teams = { AAA: { name: "A", strength: 3 }, BBB: { name: "B", strength: 3 } };
  const x = rate({ teams, fixtures: Array.from({ length: 6 }, () => fx("AAA-BBB", 3, 0)) })(fx("BBB-AAA", null, null));
  assert.ok(x.a > x.h);
});
test("bookmaker club names match the fixture list", () => {
  const names: Record<string, [string, string]> = {
    ARS: ["Arsenal", "Arsenal"], AVL: ["Aston Villa", "Aston Villa"], BOU: ["Bournemouth", "AFC Bournemouth"],
    BRE: ["Brentford", "Brentford"], BHA: ["Brighton", "Brighton and Hove Albion"], CHE: ["Chelsea", "Chelsea"],
    COV: ["Coventry", "Coventry City"], CRY: ["Crystal Palace", "Crystal Palace"], EVE: ["Everton", "Everton"],
    FUL: ["Fulham", "Fulham"], HUL: ["Hull", "Hull City"], IPS: ["Ipswich", "Ipswich Town"], LEE: ["Leeds", "Leeds United"],
    LIV: ["Liverpool", "Liverpool"], MCI: ["Man City", "Manchester City"], MUN: ["Man Utd", "Manchester United"],
    NEW: ["Newcastle", "Newcastle United"], NFO: ["Nott'm Forest", "Nottingham Forest"], SUN: ["Sunderland", "Sunderland"],
    TOT: ["Spurs", "Tottenham Hotspur"],
  };
  const teams = Object.fromEntries(Object.entries(names).map(([c, [n]]) => [c, { name: n, strength: 3 }]));
  for (const [code, [, theirs]] of Object.entries(names)) assert.equal(clubCode(theirs, teams), code);
  const by = readBook([{ home_team: "Manchester City", away_team: "Tottenham Hotspur", bookmakers: [
    { markets: [{ key: "h2h", outcomes: [{ name: "Manchester City", price: 1.5 }, { name: "Tottenham Hotspur", price: 6 }, { name: "Draw", price: 4.5 }] }] }] }], teams);
  assert.equal(by["MCI-TOT"].book["1"], 1.5);
});
