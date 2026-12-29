import React from "react";
import ScrambleText from "./ScrambleText";
import SectionScene from "./SectionScene";
import Mascot from "./Mascot";

// which mascot sits on the line under each section's title
const PERCH = { about: 0, experience: 1, skills: 2, projects: 3, notes: 4, education: 5, contact: 4 };

export default function Section({ id, title, kicker, scene, children }) {
  return (
    <section id={id} className="section" aria-labelledby={`${id}-title`}>
      {scene && <SectionScene kind={scene} />}
      <div className="container">
        <header className="section__header reveal">
          <p className="section__kicker">{kicker}</p>
          <h2 id={`${id}-title`} className="section__title">
            <ScrambleText text={title} />
          </h2>
          {id in PERCH && <Mascot who={PERCH[id]} size={52} className="mascot--perch" />}
        </header>
        {children}
      </div>
    </section>
  );
}
