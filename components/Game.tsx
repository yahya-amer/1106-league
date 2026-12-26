"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { GameState } from "@/lib/types";
import Login from "./Login";
import Matches from "./Matches";
import Table from "./Table";
import { Logo, PAINT, call, ordinal, pts } from "./shared";
import { Button, Fault, Icon, Notice, Skeleton } from "./ui";

type Guest = { me: null; claimed: string[]; code: boolean };
const TABS = ["Predict", "Table"] as const;
const ICON = { Predict: "matches", Table: "table" } as const;

export default function Game() {
  const [data, setData] = useState<GameState | Guest | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<(typeof TABS)[number]>("Predict");
  const [toast, setToast] = useState("");
  const turn = useRef(0);
  const waiting = useRef(new Map<string, ReturnType<typeof setTimeout>>()); // scores typed but not yet sent

  const refresh = useCallback(async () => {
    const mine = ++turn.current;
    try {
      const d = await call<GameState | Guest>("/api/state");
      if (mine === turn.current && !waiting.current.size) { setData(d); setError(""); }
    } catch (e) { if (mine === turn.current) setError((e as Error).message); }
  }, []);
  useEffect(() => {
    refresh();
    const tick = () => { if (document.visibilityState === "visible") refresh(); };
    const t = setInterval(tick, 60_000);
    document.addEventListener("visibilitychange", tick);
    const lost = () => setError("You're offline. Showing the last scores this phone received.");
    addEventListener("offline", lost); addEventListener("online", refresh);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", tick); removeEventListener("offline", lost); removeEventListener("online", refresh); };
  }, [refresh]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  if (!data) {
    return error
      ? <Fault title="Can't open the game" text={error}><Button onClick={refresh}>Try again</Button></Fault>
      : <Skeleton />;
  }
  if (data.me === null) return <Login claimed={data.claimed} code={data.code} onDone={refresh} />;

  const state = data;
  const mine = state.table.find((p) => p.name === state.me)!;
  const rank = 1 + state.table.filter((p) => p.points > mine.points || (p.points === mine.points && p.exact > mine.exact)).length;

  // The screen changes at once; the server hears a moment later and answers with the truth.
  const change = (fn: (s: GameState) => GameState) => { turn.current++; setData((d) => (d && d.me !== null ? fn(d) : d)); };
  const send = async (url: string, body: unknown) => {
    const at = ++turn.current;
    try {
      const s = await call<GameState>(url, "PUT", body);
      if (at === turn.current && !waiting.current.size) setData(s);
    } catch (e) { setToast((e as Error).message); refresh(); }
  };
  const setTip = (fixture: string, h: number, a: number) => {
    change((s) => ({
      ...s, fixtures: s.fixtures.map((f) => f.id !== fixture ? f : {
        ...f, tipped: f.tipped.includes(s.me) ? f.tipped : [...f.tipped, s.me],
        tips: { ...f.tips, [s.me]: { h, a, banker: f.tips[s.me]?.banker ?? false, pts: null, grade: null } },
      }),
    }));
    clearTimeout(waiting.current.get(fixture));
    waiting.current.set(fixture, setTimeout(() => { waiting.current.delete(fixture); send("/api/tips", { fixture, h, a }); }, 450));
  };
  const setBanker = async (fixture: string) => {
    const f = state.fixtures.find((x) => x.id === fixture)!, tip = f.tips[state.me];
    if (!tip) return;
    change((s) => ({
      ...s, fixtures: s.fixtures.map((x) => x.gw !== f.gw || !x.tips[s.me] ? x
        : { ...x, tips: { ...x.tips, [s.me]: { ...x.tips[s.me], banker: x.id === fixture && !tip.banker } } }),
    }));
    if (waiting.current.has(fixture)) { // the score has to arrive before the banker that sits on it
      clearTimeout(waiting.current.get(fixture)); waiting.current.delete(fixture);
      await send("/api/tips", { fixture, h: tip.h, a: tip.a });
    }
    send("/api/banker", { fixture });
  };
  const go = (t: (typeof TABS)[number]) => { setTab(t); scrollTo(0, 0); };

  return (
    <div className="app" style={{ "--me": PAINT[state.me].bg } as React.CSSProperties}>
      <header className="top"><div>
        <span className="mark"><Logo table={state.table} /><span>League</span></span>
        <button className="me" onClick={() => go("Table")} aria-label={`${state.me}, ${ordinal(rank)} with ${pts(mine.points)}. Open the table`}>
          <small>{state.me} · {ordinal(rank)}</small><b>{pts(mine.points)}</b>
        </button>
      </div></header>
      <div className="page">
        {error && <div className="strip"><Notice tone="error">{error}</Notice></div>}
        {tab === "Predict" && <Matches state={state} setTip={setTip} setBanker={setBanker} />}
        {tab === "Table" && <Table state={state} onOut={() => { setTab("Predict"); refresh(); }} />}
      </div>
      <div className="dock">
        {toast && <Notice tone="error">{toast}</Notice>}
        <nav>
          {TABS.map((t) => <button key={t} aria-current={t === tab ? "page" : undefined} onClick={() => go(t)}><Icon name={ICON[t]} size={22} />{t}</button>)}
        </nav>
      </div>
    </div>
  );
}
