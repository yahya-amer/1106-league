import { currentPlayer } from "@/lib/auth";
import { gameState, saveTip } from "@/lib/game";
import { guard, reply } from "@/lib/http";

export const PUT = (req: Request) => guard(async () => {
  const me = await currentPlayer();
  if (!me) return reply({ error: "Sign in again to save predictions." }, 401);
  await saveTip(me, await req.json().catch(() => null));
  return reply(await gameState(me));
});
