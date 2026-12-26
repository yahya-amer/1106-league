import { store } from "./store.ts";
import type { Fixture, Season } from "./types.ts";

const FPL = process.env.FPL_BASE_URL || "https://fantasy.premierleague.com/api";

export class FeedError extends Error {}

type FplFixture = {
  event: number | null; kickoff_time: string | null; team_h: number; team_a: number;
  team_h_score: number | null; team_a_score: number | null;
  started: boolean | null; finished: boolean; finished_provisional: boolean;
};
type FplBase = {
  teams: { id: number; name: string; short_name: string; strength: number }[];
  events: { id: number; deadline_time: string }[];
};

async function json<T>(url: string): Promise<T> {
  const r = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
    headers: { "User-Agent": "Mozilla/5.0 (compatible; family-prediction-game)", Accept: "application/json" },
  });
  if (!r.ok) throw new FeedError(`${new URL(url).host} answered ${r.status}`);
  return r.json();
}

const seasonKey = (fs: FplFixture[]) =>
  fs.map((f) => f.kickoff_time).filter(Boolean).sort()[0]?.slice(0, 4) ?? "none";

async function download(old: Season | null): Promise<Season> {
  const raw = await json<FplFixture[]>(`${FPL}/fixtures/`);
  if (!Array.isArray(raw) || !raw.length) throw new FeedError("The fixture list came back empty");
  const key = seasonKey(raw), now = Date.now();
  let base: Pick2 = old && old.key === key && now - old.teamsAt < 6 * 3600e3 ? old : null;
  if (!base) {
    const b = await json<FplBase>(`${FPL}/bootstrap-static/`);
    base = {
      teams: Object.fromEntries(b.teams.map((t) => [t.short_name, { name: t.name, strength: t.strength }])),
      ids: Object.fromEntries(b.teams.map((t) => [t.id, t.short_name])),
      deadlines: b.events.map((e) => ({ gw: e.id, at: e.deadline_time })),
      teamsAt: now,
    };
  }
  const { teams, ids, deadlines, teamsAt } = base;
  const fixtures: Fixture[] = raw.map((f) => ({
    id: `${ids[f.team_h]}-${ids[f.team_a]}`,
    gw: f.event, ko: f.kickoff_time, h: ids[f.team_h], a: ids[f.team_a],
    hs: f.team_h_score, as: f.team_a_score,
    started: !!f.started, done: f.finished || f.finished_provisional,
  }));
  return { key, teams, ids, deadlines, fixtures, at: now, teamsAt };
}
type Pick2 = { teams: Season["teams"]; ids: Season["ids"]; deadlines: Season["deadlines"]; teamsAt: number } | null;

/** Scores and fixtures, refreshed every minute while matches are on and every ten minutes otherwise. */
export async function getSeason(): Promise<Season> {
  const s = store();
  const old = await s.get<Season>("season");
  const now = Date.now();
  const live = old?.fixtures.some((f) => {
    const ko = f.ko ? Date.parse(f.ko) : Infinity;
    return !f.done && ko < now && now < ko + 4 * 3600e3;
  });
  if (old && now - old.at < (live ? 60e3 : 600e3)) return old;
  // One visitor refreshes, the others keep the last copy. The 20 s hold also spaces out retries.
  if (old && !(await s.set("lock:feed", 1, { nx: true, ex: 20 }))) return old;
  try {
    const fresh = await download(old);
    await s.set("season", fresh);
    return fresh;
  } catch (e) {
    console.error("Fixture feed failed:", e);
    if (old) return old;
    throw new FeedError("The Premier League fixture feed isn't answering. Try again in a minute.");
  }
}
