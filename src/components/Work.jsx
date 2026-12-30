import React from "react";
import Section from "./Section";
import { caseStudies } from "../data/profile";
import notes from "../data/notes.json";
import { Link } from "../lib/router";
import { useTilt } from "../lib/motion";
import { ArrowRightIcon } from "./Icons";

function CaseStudy({ c }) {
  const tiltRef = useTilt(2);
  const note = c.note && notes.find((n) => n.slug === c.note);
  return (
    <li className="reveal">
      <article className="case card" ref={tiltRef}>
        <p className="case__where mono">
          {c.period ? `${c.where} · ${c.period}` : c.where}
        </p>
        <h3 className="case__title">{c.title}</h3>
        <dl className="case__facts">
          <div>
            <dt>Problem</dt>
            <dd>{c.problem}</dd>
          </div>
          <div>
            <dt>What I did</dt>
            <dd>{c.did}</dd>
          </div>
          <div>
            <dt>Result</dt>
            <dd>{c.result}</dd>
          </div>
        </dl>
        <ul className="tags" aria-label="Technologies">
          {c.stack.map((t) => (
            <li key={t} className="tag">
              {t}
            </li>
          ))}
        </ul>
        {(note || c.page) && (
          <p className="case__links">
            {note && (
              <Link to={`/notes/${note.slug}/`} className="case__link">
                Read the note <ArrowRightIcon />
              </Link>
            )}
            {c.page && (
              <Link to={c.page} className="case__link">
                More about the role <ArrowRightIcon />
              </Link>
            )}
          </p>
        )}
      </article>
    </li>
  );
}

export default function Work() {
  return (
    <Section
      id="work"
      kicker="Selected work"
      title="Systems I've built and run"
    >
      <ol className="cases">
        {caseStudies.map((c) => (
          <CaseStudy c={c} key={c.title} />
        ))}
      </ol>
    </Section>
  );
}
