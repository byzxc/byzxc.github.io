import React from "react";
import { prefersReducedMotion, useInView } from "../lib/motion";

// Counts a figure like "500K+" or "99%+" up from zero when it comes into view.
export default function CountUp({ value, duration = 1400 }) {
  const match = /^(\D*)(\d+(?:\.\d+)?)(.*)$/.exec(value);

  const ref = useInView((el) => {
    if (!match || prefersReducedMotion()) return;
    const [, prefix, num, suffix] = match;
    const end = parseFloat(num);
    const decimals = (num.split(".")[1] || "").length;
    const start = window.performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = `${prefix}${(end * eased).toFixed(decimals)}${suffix}`;
      if (p < 1) window.requestAnimationFrame(tick);
      else el.textContent = value;
    };
    el.textContent = `${prefix}0${suffix}`;
    window.requestAnimationFrame(tick);
  }, 0.6);

  return (
    <span ref={ref} className="countup">
      {value}
    </span>
  );
}
