import React from "react";

export default function Section({ id, title, kicker, children, className = "" }) {
  return (
    <section id={id} className={`section ${className}`.trim()} aria-labelledby={`${id}-title`}>
      <div className="container">
        <header className="section__header reveal">
          <p className="section__kicker">{kicker}</p>
          <h2 id={`${id}-title`} className="section__title">
            {title}
          </h2>
        </header>
        {children}
      </div>
    </section>
  );
}
