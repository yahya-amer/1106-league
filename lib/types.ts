export type Pick = string; // "1" "X" "2" "1X" "12" "X2" "O2.5" "U2.5" "BY" "BN" "CS2-1"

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

export type Leg = { fixture: string; pick: Pick; odds: number; ko: string };
export type Bet = { id: string; user: string; at: number; stake: number; legs: Leg[] };

export type LegStatus = "open" | "won" | "lost" | "void";
export type LegView = { fixture: string; status: LegStatus; pick?: Pick; odds?: number };
export type BetView = {
  id: string;
  user: string;
  at: number;
  stake: number;
  legs: LegView[];
  status: LegStatus;
  payout: number;
  odds: number | null; // null while someone else's picks are still hidden
  canUndo: boolean;
};

export type Standing = {
  name: string;
  points: number;
  inPlay: number;
  won: number;
  settled: number;
  profit: number;
};

export type FixtureView = Fixture & { odds?: Record<Pick, number> };

export type GameState = {
  me: string;
  now: number;
  gw: number;
  lastGw: number;
  teams: Record<string, string>;
  fixtures: FixtureView[];
  bets: BetView[];
  table: Standing[];
  bookmaker: boolean;
  scoresAt: number;
};
