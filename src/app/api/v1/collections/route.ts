import { withUser } from "@/db";
import { apiPrincipal, cors, unauthorized } from "@/server/api-auth";
import { listCollections } from "@/server/library";

export const runtime = "nodejs";

/** GET /api/v1/collections */
export async function GET(req: Request) {
  const p = await apiPrincipal(req);
  if (!p) return cors(unauthorized());
  const cols = await withUser(p.userId, (tx) => listCollections(tx, p.userId));
  return cors(Response.json({ data: cols.map((c) => ({ id: c.id, name: c.name, description: c.description, website_count: Number(c.count) })) }));
}
