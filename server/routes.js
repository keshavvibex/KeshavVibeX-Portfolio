import express from "express";
import rateLimit from "express-rate-limit";
import multer from "multer";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { db, audit, UPLOAD_DIR } from "./db.js";
import { SECTIONS, SECTION_ORDER, POST_FIELDS } from "./sections.js";
import { validate } from "./validate.js";
import * as A from "./auth.js";

const ip = (req) => req.ip;
const parse = (s) => JSON.parse(s);
const getPdf = () => db.prepare("SELECT value FROM kv WHERE key = 'resume_pdf'").get()?.value ?? null;
const sectionVisible = (k) => !!db.prepare("SELECT visible FROM sections WHERE key = ?").get(k)?.visible;

/* ---------------- public ---------------- */
export const publicRouter = express.Router();
publicRouter.use(rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: true, legacyHeaders: false }));

publicRouter.get("/site", (_req, res) => {
  const rows = db.prepare("SELECT key, visible, data FROM sections").all();
  const byKey = Object.fromEntries(rows.map((r) => [r.key, r]));
  const sections = {};
  for (const k of SECTION_ORDER) { // hidden sections are never sent to the browser
    const r = byKey[k];
    if (!r || !(r.visible || !SECTIONS[k].hideable)) continue;
    const data = parse(r.data);
    if (k === "booking" && !data.calLink) continue; // nothing to embed yet
    sections[k] = data;
  }
  res.set("Cache-Control", "no-cache").json({ sections, hasResumePdf: !!getPdf() && !!sections.resume });
});

publicRouter.get("/posts", (_req, res) => {
  if (!sectionVisible("blog")) return res.json({ posts: [] });
  const posts = db.prepare("SELECT slug, title, excerpt, created_at FROM posts WHERE published = 1 ORDER BY created_at DESC LIMIT 50").all();
  res.set("Cache-Control", "no-cache").json({ posts });
});
publicRouter.get("/posts/:slug", (req, res) => {
  const p = sectionVisible("blog") && db.prepare(
    "SELECT slug, title, excerpt, content, created_at, updated_at FROM posts WHERE slug = ? AND published = 1").get(req.params.slug);
  if (!p) return res.status(404).json({ error: "Not found" });
  res.set("Cache-Control", "no-cache").json({ post: p });
});

publicRouter.get("/resume.pdf", (_req, res) => {
  const file = getPdf();
  if (!file || !sectionVisible("resume") || !/^resume-[a-f0-9]{32}\.pdf$/.test(file)) return res.status(404).json({ error: "Not found" });
  res.set({ "Content-Type": "application/pdf", "Content-Disposition": 'attachment; filename="Resume.pdf"', "X-Content-Type-Options": "nosniff", "Cache-Control": "no-cache" });
  res.sendFile(path.join(UPLOAD_DIR, file));
});

/* ---------------- admin ---------------- */
export const adminRouter = express.Router();
adminRouter.use((_req, res, next) => { res.set("Cache-Control", "no-store"); next(); });
adminRouter.use(A.csrfGuard);

const loginLimiter = rateLimit({
  windowMs: 15 * 60_000, limit: 10, standardHeaders: true, legacyHeaders: false,
  handler: (_req, res) => res.status(429).json({ error: "Too many attempts. Try again later." })
});
const adminLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 600, standardHeaders: true, legacyHeaders: false });

