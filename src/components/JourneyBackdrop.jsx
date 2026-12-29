import React, { useEffect, useRef } from "react";
import { prefersReducedMotion } from "../lib/motion";
import { createJourney, WORLD_LENGTH } from "../lib/journey";
import { buildMascotSheet } from "../lib/characters";

// The page background: a journey through Darren's career (see lib/journey.js).
// As you scroll down through the sections, the landscape slides sideways from
// a dawn shore to the city (Toppan), the container port (PSA), the open sea,
// the campus at night (DigiPen) and a coast with a lighthouse. The mascot
// walks along the path in front, turning the way you scroll; click it and it
// jumps.

// where along the world each part of the page sits (in screen heights): when
// that part is in the middle of the screen, the journey is at that place
const STOPS = [
  ["top", 0.8],
  ["about", 2.6],
  ["vista-city", 4.9],
  ["experience", 6.7],
  ["vista-port", 8.9],
  ["skills", 10.3],
  ["vista-sunset", 11.7],
  ["projects", 13.1],
  ["notes", 13.9],
  ["vista-campus", 14.6],
  ["education", 15.8],
  ["vista-night", 17.9],
  ["contact", 18.6],
];
const JUMP_TIME = 0.9;

export default function JourneyBackdrop() {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !canvas.getContext) return undefined;
    const phone = (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) || window.innerWidth < 760;
    let journey = null;
    try {
      journey = createJourney(canvas, { mascot: buildMascotSheet(1), maxDpr: phone ? 1.25 : 1.75, lite: phone });
    } catch {
      journey = null;
    }
    if (!journey) return undefined;

    const still = prefersReducedMotion();
    const fps = phone ? 30 : 60;
    let anchors = [];
    let cssW = 1;
    let cssH = 1;
    let t = 0;
    let last = 0;
    let frame = 0;
    let camX = 0;
    let shownX = 0;
    let facing = 1;
    let movingUntil = 0;
    let jumpAt = -10;
    const mascot = { x: 0, y: 0, d: 0 };

    // scroll position of each section, matched with its place along the world
    const measure = () => {
      anchors = STOPS.map(([id, x]) => {
        const el = document.getElementById(id);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        // the scroll position that puts this part in the middle of the screen
        return { y: Math.max(0, r.top + window.scrollY + r.height / 2 - cssH / 2), x };
      })
        .filter(Boolean)
        .sort((p, q) => p.y - q.y);
    };

    const targetX = () => {
      const y = window.scrollY;
      if (!anchors.length) return 0.6;
      if (y <= anchors[0].y) return anchors[0].x;
      for (let i = 0; i < anchors.length - 1; i += 1) {
        const a = anchors[i];
        const b = anchors[i + 1];
        if (y <= b.y) return a.x + ((y - a.y) / Math.max(1, b.y - a.y)) * (b.x - a.x);
      }
      // past the last section, drift on to the end of the world
      const lastA = anchors[anchors.length - 1];
      return Math.min(WORLD_LENGTH - 0.6, lastA.x + (y - lastA.y) / cssH);
    };

    const draw = () => {
      const target = targetX();
      if (still) shownX = target;
      else shownX += (target - shownX) * 0.12;
      const moved = shownX - camX;
      if (Math.abs(moved) > 0.0005) {
        facing = moved > 0 ? 1 : -1;
        movingUntil = t + 0.25;
      }
      camX = shownX;
      mascot.x = cssW * (phone ? 0.2 : 0.14);
      const jump = t - jumpAt < JUMP_TIME ? (t - jumpAt) / JUMP_TIME : 0;
      journey.render({
        camX,
        time: t,
        mascotState: { x: mascot.x, who: 0, moving: t < movingUntil, facing, jump },
      });
      mascot.d = cssH * 0.085;
      mascot.y = cssH * 0.88 - mascot.d * 0.5;
    };

    const resize = () => {
      const w = window.innerWidth;
      // the canvas keeps the tallest view's height (see .backdrop--journey);
      // reading it here means the address bar showing or hiding changes nothing
      const h = Math.round(canvas.getBoundingClientRect().height) || window.innerHeight;
      if (w === cssW && h === cssH) return;
      cssW = w;
      cssH = h;
      journey.resize(cssW, cssH, window.devicePixelRatio || 1);
      measure();
      draw();
    };

    const loop = (now) => {
      frame = window.requestAnimationFrame(loop);
      if (document.hidden) {
        last = now;
        return;
      }
      const gap = now - last;
      if (last && gap < 1000 / fps - 2) return;
      if (last) t += Math.min(gap, 100) / 1000;
      last = now;
      draw();
    };

    const onScrollStill = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        draw();
      });
    };
    const onDown = (e) => {
      if (Math.hypot(e.clientX - mascot.x, e.clientY - mascot.y) > mascot.d * 0.8) return;
      if (e.target.closest && e.target.closest("a, button, input, textarea, select, label, .card")) return;
      if (t - jumpAt > JUMP_TIME) jumpAt = t;
    };

    resize();
    // sections settle as fonts and pictures load; measure again then
    const settle = window.setTimeout(measure, 1200);
    const ro = "ResizeObserver" in window ? new window.ResizeObserver(measure) : null;
    if (ro) ro.observe(document.body);
    window.addEventListener("resize", resize);
    window.addEventListener("pointerdown", onDown, { passive: true });
    if (still) {
      t = 5;
      window.addEventListener("scroll", onScrollStill, { passive: true });
    } else {
      frame = window.requestAnimationFrame(loop);
    }

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(settle);
      if (ro) ro.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", onScrollStill);
    };
  }, []);

  return <canvas ref={ref} className="backdrop backdrop--journey" aria-hidden="true" />;
}
