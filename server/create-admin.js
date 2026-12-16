// Usage: npm run create-admin            (prompts for username + password)
//        ADMIN_USERNAME=me ADMIN_PASSWORD='...' npm run create-admin   (non-interactive)
import readline from "node:readline";
import { db } from "./db.js";
import { hashPassword, validPassword } from "./auth.js";

function ask(q, hidden = false) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) { rl._writeToOutput = (s) => { if (s.includes(q)) rl.output.write(s); }; }
    rl.question(q, (a) => { rl.close(); if (hidden) process.stdout.write("\n"); resolve(a); });
  });
}
const username = (process.env.ADMIN_USERNAME || (await ask("Admin username: "))).trim().toLowerCase();
if (!/^[a-z0-9_.-]{3,32}$/.test(username)) { console.error("Username: 3-32 chars, letters, numbers, . _ -"); process.exit(1); }
const password = process.env.ADMIN_PASSWORD || (await ask("Password (min 12 chars): ", true));
const bad = validPassword(password, username);
if (bad) { console.error(bad); process.exit(1); }
const exists = db.prepare("SELECT id FROM users WHERE username = ?").get(username);
if (exists) { db.prepare("UPDATE users SET pass_hash = ?, failed = 0, locked_until = 0 WHERE id = ?").run(hashPassword(password), exists.id); db.prepare("DELETE FROM sessions WHERE user_id = ?").run(exists.id); console.log(`Password reset for "${username}".`); }
else { db.prepare("INSERT INTO users(username, pass_hash, created_at) VALUES (?, ?, ?)").run(username, hashPassword(password), Date.now()); console.log(`Admin "${username}" created.`); }
