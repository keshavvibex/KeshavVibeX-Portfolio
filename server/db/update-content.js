// One-time update of the live hero and projects. Run: node server/db/update-content.js
import { supabase } from "./index.js";
import { SEED } from "./seed-data.js";

for (const key of ["hero", "projects"]) {
  const { data: row, error } = await supabase.from("sections").select("data").eq("key", key).single();
  if (error) throw error;
  console.log(`Old ${key}:`, JSON.stringify(row.data));
  const data = key === "hero" ? { ...row.data, role: SEED.hero.role, intro: SEED.hero.intro } : SEED.projects;
  const res = await supabase.from("sections").update({ data, updated_at: Math.floor(Date.now() / 1000) }).eq("key", key);
  if (res.error) throw res.error;
  console.log(`Updated ${key}`);
}
