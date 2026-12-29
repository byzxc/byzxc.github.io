import React from "react";

// An open stretch of page between sections where the journey in the
// background shows through, with a small label naming the company or school
// that part of the journey stands for, when there is one.
export default function Vista({ id, place, when }) {
  return (
    <div id={id} className="vista" aria-hidden="true">
      <div className="container vista__inner">
        {place && (
          <span className="vista__label">
            <span className="vista__place">{place}</span>
            {when && <span className="vista__when">{when}</span>}
          </span>
        )}
      </div>
    </div>
  );
}
