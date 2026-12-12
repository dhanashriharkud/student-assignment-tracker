import { handle, ok } from "@/lib/api";
import { requireAuth } from "@/lib/auth";

export const GET = handle(async () => ok(await requireAuth()));
