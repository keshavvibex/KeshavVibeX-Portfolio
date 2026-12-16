import express from "express";
import rateLimit from "express-rate-limit";
import multer from "multer";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { supabase } from "../db/index.js";
import { SECTIONS, SECTION_ORDER, POST_FIELDS } from "../controllers/sectionController.js";
import { validate } from "../middleware/validate.js";
import * as A from "../controllers/authController.js";
import { HttpError, asyncHandler, dbFail, parseJson } from "../utils/http.js";

const SAFE_RESUME = /^resume-[a-f0-9]{32}\.pdf$/;

function uploadDir() {
  const dir = path.resolve(process.env.UPLOAD_DIR || "./data/uploads");
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  return dir;
}

async function audit(username, action, req) {
  const { error } = await supabase.from("audit").insert([{ username, action, ip: req.ip }]);
  if (error) console.error("Audit write failed", error);
}

async function resumeName() {
  const { data, error } = await supabase.from("kv").select("value").eq("key", "resume_pdf").maybeSingle();
  if (error) throw dbFail(error, "Failed to load resume");
  const name = data?.value;
  return typeof name === "string" && SAFE_RESUME.test(name) ? name : null;
}

/* ---------------- public ---------------- */
export const publicRouter = express.Router();
publicRouter.use(rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: true, legacyHeaders: false }));

publicRouter.get("/site", asyncHandler(async (_req, res) => {
  const { data: sections, error } = await supabase
    .from("sections")
    .select("key, visible, data, updated_at")
    .order("updated_at", { ascending: false });
  if (error) throw dbFail(error, "Failed to load site data");

  const byKey = Object.create(null);
  for (const row of sections ?? []) byKey[row.key] = row;

  const sectionsOut = {};
  for (const key of SECTION_ORDER) {
    const row = byKey[key];
    const def = SECTIONS[key];
    if (!row || !def || !(row.visible || !def.hideable)) continue;
    const data = parseJson(row.data, null);
    if (!data) continue;
    if (key === "booking" && !data.calLink) continue;
    sectionsOut[key] = data;
  }

  let hasResumePdf = false;
  try {
    hasResumePdf = !!(await resumeName());
  } catch (err) {
    console.error("Resume lookup failed while loading site", err);
  }

  res.set("Cache-Control", "no-cache").json({ sections: sectionsOut, hasResumePdf });
}));

publicRouter.get("/posts", asyncHandler(async (_req, res) => {
  const { data: posts, error } = await supabase
    .from("posts")
    .select("slug, title, excerpt, created_at")
    .eq("published", true)
    .order("created_at", { ascending: false });
  if (error) throw dbFail(error, "Failed to load posts");
  res.set("Cache-Control", "no-cache").json({ posts: posts ?? [] });
}));

publicRouter.get("/posts/:slug", asyncHandler(async (req, res) => {
  const slug = String(req.params.slug || "");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new HttpError(404, "Not found");

  const { data: post, error } = await supabase
    .from("posts")
    .select("slug, title, excerpt, content, created_at, updated_at")
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();
  if (error) throw dbFail(error, "Failed to load post");
  if (!post) throw new HttpError(404, "Not found");
  res.set("Cache-Control", "no-cache").json({ post });
}));

publicRouter.get("/resume.pdf", asyncHandler(async (_req, res) => {
  const name = await resumeName();
  if (!name) throw new HttpError(404, "No resume PDF uploaded");

  const { data, error } = await supabase.storage
    .from(process.env.RESUME_BUCKET)
    .download(name);

  if (error) {
    if (error.statusCode === "404" || error.status === 400 || error.message?.includes("not found")) {
      throw new HttpError(404, "Resume PDF is missing");
    }
    throw dbFail(error, "Failed to read resume");
  }

  const buf = Buffer.from(await data.arrayBuffer());

  res.set("Cache-Control", "private, no-cache");
  res.type("pdf").send(buf);
}));

