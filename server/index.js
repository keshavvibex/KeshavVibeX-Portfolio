import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import fs from "node:fs";
import path from "node:path";
import { publicRouter, adminRouter } from "./routes/index.js";
import "./db/index.js";

const PROD = process.env.NODE_ENV === "production";
if (PROD && !process.env.RESUME_BUCKET) {
  throw new Error("RESUME_BUCKET is required in production (Supabase storage bucket name).");
}

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const DIST = path.resolve("dist");
// Cross-origin frontend (dev server). Unset in production when the app serves its own build.
const CROSS_ORIGIN = process.env.CORS_ORIGIN || (PROD ? null : "http://localhost:5173");

app.disable("x-powered-by");

// "0" or empty means no proxy; only a positive integer enables it.
const proxyHops = Number(process.env.TRUST_PROXY);
if (Number.isInteger(proxyHops) && proxyHops > 0) app.set("trust proxy", proxyHops);

if (CROSS_ORIGIN) {
  app.use(cors({
    origin: CROSS_ORIGIN,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
    optionsSuccessStatus: 204,
  }));
}

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'sha256-UhHnJUtUyfVAqSZjc79KzkrHNGBXas6Du7/sqJhDCx0='", "https://www.googletagmanager.com"],
      styleSrc: ["'self'", "https://fonts.googleapis.com"],
      styleSrcAttr: ["'unsafe-inline'"],
      fontSrc: ["https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https://www.google-analytics.com", "https://www.googletagmanager.com"],
      connectSrc: ["'self'", "https://www.google-analytics.com", "https://region1.google-analytics.com", ...(CROSS_ORIGIN ? [CROSS_ORIGIN] : [])],
      objectSrc: ["'none'"],
      frameSrc: ["https://cal.com", "https://app.cal.com"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
    },
  },
  crossOriginResourcePolicy: false,
}));

app.use(express.json({ limit: "200kb", strict: true }));
app.use(cookieParser());

app.use((req, res, next) => {
  if (req.path.startsWith("/admin") || req.path.startsWith("/api/admin")) {
    res.set("X-Robots-Tag", "noindex, nofollow");
  }
  next();
});

app.use("/api/admin", adminRouter);
app.use("/api", publicRouter);

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Not found" });
});

if (fs.existsSync(DIST)) {
  app.use("/assets", express.static(path.join(DIST, "assets"), { immutable: true, maxAge: "1y" }));
  app.use(express.static(DIST, { index: false, maxAge: "1h" }));
  app.get("*", (_req, res) => {
    res.set("Cache-Control", "no-cache");
    res.sendFile(path.join(DIST, "index.html"));
  });
}

app.use((err, req, res, _next) => {
  if (err.type === "entity.too.large") {
    return res.status(413).json({ error: "Request too large" });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON" });
  }
  if (err.name === "MulterError") {
    const message = err.code === "LIMIT_FILE_SIZE" ? "PDF must be under 2.5 MB" : "Upload failed";
    return res.status(400).json({ error: message });
  }

  const status = Number(err.status) || 500;
  if (status >= 500) {
    console.error(`${req.method} ${req.path}`, err);
  }

  if (err.expose && err.message) {
    const body = { error: err.message };
    if (status < 500 && Array.isArray(err.details) && err.details.length) body.details = err.details;
    return res.status(status).json(body);
  }

  res.status(status >= 400 && status < 600 ? status : 500).json({ error: "Server error" });
});

const server = app.listen(PORT, () => {
  console.log(`Portfolio server on http://localhost:${PORT}`);
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`Port ${PORT} is already in use.`);
  } else {
    console.error("Server failed to start", err);
  }
  process.exit(1);
});

for (const sig of ["SIGTERM", "SIGINT"]) {
  process.on(sig, () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10_000).unref();
  });
}

process.on("unhandledRejection", (err) => {
  console.error("Unhandled rejection", err);
});
