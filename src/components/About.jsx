import React from "react";
import Section from "./Section";
import { about } from "../data/profile";

export default function About() {
  return (
    <Section id="about" scene="orbits" kicker="About" title="Backend engineer, now building AI agent platforms">
      <div className="about">
        <div className="about__text reveal">
          {about.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
        </div>
      </div>
    </Section>
  );
}
