import { signIn } from "@/lib/auth";
import { guard, reply } from "@/lib/http";

export const POST = (req: Request) => guard(async () => {
  const b = await req.json().catch(() => ({}));
  const error = await signIn(String(b?.name ?? ""), String(b?.pin ?? ""), String(b?.code ?? ""));
  return error ? reply({ error }, 401) : reply({ ok: true });
});
