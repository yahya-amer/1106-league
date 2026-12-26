import type { Pick } from "./types.ts";

export const LINES = ["1.5", "2.5", "3.5"];
export const MAX_SCORE = 5;

export const ALL_PICKS: Pick[] = [
  "1", "X", "2", "1X", "12", "X2",
  ...LINES.flatMap((l) => [`O${l}`, `U${l}`]),
  "BY", "BN",
  ...Array.from({ length: (MAX_SCORE + 1) ** 2 }, (_, i) => `CS${Math.floor(i / (MAX_SCORE + 1))}-${i % (MAX_SCORE + 1)}`),
];

/** Does this pick win if the match ends h-a? Pricing and settlement both use this. */
export function wins(pick: Pick, h: number, a: number): boolean {
  switch (pick) {
    case "1": return h > a;
    case "X": return h === a;
    case "2": return h < a;
    case "1X": return h >= a;
    case "12": return h !== a;
    case "X2": return h <= a;
    case "BY": return h > 0 && a > 0;
    case "BN": return h === 0 || a === 0;
  }
  if (pick[0] === "O") return h + a > Number(pick.slice(1));
  if (pick[0] === "U") return h + a < Number(pick.slice(1));
  if (pick.startsWith("CS")) return pick === `CS${h}-${a}`;
  throw new Error(`Unknown pick ${pick}`);
}

/** Picks in the same group replace each other on the slip. */
export function group(pick: Pick): string {
  if (["1", "X", "2"].includes(pick)) return "result";
  if (["1X", "12", "X2"].includes(pick)) return "double";
  if (pick.startsWith("CS")) return "score";
  if (pick[0] === "B") return "both";
  return `goals${pick.slice(1)}`;
}

export function label(pick: Pick, home: string, away: string): string {
  switch (pick) {
    case "1": return `${home} win`;
    case "X": return "Draw";
    case "2": return `${away} win`;
    case "1X": return `${home} or draw`;
    case "12": return `${home} or ${away}`;
    case "X2": return `${away} or draw`;
    case "BY": return "Both teams score";
    case "BN": return "Not both score";
  }
  if (pick[0] === "O") return `Over ${pick.slice(1)} goals`;
  if (pick[0] === "U") return `Under ${pick.slice(1)} goals`;
  return `Exact score ${pick.slice(2).replace("-", "–")}`;
}