/* ---------------- admin ---------------- */
export const adminRouter = express.Router();
adminRouter.use((_req, res, next) => { res.set("Cache-Control", "no-store"); next(); });
adminRouter.use(A.csrfGuard);

const loginLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => res.status(429).json({ error: "Too many attempts. Try again later." }),
});
const adminLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 600, standardHeaders: true, legacyHeaders: false });

adminRouter.post("/login", loginLimiter, asyncHandler(async (req, res) => {
  const { username, password } = req.body ?? {};
  if (typeof username !== "string" || typeof password !== "string" || username.length > 64 || password.length > 200) {
    throw new HttpError(400, "Invalid credentials");
  }
  const name = username.trim().toLowerCase();

  const { data: user, error: userError } = await supabase
    .from("users")
    .select("id, username, pass_hash, failed, locked_until")
    .eq("username", name)
    .maybeSingle();
  if (userError) throw dbFail(userError, "Sign-in is unavailable. Try again shortly.");

  const now = Date.now();
  if (user && Number(user.locked_until) > now) {
    await audit(name, "login_locked", req);
    throw new HttpError(429, "Too many attempts. Try again later.");
  }

  // Always run scrypt so missing accounts take about as long as a wrong password.
  const ok = A.verifyPassword(password, user?.pass_hash || A.DUMMY_HASH) && !!user;
  if (!ok) {
    if (user) {
      const failed = (user.failed || 0) + 1;
      const { error } = await supabase
        .from("users")
        .update({ failed: failed >= 5 ? 0 : failed, locked_until: failed >= 5 ? now + 15 * 60_000 : 0 })
        .eq("id", user.id);
      if (error) console.error("Failed to record login failure", error);
      await audit(name, "login_failed", req);
    }
    throw new HttpError(401, "Invalid credentials");
  }

  const { error: resetError } = await supabase.from("users").update({ failed: 0, locked_until: 0 }).eq("id", user.id);
  if (resetError) throw dbFail(resetError, "Sign-in is unavailable. Try again shortly.");

  await A.destroySession(req.cookies?.[A.COOKIE]);
  const token = await A.createSession(user.id);
  A.setSessionCookie(res, token);
  await audit(user.username, "login_ok", req);
  res.json({ user: { username: user.username } });
}));

adminRouter.use(adminLimiter);

adminRouter.post("/logout", asyncHandler(async (req, res) => {
  await A.destroySession(req.cookies?.[A.COOKIE]);
  A.clearSessionCookie(res);
  res.json({ ok: true });
}));

adminRouter.use(A.requireAuth);

adminRouter.get("/me", (req, res) => res.json({ user: { username: req.user.username } }));

adminRouter.get("/sections", asyncHandler(async (_req, res) => {
  const { data: rows, error } = await supabase.from("sections").select("key, visible, data, updated_at");
  if (error) throw dbFail(error, "Failed to load sections");

  const byKey = Object.create(null);
  for (const row of rows ?? []) byKey[row.key] = row;

  let resumePdf = false;
  try {
    resumePdf = !!(await resumeName());
  } catch (err) {
    console.error("Resume lookup failed while loading sections", err);
  }

  res.json({
    sections: SECTION_ORDER.map((key) => ({
      key,
      label: SECTIONS[key].label,
      hideable: SECTIONS[key].hideable,
      fields: SECTIONS[key].fields,
      visible: !!byKey[key]?.visible || !SECTIONS[key].hideable,
      data: parseJson(byKey[key]?.data, {}),
      updated_at: byKey[key]?.updated_at ?? null,
    })),
    postFields: POST_FIELDS,
    resumePdf,
  });
}));

