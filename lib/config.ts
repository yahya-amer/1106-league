// The house rules. Change these before the first prediction is made.
export const PLAYERS = ["Yahya", "Youssef", "Aley", "Ahmed"] as const;

export const POINTS = {
  exact: 5, // the exact score
  margin: 3, // the right result and the right goal difference
  result: 2, // the right result only
};
export const BANKER = 2; // your banker match scores this many times over
export const MAX_GOALS = 9; // the most goals you can predict for one team
