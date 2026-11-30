import fs from "node:fs/promises";
import path from "node:path";
import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { withUser } from "@/db";
import { websites } from "@/db/schema/app";
import { auth } from "@/lib/auth";
import { MEDIA_DIR } from "@/server/screenshot";

export const runtime = "nodejs";

/** Serve a captured screenshot, only to the user who owns the website it belongs to. */
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!/^[a-zA-Z0-9-]+\.jpg$/.test(file)) return new Response("Not found", { status: 404 });
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return new Response("Unauthorized", { status: 401 });
  const [row] = await withUser(session.user.id, (tx) =>
    tx.select({ id: websites.id }).from(websites).where(and(eq(websites.userId, session.user.id), eq(websites.screenshotPath, file))).limit(1),
  );
  if (!row) return new Response("Not found", { status: 404 });
  try {
    const buf = await fs.readFile(path.join(MEDIA_DIR, file));
    return new Response(new Uint8Array(buf), { headers: { "content-type": "image/jpeg", "cache-control": "private, max-age=31536000, immutable" } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
