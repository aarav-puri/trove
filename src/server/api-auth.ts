import "server-only";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { bearer, verifyApiToken, type Principal } from "./tokens";

/** REST API auth: a personal access token, or the signed-in browser session (used by the bookmarklet). */
export async function apiPrincipal(req: Request): Promise<Principal | null> {
  const token = bearer(req);
  if (token) return verifyApiToken(token);
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  return { userId: session.user.id, scopes: ["library:read", "notes:read", "library:write"], source: "session" };
}

export const unauthorized = () =>
  Response.json({ error: "Unauthorized. Send Authorization: Bearer <token>." }, { status: 401, headers: { "www-authenticate": "Bearer" } });
export const forbidden = (scope: string) => Response.json({ error: `This token lacks the ${scope} permission.` }, { status: 403 });

export function cors(res: Response) {
  res.headers.set("access-control-allow-origin", "*");
  res.headers.set("access-control-allow-headers", "authorization, content-type");
  res.headers.set("access-control-allow-methods", "GET, POST, OPTIONS");
  return res;
}
