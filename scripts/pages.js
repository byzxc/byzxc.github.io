// Writes a copy of the built index.html for each page, so that
// byzxc.github.io/psa/, /notes/<slug>/ and the other page addresses load the
// site directly on GitHub Pages. Each copy gets its own title, description,
// link preview and a plain-text version of the page for browsers and crawlers
// that don't run JavaScript. It also writes sitemap.xml, and 404.html sends
// any other address to the home page.
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const SITE = "https://byzxc.github.io";
const ROOT = path.join(__dirname, "..");
const build = path.join(ROOT, "build");
const base = fs.readFileSync(path.join(build, "index.html"), "utf8");

// the site's content, read from src/data/profile.js without a bundler
function loadProfile() {
  const src = fs.readFileSync(path.join(ROOT, "src", "data", "profile.js"), "utf8").replace(/export const (\w+)/g, "exports.$1");
  const sandbox = { exports: {} };
  vm.runInNewContext(src, sandbox);
  return sandbox.exports;
}
const { profile, experience, caseStudies, education, projects } = loadProfile();
const notesFile = path.join(ROOT, "src", "data", "notes.json");
const notes = fs.existsSync(notesFile) ? JSON.parse(fs.readFileSync(notesFile, "utf8")).filter((n) => !n.draft) : [];

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const list = (items) => `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`;

const contact = `<h2>Contact</h2><p><a href="${profile.links.linkedin}">LinkedIn</a> · <a href="${profile.links.github}">GitHub</a> · <a href="${profile.resume}">Résumé (PDF)</a></p>`;

function jobs(filter) {
  return experience
    .filter(filter)
    .map(
      (job) =>
        `<h2>${esc(job.company)}</h2>` +
        job.roles.map((r) => `<h3>${esc(r.title)}, ${esc(r.period)}</h3>${list(r.bullets)}`).join("")
    )
    .join("");
}

const educationText = `<h2>Education</h2>${list(education.map((e) => `${e.degree}, ${e.school} (${e.period})`))}`;

const homeText =
  `<h1>${esc(profile.name)}, ${esc(profile.role)}, ${esc(profile.location)}</h1><p>${esc(profile.tagline)}</p><p>${esc(profile.intro)}</p>` +
  `<h2>Selected work</h2>` +
  caseStudies
    .map((c) => `<h3>${esc(c.title)} (${esc(c.period ? `${c.where}, ${c.period}` : c.where)})</h3><p>${esc(c.problem)} ${esc(c.did)} ${esc(c.result)}</p>`)
    .join("") +
  jobs(() => true) +
  educationText +
  contact;

function noteText(n) {
  const body = n.body
    .split(/\n{2,}/)
    .map((p) => (p.startsWith("```") ? `<pre>${esc(p.replace(/```\w*\n?/g, ""))}</pre>` : `<p>${esc(p.replace(/^#+\s*/, ""))}</p>`))
    .join("");
  return `<h1>${esc(n.title)}</h1><p>${esc(n.date || "")}</p>${body}`;
}

const pages = [
  {
    dir: "",
    title: "Darren Lin · Senior Software Engineer",
    description:
      "Darren Lin, Senior Software Engineer in Singapore. Java and Spring Boot backends, agentic AI platforms and Kubernetes.",
    text: homeText,
  },
  {
    dir: "toppan",
    title: "Toppan Ecquaria · Darren Lin",
    description: "Senior Software Engineer at Toppan Ecquaria, building an enterprise Agentic AI Platform on Kubernetes.",
    text: jobs((j) => j.company === "Toppan Ecquaria") + contact,
  },
  {
    dir: "psa",
    title: "PSA Singapore · Darren Lin",
    description:
      "Three roles at PSA Singapore: yard planning systems, a Java EE to OpenShift migration, automation and reinforcement learning.",
    text: jobs((j) => j.company === "PSA Singapore") + contact,
  },
  {
    dir: "digipen",
    title: "SIT-DigiPen · Darren Lin",
    description: "Two games I produced on custom C++ engines at SIT-DigiPen, and where I studied.",
    text:
      projects
        .map((p) => `<h2>${esc(p.name)}</h2><p>${esc(p.kind)}. ${esc(p.role)}, ${esc(p.team)}, ${esc(p.period)}.</p>${list(p.bullets)}`)
        .join("") +
      educationText +
      contact,
  },
];
if (notes.length) {
  pages.push({
    dir: "notes",
    title: "Writing · Darren Lin",
    description: "Notes from Darren Lin's work on backend systems, AI agent platforms and Kubernetes.",
    text: `<h1>Writing</h1><ul>${notes.map((n) => `<li><a href="/notes/${n.slug}/">${esc(n.title)}</a></li>`).join("")}</ul>`,
  });
  notes.forEach((n) =>
    pages.push({
      dir: `notes/${n.slug}`,
      title: `${n.title} · Darren Lin`,
      description: n.summary || n.title,
      type: "article",
      text: noteText(n),
    })
  );
}

const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.name,
  jobTitle: profile.role,
  address: { "@type": "PostalAddress", addressLocality: profile.location },
  url: `${SITE}/`,
  image: `${SITE}/og-image.jpg`,
  sameAs: [profile.links.linkedin, profile.links.github],
};

function render(page) {
  const url = `${SITE}/${page.dir ? `${page.dir}/` : ""}`;
  const head = [
    `<title>${esc(page.title)}</title>`,
    `<meta name="description" content="${esc(page.description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:title" content="${esc(page.title)}" />`,
    `<meta property="og:description" content="${esc(page.description)}" />`,
    `<meta property="og:type" content="${page.type || "website"}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${SITE}/og-image.jpg" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<script type="application/ld+json">${JSON.stringify(person).replace(/</g, "\\u003c")}</script>`,
  ].join("");
  return base
    .replace(/<title>[\s\S]*?<\/title>/, "")
    .replace(/<meta name="description"[^>]*>/, "")
    .replace(/<meta property="og:[^>]*>/g, "")
    .replace(/<meta name="twitter:[^>]*>/g, "")
    .replace("</head>", `${head}</head>`)
    .replace(/<noscript>[\s\S]*?<\/noscript>/, `<noscript><div class="noscript">${page.text}</div></noscript>`);
}

pages.forEach((page) => {
  const dir = path.join(build, page.dir);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), render(page));
});
fs.writeFileSync(path.join(build, "404.html"), render(pages[0]));

const today = new Date().toISOString().slice(0, 10);
const sitemap =
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  pages.map((p) => `  <url><loc>${SITE}/${p.dir ? `${p.dir}/` : ""}</loc><lastmod>${today}</lastmod></url>\n`).join("") +
  `</urlset>\n`;
fs.writeFileSync(path.join(build, "sitemap.xml"), sitemap);
console.log(`pages: wrote ${pages.length} pages, 404.html and sitemap.xml`);
