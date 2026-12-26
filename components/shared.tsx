"use client";
import { useId } from "react";
import { PLAYERS } from "@/lib/config";
import { BAND, CX, CY, MID, OUT, at, percents, placeLabels } from "./fan";

export const PAINT: Record<string, { bg: string; ink: string }> = {
  Yahya: { bg: "#45D9F3", ink: "#04202A" },
  Youssef: { bg: "#FFD24A", ink: "#2A1C00" },
  Aley: { bg: "#BCA6FF", ink: "#170A3A" },
  Ahmed: { bg: "#FF9466", ink: "#2E1000" },
};
export const GREY = "#8C7A96";

export const num = (n: number) => n.toLocaleString("en-GB");
export const odds = (n: number) => (n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : num(Math.round(n)));
export const pts = (n: number) => `${num(n)} ${n === 1 ? "point" : "points"}`;

export async function call<T>(url: string, method = "GET", body?: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch(url, {
      method, cache: "no-store",
      ...(body === undefined ? {} : { body: JSON.stringify(body), headers: { "Content-Type": "application/json" } }),
    });
  } catch {
    throw new Error("No connection. Check your internet and try again.");
  }
  const data = await r.json().catch(() => null);
  if (!r.ok || !data) throw new Error(data?.error ?? "The server didn't answer properly. Try again.");
  return data;
}

// The stripes of the painted wall, left to right, with their measured widths.
const STRIPES: [string, number][] = [
  ["-", 60], ["Yahya", 210], ["Ahmed", 125], ["-", 135], ["Yahya", 65], ["Youssef", 125], ["Aley", 130],
  ["Ahmed", 65], ["-", 65], ["Yahya", 130], ["Youssef", 62], ["Aley", 125], ["Ahmed", 65], ["-", 130],
  ["Yahya", 65], ["Youssef", 190], ["Aley", 62], ["Ahmed", 130], ["Youssef", 65], ["Aley", 60],
];

type Shares = { name: string; points: number; inPlay: number }[];

/** Each cousin's colour covers as much of the wall as their share of all the points. */
function layout(table: Shares) {
  const amount: Record<string, number> = { "-": table.reduce((s, p) => s + p.inPlay, 0) };
  for (const p of table) amount[p.name] = Math.max(0, p.points);
  const all = Object.values(amount).reduce((a, b) => a + b, 0) || 1;
  const own: Record<string, number> = {};
  for (const [k, w] of STRIPES) own[k] = (own[k] ?? 0) + w;
  let x = 0;
  return STRIPES.map(([k, w]) => {
    const width = (1000 * (amount[k] ?? 0) * w) / own[k] / all;
    const bar = { k, x, width };
    x += width;
    return bar;
  });
}
const paint = (k: string) => (k === "-" ? GREY : PAINT[k].bg);

/** The numbers 1106, painted by the live standings. */
export function Logo({ table }: { table: Shares }) {
  const id = useId();
  return (
    <svg className="logo" viewBox="0 0 1000 262" role="img" aria-label="1106">
      <clipPath id={id}><text x="0" y="256" fontSize="346" fontWeight="800" textLength="1000" lengthAdjust="spacingAndGlyphs">1106</text></clipPath>
      <g clipPath={`url(#${id})`}>
        {layout(table.map((p) => ({ ...p, points: table.some(worth) ? worth(p) : 1, inPlay: 0 }))).map((b, i) => <rect key={i} x={b.x} y="0" width={b.width + 0.6} height="262" fill={paint(b.k)} />)}
      </g>
    </svg>
  );
}

type Row = Shares[number];
export const worth = (p: Row) => p.points + p.inPlay;

const ARC = `M ${CX - MID} ${CY} A ${MID} ${MID} 0 0 1 ${CX + MID} ${CY}`;
const slice = (from: number, length: number) => ({ strokeDasharray: `${length} 2000`, strokeDashoffset: -from });

