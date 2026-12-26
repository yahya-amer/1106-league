// A pretend fixture feed for trying the game offline. Made-up results, not real ones.
//   node dev/mock-feeds.mjs        this week's matches start tomorrow
//   node dev/mock-feeds.mjs fast   they start in 75 seconds and each lasts 40, to watch points come in
//   FPL_BASE_URL=http://localhost:4010/fpl npm run dev
import { createServer } from "node:http";
const T = ["Arsenal ARS 5", "Aston Villa AVL 4", "Bournemouth BOU 3", "Brentford BRE 3", "Brighton BHA 3", "Chelsea CHE 4", "Coventry COV 2",
  "Crystal Palace CRY 3", "Everton EVE 3", "Fulham FUL 3", "Hull HUL 2", "Ipswich IPS 2", "Leeds LEE 3", "Liverpool LIV 5", "Man City MCI 5",
  "Man Utd MUN 4", "Newcastle NEW 4", "Nott'm Forest NFO 3", "Spurs TOT 4", "Sunderland SUN 3"]
  .map((s, i) => { const p = s.split(" "); return { id: i + 1, strength: +p.pop(), short_name: p.pop(), name: p.join(" ") }; });
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const goals = (m) => { let k = 0, p = rnd(); const L = Math.exp(-m); while (p > L) { k++; p *= rnd(); } return k; };
const FAST = process.argv[2] === "fast", HOUR = FAST ? 20e3 : 3600e3;
const NOW_GW = 18, start = new Date(); start.setUTCHours(12, 30, 0, 0); if (start < new Date()) start.setUTCDate(start.getUTCDate() + 1);
if (FAST) start.setTime(Date.now() + 75e3);
const fixtures = [], events = [];
for (let r = 0; r < 38; r++) {
  const order = [0, ...Array.from({ length: 19 }, (_, i) => 1 + ((i + r) % 19))];
  const base = start.getTime() + (r + 1 - NOW_GW) * 7 * 864e5;
  events.push({ id: r + 1, deadline_time: new Date(base - 5400e3).toISOString() });
  for (let i = 0; i < 10; i++) {
    let [h, a] = [order[i], order[19 - i]]; if ((r + i) % 2) [h, a] = [a, h];
    const H = T[h], A = T[a];
    fixtures.push({ event: r + 1, ms: base + [0, 2.5, 2.5, 2.5, 2.5, 5, 25.5, 25.5, 28, 55.5][i] * HOUR, team_h: H.id, team_a: A.id,
      final: [goals(1.5 * 1.18 ** (H.strength - A.strength)), goals(1.2 * 1.18 ** (A.strength - H.strength))] });
  }
}
createServer((q, s) => {
  const u = new URL(q.url, "http://x"); let out;
  if (u.pathname.startsWith("/fpl/bootstrap")) out = { teams: T, events };
  else if (u.pathname.startsWith("/fpl/fixtures")) out = fixtures.map(({ ms, final, ...f }) => {
    const t = Date.now() - ms, on = t > 0, done = t > 2 * HOUR;
    return { ...f, kickoff_time: new Date(ms).toISOString(), started: on, finished: false, finished_provisional: done, team_h_score: on ? final[0] : null, team_a_score: on ? final[1] : null };
  });
  else out = [];
  s.setHeader("content-type", "application/json"); s.end(JSON.stringify(out));
}).listen(4010, () => console.log("Pretend feeds on http://localhost:4010"));
