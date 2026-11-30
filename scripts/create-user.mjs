// Create an account directly (no sample library). Used for the owner's account, whose temporary
// password is shorter than the sign-up minimum. Change it in Settings → Account after signing in.
//   DATABASE_URL=... node scripts/create-user.mjs <email> <password> [name]
import crypto from "node:crypto";
import postgres from "postgres";
import { hashPassword } from "better-auth/crypto";

const [email, password, name = email.split("@")[0]] = process.argv.slice(2);
if (!email || !password) throw new Error("usage: create-user.mjs <email> <password> [name]");
const sql = postgres(process.env.DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:5433/postgres", { max: 1, prepare: false });
const [existing] = await sql`select id from "user" where email = ${email.toLowerCase()}`;
if (existing) {
  console.log("exists", existing.id);
} else {
  const id = crypto.randomBytes(16).toString("hex");
  const hash = await hashPassword(password);
  await sql.begin(async (tx) => {
    await tx`insert into "user" (id, name, email, email_verified, created_at, updated_at) values (${id}, ${name}, ${email.toLowerCase()}, false, now(), now())`;
    await tx`insert into account (id, account_id, provider_id, user_id, password, created_at, updated_at) values (${crypto.randomBytes(16).toString("hex")}, ${id}, 'credential', ${id}, ${hash}, now(), now())`;
    await tx`insert into preferences (user_id, demo_dismissed) values (${id}, true)`;
  });
  console.log("created", id);
}
await sql.end();
