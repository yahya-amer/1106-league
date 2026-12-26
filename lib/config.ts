// The house rules. Change these before the first bet is placed.
export const PLAYERS = ["Yahya", "Youssef", "Aley", "Ahmed"] as const;

export const START_POINTS = 1000; // everyone's opening wallet
export const WEEKLY_POINTS = 200; // added for everyone each time a gameweek begins
export const MIN_STAKE = 10;
export const MAX_COMBO = 6; // most matches in one combo
export const DAYS_AHEAD = 10; // how early a match opens for betting
export const UNDO_MINUTES = 5;
export const MARGIN = 0.05; // the bookmaker's edge on most bets
export const SCORE_MARGIN = 0.12; // and on exact scores
export const POSTPONED_HOURS = 72; // moved by more than this: that pick is refunded
