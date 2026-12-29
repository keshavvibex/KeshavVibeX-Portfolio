import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { api } from "../api/index.js";
import { navigate } from "./Nav.jsx";
import UserAvatar from "./UserAvatar.jsx";
import HeroScene from "./HeroScene.jsx";

const RM = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const FILTERS = [["all", "All"], ["be", "Backend"], ["ai", "AI"], ["ops", "Infra & Ops"]];
const NAV = [["work", "projects", "Work"], ["stack", "skills", "Stack"], ["blog", "blog", "Blog"], ["contact", "contact", "Contact"]];
const HIGHLIGHTS = [
  ["Scalable Systems", "M13 2 4 14h6l-1 8 10-13h-7z"],
  ["AI Solutions", "M7 7h10v10H7zM9 2h2v3H9zm4 0h2v3h-2zM9 19h2v3H9zm4 0h2v3h-2zM2 9h3v2H2zm0 4h3v2H2zm17-4h3v2h-3zm0 4h3v2h-3z"],
  ["Modern Stack", "M14 3c3-1 6-1 7 0 1 1 1 4 0 7l-7 7-7-7zM7 11l-4 1 3-5h5zm6 6-1 4 5-3v-5zM5 16l3 3-5 2z"],
];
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
let calLoad;
function loadCal() {
  if (!window.Cal) {
    const Cal = function (...args) { Cal.q.push(args); };
    Cal.ns = {};
    Cal.q = [];
    window.Cal = Cal;
  }
  if (!calLoad) {
    calLoad = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://app.cal.com/embed/embed.js";
      s.async = true;
      s.onload = () => resolve(window.Cal);
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  return calLoad;
}

function BookingModal({ b, onClose }) {
  const theme = useTheme();
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const calRef = useRef(null);
  const [fallback, setFallback] = useState(false);
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKeyDown = (e) => {
      if (e.key === "Escape") { onClose(); return; }
      if (e.key !== "Tab" || !dialogRef.current) return;
      const focusables = dialogRef.current.querySelectorAll('a[href], button:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])');
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      if (typeof previousFocus?.focus === "function") previousFocus.focus();
    };
  }, [onClose]);

  const validLink = CALSLUG.test(b.calLink);
  const baseLayout = ["month_view", "week_view", "column_view"].includes(b.layout) ? b.layout : "month_view";
  const isSmall = typeof window !== "undefined" && window.matchMedia("(max-width: 640px)").matches;
  const layout = isSmall && baseLayout === "month_view" ? "column_view" : baseLayout;

  useEffect(() => {
    if (!validLink || !calRef.current) return;
    let cancelled = false;
    const el = calRef.current;
    el.replaceChildren();
    loadCal()
      .then((Cal) => {
        if (cancelled || !Cal) return;
        Cal("init", "portfolio", { origin: "https://cal.com" });
        const ns = Cal.ns?.portfolio ?? Cal;
        ns("inline", {
          elementOrSelector: el,
          calLink: b.calLink,
          config: { layout, theme },
        });
        ns("ui", { theme, hideEventTypeDetails: false, layout });
      })
      .catch(() => { if (!cancelled) setFallback(true); });
    return () => { cancelled = true; el.replaceChildren(); };
  }, [validLink, b.calLink, layout, theme]);

  if (!validLink) return null; // defence in depth: never frame anything but a Cal.com link
  const page = `https://cal.com/${b.calLink}`;
  return (
    <div className="booking-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section ref={dialogRef} id="booking-dialog" className="booking-modal" role="dialog" aria-modal="true" aria-labelledby="booking-title">
        <div className="booking-head">
          <div>
            <span className="tag">Book a call</span>
            <h2 id="booking-title">{b.heading}</h2>
            {b.text && <p>{b.text}</p>}
          </div>
          <button ref={closeRef} className="booking-close" type="button" aria-label="Close booking" onClick={onClose}>×</button>
        </div>
        {fallback ? (
          <iframe className="cal" width="100%" title="Book a meeting on Cal.com" referrerPolicy="strict-origin-when-cross-origin"
            sandbox="allow-scripts allow-forms allow-same-origin allow-popups allow-popups-to-escape-sandbox"
            src={`${page}?embed=true&layout=${layout}&theme=${theme}`} />
        ) : (
          <div ref={calRef} className="cal cal-embed" />
        )}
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
            <li><button className="tg" type="button" onClick={toggleTheme} aria-label="Toggle light and dark theme">◐<span className="tg-label"> Theme</span></button></li>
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

function SectionSkeletons() {
  return (
    <>
      <article className="card w12" aria-hidden="true">
        <span className="skel skel-tag" />
        <span className="skel skel-h2" />
        <div className="pg">
          {[0, 1, 2, 3].map((n) => (
            <div key={n} className="proj skel-box">
              <span className="skel skel-tag" />
              <span className="skel skel-line w70" />
              <span className="skel skel-line" />
            </div>
          ))}
        </div>
      </article>
      <article className="card w8" aria-hidden="true">
        <span className="skel skel-tag" />
        <span className="skel skel-h2" />
        <span className="skel skel-line" />
        <span className="skel skel-line w70" />
        <div className="steps">{[0, 1, 2, 3, 4].map((n) => <span key={n} className="skel skel-pill" />)}</div>
      </article>
      <article className="card" aria-hidden="true">
        <span className="skel skel-tag" />
        {[0, 1, 2].map((n) => (
          <div key={n} className="skel-group">
            <span className="skel skel-line w70" />
            <span className="skel skel-line w50" />
          </div>
        ))}
      </article>
      <article className="card w8" aria-hidden="true">
        <span className="skel skel-tag" />
        <span className="skel skel-h2" />
        <div className="chips">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <span key={n} className="skel skel-pill" />)}
        </div>
      </article>
      <article className="card" aria-hidden="true">
        <span className="skel skel-tag" />
        <span className="skel skel-h2" />
        {[0, 1, 2].map((n) => <span key={n} className="skel skel-line" />)}
      </article>
      <article className="card" aria-hidden="true">
        <span className="skel skel-tag" />
        {[0, 1, 2].map((n) => <span key={n} className="skel skel-box-sm" />)}
      </article>
      <article className="card w8" aria-hidden="true">
        <span className="skel skel-tag" />
        <span className="skel skel-h2" />
        <span className="skel skel-line w70" />
        <span className="skel skel-btn" />
      </article>
    </>
  );
}

