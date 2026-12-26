import { DAYS_AHEAD, MAX_COMBO, MIN_STAKE, PLAYERS, UNDO_MINUTES } from "./config.ts";
import { getBook, getSeason } from "./football.ts";
import { priceAll, rate } from "./odds.ts";
import { betStatus, standing, totalOdds } from "./settle.ts";
import { locked, store } from "./store.ts";
import type { Bet, BetView, Fixture, FixtureView, GameState, Season } from "./types.ts";

export class Refused extends Error {}

const kicked = (f: Fixture | undefined, now: number) =>
  !f || f.started || f.done || (!!f.ko && Date.parse(f.ko) <= now);
const canBet = (f: Fixture, now: number) =>
  !!f.ko && f.gw !== null && !kicked(f, now) && Date.parse(f.ko) - now < DAYS_AHEAD * 864e5;

const betsKey = (s: Season) => `bets:${s.key}`;

export function currentGw(s: Season, now: number): number {
  const next = s.fixtures
    .filter((f) => f.gw !== null && f.ko && !f.done && Date.parse(f.ko) > now - 4 * 3600e3)
    .sort((a, b) => a.ko!.localeCompare(b.ko!))[0];
  return next?.gw ?? Math.max(1, ...s.fixtures.map((f) => f.gw ?? 0));
}

async function load() {
  const season = await getSeason();
  const now = Date.now();
  const s = store();
  const startKey = `start:${season.key}`;
  let start = await s.get<number>(startKey);
  if (start === null) {
    // The weekly points begin with the first gameweek whose deadline is still ahead.
    const first = season.deadlines.find((d) => Date.parse(d.at) > now)?.gw ?? 99;
    await s.set(startKey, first, { nx: true });
    start = (await s.get<number>(startKey)) ?? first;
  }
  const [book, bets] = await Promise.all([getBook(season), s.hall<Bet>(betsKey(season))]);
  return { season, now, start, book, bets: Object.values(bets) };
}

function prices(season: Season, book: Awaited<ReturnType<typeof getBook>>, now: number): FixtureView[] {
  const expect = rate(season);
  return season.fixtures.map((f) => {
    if (!canBet(f, now)) return f;
    const b = book?.by[f.id];
    return { ...f, odds: b ? priceAll(b.e, b.book) : priceAll(expect(f)) };
  });
}

const undoable = (b: Bet, now: number) =>
  now - b.at < UNDO_MINUTES * 60e3 && b.legs.every((l) => Date.parse(l.ko) > now);

function view(b: Bet, me: string, fx: Map<string, Fixture>, now: number): BetView {
  const s = betStatus(b, fx);
  const hide = b.legs.map((l, i) => b.user !== me && s.legs[i] === "open" && !kicked(fx.get(l.fixture), now));
  return {
    id: b.id, user: b.user, at: b.at, stake: b.stake, status: s.status, payout: s.payout,
    legs: b.legs.map((l, i) => hide[i]
      ? { fixture: l.fixture, status: s.legs[i] }
      : { fixture: l.fixture, status: s.legs[i], pick: l.pick, odds: l.odds }),
    odds: hide.includes(true) ? null : totalOdds(b.legs.filter((_, i) => s.legs[i] !== "void")),
    canUndo: b.user === me && undoable(b, now),
  };
}

export async function gameState(me: string): Promise<GameState> {
  const { season, now, start, book, bets } = await load();
  const fx = new Map(season.fixtures.map((f) => [f.id, f]));
  return {
    me, now,
    gw: currentGw(season, now),
    lastGw: Math.max(1, ...season.fixtures.map((f) => f.gw ?? 0)),
    teams: Object.fromEntries(Object.entries(season.teams).map(([k, t]) => [k, t.name])),
    fixtures: prices(season, book, now),
    bets: bets.sort((a, b) => b.at - a.at).map((b) => view(b, me, fx, now)),
    table: PLAYERS.map((p) => standing(p, bets, season, start, now))
      .sort((a, b) => b.points + b.inPlay - (a.points + a.inPlay)),
    bookmaker: !!book && Object.keys(book.by).length > 0,
    scoresAt: season.at,
  };
}

