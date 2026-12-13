import React, { useEffect, useRef } from "react";
import { prefersReducedMotion, hasFinePointer } from "../lib/motion";

// A slowly drifting field of ASCII characters behind the hero, drawn on a
// canvas. It pauses when it is off screen or the tab is hidden, follows the
// pointer with a soft ripple, and draws a single still frame for people who
// prefer reduced motion.

const RAMP = " .,:-=+*o#%@";
const CELL = 14; // px per character
const FPS = 24;

export default function AsciiField() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !canvas.getContext) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    const still = prefersReducedMotion();
    const pointer = { x: 0.7, y: 0.4, active: false };
    let cols = 0;
    let rows = 0;
    let frame = 0;
    let last = 0;
    let visible = true;
    let t = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { width, height } = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = `${CELL - 2}px "JetBrains Mono", ui-monospace, Menlo, Consolas, monospace`;
      ctx.textBaseline = "top";
      cols = Math.ceil(width / (CELL * 0.62));
      rows = Math.ceil(height / CELL);
    };

    const draw = () => {
      const { width, height } = canvas.getBoundingClientRect();
      ctx.clearRect(0, 0, width, height);
      const cw = CELL * 0.62;
      const px = pointer.x * cols;
      const py = pointer.y * rows;
      for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) {
          const dx = x - px;
          const dy = (y - py) * 1.6;
          const d = Math.sqrt(dx * dx + dy * dy);
          let v =
            Math.sin(x * 0.11 + t * 0.9) +
            Math.sin(y * 0.19 - t * 0.7) +
            Math.sin((x + y) * 0.07 + t * 0.5) +
            Math.sin(d * 0.28 - t * 2.2) * (pointer.active ? 1.3 : 0.6);
          v = ((v + 4) / 8 - 0.3) / 0.6; // roughly 0..1, low values left blank
          const idx = Math.max(0, Math.min(RAMP.length - 1, Math.floor(v * RAMP.length)));
          if (idx === 0) continue;
          const mix = x / cols; // teal on the left, indigo on the right
          const r = Math.round(94 + (129 - 94) * mix);
          const g = Math.round(234 + (140 - 234) * mix);
          const b = Math.round(212 + (248 - 212) * mix);
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(0.06 + Math.min(v, 1) * 0.34).toFixed(3)})`;
          ctx.fillText(RAMP[idx], x * cw, y * CELL);
        }
      }
    };

    const loop = (now) => {
      frame = requestAnimationFrame(loop);
      if (!visible || document.hidden) return;
      if (now - last < 1000 / FPS) return;
      t += (now - (last || now)) / 1000;
      last = now;
      draw();
    };

    resize();
    draw();

    const onResize = () => {
      resize();
      draw();
    };
    window.addEventListener("resize", onResize);

    if (still) {
      return () => window.removeEventListener("resize", onResize);
    }

    const hero = canvas.closest(".hero") || canvas.parentElement;
    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = (e.clientX - rect.left) / rect.width;
      pointer.y = (e.clientY - rect.top) / rect.height;
      pointer.active = true;
    };
    const onLeave = () => {
      pointer.active = false;
    };
    if (hasFinePointer() && hero) {
      hero.addEventListener("pointermove", onMove);
      hero.addEventListener("pointerleave", onLeave);
    }

    let observer = null;
    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        last = 0;
      });
      observer.observe(canvas);
    }

    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
      if (hero) {
        hero.removeEventListener("pointermove", onMove);
        hero.removeEventListener("pointerleave", onLeave);
      }
      if (observer) observer.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} className="hero__ascii" aria-hidden="true" />;
}
