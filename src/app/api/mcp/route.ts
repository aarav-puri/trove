import { createMcpHandler } from "@modelcontextprotocol/server";
import { requireMcpAuth } from "@better-auth/mcp";
import { auth } from "@/lib/auth";
import { appUrl, MCP_RESOURCE } from "@/lib/config";
import { createLibraryServer } from "@/server/mcp";
import { hasConsent } from "@/server/connections";
import { bearer, TOKEN_PREFIX, verifyApiToken, type Principal } from "@/server/tokens";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Remote MCP endpoint (Streamable HTTP). Serves both the 2025 and 2026-07-28 protocol eras.
 *
 * Two ways to authenticate, both per-user and revocable:
 *  1. OAuth 2.1 access tokens issued by our Better Auth authorization server
 *     (Claude and ChatGPT connectors discover this through /.well-known metadata).
 *  2. Personal access tokens (trove_pat_...) for clients that take a header, like Claude Code or Cursor.
 */
const mcpHandler = createMcpHandler((ctx) => {
  const principal = ctx.authInfo?.extra?.principal as Principal | undefined;
  if (!principal) throw new Error("Unauthenticated MCP request reached the server factory.");
  return createLibraryServer(principal);
});

const oauthProtected = requireMcpAuth(
  auth,
  async (request, claims) => {
    // Disconnecting in Settings deletes the consent; refuse tokens issued before that immediately.
    if (!(await hasConsent(String(claims.sub), String(claims.azp ?? "")))) {
      return new Response(JSON.stringify({ jsonrpc: "2.0", error: { code: -32001, message: "This connection was disconnected" }, id: null }), {
        status: 401,
        headers: { "content-type": "application/json", "www-authenticate": `Bearer error="invalid_token", resource_metadata="${appUrl()}/.well-known/oauth-protected-resource/api/mcp"` },
      });
    }
    const scopes = typeof claims.scope === "string" ? claims.scope.split(" ") : [];
    const principal: Principal = { userId: String(claims.sub), scopes, source: `oauth:${String(claims.azp ?? claims.client_id ?? "unknown")}` };
    return mcpHandler.fetch(request, {
      authInfo: { token: "", clientId: String(claims.azp ?? ""), scopes, extra: { principal } },
    });
  },
  { resource: MCP_RESOURCE, challengeScopes: ["openid", "offline_access", "library:read"], requiredScopes: ["library:read"] },
);

async function handle(request: Request) {
  const token = bearer(request);
  if (token?.startsWith(TOKEN_PREFIX)) {
    const principal = await verifyApiToken(token);
    if (!principal) {
      return new Response(JSON.stringify({ jsonrpc: "2.0", error: { code: -32001, message: "Invalid or revoked token" }, id: null }), {
        status: 401,
        headers: {
          "content-type": "application/json",
          "www-authenticate": `Bearer error="invalid_token", resource_metadata="${appUrl()}/.well-known/oauth-protected-resource/api/mcp"`,
        },
      });
    }
    return mcpHandler.fetch(request, { authInfo: { token: "", clientId: principal.source, scopes: principal.scopes, extra: { principal } } });
  }
  return oauthProtected(request);
}

export { handle as GET, handle as POST, handle as DELETE };
