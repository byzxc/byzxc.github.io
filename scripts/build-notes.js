/*
 * Turns the Markdown files in content/notes/ (written by hand or with the
 * editor at /admin/) into src/data/notes.json,
 * which the Notes section reads.
 *
 * Only notes with `published: true` are written, so drafts never reach the
 * built site. Run with --drafts (npm start does this) to also include drafts
 * locally, marked as drafts, while you write.
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const NOTES_DIR = path.join(ROOT, "content", "notes");
const OUT_FILE = path.join(ROOT, "src", "data", "notes.json");
const withDrafts = process.argv.includes("--drafts");

// Reads the YAML front matter that the editor writes (and that you can write by hand):
// plain, quoted and true/false values, [a, b] lists, "- item" lists and > or | text blocks.
function parseScalar(raw) {
  const v = raw.trim();
  if (v === "" || v === "~" || v === "null") return null;
  if (v === "true") return true;
  if (v === "false") return false;
  if (v.startsWith('"') && v.endsWith('"')) {
    try {
      return JSON.parse(v);
    } catch (e) {
      return v.slice(1, -1);
    }
  }
  if (v.startsWith("'") && v.endsWith("'")) return v.slice(1, -1).replace(/''/g, "'");
  if (v.startsWith("[") && v.endsWith("]")) {
    return v
      .slice(1, -1)
      .split(",")
      .map((item) => parseScalar(item))
      .filter((item) => item !== null && item !== "");
  }
  return v.replace(/\s+#.*$/, "");
}

function parseFrontMatter(block) {
  const lines = block.split("\n");
  const meta = {};
  let i = 0;
  while (i < lines.length) {
    const m = lines[i].match(/^([A-Za-z_][\w-]*):(?:\s+(.*))?$/);
    i += 1;
    if (!m) continue;
    const key = m[1];
    const rest = (m[2] || "").trim();
    const scalarBlock = rest.match(/^([|>])[-+]?$/);
    if (scalarBlock) {
      const body = [];
      while (i < lines.length && (/^\s+/.test(lines[i]) || lines[i] === "")) body.push(lines[i++]);
      const widths = body.filter((l) => l.trim()).map((l) => l.match(/^\s*/)[0].length);
      const indent = widths.length ? Math.min(...widths) : 0;
      const text = body.map((l) => l.slice(indent)).join("\n");
      meta[key] = (scalarBlock[1] === "|" ? text : text.replace(/([^\n])\n(?!\n)/g, "$1 ")).trim();
    } else if (rest === "") {
      const items = [];
      while (i < lines.length && /^\s*-\s+/.test(lines[i])) items.push(parseScalar(lines[i++].replace(/^\s*-\s+/, "")));
      while (i < lines.length && /^\s+/.test(lines[i])) i += 1; // nested values are not used
      meta[key] = items.length ? items.filter((x) => x !== null) : null;
    } else {
      meta[key] = parseScalar(rest);
    }
  }
  return meta;
}

function parseNote(file) {
  const text = fs.readFileSync(path.join(NOTES_DIR, file), "utf8").replace(/\r\n/g, "\n");
  const match = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) throw new Error(`${file}: missing the --- front matter block at the top`);
  const meta = parseFrontMatter(match[1]);
  if (!meta.title) throw new Error(`${file}: needs a title`);
  const date = meta.date ? String(meta.date).slice(0, 10) : "";
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error(`${file}: date must look like 2026-12-13`);
  }
  return {
    slug: file.replace(/\.md$/, ""),
    title: String(meta.title),
    date,
    summary: meta.summary ? String(meta.summary) : "",
    tags: Array.isArray(meta.tags) ? meta.tags : [],
    published: meta.published === true,
    body: match[2].trim(),
  };
}

const files = fs.existsSync(NOTES_DIR) ? fs.readdirSync(NOTES_DIR).filter((f) => f.endsWith(".md")) : [];

const notes = files
  .map(parseNote)
  .filter((n) => n.published || withDrafts)
  .map(({ published, ...n }) => (published ? n : { ...n, draft: true }))
  .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.title.localeCompare(b.title)));

fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
fs.writeFileSync(OUT_FILE, JSON.stringify(notes, null, 2) + "\n");
const drafts = notes.filter((n) => n.draft).length;
console.log(
  `notes: ${notes.length - drafts} published` + (withDrafts ? `, ${drafts} draft(s) shown locally` : "") + ` -> src/data/notes.json`
);