adminRouter.post("/login", loginLimiter, (req, res) => {
  console.log("Reach here")
  const { username, password } = req.body ?? {};
  console.log("req body", req.body)
  if (typeof username !== "string" || typeof password !== "string" || username.length > 64 || password.length > 200)
    return res.status(400).json({ error: "Invalid credentials" });
  const name = username.trim().toLowerCase();
  const u = db.prepare("SELECT * FROM users WHERE username = ?").get(name);
  console.log("User : ", u)
  const now = Date.now();
  if (u && u.locked_until > now) { audit(name, "login_locked", ip(req)); return res.status(429).json({ error: "Too many attempts. Try again later." }); }
  const ok = A.verifyPassword(password, u ? u.pass_hash : A.DUMMY_HASH) && !!u; // constant work for unknown users
  console.log("OK===>", ok)
  if (!ok) {
    if (u) {
      const f = u.failed + 1;
      if (f >= 5) db.prepare("UPDATE users SET failed = 0, locked_until = ? WHERE id = ?").run(now + 15 * 60_000, u.id);
      else db.prepare("UPDATE users SET failed = ? WHERE id = ?").run(f, u.id);
    }
    audit(name, "login_failed", ip(req));
    return res.status(401).json({ error: "Invalid credentials" });
  }
  db.prepare("UPDATE users SET failed = 0, locked_until = 0 WHERE id = ?").run(u.id);
  A.destroySession(req.cookies?.[A.COOKIE]);
  A.setSessionCookie(res, A.createSession(u.id)); // fresh token on every login
  audit(name, "login_ok", ip(req));
  res.json({ user: { username: u.username } });
});

adminRouter.use(adminLimiter);
adminRouter.post("/logout", (req, res) => {
  A.destroySession(req.cookies?.[A.COOKIE]);
  A.clearSessionCookie(res);
  res.json({ ok: true });
});
adminRouter.use(A.requireAuth); // everything below needs a valid session

adminRouter.get("/me", (req, res) => res.json({ user: { username: req.user.username } }));

adminRouter.get("/sections", (_req, res) => {
  const rows = db.prepare("SELECT key, visible, data, updated_at FROM sections").all();
  const byKey = Object.fromEntries(rows.map((r) => [r.key, r]));
  res.json({
    sections: SECTION_ORDER.map((k) => ({
      key: k, label: SECTIONS[k].label, hideable: SECTIONS[k].hideable, fields: SECTIONS[k].fields,
      visible: !!byKey[k].visible || !SECTIONS[k].hideable, data: parse(byKey[k].data), updated_at: byKey[k].updated_at
    })),
    postFields: POST_FIELDS, resumePdf: !!getPdf(),
  });
});

adminRouter.put("/sections/:key", (req, res) => {
  const def = SECTIONS[req.params.key];
  if (!def) return res.status(404).json({ error: "Unknown section" });
  const { visible, data } = req.body ?? {};
  if (visible !== undefined) {
    if (typeof visible !== "boolean" || !def.hideable) return res.status(400).json({ error: "This section cannot be hidden" });
    db.prepare("UPDATE sections SET visible = ?, updated_at = ? WHERE key = ?").run(visible ? 1 : 0, Date.now(), req.params.key);
    audit(req.user.username, `${visible ? "show" : "hide"}_section:${req.params.key}`, ip(req));
  }
  if (data !== undefined) {
    const { value, errors } = validate(def.fields, data);
    if (errors.length) return res.status(400).json({ error: "Please fix the highlighted fields", details: errors });
    db.prepare("UPDATE sections SET data = ?, updated_at = ? WHERE key = ?").run(JSON.stringify(value), Date.now(), req.params.key);
    audit(req.user.username, `edit_section:${req.params.key}`, ip(req));
    return res.json({ ok: true, data: value });
  }
  res.json({ ok: true });
});

/* blog */
const slugify = (s) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "post";
function uniqueSlug(base, ignoreId = 0) {
  let slug = base, n = 2;
  while (db.prepare("SELECT 1 FROM posts WHERE slug = ? AND id != ?").get(slug, ignoreId)) slug = `${base}-${n++}`;
  return slug;
}
adminRouter.get("/posts", (_req, res) =>
  res.json({ posts: db.prepare("SELECT id, slug, title, excerpt, published, created_at, updated_at FROM posts ORDER BY created_at DESC").all() }));
