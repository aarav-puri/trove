import { oauthProviderAuthServerMetadata } from "@better-auth/oauth-provider";
import { auth } from "@/lib/auth";

// RFC 8414 metadata, at the root and at the issuer-path-inserted form (/.well-known/oauth-authorization-server/api/auth).
export const GET = oauthProviderAuthServerMetadata(auth, { headers: { "access-control-allow-origin": "*" } });
