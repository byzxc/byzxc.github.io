import React from "react";
import { prefersReducedMotion, useInView } from "../lib/motion";

// Text that decodes from random ASCII characters into its real words the
// first time it scrolls into view. Screen readers always get the real text.

const GLYPHS = "!<>-_\\/[]{}=+*^?#%@01";

export default function ScrambleText({ text, className, duration = 900 }) {
  const ref = useInView((el) => {
    if (prefersReducedMotion()) return;
    const target = el.querySelector("[data-scramble]");
    if (!target) return;
    const chars = [...text];
    const start = window.performance.now();
    const spread = duration * 0.55; // when the last letter starts settling

    const tick = (now) => {
      const elapsed = now - start;
      let done = true;
      const out = chars.map((ch, i) => {
        if (ch === " ") return " ";
        const settleAt = (i / Math.max(1, chars.length - 1)) * spread + duration * 0.45;
        if (elapsed >= settleAt) return ch;
        done = false;
        return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      });
      target.textContent = out.join("");
      if (!done) window.requestAnimationFrame(tick);
      else target.textContent = text;
    };
    window.requestAnimationFrame(tick);
  });

  return (
    <span ref={ref} className={className} aria-label={text}>
      <span data-scramble="" aria-hidden="true">
        {text}
      </span>
    </span>
  );
}
