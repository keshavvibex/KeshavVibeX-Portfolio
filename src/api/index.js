export async function api(path, { method = "GET", body, form } = {}) {
  const baseURL = import.meta.env.VITE_API_BASE_URL || "";
  const opts = { method, credentials: "include", headers: { "X-Requested-With": "admin-panel" } };
  if (form) opts.body = form;
  else if (body !== undefined) {
    opts.headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(baseURL + path, opts);
  } catch (err) {
    throw Object.assign(new Error("Cannot reach the server. Check your connection and try again."), { status: 0, cause: err });
  }

  let data = null;
  try { data = await res.json(); } catch { /* empty or non-JSON body */ }

  if (!res.ok) {
    const message = data?.error || (res.status === 429 ? "Too many attempts. Try again later." : res.statusText || "Request failed");
    throw Object.assign(new Error(message), { status: res.status, details: data?.details });
  }
  return data ?? {};
}
