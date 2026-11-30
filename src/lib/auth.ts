import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { jwt } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { mcp } from "@better-auth/mcp";
import { cimd } from "@better-auth/cimd";
import { fetchClientMetadataResource } from "@better-auth/cimd/node";
import { getDb, schema } from "@/db";
import { appUrl, MCP_RESOURCE } from "@/lib/config";

/** Scopes an assistant can be granted over OAuth. Notes are opt-in. */
export const OAUTH_SCOPES = ["openid", "profile", "email", "offline_access", "library:read", "notes:read"] as const;

// Better Auth needs a synchronous adapter, while our DB handle is created lazily
// (PGlite boots asynchronously). The adapter is resolved on first use.
const db = await getDb();

export const auth = betterAuth({
  appName: "Trove",
  baseURL: appUrl(),
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: { enabled: true, minPasswordLength: 8, autoSignIn: true },
  user: { deleteUser: { enabled: true } },
  session: { cookieCache: { enabled: true, maxAge: 60 * 5 } },
  disabledPaths: ["/token"],
  plugins: [
    jwt({ disableSettingJwtHeader: true }),
    mcp({
      loginPage: "/sign-in",
      consentPage: "/consent",
      resource: MCP_RESOURCE,
      scopes: [...OAUTH_SCOPES],
      // Claude and ChatGPT connectors register themselves with Dynamic Client Registration.
      allowDynamicClientRegistration: true,
      allowUnauthenticatedClientRegistration: true,
      clientRegistrationDefaultApplicationType: "infer",
      clientRegistrationDefaultScopes: ["openid", "offline_access", "library:read"],
      clientRegistrationAllowedScopes: [...OAUTH_SCOPES],
    }),
    cimd({ fetchClientMetadataResource, metadataProfile: "mcp-2026-07-28" }),
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
