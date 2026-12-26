"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { group } from "@/lib/markets";
import type { GameState } from "@/lib/types";
import Bets from "./Bets";
import Login from "./Login";
import Matches, { type Selection } from "./Matches";
import Slip from "./Slip";
import Table from "./Table";
import { Logo, PAINT, call, num } from "./shared";
import { Button, Fault, Icon, Notice, Skeleton } from "./ui";

type Guest = { me: null; claimed: string[]; code: boolean };
const TABS = ["Matches", "Bets", "Table"] as const;
const ICON = { Matches: "matches", Bets: "bets", Table: "table" } as const;

export default function Game() {
  const [data, setData] = useState<GameState | Guest | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<(typeof TABS)[number]>("Matches");
  const [picks, setPicks] = useState<Selection[]>([]);
  const [toast, setToast] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [open, setOpen] = useState(false);
  const turn = useRef(0);

  const refresh = useCallback(async () => {
    const mine = ++turn.current;
    try {
      const d = await call<GameState | Guest>("/api/state");
      if (mine === turn.current) { setData(d); setError(""); }
    } catch (e) { if (mine === turn.current) setError((e as Error).message); }
  }, []);
  useEffect(() => {
    refresh();
    const tick = () => { if (document.visibilityState === "visible") refresh(); };
    const t = setInterval(tick, 60_000);
    document.addEventListener("visibilitychange", tick);
    const lost = () => setError("You're offline. Showing the last scores and points this phone received.");
    addEventListener("offline", lost); addEventListener("online", refresh);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", tick); removeEventListener("offline", lost); removeEventListener("online", refresh); };
  }, [refresh]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  if (!data) {
    return error
      ? <Fault title="Can't open the game" text={error}><Button onClick={refresh}>Try again</Button></Fault>
      : <Skeleton />;
  }
  if (data.me === null) return <Login claimed={data.claimed} code={data.code} onDone={refresh} />;

  const state = data;
  const me = state.table.find((p) => p.name === state.me)!;
  const onState = (s: GameState, message: string) => { turn.current++; setData(s); setToast({ tone: "success", text: message }); };
  const same = (a: Selection, b: Selection) => a.fixture === b.fixture && a.pick === b.pick;
  const toggle = (s: Selection) => setPicks((old) =>
    old.some((p) => same(p, s)) ? old.filter((p) => !same(p, s))
      : [...old.filter((p) => p.fixture !== s.fixture || group(p.pick) !== group(s.pick)), s].slice(-12));

  const go = (t: (typeof TABS)[number]) => { setOpen(false); setTab(t); scrollTo(0, 0); };

  return (
    <div className="app" data-slip={picks.length > 0} data-open={open} style={{ "--me": PAINT[state.me].bg } as React.CSSProperties}>
      <header className="top"><div>
        <span className="mark"><Logo table={state.table} />League</span>
        <span className="purse"><i /><span><small><em>{state.me}</em> available</small><b>{num(me.points)} pts</b></span></span>
      </div></header>
      <div className="page" inert={open}>
        {error && <div className="strip"><Notice tone="error">{error}</Notice></div>}
        {tab === "Matches" && <Matches state={state} picks={picks} toggle={toggle} />}
        {tab === "Bets" && <Bets state={state} onState={onState} fail={(m) => setToast({ tone: "error", text: m })} browse={() => go("Matches")} />}
        {tab === "Table" && <Table state={state} onOut={() => { setPicks([]); setTab("Matches"); refresh(); }} />}
      </div>
      <div className="scrim" onClick={() => setOpen(false)} />
      <div className="dock">
        {toast && <Notice tone={toast.tone}>{toast.text}</Notice>}
        <Slip state={state} picks={picks} open={open} setOpen={setOpen} remove={toggle} clear={() => setPicks([])} onState={onState} refresh={refresh} />
        <nav style={{ "--at": TABS.indexOf(tab) } as React.CSSProperties}>
          {TABS.map((t) => <button key={t} aria-current={t === tab ? "page" : undefined} onClick={() => go(t)}><Icon name={ICON[t]} size={24} />{t}</button>)}
        </nav>
      </div>
    </div>
  );
}
