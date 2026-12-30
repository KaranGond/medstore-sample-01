import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getDb, IS_SERVERLESS } from "./db";
import { generateSessionToken, hashSessionToken } from "./password";
import type { AdminUser } from "./types";

export const SESSION_COOKIE_NAME = "medaura_session";
const SESSION_DAYS = 7;

interface SignedPayload {
  id: number;
  email: string;
  name: string;
  role: "admin" | "staff";
  exp: number;
}

function getSigningSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  // Fallback derived per deployment so Vercel sample mode survives multi-instance routing.
  // Always set SESSION_SECRET in production environment variables.
  const seed = [
    process.env.VERCEL_PROJECT_ID || "",
    process.env.ADMIN_PASSWORD || "",
    process.env.ADMIN_EMAIL || "admin@medaura.in",
    process.cwd(),
  ].join("|");
  return crypto.createHash("sha256").update(`medaura-session-v1:${seed}`).digest("hex");
}

function signToken(payload: SignedPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");
  return `v2.${encoded}.${sig}`;
}

function verifySignedToken(token: string): SignedPayload | null {
  if (!token.startsWith("v2.")) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [, encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expected = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SignedPayload;
    if (!parsed || typeof parsed.id !== "number" || typeof parsed.exp !== "number") {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function createSession(user: {
  id: number;
  email: string;
  name: string;
  role: "admin" | "staff";
}): { token: string; expiresAt: Date } {
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  if (IS_SERVERLESS) {
    // Stateless HMAC-signed cookie works reliably across Vercel serverless instances
    const token = signToken({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      exp: expiresAt.getTime(),
    });
    return { token, expiresAt };
  }

  const db = getDb();
  db.prepare("DELETE FROM sessions WHERE expires_at < datetime('now')").run();

  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);
  const expiresIso = expiresAt.toISOString().replace("T", " ").slice(0, 19);

  db.prepare(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)"
  ).run(tokenHash, user.id, expiresIso);

  return { token, expiresAt };
}

export function deleteSessionByToken(token: string) {
  if (!token || token.startsWith("v2.")) return;
  const db = getDb();
  db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(
    hashSessionToken(token)
  );
}

function shouldUseSecureCookie(req?: Request): boolean {
  if (process.env.COOKIE_SECURE === "true") return true;
  if (process.env.COOKIE_SECURE === "false") return false;
  if (req) {
    const proto = req.headers.get("x-forwarded-proto");
    if (proto) return proto.split(",")[0].trim() === "https";
    return req.url.startsWith("https://");
  }
  return false;
}

export function attachSessionCookie(
  res: NextResponse,
  token: string,
  expiresAt: Date,
  req?: Request
) {
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
    secure: shouldUseSecureCookie(req),
  });
}

export function clearSessionCookie(res: NextResponse, req?: Request) {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    secure: shouldUseSecureCookie(req),
  });
}

export async function getCurrentAdmin(): Promise<AdminUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  if (token.startsWith("v2.")) {
    const payload = verifySignedToken(token);
    if (!payload) return null;
    return {
      id: payload.id,
      email: payload.email,
      name: payload.name,
      role: payload.role === "staff" ? "staff" : "admin",
      created_at: "",
    };
  }

  const db = getDb();
  const row = db
    .prepare(
      `
      SELECT u.id, u.email, u.name, u.role, u.created_at
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ? AND s.expires_at >= datetime('now')
    `
    )
    .get(hashSessionToken(token)) as Record<string, unknown> | undefined;

  if (!row) return null;
  return {
    id: Number(row.id),
    email: String(row.email),
    name: String(row.name),
    role: row.role === "staff" ? "staff" : "admin",
    created_at: String(row.created_at),
  };
}

export async function requireAdmin(): Promise<
  { admin: AdminUser; error?: undefined } | { admin?: undefined; error: NextResponse }
> {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return {
      error: NextResponse.json({ error: "Authentication required" }, { status: 401 }),
    };
  }
  return { admin };
}
