export async function api(path, { method = "GET", body, form } = {}) {
  let baseURL = "http://localhost:3000";
  let fullPath = baseURL + path;
  const opts = { method, credentials: "include", headers: { "X-Requested-With": "admin-panel" } };
  if (form) opts.body = form;
  else if (body !== undefined) { opts.headers["Content-Type"] = "application/json"; opts.body = JSON.stringify(body); }
  const res = await fetch(fullPath, opts);
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) throw Object.assign(new Error(data?.error || res.statusText || "Request failed"), { status: res.status, details: data?.details });
  return data;
}
