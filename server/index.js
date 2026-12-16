import express from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import fs from "node:fs";
import path from "node:path";
import { publicRouter, adminRouter } from "./routes.js";
import "./db.js";

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const DIST = path.resolve("dist");

app.disable("x-powered-by");
if (process.env.TRUST_PROXY) app.set("trust proxy", Number(process.env.TRUST_PROXY) || 1); // set when behind a proxy/tunnel so rate limits see real IPs
app.use(helmet({
  contentSecurityPolicy: { directives: {
    defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "https://fonts.googleapis.com"], styleSrcAttr: ["'unsafe-inline'"],
    fontSrc: ["https://fonts.gstatic.com"], imgSrc: ["'self'", "data:"], connectSrc: ["'self'"],
    objectSrc: ["'none'"], frameSrc: ["https://cal.com", "https://app.cal.com"], baseUri: ["'self'"], formAction: ["'self'"], frameAncestors: ["'none'"] } },
  crossOriginResourcePolicy: { policy: "same-origin" },
}));
app.use(express.json({ limit: "200kb", strict: true }));
app.use(cookieParser());
app.use((req, res, next) => { if (req.path.startsWith("/admin") || req.path.startsWith("/api/admin")) res.set("X-Robots-Tag", "noindex, nofollow"); next(); });

app.use("/api/admin", adminRouter);
app.use("/api", publicRouter);
app.use("/api", (_req, res) => res.status(404).json({ error: "Not found" }));

if (fs.existsSync(DIST)) {
  app.use(express.static(DIST, { index: false, maxAge: "1h" }));
  app.get("*", (_req, res) => res.sendFile(path.join(DIST, "index.html")));
}
app.use((err, _req, res, _next) => { // never leak stack traces
  if (err.type === "entity.too.large") return res.status(413).json({ error: "Request too large" });
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON" });
  console.error(err);
  res.status(500).json({ error: "Server error" });
});

app.listen(PORT, () => console.log(`Portfolio server on http://localhost:${PORT}`));
