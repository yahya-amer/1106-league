import assert from "node:assert/strict";
import { test } from "node:test";
import { grade, points, standings, weekly } from "../lib/score.ts";
import type { Fixture } from "../lib/types.ts";

const fx = (id: string, gw: number, hs: number | null, as: number | null, done = hs !== null): Fixture =>
  ({ id, gw, ko: "2026-12-26T15:00:00Z", h: id.slice(0, 3), a: id.slice(4), hs, as, started: hs !== null, done });
const P = ["Yahya", "Aley"];

test("exact score, goal difference, result and miss", () => {
  assert.equal(grade({ h: 2, a: 1 }, 2, 1), "exact");
  assert.equal(grade({ h: 2, a: 0 }, 3, 1), "margin");
  assert.equal(grade({ h: 1, a: 0 }, 3, 0), "result");
  assert.equal(grade({ h: 1, a: 1 }, 2, 2), "margin");
  assert.equal(grade({ h: 0, a: 0 }, 0, 0), "exact");
  assert.equal(grade({ h: 1, a: 0 }, 1, 1), "miss");
  assert.equal(grade({ h: 0, a: 2 }, 2, 0), "miss");
});

test("points are 5, 3, 2 and 0, and a banker doubles them", () => {
  assert.deepEqual((["exact", "margin", "result", "miss"] as const).map((g) => points(g, false)), [5, 3, 2, 0]);
  assert.deepEqual((["exact", "margin", "result", "miss"] as const).map((g) => points(g, true)), [10, 6, 4, 0]);
});

test("the table counts finished matches only, and exact scores break ties", () => {
  const fixtures = [fx("ARS-CHE", 1, 2, 1), fx("LIV-EVE", 1, 1, 1), fx("MCI-TOT", 1, 3, 0, false), fx("NEW-FUL", 2, null, null)];
  const books = {
    tips: {
      "Yahya|ARS-CHE": { h: 2, a: 1 }, "Yahya|LIV-EVE": { h: 2, a: 0 }, "Yahya|MCI-TOT": { h: 3, a: 0 },
      "Aley|ARS-CHE": { h: 1, a: 0 }, "Aley|LIV-EVE": { h: 0, a: 0 },
    },
    bankers: { "Aley|1": "ARS-CHE" },
  };
  // Yahya: 5 + 0. Aley: a banker with the right goal difference 6, then a draw (always the right difference) 3.
  assert.deepEqual(weekly(P, fixtures, books), { 1: { Yahya: 5, Aley: 9 } });
  const [first, second] = standings(P, fixtures, books);
  assert.deepEqual(first, { name: "Aley", points: 9, exact: 0, right: 2, played: 2, weeksWon: 0 });
  assert.deepEqual(second, { name: "Yahya", points: 5, exact: 1, right: 1, played: 2, weeksWon: 0 });
});

test("a week is won when all its matches are over, and a tie is shared", () => {
  const fixtures = [fx("ARS-CHE", 1, 2, 1), fx("LIV-EVE", 2, 0, 0)];
  const books = { tips: { "Yahya|ARS-CHE": { h: 2, a: 1 }, "Yahya|LIV-EVE": { h: 1, a: 1 }, "Aley|LIV-EVE": { h: 2, a: 2 } }, bankers: {} };
  const t = standings(P, fixtures, books);
  assert.deepEqual(t.map((p) => [p.name, p.points, p.weeksWon]), [["Yahya", 8, 2], ["Aley", 3, 1]]);
});

test("a banker only counts in its own gameweek", () => {
  const fixtures = [fx("ARS-CHE", 3, 1, 0)];
  const tips = { "Yahya|ARS-CHE": { h: 1, a: 0 } };
  assert.equal(standings(P, fixtures, { tips, bankers: { "Yahya|2": "ARS-CHE" } })[0].points, 5);
  assert.equal(standings(P, fixtures, { tips, bankers: { "Yahya|3": "ARS-CHE" } })[0].points, 10);
});
