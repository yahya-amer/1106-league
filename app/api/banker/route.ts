import { currentPlayer } from "@/lib/auth";
import { gameState, saveBanker } from "@/lib/game";
import { guard, reply } from "@/lib/http";

export const PUT = (req: Request) => guard(async () => {
  const me = await currentPlayer();
  if (!me) return reply({ error: "Sign in again to choose a banker." }, 401);
  await saveBanker(me, await req.json().catch(() => null));
  return reply(await gameState(me));
});
