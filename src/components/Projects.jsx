import React, { useState } from "react";
import Section from "./Section";
import { projects } from "../data/profile";
import { ArrowIcon } from "./Icons";

function Gallery({ name, images }) {
  const [current, setCurrent] = useState(0);
  const [failed, setFailed] = useState({});
  const usable = images.filter((src) => !failed[src]);

  if (usable.length === 0) {
    return (
      <div className="gallery gallery--empty" aria-hidden="true">
        <span>{name}</span>
      </div>
    );
  }

  const shown = usable[Math.min(current, usable.length - 1)];
  const markFailed = (src) => setFailed((f) => ({ ...f, [src]: true }));

  return (
    <div className="gallery">
      <div className="gallery__main">
        <img src={shown} alt={`${name} screenshot`} loading="lazy" onError={() => markFailed(shown)} />
      </div>
      {usable.length > 1 && (
        <div className="gallery__thumbs" role="group" aria-label={`${name} screenshots`}>
          {usable.map((src, i) => (
            <button
              type="button"
              key={src}
              className={`gallery__thumb${src === shown ? " is-active" : ""}`}
              aria-label={`Show screenshot ${i + 1}`}
              aria-pressed={src === shown}
              onClick={() => setCurrent(i)}
            >
              <img src={src} alt="" loading="lazy" onError={() => markFailed(src)} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Projects() {
  return (
    <Section id="projects" kicker="Projects" title="Games I produced at DigiPen">
      <p className="section__lead reveal">
        Two student games built on custom C++ engines, where I was the producer and also wrote engine and gameplay
        code.
      </p>
      <div className="projects">
        {projects.map((p) => (
          <article className="project card reveal" key={p.name}>
            <Gallery name={p.name} images={p.images} />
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
        ))}
      </div>
    </Section>
  );
}
