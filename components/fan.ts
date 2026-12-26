// Geometry and rounding for the share fan. No drawing here, so tests can check it directly.

// One half-circle, measured as 1000 units from left to right.
export const CX = 220, CY = 184, MID = 118, BAND = 76, OUT = MID + BAND / 2;
export const BOUNDS = { left: 0, right: 440, top: -26, bottom: CY + 3 };

export const at = (unit: number, radius: number) => {
  const a = Math.PI * (1 - unit / 1000);
  return { x: CX + radius * Math.cos(a), y: CY - radius * Math.sin(a) };
};

/** Whole percentages when they add up to 100, one decimal when rounding would make them look wrong. Equal shares always read the same. */
export function percents(shares: number[]): string[] {
  const whole = shares.map(Math.round);
  const digits = whole.reduce((a, b) => a + b, 0) === 100 || shares.every((s) => s === 0) ? 0 : 1;
  const unit = digits ? 0.1 : 1;
  return shares.map((s) =>
    s > 0 && s < unit ? `<${unit}%` : s < 100 && s > 100 - unit ? `>${(100 - unit).toFixed(digits)}%` : `${s.toFixed(digits)}%`);
}

export type Label = { key: string; mid: number; unit: number; width: number; height: number; x: number; y: number };

const HEIGHT = 35, PAD = 3;
/** A label's centre for a position on the arc: just far enough out that its box clears the fan. */
function centre(unit: number, width: number) {
  const a = Math.PI * (1 - unit / 1000), c = Math.cos(a), s = Math.sin(a);
  const r = OUT + 5 + (Math.abs(c) * width + Math.abs(s) * HEIGHT) / 2;
  return { x: CX + r * c, y: CY - r * s };
}
const fits = (p: { x: number; y: number }, w: number) =>
  p.x - w / 2 >= BOUNDS.left && p.x + w / 2 <= BOUNDS.right && p.y + HEIGHT / 2 <= BOUNDS.bottom;

/** Each label sits at the middle of its slice, and neighbours slide apart along the arc until none touch. */
export function placeLabels(slices: { key: string; mid: number }[]): Label[] {
  const labels = slices.map(({ key, mid }) => {
    const width = Math.max(48, key.length * 9.6);
    let low = 0, high = 1000;
    while (!fits(centre(low, width), width)) low++;
    while (!fits(centre(high, width), width)) high--;
    return { key, mid, width, low, high, unit: Math.min(high, Math.max(low, mid)) };
  });
  const touching = (a: (typeof labels)[number], b: (typeof labels)[number]) => {
    const p = centre(a.unit, a.width), q = centre(b.unit, b.width);
    return Math.abs(p.x - q.x) < (a.width + b.width) / 2 + PAD && Math.abs(p.y - q.y) < HEIGHT + PAD;
  };
  for (let pass = 0; pass < 2000; pass++) {
    let moved = false;
    for (let i = 1; i < labels.length; i++) {
      const a = labels[i - 1], b = labels[i];
      if (a.unit <= b.unit && !touching(a, b)) continue;
      a.unit = Math.max(a.low, a.unit - 1);
      b.unit = Math.min(b.high, b.unit + 1);
      moved = true;
    }
    if (!moved) break;
  }
  return labels.map(({ key, mid, width, unit }) => ({ key, mid, unit, width, height: HEIGHT, ...centre(unit, width) }));
}
