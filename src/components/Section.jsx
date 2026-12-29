import React from "react";
import ScrambleText from "./ScrambleText";
import SectionScene from "./SectionScene";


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
        </header>
        {children}
      </div>
    </section>
  );
}
