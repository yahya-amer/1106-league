import { MARGIN, SCORE_MARGIN } from "./config.ts";
import { ALL_PICKS, wins } from "./markets.ts";
import type { Fixture, Pick, Season } from "./types.ts";

const N = 11; // score grid 0..10 each side
const RHO = -0.08; // real football has slightly more 0-0 and 1-1 than plain Poisson

export type Expected = { h: number; a: number }; // expected goals

function poisson(l: number) {
  const out = [Math.exp(-l)];
  for (let i = 1; i < N; i++) out.push((out[i - 1] * l) / i);
  return out;
}

export function grid({ h, a }: Expected): number[][] {
  const ph = poisson(h), pa = poisson(a);
  const g = ph.map((x) => pa.map((y) => x * y));
  g[0][0] *= 1 - h * a * RHO;
  g[0][1] *= 1 + h * RHO;
  g[1][0] *= 1 + a * RHO;
  g[1][1] *= 1 - RHO;
  const sum = g.flat().reduce((s, x) => s + x, 0);
  return g.map((r) => r.map((x) => x / sum));
}

export function chance(pick: Pick, g: number[][]): number {
  let p = 0;
  for (let h = 0; h < N; h++) for (let a = 0; a < N; a++) if (wins(pick, h, a)) p += g[h][a];
  return p;
}

export function tidy(o: number): number {
  const c = Math.min(251, Math.max(1.01, o));
  return c < 10 ? Math.round(c * 100) / 100 : c < 30 ? Math.round(c * 2) / 2 : Math.round(c);
}

/** Every price for one match. Bookmaker prices win over ours where we have them. */
export function priceAll(e: Expected, book: Record<Pick, number> = {}): Record<Pick, number> {
  const g = grid(e);
  return Object.fromEntries(
    ALL_PICKS.map((p) => {
      const margin = p.startsWith("CS") ? SCORE_MARGIN : MARGIN;
      return [p, tidy(book[p] ?? 1 / (chance(p, g) * (1 + margin)))];
    }),
  );
}

/** Rate each club from this season's results, pulled towards a prior while there are few games. */
export function rate(season: { teams: Season["teams"]; fixtures: Fixture[] }) {
  const codes = Object.keys(season.teams);
  const done = season.fixtures.filter((f) => f.done && f.hs !== null && f.as !== null);
  const K = 8; // weight of the prior, in goals
  const n = done.length;
  const homeAvg = (done.reduce((s, f) => s + f.hs!, 0) + 1.55 * 60) / (n + 60);
  const awayAvg = (done.reduce((s, f) => s + f.as!, 0) + 1.3 * 60) / (n + 60);
  const prior = Object.fromEntries(
    codes.map((c) => {
      const s = Math.max(1, Math.min(5, season.teams[c].strength || 3)) - 3;
      return [c, { att: 1 + 0.13 * s, def: 1 - 0.1 * s }];
    }),
  );
  let r = structuredClone(prior);
  for (let i = 0; i < 12; i++) {
    const t = Object.fromEntries(codes.map((c) => [c, { gf: 0, xf: 0, ga: 0, xa: 0 }]));
    for (const f of done) {
      const H = t[f.h], A = t[f.a];
      if (!H || !A) continue;
      H.gf += f.hs!; H.xf += homeAvg * r[f.a].def;
      H.ga += f.as!; H.xa += awayAvg * r[f.a].att;
      A.gf += f.as!; A.xf += awayAvg * r[f.h].def;
      A.ga += f.hs!; A.xa += homeAvg * r[f.h].att;
    }
    r = Object.fromEntries(
      codes.map((c) => [c, {
        att: (t[c].gf + K * prior[c].att) / (t[c].xf + K),
        def: (t[c].ga + K * prior[c].def) / (t[c].xa + K),
      }]),
    );
  }
  return (f: Fixture): Expected => ({
    h: clamp(homeAvg * r[f.h].att * r[f.a].def),
    a: clamp(awayAvg * r[f.a].att * r[f.h].def),
  });
}
const clamp = (x: number) => Math.min(4.5, Math.max(0.2, x));

/** Find the expected goals that best explain a bookmaker's result and over/under prices. */
export function fit(book: Record<Pick, number>): Expected {
  const fair = (keys: Pick[]) => {
    const inv = keys.map((k) => 1 / book[k]);
    const s = inv.reduce((x, y) => x + y, 0);
    return keys.map((k, i) => [k, inv[i] / s] as const);
  };
  const want = [...fair(["1", "X", "2"]), ...(book["O2.5"] && book["U2.5"] ? fair(["O2.5", "U2.5"]) : [])];
  const miss = (e: Expected) => {
    const g = grid(e);
    return want.reduce((s, [k, p]) => s + (chance(k, g) - p) ** 2, 0);
  };
  let best: Expected = { h: 1.5, a: 1.2 }, err = miss(best);
  for (let step = 0.4; step > 0.01; ) {
    let moved = false;
    for (const [dh, da] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const e = { h: clamp(best.h + dh * step), a: clamp(best.a + da * step) };
      const m = miss(e);
      if (m < err) { best = e; err = m; moved = true; }
    }
    if (!moved) step /= 2;
  }
  return best;
}
