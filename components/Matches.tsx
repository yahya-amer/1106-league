"use client";
import { useState } from "react";
import { BANKER, MAX_GOALS, PLAYERS } from "@/lib/config";
import type { FixtureView, GameState, TipView } from "@/lib/types";
import { Kit } from "./clubs";
import { paint, pts } from "./shared";
import { Button, Empty, Icon } from "./ui";

type Props = { state: GameState; setTip: (fixture: string, h: number, a: number) => void; setBanker: (fixture: string) => void };

const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
const short = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

export default function Matches({ state, setTip, setBanker }: Props) {
  const [gw, setGw] = useState(state.gw);
  const list = state.fixtures.filter((f) => f.gw === gw && f.ko).sort((a, b) => a.ko!.localeCompare(b.ko!));
  const days = [...new Set(list.map((f) => day(f.ko!)))];
  const [first, last] = [list[0], list[list.length - 1]].map((f) => (f ? short(f.ko!) : ""));
  const span = !list.length ? "Dates to be confirmed" : first === last ? first : `${first} to ${last}`;
  // One banker a week, and it's stuck once its match has kicked off.
  const banker = list.find((f) => f.tips[state.me]?.banker);
  const fixed = !!banker && !banker.open;
  return (
    <main className="wide">
      <div className="weeks">
        <button aria-label="Previous gameweek" disabled={gw <= 1} onClick={() => setGw(gw - 1)}><Icon name="left" /></button>
        <div aria-live="polite"><h1>Gameweek {gw}</h1><p>{span}</p></div>
        <button aria-label="Next gameweek" disabled={gw >= state.lastGw} onClick={() => setGw(gw + 1)}><Icon name="right" /></button>
      </div>
      {gw !== state.gw && <Button look="quiet" className="now" onClick={() => setGw(state.gw)}>Back to gameweek {state.gw}</Button>}
      {list.length > 0 && <Summary state={state} gw={gw} list={list} banker={banker} />}
      {!list.length && <Empty title="No matches yet" text="Fixtures for this gameweek haven't been scheduled." />}
      {days.map((d) => (
        <section key={`${gw} ${d}`} className="turn">
          <h2 className="day">{d}</h2>
          <div className="matches">
            {list.filter((f) => day(f.ko!) === d).map((f) => f.open
              ? <Open key={f.id} f={f} state={state} setTip={setTip} setBanker={setBanker} fixed={fixed} />
              : <Closed key={f.id} f={f} state={state} />)}
          </div>
        </section>
      ))}
    </main>
  );
}

/** Before the week: how far along you are. After it starts: how everyone is doing. */
function Summary({ state, gw, list, banker }: { state: GameState; gw: number; list: FixtureView[]; banker?: FixtureView }) {
  const open = list.filter((f) => f.open), week = state.weeks[gw];
  const done = list.filter((f) => f.tips[state.me]).length;
  if (open.length === list.length || !week) {
    return (
      <div className="summary">
        <div className="progress"><b>{done} of {list.length}</b> predicted<i><i style={{ width: `${(100 * done) / list.length}%` }} /></i></div>
        <p className={banker ? "has" : undefined}><Icon name="feather" size={18} />{banker ? `Banker: ${state.teams[banker.h]} v ${state.teams[banker.a]}` : `No banker yet. Pick one match to score ×${BANKER}.`}</p>
      </div>
    );
  }
  const best = Math.max(...Object.values(week));
  return (
    <ul className="summary scores" aria-label={`Gameweek ${gw} points so far`}>
      {[...PLAYERS].sort((a, b) => week[b] - week[a]).map((p) => (
        <li key={p} style={paint(p)} className={week[p] === best && best > 0 ? "best" : undefined}><span>{p}</span><b>{week[p]}</b></li>
      ))}
    </ul>
  );
}

function Stepper({ team, value, set }: { team: string; value: number | undefined; set: (n: number) => void }) {
  return (
    <div className="stepper" role="group" aria-label={`${team} goals`}>
      <button aria-label={`One fewer for ${team}`} disabled={!value} onClick={() => set((value ?? 0) - 1)}><Icon name="minus" size={20} /></button>
      <output className={value === undefined ? "blank" : undefined}>{value ?? "–"}</output>
      <button aria-label={`One more for ${team}`} disabled={value === MAX_GOALS} onClick={() => set(value === undefined ? 1 : value + 1)}><Icon name="plus" size={20} /></button>
    </div>
  );
}

function Tipped({ f }: { f: FixtureView }) {
  return (
    <span className="tipped" role="img" aria-label={f.tipped.length ? `Predicted by ${f.tipped.join(", ")}` : "Nobody has predicted yet"}>
      {PLAYERS.map((p) => <i key={p} style={paint(p)} className={f.tipped.includes(p) ? "in" : undefined} />)}
    </span>
  );
}

function Open({ f, state, setTip, setBanker, fixed }: { f: FixtureView; fixed: boolean } & Props) {
  const home = state.teams[f.h], away = state.teams[f.a], tip = f.tips[state.me];
  // The first tap starts from nil-nil, so one tap on a team means "1-0 to them".
  const set = (side: "h" | "a") => (n: number) => setTip(f.id, side === "h" ? n : tip?.h ?? 0, side === "a" ? n : tip?.a ?? 0);
  return (
    <article className={`match ${tip ? "set" : ""}`}>
      <header>
        <time dateTime={f.ko!}>{time(f.ko!)}</time>
        <Tipped f={f} />
        <button className="banker" aria-pressed={!!tip?.banker} disabled={!tip || fixed} onClick={() => setBanker(f.id)}
          aria-label={`Banker for ${home} v ${away}, scores times ${BANKER}`}><Icon name="feather" size={16} />Banker</button>
      </header>
      <div className="side"><Kit club={f.h} /><span>{home}</span><Stepper team={home} value={tip?.h} set={set("h")} /></div>
      <div className="side"><Kit club={f.a} /><span>{away}</span><Stepper team={away} value={tip?.a} set={set("a")} /></div>
    </article>
  );
}

const WORD = { exact: "Exact score", margin: "Goal difference", result: "Right result", miss: "Missed" };

function Closed({ f, state }: { f: FixtureView; state: GameState }) {
  const home = state.teams[f.h], away = state.teams[f.a], mine: TipView | undefined = f.tips[state.me];
  const scored = f.hs !== null && f.as !== null;
  return (
    <article className={`match ${f.done ? "done" : "live"}`}>
      <header>
        {f.done ? <span className="state">Full time</span> : <span className="state on">{scored ? "Live" : "Kicked off"}</span>}
        {mine?.grade && <span className={`verdict ${mine.grade}`}>{WORD[mine.grade]}<b>+{mine.pts}</b></span>}
        {!mine && <span className="verdict miss">No prediction</span>}
      </header>
      <div className="side"><Kit club={f.h} /><span>{home}</span><b className="goals">{scored ? f.hs : "–"}</b></div>
      <div className="side"><Kit club={f.a} /><span>{away}</span><b className="goals">{scored ? f.as : "–"}</b></div>
      <ul className="tips" aria-label="Everyone's predictions">
        {PLAYERS.map((p) => {
          const t = f.tips[p];
          return (
            <li key={p} style={paint(p)} className={t?.grade ?? "none"}>
              <span>{p === state.me ? "You" : p}</span>
              <b>{t ? `${t.h}–${t.a}` : "–"}{t?.banker && <Icon name="feather" size={13} />}</b>
              {t?.pts != null && <em aria-label={pts(t.pts)}>{t.pts}</em>}
            </li>
          );
        })}
      </ul>
    </article>
  );
}
