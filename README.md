# Trading Journal Dashboard

The dashboard uses a React/Vite frontend, an Express API, Neon Postgres for persistent journal data, and private Vercel Blob storage for screenshots.

## Private access

The application uses a single shared private access password (no public registration). The password is checked server-side and successful logins receive an HTTP-only, SameSite=Strict, 12-hour session cookie. Set `PRIVATE_ACCESS_PASSWORD` and `SESSION_SECRET` in the hosting provider's secret environment settings. Use a password of at least 14 characters and a random session secret of at least 32 characters. Never put secrets in frontend code or commit `.env`.

## Local development

Requirements: Node.js 22.x and npm. Set `DATABASE_URL` or `POSTGRES_URL` to a Neon Postgres connection string. The Vercel Neon integration supplies `POSTGRES_URL` automatically. For screenshot uploads outside Vercel, set `BLOB_READ_WRITE_TOKEN` for a private Vercel Blob store.

```bash
npm install
npm run dev
```

The dashboard is served at `http://localhost:5173` and the API runs on port 3000. In development, the API accepts `local-dev` only when `PRIVATE_ACCESS_PASSWORD` is unset.

## Deploy to Vercel

1. Create and connect a Neon Postgres database. The Vercel Neon integration supplies `POSTGRES_URL`; for a manual connection, set `DATABASE_URL` in the Vercel project's Production and Preview environments.
2. Create a **private** Vercel Blob store and connect it to this Vercel project. The Blob SDK uses Vercel's project OIDC credentials at runtime.
3. Set `PRIVATE_ACCESS_PASSWORD` (at least 14 characters) and `SESSION_SECRET` (at least 32 random characters) in Vercel Environment Variables. Optionally set `AI_API_KEY`, `AI_BASE_URL`, and `AI_MODEL` for free-text coaching.
4. Deploy. Vercel runs the Express app as a function and serves the Vite output from `public/`. The database tables are created automatically when the app first uses the API.

Node.js 22.x is pinned in `package.json`. The SQLite native module has been removed, so dependency installation no longer compiles `better-sqlite3`.

The Neon database starts empty. Existing local SQLite data is not copied automatically; export trades from the local dashboard before switching and import the CSV into the deployed app. The supplied Notion seed files are placeholders.

## Duke AI

The deterministic coaching analytics work without an AI key. Free-text questions require an OpenAI-compatible API key configured server-side. No key is bundled with this source. AI requests contain the journal context prepared by the existing client coach code; avoid uploading sensitive information if you do not want it sent to your configured AI provider.

## Important security note

This is single-password private access, not individual user accounts. Anyone who knows the shared password can access the same journal. Use a strong unique password, keep the URL unlisted, rotate the password if it is shared, and do not expose the database directory publicly.
