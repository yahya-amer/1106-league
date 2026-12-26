import { Redis } from "@upstash/redis";

export interface Store {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown, o?: { nx?: boolean; ex?: number }): Promise<boolean>;
  del(key: string): Promise<void>;
  incr(key: string, ex: number): Promise<number>;
  hall<T>(key: string): Promise<Record<string, T>>;
  hset(key: string, values: Record<string, unknown>, nx?: boolean): Promise<boolean>;
  hdel(key: string, field: string): Promise<void>;
}

export class SetupError extends Error {}

const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

function upstash(r: Redis): Store {
  return {
    get: (k) => r.get(k),
    async set(k, v, o = {}) {
      const opts = { ...(o.nx ? { nx: true } : {}), ...(o.ex ? { ex: o.ex } : {}) };
      return (await r.set(k, v, opts as never)) !== null;
    },
    async del(k) { await r.del(k); },
    async incr(k, ex) {
      const n = await r.incr(k);
      if (n === 1) await r.expire(k, ex);
      return n;
    },
    hall: async (k) => ((await r.hgetall(k)) ?? {}) as never,
    async hset(k, v, nx) {
      if (!nx) { await r.hset(k, v); return true; }
      const [[f, x]] = Object.entries(v);
      return (await r.hsetnx(k, f, x)) === 1;
    },
    async hdel(k, f) { await r.hdel(k, f); },
  };
}

/** For `npm run dev` only: forgets everything when the server stops. */
function memory(): Store {
  const m = new Map<string, { v: string; until: number }>();
  const read = (k: string) => {
    const e = m.get(k);
    if (!e || e.until < Date.now()) return null;
    return JSON.parse(e.v);
  };
  const put = (k: string, v: unknown, ex?: number) =>
    void m.set(k, { v: JSON.stringify(v), until: ex ? Date.now() + ex * 1000 : Infinity });
  return {
    get: async (k) => read(k),
    async set(k, v, o = {}) {
      if (o.nx && read(k) !== null) return false;
      put(k, v, o.ex);
      return true;
    },
    async del(k) { m.delete(k); },
    async incr(k, ex) { const n = (read(k) ?? 0) + 1; put(k, n, ex); return n; },
    hall: async (k) => read(k) ?? {},
    async hset(k, v, nx) {
      const h = read(k) ?? {};
      if (nx && Object.keys(v)[0] in h) return false;
      put(k, { ...h, ...v });
      return true;
    },
    async hdel(k, f) { const h = read(k) ?? {}; delete h[f]; put(k, h); },
  };
}

const g = globalThis as { __league1106?: Store };

export function store(): Store {
  if (g.__league1106) return g.__league1106;
  if (url && token) return (g.__league1106 = upstash(new Redis({ url, token })));
  if (process.env.VERCEL) {
    throw new SetupError("No database is connected yet. In Vercel, open Storage, add Upstash for Redis, connect it to this project, then redeploy.");
  }
  return (g.__league1106 = memory());
}

/** Run one thing at a time per name, so two taps can't spend the same points twice. */
export async function locked<T>(name: string, fn: () => Promise<T>): Promise<T> {
  const s = store(), key = `lock:${name}`;
  for (let i = 0; i < 25; i++) {
    if (await s.set(key, 1, { nx: true, ex: 30 })) {
      try { return await fn(); } finally { await s.del(key); }
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error("Busy");
}
