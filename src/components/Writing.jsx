import React from "react";
import Section from "./Section";
import notes from "../data/notes.json";
import { Link } from "../lib/router";
import { ArrowRightIcon } from "./Icons";
import { formatDate } from "./Notes";

// The newest note on the home page, linking to its own page.
export default function Writing() {
  const note = notes[0];
  if (!note) return null;
  return (
    <Section id="writing" kicker="Writing" title="Notes from the work">
      <Link to={`/notes/${note.slug}/`} className="note-teaser card reveal">
        <span className="note__meta mono">{note.date && <time dateTime={note.date}>{formatDate(note.date)}</time>}</span>
        <span className="note-teaser__title">{note.title}</span>
        {note.summary && <span className="note__summary">{note.summary}</span>}
        <span className="note-teaser__go">
          Read the note <ArrowRightIcon />
        </span>
      </Link>
      {notes.length > 1 && (
        <p className="section__more reveal">
          <Link to="/notes/">
            All notes <ArrowRightIcon />
          </Link>
        </p>
      )}
    </Section>
  );
}
