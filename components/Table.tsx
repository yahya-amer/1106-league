"use client";
import { DAYS_AHEAD, MAX_COMBO, POSTPONED_HOURS, START_POINTS, UNDO_MINUTES, WEEKLY_POINTS } from "@/lib/config";
import type { GameState } from "@/lib/types";
import { PAINT, ShareFan, call, num, pts, worth } from "./shared";
import { Button, Icon } from "./ui";

/** What each player's finished bets won or lost in the latest gameweek that has any. */
function lastWeek(state: GameState) {
  const gw = new Map(state.fixtures.map((f) => [f.id, f.gw ?? 0]));
  const done = state.bets.filter((b) => b.status === "won" || b.status === "lost")
    .map((b) => ({ user: b.user, net: b.payout - b.stake, gw: Math.max(...b.legs.map((l) => gw.get(l.fixture) ?? 0)) }));
  const week = Math.max(0, ...done.map((b) => b.gw));
  const change: Record<string, number> = {};
  for (const b of done) if (b.gw === week) change[b.user] = (change[b.user] ?? 0) + b.net;
  return { week, change };
}
const signed = (n: number) => (n > 0 ? `+${num(n)}` : n < 0 ? `−${num(-n)}` : "0");

export default function Table({ state, onOut }: { state: GameState; onOut: () => void }) {
  const t = state.table;
  const lead = worth(t[0]) - worth(t[1]);
  const { week, change } = lastWeek(state);
  return (
    <main>
      <h1>Table</h1>
      <ShareFan table={t} />
      {lead === 0 && <p className="waiting">First place is tied, so nobody holds the peacock yet.</p>}
      <p className="ranks-note">Totals include points on open bets</p>
      <ol className="ranks">
        {t.map((p, i) => {
          const rank = 1 + t.filter((q) => worth(q) > worth(p)).length, d = change[p.name], first = i === 0 && lead > 0;
          const tied = t.filter((q) => worth(q) === worth(p)).length > 1;
          // Every player shows the same four figures in the same order, even when they're zero.
          const stats = (
            <ul className="stats">
              <li>{p.settled ? `${p.won} of ${p.settled} bets won` : "No finished bets"}</li>
              <li>{signed(p.profit)} this season</li>
              <li>{num(p.inPlay)} on open bets</li>
              <li className={d > 0 ? "up" : undefined}>{signed(d ?? 0)} {week ? `in week ${week}` : "this week"}</li>
            </ul>
          );
          return (
            <li key={p.name} className={first ? "leader" : "rank"} style={{ "--c": PAINT[p.name].bg } as React.CSSProperties}>
              {first && <img src="/peacock.webp" alt="The golden peacock, held by the leader" width={760} height={1317} />}
              <span className="place"><span className="sr">{tied ? "Joint position " : "Position "}</span>{tied && <i aria-hidden="true">=</i>}{rank}{first && <em>Peacock Holder</em>}</span>
              <div className="who-is">
                <h2>{p.name}{p.name === state.me && <small>You</small>}</h2>
                {first && <b className="points" data-long={worth(p) >= 100000}>{num(worth(p))}</b>}
                {first && <p className="clear">{pts(lead)} clear</p>}
                {first && stats}
              </div>
              {!first && <b className="points">{num(worth(p))}</b>}
              {!first && stats}
            </li>
          );
        })}
      </ol>
      <details className="rules">
        <summary>How it works<Icon name="down" size={20} /></summary>
        <ul>
          <li>Everyone starts with {num(START_POINTS)} points and gets {WEEKLY_POINTS} more when each gameweek begins, so nobody is ever out.</li>
          <li>A winning bet pays your stake times the odds. A losing bet costs the stake. 100 at 2.50 returns 250.</li>
          <li>A combo multiplies the odds of up to {MAX_COMBO} matches, and every pick has to win.</li>
          <li>Odds are fixed when you place the bet. Matches open {DAYS_AHEAD} days ahead and close at kickoff.</li>
          <li>You can undo a bet for {UNDO_MINUTES} minutes. After that it stands.</li>
          <li>Your picks stay hidden from the others until each match kicks off.</li>
          <li>If a match is moved by more than {POSTPONED_HOURS / 24} days, that pick is refunded.</li>
          <li>Totals here include points on open bets until those bets are lost. Season and week figures count finished bets only.</li>
          <li>{state.bookmaker ? "Match odds come from UK bookmakers, updated every few hours." : "Odds are worked out from this season's results."}</li>
        </ul>
      </details>
      <footer className="foot">
        <p>Scores updated at {new Date(state.scoresAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</p>
        <Button look="quiet" onClick={async () => { await call("/api/logout", "POST").catch(() => {}); onOut(); }}>Sign out {state.me}</Button>
      </footer>
    </main>
  );
}
