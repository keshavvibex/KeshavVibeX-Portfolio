// Default content, loaded into the database on first run only.
export const SEED = {
  hero: { name: "Keshav Vaishnav", role: "Backend & AI Engineer", intro: "I build reliable Python and Node.js backends, and use LLMs and agentic tooling to ship faster.", email: "keshav.vibex@gmail.com", words: ["reliable backends", "AI-powered products", "data pipelines", "APIs people trust"] },
  stats: {
    items: [
      { to: 3, pre: "~", suf: "", label: "years in production" }, { to: 4, pre: "", suf: "", label: "platforms shipped" },
      { to: 60, pre: "", suf: "%", label: "faster after migration" }, { to: 10000, pre: "", suf: "+", label: "contacts reached reliably" }]
  },
  projects: {
    heading: "Things I’ve built", items: [
      { type: "AD-TECH / SAAS", title: "Ad Campaign Platform", sum: "Multi-tenant Django backend for Facebook and TikTok campaigns.", more: "Automation rules every 15 minutes, notifications queued as Celery tasks with retries and rate-limit handling, and Gemini-powered creative analysis.", stack: ["Django", "Celery", "PostgreSQL", "Gemini"] },
      { type: "CRM / MIGRATION", title: "Multi-tenant Gym CRM", sum: "Legacy Laravel 8 app moved to Node.js/Express.", more: "About 60% faster, with email, SMS and WhatsApp engagement rebuilt for 10,000+ contacts at 99.9% delivery reliability.", stack: ["Node.js", "Express", "MySQL", "React"] },
      { type: "MARKETPLACE", title: "Service Provider Marketplace", sum: "Customers matched with local providers for one-time and recurring jobs.", more: "Matching by availability and service area, Stripe payments, real-time messaging over WebSockets, reviews and ratings.", stack: ["Node.js", "WebSockets", "Stripe"] },
      { type: "API / AWS", title: "Teleprompter Backend", sum: "High-concurrency Python REST API serving iOS and web.", more: "Role-based access, Google OAuth 2.0 and Apple sign-in, Apple Pay subscriptions, deployed on AWS with automated infrastructure.", stack: ["Python", "AWS", "OAuth 2.0"] }]
  },
  how: {
    heading: "From idea to production", items: [
      { name: "Understand", text: "Requirements, users and constraints, agreed before any code is written." },
      { name: "Design", text: "API contracts, data models and system diagrams the whole team can read." },
      { name: "Build", text: "Clean, documented services and integrations, built with AI-assisted workflows." },
      { name: "Ship", text: "Docker, AWS and CI/CD, with deployment runbooks for the next engineer." },
      { name: "Operate", text: "Sentry, Prometheus and Grafana to catch problems before users do." }]
  },
  experience: {
    items: [
      { role: "Software Developer · ExeLance IT", meta: "2024 – Now · Surat, India" },
      { role: "Freelance Web Developer", meta: "2022 – 2024 · Self-employed" },
      { role: "MCA · Parul University", meta: "2022 – 2024 · Vadodara" }]
  },
  skills: {
    heading: "The toolbox", items: [
      ["Python", "be", 1], ["Node.js", "be", 1], ["Django", "be", 1], ["FastAPI", "be", 1], ["Express.js", "be"], ["Celery", "be"], ["REST", "be"], ["GraphQL", "be"], ["WebSockets", "be"],
      ["LLM APIs", "ai", 1], ["Gemini", "ai"], ["RAG", "ai"], ["Prompt engineering", "ai"], ["LangChain", "ai"], ["Claude Code", "ai"], ["MCP", "ai"], ["Agentic workflows", "ai"],
      ["PostgreSQL", "be"], ["MySQL", "be"], ["MongoDB", "be"], ["Docker", "ops"], ["AWS", "ops"], ["Terraform", "ops"], ["CI/CD", "ops"], ["Sentry", "ops"], ["Prometheus", "ops"], ["Grafana", "ops"], ["React", "be"], ["Next.js", "be"],
    ].map(([name, group, hot]) => ({ name, group, hot: !!hot }))
  },
  exploring: {
    heading: "Gen AI, Rust & Blockchain", items: [
      { title: "Generative AI", desc: "Embeddings, vector search, RAG and evals." }, { title: "Rust", desc: "Picking up the language." }, { title: "Blockchain", desc: "Exploring how blockchain systems work." }]
  },
  resume: {
    heading: "Resume", intro: "Download my resume, or skim the highlights below.", items: [
      { kind: "experience", title: "Software Developer", org: "ExeLance IT, Surat", period: "Jan 2024 – Now", text: "Sole backend owner across multiple concurrent client projects in Python and Node.js." },
      { kind: "education", title: "Master of Computer Applications", org: "Parul University, Vadodara", period: "2022 – 2024", text: "" },
      { kind: "education", title: "Bachelor of Computer Applications", org: "Lachoo Memorial College of Science & Tech", period: "2019 – 2022", text: "" }]
  },
  blog: { heading: "Writing", intro: "Notes on backend engineering, AI tooling and what I’m learning." },
  booking: { heading: "Book a 1:1 call", text: "Pick a time that works for you. 30 minutes, no pitch deck needed.", calLink: "", layout: "month_view" },
  socials: {
    items: [
      { label: "GitHub", url: "https://github.com/keshavvibex" }, { label: "LinkedIn", url: "https://www.linkedin.com/in/keshav-vaishnav-7b336b106" }, { label: "Email", url: "mailto:keshav.vibex@gmail.com" }]
  },
  contact: { heading: "Need a system you can rely on?", text: "Tell me what you’re building. I’ll reply by email.", email: "keshav.vibex@gmail.com" },
};
// Which sections start visible
export const SEED_VISIBLE = { resume: true, blog: true };
