import React from "react";

// The open stretch at the top of a stop's page, where the journey shows
// through, with the place's name.
export default function StopHeader({ stop, index }) {
  return (
    <div className="stop-head" aria-labelledby="stop-title">
      <div className="container stop-head__inner">
        <div className="stop-head__label">
          {index != null && <span className="stop-head__step mono">Stop {index + 1}</span>}
          <h1 id="stop-title" className="stop-head__place">
            {stop.place}
          </h1>
          {stop.when && <span className="stop-head__when mono">{stop.when}</span>}
          <p className="stop-head__blurb">{stop.blurb}</p>
        </div>
      </div>
    </div>
  );
}
