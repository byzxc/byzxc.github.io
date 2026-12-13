import React, { useEffect, useRef } from "react";
import { prefersReducedMotion, hasFinePointer } from "../lib/motion";

// A faint field of dots and plus signs behind the whole page. It drifts in
// slow waves, slides a little as you scroll, and brightens around the
// pointer like a flashlight. One still frame for reduced motion.

const CELL = 26;
const FPS = 20;
const GLYPHS = ["·", "·", "+", "×", "∘"];

export default function PageBackdrop() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !canvas.getContext) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    const still = prefersReducedMotion();
    const fine = hasFinePointer();
    const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999 };
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;
    let t = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = '13px "JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      // ease the light toward the pointer so it trails a little
      pointer.x += (pointer.tx - pointer.x) * 0.18;
      pointer.y += (pointer.ty - pointer.y) * 0.18;
      const scroll = window.scrollY * 0.35;
      const offset = scroll % CELL;
      const firstRow = Math.floor(scroll / CELL);
      const cols = Math.ceil(width / CELL) + 1;
      const rows = Math.ceil(height / CELL) + 2;
      for (let r = 0; r < rows; r += 1) {
        const gy = firstRow + r; // row index in page space, so the pattern scrolls
        const y = r * CELL - offset;
        for (let c = 0; c < cols; c += 1) {
          const x = c * CELL;
          const wave =
            Math.sin(c * 0.21 + t * 0.6) + Math.sin(gy * 0.17 - t * 0.45) + Math.sin((c - gy) * 0.09 + t * 0.3);
          let a = Math.max(0, (wave + 1.2) / 4.2) * 0.13;
          const dx = x - pointer.x;
          const dy = y - pointer.y;
          const d2 = dx * dx + dy * dy;
          const glow = Math.exp(-d2 / 26000);
          a += glow * 0.55;
          if (a < 0.025) continue;
          const g = GLYPHS[Math.abs((c * 7 + gy * 13) % GLYPHS.length)];
          const mix = Math.min(1, Math.max(0, x / width));
          const red = Math.round(94 + 35 * mix);
          const green = Math.round(234 - 94 * mix);
          const blue = Math.round(212 + 36 * mix);
          ctx.fillStyle = `rgba(${red}, ${green}, ${blue}, ${Math.min(a, 0.7).toFixed(3)})`;
          ctx.fillText(glow > 0.35 ? "+" : g, x, y);
        }
      }
    };

    const loop = (now) => {
      frame = window.requestAnimationFrame(loop);
      if (document.hidden) return;
      if (now - last < 1000 / FPS) return;
      t += Math.min(0.1, (now - (last || now)) / 1000);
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
      const onScrollStill = () => draw();
      window.addEventListener("scroll", onScrollStill, { passive: true });
      return () => {
        window.removeEventListener("resize", onResize);
        window.removeEventListener("scroll", onScrollStill);
      };
    }

    const onMove = (e) => {
      pointer.tx = e.clientX;
      pointer.ty = e.clientY;
      if (pointer.x < -1000) {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
      }
    };
    const onLeave = () => {
      pointer.tx = -9999;
      pointer.ty = -9999;
    };
    if (fine) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }
    frame = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
      if (fine) {
        window.removeEventListener("pointermove", onMove);
        document.documentElement.removeEventListener("pointerleave", onLeave);
      }
    };
  }, []);

  return <canvas ref={canvasRef} className="backdrop" aria-hidden="true" />;
}
