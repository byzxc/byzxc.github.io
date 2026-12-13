import React from "react";
import Section from "./Section";
import { about } from "../data/profile";
import photo from "../assets/me.jpg";

export default function About() {
  return (
    <Section id="about" kicker="About" title="Backend engineer, now building AI agent platforms">
      <div className="about">
        <div className="about__text reveal">
          {about.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
        </div>
        <figure className="about__photo reveal">
          <img src={photo} alt="Darren Lin" loading="lazy" />
        </figure>
      </div>
    </Section>
  );
}
