import React from "react";
import { Link } from "../lib/router";
import { lightAt } from "../lib/journey";
import { useTilt } from "../lib/motion";
import Glimpse from "./Glimpse";
import { ArrowRightIcon } from "./Icons";

const START = { key: "home", place: "The start", when: "", x: 0.6, blurb: "Back to the intro, my skills and how to reach me." };

// the time of day the journey shows at a place
function timeOfDay(x) {
  if (x < 1.5) return "Sunrise";
  if (x < 4) return "Morning";
  if (x < 7) return "Midday";
  if (x < 10.3) return "Afternoon";
  if (x < 12.6) return "Sunset";
  if (x < 16) return "Dusk";
  return "Night";
}

const rgb = (c) => `${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}`;

// a large card with a window onto the next or previous place
function StopCard({ stop, dir }) {
  const tiltRef = useTilt(3);
  const light = lightAt(stop.x);
  const to = stop.key === "home" ? "/" : `/${stop.key}/`;
  return (
    <div className="stop-card-wrap" ref={tiltRef}>
      <Link
        to={to}
        className={`stop-card stop-card--${dir}`}
        style={{ "--glow": rgb(light.horizon), "--sun": rgb(light.sunColor) }}
      >
        <Glimpse x={stop.x} className="stop-card__scene" />
        <span className="stop-card__shade" aria-hidden="true" />
        <span className="stop-card__body">
          <span className="stop-card__dir mono">
            {dir === "prev" ? "Previous stop" : stop.key === "home" ? "Back to" : "Next stop"}
          </span>
          <span className="stop-card__place">{stop.place}</span>
          <span className="stop-card__meta mono">
            {stop.when ? `${stop.when} · ` : ""}
            {timeOfDay(stop.x)}
          </span>
          <span className="stop-card__blurb">{stop.blurb}</span>
        </span>
        <span className="stop-card__arrow" aria-hidden="true">
          <ArrowRightIcon />
        </span>
      </Link>
    </div>
  );
}

// where you are on the route, with every stop one tap away
function Route({ stops, current }) {
  const all = [START, ...stops];
  return (
    <ol className="route" aria-label="The route">
      {all.map((s) => {
        const here = s.key === current;
        const to = s.key === "home" ? "/" : `/${s.key}/`;
        return (
          <li key={s.key} className={`route__stop${here ? " is-here" : ""}`}>
            {here ? (
              <span className="route__dot" aria-current="page">
                <span className="route__label">{s.key === "home" ? "Start" : s.place}</span>
                <span className="route__here mono">You are here</span>
              </span>
            ) : (
              <Link to={to} className="route__dot">
                <span className="route__label">{s.key === "home" ? "Start" : s.place}</span>
              </Link>
            )}
          </li>
        );
      })}
    </ol>
  );
}

// Previous and next stops at the bottom of a stop's page.
export default function StopNav({ stops, current }) {
  const i = stops.findIndex((s) => s.key === current);
  const prev = i > 0 ? stops[i - 1] : START;
  const next = i >= 0 && i < stops.length - 1 ? stops[i + 1] : START;
  return (
    <nav className="container stop-nav" aria-label="Other stops">
      <Route stops={stops} current={current} />
      <div className="stop-nav__cards">
        <StopCard stop={prev} dir="prev" />
        <StopCard stop={next} dir="next" />
      </div>
    </nav>
  );
}
