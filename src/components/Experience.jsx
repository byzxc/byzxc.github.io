import React, { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "../lib/motion";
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

// Fills the timeline line as the reader scrolls through the section.
function useTimelineProgress() {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (prefersReducedMotion()) {
      el.style.setProperty("--progress", "1");
      return undefined;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      const anchor = window.innerHeight * 0.6;
      const p = Math.min(1, Math.max(0, (anchor - box.top) / Math.max(1, box.height)));
      el.style.setProperty("--progress", p.toFixed(4));
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return ref;
}

export default function Experience({ company, kicker = "Experience", title = "Where I've worked" }) {
  const timelineRef = useTimelineProgress();
  const jobs = company ? experience.filter((job) => job.company === company) : experience;
  return (
    <Section id="experience" scene="network" kicker={kicker} title={title}>
      <ol className="timeline" ref={timelineRef}>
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
