import { withUser } from "@/db";
import { apiPrincipal, cors, unauthorized } from "@/server/api-auth";
import { getWebsite } from "@/server/library";
import { serialize } from "../route";

export const runtime = "nodejs";

/** GET /api/v1/websites/:id */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const p = await apiPrincipal(req);
  if (!p) return cors(unauthorized());
  const { id } = await params;
  const w = await withUser(p.userId, (tx) => getWebsite(tx, p.userId, id));
  if (!w) return cors(Response.json({ error: "Not found" }, { status: 404 }));
  return cors(Response.json({ data: serialize(w, p.scopes.includes("notes:read")) }));
}
