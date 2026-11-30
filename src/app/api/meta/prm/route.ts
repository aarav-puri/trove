import { auth } from "@/lib/auth";

// RFC 9728 protected resource metadata for /api/mcp. The Better Auth MCP plugin matches the
// original /.well-known pathname, so rebuild that URL before handing the request over.
export const GET = (request: Request) => {
  const url = new URL(request.url);
  url.pathname = "/.well-known/oauth-protected-resource/api/mcp";
  return auth.handler(new Request(url, request));
};
