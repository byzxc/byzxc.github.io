import React, { useState } from "react";

// Screenshots shown as slim panels side by side. The one you point at, focus
// or click opens wide; the rest stay as slivers you can still see. Hovering
// the open one splits it into floating layers.
export default function ImageAccordion({ name, images }) {
  const [active, setActive] = useState(0);
  const [failed, setFailed] = useState({});
  const usable = images.filter((src) => !failed[src]);

  if (usable.length === 0) {
    return (
      <div className="accordion accordion--empty" aria-hidden="true">
        <span>{name}</span>
      </div>
    );
  }

  const current = Math.min(active, usable.length - 1);
  const markFailed = (src) => setFailed((f) => ({ ...f, [src]: true }));

  const onKeyDown = (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const step = e.key === "ArrowRight" ? 1 : -1;
    const next = (current + step + usable.length) % usable.length;
    setActive(next);
    const buttons = e.currentTarget.querySelectorAll(".accordion__panel");
    if (buttons[next]) buttons[next].focus();
  };

  return (
    <div className="accordion" role="group" aria-label={`${name} screenshots`} onKeyDown={onKeyDown}>
      {usable.map((src, i) => (
        <button
          type="button"
          key={src}
          className={`accordion__panel${i === current ? " is-active" : ""}`}
          aria-label={`${name} screenshot ${i + 1} of ${usable.length}`}
          aria-pressed={i === current}
          tabIndex={i === current ? 0 : -1}
          onClick={() => setActive(i)}
          onMouseEnter={() => setActive(i)}
          onFocus={() => setActive(i)}
        >
          {/* three copies of the shot, each showing one band; pointing at the
              open shot pulls the bands apart into an exploded view */}
          <span className="explode" aria-hidden="true">
            {[1, 2, 3].map((layer) => (
              <span key={layer} className={`explode__layer explode__layer--${layer}`}>
                <img src={src} alt="" loading="lazy" onError={layer === 1 ? () => markFailed(src) : undefined} />
              </span>
            ))}
          </span>
          <span className="accordion__index mono" aria-hidden="true">
            {String(i + 1).padStart(2, "0")}
          </span>
        </button>
      ))}
    </div>
  );
}
