import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { api } from "../api/index.js";
import { navigate } from "./Nav.jsx";
import UserAvatar from "./UserAvatar.jsx";

const RM = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const FILTERS = [["all", "All"], ["be", "Backend"], ["ai", "AI"], ["ops", "Infra & Ops"]];
const NAV = [["work", "projects", "Work"], ["stack", "skills", "Stack"], ["blog", "blog", "Blog"], ["contact", "contact", "Contact"]];
const CALSLUG = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}(\/[A-Za-z0-9][A-Za-z0-9_.-]{0,63}){0,2}$/;
const fmt = (t) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

function useReveal() {
  const ref = useRef(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, on];
}

function Card({ tag, i = 0, className = "", children, id }) {
  const [ref, on] = useReveal();
  const spot = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };
  return (
    <article ref={ref} id={id} onPointerMove={spot} className={`card rv ${on ? "in" : ""} ${className}`} style={{ "--i": i }}>
      {tag && <span className="tag">{tag}</span>}
      {children}
    </article>
  );
}

function Typewriter({ words = [] }) {
  const [text, setText] = useState(words[0] || "");
  useEffect(() => {
    if (RM || !words.length) return;
    let wi = 0, ci = words[0].length, del = true, id, dead = false;
    const tick = () => {
      if (dead) return;
      if (del) { ci--; if (ci <= 0) { del = false; wi = (wi + 1) % words.length; ci = 0; } }
      else { ci++; if (ci >= words[wi].length) { del = true; setText(words[wi]); id = setTimeout(tick, 1600); return; } }
      setText(words[wi].slice(0, ci) || "\u00a0");
      id = setTimeout(tick, del ? 35 : 70);
    };
    tick();
    return () => { dead = true; clearTimeout(id); };
  }, [words]);
  return (<><span className="a">{text}</span><span className="cur" /></>);
}

