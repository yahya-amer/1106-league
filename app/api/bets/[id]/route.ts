import { currentPlayer } from "@/lib/auth";
import { gameState, undoBet } from "@/lib/game";
import { guard, reply } from "@/lib/http";

export const DELETE = (_: Request, { params }: { params: Promise<{ id: string }> }) => guard(async () => {
  const me = await currentPlayer();
  if (!me) return reply({ error: "Sign in again to undo bets." }, 401);
  await undoBet(me, (await params).id);
  return reply(await gameState(me));
});
