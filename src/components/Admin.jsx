import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api/index.js";
import { Markdown } from "../components/Site.jsx";

const blank = (fields) => Object.fromEntries(Object.entries(fields).map(([k, f]) => [k,
  f.type === "bool" ? false : f.type === "number" ? 0 : f.type === "strings" || f.type === "list" ? [] : f.type === "select" ? f.options[0] : ""]));
const move = (arr, i, d) => { const a = [...arr], j = i + d; if (j < 0 || j >= a.length) return a;[a[i], a[j]] = [a[j], a[i]]; return a; };
const when = (t) => {
  const d = new Date(t);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
};

function RichTextEditor({ f, v, set }) {
  const ref = useRef(null);
  const [preview, setPreview] = useState(false);
  const value = v ?? "";

  const replaceSelection = (before, after, placeholder) => {
    const el = ref.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end) || placeholder;
    const next = `${value.slice(0, start)}${before}${selected}${after}${value.slice(end)}`;
    set(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  };

  const prefixLines = (prefix, ordered = false) => {
    const el = ref.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const lineStart = value.lastIndexOf("\n", start - 1) + 1;
    const nextLine = value.indexOf("\n", end);
    const lineEnd = nextLine === -1 ? value.length : nextLine;
    const lines = value.slice(lineStart, lineEnd).split("\n");
    const replacement = lines.map((line, i) => `${ordered ? `${i + 1}. ` : prefix}${line}`).join("\n");
    set(`${value.slice(0, lineStart)}${replacement}${value.slice(lineEnd)}`);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(lineStart, lineStart + replacement.length);
    });
  };

  const tool = (label, action, title) => (
    <button type="button" className="mini" title={title} aria-label={title}
      onMouseDown={(e) => e.preventDefault()} onClick={action}>{label}</button>
  );

  return (
    <div className="rich">
      <div className="rich-tools">
        {tool("B", () => replaceSelection("**", "**", "bold text"), "Bold")}
        {tool("I", () => replaceSelection("*", "*", "italic text"), "Italic")}
        {tool("H", () => prefixLines("### "), "Heading")}
        {tool("• List", () => prefixLines("- "), "Bulleted list")}
        {tool("1. List", () => prefixLines("", true), "Numbered list")}
        {tool("Link", () => replaceSelection("[", "](https://)", "link text"), "Link")}
        <button type="button" className="mini" onClick={() => setPreview(!preview)}>{preview ? "Edit" : "Preview"}</button>
      </div>
      {preview
        ? <div className="rich-preview"><Markdown>{value}</Markdown></div>
        : <textarea ref={ref} rows={6} className="mono" value={value} maxLength={f.max}
          onChange={(e) => set(e.target.value)} />}
      <small>Markdown formatting is supported. Use the toolbar or type Markdown directly.</small>
    </div>
  );
}

