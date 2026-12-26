"use client";
import { useId, useState } from "react";

const PATHS = {
  matches: <><rect x="3.5" y="5" width="17" height="14" rx="2.5" /><path d="M12 5v14" /><circle cx="12" cy="12" r="2.6" /></>,
  feather: <><path d="M12 3.500c3.400 2.300 5 5 5 7.600a5 5 0 0 1-10 0c0-2.600 1.600-5.300 5-7.600z" /><circle cx="12" cy="11.400" r="1.700" fill="currentColor" /><path d="M12 16.100V21M9.700 19.600l2.300-1.500 2.300 1.500" /></>,
  table: <><path d="M4 19.500v-6h5v6M9.5 19.500v-14h5v14M15 19.500v-9h5v9" /></>,
  left: <path d="m14.5 6-6 6 6 6" />,
  right: <path d="m9.5 6 6 6-6 6" />,
  down: <path d="m6 9.5 6 6 6-6" />,
  close: <path d="m7 7 10 10M17 7 7 17" />,
  check: <path d="m5.5 12.5 4.5 4.5 8.5-9.5" />,
  alert: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.800v5M12 16v.1" /></>,
  lock: <><rect x="5.5" y="10.5" width="13" height="9" rx="2" /><path d="M8.5 10.500V8a3.5 3.5 0 0 1 7 0v2.5" /></>,
  minus: <path d="M6.5 12h11" />,
  plus: <path d="M6.5 12h11M12 6.500v11" />,
};
export function Icon({ name, size = 24 }: { name: keyof typeof PATHS; size?: number }) {
  return (
    <svg className={`icon icon-${name}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{PATHS[name]}</svg>
  );
}

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { look?: "primary" | "quiet"; busy?: boolean };
export function Button({ look = "primary", busy, disabled, className = "", ...rest }: ButtonProps) {
  return <button type="button" {...rest} className={`btn ${look} ${className}`} disabled={disabled || busy} aria-busy={busy || undefined} />;
}

type FieldProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "id"> & { label: string; hint?: string; error?: string; secret?: boolean };
export function Field({ label, hint, error, secret, ...input }: FieldProps) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const note = error || hint;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="field-box">
        <input {...input} id={id} type={secret && !shown ? "password" : "text"} aria-invalid={!!error || undefined} aria-describedby={note ? `${id}n` : undefined} />
        {secret && <button type="button" aria-pressed={shown} onClick={() => setShown(!shown)}>{shown ? "Hide" : "Show"}</button>}
      </div>
      {note && <p id={`${id}n`} className={error ? "field-error" : "field-hint"} role={error ? "alert" : undefined}>{error && <Icon name="alert" size={16} />}{note}</p>}
    </div>
  );
}

export function Notice({ tone, children }: { tone: "error" | "success"; children: React.ReactNode }) {
  return <p className={`notice ${tone}`} role={tone === "error" ? "alert" : "status"}><Icon name={tone === "error" ? "alert" : "check"} size={20} /><span>{children}</span></p>;
}

export function Empty({ title, text, image, action }: { title: string; text: string; image?: React.ReactNode; action?: React.ReactNode }) {
  return <div className="empty">{image}<h2>{title}</h2><p>{text}</p>{action}</div>;
}

export function Fault({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return <main className="fault"><Icon name="alert" size={24} /><h1>{title}</h1><p>{text}</p>{children}</main>;
}

/** The outline of the Predict page: gameweek, then match cards. */
export function Skeleton() {
  return (
    <div className="skeleton" role="status" aria-label="Loading the matches">
      <i style={{ width: 180, height: 44 }} />
      {[0, 1, 2, 3].map((k) => <i key={k} style={{ width: "100%", height: 132 }} />)}
    </div>
  );
}
