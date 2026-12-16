import { useEffect, useRef, useState } from "react";

// ---- EDIT YOUR CONTENT HERE ----
const ME = {
  name: "Keshav Vaishnav",
  role: "Backend & AI Engineer",
  intro: "I build reliable Python and Node.js backends, and use LLMs and agentic tooling to ship faster.",
  email: "keshav.vibex@gmail.com",
  linkedin: "https://www.linkedin.com/in/keshav-vaishnav-7b336b106",
  github: "https://github.com/keshavvibex",
  words: ["reliable backends", "AI-powered products", "data pipelines", "APIs people trust"],
};
const STATS = [
  { to: 3, pre: "~", label: "years in production" },
  { to: 4, label: "platforms shipped" },
  { to: 60, suf: "%", label: "faster after migration" },
  { to: 10000, suf: "+", label: "contacts reached reliably" },
];
const PROJECTS = [
  { type: "AD-TECH / SAAS", title: "Ad Campaign Platform", sum: "Multi-tenant Django backend for Facebook and TikTok campaigns.", more: "Automation rules every 15 minutes, notifications queued as Celery tasks with retries and rate-limit handling, and Gemini-powered creative analysis.", stack: ["Django", "Celery", "PostgreSQL", "Gemini"] },
  { type: "CRM / MIGRATION", title: "Multi-tenant Gym CRM", sum: "Legacy Laravel 8 app moved to Node.js/Express.", more: "About 60% faster, with email, SMS and WhatsApp engagement rebuilt for 10,000+ contacts at 99.9% delivery reliability.", stack: ["Node.js", "Express", "MySQL", "React"] },
  { type: "MARKETPLACE", title: "Service Provider Marketplace", sum: "Customers matched with local providers for one-time and recurring jobs.", more: "Matching by availability and service area, Stripe payments, real-time messaging over WebSockets, reviews and ratings.", stack: ["Node.js", "WebSockets", "Stripe"] },
  { type: "API / AWS", title: "Teleprompter Backend", sum: "High-concurrency Python REST API serving iOS and web.", more: "Role-based access, Google OAuth 2.0 and Apple sign-in, Apple Pay subscriptions, deployed on AWS with automated infrastructure.", stack: ["Python", "AWS", "OAuth 2.0"] },
];
const EXPERIENCE = [
  { role: "Software Developer · ExeLance IT", meta: "2024 – Now · Surat, India" },
  { role: "Freelance Web Developer", meta: "2022 – 2024 · Self-employed" },
  { role: "MCA · Parul University", meta: "2022 – 2024 · Vadodara" },
];
// [name, group (be | ai | ops), highlighted]
const SKILLS = [
  ["Python", "be", 1], ["Node.js", "be", 1], ["Django", "be", 1], ["FastAPI", "be", 1], ["Express.js", "be"], ["Celery", "be"], ["REST", "be"], ["GraphQL", "be"], ["WebSockets", "be"],
  ["LLM APIs", "ai", 1], ["Gemini", "ai"], ["RAG", "ai"], ["Prompt engineering", "ai"], ["LangChain", "ai"], ["Claude Code", "ai"], ["MCP", "ai"], ["Agentic workflows", "ai"],
  ["PostgreSQL", "be"], ["MySQL", "be"], ["MongoDB", "be"],
  ["Docker", "ops"], ["AWS", "ops"], ["Terraform", "ops"], ["CI/CD", "ops"], ["Sentry", "ops"], ["Prometheus", "ops"], ["Grafana", "ops"],
  ["React", "be"], ["Next.js", "be"],
];
const FILTERS = [["all", "All"], ["be", "Backend"], ["ai", "AI"], ["ops", "Infra & Ops"]];
const STEPS = [
  ["Understand", "Requirements, users and constraints, agreed before any code is written."],
  ["Design", "API contracts, data models and system diagrams the whole team can read."],
  ["Build", "Clean, documented services and integrations, built with AI-assisted workflows."],
  ["Ship", "Docker, AWS and CI/CD, with deployment runbooks for the next engineer."],
  ["Operate", "Sentry, Prometheus and Grafana to catch problems before users do."],
];
const EXPLORING = [
  ["Generative AI", "Embeddings, vector search, RAG and evals."],
  ["Rust", "Picking up the language."],
  ["Blockchain", "Exploring how blockchain systems work."],
];
const SOCIALS = [["GitHub", ME.github], ["LinkedIn", ME.linkedin], ["Email", `mailto:${ME.email}`]];
const NAV = ["work", "stack", "about", "contact"];
// --------------------------------

const RM = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function useReveal() {
  const ref = useRef(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setOn(true); io.disconnect(); }
    }, { threshold: 0.15 });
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

