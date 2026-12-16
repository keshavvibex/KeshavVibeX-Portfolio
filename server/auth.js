import crypto from "node:crypto";
import { db } from "./db.js";

const N = 32768, R = 8, P = 1, KEYLEN = 64;
const maxmem = (n, r) => 128 * n * r * 2;
export const SESSION_MS = 8 * 60 * 60 * 1000;
export const PROD = process.env.NODE_ENV === "production";
export const COOKIE = PROD ? "__Host-sid" : "sid";

export function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const h = crypto.scryptSync(pw, salt, KEYLEN, { N, r: R, p: P, maxmem: maxmem(N, R) });
  return `scrypt$${N}$${R}$${P}$${salt.toString("base64")}$${h.toString("base64")}`;
}
export function verifyPassword(pw, stored) {
  try {
    const [, n, r, p, s, h] = stored.split("$");
    const hb = Buffer.from(h, "base64");
    const t = crypto.scryptSync(pw, Buffer.from(s, "base64"), hb.length, { N: +n, r: +r, p: +p, maxmem: maxmem(+n, +r) });
    return crypto.timingSafeEqual(t, hb);
  } catch { return false; }
}
export const DUMMY_HASH = hashPassword("dummy-password-used-for-timing-only");

export function validPassword(pw, username = "") {
  if (typeof pw !== "string" || pw.length < 12) return "Password must be at least 12 characters.";
  if (pw.length > 200) return "Password is too long.";
  if (pw.toLowerCase().includes(username.toLowerCase()) && username) return "Password must not contain the username.";
  if (new Set(pw).size < 6) return "Password is too repetitive.";
  return null;
}

const sha = (t) => crypto.createHash("sha256").update(t).digest("hex");
export function createSession(userId) {
  db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(Date.now());
  const token = crypto.randomBytes(32).toString("base64url");
  db.prepare("INSERT INTO sessions(token_hash, user_id, expires_at) VALUES (?, ?, ?)").run(sha(token), userId, Date.now() + SESSION_MS);
  return token;
}
export const destroySession = (token) => token && db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(sha(token));
export const destroyUserSessions = (userId) => db.prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
export function sessionUser(token) {
  if (!token || typeof token !== "string" || token.length > 100) return null;
  return db.prepare(`SELECT u.id, u.username FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ? AND s.expires_at > ?`).get(sha(token), Date.now()) ?? null;
}
export function setSessionCookie(res, token) {
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: "strict", secure: PROD, path: "/", maxAge: SESSION_MS });
}
export const clearSessionCookie = (res) => res.clearCookie(COOKIE, { httpOnly: true, sameSite: "strict", secure: PROD, path: "/" });

export function requireAuth(req, res, next) {
  const user = sessionUser(req.cookies?.[COOKIE]);
  if (!user) return res.status(401).json({ error: "Not signed in" });
  req.user = user;
  next();
}

const ALLOWED_ADMIN_ORIGINS = new Set([
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  ...(process.env.ADMIN_ORIGINS || "")
    .split(",")
    .map(origin => origin.trim())
    .filter(Boolean)
]);

// CSRF defence in depth: SameSite=Strict cookie + custom header + same-origin check.
export function csrfGuard(req, res, next) {

  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    return next();
  }

  // Require custom header
  if (req.get("x-requested-with") !== "admin-panel") {
    return res.status(403).json({
      error: "Invalid request header"
    });
  }

  const origin = req.get("origin");

  if (origin) {
    try {
      const normalizedOrigin = new URL(origin).origin;

      if (!ALLOWED_ADMIN_ORIGINS.has(normalizedOrigin)) {
        return res.status(403).json({
          error: "Origin not allowed"
        });
      }
    } catch {
      return res.status(403).json({
        error: "Invalid origin"
      });
    }
  } else if (PROD) {
    return res.status(403).json({
      error: "Origin required"
    });
  }

  next();
}
