import React from "react";
import Section from "./Section";
import notes from "../data/notes.json";
import { renderMarkdown } from "../lib/markdown";
import { Link } from "../lib/router";
import { ArrowRightIcon } from "./Icons";

export const hasNotes = notes.length > 0;
export const noteBySlug = Object.fromEntries(notes.map((n) => [n.slug, n]));

export function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString("en-SG", { day: "numeric", month: "short", year: "numeric" });
}

function Tags({ tags }) {
  if (!tags || tags.length === 0) return null;
  return (
    <ul className="tags" aria-label="Tags">
      {tags.map((t) => (
        <li key={t} className="tag">
          {t}
        </li>
      ))}
    </ul>
  );
}

function Meta({ note }) {
  return (
    <div className="note__meta mono">
      {note.date && <time dateTime={note.date}>{formatDate(note.date)}</time>}
      {note.draft && <span className="note__draft">Draft, not on the live site</span>}
    </div>
  );
}

// The list of notes, each linking to its own page.
export default function Notes() {
  if (!hasNotes) return null;
  return (
    <Section id="notes" kicker="Writing" title="Notes from the work">
      <ol className="notes">
        {notes.map((n) => (
          <li key={n.slug} className="reveal">
            <Link to={`/notes/${n.slug}/`} className="note card">
              <Meta note={n} />
              <span className="note__title">{n.title}</span>
              {n.summary && <span className="note__summary">{n.summary}</span>}
              <Tags tags={n.tags} />
              <span className="note-teaser__go">
                Read the note <ArrowRightIcon />
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </Section>
  );
}

// One note on its own page.
export function NotePage({ slug }) {
  const note = noteBySlug[slug];
  if (!note) return null;
  return (
    <article className="section note-page" aria-labelledby="note-title">
      <div className="container container--narrow">
        <p className="note-page__back">
          <Link to="/notes/">← All notes</Link>
        </p>
        <header className="note-page__head card">
          <Meta note={note} />
          <h1 id="note-title" className="note-page__title">
            {note.title}
          </h1>
          {note.summary && <p className="note__summary">{note.summary}</p>}
          <Tags tags={note.tags} />
        </header>
        <div className="note__body card">{renderMarkdown(note.body)}</div>
      </div>
    </article>
  );
}
