export function appUrl() {
  return (process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
}

/** The MCP protected-resource identifier. Access tokens carry it as their audience. */
export const MCP_RESOURCE = `${appUrl()}/api/mcp`;