function Field({ f, v, set }) {
  switch (f.type) {
    case "markdown": return <RichTextEditor f={f} v={v} set={set} />;
    case "textarea": return <textarea rows={4} value={v ?? ""} maxLength={f.max} onChange={(e) => set(e.target.value)} />;
    case "number": return <input type="number" min="0" value={v ?? 0} onChange={(e) => set(e.target.value === "" ? 0 : Number(e.target.value))} />;
    case "bool": return <label className="chk"><input type="checkbox" checked={!!v} onChange={(e) => set(e.target.checked)} /> {f.label}</label>;
    case "select": return <select value={v} onChange={(e) => set(e.target.value)}>{f.options.map((o) => <option key={o}>{o}</option>)}</select>;
    case "strings": return (
      <div className="stack">
        {(v ?? []).map((s, i) => (
          <div className="inl" key={i}>
            <input value={s} maxLength={f.itemMax} onChange={(e) => set(v.map((x, j) => (j === i ? e.target.value : x)))} />
            <button type="button" className="mini" onClick={() => set(v.filter((_, j) => j !== i))} aria-label="Remove">✕</button>
          </div>
        ))}
        {(v ?? []).length < f.max && <button type="button" className="mini add" onClick={() => set([...(v ?? []), ""])}>+ Add</button>}
      </div>
    );
    case "list": return (
      <div className="stack">
        {(v ?? []).map((item, i) => (
          <fieldset className="item" key={i}>
            <div className="ih"><b>#{i + 1}</b>
              <span>
                <button type="button" className="mini" onClick={() => set(move(v, i, -1))} aria-label="Move up">↑</button>
                <button type="button" className="mini" onClick={() => set(move(v, i, 1))} aria-label="Move down">↓</button>
                <button type="button" className="mini del" onClick={() => set(v.filter((_, j) => j !== i))}>Remove</button>
              </span></div>
            <Form fields={f.item.fields} value={item} onChange={(nv) => set(v.map((x, j) => (j === i ? nv : x)))} />
          </fieldset>
        ))}
        {(v ?? []).length < f.max && <button type="button" className="mini add" onClick={() => set([...(v ?? []), blank(f.item.fields)])}>+ Add {f.label.toLowerCase().replace(/s$/, "")}</button>}
      </div>
    );
    default: return <input type={f.type === "email" ? "email" : f.type === "url" ? "url" : "text"} value={v ?? ""} maxLength={f.max} onChange={(e) => set(e.target.value)} />;
  }
}
function Form({ fields, value, onChange }) {
  return Object.entries(fields).map(([k, f]) => (
    <div className="fld" key={k}>
      {f.type !== "bool" && <label>{f.label}</label>}
      <Field f={f} v={value?.[k]} set={(nv) => onChange({ ...value, [k]: nv })} />
    </div>
  ));
}
function Errors({ e }) {
  return e ? <div className="err" role="alert"><b>{e.message}</b>{e.details?.length > 0 && <ul>{e.details.map((d) => <li key={d}>{d}</li>)}</ul>}</div> : null;
}

function Login({ onDone }) {
  const [u, setU] = useState(""); const [p, setP] = useState(""); const [err, setErr] = useState(null); const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr(null);
    try { await api("/api/admin/login", { method: "POST", body: { username: u, password: p } }); setP(""); onDone(); }
    catch (x) { setErr(x); setP(""); } finally { setBusy(false); }
  };
  return (
    <div className="login card"><span className="tag">Admin</span><h2>Sign in</h2>
      <form onSubmit={submit} className="stack">
        <div className="fld"><label htmlFor="u">Username</label><input id="u" autoComplete="username" value={u} onChange={(e) => setU(e.target.value)} required /></div>
        <div className="fld"><label htmlFor="p">Password</label><input id="p" type="password" autoComplete="current-password" value={p} onChange={(e) => setP(e.target.value)} required /></div>
        <Errors e={err} />
        <button className="btn" disabled={busy}>{busy ? "Signing in…" : "Sign in →"}</button>
      </form>
    </div>
  );
}

function SectionEditor({ s, resumePdf, reload, onClose }) {
  const [data, setData] = useState(s.data); const [err, setErr] = useState(null); const [ok, setOk] = useState(false);
  const save = async () => {
    setErr(null); setOk(false);
    try { await api(`/api/admin/sections/${s.key}`, { method: "PUT", body: { data } }); setOk(true); reload(); } catch (x) { setErr(x); }
  };
  const up = async (e) => {
    const file = e.target.files[0]; if (!file) return; setErr(null);
    const form = new FormData(); form.append("file", file);
    try { await api("/api/admin/resume-pdf", { method: "POST", form }); reload(); } catch (x) { setErr(x); }
    e.target.value = "";
  };
  return (
    <div className="panel card">
      <div className="ph2"><h2>{s.label}</h2><button className="mini" onClick={onClose}>Close ✕</button></div>
      <Form fields={s.fields} value={data} onChange={setData} />
      {s.key === "resume" && (
        <div className="fld"><label>Resume PDF (max 2.5 MB)</label>
          <div className="inl"><input type="file" accept="application/pdf" onChange={up} />
            {resumePdf && <><a className="mini" href="/api/resume.pdf" target="_blank" rel="noreferrer">View current</a>
              <button className="mini del" onClick={async () => { try { await api("/api/admin/resume-pdf", { method: "DELETE" }); reload(); } catch (x) { setErr(x); } }}>Delete PDF</button></>}
          </div>
          <small>{resumePdf ? "A PDF is uploaded and will show a Download button." : "No PDF uploaded yet."} Uploads take effect immediately.</small>
        </div>
      )}
      <Errors e={err} />
      <div className="inl"><button className="btn" onClick={save}>Save changes</button>{ok && <span className="okm">Saved ✓</span>}</div>
    </div>
  );
}

