"use client";
import { useState } from "react";
import { PLAYERS } from "@/lib/config";
import { Logo, PAINT, call } from "./shared";
import { Button, Field } from "./ui";

const EVEN = PLAYERS.map((name) => ({ name, points: 1, inPlay: 0 }));
const paint = (p: string) => ({ "--c": PAINT[p].bg, "--ink": PAINT[p].ink }) as React.CSSProperties;

export default function Login({ claimed, code, onDone }: { claimed: string[]; code: boolean; onDone: () => void }) {
  const [name, setName] = useState<string | null>(null);
  const [pin, setPin] = useState("");
  const [family, setFamily] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isNew = name !== null && !claimed.includes(name);
  const codeError = error.includes("family code") ? error : "";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      await call("/api/login", "POST", { name, pin, code: family });
      onDone();
    } catch (x) {
      const m = (x as Error).message;
      setError(m); setBusy(false);
      if (!m.includes("family code")) setPin("");
    }
  }
  const back = () => { setName(null); setError(""); setPin(""); };
  const art = <img src="/peacock.webp" alt="A peacock embroidered in gold thread on black velvet" width={760} height={1317} />;

  if (name === null) {
    return (
      <main className="welcome">
        <div className="art">{art}</div>
        <h1><Logo table={EVEN} /><span>League</span></h1>
        <p id="seat">Choose your seat</p>
        <div className="cards" role="group" aria-labelledby="seat">
          {PLAYERS.map((p, i) => (
            <button key={p} className={`card card-${i + 1}`} style={paint(p)} onClick={() => setName(p)}>
              <span aria-hidden="true">1106</span><strong>{p}</strong>
            </button>
          ))}
        </div>
      </main>
    );
  }
  return (
    <main className="signin" style={paint(name)}>
      <div className="signin-bar"><span className="mark"><Logo table={EVEN} />League</span><Button look="quiet" onClick={back}>Not {name}?</Button></div>
      <header>
        <h1>{isNew ? "Welcome," : "Welcome back,"}<b>{name}</b></h1>
        {art}
      </header>
      <form onSubmit={submit}>
        {isNew && code && (
          <Field label="Family code" error={codeError} value={family} required
            onChange={(e) => { setFamily(e.target.value); setError(""); }} autoComplete="off" autoCapitalize="none" autoFocus />
        )}
        <Field label={isNew ? "Choose a PIN, 4 to 8 digits" : "Your PIN"} error={codeError ? "" : error} secret value={pin} required
          onChange={(e) => { setPin(e.target.value.replace(/\D/g, "")); setError(""); }} inputMode="numeric"
          autoComplete={isNew ? "new-password" : "current-password"} minLength={4} maxLength={8} autoFocus={!(isNew && code)} />
        <Button type="submit" busy={busy} disabled={pin.length < 4}>{busy ? "Signing in…" : isNew ? "Join the league" : "Play"}</Button>
      </form>
    </main>
  );
}
