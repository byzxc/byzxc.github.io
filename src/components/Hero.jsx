import React, { useEffect, useRef } from "react";
import { profile, highlights } from "../data/profile";
import { GitHubIcon, LinkedInIcon, PinIcon } from "./Icons";
import AsciiField from "./AsciiField";
import CountUp from "./CountUp";
import VenomLink from "./VenomLink";
import { prefersReducedMotion, hasFinePointer } from "../lib/motion";

// Moves the glow behind the hero a little with the pointer and with scrolling,
// so the background feels like it sits deeper than the text.
function useHeroParallax() {
  const ref = useRef(null);

  useEffect(() => {
    const hero = ref.current;
    if (!hero || prefersReducedMotion()) return undefined;

    let frame = 0;
    let px = 0;
    let py = 0;

    const apply = () => {
      frame = 0;
      const scroll = Math.min(window.scrollY, hero.offsetHeight);
      hero.style.setProperty("--gx", `${(px * 28).toFixed(1)}px`);
      hero.style.setProperty("--gy", `${(py * 22 + scroll * 0.18).toFixed(1)}px`);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const onMove = (e) => {
      const rect = hero.getBoundingClientRect();
      px = (e.clientX - rect.left) / rect.width - 0.5;
      py = (e.clientY - rect.top) / rect.height - 0.5;
      schedule();
    };
    const onLeave = () => {
      px = 0;
      py = 0;
      schedule();
    };

    const fine = hasFinePointer();
    if (fine) {
      hero.addEventListener("pointermove", onMove);
      hero.addEventListener("pointerleave", onLeave);
    }
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      if (fine) {
        hero.removeEventListener("pointermove", onMove);
        hero.removeEventListener("pointerleave", onLeave);
      }
      window.removeEventListener("scroll", schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return ref;
}

export default function Hero() {
  const heroRef = useHeroParallax();

  return (
    <section id="top" className="hero" ref={heroRef}>
      <div className="hero__glow" aria-hidden="true" />
      <AsciiField />
      <div className="container">
        <p className="hero__eyebrow">
          <span className="status-dot" aria-hidden="true" />
          {profile.role}
          <span className="hero__sep" aria-hidden="true">
            ·
          </span>
          <span className="hero__location">
            <PinIcon />
            {profile.location}
          </span>
        </p>
        <h1 className="hero__title">
          Hi, I'm {profile.name.split(" ")[0]}.
          <span className="hero__tagline">{profile.tagline}</span>
        </h1>
        <p className="hero__intro">{profile.intro}</p>

        <div className="hero__actions">
          <VenomLink className="btn btn--primary" href={profile.links.linkedin} target="_blank" rel="noreferrer">
            <LinkedInIcon />
            Connect on LinkedIn
          </VenomLink>
          <a className="btn btn--ghost" href={profile.links.github} target="_blank" rel="noreferrer">
            <GitHubIcon />
            GitHub
          </a>
        </div>

        <dl className="stats">
          {highlights.map((h) => (
            <div className="stat" key={h.label}>
              <dt className="stat__value">
                <CountUp value={h.value} />
              </dt>
              <dd className="stat__label">{h.label}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
