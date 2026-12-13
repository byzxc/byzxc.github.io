/*
 * Turns the Markdown files in content/notes/ into src/data/notes.json,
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

function parseValue(raw) {
  const v = raw.trim();
  if (v === "true") return true;
  if (v === "false") return false;
  if (v.startsWith("[") && v.endsWith("]")) {
    return v
      .slice(1, -1)
      .split(",")
      .map((s) => s.trim().replace(/^["']|["']$/g, ""))
      .filter(Boolean);
  }
  return v.replace(/^["']|["']$/g, "");
}

function parseNote(file) {
  const text = fs.readFileSync(path.join(NOTES_DIR, file), "utf8").replace(/\r\n/g, "\n");
  const match = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) throw new Error(`${file}: missing the --- front matter block at the top`);
  const meta = {};
  match[1].split("\n").forEach((line) => {
    const i = line.indexOf(":");
    if (i > 0) meta[line.slice(0, i).trim()] = parseValue(line.slice(i + 1));
  });
  if (!meta.title) throw new Error(`${file}: needs a title`);
  if (meta.date && !/^\d{4}-\d{2}-\d{2}$/.test(String(meta.date))) {
    throw new Error(`${file}: date must look like 2026-12-13`);
  }
  return {
    slug: file.replace(/\.md$/, ""),
    title: String(meta.title),
    date: meta.date ? String(meta.date) : "",
    summary: meta.summary ? String(meta.summary) : "",
    tags: Array.isArray(meta.tags) ? meta.tags : [],
    published: meta.published === true,
    body: match[2].trim(),
  };
}

const files = fs.existsSync(NOTES_DIR)
  ? fs.readdirSync(NOTES_DIR).filter((f) => f.endsWith(".md") && !f.startsWith("_"))
  : [];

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