adminRouter.get("/posts/:id", (req, res) => {
  const p = db.prepare("SELECT * FROM posts WHERE id = ?").get(+req.params.id);
  p ? res.json({ post: p }) : res.status(404).json({ error: "Not found" });
});
function savePost(req, res, id) {
  const { value, errors } = validate(POST_FIELDS, req.body);
  if (errors.length) return res.status(400).json({ error: "Please fix the highlighted fields", details: errors });
  const slug = uniqueSlug(value.slug || slugify(value.title), id || 0), now = Date.now(), pub = value.published ? 1 : 0;
  if (!id) {
    const r = db.prepare("INSERT INTO posts(slug, title, excerpt, content, published, created_at, updated_at) VALUES (?,?,?,?,?,?,?)")
      .run(slug, value.title, value.excerpt, value.content, pub, now, now);
    audit(req.user.username, `create_post:${r.lastInsertRowid}`, ip(req));
    return res.status(201).json({ id: r.lastInsertRowid, slug });
  }
  const r = db.prepare("UPDATE posts SET slug=?, title=?, excerpt=?, content=?, published=?, updated_at=? WHERE id=?")
    .run(slug, value.title, value.excerpt, value.content, pub, now, id);
  if (!r.changes) return res.status(404).json({ error: "Not found" });
  audit(req.user.username, `edit_post:${id}`, ip(req));
  res.json({ id, slug });
}
adminRouter.post("/posts", (req, res) => savePost(req, res, 0));
adminRouter.put("/posts/:id", (req, res) => savePost(req, res, +req.params.id));
adminRouter.delete("/posts/:id", (req, res) => {
  const r = db.prepare("DELETE FROM posts WHERE id = ?").run(+req.params.id);
  if (!r.changes) return res.status(404).json({ error: "Not found" });
  audit(req.user.username, `delete_post:${req.params.id}`, ip(req));
  res.json({ ok: true });
});

/* resume PDF upload */
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2.5 * 1024 * 1024, files: 1, fields: 0 } }).single("file");
adminRouter.post("/resume-pdf", (req, res) => {
  upload(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.code === "LIMIT_FILE_SIZE" ? "PDF must be under 2.5 MB" : "Upload failed" });
    const buf = req.file?.buffer;
    if (!buf || buf.length < 100 || buf.subarray(0, 5).toString("latin1") !== "%PDF-") return res.status(400).json({ error: "Please upload a valid PDF file" });
    const name = `resume-${crypto.randomBytes(16).toString("hex")}.pdf`; // server-chosen name, never the client's
    fs.writeFileSync(path.join(UPLOAD_DIR, name), buf, { mode: 0o600 });
    const old = getPdf();
    db.prepare("INSERT INTO kv(key, value) VALUES ('resume_pdf', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(name);
    if (old && /^resume-[a-f0-9]{32}\.pdf$/.test(old)) fs.rmSync(path.join(UPLOAD_DIR, old), { force: true });
    audit(req.user.username, "upload_resume_pdf", ip(req));
    res.json({ ok: true });
  });
});
adminRouter.delete("/resume-pdf", (req, res) => {
  const old = getPdf();
  db.prepare("DELETE FROM kv WHERE key = 'resume_pdf'").run();
  if (old && /^resume-[a-f0-9]{32}\.pdf$/.test(old)) fs.rmSync(path.join(UPLOAD_DIR, old), { force: true });
  audit(req.user.username, "delete_resume_pdf", ip(req));
  res.json({ ok: true });
});

/* account */
adminRouter.post("/password", (req, res) => {
  const { current, next } = req.body ?? {};
  if (typeof current !== "string" || typeof next !== "string") return res.status(400).json({ error: "Invalid request" });
  const u = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
  if (!A.verifyPassword(current, u.pass_hash)) return res.status(400).json({ error: "Current password is incorrect" });
  const bad = A.validPassword(next, u.username);
  if (bad) return res.status(400).json({ error: bad });
  db.prepare("UPDATE users SET pass_hash = ? WHERE id = ?").run(A.hashPassword(next), u.id);
  A.destroyUserSessions(u.id); // sign out everywhere, then issue a fresh session
  A.setSessionCookie(res, A.createSession(u.id));
  audit(u.username, "password_changed", ip(req));
  res.json({ ok: true });
});
adminRouter.get("/audit", (_req, res) =>
  res.json({ events: db.prepare("SELECT ts, username, action, ip FROM audit ORDER BY id DESC LIMIT 25").all() }));
