# Keshav Vaishnav — Portfolio + Admin Panel

React + Vite front end, Node/Express + SQLite back end. The public site is driven by content stored in the
database, which you edit from `/admin`.

## Run locally
```bash
npm install
npm run create-admin          # prompts for a username and a password (min 12 chars)
npm run dev:server            # API on http://localhost:3000
npm run dev                   # site + admin on http://localhost:5173 (proxies /api to :3000)
```

## Production
```bash
npm run build
npm run create-admin
NODE_ENV=production TRUST_PROXY=1 npm start     # serves the site, admin and API on $PORT (default 3000)
```
Or with Docker: `docker build -t portfolio . && docker run -p 3000:3000 -v portfolio-data:/data portfolio`, then
`docker exec -it <container> node server/create-admin.js`.

**Serve it over HTTPS** (Render, Railway, Fly.io, a VPS behind nginx/Caddy, or a Cloudflare Tunnel). In production the
session cookie is `Secure`, so the admin will not work over plain HTTP. This app needs a Node host: it cannot run on
GitHub Pages alone. Back up the `DATA_DIR` folder (database + resume PDF).

## What you can do in `/admin`
- **Sections:** show/hide every section (hidden sections are not sent to visitors at all) and edit all their content.
  The hero is always visible.
- **Blog:** create, edit, publish/unpublish and delete Markdown posts (`/blog/<slug>`).
- **Resume:** edit resume entries (experience, education, certifications) and upload a PDF for the Download button.
- **Book a call:** add your Cal.com link (e.g. `yourname/30min`, or paste the full `https://cal.com/…` URL) under Sections → *Book a call*, then switch it on.
  The calendar is embedded as an iframe (only Cal.com is allowed by the Content-Security-Policy), the hero button becomes
  "Book a call", and a "Book" item appears in the nav. Set up the event type, availability and notifications in your Cal.com account.
- **Account:** change your password and review recent sign-ins and edits.

Forgot your password? Run `npm run create-admin` again with the same username to reset it.

## Security model
- Passwords hashed with scrypt (per-user salt); no passwords or secrets in the repo. Admin is created via CLI only.
- Server-side sessions: random 256-bit token, only its SHA-256 stored, `HttpOnly` + `SameSite=Strict` + `Secure` cookie,
  8-hour expiry, new token on login, all sessions revoked on password change.
- Brute-force protection: 10 login attempts / 15 min per IP, plus a 15-minute lockout after 5 failures per account.
  Unknown usernames take the same time as wrong passwords, and errors are generic.
- CSRF: SameSite cookie + required `X-Requested-With` header + same-origin check on every state-changing request.
- Every admin endpoint requires a session; all input is validated against an allow-list schema (types, lengths, URL
  protocols); SQL uses prepared statements only.
- Blog content is Markdown rendered without raw HTML (no XSS from posts); links open with `rel="noopener noreferrer"`.
- Resume upload: PDF only (magic-byte check), max 2.5 MB, stored outside the web root under a random server-chosen name.
- Helmet security headers with a strict Content-Security-Policy, no `X-Powered-By`, no stack traces in errors,
  admin pages marked `noindex`. An audit log records sign-ins and changes.

Content defaults live in `server/seed.js` and are loaded only on first run; after that the database is the source of truth.
