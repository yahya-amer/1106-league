"use client";
import { useState } from "react";
import { PLAYERS } from "@/lib/config";
import { Logo, call, paint } from "./shared";
import { Button, Field, Icon } from "./ui";

const EVEN = PLAYERS.map((name) => ({ name, points: 0 }));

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

  if (name === null) {
    return (
      <main className="welcome">
        <div className="hero"><img src="/peacock.webp" alt="A peacock embroidered in gold thread on black velvet" width={760} height={1317} /></div>
        <h1><Logo table={EVEN} /><span>League</span></h1>
        <p>Predict the scores. Beat the family.</p>
        <h2 id="seat">Who's playing?</h2>
        <div className="seats" role="group" aria-labelledby="seat">
          {PLAYERS.map((p) => (
            <button key={p} style={paint(p)} onClick={() => setName(p)}><i aria-hidden="true">{p[0]}</i>{p}<Icon name="right" size={20} /></button>
          ))}
        </div>
      </main>
    );
  }
  return (
    <main className="signin" style={paint(name)}>
      <div className="signin-bar"><span className="mark"><Logo table={EVEN} /><span>League</span></span><Button look="quiet" onClick={back}>Not {name}?</Button></div>
      <h1>{isNew ? "Welcome," : "Welcome back,"}<b>{name}</b></h1>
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
