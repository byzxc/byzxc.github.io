import React, { useEffect, useRef } from "react";
import { prefersReducedMotion, isPhone, isLowEnd } from "../lib/motion";
import { createJourney } from "../lib/journey";
import { buildMascotSheet } from "../lib/characters";

// The page background: a journey through Darren's career (see lib/journey.js),
// from a dawn shore to the city (Toppan), the container port (PSA), the open
// sea, the campus at dusk (DigiPen) and a coast with a lighthouse at night.
// On the home page, scrolling moves gently through the dawn. Each stop has its
// own page; opening one makes the journey travel there, and scrolling that page
// drifts a little through the place. The mascot walks along the path in front,
// turning the way it moves; click it and it jumps.

// where along the world each part of the home page sits: when that part is in
// the middle of the screen, the journey is at that place
const HOME = [
  ["top", 0.6],
  ["about", 1.3],
  ["work", 1.9],
  ["experience", 2.4],
  ["writing", 2.8],
  ["skills", 3.1],
  ["contact", 3.4],
];
const TRAVEL_TIME = 1.6; // seconds to travel between pages
const JUMP_TIME = 0.9;

export default function JourneyBackdrop({ page = "home", stops = [] }) {
  const ref = useRef(null);
  const pageRef = useRef({ page, stops, changed: 0 });

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !canvas.getContext) return undefined;
    const phone = isPhone();
    let journey = null;
    try {
      journey = createJourney(canvas, { mascot: buildMascotSheet(1), maxDpr: phone ? 1 : 1.75, lite: phone });
    } catch {
      journey = null;
    }
    if (!journey) return undefined;

    const still = prefersReducedMotion();
    // phones draw fewer frames, and slower phones fewer still. Computers draw
    // smoothly while you scroll or travel, and at half the rate when idle.
    const idleFps = phone ? (isLowEnd() ? 20 : 30) : 30;
    const busyFps = phone ? idleFps : 60;
    let busyUntil = 0;
    const wake = () => {
      busyUntil = window.performance.now() + 3000;
    };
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

    let travel = null; // { from, start } while moving between pages
    let seenPage = pageRef.current.page;

    // scroll position of each part of the home page, matched with its place
    const measure = () => {
      if (pageRef.current.page !== "home") {
        anchors = [];
        return;
      }
      anchors = HOME.map(([id, x]) => {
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
      const { page: current, stops: list } = pageRef.current;
      const y = window.scrollY;
      if (current !== "home") {
        const stop = list.find((s) => s.key === current);
        const max = Math.max(1, document.documentElement.scrollHeight - cssH);
        const p = Math.min(1, Math.max(0, y / max));
        return (stop ? stop.x : 0.6) - 0.2 + p * 1.4;
      }
      if (!anchors.length) return 0.6;
      if (y <= anchors[0].y) return anchors[0].x;
      for (let i = 0; i < anchors.length - 1; i += 1) {
        const a = anchors[i];
        const b = anchors[i + 1];
        if (y <= b.y) return a.x + ((y - a.y) / Math.max(1, b.y - a.y)) * (b.x - a.x);
      }
      const lastA = anchors[anchors.length - 1];
      return Math.min(4, lastA.x + (y - lastA.y) / cssH);
    };

    const draw = () => {
      if (pageRef.current.page !== seenPage) {
        seenPage = pageRef.current.page;
        travel = still ? null : { from: shownX, start: t };
        measure();
      }
      const target = targetX();
      if (still) shownX = target;
      else if (travel) {
        const k = Math.min(1, (t - travel.start) / TRAVEL_TIME);
        const e = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
        shownX = travel.from + (target - travel.from) * e;
        if (k >= 1) travel = null;
      } else shownX += (target - shownX) * 0.12;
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
      // the writing pages cover the journey, so it rests there
      const page = pageRef.current.page;
      if (page === "notes" || page.startsWith("note:")) {
        last = now;
        return;
      }
      const fps = travel || now < busyUntil ? busyFps : idleFps;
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
    let later = 0;
    const onPage = () => {
      wake();
      window.clearTimeout(later);
      later = window.setTimeout(measure, 700);
      if (still) onScrollStill();
    };
    window.addEventListener("resize", resize);
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("journeypage", onPage);
    window.addEventListener("scroll", wake, { passive: true });
    if (still) {
      t = 5;
      window.addEventListener("scroll", onScrollStill, { passive: true });
    } else {
      frame = window.requestAnimationFrame(loop);
    }

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(settle);
      window.clearTimeout(later);
      window.removeEventListener("journeypage", onPage);
      window.removeEventListener("scroll", wake);
      if (ro) ro.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", onScrollStill);
    };
  }, []);

  // tell the running journey about a new page; it travels there on its next frame
  useEffect(() => {
    pageRef.current = { page, stops, changed: pageRef.current.changed + 1 };
    window.dispatchEvent(new window.Event("journeypage"));
  }, [page, stops]);

  return <canvas ref={ref} className="backdrop backdrop--journey" aria-hidden="true" />;
}
