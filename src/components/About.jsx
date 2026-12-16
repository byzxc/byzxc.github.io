import React from "react";
import Section from "./Section";
import { about } from "../data/profile";
import photo from "../assets/me.jpg";
import ParticlePortrait from "./ParticlePortrait";

export default function About() {
  return (
    <Section id="about" scene="orbits" kicker="About" title="Backend engineer, now building AI agent platforms">
      <div className="about">
        <div className="about__text reveal">
          {about.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
        </div>
        <ParticlePortrait src={photo} alt="Darren Lin" />
      </div>
    </Section>
  );
}
