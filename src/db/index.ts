import "server-only";
import path from "node:path";
import nodeProcess from "node:process";
import { sql } from "drizzle-orm";
import * as authSchema from "./schema/auth";
import * as appSchema from "./schema/app";

export const schema = { ...authSchema, ...appSchema };

/**
 * One database handle for the whole server.
 *
 * DATABASE_URL points at Neon (pulled into .env.local by `neon link`), or any Postgres 15+.
 * `npm run dev:local` instead starts PGlite on :5433 with data in .data/pglite. Migrations run on first use.
 */
async function createDb() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Add your Neon connection string to .env.local (`neon env pull`), or run `npm run dev:local` for a local PGlite database.",
    );
  }
  const { drizzle } = await import("drizzle-orm/postgres-js");
  const postgres = (await import("postgres")).default;
  const { migrate } = await import("drizzle-orm/postgres-js/migrator");

  // Run migrations over a direct (unpooled) connection when one is provided, as Neon recommends.
  const migrationUrl = process.env.DATABASE_URL_UNPOOLED || url;
  const migrator = postgres(migrationUrl, { max: 1, prepare: false, onnotice: () => {} });
  await migrate(drizzle(migrator), { migrationsFolder: path.join(process.cwd(), "drizzle") });
  await migrator.end();

  // Locally PGlite serves a single session, so its pool is capped via DATABASE_POOL_MAX.
  const client = postgres(url, { prepare: false, max: Number(process.env.DATABASE_POOL_MAX) || 10, onnotice: () => {} });
  const db = drizzle(client, { schema });
  return db as unknown as Db;
}

type Db = import("drizzle-orm/pg-core").PgDatabase<import("drizzle-orm/pg-core").PgQueryResultHKT, typeof schema>;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

// Next can evaluate this module in more than one bundle context, each with its own globalThis
// (and sometimes a shimmed `process`). The real node:process module is one object per server
// process, so the handle lives there: exactly one connection pool per process.
const globalForDb = nodeProcess as unknown as { __troveDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  if (!globalForDb.__troveDb) {
    globalForDb.__troveDb = createDb().catch((err) => {
      globalForDb.__troveDb = undefined;
      throw err;
    });
  }
  return globalForDb.__troveDb;
}

/**
 * Run queries as a specific user with Postgres row-level security enforced.
 *
 * Inside the transaction we switch to the unprivileged `trove_app` role and set
 * `app.user_id`; every user table has a policy restricting rows to that id. This is
 * defence in depth: application queries also filter by user id explicitly.
 */
export async function withUser<T>(userId: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  const db = await getDb();
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.user_id', ${userId}, true)`);
    await tx.execute(sql`set local role trove_app`);
    return fn(tx);
  });
}

/** Privileged access for auth internals and token lookups only. */
export async function adminDb() {
  return getDb();
}
