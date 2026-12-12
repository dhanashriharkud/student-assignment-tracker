import { handle, ok } from "@/lib/api";
import { clearAuthCookie } from "@/lib/auth";

export const POST = handle(async () => {
  await clearAuthCookie();
  return ok({ loggedOut: true });
});
