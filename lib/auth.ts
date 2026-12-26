import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { PLAYERS } from "./config.ts";
import { store } from "./store.ts";

const COOKIE = "league1106";
const DAYS = 180;

const same = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};
const hash = (pin: string, salt: string) => scryptSync(pin, salt, 32).toString("hex");

async function secret(): Promise<string> {
  const s = store();
  const have = await s.get<string>("secret");
  if (have) return have;
  await s.set("secret", `k${randomBytes(32).toString("hex")}`, { nx: true });
  return (await s.get<string>("secret"))!;
}

// The PIN record is part of the signature, so resetting a PIN signs that player out everywhere.
const sign = (name: string, exp: string, record: string, key: string) =>
  createHmac("sha256", key).update(`${name}.${exp}.${record}`).digest("hex");

export async function claimed(): Promise<string[]> {
  return Object.keys(await store().hall<string>("pins"));
}

export async function currentPlayer(): Promise<string | null> {
  const [name, exp, sig] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  if (!sig || !(PLAYERS as readonly string[]).includes(name) || Number(exp) < Date.now()) return null;
  const record = (await store().hall<string>("pins"))[name];
  if (!record) return null;
  return same(sig, sign(name, exp, record, await secret())) ? name : null;
}

export async function signIn(name: string, pin: string, code: string): Promise<string | null> {
  const s = store();
  if (!(PLAYERS as readonly string[]).includes(name)) return "Pick your name first.";
  if (!/^\d{4,8}$/.test(pin)) return "Your PIN needs 4 to 8 digits.";
  const tries = await s.incr(`tries:${name}`, 900);
  if (tries > 8) return "Too many tries. Wait 15 minutes, then try again.";

  let record = (await s.hall<string>("pins"))[name];
  if (!record) {
    const want = process.env.FAMILY_CODE?.trim();
    if (want && !same(code.trim().toLowerCase(), want.toLowerCase())) return "That family code isn't right.";
    const salt = randomBytes(16).toString("hex");
    const fresh = `${salt}:${hash(pin, salt)}`;
    if (!(await s.hset("pins", { [name]: fresh }, true))) return `${name} already has a PIN. Enter that one.`;
    record = fresh;
  } else {
    const [salt, h] = record.split(":");
    if (!same(h, hash(pin, salt))) return "That PIN isn't right.";
  }
  await s.del(`tries:${name}`);
  const exp = String(Date.now() + DAYS * 864e5);
  (await cookies()).set(COOKIE, `${name}.${exp}.${sign(name, exp, record, await secret())}`, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && !!process.env.VERCEL,
    path: "/", maxAge: DAYS * 86400,
  });
  return null;
}

export async function signOut() {
  (await cookies()).delete(COOKIE);
}
