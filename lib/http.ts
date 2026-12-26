import { FeedError } from "./football.ts";
import { Refused } from "./game.ts";
import { SetupError } from "./store.ts";

export const reply = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

export async function guard(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof Refused) return reply({ error: e.message }, 409);
    if (e instanceof SetupError || e instanceof FeedError) return reply({ error: e.message }, 503);
    console.error(e);
    return reply({ error: "Something broke on the server. Try again in a moment." }, 500);
  }
}
