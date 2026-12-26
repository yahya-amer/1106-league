"use client";
import { BANKER, POINTS } from "@/lib/config";
import type { GameState } from "@/lib/types";
import { Emblem, call, num, paint } from "./shared";
import { Button, Icon } from "./ui";

export default function Table({ state, onOut }: { state: GameState; onOut: () => void }) {
  const t = state.table;
  const same = (a: (typeof t)[number], b: (typeof t)[number]) => a.points === b.points && a.exact === b.exact;
  const holder = t[0].points > 0 && !same(t[0], t[1]) ? t[0].name : null;
  const week = Math.max(0, ...Object.keys(state.weeks).map(Number)), scores = state.weeks[week];
  const top = scores ? Math.max(1, ...Object.values(scores)) : 1;
  return (
    <main>
      <h1>Table</h1>
      <ol className="ranks">
        {t.map((p) => {
          const rank = 1 + t.filter((q) => q.points > p.points || (q.points === p.points && q.exact > p.exact)).length;
          const tied = t.filter((q) => same(p, q)).length > 1;
          return (
            <li key={p.name} style={paint(p.name)} className={p.name === holder ? "holder" : undefined}>
              <span className="place"><span className="sr">{tied ? "Joint position " : "Position "}</span>{tied && <i aria-hidden="true">=</i>}{rank}</span>
              <div>
                <h2>{p.name}{p.name === state.me && <small>You</small>}</h2>
                {p.name === holder && <p className="crown"><Emblem size={22} />Holds the peacock</p>}
              </div>
              <b className="points">{num(p.points)}<small>pts</small></b>
              <dl>
                <div><dt>Exact scores</dt><dd>{p.exact}</dd></div>
                <div><dt>Right results</dt><dd>{p.right}<small> of {p.played}</small></dd></div>
                <div><dt>Weeks won</dt><dd>{p.weeksWon}</dd></div>
              </dl>
            </li>
          );
        })}
      </ol>
      {!holder && <p className="note">First place is level, so nobody holds the peacock yet.</p>}

      {scores && (
        <section className="week">
          <h2>Gameweek {week}</h2>
          <ul>
            {[...t].sort((a, b) => scores[b.name] - scores[a.name]).map((p) => (
              <li key={p.name} style={paint(p.name)}>
                <span>{p.name}</span><i><i style={{ width: `${(100 * scores[p.name]) / top}%` }} /></i><b>{scores[p.name]}</b>
              </li>
            ))}
          </ul>
        </section>
      )}

      <details className="rules">
        <summary>How it works<Icon name="down" size={20} /></summary>
        <ul>
          <li><b>{POINTS.exact}</b>The exact score.</li>
          <li><b>{POINTS.margin}</b>The right result and the right goal difference, like 2–0 when it ends 3–1. A draw you called always counts here.</li>
          <li><b>{POINTS.result}</b>The right result only.</li>
          <li><b>×{BANKER}</b>Your banker. Pick one match each gameweek to score {BANKER === 2 ? "double" : `${BANKER} times`}. You can move it until that match kicks off.</li>
          <li><Icon name="lock" size={20} />Each match locks at kickoff. Until then you can change your score, and nobody else can see it.</li>
          <li><Icon name="table" size={20} />The table counts finished matches. Level on points, the most exact scores goes first.</li>
        </ul>
      </details>
      <footer className="foot">
        <p>Scores updated at {new Date(state.scoresAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</p>
        <Button look="quiet" onClick={async () => { await call("/api/logout", "POST").catch(() => {}); onOut(); }}>Sign out {state.me}</Button>
      </footer>
    </main>
  );
}