function Typewriter({ words }) {
  const [text, setText] = useState(words[0]);
  useEffect(() => {
    if (RM) return;
    let wi = 0, ci = words[0].length, del = true, id, dead = false;
    const tick = () => {
      if (dead) return;
      if (del) {
        ci--;
        if (ci <= 0) { del = false; wi = (wi + 1) % words.length; ci = 0; }
      } else {
        ci++;
        if (ci >= words[wi].length) {
          del = true;
          setText(words[wi]);
          id = setTimeout(tick, 1600);
          return;
        }
      }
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
    if (!on || RM) { if (on) setV(to); return; }
    let raf;
    const s = performance.now();
    const f = (n) => {
      const p = Math.min((n - s) / 1400, 1);
      setV(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [on, to]);
  return (
    <div ref={ref} className={`stat rv ${on ? "in" : ""}`} style={{ "--i": i }}>
      <b>{pre}{v.toLocaleString("en-US")}{suf}</b>
      <span>{label}</span>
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
      <small>{p.type}</small>
      <b>{p.title}</b>
      <span className="sum">{p.sum}</span>
      <span className="more">
        <span>
          {p.more}
          <em>{p.stack.map((s) => <u key={s}>{s}</u>)}</em>
        </span>
      </span>
    </button>
  );
}

function MagneticButton({ href, children }) {
  const ref = useRef(null);
  const move = (e) => {
    if (RM) return;
    const r = ref.current.getBoundingClientRect();
    ref.current.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px,${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
  };
  return (
    <a ref={ref} className="btn" href={href} onPointerMove={move} onPointerLeave={() => (ref.current.style.transform = "")}>
      {children}
    </a>
  );
}

export default function App() {
  const [step, setStep] = useState(0);
  const [swap, setSwap] = useState(false);
  const [filter, setFilter] = useState("all");
  const [active, setActive] = useState(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      setProgress(max > 0 ? h.scrollTop / max : 0);
      const y = window.scrollY + 140;
      let cur = null;
      NAV.forEach((id) => {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= y) cur = id;
      });
      setActive(cur);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const goStep = (n) => {
    setSwap(true);
    setTimeout(() => { setStep(n); setSwap(false); }, RM ? 0 : 180);
  };
  const toggleTheme = () => {
    const root = document.documentElement;
    const dark = root.dataset.theme ? root.dataset.theme === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
  };
  const marquee = SKILLS.map((s) => s[0]).join("  ·  ") + "  ·  ";

  return (
    <>
      <div id="bar" style={{ transform: `scaleX(${progress})` }} />
      <main>
        <nav>
          <div className="logo">keshav<i>.</i>vibex</div>
          <ul>
            {NAV.map((l) => (
              <li key={l}><a href={`#${l}`} className={active === l ? "on" : ""}>{l[0].toUpperCase() + l.slice(1)}</a></li>
            ))}
            <li><button className="tg" type="button" onClick={toggleTheme} aria-label="Toggle light and dark theme">◐ Theme</button></li>
          </ul>
        </nav>

        <header>
          <h1 className="rv in">
            Hi, I’m <span className="av" role="img" aria-label="Profile avatar" /> {ME.name}.<br />
            <span className="l">I build</span> <Typewriter words={ME.words} /><br />
            <span className="l">end to</span> <span className="a">end.</span>
          </h1>
          <div className="row rv in" style={{ "--i": 2 }}>
            <MagneticButton href={`mailto:${ME.email}`}>Get in touch →</MagneticButton>
            <p className="lede">{ME.role}. {ME.intro}</p>
            <span className="pill"><span className="dot" />Open to work</span>
          </div>
        </header>

        <section className="stats" aria-label="Highlights">
          {STATS.map((s, n) => <Stat key={s.label} i={n + 3} {...s} />)}
        </section>

        <div className="mq" aria-hidden="true"><div><span>{marquee}</span><span>{marquee}</span></div></div>

        <section className="grid" id="about">
          <Card tag="Selected work" className="w12" id="work">
            <h2>Things I’ve built</h2>
            <div className="pg">{PROJECTS.map((p) => <Project key={p.title} p={p} />)}</div>
            <span className="hint">↳ Click a card to expand it. Hover to tilt.</span>
          </Card>

          <Card tag="How I work" i={1} className="w8">
            <h2>From idea to production</h2>
            <p id="stx" className={swap ? "sw" : ""}>0{step + 1} {STEPS[step][0]} — {STEPS[step][1]}</p>
            <div className="bt"><i style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} /></div>
            <div className="steps" role="tablist">
              {STEPS.map((s, n) => (
                <button key={s[0]} type="button" role="tab" aria-selected={n === step} onClick={() => goStep(n)}>{s[0]}</button>
              ))}
            </div>
          </Card>

          <Card tag="Experience" i={2}>
            <ul className="tl">
              {EXPERIENCE.map((e) => (<li key={e.role}><b>{e.role}</b><span>{e.meta}</span></li>))}
            </ul>
          </Card>

          <Card tag="Skillset" className="w8" id="stack">
            <h2>The toolbox</h2>
            <div className="flt">
              {FILTERS.map(([k, label]) => (
                <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>{label}</button>
              ))}
            </div>
            <div className="chips">
              {SKILLS.map(([name, g, hot]) => (
                <span key={name} className={`${hot ? "hot" : ""} ${filter !== "all" && g !== filter ? "off" : ""}`}>{name}</span>
              ))}
            </div>
          </Card>

          <Card tag="Currently exploring" i={2}>
            <h2>Gen AI, Rust &amp; Blockchain</h2>
            <ul className="xp">
              {EXPLORING.map(([t, d]) => (<li key={t}><b>{t}</b><span>{d}</span></li>))}
            </ul>
          </Card>

          <Card tag="Elsewhere" i={1}>
            <div className="soc">
              {SOCIALS.map(([n, u]) => (<a key={n} href={u}>{n} <span>↗</span></a>))}
            </div>
          </Card>

          <Card tag="Let’s talk" i={2} className="call w8" id="contact">
            <h2>Need a backend you can rely on?</h2>
            <p>Tell me what you’re building. I’ll reply by email.</p>
            <a className="btn" href={`mailto:${ME.email}`}>{ME.email} →</a>
          </Card>
        </section>

        <footer>
          <span>© 2026 {ME.name}</span>
          <span>Built with React + Vite.</span>
        </footer>
      </main>
    </>
  );
}
