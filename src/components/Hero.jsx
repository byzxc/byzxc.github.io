import React from "react";
import { profile, highlights } from "../data/profile";
import { GitHubIcon, LinkedInIcon, MailIcon, PinIcon } from "./Icons";

export default function Hero() {
  return (
    <section id="top" className="hero">
      <div className="hero__glow" aria-hidden="true" />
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
          <a className="btn btn--primary" href={`mailto:${profile.email}`}>
            <MailIcon />
            Get in touch
          </a>
          <a className="btn btn--ghost" href={profile.links.linkedin} target="_blank" rel="noreferrer">
            <LinkedInIcon />
            LinkedIn
          </a>
          <a className="btn btn--ghost" href={profile.links.github} target="_blank" rel="noreferrer">
            <GitHubIcon />
            GitHub
          </a>
        </div>

        <dl className="stats">
          {highlights.map((h) => (
            <div className="stat" key={h.label}>
              <dt className="stat__value">{h.value}</dt>
              <dd className="stat__label">{h.label}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
