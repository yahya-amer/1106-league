"use client";
import { useState } from "react";
import { PLAYERS } from "@/lib/config";
import { label } from "@/lib/markets";
import { returns } from "@/lib/settle";
import type { BetView, GameState } from "@/lib/types";
import { PAINT, call, num, odds } from "./shared";
import { Button, Empty, Icon, Status } from "./ui";

type Props = { state: GameState; onState: (s: GameState, m: string) => void; fail: (m: string) => void };
const WORD = { open: "To play", won: "Won", lost: "Lost", void: "Refunded" };

export default function Bets({ state, onState, fail, browse }: Props & { browse: () => void }) {
  const [who, setWho] = useState(state.me);
  const list = state.bets.filter((b) => b.user === who);
  const names = [state.me, ...PLAYERS.filter((p) => p !== state.me)];
  const groups = [
    ["In play", list.filter((b) => b.status === "open")],
    ["Finished", list.filter((b) => b.status !== "open")],
  ] as const;
  return (
    <main>
      <h1>Bets</h1>
      <div className="who" role="group" aria-label="Whose bets">
        {names.map((p) => (
          <button key={p} aria-pressed={p === who} style={{ "--c": PAINT[p].bg } as React.CSSProperties} onClick={() => setWho(p)}><i />{p === state.me ? "Mine" : p}</button>
        ))}
      </div>
      {!list.length && (
        <Empty image={<img src="/vase.webp" alt="" width={640} height={975} />}
          title={who === state.me ? "Your slip is a blank canvas" : `Nothing from ${who} yet`}
          text={who === state.me ? "Tap any odds on the Matches page to make your first pick." : "Their bets will show up here, with picks hidden until kickoff."}
          action={who === state.me && <Button onClick={browse}>See the matches</Button>} />
      )}
      {groups.map(([title, bets]) => bets.length > 0 && (
        <section key={title}>
          <h2 className="day">{title}<span>{bets.length}</span></h2>
          <div className="tickets">{bets.map((b) => <Ticket key={b.id} b={b} state={state} onState={onState} fail={fail} />)}</div>
        </section>
      ))}
    </main>
  );
}

function Ticket({ b, state, onState, fail }: { b: BetView } & Props) {
  const [busy, setBusy] = useState(false);
  async function undo() {
    setBusy(true);
    try { onState(await call<GameState>(`/api/bets/${b.id}`, "DELETE"), `Bet undone, ${num(b.stake)} back`); }
    catch (e) { fail((e as Error).message); setBusy(false); }
  }
  const [word, end] = b.status === "won" ? ["Paid", num(b.payout)] : b.status === "void" ? ["Refunded", num(b.payout)]
    : b.status === "lost" ? ["Paid", "0"] : ["Returns", b.odds === null ? "Hidden" : num(returns(b.stake, b.odds))];
  return (
    <article className={`ticket ${b.status}`}>
      <ul>
        {b.legs.map((l, i) => {
          const f = state.fixtures.find((x) => x.id === l.fixture);
          const home = state.teams[f?.h ?? ""] ?? "", away = state.teams[f?.a ?? ""] ?? "";
          const score = f && f.hs !== null && f.as !== null ? `${f.hs}–${f.as}` : null;
          const live = l.status === "open" && !!score;
          return (
            <li key={i}>
              <div>{l.pick ? <strong>{label(l.pick, home, away)}</strong> : <strong className="hidden"><Icon name="lock" size={16} />Hidden until kickoff</strong>}
                <small>{home} {score ?? "v"} {away}</small></div>
              <Status tone={live ? "live" : l.status}>{live ? "Live" : WORD[l.status]}</Status>
            </li>
          );
        })}
      </ul>
      <dl>
        <div><dt>{b.legs.length > 1 ? `Combo of ${b.legs.length}` : "Single"}</dt><dd>{b.odds === null ? "Hidden" : odds(b.odds)}</dd></div>
        <div><dt>Stake</dt><dd>{num(b.stake)}</dd></div>
        <div><dt>{word}</dt><dd className="end">{end}</dd></div>
      </dl>
      {b.canUndo && <Button look="quiet" busy={busy} onClick={undo}>Undo this bet</Button>}
    </article>
  );
}
