import React, { useEffect, useRef } from "react";
import { prefersReducedMotion, hasFinePointer } from "../lib/motion";

// A faint field of dots and plus signs behind the whole page. It drifts in
// slow waves, slides a little as you scroll, and brightens around the
// pointer like a flashlight. A click sends a ripple through it, a fast
// scroll stretches the dots into streaks, and now and then a shooting star
// crosses the screen. One still frame for reduced motion.

const CELL = 26;
const IDLE_FPS = 24;
const BUSY_FPS = 40;
// glyph shapes, drawn once into a sprite sheet so each frame only copies pixels
const SHAPES = ["·", "+", "×", "∘"];
const PATTERN = [0, 0, 1, 2, 3]; // which shape each cell uses, by position
const PLUS = 1;
const SPRITE = 18; // css px per sprite cell
// four colour steps from teal on the left to violet on the right
const TINTS = [0, 1, 2, 3].map((i) => {
  const mix = i / 3;
  return `rgb(${Math.round(94 + 35 * mix)}, ${Math.round(234 - 94 * mix)}, ${Math.round(212 + 36 * mix)})`;
});
const RIPPLE_SPEED = 520; // px a second
const RIPPLE_LIFE = 1.6; // seconds
const MAX_RIPPLES = 5;
const STAR_LIFE = 0.9;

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
    const ripples = [];
    const stars = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;
    let t = 0;
    let lastScroll = window.scrollY;
    let scrollSpeed = 0;
    let nextStar = 2 + Math.random() * 4;

    let dpr = 1;
    const sprite = document.createElement("canvas");
    const buildSprite = () => {
      const size = Math.round(SPRITE * dpr);
      sprite.width = size * SHAPES.length;
      sprite.height = size * TINTS.length;
      const sctx = sprite.getContext("2d");
      if (!sctx) return;
      sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sctx.font = '13px "JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';
      sctx.textAlign = "center";
      sctx.textBaseline = "middle";
      TINTS.forEach((tint, row) => {
        sctx.fillStyle = tint;
        SHAPES.forEach((shape, col) => {
          sctx.fillText(shape, col * SPRITE + SPRITE / 2, row * SPRITE + SPRITE / 2);
        });
      });
    };

    const resize = () => {
      // the dots are faint, so 1.5x is plenty even on sharp screens
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildSprite();
    };

    const spawnStar = () => {
      const angle = (200 + Math.random() * 20) * (Math.PI / 180);
      const speed = 700 + Math.random() * 400;
      stars.push({
        x: width * (0.3 + Math.random() * 0.75),
        y: height * Math.random() * 0.35,
        vx: Math.cos(angle) * speed,
        vy: -Math.sin(angle) * speed,
        start: t,
      });
    };

    const drawStars = () => {
      for (let i = stars.length - 1; i >= 0; i -= 1) {
        const s = stars[i];
        const age = t - s.start;
        if (age > STAR_LIFE) {
          stars.splice(i, 1);
          continue;
        }
        const fade = Math.sin((Math.PI * age) / STAR_LIFE);
        const hx = s.x + s.vx * age;
        const hy = s.y + s.vy * age;
        const len = Math.hypot(s.vx, s.vy);
        const tx = hx - (s.vx / len) * 160;
        const ty = hy - (s.vy / len) * 160;
        const grad = ctx.createLinearGradient(hx, hy, tx, ty);
        grad.addColorStop(0, `rgba(224, 255, 250, ${(0.85 * fade).toFixed(3)})`);
        grad.addColorStop(0.3, `rgba(94, 234, 212, ${(0.4 * fade).toFixed(3)})`);
        grad.addColorStop(1, "rgba(129, 140, 248, 0)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.fillStyle = `rgba(224, 255, 250, ${(0.9 * fade).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(hx, hy, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      // ease the light toward the pointer so it trails a little
      pointer.x += (pointer.tx - pointer.x) * 0.18;
      pointer.y += (pointer.ty - pointer.y) * 0.18;
      for (let i = ripples.length - 1; i >= 0; i -= 1) {
        if (t - ripples[i].start > RIPPLE_LIFE) ripples.splice(i, 1);
      }
      const streak = Math.min(1, Math.abs(scrollSpeed) / 2500);
      const spriteSize = Math.round(SPRITE * dpr);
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
          const glow = Math.exp(-(dx * dx + dy * dy) / 26000);
          a += glow * 0.55;

          // ripples push the dots outward and light them up as the ring passes
          let ring = 0;
          let px = 0;
          let py = 0;
          for (let i = 0; i < ripples.length; i += 1) {
            const rp = ripples[i];
            const age = t - rp.start;
            const rx = x - rp.x;
            const ry = y - rp.y;
            const d = Math.hypot(rx, ry) || 1;
            const gap = d - age * RIPPLE_SPEED;
            const band = Math.exp(-(gap * gap) / 1800) * (1 - age / RIPPLE_LIFE);
            if (band > 0.01) {
              ring += band;
              px += (rx / d) * band * 9;
              py += (ry / d) * band * 9;
            }
          }
          a += ring * 0.6;
          if (streak > 0.12) a *= 1 + streak * 0.8;
          if (a < 0.025) continue;

          const tint = Math.min(TINTS.length - 1, Math.max(0, Math.floor((x / width) * TINTS.length)));
          ctx.globalAlpha = Math.min(a, 0.75);
          if (streak > 0.12) {
            // a fast scroll stretches each dot into a short vertical streak
            const len = 3 + streak * 18;
            ctx.fillStyle = TINTS[tint];
            ctx.fillRect(x + px - 0.7, y + py - len / 2, 1.4, len);
          } else {
            const shape = glow > 0.35 || ring > 0.35 ? PLUS : PATTERN[Math.abs((c * 7 + gy * 13) % PATTERN.length)];
            ctx.drawImage(
              sprite,
              shape * spriteSize,
              tint * spriteSize,
              spriteSize,
              spriteSize,
              x + px - SPRITE / 2,
              y + py - SPRITE / 2,
              SPRITE,
              SPRITE
            );
          }
        }
      }
      ctx.globalAlpha = 1;
      drawStars();
    };

    const loop = (now) => {
      frame = window.requestAnimationFrame(loop);
      if (document.hidden) {
        last = 0;
        return;
      }
      const busy = ripples.length > 0 || stars.length > 0;
      if (last && now - last < 1000 / (busy ? BUSY_FPS : IDLE_FPS)) return;
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / IDLE_FPS;
      t += dt;
      last = now;
      const y = window.scrollY;
      scrollSpeed += ((y - lastScroll) / dt - scrollSpeed) * 0.35;
      lastScroll = y;
      if (t > nextStar) {
        spawnStar();
        nextStar = t + 4 + Math.random() * 7;
      }
      draw();
    };

    resize();
    draw();
    let alive = true;
    // rebuild the sprite once the mono font has loaded, so the glyphs match the page
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!alive) return;
        buildSprite();
        draw();
      });
    }
    const onResize = () => {
      resize();
      draw();
    };
    window.addEventListener("resize", onResize);
    if (still) {
      const onScrollStill = () => draw();
      window.addEventListener("scroll", onScrollStill, { passive: true });
      return () => {
        alive = false;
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
    const onDown = (e) => {
      if (ripples.length >= MAX_RIPPLES) ripples.shift();
      ripples.push({ x: e.clientX, y: e.clientY, start: t });
    };
    if (fine) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }
    window.addEventListener("pointerdown", onDown, { passive: true });
    frame = window.requestAnimationFrame(loop);

    return () => {
      alive = false;
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointerdown", onDown);
      if (fine) {
        window.removeEventListener("pointermove", onMove);
        document.documentElement.removeEventListener("pointerleave", onLeave);
      }
    };
  }, []);

  return <canvas ref={canvasRef} className="backdrop" aria-hidden="true" />;
}
