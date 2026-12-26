import assert from "node:assert/strict";
import { test } from "node:test";
import { BOUNDS, CX, CY, OUT, percents, placeLabels } from "../components/fan.ts";

const NAMES = ["Yahya", "Youssef", "Aley", "Ahmed"];

test("percentages add up, tie fairly and never hide a small share", () => {
  assert.deepEqual(percents([25, 25, 25, 25]), ["25%", "25%", "25%", "25%"]);
  assert.deepEqual(percents([28.5, 28.5, 21.5, 21.5]), ["28.5%", "28.5%", "21.5%", "21.5%"]);
  assert.deepEqual(percents([99.7, 0.2, 0.1, 0]), [">99%", "<1%", "<1%", "0%"]);
  assert.deepEqual(percents([100, 0, 0, 0]), ["100%", "0%", "0%", "0%"]);
  assert.deepEqual(percents([0, 0, 0, 0]), ["0%", "0%", "0%", "0%"]);
});

test("labels never touch each other, the fan or the edges, whatever the standings", () => {
  let seed = 1106;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const cases = [[1, 0, 0, 0], [1, 1e-6, 1e-6, 1e-6], [1e-6, 1e-6, 1e-6, 1], [1, 1e-6, 1e-6, 1], [1e-6, 1, 1, 1e-6]];
  for (let i = 0; i < 4000; i++) cases.push(NAMES.map(() => rnd() ** (1 + 12 * rnd())));
  for (const w of cases) {
    const sum = w.reduce((a, b) => a + b, 0);
    let from = 0;
    const slices = w.map((x, i) => { const size = (x / sum) * 1000; from += size; return { key: NAMES[i], mid: from - size / 2, size }; });
    assert.ok(Math.abs(from - 1000) < 1e-6);
    const L = placeLabels(slices.filter((s) => s.size > 0));
    for (const [i, a] of L.entries()) {
      const note = `${a.key} in ${w.map((x) => ((x / sum) * 100).toFixed(2))}`;
      assert.ok(a.x - a.width / 2 >= BOUNDS.left && a.x + a.width / 2 <= BOUNDS.right && a.y + a.height / 2 <= BOUNDS.bottom && a.y - a.height / 2 >= BOUNDS.top, note);
      const dx = Math.max(0, Math.abs(a.x - CX) - a.width / 2), dy = Math.max(0, CY - a.y - a.height / 2);
      assert.ok(Math.hypot(dx, dy) >= OUT, `${note} is on the fan`);
      for (const b of L.slice(i + 1)) {
        assert.ok(Math.abs(a.x - b.x) >= (a.width + b.width) / 2 || Math.abs(a.y - b.y) >= a.height, `${note} touches ${b.key}`);
      }
    }
  }
});
