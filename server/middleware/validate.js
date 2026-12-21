// Strict, allow-list validator. Unknown keys are dropped; every value is type- and length-checked.
const EMAIL = /^[^\s@<>()]{1,64}@[^\s@<>()]{1,255}\.[^\s@<>()]{2,}$/;
const URLOK = /^(https:\/\/|http:\/\/|mailto:)[^\s<>"']+$/i;
const CALSLUG = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}(\/[A-Za-z0-9][A-Za-z0-9_.-]{0,63}){0,2}$/;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const clean = (s) => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();

export function validate(fields, data, path = "") {
  const out = {}, errors = [];
  const src = data && typeof data === "object" && !Array.isArray(data) ? data : {};
  for (const [k, f] of Object.entries(fields)) {
    const v = src[k], p = path + k;
    switch (f.type) {
      case "text": case "textarea": case "markdown": case "email": case "url": case "slug": {
        if (v != null && typeof v !== "string") { errors.push(`${p}: must be text`); break; }
        const s = v == null ? "" : clean(v);
        const max = f.max ?? (f.type === "email" ? 254 : f.type === "url" ? 300 : 120);
        if (s.length > max) errors.push(`${p}: too long (max ${max})`);
        else if (f.required && !s) errors.push(`${p}: required`);
        else if (s && f.type === "email" && !EMAIL.test(s)) errors.push(`${p}: invalid email`);
        else if (s && f.type === "url" && !URLOK.test(s)) errors.push(`${p}: must start with https://, http:// or mailto:`);
        else if (s && f.type === "slug" && !SLUG.test(s)) errors.push(`${p}: lowercase letters, numbers and hyphens only`);
        out[k] = s; break;
      }
      case "calslug": { // Cal.com booking link: normalised, then strictly allow-listed (it ends up in an iframe URL)
        if (v != null && typeof v !== "string") { errors.push(`${p}: must be text`); break; }
        const s = (v == null ? "" : clean(v)).replace(/^https?:\/\/(?:app\.)?cal\.com\//i, "").replace(/[?#].*$/, "").replace(/^\/+|\/+$/g, "");
        if (s && !CALSLUG.test(s)) errors.push(`${p}: use the form username/event-slug, e.g. keshav/30min`);
        out[k] = s; break;
      }
      case "number": {
        const n = Number(v);
        if (!Number.isInteger(n) || n < 0 || n > 1e9) errors.push(`${p}: must be a whole number 0–1,000,000,000`);
        out[k] = n; break;
      }
      case "bool": out[k] = v === true; break;
      case "select": {
        if (!f.options.includes(v)) errors.push(`${p}: invalid choice`);
        out[k] = v; break;
      }
      case "strings": {
        if (!Array.isArray(v) || v.length > f.max) { errors.push(`${p}: up to ${f.max} items`); break; }
        out[k] = v.map((x, i) => {
          const s = typeof x === "string" ? clean(x) : "";
          if (s.length > f.itemMax) errors.push(`${p}[${i}]: too long`);
          return s;
        }).filter(Boolean);
        break;
      }
      case "list": {
        if (!Array.isArray(v) || v.length > f.max) { errors.push(`${p}: up to ${f.max} items`); break; }
        out[k] = v.map((item, i) => {
          const r = validate(f.item.fields, item, `${p}[${i}].`);
          errors.push(...r.errors);
          return r.value;
        });
        break;
      }
    }
  }
  return { value: out, errors };
}