export type Order = {
  rid: string;
  combo: boolean;
  legs: { fixture: string; pick: string; odds: number }[];
  stakes: number[]; // one per leg, or a single one for a combo
};

export function parseOrder(x: unknown): Order {
  const o = x as Order;
  const ok = o && typeof o.rid === "string" && /^[a-f0-9-]{36}$/.test(o.rid) && typeof o.combo === "boolean"
    && Array.isArray(o.legs) && o.legs.length >= 1 && o.legs.length <= 12
    && o.legs.every((l) => l && typeof l.fixture === "string" && typeof l.pick === "string" && typeof l.odds === "number")
    && Array.isArray(o.stakes) && o.stakes.length === (o.combo ? 1 : o.legs.length);
  if (!ok) throw new Refused("That bet slip didn't make sense. Clear it and try again.");
  if (!o.stakes.every((s) => Number.isSafeInteger(s) && s >= MIN_STAKE)) {
    throw new Refused(`Each stake must be a whole number, at least ${MIN_STAKE} points.`);
  }
  if (o.combo) {
    if (o.legs.length < 2 || o.legs.length > MAX_COMBO) throw new Refused(`A combo needs 2 to ${MAX_COMBO} picks.`);
    if (new Set(o.legs.map((l) => l.fixture)).size !== o.legs.length) throw new Refused("A combo can only use each match once.");
  }
  return o;
}

export async function placeBets(me: string, order: Order) {
  return locked(`bets:${me}`, async () => {
    const { season, now, start, book, bets } = await load();
    if (bets.some((b) => b.user === me && b.id.startsWith(order.rid))) return; // same tap sent twice
    const fx = new Map(prices(season, book, now).map((f) => [f.id, f]));
    const legs = order.legs.map((l) => {
      const f = fx.get(l.fixture);
      if (!f?.odds) throw new Refused(f ? `${season.teams[f.h].name} v ${season.teams[f.a].name} is closed for bets.` : "That match isn't on the list.");
      const odds = Object.hasOwn(f.odds, l.pick) ? f.odds[l.pick] : undefined;
      if (!odds) throw new Refused("That pick isn't on offer.");
      if (Math.abs(odds - l.odds) > 1e-9) throw new Refused("Some odds just changed. Check the new ones, then place your bet.");
      return { fixture: f.id, pick: l.pick, odds, ko: f.ko! };
    });
    const total = order.stakes.reduce((a, b) => a + b, 0);
    const { points } = standing(me, bets, season, start, now);
    if (total > points) throw new Refused(`That's ${total} points and you have ${points}.`);
    const made: Bet[] = order.combo
      ? [{ id: `${order.rid}-0`, user: me, at: now, stake: order.stakes[0], legs }]
      : legs.map((l, i) => ({ id: `${order.rid}-${i}`, user: me, at: now, stake: order.stakes[i], legs: [l] }));
    await store().hset(betsKey(season), Object.fromEntries(made.map((b) => [b.id, b])));
  });
}

export async function undoBet(me: string, id: string) {
  return locked(`bets:${me}`, async () => {
    const { season, now, bets } = await load();
    const b = bets.find((x) => x.id === id && x.user === me);
    if (!b) throw new Refused("That bet isn't yours to undo.");
    const fx = new Map(season.fixtures.map((f) => [f.id, f]));
    if (!undoable(b, now) || b.legs.some((l) => kicked(fx.get(l.fixture), now))) {
      throw new Refused(`Bets can only be undone in the first ${UNDO_MINUTES} minutes, before kickoff.`);
    }
    await store().hdel(betsKey(season), id);
  });
}
