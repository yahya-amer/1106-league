import { claimed, currentPlayer } from "@/lib/auth";
import { gameState } from "@/lib/game";
import { guard, reply } from "@/lib/http";

export const dynamic = "force-dynamic";
export const GET = () => guard(async () => {
  const me = await currentPlayer();
  return reply(me ? await gameState(me) : { me: null, claimed: await claimed(), code: !!process.env.FAMILY_CODE?.trim() });
});