function Sections() {
  const [d, setD] = useState(null); const [open, setOpen] = useState(null); const [err, setErr] = useState(null);
  const load = useCallback(() => api("/api/admin/sections").then((data) => { setErr(null); setD(data); }).catch(setErr), []);
  useEffect(() => { load(); }, [load]);
  if (err && !d) return <div className="stack"><Errors e={err} /><button className="btn" type="button" onClick={load}>Try again</button></div>;
  if (!d) return <p className="hint">Loading…</p>;
  const toggle = async (s) => { try { await api(`/api/admin/sections/${s.key}`, { method: "PUT", body: { visible: !s.visible } }); load(); } catch (x) { setErr(x); } };
  return (
    <div className="stack">
      <Errors e={err} />
      <p className="hint">Toggle a section to show or hide it on the public site. Hidden sections are not sent to visitors at all.</p>
      {d.sections.map((s) => (
        <div className="stack" key={s.key}>
          <div className="row2">
            <div><b>{s.label}</b><small>{s.visible ? "Visible" : "Hidden"} · updated {when(s.updated_at)}</small></div>
            <div className="inl">
              {s.hideable
                ? <button role="switch" aria-checked={s.visible} aria-label={`${s.visible ? "Hide" : "Show"} ${s.label}`} className={`sw ${s.visible ? "on" : ""}`} onClick={() => toggle(s)}><i /></button>
                : <small>Always on</small>}
              <button className="mini" onClick={() => setOpen(open === s.key ? null : s.key)}>Edit</button>
            </div>
          </div>
          {open === s.key && <SectionEditor key={s.key} s={s} resumePdf={d.resumePdf} reload={load} onClose={() => setOpen(null)} />}
        </div>
      ))}
    </div>
  );
}

function PostEditor({ id, fields, onDone }) {
  const [p, setP] = useState(id ? null : blank(fields)); const [err, setErr] = useState(null); const [prev, setPrev] = useState(false);
  useEffect(() => { if (id) api(`/api/admin/posts/${id}`).then((d) => setP({ ...d.post, published: !!d.post.published })).catch(setErr); }, [id]);
  if (err && !p) return <div className="stack"><Errors e={err} /><button className="mini" type="button" onClick={onDone}>Back</button></div>;
  if (!p) return <p className="hint">Loading…</p>;
  const save = async () => {
    setErr(null);
    try {
      const body = { title: p.title, slug: p.slug, excerpt: p.excerpt, content: p.content, published: p.published };
      await api(id ? `/api/admin/posts/${id}` : "/api/admin/posts", { method: id ? "PUT" : "POST", body }); onDone();
    } catch (x) { setErr(x); }
  };
  return (
    <div className="panel card">
      <div className="ph2"><h2>{id ? "Edit post" : "New post"}</h2><button className="mini" onClick={onDone}>Cancel</button></div>
      <Form fields={{ title: fields.title, slug: { ...fields.slug, label: "Slug (optional, auto-generated from title)" }, excerpt: fields.excerpt }} value={p} onChange={setP} />
      <div className="fld"><div className="inl"><label>Content (Markdown)</label><button className="mini" onClick={() => setPrev(!prev)}>{prev ? "Edit" : "Preview"}</button></div>
        {prev ? <Markdown>{p.content}</Markdown> : <textarea rows={16} className="mono" maxLength={fields.content.max} value={p.content} onChange={(e) => setP({ ...p, content: e.target.value })} />}
        <small>Raw HTML is not rendered. Use Markdown: # headings, **bold**, lists, `code`, links, tables.</small></div>
      <Field f={fields.published} v={p.published} set={(v) => setP({ ...p, published: v })} />
      <Errors e={err} /><div><button className="btn" onClick={save}>{p.published ? "Save & publish" : "Save draft"}</button></div>
    </div>
  );
}
function Blog() {
  const [posts, setPosts] = useState(null); const [fields, setFields] = useState(null); const [edit, setEdit] = useState(undefined); const [err, setErr] = useState(null);
  const load = useCallback(() => {
    api("/api/admin/posts").then((d) => { setErr(null); setPosts(d.posts ?? []); }).catch((x) => { setPosts([]); setErr(x); });
    api("/api/admin/sections").then((d) => setFields(d.postFields)).catch((x) => setErr((cur) => cur || x));
  }, []);
  useEffect(() => { load(); }, [load]);
  if (edit !== undefined && fields) return <PostEditor id={edit} fields={fields} onDone={() => { setEdit(undefined); load(); }} />;
  return (
    <div className="stack"><Errors e={err} />
      <div><button className="btn" onClick={() => setEdit(null)}>+ New post</button></div>
      {!posts ? <p className="hint">Loading…</p> : posts.length === 0 ? <p className="hint">No posts yet.</p> : posts.map((p) => (
        <div className="row2" key={p.id}>
          <div><b>{p.title}</b><small>{p.published ? "Published" : "Draft"} · /blog/{p.slug} · {when(p.updated_at)}</small></div>
          <div className="inl"><button className="mini" onClick={() => setEdit(p.id)}>Edit</button>
            <button className="mini del" onClick={async () => { if (!window.confirm(`Delete “${p.title}”? This cannot be undone.`)) return; try { await api(`/api/admin/posts/${p.id}`, { method: "DELETE" }); load(); } catch (x) { setErr(x); } }}>Delete</button></div>
        </div>
      ))}
    </div>
  );
}

