import React from "react";
import Section from "./Section";
import { education } from "../data/profile";

export default function Education() {
  return (
    <Section id="education" scene="constellation" kicker="Education" title="Where I studied">
      <div className="education">
        {education.map((e) => (
          <div className="card education__item reveal" key={e.school}>
            <p className="role__period mono">{e.period}</p>
            <h3 className="education__school">{e.school}</h3>
            <p className="education__degree">{e.degree}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}
