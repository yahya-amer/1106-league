"use client";
import { useEffect, useState } from "react";
import { MAX_COMBO, MIN_STAKE } from "@/lib/config";
import { label } from "@/lib/markets";
import { returns, totalOdds } from "@/lib/settle";
import type { GameState } from "@/lib/types";
import type { Selection } from "./Matches";
import { call, num, odds, pts } from "./shared";
import { Button, Fold, Icon, Notice } from "./ui";

type Props = {
  state: GameState; picks: Selection[]; open: boolean; setOpen: (o: boolean) => void;
  remove: (s: Selection) => void; clear: () => void;
  onState: (s: GameState, message: string) => void; refresh: () => Promise<void>;
};
const key = (s: Selection) => `${s.fixture} ${s.pick}`;

export default function Slip({ state, picks, open, setOpen, remove, clear, onState, refresh }: Props) {
  const [combo, setCombo] = useState(false);
  const [stakes, setStakes] = useState<Record<string, string>>({});
  const [comboStake, setComboStake] = useState("50");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [rid, setRid] = useState("");

  const legs = picks.flatMap((s) => {
    const f = state.fixtures.find((x) => x.id === s.fixture);
    return f?.odds ? [{ ...s, f, odds: f.odds[s.pick] }] : [];
  });
  const sig = legs.map((l) => key(l) + l.odds).join() + combo + JSON.stringify(stakes) + comboStake;
  // One id per distinct slip: sending the same slip twice after a dropped connection counts once.
  useEffect(() => { setRid(crypto.randomUUID()); }, [sig]);
  useEffect(() => { setError(""); }, [picks, combo]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [open, setOpen]);
  useEffect(() => { if (!legs.length) setOpen(false); }, [legs.length, setOpen]);

  if (!legs.length) return null;
  const me = state.table.find((p) => p.name === state.me)!;
  const isCombo = combo && legs.length > 1;
  const value = (s: string) => (/^\d+$/.test(s) ? Number(s) : 0);
  const amounts = isCombo ? [value(comboStake)] : legs.map((l) => value(stakes[key(l)] ?? "50"));
  const total = amounts.reduce((a, b) => a + b, 0);
  const all = totalOdds(legs);
  const back = isCombo ? returns(amounts[0], all) : legs.reduce((s, l, i) => s + returns(amounts[i], l.odds), 0);
  const twice = new Set(legs.map((l) => l.fixture)).size !== legs.length;
  const problem = isCombo && twice ? "A combo can only use each match once. Remove one of the picks from the same match."
    : isCombo && legs.length > MAX_COMBO ? `A combo can have up to ${MAX_COMBO} picks.`
    : amounts.some((a) => a < MIN_STAKE) ? `The smallest stake is ${MIN_STAKE} points.`
    : total > me.points ? `You have ${pts(me.points)} to spend.` : "";

  async function place() {
    setBusy(true); setError("");
    try {
      const next = await call<GameState>("/api/bets", "POST", {
        rid, combo: isCombo, stakes: amounts, legs: legs.map(({ fixture, pick, odds }) => ({ fixture, pick, odds })),
      });
      setOpen(false); clear(); setStakes({});
      onState(next, amounts.length === 1 ? "Bet placed" : `${amounts.length} bets placed`);
    } catch (e) {
      await refresh();
      setError((e as Error).message);
    } finally { setBusy(false); }
  }

  return (
    <section className="slip" data-open={open} aria-label="Bet slip">
      <button className="slip-bar" aria-expanded={open} aria-controls="slip-body" onClick={() => setOpen(!open)}>
        <span className="count">{legs.length}</span>
        <strong>{isCombo ? "Combo" : legs.length === 1 ? "Pick" : "Picks"}</strong>
        <span className="figure"><small>Stake</small><b>{num(total)}</b></span>
        <span className="figure"><small>Returns</small><b>{num(back)}</b></span>
        <Icon name="down" size={20} /><span className="sr">{open ? "Close bet slip" : "Open bet slip"}</span>
      </button>
      <Fold open={open} id="slip-body">
        <div className="slip-body">
          {legs.length > 1 && (
            <div className="switch" role="group" aria-label="How to bet">
              <button aria-pressed={!combo} onClick={() => setCombo(false)}>Separate bets</button>
              <button aria-pressed={combo} onClick={() => setCombo(true)}>One combo</button>
            </div>
          )}
          <ul>
            {legs.map((l) => {
              const home = state.teams[l.f.h], away = state.teams[l.f.a], what = label(l.pick, home, away);
              return (
                <li key={key(l)}>
                  <div><strong>{what}</strong><small>{home} v {away}</small></div>
                  <b>{odds(l.odds)}</b>
                  {!isCombo && <Stake name={what} value={stakes[key(l)] ?? "50"} set={(v) => setStakes({ ...stakes, [key(l)]: v })} />}
                  <button className="remove" aria-label={`Remove ${what}`} onClick={() => remove(l)}><Icon name="close" size={20} /></button>
                </li>
              );
            })}
          </ul>
          {isCombo && <div className="combo"><span>All {legs.length} must win</span><b>{odds(all)}</b><Stake name="the combo" value={comboStake} set={setComboStake} /></div>}
          <p className="sum"><span>{isCombo || legs.length === 1 ? "Returns if you win" : "Returns if all win"}</span><b>{pts(back)}</b></p>
          {(error || problem) && <Notice tone="error">{error || problem}</Notice>}
          <Button busy={busy} disabled={!!problem} onClick={place}>
            {busy ? "Placing…" : `Place ${amounts.length === 1 ? "bet" : `${amounts.length} bets`} for ${pts(total)}`}
          </Button>
        </div>
      </Fold>
    </section>
  );
}

function Stake({ name, value, set }: { name: string; value: string; set: (v: string) => void }) {
  return (
    <input className="stake" inputMode="numeric" aria-label={`Stake on ${name}`} value={value} maxLength={7}
      onFocus={(e) => e.target.select()} onChange={(e) => set(e.target.value.replace(/\D/g, ""))} />
  );
}