/** The peacock's tail. Each angle is an exact share of every point in the game: close stitching is free, open threads are on open bets. */
export function ShareFan({ table }: { table: Shares }) {
  const id = useId();
  const sum = table.reduce((s, p) => s + worth(p), 0), all = sum || 1;
  const held = table.reduce((s, p) => s + p.inPlay, 0);
  let from = 0;
  // Always the same order as the membership cards, so each player keeps their place. Rank is the list below.
  const parts = PLAYERS.map((name) => {
    const p = table.find((q) => q.name === name)!;
    const free = (p.points / all) * 1000, held = (p.inPlay / all) * 1000;
    const part = { ...p, from, free, held, share: (free + held) / 10 };
    from += free + held;
    return part;
  });
  const shown = percents(parts.map((p) => p.share));
  const labels = placeLabels(parts.filter((p) => worth(p) > 0).map((p) => ({ key: p.name, mid: p.from + (p.free + p.held) / 2 })));
  return (
    <figure className="fan">
      <svg viewBox="0 -26 440 222" role="img"
        aria-label={parts.map((p) => `${p.name} ${p.share.toFixed(1)}%, ${num(p.points)} free and ${num(p.inPlay)} on open bets`).join(". ")}>
        <defs>
          <radialGradient id={`${id}d`} gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r={OUT}>
            <stop offset={(MID - BAND / 2) / OUT} stopColor="#20052b" stopOpacity=".42" /><stop offset=".8" stopColor="#20052b" stopOpacity="0" />
          </radialGradient>
          <mask id={`${id}t`} maskUnits="userSpaceOnUse" x="0" y="0" width="440" height="196"><path d={ARC} pathLength={1000} fill="none" stroke="#fff" strokeWidth={BAND} strokeDasharray="2.4 10.1" /></mask>
          <mask id={`${id}r`} maskUnits="userSpaceOnUse" x="0" y="0" width="440" height="196"><path className="fan-reveal" d={ARC} pathLength={1000} fill="none" stroke="#fff" strokeWidth={BAND + 2} strokeDasharray="1000 2000" /></mask>
        </defs>
        <g fill="none" strokeWidth={BAND} mask={`url(#${id}r)`}>
          {sum === 0 && <path d={ARC} stroke="rgb(255 255 255 / .11)" />}
          {parts.map((p) => <path key={p.name} d={ARC} pathLength={1000} stroke={PAINT[p.name].bg} opacity=".13" style={slice(p.from, p.free + p.held)} />)}
          {parts.map((p) => <path key={p.name} d={ARC} pathLength={1000} stroke={PAINT[p.name].bg} style={slice(p.from, p.free)} />)}
          <path d={ARC} pathLength={1000} stroke="#20052b" strokeDasharray=".8 3.2" opacity=".38" />
          <g mask={`url(#${id}t)`}>{parts.map((p) => <path key={p.name} d={ARC} pathLength={1000} stroke={PAINT[p.name].bg} style={slice(p.from + p.free, p.held)} />)}</g>
          <path d={ARC} pathLength={1000} stroke={`url(#${id}d)`} />
        </g>
        <g aria-hidden="true">
          {labels.map((l) => {
            const edge = at(l.mid, OUT + 1), near = at(l.unit, OUT + 6), c = PAINT[l.key].bg;
            return (
              <g key={l.key} textAnchor="middle">
                {Math.abs(l.unit - l.mid) > 22 && <path className="fan-lead" d={`M ${edge.x} ${edge.y} L ${near.x} ${near.y}`} stroke={c} fill="none" />}
                <text className="fan-name" x={l.x} y={l.y - 4} fill={c}>{l.key}</text>
                <text className="fan-share" x={l.x} y={l.y + 14}>{shown[parts.findIndex((p) => p.name === l.key)]}</text>
              </g>
            );
          })}
          <text className="fan-total" style={{ fontSize: sum >= 10000 ? 32 : undefined }} x={CX} y={CY - 24} textAnchor="middle">{num(sum)}</text>
          <text className="fan-unit" x={CX} y={CY - 1} textAnchor="middle">total points</text>
        </g>
      </svg>
      <figcaption><span><i />Free to spend <b>{num(sum - held)}</b></span><span><i className="open" />On open bets <b>{num(held)}</b></span></figcaption>
    </figure>
  );
}
