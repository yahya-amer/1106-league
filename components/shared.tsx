"use client";
import { useId } from "react";

export const PAINT: Record<string, { bg: string; ink: string }> = {
  Yahya: { bg: "#3DD6F5", ink: "#04202A" },
  Youssef: { bg: "#FFD23F", ink: "#2A1C00" },
  Aley: { bg: "#B79CFF", ink: "#170A3A" },
  Ahmed: { bg: "#FF8A5C", ink: "#2E1000" },
};
export const paint = (p: string) => ({ "--c": PAINT[p].bg, "--ink": PAINT[p].ink }) as React.CSSProperties;

export const num = (n: number) => n.toLocaleString("en-GB");
export const pts = (n: number) => `${num(n)} ${n === 1 ? "pt" : "pts"}`;
export const ordinal = (n: number) => `${n}${n % 100 >> 3 === 1 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;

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
  ["Yahya", 270], ["Ahmed", 125], ["Yahya", 200], ["Youssef", 125], ["Aley", 130],
  ["Ahmed", 130], ["Yahya", 130], ["Youssef", 62], ["Aley", 125], ["Ahmed", 195],
  ["Yahya", 65], ["Youssef", 190], ["Aley", 62], ["Ahmed", 130], ["Youssef", 65], ["Aley", 60],
];

/** The numbers 1106. Each cousin's colour covers as much of them as their share of all the points. */
export function Logo({ table }: { table: { name: string; points: number }[] }) {
  const id = useId();
  const level = table.every((p) => p.points === 0);
  const amount = Object.fromEntries(table.map((p) => [p.name, level ? 1 : p.points]));
  const all = Object.values(amount).reduce((a, b) => a + b, 0);
  const own: Record<string, number> = {};
  for (const [k, w] of STRIPES) own[k] = (own[k] ?? 0) + w;
  let x = 0;
  const bars = STRIPES.map(([k, w]) => {
    const bar = { k, x, width: (1000 * (amount[k] ?? 0) * w) / own[k] / all };
    x += bar.width;
    return bar;
  });
  return (
    <svg className="logo" viewBox="0 0 1000 262" role="img" aria-label="1106">
      <clipPath id={id}><text x="0" y="256" fontSize="346" fontWeight="800" textLength="1000" lengthAdjust="spacingAndGlyphs">1106</text></clipPath>
      <g clipPath={`url(#${id})`}>
        {bars.map((b, i) => <rect key={i} x={b.x} y="0" width={b.width + 0.6} height="262" fill={PAINT[b.k].bg} />)}
      </g>
    </svg>
  );
}

/** The league's crest: the embroidered peacock in a gold-rimmed roundel. */
export function Emblem({ size = 36, label }: { size?: number; label?: string }) {
  return <span className="emblem" style={{ width: size, height: size }} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}
