import { MAX_GOALS, PLAYERS } from "./config.ts";
import { getSeason } from "./football.ts";
import { bankerKey, grade, isBanker, points, standings, tipKey, weekly } from "./score.ts";
import { locked, store } from "./store.ts";
import type { Fixture, FixtureView, GameState, Season, Tip, TipView } from "./types.ts";

export class Refused extends Error {}

const kicked = (f: Fixture, now: number) => f.started || f.done || (!!f.ko && Date.parse(f.ko) <= now);
const open = (f: Fixture, now: number) => !!f.ko && f.gw !== null && !kicked(f, now);

const tipsKey = (s: Season) => `tips:${s.key}`;
const bankersKey = (s: Season) => `bankers:${s.key}`;

export function currentGw(s: Season, now: number): number {
  const next = s.fixtures
    .filter((f) => f.gw !== null && f.ko && !f.done && Date.parse(f.ko) > now - 4 * 3600e3)
    .sort((a, b) => a.ko!.localeCompare(b.ko!))[0];
  return next?.gw ?? Math.max(1, ...s.fixtures.map((f) => f.gw ?? 0));
}

async function load() {
  const season = await getSeason();
  const s = store();
  const [tips, bankers] = await Promise.all([s.hall<Tip>(tipsKey(season)), s.hall<string>(bankersKey(season))]);
  return { season, now: Date.now(), books: { tips, bankers } };
}

export async function gameState(me: string): Promise<GameState> {
  const { season, now, books } = await load();
  const fixtures: FixtureView[] = season.fixtures.map((f) => {
    const shown = kicked(f, now), scored = f.hs !== null && f.as !== null && shown;
    const tips: Record<string, TipView> = {};
    const tipped: string[] = [];
    for (const p of PLAYERS) {
      const t = books.tips[tipKey(p, f.id)];
      if (!t) continue;
      tipped.push(p);
      if (p !== me && !shown) continue; // the others' predictions stay hidden until kickoff
      const banker = isBanker(books, p, f), g = scored ? grade(t, f.hs!, f.as!) : null;
      tips[p] = { h: t.h, a: t.a, banker, grade: g, pts: g ? points(g, banker) : null };
    }
    return { ...f, open: open(f, now), tips, tipped };
  });
  return {
    me, now,
    gw: currentGw(season, now),
    lastGw: Math.max(1, ...season.fixtures.map((f) => f.gw ?? 0)),
    teams: Object.fromEntries(Object.entries(season.teams).map(([k, t]) => [k, t.name])),
    fixtures,
    table: standings(PLAYERS, season.fixtures, books),
    weeks: weekly(PLAYERS, season.fixtures, books),
    scoresAt: season.at,
  };
}

const goals = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= MAX_GOALS;

function find(season: Season, id: unknown, now: number): Fixture {
  const f = typeof id === "string" ? season.fixtures.find((x) => x.id === id) : undefined;
  if (!f) throw new Refused("That match isn't on the list.");
  if (!open(f, now)) throw new Refused(`${season.teams[f.h].name} v ${season.teams[f.a].name} has kicked off, so it's locked.`);
  return f;
}

export async function saveTip(me: string, body: unknown) {
  const o = (body ?? {}) as { fixture?: unknown; h?: unknown; a?: unknown };
  if (!goals(o.h) || !goals(o.a)) throw new Refused(`A score is two whole numbers from 0 to ${MAX_GOALS}.`);
  const { season, now } = await load();
  const f = find(season, o.fixture, now);
  await store().hset(tipsKey(season), { [tipKey(me, f.id)]: { h: o.h, a: o.a } });
}

/** One banker a gameweek. It can move until the match it sits on kicks off. */
export async function saveBanker(me: string, body: unknown) {
  return locked(`banker:${me}`, async () => {
    const { season, now, books } = await load();
    const f = find(season, (body as { fixture?: unknown } | null)?.fixture, now);
    if (!books.tips[tipKey(me, f.id)]) throw new Refused("Predict the score first, then make it your banker.");
    const key = bankerKey(me, f.gw!);
    const old = season.fixtures.find((x) => x.id === books.bankers[key] && x.gw === f.gw);
    if (old && !open(old, now)) throw new Refused("Your banker for this gameweek has already kicked off.");
    if (old?.id === f.id) await store().hdel(bankersKey(season), key);
    else await store().hset(bankersKey(season), { [key]: f.id });
  });
}
