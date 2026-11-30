import "server-only";
import crypto from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { adminDb, withUser } from "@/db";
import { apiTokens, connectionActivity, type TokenScope } from "@/db/schema/app";

export const TOKEN_PREFIX = "trove_pat_";

const hash = (token: string) => crypto.createHash("sha256").update(token).digest("hex");

export async function createApiToken(userId: string, name: string, scopes: TokenScope[]) {
  const token = `${TOKEN_PREFIX}${crypto.randomBytes(24).toString("base64url")}`;
  const allowed: TokenScope[] = ["library:read", "notes:read", "library:write"];
  const clean = [...new Set(scopes.filter((s) => allowed.includes(s)))];
  if (!clean.includes("library:read")) clean.unshift("library:read");
  await withUser(userId, (tx) =>
    tx.insert(apiTokens).values({
      userId,
      name: name.trim().slice(0, 60) || "Untitled token",
      tokenHash: hash(token),
      prefix: token.slice(0, TOKEN_PREFIX.length + 6),
      scopes: clean,
    }),
  );
  return token;
}

export type Principal = {
  userId: string;
  scopes: string[];
  /** "token:<id>" or "oauth:<clientId>" for the activity log */
  source: string;
};

/** Look up a bearer token. Runs privileged because we don't know the user yet; returns only that token's owner. */
export async function verifyApiToken(token: string): Promise<Principal | null> {
  if (!token.startsWith(TOKEN_PREFIX)) return null;
  const db = await adminDb();
  const [row] = await db
    .select({ id: apiTokens.id, userId: apiTokens.userId, scopes: apiTokens.scopes })
    .from(apiTokens)
    .where(and(eq(apiTokens.tokenHash, hash(token)), isNull(apiTokens.revokedAt)));
  if (!row) return null;
  await db.update(apiTokens).set({ lastUsedAt: new Date() }).where(eq(apiTokens.id, row.id));
  return { userId: row.userId, scopes: row.scopes, source: `token:${row.id}` };
}

export function bearer(req: Request) {
  const h = req.headers.get("authorization") ?? "";
  const m = /^Bearer\s+(.+)$/i.exec(h);
  return m?.[1]?.trim() ?? null;
}

export async function logActivity(p: Principal, tool: string, detail?: string) {
  await withUser(p.userId, (tx) =>
    tx.insert(connectionActivity).values({ userId: p.userId, source: p.source, tool, detail: detail?.slice(0, 200) ?? null }),
  ).catch(() => {});
}
