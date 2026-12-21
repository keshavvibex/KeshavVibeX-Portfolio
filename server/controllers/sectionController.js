// This file only contains section schema/metadata, not DB logic.
// Section DB logic should be handled in your routes/controllers using Supabase.

const text = (label, max = 120, extra = {}) => ({ type: "text", label, max, ...extra });
const area = (label, max = 400) => ({ type: "textarea", label, max });
const markdown = (label, max = 400) => ({ type: "markdown", label, max });

export const SECTION_ORDER = ["hero", "stats", "projects", "how", "experience", "skills", "exploring", "resume", "blog", "booking", "socials", "contact"];

export const SECTIONS = {
  hero: { label: "Hero (name, intro)", hideable: false, fields: {
    name: text("Name", 80, { required: true }), role: text("Role", 80), intro: area("Intro", 300),
    email: { type: "email", label: "Contact email" },
    words: { type: "strings", label: "Typewriter words", max: 8, itemMax: 50 },
  } },
  stats: { label: "Stats strip", hideable: true, fields: {
    items: { type: "list", label: "Stats", max: 6, item: { fields: {
      to: { type: "number", label: "Number" }, pre: text("Prefix", 5), suf: text("Suffix", 5), label: text("Label", 60) } } },
  } },
  projects: { label: "Selected work", hideable: true, fields: {
    heading: text("Heading", 80),
    items: { type: "list", label: "Projects", max: 12, item: { fields: {
      type: text("Category", 40), title: text("Title", 80, { required: true }), sum: text("Short summary", 160),
      more: area("Details (shown when expanded)", 400), stack: { type: "strings", label: "Stack tags", max: 10, itemMax: 30 } } } },
  } },
  how: { label: "How I work", hideable: true, fields: {
    heading: text("Heading", 80),
    items: { type: "list", label: "Steps", max: 8, item: { fields: { name: text("Step name", 40), text: area("Description", 200) } } },
  } },
  experience: { label: "Experience timeline", hideable: true, fields: {
    items: { type: "list", label: "Entries", max: 12, item: { fields: { role: text("Role · Company", 100), meta: text("Period · Place", 100) } } },
  } },
  skills: { label: "Skills / toolbox", hideable: true, fields: {
    heading: text("Heading", 80),
    items: { type: "list", label: "Skills", max: 60, item: { fields: {
      name: text("Name", 40, { required: true }),
      group: { type: "select", label: "Group", options: ["be", "ai", "ops"] }, hot: { type: "bool", label: "Highlight" } } } },
  } },
  exploring: { label: "Currently exploring", hideable: true, fields: {
    heading: text("Heading", 80),
    items: { type: "list", label: "Topics", max: 8, item: { fields: { title: text("Topic", 60), desc: text("Description", 160) } } },
  } },
  resume: { label: "Resume", hideable: true, fields: {
    heading: text("Heading", 80), intro: markdown("Intro", 1000),
    items: { type: "list", label: "Entries", max: 30, item: { fields: {
      kind: { type: "select", label: "Type", options: ["experience", "education", "certification"] },
      title: text("Title", 100, { required: true }), org: text("Organisation", 100), period: text("Period", 60), text: markdown("Description", 3000) } } },
  } },
  blog: { label: "Blog (posts are managed in the Blog tab)", hideable: true, fields: {
    heading: text("Heading", 80), intro: area("Intro", 300),
  } },
  booking: { label: "Book a call (Cal.com)", hideable: true, fields: {
    heading: text("Heading", 100), text: area("Text", 200),
    calLink: { type: "calslug", label: "Cal.com link, e.g. yourname/30min (you can paste the full https://cal.com/… URL)" },
    layout: { type: "select", label: "Calendar layout", options: ["month_view", "week_view", "column_view"] },
  } },
  socials: { label: "Elsewhere (links)", hideable: true, fields: {
    items: { type: "list", label: "Links", max: 8, item: { fields: { label: text("Label", 30, { required: true }), url: { type: "url", label: "URL (https:// or mailto:)" } } } },
  } },
  contact: { label: "Contact / call to action", hideable: true, fields: {
    heading: text("Heading", 100), text: area("Text", 200), email: { type: "email", label: "Email" },
  } },
};

export const POST_FIELDS = {
  title: text("Title", 150, { required: true }),
  slug: { type: "slug", label: "Slug", max: 80 },
  excerpt: area("Excerpt", 300),
  content: { type: "textarea", label: "Content (Markdown)", max: 50000 },
  published: { type: "bool", label: "Published" },
};
