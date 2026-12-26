export type Fixture = {
  id: string; // "ARS-CHE": unique within a season
  gw: number | null;
  ko: string | null;
  h: string;
  a: string;
  hs: number | null;
  as: number | null;
  started: boolean;
  done: boolean;
};

export type Season = {
  key: string;
  teams: Record<string, { name: string; strength: number }>;
  ids: Record<number, string>;
  deadlines: { gw: number; at: string }[];
  fixtures: Fixture[];
  at: number;
  teamsAt: number;
};

/** One player's predicted score for one match. */
export type Tip = { h: number; a: number };
export type Grade = "exact" | "margin" | "result" | "miss";
/** pts and grade stay null until the match has a score. */
export type TipView = Tip & { banker: boolean; pts: number | null; grade: Grade | null };

export type FixtureView = Fixture & {
  open: boolean; // can still be predicted
  tips: Record<string, TipView>; // yours always, the others' once the match kicks off
  tipped: string[]; // who has predicted, without saying what
};

export type Standing = {
  name: string;
  points: number;
  exact: number; // exact scores
  right: number; // right results, exact ones included
  played: number; // finished matches they predicted
  weeksWon: number;
};

export type GameState = {
  me: string;
  now: number;
  gw: number;
  lastGw: number;
  teams: Record<string, string>;
  fixtures: FixtureView[];
  table: Standing[];
  weeks: Record<number, Record<string, number>>; // points per gameweek, finished matches only
  scoresAt: number;
};
