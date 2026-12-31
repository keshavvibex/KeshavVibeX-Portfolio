// Default content, loaded into the database on first run only.
export const SEED = {
  hero: { name: "Keshav Vaishnav", role: "Full Stack AI Engineer", intro: "I turn business problems into working AI products, with agents and the Python and Node.js backends behind them.", email: "keshav.vibex@gmail.com", words: ["reliable backends", "AI-powered products", "data pipelines", "APIs people trust"] },
  stats: {
    items: [
      { to: 3, pre: "~", suf: "", label: "years in production" }, { to: 4, pre: "", suf: "", label: "platforms shipped" },
      { to: 60, pre: "", suf: "%", label: "lower CRM load time" }, { to: 10000, pre: "", suf: "+", label: "contacts reached reliably" }]
  },
  projects: {
    heading: "Things I’ve built", items: [{"type": "AI agent", "title": "Gym Tour Booking Agent", "sum": "An agent that handles tour bookings from start to finish.", "more": "Checks availability, books, cancels and reschedules tours using Claude tool calling and Pydantic structured outputs.", "stack": ["Claude", "Tool calling", "Pydantic"]}, {"type": "GenAI product", "title": "Teleprompter App", "sum": "Script and thumbnail generation, plus the Python backend behind the app.", "more": "Added two GenAI features with usage-based AI credits. Built subscriptions, payment webhooks, coupons, referrals and S3 storage.", "stack": ["Python", "AWS", "GenAI"]}, {"type": "Ad tech", "title": "Ad Campaign Platform", "sum": "Campaign automation for Facebook and TikTok, with Gemini analysis.", "more": "Gemini analyses performance and geography across campaigns to guide ad spend. Celery queues notifications with retries and rate-limit handling.", "stack": ["Django", "Celery", "PostgreSQL", "Gemini"]}, {"type": "CRM migration", "title": "Multi-tenant Gym CRM", "sum": "Moved a Laravel app to React and Node.js, cutting page load times about 60%.", "more": "Cleared a 2-year critical-bug backlog in 3 months. Redesigned email for 10,000+ contacts, reaching 99%+ deliverability.", "stack": ["React", "Node.js", "MySQL"]}, {"type": "Healthcare", "title": "Healthcare Operations Platform", "sum": "Built end to end, from interface to database.", "more": "Single sign-on, three access roles and HIPAA-aligned practices.", "stack": ["React", "GraphQL", "DynamoDB"]}, {"type": "Marketplace", "title": "Service Provider Marketplace", "sum": "Customers matched with local providers for one-time and recurring jobs.", "more": "Matching by availability and service area, Stripe payments, real-time messaging, reviews and ratings.", "stack": ["Node.js", "WebSockets", "Stripe"]}]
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
      { role: "Full Stack AI Engineer · ExeLance IT", meta: "2024 – Now · Surat, India" },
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
      { kind: "experience", title: "Full Stack AI Engineer", org: "ExeLance IT, Surat", period: "Jan 2024 – Now", text: "Sole backend owner across multiple concurrent client projects in Python and Node.js." },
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