function Account({ user, onLogout }) {
  const [cur, setCur] = useState(""); const [nw, setNw] = useState(""); const [msg, setMsg] = useState(null); const [err, setErr] = useState(null); const [ev, setEv] = useState([]);
  useEffect(() => { api("/api/admin/audit").then((d) => setEv(d.events ?? [])).catch(setErr); }, [msg]);
  const change = async (e) => {
    e.preventDefault(); setErr(null); setMsg(null);
    try { await api("/api/admin/password", { method: "POST", body: { current: cur, next: nw } }); setCur(""); setNw(""); setMsg("Password changed. Other sessions were signed out."); } catch (x) { setErr(x); }
  };
  return (
    <div className="stack">
      <div className="panel card"><h2>Signed in as {user}</h2>
        <form onSubmit={change} className="stack"><h3>Change password</h3>
          <div className="fld"><label>Current password</label><input type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} required /></div>
          <div className="fld"><label>New password (min 12 characters)</label><input type="password" autoComplete="new-password" minLength={12} value={nw} onChange={(e) => setNw(e.target.value)} required /></div>
          <Errors e={err} />{msg && <span className="okm">{msg}</span>}<div><button className="btn">Update password</button></div></form>
        <div><button className="mini del" onClick={onLogout}>Sign out</button></div></div>
      <div className="panel card"><h3>Recent activity</h3>
        <div className="log">{ev.map((e, i) => <div key={i}><span>{when(e.ts)}</span><span>{e.username ?? "—"}</span><span>{e.action}</span><span>{e.ip}</span></div>)}</div></div>
    </div>
  );
}

export default function Admin() {
  const [user, setUser] = useState(undefined); const [tab, setTab] = useState("sections");
  const check = useCallback(() => api("/api/admin/me").then((d) => setUser(d.user.username)).catch(() => setUser(null)), []);
  useEffect(() => {
    document.title = "Admin"; const m = document.createElement("meta"); m.name = "robots"; m.content = "noindex,nofollow"; document.head.appendChild(m);
    check(); return () => m.remove();
  }, [check]);
  const logout = async () => {
    try { await api("/api/admin/logout", { method: "POST" }); }
    catch { /* cookie clear is best-effort; still leave the panel */ }
    setUser(null);
  };
  if (user === undefined) return <main className="adm"><p className="hint">Loading…</p></main>;
  if (!user) return <main className="adm"><Login onDone={check} /></main>;
  return (
    <main className="adm">
      <div className="ahead"><div><span className="tag">Admin panel</span><h1 className="ph">Manage your site</h1></div>
        <div className="inl"><a className="mini" href="/" target="_blank" rel="noreferrer">View site ↗</a><button className="mini" onClick={logout}>Sign out</button></div></div>
      <div className="steps" role="tablist">
        {[["sections", "Sections"], ["blog", "Blog"], ["account", "Account"]].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {tab === "sections" && <Sections />}{tab === "blog" && <Blog />}{tab === "account" && <Account user={user} onLogout={logout} />}
    </main>
  );
}
