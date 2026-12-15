import React from "react";
import Section from "./Section";
import { skills } from "../data/profile";

export default function Skills() {
  return (
    <Section id="skills" scene="hex" kicker="Skills" title="What I work with">
      <div className="skills">
        {skills.map((s) => (
          <div className="card skills__group reveal" key={s.group}>
            <h3 className="skills__title">{s.group}</h3>
            <ul className="tags">
              {s.items.map((item) => (
                <li key={item} className="tag tag--lg">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Section>
  );
}