function Stat({ to, pre = "", suf = "", label, i }) {
  const [ref, on] = useReveal();
  const [v, setV] = useState(RM ? to : 0);
  useEffect(() => {
    if (!on) return;
    if (RM) { setV(to); return; }
    let raf;
    const s = performance.now();
    const f = (n) => { const p = Math.min((n - s) / 1400, 1); setV(Math.round(to * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [on, to]);
  return (
    <div ref={ref} className={`stat rv ${on ? "in" : ""}`} style={{ "--i": i }}>
      <b>{pre}{v.toLocaleString("en-US")}{suf}</b><span>{label}</span>
    </div>
  );
}

function Project({ p }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const move = (e) => {
    if (RM) return;
    const r = ref.current.getBoundingClientRect();
    ref.current.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 8}deg`);
    ref.current.style.setProperty("--rx", `${-((e.clientY - r.top) / r.height - 0.5) * 8}deg`);
  };
  const leave = () => { ref.current.style.setProperty("--rx", "0deg"); ref.current.style.setProperty("--ry", "0deg"); };
  return (
    <button ref={ref} type="button" className="proj" aria-expanded={open} onClick={() => setOpen(!open)} onPointerMove={move} onPointerLeave={leave}>
      <small>{p.type}</small><b>{p.title}</b><span className="sum">{p.sum}</span>
      <span className="more"><span>{p.more}<em>{(p.stack ?? []).map((s) => <u key={s}>{s}</u>)}</em></span></span>
    </button>
  );
}

function MagneticButton({ href, children, onClick, ...props }) {
  const ref = useRef(null);
  const move = (e) => {
    if (RM) return;
    const r = ref.current.getBoundingClientRect();
    ref.current.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px,${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
  };
  return <a ref={ref} className="btn" href={href} onClick={onClick} onPointerMove={move} onPointerLeave={() => (ref.current.style.transform = "")} {...props}>{children}</a>;
}

function useTheme() {
  const read = () => document.documentElement.dataset.theme || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  const [t, setT] = useState(read);
  useEffect(() => {
    const mo = new MutationObserver(() => setT(read()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);
  return t;
}
function BookingModal({ b, onClose }) {
  const theme = useTheme();
  const closeRef = useRef(null);
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKeyDown = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus();
    };
  }, [onClose]);
  if (!CALSLUG.test(b.calLink)) return null; // defence in depth: never frame anything but a Cal.com link
  const page = `https://cal.com/${b.calLink}`;
  const layout = ["month_view", "week_view", "column_view"].includes(b.layout) ? b.layout : "month_view";
  return (
    <div className="booking-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section id="booking-dialog" className="booking-modal" role="dialog" aria-modal="true" aria-labelledby="booking-title">
        <div className="booking-head">
          <div>
            <span className="tag">Book a call</span>
            <h2 id="booking-title">{b.heading}</h2>
            {b.text && <p>{b.text}</p>}
          </div>
          <button ref={closeRef} className="booking-close" type="button" aria-label="Close booking" onClick={onClose}>×</button>
        </div>
        <iframe className="cal" title="Book a meeting on Cal.com" loading="lazy" referrerPolicy="strict-origin-when-cross-origin"
          sandbox="allow-scripts allow-forms allow-same-origin allow-popups allow-popups-to-escape-sandbox"
          src={`${page}?embed=true&layout=${layout}&theme=${theme}`} />
        <a className="hint" href={page} target="_blank" rel="noopener noreferrer">Calendar not loading? Open the booking page ↗</a>
      </section>
    </div>
  );
}

export function Markdown({ children }) {
  return (
    <div className="md">
      <ReactMarkdown remarkPlugins={[remarkGfm]}
        components={{ a: ({ node, ...p }) => <a {...p} target="_blank" rel="noopener noreferrer" /> }}>{children}</ReactMarkdown>
    </div>
  );
}

function Shell({ children, nav }) {
  const [progress, setProgress] = useState(0);
  const [active, setActive] = useState(null);
  const themeTimer = useRef(null);
  const ids = nav.map((n) => n[0]);
  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement, max = h.scrollHeight - h.clientHeight;
      setProgress(max > 0 ? h.scrollTop / max : 0);
      const y = window.scrollY + 140;
      let cur = null;
      ids.forEach((id) => { const el = document.getElementById(id); if (el && el.offsetTop <= y) cur = id; });
      setActive(cur);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [ids.join()]);
  const toggleTheme = () => {
    const root = document.documentElement;
    const dark = root.dataset.theme ? root.dataset.theme === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    clearTimeout(themeTimer.current);
    root.classList.add("theme-transition");
    root.dataset.theme = dark ? "light" : "dark";
    themeTimer.current = setTimeout(() => root.classList.remove("theme-transition"), 400);
  };
  useEffect(() => () => clearTimeout(themeTimer.current), []);
  return (
    <>
      <div id="bar" style={{ transform: `scaleX(${progress})` }} />
      <main>
        <nav>
          <a className="logo" href="/" onClick={(e) => { e.preventDefault(); navigate("/"); }}>keshav<i>.</i>vibex</a>
          <ul>
            {nav.map(([id, , label]) => (<li key={id}><a href={`/#${id}`} className={active === id ? "on" : ""}>{label}</a></li>))}
            <li><button className="tg" type="button" onClick={toggleTheme} aria-label="Toggle light and dark theme">◐ Theme</button></li>
          </ul>
        </nav>
        {children}
      </main>
    </>
  );
}

function PostPage({ slug }) {
  const [post, setPost] = useState(undefined);
  const [err, setErr] = useState(null);
  useEffect(() => {
    document.title = "Blog — Keshav Vaishnav";
    setPost(undefined);
    setErr(null);
    api(`/api/posts/${encodeURIComponent(slug)}`)
      .then((d) => {
        if (!d.post) { setPost(null); return; }
        setPost(d.post);
        document.title = `${d.post.title} — Keshav Vaishnav`;
      })
      .catch((error) => {
        if (error.status === 404) setPost(null);
        else setErr(error.message || "Could not load this post.");
      });
  }, [slug]);
  return (
    <Shell nav={[]}>
      <article className="post">
        <a className="back" href="/#blog" onClick={(e) => { e.preventDefault(); navigate("/"); }}>← All posts</a>
        {err && <><h1 className="ph">Could not load this post</h1><p className="lede">{err}</p></>}
        {!err && post === undefined && <p className="hint">Loading…</p>}
        {!err && post === null && <><h1 className="ph">Post not found</h1><p className="lede">It may have been unpublished or moved.</p></>}
        {!err && post && <><h1 className="ph">{post.title}</h1><p className="hint">{fmt(post.created_at)}</p><Markdown>{post.content}</Markdown></>}
      </article>
    </Shell>
  );
}

function Home({ site, posts, notice }) {
  const S = site.sections ?? {};
  const [step, setStep] = useState(0);
  const [swap, setSwap] = useState(false);
  const [filter, setFilter] = useState("all");
  const [bookingOpen, setBookingOpen] = useState(false);
  const nav = NAV.filter(([, key]) => S[key]);
  const goStep = (n) => { setSwap(true); setTimeout(() => { setStep(n); setSwap(false); }, RM ? 0 : 180); };
  const hero = S.hero ?? { name: "Keshav Vaishnav", role: "", intro: "", email: "", words: [] };
  const how = S.how?.items ?? [];
  const skillItems = S.skills?.items ?? [];
  const marquee = skillItems.length ? skillItems.map((s) => s.name).join("  ·  ") + "  ·  " : "";
  const canBook = !!S.booking?.calLink && CALSLUG.test(S.booking.calLink);
  return (
    <Shell nav={nav}>
      {notice && <p className="hint" role="status">{notice}</p>}
      <header>
        <h1 className="rv in">
          Hi, I’m <UserAvatar /> {hero.name}.<br />
          <span className="l">I build</span> <Typewriter words={hero.words} /><br />
          <span className="l">end to</span> <span className="a">end.</span>
        </h1>
        <div className="row rv in" style={{ "--i": 2 }}>
          {canBook
            ? <MagneticButton href="#booking" onClick={(e) => { e.preventDefault(); setBookingOpen(true); }} aria-haspopup="dialog" aria-controls="booking-dialog">Book a call →</MagneticButton>
            : <MagneticButton href={`mailto:${hero.email}`}>Get in touch →</MagneticButton>}
          <p className="lede">{hero.role}. {hero.intro}</p>
        </div>
      </header>

      {S.stats && (S.stats.items ?? []).length > 0 && <section className="stats" aria-label="Highlights">{S.stats.items.map((s, n) => <Stat key={s.label + n} i={n + 3} {...s} />)}</section>}
      {marquee && <div className="mq" aria-hidden="true"><div><span>{marquee}</span><span>{marquee}</span></div></div>}

      <section className="grid" id="about">
        {S.projects && (
          <Card tag="Selected work" className="w12" id="work">
            <h2>{S.projects.heading}</h2>
            <div className="pg">{(S.projects.items ?? []).map((p) => <Project key={p.title} p={p} />)}</div>
            <span className="hint">↳ Click a card to expand it. Hover to tilt.</span>
          </Card>
        )}
        {S.how && how.length > 0 && (
          <Card tag="How I work" i={1} className="w8">
            <h2>{S.how.heading}</h2>
            <p id="stx" className={swap ? "sw" : ""}>0{step + 1} {how[step]?.name} — {how[step]?.text}</p>
            <div className="bt"><i style={{ width: `${((step + 1) / how.length) * 100}%` }} /></div>
            <div className="steps" role="tablist">
              {how.map((s, n) => <button key={s.name + n} type="button" role="tab" aria-selected={n === step} onClick={() => goStep(n)}>{s.name}</button>)}
            </div>
          </Card>
        )}
        {S.experience && (
          <Card tag="Experience" i={2}>
            <ul className="tl">{(S.experience.items ?? []).map((e) => <li key={e.role}><b>{e.role}</b><span>{e.meta}</span></li>)}</ul>
          </Card>
        )}
        {S.skills && (
          <Card tag="Skillset" className="w8" id="stack">
            <h2>{S.skills.heading}</h2>
            <div className="flt">{FILTERS.map(([k, label]) => <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>{label}</button>)}</div>
            <div className="chips">
              {skillItems.map((s) => <span key={s.name} className={`${s.hot ? "hot" : ""} ${filter !== "all" && s.group !== filter ? "off" : ""}`}>{s.name}</span>)}
            </div>
          </Card>
        )}
        {S.exploring && (
          <Card tag="Currently exploring" i={2}>
            <h2>{S.exploring.heading}</h2>
            <ul className="xp">{(S.exploring.items ?? []).map((t) => <li key={t.title}><b>{t.title}</b><span>{t.desc}</span></li>)}</ul>
          </Card>
        )}
        {S.blog && (
          <Card tag="Blog" className="w12" id="blog">
            <h2>{S.blog.heading}</h2>
            {S.blog.intro && <p>{S.blog.intro}</p>}
            {posts.length === 0 ? <p className="hint">No posts yet. Check back soon.</p> : (
              <div className="pg">
                {posts.slice(0, 6).map((p) => (
                  <a key={p.slug} className="proj bp" href={`/blog/${p.slug}`} onClick={(e) => { e.preventDefault(); navigate(`/blog/${p.slug}`); }}>
                    <small>{fmt(p.created_at)}</small><b>{p.title}</b><span className="sum">{p.excerpt}</span>
                  </a>
                ))}
              </div>
            )}
          </Card>
        )}
        {(S.socials || site.hasResumePdf) && (
          <Card tag="Elsewhere" i={1}>
            <div className="soc">
              {(S.socials?.items ?? []).map((s) => <a key={s.label} href={s.url} rel="noopener noreferrer">{s.label} <span>↗</span></a>)}
              {site.hasResumePdf && <a href="/api/resume.pdf" target="_blank" rel="noopener noreferrer">Resume <span>↗</span></a>}
            </div>
          </Card>
        )}
        {S.contact && (
          <Card tag="Let’s talk" i={2} className="call w8" id="contact">
            <h2>{S.contact.heading}</h2>
            <p>{S.contact.text}</p>
            <a className="btn" href={`mailto:${S.contact.email}`}>{S.contact.email} →</a>
          </Card>
        )}
      </section>

      <footer><span>© 2026 {hero.name}</span><span>Built with React + Vite.</span></footer>
      {bookingOpen && canBook && <BookingModal b={S.booking} onClose={() => setBookingOpen(false)} />}
    </Shell >
  );
}

export default function Site({ path }) {
  const [site, setSite] = useState(null);
  const [posts, setPosts] = useState([]);
  const [err, setErr] = useState({ msg: "", show: false });
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([api("/api/site"), api("/api/posts")]).then(([siteResult, postsResult]) => {
      if (cancelled) return;
      if (siteResult.status === "rejected") {
        setErr({ msg: siteResult.reason?.message || "Failed to load content", show: true });
        return;
      }
      const s = siteResult.value;
      setSite(s);
      setPosts(postsResult.status === "fulfilled" ? (postsResult.value.posts ?? []) : []);
      if (postsResult.status === "rejected") {
        setNotice(postsResult.reason?.message || "Blog posts could not be loaded. The rest of the site is still available.");
      }
      const hero = s?.sections?.hero;
      document.title = hero?.name ? `${hero.name}${hero.role ? ` — ${hero.role}` : ""}` : "Keshav Vaishnav";
    });
    return () => { cancelled = true; };
  }, []);
  const m = path.match(/^\/blog\/([a-z0-9-]+)\/?$/);
  if (m) return <PostPage slug={m[1]} />;
  if (err.show) {
    return (
      <main>
        <p className="lede">{err.msg}</p>
        <button className="btn" type="button" onClick={() => window.location.reload()}>Try again</button>
      </main>
    );
  }
  if (!site) return <main><p className="hint">Loading…</p></main>;
  return <Home site={site} posts={posts} notice={notice} />;
}
