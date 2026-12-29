import React, { useEffect, useState } from "react";
import Section from "./Section";
import notes from "../data/notes.json";
import { renderMarkdown } from "../lib/markdown";

export const hasNotes = notes.length > 0;

function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString("en-SG", { day: "numeric", month: "short", year: "numeric" });
}

function Note({ note, open, onToggle }) {
  const id = `note-${note.slug}`;
  return (
    <div className="reveal">
      <article id={id} className={`note card${open ? " is-open" : ""}`}>
        <div className="note__meta mono">
          {note.date && <time dateTime={note.date}>{formatDate(note.date)}</time>}
          {note.draft && <span className="note__draft">Draft, not on the live site</span>}
        </div>
        <h3 className="note__title">{note.title}</h3>
        {note.summary && <p className="note__summary">{note.summary}</p>}
        {note.tags.length > 0 && (
          <ul className="tags" aria-label="Tags">
            {note.tags.map((t) => (
              <li key={t} className="tag">
                {t}
              </li>
            ))}
          </ul>
        )}
        {open && <div id={`${id}-body`} className="note__body">{renderMarkdown(note.body)}</div>}
        {note.body && (
          <button
            type="button"
            className="note__toggle"
            aria-expanded={open}
            aria-controls={`${id}-body`}
            onClick={onToggle}
          >
            {open ? "Show less" : "Read note"}
          </button>
        )}
      </article>
    </div>
  );
}

export default function Notes() {
  const [openSlug, setOpenSlug] = useState(null);

  // Opens a note linked as #note-<slug>, so a note can be shared directly.
  useEffect(() => {
    const fromHash = () => {
      const m = window.location.hash.match(/^#note-(.+)$/);
      if (m && notes.some((n) => n.slug === m[1])) setOpenSlug(m[1]);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);

  if (!hasNotes) return null;

  return (
    <Section id="notes" kicker="Notes" title="Things I've been writing about">
      <div className="notes">
        {notes.map((n) => (
          <Note
            key={n.slug}
            note={n}
            open={openSlug === n.slug}
            onToggle={() => setOpenSlug((s) => (s === n.slug ? null : n.slug))}
          />
        ))}
      </div>
    </Section>
  );
}
