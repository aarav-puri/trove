import "server-only";
import { and, desc, eq, inArray, like, sql } from "drizzle-orm";
import { adminDb, withUser } from "@/db";
import { oauthAccessToken, oauthClient, oauthConsent, oauthRefreshToken } from "@/db/schema/auth";
import { apiTokens, connectionActivity } from "@/db/schema/app";

/** OAuth clients (Claude, ChatGPT, ...) this user has authorized, with their granted scopes. */
export async function listOAuthConnections(userId: string) {
  const db = await adminDb();
  const rows = await db
    .select({
      clientId: oauthConsent.clientId,
      scopes: oauthConsent.scopes,
      grantedAt: oauthConsent.createdAt,
      updatedAt: oauthConsent.updatedAt,
      name: oauthClient.name,
      uri: oauthClient.uri,
      icon: oauthClient.icon,
      redirectUris: oauthClient.redirectUris,
    })
    .from(oauthConsent)
    .innerJoin(oauthClient, eq(oauthClient.clientId, oauthConsent.clientId))
    .where(eq(oauthConsent.userId, userId))
    .orderBy(desc(oauthConsent.createdAt));
  const lastUsed = await withUser(userId, (tx) =>
    tx
      .select({ source: connectionActivity.source, last: sql<Date>`max(${connectionActivity.createdAt})`, calls: sql<number>`count(*)::int` })
      .from(connectionActivity)
      .where(and(eq(connectionActivity.userId, userId), like(connectionActivity.source, "oauth:%")))
      .groupBy(connectionActivity.source),
  );
  const usage = new Map(lastUsed.map((u) => [u.source.slice(6), u]));
  return rows.map((r) => ({ ...r, lastUsedAt: usage.get(r.clientId)?.last ?? null, calls: usage.get(r.clientId)?.calls ?? 0 }));
}

export async function hasConsent(userId: string, clientId: string) {
  const db = await adminDb();
  const [row] = await db
    .select({ id: oauthConsent.id })
    .from(oauthConsent)
    .where(and(eq(oauthConsent.userId, userId), eq(oauthConsent.clientId, clientId)))
    .limit(1);
  return !!row;
}

/** Disconnect: remove consent and revoke every token the client holds for this user. */
export async function revokeOAuthClient(userId: string, clientId: string) {
  const db = await adminDb();
  const now = new Date();
  await db.update(oauthAccessToken).set({ revoked: now }).where(and(eq(oauthAccessToken.userId, userId), eq(oauthAccessToken.clientId, clientId)));
  await db.update(oauthRefreshToken).set({ revoked: now }).where(and(eq(oauthRefreshToken.userId, userId), eq(oauthRefreshToken.clientId, clientId)));
  await db.delete(oauthConsent).where(and(eq(oauthConsent.userId, userId), eq(oauthConsent.clientId, clientId)));
}

export async function listTokens(userId: string) {
  return withUser(userId, async (tx) => {
    const tokens = await tx
      .select({ id: apiTokens.id, name: apiTokens.name, prefix: apiTokens.prefix, scopes: apiTokens.scopes, lastUsedAt: apiTokens.lastUsedAt, revokedAt: apiTokens.revokedAt, createdAt: apiTokens.createdAt })
      .from(apiTokens)
      .where(eq(apiTokens.userId, userId))
      .orderBy(desc(apiTokens.createdAt));
    return tokens;
  });
}

export async function recentActivity(userId: string, limit = 12) {
  const rows = await withUser(userId, (tx) =>
    tx.select().from(connectionActivity).where(eq(connectionActivity.userId, userId)).orderBy(desc(connectionActivity.createdAt)).limit(limit),
  );
  const tokenIds = rows.filter((r) => r.source.startsWith("token:")).map((r) => r.source.slice(6));
  const clientIds = rows.filter((r) => r.source.startsWith("oauth:")).map((r) => r.source.slice(6));
  const names = new Map<string, string>();
  if (tokenIds.length) {
    const t = await withUser(userId, (tx) => tx.select({ id: apiTokens.id, name: apiTokens.name }).from(apiTokens).where(inArray(apiTokens.id, tokenIds)));
    t.forEach((x) => names.set(`token:${x.id}`, x.name));
  }
  if (clientIds.length) {
    const db = await adminDb();
    const c = await db.select({ id: oauthClient.clientId, name: oauthClient.name }).from(oauthClient).where(inArray(oauthClient.clientId, clientIds));
    c.forEach((x) => names.set(`oauth:${x.id}`, x.name ?? "OAuth client"));
  }
  return rows.map((r) => ({ ...r, sourceName: names.get(r.source) ?? (r.source.startsWith("oauth:") ? "Disconnected app" : "Revoked token") }));
}
