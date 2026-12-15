import React, { useEffect, useRef } from "react";
import { prefersReducedMotion } from "../lib/motion";

// Soft bands of teal and violet light that drift slowly behind the dot
// field. The drifting is plain CSS. This only tells the bands how far down
// the page you are, so the light shifts a little as you scroll.

export default function Aurora() {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return undefined;
    let frame = 0;

    const update = () => {
      frame = 0;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      el.style.setProperty("--aurora-progress", Math.min(1, window.scrollY / max).toFixed(4));
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <div ref={ref} className="aurora" aria-hidden="true">
      <span className="aurora__band aurora__band--1" />
      <span className="aurora__band aurora__band--2" />
      <span className="aurora__band aurora__band--3" />
      <span className="aurora__band aurora__band--4" />
    </div>
  );
}
