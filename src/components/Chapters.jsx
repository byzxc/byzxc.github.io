import React from "react";
import Section from "./Section";
import { Link } from "../lib/router";
import Glimpse from "./Glimpse";
import { ArrowIcon } from "./Icons";

export default function Chapters({ stops }) {
  return (
    <Section id="chapters" kicker="Journey" title="Pick a stop">
      <p className="section__lead reveal">
        Each stop has its own page. Open one and the journey in the background travels there.
      </p>
      <ol className="chapters">
        {stops.map((s, i) => (
          <li key={s.key} className="reveal">
            <Link to={`/${s.key}/`} className="chapter card">
              <Glimpse x={s.x} className="chapter__glimpse" />
              <span className="chapter__body">
                <span className="chapter__step mono">Stop {i + 1}</span>
                <span className="chapter__place">{s.place}</span>
                {s.when && <span className="chapter__when mono">{s.when}</span>}
                <span className="chapter__blurb">{s.blurb}</span>
                <span className="chapter__go">
                  Visit <ArrowIcon />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </Section>
  );
}
