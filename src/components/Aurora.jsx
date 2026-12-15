import React, { useEffect, useRef } from "react";
import { prefersReducedMotion } from "../lib/motion";

// The page's own background. Its base colour changes with the section in the
// middle of the screen (deep teal for About, indigo for Experience, purple
// for Projects and so on), and soft bands of light drift over it and shift
// hue to match. This only works out where you are; the colours and the
// drifting are CSS.

const SCENE_IDS = ["about", "experience", "skills", "projects", "notes", "education", "contact"];

export default function Aurora() {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const still = prefersReducedMotion();
    let frame = 0;

    const update = () => {
      frame = 0;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (!still) el.style.setProperty("--aurora-progress", Math.min(1, window.scrollY / max).toFixed(4));
      const middle = window.innerHeight / 2;
      let scene = "hero";
      SCENE_IDS.forEach((id) => {
        const section = document.getElementById(id);
        if (!section) return;
        const rect = section.getBoundingClientRect();
        if (rect.top <= middle && rect.bottom > middle) scene = id;
      });
      const root = document.documentElement;
      if (root.dataset.scene !== scene) root.dataset.scene = scene;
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
