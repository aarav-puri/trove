#!/usr/bin/env node
/**
 * Local Postgres for development: PGlite (real Postgres compiled to WASM) behind a small
 * wire-protocol server, so the app talks to it exactly like Supabase/Neon over postgres-js.
 *
 * PGlite is a single session. This server lets many connections share it safely:
 *  - Frontend messages are framed and executed in whole batches (up to Sync / Query), so one
 *    client's Parse/Bind/Execute can never interleave with another's.
 *  - While a client has a transaction open, only that client's batches run. Others wait.
 *  - A client that disconnects mid-transaction is rolled back.
 *
 * Usage: node scripts/local-db.mjs [--db=.data/pglite] [--port=5433] [--run "next dev"]
 */
import net from "node:net";
import path from "node:path";
import { spawn } from "node:child_process";
import { PGlite } from "@electric-sql/pglite";

// Accepts --name=value and --name value.
const arg = (name, fallback) => {
  const argv = process.argv.slice(2);
  const eq = argv.find((a) => a.startsWith(`--${name}=`));
  if (eq) return eq.slice(name.length + 3);
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : fallback;
};
const dataDir = path.resolve(arg("db", ".data/pglite"));
const port = Number(arg("port", "5433"));
const run = arg("run", null);

const db = await PGlite.create(dataDir);
console.log(`[local-db] PGlite ready at ${path.relative(process.cwd(), dataDir)}`);

// ---- scheduling -------------------------------------------------------------
let owner = null; // connection id holding an open transaction
let ownerSince = 0;
const DEBUG = !!process.env.LOCAL_DB_DEBUG;
setInterval(() => {
  if (owner !== null && Date.now() - ownerSince > 5000)
    console.warn(`[local-db] connection #${owner} has held a transaction for ${Math.round((Date.now() - ownerSince) / 1000)}s; ${waiting.length} batches waiting`);
}, 5000).unref();
const waiting = []; // { conn, batch, resolve }
let busy = false;

function schedule(conn, batch) {
  return new Promise((resolve) => {
    waiting.push({ conn, batch, resolve });
    pump();
  });
}

async function pump() {
  if (busy) return;
  busy = true;
  try {
    while (waiting.length) {
      const idx = owner === null ? 0 : waiting.findIndex((w) => w.conn === owner);
      if (idx === -1) break; // transaction owner hasn't sent its next batch yet
      const job = waiting.splice(idx, 1)[0];
      let out;
      try {
        out = await db.execProtocolRaw(job.batch);
      } catch (err) {
        console.error("[local-db] batch failed", err);
        out = new Uint8Array(0);
      }
      const next = db.isInTransaction() ? job.conn : null;
      if (next !== owner) ownerSince = Date.now();
      owner = next;
      if (DEBUG) {
        const sqlText = Buffer.from(job.batch).toString("latin1").replace(/[^\x20-\x7e]+/g, " ").slice(0, 140);
        const err = Buffer.from(out).toString("latin1").match(/M([^\0]{3,200})\0/);
        console.log(`[local-db] #${job.conn} owner=${owner} waiting=${waiting.length} :: ${sqlText}${err && out.includes(69) ? `  !! ${err[1]}` : ""}`);
      }
      job.resolve(out);
    }
  } finally {
    busy = false;
  }
}

async function release(conn) {
  // Drop queued work and roll back a transaction this connection left open.
  for (let i = waiting.length - 1; i >= 0; i--) if (waiting[i].conn === conn) waiting.splice(i, 1);
  if (owner === conn) {
    await schedule(conn, simpleQuery("ROLLBACK"));
    owner = null;
  }
  pump();
}

function simpleQuery(sql) {
  const body = Buffer.from(sql + "\0");
  const msg = Buffer.alloc(5 + body.length);
  msg.write("Q", 0);
  msg.writeInt32BE(4 + body.length, 1);
  body.copy(msg, 5);
  return msg;
}

// ---- protocol ---------------------------------------------------------------
let nextId = 1;
const server = net.createServer((socket) => {
  const id = nextId++;
  let buf = Buffer.alloc(0);
  let started = false;
  let pending = []; // frames waiting for Sync/Query
  let chain = Promise.resolve();

  const send = (data) => {
    if (data?.length && !socket.destroyed) socket.write(Buffer.from(data));
  };

  socket.on("data", (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    for (;;) {
      if (!started) {
        if (buf.length < 8) return;
        const len = buf.readInt32BE(0);
        if (buf.length < len) return;
        const code = buf.readInt32BE(4);
        const packet = buf.subarray(0, len);
        buf = buf.subarray(len);
        if (code === 80877103 || code === 80877104) {
          socket.write("N"); // no SSL / GSS
          continue;
        }
        started = true;
        // Startup handshake: PGlite answers with AuthenticationOk + ParameterStatus + ReadyForQuery.
        chain = chain.then(() => schedule(id, packet)).then(send);
        continue;
      }
      if (buf.length < 5) return;
      const type = String.fromCharCode(buf[0]);
      const len = buf.readInt32BE(1);
      if (buf.length < len + 1) return;
      const frame = buf.subarray(0, len + 1);
      buf = buf.subarray(len + 1);
      if (type === "X") {
        socket.end();
        return;
      }
      pending.push(frame);
      if (type === "S" || type === "Q" || type === "H") {
        const batch = Buffer.concat(pending);
        pending = [];
        chain = chain.then(() => schedule(id, batch)).then(send);
      }
    }
  });
  const done = () => {
    chain = chain.then(() => release(id));
  };
  socket.on("close", done);
  socket.on("error", () => socket.destroy());
});

server.listen(port, "127.0.0.1", () => {
  const url = `postgresql://postgres:postgres@127.0.0.1:${port}/postgres`;
  console.log(`[local-db] listening on ${url}`);
  if (run) {
    const child = spawn(run, { shell: true, stdio: "inherit", env: { ...process.env, DATABASE_URL: url, DATABASE_URL_UNPOOLED: url } });
    const stop = () => child.kill("SIGTERM");
    process.on("SIGINT", stop);
    process.on("SIGTERM", stop);
    child.on("exit", async (code) => {
      server.close();
      await db.close();
      process.exit(code ?? 0);
    });
  }
});

const shutdown = async () => {
  server.close();
  await db.close().catch(() => {});
  process.exit(0);
};
if (!run) {
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}
