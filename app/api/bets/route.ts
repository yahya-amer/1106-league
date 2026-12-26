import { currentPlayer } from "@/lib/auth";
import { gameState, parseOrder, placeBets } from "@/lib/game";
import { guard, reply } from "@/lib/http";

export const POST = (req: Request) => guard(async () => {
  const me = await currentPlayer();
  if (!me) return reply({ error: "Sign in again to place bets." }, 401);
  await placeBets(me, parseOrder(await req.json().catch(() => null)));
  return reply(await gameState(me));
});