function Home({ site, posts }) {
  const loading = !site;
  const S = site?.sections ?? {};
  const [step, setStep] = useState(0);
  const [swap, setSwap] = useState(false);
  const [filter, setFilter] = useState("all");
  const [bookingOpen, setBookingOpen] = useState(false);
  const nav = loading ? NAV : NAV.filter(([, key]) => S[key]);
  const goStep = (n) => { setSwap(true); setTimeout(() => { setStep(n); setSwap(false); }, RM ? 0 : 180); };
  const hero = S.hero ?? { name: "Keshav Vaishnav", role: "", intro: "", email: "", words: [] };
  const [firstName, ...restName] = (hero.name || "").split(" ");
  const how = S.how?.items ?? [];
  const skillItems = S.skills?.items ?? [];
  const marquee = skillItems.length ? skillItems.map((s) => s.name).join("  ·  ") + "  ·  " : "";
  const canBook = !!S.booking?.calLink && CALSLUG.test(S.booking.calLink);
  return (
    <Shell nav={nav}>
      <header className="hero">
        <svg className="hero-ribbons" viewBox="0 0 600 600" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="ribbon" x1="1" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--acc)" stopOpacity=".38" />
              <stop offset="1" stopColor="var(--acc)" stopOpacity=".03" />
            </linearGradient>
          </defs>
          <path d="M370 0H600V190C500 240 440 330 350 450C280 545 180 590 40 600C190 510 220 400 250 290C280 160 300 70 370 0Z" />
          <path d="M490 0H600V110C520 170 470 250 420 350C420 210 430 90 490 0Z" />
          <path d="M600 300V600H230C390 570 500 470 600 300Z" />
        </svg>
        <div className="hero-text rv in">
          <h1>
            <span>Hi, I’m <UserAvatar /> {firstName}</span>
            {restName.length > 0 && <span>{restName.join(" ")}<span className="a">.</span></span>}
            <span className="type">I build {loading ? <span className="a">reliable systems</span> : <Typewriter words={hero.words} />}</span>
            <span>end to <span className="a">end.</span></span>
          </h1>
          {loading
            ? <div className="lede skel-group" aria-hidden="true"><span className="skel skel-line" /><span className="skel skel-line w70" /></div>
            : <p className="lede">{hero.intro}</p>}
          <div className="hero-actions">
            {loading
              ? <span className="skel skel-btn" aria-hidden="true" />
              : canBook
                ? <MagneticButton href="#booking" onClick={(e) => { e.preventDefault(); setBookingOpen(true); }} aria-haspopup="dialog" aria-controls="booking-dialog">Book a call →</MagneticButton>
                : <MagneticButton href={`mailto:${hero.email}`}>Get in touch →</MagneticButton>}
            <ul>
              {HIGHLIGHTS.map(([label, d]) => <li key={label}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>{label}</li>)}
            </ul>
          </div>
        </div>
        <HeroScene />
      </header>

      {loading ? (
        <section className="stats" aria-label="Loading highlights">
          {[0, 1, 2, 3].map((n) => (
            <div key={n} className="stat" aria-hidden="true">
              <span className="skel skel-num" />
              <span className="skel skel-line w70" />
            </div>
          ))}
        </section>
      ) : (
        S.stats && (S.stats.items ?? []).length > 0 && <section className="stats" aria-label="Highlights">{S.stats.items.map((s, n) => <Stat key={s.label + n} i={n + 3} {...s} />)}</section>
      )}
      {loading
        ? <div className="mq" aria-hidden="true"><span className="skel skel-line" /></div>
        : marquee && <div className="mq" aria-hidden="true"><div><span>{marquee}</span><span>{marquee}</span></div></div>}

      <section className="grid" id="about">
        {loading && <SectionSkeletons />}
        {S.projects && (
          <Card tag="Selected work" className="w12" id="work">
            <h2>{S.projects.heading}</h2>
            <div className="pg">{(S.projects.items ?? []).map((p) => <Project key={p.title} p={p} />)}</div>
            <span className="hint">↳ Select a card to expand details.</span>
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
              {skillItems.map((s) => <span key={s.name} className={filter !== "all" && s.group !== filter ? "off" : ""}>{s.name}</span>)}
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
            {posts === undefined ? (
              <div className="pg" aria-hidden="true">
                {[0, 1].map((n) => (
                  <div key={n} className="proj skel-box">
                    <span className="skel skel-tag" />
                    <span className="skel skel-line w70" />
                    <span className="skel skel-line" />
                  </div>
                ))}
              </div>
            ) : posts.length === 0 ? <p className="hint">No posts yet. Check back soon.</p> : (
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
        {(S.socials || site?.hasResumePdf) && (
          <Card tag="Elsewhere" i={1}>
            <div className="soc">
              {(S.socials?.items ?? []).map((s) => <a key={s.label} href={s.url} rel="noopener noreferrer">{s.label} <span>↗</span></a>)}
              {site?.hasResumePdf && <a href="/api/resume.pdf" target="_blank" rel="noopener noreferrer">Resume <span>↗</span></a>}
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

      <footer><span>© {new Date().getFullYear()} {hero.name}</span></footer>
      {bookingOpen && canBook && <BookingModal b={S.booking} onClose={() => setBookingOpen(false)} />}
    </Shell >
  );
}

export default function Site({ path }) {
  const [site, setSite] = useState(null);
  const [posts, setPosts] = useState(undefined);
  const [err, setErr] = useState({ msg: "", show: false });
  useEffect(() => {
    let cancelled = false;
    api("/api/site")
      .then((s) => {
        if (cancelled) return;
        setSite(s);
        const hero = s?.sections?.hero;
        document.title = hero?.name ? `${hero.name}${hero.role ? ` — ${hero.role}` : ""}` : "Keshav Vaishnav";
      })
      .catch((error) => {
        if (!cancelled) setErr({ msg: error?.message || "Failed to load content", show: true });
      });
    api("/api/posts")
      .then((d) => { if (!cancelled) setPosts(d.posts ?? []); })
      .catch(() => { if (!cancelled) setPosts([]); });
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
  return <Home site={site} posts={posts} />;
}
