import React, { useState } from "react";
import Section from "./Section";
import { experience } from "../data/profile";

const VISIBLE = 6;

function Role({ role }) {
  const [expanded, setExpanded] = useState(false);
  const hidden = role.bullets.length - VISIBLE;
  const bullets = expanded ? role.bullets : role.bullets.slice(0, VISIBLE);

  return (
    <div className="role">
      <div className="role__head">
        <h4 className="role__title">{role.title}</h4>
        <span className="role__period mono">{role.period}</span>
      </div>
      <ul className="role__bullets">
        {bullets.map((b) => (
          <li key={b}>{b}</li>
        ))}
      </ul>
      {hidden > 0 && (
        <button
          type="button"
          className="link-button"
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? "Show less" : `Show ${hidden} more`}
        </button>
      )}
      <ul className="tags" aria-label="Technologies">
        {role.tags.map((t) => (
          <li key={t} className="tag">
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Experience({ company, kicker = "Experience", title = "Where I've worked" }) {
  const jobs = company ? experience.filter((job) => job.company === company) : experience;
  return (
    <Section id="experience" kicker={kicker} title={title}>
      <ol className="timeline">
        {jobs.map((job) => (
          <li className="timeline__item reveal" key={job.company}>
            <span className="timeline__dot" aria-hidden="true" />
            <div className="card">
              <h3 className="card__company">{job.company}</h3>
              {job.roles.map((role) => (
                <Role key={role.title} role={role} />
              ))}
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}
