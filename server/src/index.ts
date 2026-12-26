import express from "express";
import {
  crossOriginOpenerPolicy,
  crossOriginResourcePolicy,
  originAgentCluster,
  referrerPolicy,
  strictTransportSecurity,
  xContentTypeOptions,
  xDnsPrefetchControl,
  xDownloadOptions,
  xFrameOptions,
  xPermittedCrossDomainPolicies,
  xXssProtection,
} from "helmet";
import { rateLimit } from "express-rate-limit";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import { timingSafeEqual } from "node:crypto";
import { Readable } from "node:stream";
import path from "node:path";
import { del as deleteBlob, get as getBlob, put as putBlob } from "@vercel/blob";
import { Actions } from "./actions.js";
import { db, ensureDatabase } from "./db.js";
import type { Ctx } from "./runtime.js";

const app = express();
const port = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === "production";
const accessPassword = process.env.PRIVATE_ACCESS_PASSWORD;
const sessionSecret = process.env.SESSION_SECRET;
if (isProduction && (!accessPassword || accessPassword.length < 14 || !sessionSecret || sessionSecret.length < 32)) {
  throw new Error("Set PRIVATE_ACCESS_PASSWORD (14+ chars) and SESSION_SECRET (32+ chars) before production start.");
}
const secret = sessionSecret || "local-development-only-secret-change-me";

app.disable("x-powered-by");
app.get("/health", (_req, res) => res.json({ ok: true }));
app.use(
  crossOriginOpenerPolicy(),
  crossOriginResourcePolicy(),
  originAgentCluster(),
  referrerPolicy(),
  strictTransportSecurity(),
  xContentTypeOptions(),
  xDnsPrefetchControl(),
  xDownloadOptions(),
  xFrameOptions(),
  xPermittedCrossDomainPolicies(),
  xXssProtection(),
);
app.use(express.json({ limit: "18mb" }));
app.use(cookieParser());
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: true, legacyHeaders: false, message: { error: "Too many login attempts. Try again later." } });
const cookieOptions = { httpOnly: true, secure: isProduction, sameSite: "strict" as const, path: "/", maxAge: 12 * 60 * 60 * 1000 };
function authenticated(req: express.Request, res: express.Response, next: express.NextFunction) {
  const token = req.cookies?.tj_session;
  if (!token) return res.status(401).json({ error: "Authentication required" });
  try { jwt.verify(token, secret); next(); } catch { res.clearCookie("tj_session", { path: "/" }); return res.status(401).json({ error: "Session expired. Please sign in again." }); }
}
function passwordMatches(candidate: string) {
  if (!accessPassword) return !isProduction && candidate === "local-dev";
  const a = Buffer.from(candidate); const b = Buffer.from(accessPassword);
  return a.length === b.length && timingSafeEqual(a, b);
}
app.post("/api/login", loginLimiter, (req, res) => {
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!passwordMatches(password)) return res.status(401).json({ error: "Invalid access password" });
  const token = jwt.sign({ scope: "private-journal" }, secret, { expiresIn: "12h", issuer: "trading-journal" });
  res.cookie("tj_session", token, cookieOptions).json({ ok: true });
});
app.post("/api/logout", authenticated, (_req, res) => res.clearCookie("tj_session", { path: "/" }).json({ ok: true }));
app.get("/api/session", authenticated, (_req, res) => res.json({ authenticated: true }));
app.post("/api/actions", authenticated, async (req, res) => {
  try {
    await ensureDatabase();
    const actionName = req.body?.action;
    const action = (Actions as Record<string, any>)[actionName];
    if (!action || typeof action.handler !== "function") return res.status(404).json({ error: "Unknown action" });
    const args = action.request.parse(req.body?.args ?? {});
    const ctx: Ctx = {
      db: () => db,
      blobs: {
        put: async (key, bytes, options) => {
          await putBlob(key, Buffer.from(bytes), {
            access: "private",
            addRandomSuffix: false,
            contentType: options.contentType,
          });
        },
        getUrl: async (key) => `/api/blobs?key=${encodeURIComponent(key)}`,
        delete: async (key) => { await deleteBlob(key); },
      },
      inference: { complete: async (prompt, options) => {
        const endpoint = process.env.AI_BASE_URL || "https://api.openai.com/v1/chat/completions";
        const apiKey = process.env.AI_API_KEY;
        if (!apiKey) throw new Error("Duke AI is not configured yet. Set AI_API_KEY on the server.");
        const response = await fetch(endpoint, { method: "POST", headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" }, body: JSON.stringify({ model: process.env.AI_MODEL || "gpt-4o-mini", temperature: 0.3, messages: [{ role: "system", content: options.system }, { role: "user", content: prompt }] }), signal: AbortSignal.timeout(options.timeout_secs * 1000) });
        if (!response.ok) throw new Error(`AI provider returned ${response.status}`);
        const payload = await response.json() as any;
        return String(payload.choices?.[0]?.message?.content || "");
      } },
      invalidateQueries: () => undefined,
    };
    const result = await action.handler(ctx, args);
    res.json({ result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Request failed";
    res.status(400).json({ error: message });
  }
});
app.get("/api/blobs", authenticated, async (req, res) => {
  const key = req.query.key;
  if (typeof key !== "string" || !key.startsWith("screenshots/") || key.includes("..")) {
    return res.status(400).json({ error: "Invalid screenshot key" });
  }
  const blob = await getBlob(key, { access: "private" });
  if (!blob || blob.statusCode !== 200) return res.sendStatus(404);
  res.setHeader("Content-Type", blob.blob.contentType);
  res.setHeader("X-Content-Type-Options", "nosniff");
  Readable.from(blob.stream as AsyncIterable<Uint8Array>).pipe(res);
});
if (isProduction) app.use(express.static(path.resolve("public")));
app.get("*", (_req, res) => {
  if (isProduction) return res.sendFile(path.resolve("public/index.html"));
  res.status(200).send("Trading Journal API is running. Start the Vite client separately in development.");
});
if (process.env.VERCEL !== "1") {
  app.listen(port, "0.0.0.0", () => console.log(`Trading Journal listening on ${port}`));
}

export default app;
