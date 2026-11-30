// Row-level security test: runs the real migrations on an in-memory Postgres (PGlite)
// and checks that the trove_app role can only ever see and write its own user's rows.
//   npm run test:rls
import assert from "node:assert/strict";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";

const client = new PGlite();
await migrate(drizzle(client), { migrationsFolder: path.join(process.cwd(), "drizzle") });

for (const id of ["alice", "bob"]) {
  await client.query(`insert into "user" (id, name, email, email_verified, created_at, updated_at) values ($1, $1, $1 || '@test.dev', false, now(), now())`, [id]);
  for (let i = 0; i < (id === "alice" ? 3 : 2); i++) {
    await client.query(
      `insert into websites (id, user_id, url, normalized_url, domain, title, notes) values ($1, $2, $3, $3, 'x.com', 'Site', 'secret note of ' || $2)`,
      [`${id}-${i}`, id, `https://x.com/${id}/${i}`],
    );
  }
}

async function as(userId, fn) {
  await client.exec("begin");
  try {
    if (userId) await client.query("select set_config('app.user_id', $1, true)", [userId]);
    await client.exec("set local role trove_app");
    return await fn();
  } finally {
    await client.exec("rollback");
  }
}

const count = async (sql, params = []) => (await client.query(sql, params)).rows[0].c;

assert.equal(await as("alice", () => count("select count(*)::int c from websites")), 3, "alice sees only her 3 rows");
assert.equal(await as("bob", () => count("select count(*)::int c from websites")), 2, "bob sees only his 2 rows");
assert.equal(await as(null, () => count("select count(*)::int c from websites")), 0, "no user set: no rows");
assert.equal(await as("bob", () => count("select count(*)::int c from websites where notes like '%alice%'")), 0, "bob can't read alice's notes");
assert.equal(await as("bob", () => count("select count(*)::int c from websites where id = 'alice-0'")), 0, "bob can't fetch alice's row by id");

await assert.rejects(
  as("bob", () => client.query(`insert into websites (id, user_id, url, normalized_url, domain, title) values ('evil', 'alice', 'https://e.com', 'https://e.com', 'e.com', 'e')`)),
  "bob can't insert rows owned by alice",
);
const updated = await as("bob", async () => (await client.query(`update websites set title = 'pwned' where user_id = 'alice' returning id`)).rows.length);
assert.equal(updated, 0, "bob can't update alice's rows");
const deleted = await as("bob", async () => (await client.query(`delete from websites where user_id = 'alice' returning id`)).rows.length);
assert.equal(deleted, 0, "bob can't delete alice's rows");
await assert.rejects(as("bob", () => client.query(`select * from session`)), "app role can't read auth sessions");

console.log("RLS: all 9 checks passed");
