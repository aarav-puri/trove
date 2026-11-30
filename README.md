<div align="center">

<a href="https://trove-library.vercel.app">
  <img src="public/brand/logo-96.png" alt="Trove" height="64">
</a>

<h1>Trove</h1>

### Save the sites you like. Find them again.

Trove is a library for the websites whose design you love. Save a site and Trove keeps its screenshot, page text and your notes. Then Claude, ChatGPT, Cursor and other assistants can pull from it over MCP when they design something for you.

[**Open Trove**](https://trove-library.vercel.app) · [How it works](#how-it-works) · [Connecting assistants](#connecting-assistants) · [Run it locally](#run-it-locally)

![Next.js 16](https://img.shields.io/badge/Next.js-16-0a0a0a?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-333333?logo=react&logoColor=white)
![Neon Postgres](https://img.shields.io/badge/Neon-Postgres%20%2B%20RLS-333333?logo=postgresql&logoColor=white)
![Better Auth](https://img.shields.io/badge/Better%20Auth-OAuth%202.1-333333)
![MCP](https://img.shields.io/badge/MCP-server-333333)
![Deployed on Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-0a0a0a?logo=vercel&logoColor=white)

</div>

---

## Features

- **Save any website** with its title, favicon, Open Graph image, page text and a screenshot
- **Collections, tags and notes** to group sites by what you liked about them
- **Search everything**, including the text of each saved page, with weighted full-text search
- **MCP server** so assistants can search your library and pull references while they build UI
- **You stay in control**: every assistant connects with OAuth consent, every call is logged, and disconnecting cuts access immediately
- **Private by default**: row-level security on every table, so each library is visible only to its owner

## How it works

1. **Create an account** with email and password.
2. **Save a website.** Trove fetches the page safely, reads its metadata and text, and takes a screenshot.
3. **Organize it** into collections with tags and notes on what you liked.
4. **Connect an assistant** from the MCP page. Ask it to design something and it can look up your saved sites for reference.

## Connecting assistants

The MCP page in the app has setup steps for Claude Code, Codex, Cursor and Google Antigravity.

- **Claude and ChatGPT** connect over OAuth to `https://trove-library.vercel.app/api/mcp`.
- **Claude Code and Cursor** can also use a personal access token:

```bash
claude mcp add --transport http trove https://trove-library.vercel.app/api/mcp \
  --header "Authorization: Bearer trove_pat_..."
```

Tools are read-only by default: `search_saved_websites`, `search_website_content`, `get_website_details`, `get_saved_websites`, `get_collection`, `list_collections` and `list_tags`. `get_user_notes` appears only when notes were granted, and `save_website` only for tokens with write permission.

## Built with

| Layer | Technology |
| --- | --- |
| Web app | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui (Base UI), Motion |
| Database | Neon Postgres with Drizzle, row-level security through the unprivileged `trove_app` role |
| Accounts | Better Auth (email and password) |
| MCP auth | Better Auth OAuth 2.1 provider: dynamic client registration, Client ID Metadata Documents, PKCE, consent screen, audience-bound JWTs |
| Extraction | SSRF-safe fetch, Readability page text, linkedom |
| Screenshots | Headless Chrome through playwright-core (local only) |
| Search | Postgres full-text search, plus pgvector similarity when an embeddings provider is set |
| Hosting | Vercel |

## Repository layout

```
src/app/            Pages: landing, sign in and up, consent, library, collections, search, settings
src/app/api/        Route handlers: auth, MCP, REST API (v1), export, media, OAuth discovery
src/server/         Extraction, screenshots, search, MCP tools, tokens, connections
src/db/             Drizzle schema and the withUser() RLS helper
src/components/     App, library, marketing and settings UI
drizzle/            SQL migrations, including row-level security
scripts/            Local Postgres (PGlite) server, sample library builder
tests/              RLS and concurrency checks
brand/              Logo and illustration masters
```

## Run it locally

Requires Node 20.9+.

```bash
npm install
npm run dev:local                     # local Postgres (PGlite) on :5433 and Next.js on :3000
```

Or point `DATABASE_URL` at your own Postgres and run `npm run dev`.

Create `.env.local` (see `.env.example`):

```bash
BETTER_AUTH_SECRET=...                # openssl rand -hex 32
BETTER_AUTH_URL=http://localhost:3000 # also the OAuth issuer and MCP resource
DATABASE_URL=postgres://...           # set automatically by npm run dev:local
SCREENSHOT_PROVIDER=local-chrome      # or off
AI_GATEWAY_API_KEY=...                # optional: summaries, suggestions, search by meaning
```

| Command | What it does |
| --- | --- |
| `npm run dev:local` | Local Postgres and the Next dev server |
| `npm run dev` | Next only, against your own `DATABASE_URL` |
| `npm run db` | Local Postgres only |
| `npm run test:rls` | Runs the migrations on an in-memory Postgres and checks row-level security |
| `npm run test:db` | Stress test: 200 parallel RLS transactions across 4 pools |
| `npm run build:demo` | Rebuilds the sample library shown to new accounts |

## Deploying

Deploys to Vercel. Set `DATABASE_URL`, `BETTER_AUTH_URL` (the public URL), `NEXT_PUBLIC_APP_URL` and a strong `BETTER_AUTH_SECRET` in the Vercel project. Migrations run on first request, and the database role must be allowed to create `trove_app`. Vercel has no Chrome, so set `SCREENSHOT_PROVIDER=off` there; Trove falls back to Open Graph images and typographic covers.
