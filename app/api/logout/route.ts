import { signOut } from "@/lib/auth";
import { guard, reply } from "@/lib/http";

export const POST = () => guard(async () => { await signOut(); return reply({ ok: true }); });