adminRouter.put("/sections/:key", asyncHandler(async (req, res) => {
  const def = SECTIONS[req.params.key];
  if (!def) throw new HttpError(404, "Unknown section");
  const { visible, data } = req.body ?? {};
  if (visible === undefined && data === undefined) throw new HttpError(400, "Nothing to update");

  if (visible !== undefined) {
    if (typeof visible !== "boolean" || !def.hideable) throw new HttpError(400, "This section cannot be hidden");
    const { error } = await supabase
      .from("sections")
      .update({ visible, updated_at: Date.now() })
      .eq("key", req.params.key);
    if (error) throw dbFail(error, "Failed to update section");
    await audit(req.user.username, `${visible ? "show" : "hide"}_section:${req.params.key}`, req);
  }

  if (data !== undefined) {
    const { value, errors } = validate(def.fields, data);
    if (errors.length) throw new HttpError(400, "Please fix the highlighted fields", { details: errors });
    const { error } = await supabase
      .from("sections")
      .update({ data: JSON.stringify(value), updated_at: Date.now() })
      .eq("key", req.params.key);
    if (error) throw dbFail(error, "Failed to save section");
    await audit(req.user.username, `edit_section:${req.params.key}`, req);
    return res.json({ ok: true, data: value });
  }

  res.json({ ok: true });
}));

const slugify = (s) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "post";

async function uniqueSlug(base, ignoreId = 0) {
  let slug = base;
  for (let n = 2; n < 100; n += 1) {
    let query = supabase.from("posts").select("id").eq("slug", slug).limit(1);
    if (ignoreId) query = query.neq("id", ignoreId);
    const { data, error } = await query;
    if (error) throw dbFail(error, "Failed to save post");
    if (!data?.length) return slug;
    slug = `${base}-${n}`.slice(0, 80);
  }
  throw new HttpError(409, "Could not generate a unique slug");
}

adminRouter.get("/posts", asyncHandler(async (_req, res) => {
  const { data: posts, error } = await supabase
    .from("posts")
    .select("id, slug, title, excerpt, published, created_at, updated_at")
    .order("created_at", { ascending: false });
  if (error) throw dbFail(error, "Failed to load posts");
  res.json({ posts: posts ?? [] });
}));

adminRouter.get("/posts/:id", asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(404, "Not found");
  const { data: post, error } = await supabase.from("posts").select("*").eq("id", id).maybeSingle();
  if (error) throw dbFail(error, "Failed to load post");
  if (!post) throw new HttpError(404, "Not found");
  res.json({ post });
}));

async function savePost(req, res, id) {
  const { value, errors } = validate(POST_FIELDS, req.body);
  if (errors.length) throw new HttpError(400, "Please fix the highlighted fields", { details: errors });

  const slug = await uniqueSlug(value.slug || slugify(value.title), id || 0);
  const now = Date.now();
  const published = !!value.published;
  const row = { slug, title: value.title, excerpt: value.excerpt, content: value.content, published, updated_at: now };

  if (!id) {
    const { data, error } = await supabase.from("posts").insert({ ...row, created_at: now }).select("id").single();
    if (error) throw dbFail(error, "Failed to save post");
    await audit(req.user.username, `create_post:${data.id}`, req);
    return res.status(201).json({ id: data.id, slug });
  }

  const { data, error } = await supabase.from("posts").update(row).eq("id", id).select("id").maybeSingle();
  if (error) throw dbFail(error, "Failed to save post");
  if (!data) throw new HttpError(404, "Not found");
  await audit(req.user.username, `edit_post:${id}`, req);
  res.json({ id, slug });
}

adminRouter.put("/posts/:id", asyncHandler((req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(404, "Not found");
  return savePost(req, res, id);
}));
adminRouter.post("/posts", asyncHandler((req, res) => savePost(req, res, 0)));

adminRouter.delete("/posts/:id", asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(404, "Not found");
  const { error } = await supabase.from("posts").delete().eq("id", id);
  if (error) throw dbFail(error, "Failed to delete post");
  await audit(req.user.username, `delete_post:${id}`, req);
  res.json({ ok: true });
}));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2.5 * 1024 * 1024, files: 1, fields: 0 },
}).single("file");

