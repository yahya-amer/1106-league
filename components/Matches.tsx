"use client";
import { useId, useState } from "react";
import { LINES, MAX_SCORE, label } from "@/lib/markets";
import type { FixtureView, GameState } from "@/lib/types";
import { Kit } from "./clubs";
import { odds } from "./shared";
import { Button, Empty, Fold, Icon, Status } from "./ui";

export type Selection = { fixture: string; pick: string };
type Props = { state: GameState; picks: Selection[]; toggle: (s: Selection) => void };

const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
const weekday = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { weekday: "long" });
const date = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long" });
const short = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

export default function Matches({ state, picks, toggle }: Props) {
  const [gw, setGw] = useState(state.gw);
  const list = state.fixtures.filter((f) => f.gw === gw && f.ko).sort((a, b) => a.ko!.localeCompare(b.ko!));
  const days = [...new Set(list.map((f) => day(f.ko!)))];
  const [first, last] = [list[0], list[list.length - 1]].map((f) => (f ? short(f.ko!) : ""));
  const span = !list.length ? "Dates to be confirmed" : first === last ? first
    : first.split(" ")[1] === last.split(" ")[1] ? `${first.split(" ")[0]} to ${last}` : `${first} to ${last}`;
  return (
    <main className="wide">
      <div className="weeks">
        <h1 aria-live="polite"><span className="sr">Gameweek </span>{gw}</h1>
        <div><strong aria-hidden="true">Gameweek</strong><p>{span}</p></div>
        <button aria-label="Previous gameweek" disabled={gw <= 1} onClick={() => setGw(gw - 1)}><Icon name="left" /></button>
        <button aria-label="Next gameweek" disabled={gw >= state.lastGw} onClick={() => setGw(gw + 1)}><Icon name="right" /></button>
      </div>
      {gw !== state.gw && <Button look="quiet" className="now" onClick={() => setGw(state.gw)}>Back to gameweek {state.gw}</Button>}
      {!list.length && <Empty title="No matches yet" text="Fixtures for this gameweek haven't been scheduled." />}
      {days.map((d) => (
        <section key={`${gw} ${d}`} className="turn">
          <DayName iso={list.find((f) => day(f.ko!) === d)!.ko!} />
          <div className="matches">
            {list.filter((f) => day(f.ko!) === d).map((f) => <Match key={f.id} f={f} state={state} picks={picks} toggle={toggle} />)}
          </div>
        </section>
      ))}
    </main>
  );
}

function DayName({ iso }: { iso: string }) {
  return <h2 className="day">{weekday(iso)} <span>{date(iso)}</span></h2>;
}

type Market = { f: FixtureView; home: string; away: string; picks: Selection[]; toggle: Props["toggle"] };
function Odds({ m, pick, text }: { m: Market; pick: string; text: string }) {
  const on = m.picks.some((p) => p.fixture === m.f.id && p.pick === pick);
  const price = odds(m.f.odds![pick]);
  return (
    <button className="odds" aria-pressed={on} aria-label={`${label(pick, m.home, m.away)}, odds ${price}`} onClick={() => m.toggle({ fixture: m.f.id, pick })}>
      <span>{text}</span><b>{price}</b>
    </button>
  );
}
function Market({ title, m, options }: { title: string; m: Market; options: [string, string][] }) {
  return (
    <div className="market" role="group" aria-label={title}>
      <h3>{title}</h3>
      <div className="segments" data-n={options.length}>{options.map(([pick, text]) => <Odds key={pick} m={m} pick={pick} text={text} />)}</div>
    </div>
  );
}

function Match({ f, state, picks, toggle }: { f: FixtureView } & Props) {
  const [more, setMore] = useState(false);
  const id = useId();
  const home = state.teams[f.h], away = state.teams[f.a];
  const m: Market = { f, home, away, picks, toggle };
  const live = !f.done && (f.started || Date.parse(f.ko!) <= state.now);
  const scored = f.hs !== null && f.as !== null;
  const extra = picks.filter((p) => p.fixture === f.id && !["1", "X", "2"].includes(p.pick)).length;
  return (
    <article className={`match ${f.done ? "done" : live ? "live" : "next"}`}>
      <div className="fixture">
        <span className="team home">{home}<Kit club={f.h} /></span>
        <div className="middle">
          {scored ? <strong className="score" aria-label={`${f.hs} to ${f.as}`}><b>{f.hs}</b><i>–</i><b>{f.as}</b></strong> : <time dateTime={f.ko!}>{time(f.ko!)}</time>}
          {live && <Status tone="live">Live</Status>}
          {f.done && <span className="ft">Full time</span>}
        </div>
        <span className="team away"><Kit club={f.a} />{away}</span>
      </div>
      {!f.odds && !live && !f.done && <p className="soon">Bets open ten days before kickoff</p>}
      {f.odds && (
        <>
          <div className="main-odds">
            <div className="segments" data-n="3"><Odds m={m} pick="1" text="Home" /><Odds m={m} pick="X" text="Draw" /><Odds m={m} pick="2" text="Away" /></div>
            <button className="more" aria-expanded={more} aria-controls={id} aria-label={`More bets for ${home} v ${away}${extra ? `, ${extra} chosen` : ""}`} onClick={() => setMore(!more)}>
              <Icon name="down" size={20} /><span>{extra ? `+${extra}` : "More"}</span>
            </button>
          </div>
          <Fold open={more} id={id}>
            <div className="markets">
              <Market title="Safer result" m={m} options={[["1X", "Home or draw"], ["12", "No draw"], ["X2", "Away or draw"]]} />
              <div className="market" role="group" aria-label="Total goals">
                <h3>Total goals</h3>
                <div className="segments" data-n="2">{LINES.flatMap((l) => [<Odds key={`O${l}`} m={m} pick={`O${l}`} text={`Over ${l}`} />, <Odds key={`U${l}`} m={m} pick={`U${l}`} text={`Under ${l}`} />])}</div>
              </div>
              <Market title="Both teams score" m={m} options={[["BY", "Yes"], ["BN", "No"]]} />
              <Exact m={m} />
            </div>
          </Fold>
        </>
      )}
    </article>
  );
}

function Exact({ m }: { m: Market }) {
  const [s, setS] = useState([1, 1]);
  const step = (i: number, d: number) => setS(s.map((v, j) => (j === i ? Math.max(0, Math.min(MAX_SCORE, v + d)) : v)));
  return (
    <div className="market" role="group" aria-label="Exact score">
      <h3>Exact score</h3>
      <div className="segments" data-n="3">
        {[m.home, m.away].map((t, i) => (
          <div key={t} className="stepper" role="group" aria-label={`${t} goals`}>
            <button aria-label={`Fewer goals for ${t}`} disabled={s[i] === 0} onClick={() => step(i, -1)}><Icon name="minus" size={20} /></button>
            <output>{s[i]}</output>
            <button aria-label={`More goals for ${t}`} disabled={s[i] === MAX_SCORE} onClick={() => step(i, 1)}><Icon name="plus" size={20} /></button>
          </div>
        ))}
        <Odds m={m} pick={`CS${s[0]}-${s[1]}`} text={`${s[0]}–${s[1]}`} />
      </div>
    </div>
  );
}
