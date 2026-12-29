import React, { useEffect, useRef } from "react";
import Section from "./Section";
import { Link } from "../lib/router";
import { createJourney } from "../lib/journey";
import { ArrowIcon } from "./Icons";

// A small still of the journey at that stop, drawn once.
function Glimpse({ x }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !canvas.getContext) return undefined;
    let journey = null;
    try {
      journey = createJourney(canvas, { maxDpr: 1.5, lite: true });
    } catch {
      journey = null;
    }
    if (!journey) return undefined;
    const draw = () => {
      const r = canvas.getBoundingClientRect();
      if (!r.width) return;
      journey.resize(r.width, r.height, window.devicePixelRatio || 1);
      journey.render({ camX: x, time: 3, mascotState: null });
    };
    draw();
    const ro = "ResizeObserver" in window ? new window.ResizeObserver(draw) : null;
    if (ro) ro.observe(canvas);
    return () => ro && ro.disconnect();
  }, [x]);
  return <canvas ref={ref} className="chapter__glimpse" aria-hidden="true" />;
}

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
              <Glimpse x={s.x} />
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
