// Stress test for scripts/local-db.mjs: many connections running parameterized queries and
// RLS-scoped transactions at once must never see each other's rows or desync the protocol.
//   npm run dev (or npm run db) in another terminal, then: node tests/local-db-concurrency.test.mjs
import assert from "node:assert/strict";
import postgres from "postgres";

const url = process.env.DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:5433/postgres";
const pools = Array.from({ length: 4 }, () => postgres(url, { max: 3, prepare: false, onnotice: () => {} }));
const admin = pools[0];
const users = await admin`select u.id, count(w.id)::int as n from "user" u left join websites w on w.user_id = u.id group by u.id`;
assert.ok(users.length >= 2, "need at least two users with data (sign up two accounts first)");

let checks = 0;
await Promise.all(
  Array.from({ length: 200 }, async (_, i) => {
    const sql = pools[i % pools.length];
    const u = users[i % users.length];
    const n = await sql.begin(async (tx) => {
      await tx`select set_config('app.user_id', ${u.id}, true)`;
      await tx`set local role trove_app`;
      const [{ n }] = await tx`select count(*)::int as n from websites where ${i} >= 0`;
      const [{ owners }] = await tx`select count(distinct user_id)::int as owners from websites`;
      assert.ok(owners <= 1, "a transaction saw another user's rows");
      return n;
    });
    assert.equal(n, u.n, `user ${u.id} expected ${u.n} rows, got ${n}`);
    checks++;
  }),
);
await Promise.all(pools.map((p) => p.end()));
console.log(`local-db concurrency: ${checks} parallel RLS transactions across ${pools.length} pools, all isolated`);
