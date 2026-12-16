import React from "react";
import Section from "./Section";
import { projects } from "../data/profile";
import { ArrowIcon } from "./Icons";
import ImageAccordion from "./ImageAccordion";
import { useTilt } from "../lib/motion";

function Project({ p }) {
  const tiltRef = useTilt(2.5);

  return (
    <div className="project-wrap reveal">
      <article className="project card" ref={tiltRef}>
        <ImageAccordion name={p.name} images={p.images} />
        <div className="project__body">
          <p className="project__kind mono">{p.kind}</p>
          <h3 className="project__name">{p.name}</h3>
          <ul className="project__meta">
            <li>{p.role}</li>
            <li>{p.team}</li>
            <li className="mono">{p.period}</li>
          </ul>
          <p className="project__summary">{p.summary}</p>
          <ul className="role__bullets">
            {p.bullets.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
          <ul className="tags" aria-label="Technologies">
            {p.tags.map((t) => (
              <li key={t} className="tag">
                {t}
              </li>
            ))}
          </ul>
          <a className="project__link" href={p.link} target="_blank" rel="noreferrer">
            View on DigiPen Game Gallery
            <ArrowIcon />
          </a>
        </div>
      </article>
    </div>
  );
}

export default function Projects() {
  return (
    <Section id="projects" scene="grid" kicker="Projects" title="Games I produced at DigiPen">
      <p className="section__lead reveal">
        Two student games built on custom C++ engines, where I was the producer and also wrote engine and gameplay
        code.
      </p>
      <div className="projects">
        {projects.map((p) => (
          <Project p={p} key={p.name} />
        ))}
      </div>
    </Section>
  );
}
