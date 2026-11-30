import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite", "@electric-sql/pglite-pgvector", "playwright-core", "linkedom", "@mozilla/readability"],
  images: { unoptimized: true },
  // OAuth / MCP discovery documents live under /.well-known but are served by /api routes.
  async rewrites() {
    return [
      { source: "/.well-known/oauth-protected-resource/:path*", destination: "/api/meta/prm" },
      { source: "/.well-known/oauth-protected-resource", destination: "/api/meta/prm" },
      { source: "/.well-known/oauth-authorization-server/:path*", destination: "/api/meta/as" },
      { source: "/.well-known/oauth-authorization-server", destination: "/api/meta/as" },
      { source: "/.well-known/openid-configuration/:path*", destination: "/api/meta/openid" },
      { source: "/.well-known/openid-configuration", destination: "/api/meta/openid" },
    ];
  },
};

export default nextConfig;
