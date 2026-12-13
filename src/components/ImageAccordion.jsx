import React, { useState } from "react";

// Screenshots shown as slim panels side by side. The one you point at, focus
// or click opens wide; the rest stay as slivers you can still see.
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
          <img src={src} alt="" loading="lazy" onError={() => markFailed(src)} />
          <span className="accordion__index mono" aria-hidden="true">
            {String(i + 1).padStart(2, "0")}
          </span>
        </button>
      ))}
    </div>
  );
}
