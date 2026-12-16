// Usage: npm run create-admin            (prompts for username + password)
//        ADMIN_USERNAME=me ADMIN_PASSWORD='...' npm run create-admin   (non-interactive)
import readline from "node:readline";
import { supabase } from "../db/index.js";
import { hashPassword, validPassword } from "../controllers/authController.js";

async function ask(q, hidden = false) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) { rl._writeToOutput = (s) => { if (s.includes(q)) rl.output.write(s); }; }
    rl.question(q, (a) => { rl.close(); if (hidden) process.stdout.write("\n"); resolve(a); });
  });
}

async function main() {
  const username = (process.env.ADMIN_USERNAME || (await ask("Admin username: "))).trim().toLowerCase();
  if (!/^[a-z0-9_.-]{3,32}$/.test(username)) { console.error("Username: 3-32 chars, letters, numbers, . _ -"); process.exit(1); }
  const password = process.env.ADMIN_PASSWORD || (await ask("Password (min 12 chars): ", true));
  const bad = validPassword(password, username);
  if (bad) { console.error(bad); process.exit(1); }
  const { data: exists, error } = await supabase.from("users").select("id").eq("username", username).maybeSingle();
  if (error) {
    console.error("Could not look up that username.", error.message || error);
    process.exit(1);
  }
  if (exists) {
    const { error: updateError } = await supabase
      .from("users")
      .update({ pass_hash: hashPassword(password), failed: 0, locked_until: 0 })
      .eq("id", exists.id);
    if (updateError) {
      console.error("Could not reset the password.", updateError.message || updateError);
      process.exit(1);
    }
    const { error: sessionError } = await supabase.from("sessions").delete().eq("user_id", exists.id);
    if (sessionError) console.error("Password was reset, but existing sessions could not be revoked.", sessionError.message || sessionError);
    console.log(`Password reset for "${username}".`);
  } else {
    const { error: insertError } = await supabase
      .from("users")
      .insert({ username, pass_hash: hashPassword(password), created_at: Date.now() });
    if (insertError) {
      console.error("Could not create the admin user.", insertError.message || insertError);
      process.exit(1);
    }
    console.log(`Admin "${username}" created.`);
  }
  process.exit(0);
}

main().catch((err) => {
  console.error(err?.message || err);
  process.exit(1);
});
