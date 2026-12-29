import React, { useEffect, useRef } from "react";
import { createJourney } from "../lib/journey";
import { prefersReducedMotion, hasFinePointer } from "../lib/motion";

// A small window onto the journey at one place. With a mouse, hovering the
// card it sits in moves the view a little with the pointer, so the hills,
// buildings and path slide at different speeds, and the clouds drift.
export default function Glimpse({ x, className }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !canvas.getContext) return undefined;
    let journey = null;
    try {
      journey = createJourney(canvas, { maxDpr: 1.5, lite: true });
    } catch {
      journey = null;
    }
    if (!journey) return undefined;

    let time = 3;
    let shown = 0;
    let target = 0;
    let frame = 0;
    let last = 0;
    let hovering = false;

    const paint = () => journey.render({ camX: x + shown, time, mascotState: null });
    const fit = () => {
      const r = canvas.getBoundingClientRect();
      if (!r.width) return;
      journey.resize(r.width, r.height, window.devicePixelRatio || 1);
      paint();
    };
    const tick = (now) => {
      frame = 0;
      const dt = last ? Math.min(now - last, 60) / 1000 : 0;
      last = now;
      time += dt;
      shown += (target - shown) * 0.1;
      paint();
      if (hovering || Math.abs(target - shown) > 0.001) frame = window.requestAnimationFrame(tick);
      else last = 0;
    };
    const wake = () => {
      if (!frame) frame = window.requestAnimationFrame(tick);
    };

    fit();
    const ro = "ResizeObserver" in window ? new window.ResizeObserver(fit) : null;
    if (ro) ro.observe(canvas);

    const host = canvas.closest("a") || canvas.parentElement;
    const live = host && hasFinePointer() && !prefersReducedMotion();
    const onMove = (e) => {
      const r = host.getBoundingClientRect();
      target = ((e.clientX - r.left) / r.width - 0.5) * 0.4;
      hovering = true;
      wake();
    };
    const onLeave = () => {
      target = 0;
      hovering = false;
      wake();
    };
    if (live) {
      host.addEventListener("pointermove", onMove);
      host.addEventListener("pointerleave", onLeave);
    }
    return () => {
      window.cancelAnimationFrame(frame);
      if (ro) ro.disconnect();
      if (live) {
        host.removeEventListener("pointermove", onMove);
        host.removeEventListener("pointerleave", onLeave);
      }
    };
  }, [x]);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