adminRouter.post("/resume-pdf", (req, res, next) => {
  upload(req, res, (err) => {
    if (err) return next(err);
    Promise.resolve(storeResume(req, res)).catch(next);
  });
});

async function storeResume(req, res) {
  const buf = req.file?.buffer;
  if (!buf || buf.length < 100 || buf.subarray(0, 5).toString("latin1") !== "%PDF-") {
    throw new HttpError(400, "Please upload a valid PDF file");
  }

  const oldName = await resumeName();
  const name = `resume-${crypto.randomBytes(16).toString("hex")}.pdf`;

  // 1. Upload Buffer directly to Supabase Storage
  const { error: uploadError } = await supabase.storage
    .from(process.env.RESUME_BUCKET)
    .upload(name, buf, {
      contentType: "application/pdf",
      upsert: false,
    });

  if (uploadError) {
    throw dbFail(uploadError, "Failed to store resume");
  }

  // 2. Save the new file reference in your kv table
  const { error: dbError } = await supabase
    .from("kv")
    .upsert({ key: "resume_pdf", value: name });

  if (dbError) {
    // Rollback: remove the newly uploaded file if DB upsert fails
    await supabase.storage.from(process.env.RESUME_BUCKET).remove([name]);
    throw dbFail(dbError, "Failed to store resume");
  }

  // 3. Clean up the previous resume file from Storage so orphaned files don't pile up
  if (oldName && oldName !== name) {
    await supabase.storage.from(process.env.RESUME_BUCKET).remove([oldName]);
  }

  await audit(req.user.username, "upload_resume", req);
  res.json({ ok: true });
}

adminRouter.delete("/resume-pdf", asyncHandler(async (req, res) => {
  const name = await resumeName();

  // 1. Remove the database entry first
  const { error: dbError } = await supabase
    .from("kv")
    .delete()
    .eq("key", "resume_pdf");

  if (dbError) {
    throw dbFail(dbError, "Failed to delete resume");
  }

  // 2. Remove the file from Supabase Storage
  if (name) {
    const { error: storageError } = await supabase.storage
      .from(process.env.RESUME_BUCKET)
      .remove([name]);

    if (storageError) {
      throw dbFail(storageError, "Failed to delete resume file");
    }
  }

  await audit(req.user.username, "delete_resume", req);
  res.json({ ok: true });
}));


adminRouter.post("/password", asyncHandler(async (req, res) => {
  const { current, next } = req.body ?? {};
  if (typeof current !== "string" || typeof next !== "string") throw new HttpError(400, "Invalid request");

  const { data: user, error } = await supabase.from("users").select("id, username, pass_hash").eq("id", req.user.id).maybeSingle();
  if (error) throw dbFail(error, "Could not change password");
  if (!user) throw new HttpError(401, "Not signed in");
  if (!A.verifyPassword(current, user.pass_hash)) throw new HttpError(400, "Current password is incorrect");

  const bad = A.validPassword(next, user.username);
  if (bad) throw new HttpError(400, bad);

  const { error: updateError } = await supabase.from("users").update({ pass_hash: A.hashPassword(next) }).eq("id", user.id);
  if (updateError) throw dbFail(updateError, "Could not change password");

  const { error: sessionError } = await supabase.from("sessions").delete().eq("user_id", user.id);
  if (sessionError) throw dbFail(sessionError, "Password was changed, but other sessions could not be signed out. Sign out and sign in again.");

  const token = await A.createSession(user.id);
  A.setSessionCookie(res, token);
  await audit(user.username, "password_changed", req);
  res.json({ ok: true });
}));

adminRouter.get("/audit", asyncHandler(async (_req, res) => {
  const { data: events, error } = await supabase
    .from("audit")
    .select("ts, username, action, ip")
    .order("id", { ascending: false })
    .limit(25);
  if (error) throw dbFail(error, "Failed to load activity");
  res.json({ events: events ?? [] });
}));
