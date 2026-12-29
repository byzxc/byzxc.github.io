import React from "react";
import { Link } from "../lib/router";

// Previous and next stops at the bottom of a stop's page.
export default function StopNav({ stops, current }) {
  const i = stops.findIndex((s) => s.key === current);
  const prev = i > 0 ? stops[i - 1] : null;
  const next = i >= 0 && i < stops.length - 1 ? stops[i + 1] : null;
  return (
    <nav className="container stop-nav" aria-label="Other stops">
      {prev ? (
        <Link to={`/${prev.key}/`} className="stop-nav__link card">
          <span className="stop-nav__dir mono">Previous stop</span>
          <span className="stop-nav__place">{prev.place}</span>
        </Link>
      ) : (
        <Link to="/" className="stop-nav__link card">
          <span className="stop-nav__dir mono">Back to</span>
          <span className="stop-nav__place">The start</span>
        </Link>
      )}
      {next ? (
        <Link to={`/${next.key}/`} className="stop-nav__link stop-nav__link--next card">
          <span className="stop-nav__dir mono">Next stop</span>
          <span className="stop-nav__place">{next.place}</span>
        </Link>
      ) : (
        <Link to="/" className="stop-nav__link stop-nav__link--next card">
          <span className="stop-nav__dir mono">Back to</span>
          <span className="stop-nav__place">The start</span>
        </Link>
      )}
    </nav>
  );
}
