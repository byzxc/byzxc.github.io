import React, { useEffect, useRef } from "react";
import { prefersReducedMotion, isPhone } from "../lib/motion";

// A faint animated pattern behind one section, so each part of the page has
// its own scene: orbits round the photo in About, a network map behind
// Experience, a hex grid behind Skills, a retro floor grid behind Projects,
// constellations behind Education and a radar behind Contact. It only runs
// while the section is on screen, and draws one still frame for reduced motion.

const TEAL = "63, 185, 80";
const VIOLET = "68, 147, 248";
const FPS = 24;

// small seeded random, so a scene looks the same on every visit
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = s;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

// Parts of a scene that never move are painted once into an offscreen canvas
// and copied in each frame, which is far cheaper than redrawing every line.
function cached(state, key, w, h, paint) {
  const dpr = state.dpr || 1;
  const hit = state[key];
  if (hit && hit.w === w && hit.h === h && hit.dpr === dpr) return hit.canvas;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w * dpr));
  canvas.height = Math.max(1, Math.round(h * dpr));
  const cctx = canvas.getContext("2d");
  if (cctx) {
    cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint(cctx);
  }
  state[key] = { canvas, w, h, dpr };
  return canvas;
}

function makeNodes(count, seed) {
  const rand = seeded(seed);
  return Array.from({ length: count }, () => ({
    x: rand(),
    y: rand(),
    phase: rand() * Math.PI * 2,
    speed: 0.3 + rand() * 0.5,
    size: 0.6 + rand() * 1.4,
  }));
}

const SCENES = {
  orbits(ctx, w, h, t) {
    const cx = w > 760 ? w * 0.8 : w * 0.5;
    const cy = h * 0.55;
    for (let i = 0; i < 4; i += 1) {
      const rx = 150 + i * 70;
      const ry = rx * 0.42;
      const tilt = -0.35 + i * 0.12;
      ctx.strokeStyle = `rgba(${i % 2 ? VIOLET : TEAL}, 0.18)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, tilt, 0, Math.PI * 2);
      ctx.stroke();
      for (let k = 0; k < 2; k += 1) {
        const a = t * (0.35 - i * 0.05) + k * Math.PI + i;
        const ex = rx * Math.cos(a);
        const ey = ry * Math.sin(a);
        const x = cx + ex * Math.cos(tilt) - ey * Math.sin(tilt);
        const y = cy + ex * Math.sin(tilt) + ey * Math.cos(tilt);
        ctx.fillStyle = `rgba(${i % 2 ? VIOLET : TEAL}, 0.85)`;
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  },

  network(ctx, w, h, t, state) {
    if (!state.nodes) state.nodes = makeNodes(30, 7);
    const pts = state.nodes.map((n) => ({
      x: n.x * w + Math.sin(t * n.speed + n.phase) * 18,
      y: n.y * h + Math.cos(t * n.speed * 0.8 + n.phase) * 14,
      size: n.size,
    }));
    const reach = Math.min(230, Math.max(150, w / 6));
    for (let i = 0; i < pts.length; i += 1) {
      for (let j = i + 1; j < pts.length; j += 1) {
        const dx = pts[j].x - pts[i].x;
        const dy = pts[j].y - pts[i].y;
        const d = Math.hypot(dx, dy);
        if (d > reach) continue;
        const a = (1 - d / reach) * 0.3;
        ctx.strokeStyle = `rgba(${TEAL}, ${a.toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pts[i].x, pts[i].y);
        ctx.lineTo(pts[j].x, pts[j].y);
        ctx.stroke();
        if ((i + j) % 4 === 0) {
          // a pulse travelling along the link, like a message on a queue
          const p = (t * 0.25 + (i * 7 + j * 3) * 0.13) % 1;
          ctx.fillStyle = `rgba(${VIOLET}, ${(0.25 + a * 2).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(pts[i].x + dx * p, pts[i].y + dy * p, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    pts.forEach((p) => {
      ctx.fillStyle = `rgba(${TEAL}, 0.6)`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.5 + p.size, 0, Math.PI * 2);
      ctx.fill();
    });
  },

  hex(ctx, w, h, t, state) {
    const size = 30;
    const hw = Math.sqrt(3) * size;
    const vh = size * 1.5;
    const rows = Math.ceil(h / vh) + 1;
    const cols = Math.ceil(w / hw) + 1;
    const path = (c2, x, y) => {
      c2.beginPath();
      for (let k = 0; k < 6; k += 1) {
        const ang = (Math.PI / 3) * k + Math.PI / 6;
        const px = x + (size - 2) * Math.cos(ang);
        const py = y + (size - 2) * Math.sin(ang);
        if (k === 0) c2.moveTo(px, py);
        else c2.lineTo(px, py);
      }
      c2.closePath();
    };
    const base = cached(state, "hexBase", w, h, (c2) => {
      c2.strokeStyle = `rgba(${TEAL}, 0.09)`;
      c2.lineWidth = 1;
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          path(c2, c * hw + (r % 2 ? hw / 2 : 0), r * vh);
          c2.stroke();
        }
      }
    });
    ctx.drawImage(base, 0, 0, w, h);
    ctx.lineWidth = 1;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const wave = Math.sin(t * 0.9 + c * 0.55 + r * 0.8) * Math.sin(t * 0.4 - c * 0.23 + r * 0.31);
        const lit = Math.max(0, wave) ** 6;
        if (lit < 0.05) continue;
        path(ctx, c * hw + (r % 2 ? hw / 2 : 0), r * vh);
        ctx.strokeStyle = `rgba(${TEAL}, ${(lit * 0.45).toFixed(3)})`;
        ctx.stroke();
        ctx.fillStyle = `rgba(${(c + r) % 3 ? TEAL : VIOLET}, ${(lit * 0.16).toFixed(3)})`;
        ctx.fill();
      }
    }
  },

  grid(ctx, w, h, t, state) {
    const horizon = h * 0.42;
    const cx = w / 2;
    const depth = h - horizon;
    const base = cached(state, "gridBase", w, h, (c2) => {
      c2.lineWidth = 1;
      const grad = c2.createLinearGradient(0, horizon, 0, h);
      grad.addColorStop(0, `rgba(${VIOLET}, 0)`);
      grad.addColorStop(1, `rgba(${VIOLET}, 0.32)`);
      c2.strokeStyle = grad;
      c2.beginPath();
      for (let i = -16; i <= 16; i += 1) {
        c2.moveTo(cx + i * 6, horizon);
        c2.lineTo(cx + i * (w / 12), h);
      }
      c2.stroke();
      const glow = c2.createRadialGradient(cx, horizon, 0, cx, horizon, w * 0.35);
      glow.addColorStop(0, `rgba(${TEAL}, 0.16)`);
      glow.addColorStop(1, `rgba(${TEAL}, 0)`);
      c2.fillStyle = glow;
      c2.fillRect(0, 0, w, h);
    });
    ctx.drawImage(base, 0, 0, w, h);
    // cross lines that roll toward you
    ctx.lineWidth = 1;
    const shift = (t * 0.35) % 1;
    for (let k = 0; k < 14; k += 1) {
      const z = (k + shift) / 14;
      const y = horizon + depth * z * z;
      ctx.strokeStyle = `rgba(${TEAL}, ${(0.06 + z * 0.3).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  },

  constellation(ctx, w, h, t, state) {
    if (!state.stars) {
      state.stars = makeNodes(70, 21);
      const rand = seeded(5);
      state.shapes = Array.from({ length: 4 }, (_, s) =>
        Array.from({ length: 5 }, () => Math.floor(rand() * 70)).map((v) => (v + s * 3) % 70)
      );
    }
    const { stars, shapes } = state;
    stars.forEach((s) => {
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.speed * 2.2 + s.phase));
      ctx.fillStyle = `rgba(224, 255, 250, ${(tw * 0.7).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.size * 0.9, 0, Math.PI * 2);
      ctx.fill();
    });
    shapes.forEach((shape, i) => {
      const show = Math.max(0, Math.sin(t * 0.3 + i * 1.6));
      if (show < 0.02) return;
      ctx.strokeStyle = `rgba(${i % 2 ? VIOLET : TEAL}, ${(show * 0.4).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      shape.forEach((idx, k) => {
        const s = stars[idx];
        if (k === 0) ctx.moveTo(s.x * w, s.y * h);
        else ctx.lineTo(s.x * w, s.y * h);
      });
      ctx.stroke();
    });
  },

  radar(ctx, w, h, t, state) {
    if (!state.blips) state.blips = makeNodes(9, 13);
    const cx = w > 760 ? w * 0.78 : w * 0.5;
    const cy = h * 0.5;
    const max = Math.max(w, h) * 0.45;
    const rings = cached(state, "radarRings", w, h, (c2) => {
      c2.lineWidth = 1;
      c2.strokeStyle = `rgba(${TEAL}, 0.15)`;
      for (let r = 60; r < max; r += 60) {
        c2.beginPath();
        c2.arc(cx, cy, r, 0, Math.PI * 2);
        c2.stroke();
      }
    });
    ctx.drawImage(rings, 0, 0, w, h);
    ctx.lineWidth = 1;
    const sweep = (t * 0.9) % (Math.PI * 2);
    for (let k = 0; k < 24; k += 1) {
      const a = sweep - k * 0.03;
      ctx.strokeStyle = `rgba(${TEAL}, ${(0.38 * (1 - k / 24)).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * max, cy + Math.sin(a) * max);
      ctx.stroke();
    }
    state.blips.forEach((b) => {
      const ang = b.phase;
      const dist = 50 + b.x * (max - 60);
      let since = (sweep - ang) % (Math.PI * 2);
      if (since < 0) since += Math.PI * 2;
      const a = Math.max(0, 1 - since / 2.5);
      if (a <= 0) return;
      ctx.fillStyle = `rgba(${VIOLET}, ${(a * 0.95).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });
  },
};

export default function SectionScene({ kind }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const drawScene = SCENES[kind];
    if (!canvas || !drawScene || !canvas.getContext) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    // on phones the faint section patterns are drawn once and stay still
    const still = prefersReducedMotion() || isPhone();
    const state = {};
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;
    let t = 0;
    let visible = false;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      // faint lines don't need a sharp canvas, and a smaller one is much cheaper
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      state.dpr = dpr;
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    let fade = null;
    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      drawScene(ctx, width, height, t, state);
      // fade the top and bottom edges so scenes melt into the next section
      if (!fade || fade.h !== height) {
        const g = ctx.createLinearGradient(0, 0, 0, height);
        g.addColorStop(0, "rgba(0, 0, 0, 0)");
        g.addColorStop(0.18, "rgba(0, 0, 0, 1)");
        g.addColorStop(0.82, "rgba(0, 0, 0, 1)");
        g.addColorStop(1, "rgba(0, 0, 0, 0)");
        fade = { g, h: height };
      }
      ctx.globalCompositeOperation = "destination-in";
      ctx.fillStyle = fade.g;
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = "source-over";
    };
    const loop = (now) => {
      frame = 0;
      if (!visible) return;
      frame = window.requestAnimationFrame(loop);
      if (document.hidden) {
        last = 0;
        return;
      }
      if (last && now - last < 1000 / FPS) return;
      t += last ? Math.min(0.1, (now - last) / 1000) : 1 / FPS;
      last = now;
      draw();
    };

    resize();
    draw();

    let observer = null;
    if (!still && "IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        ([entry]) => {
          visible = entry.isIntersecting;
          if (visible && !frame) {
            last = 0;
            frame = window.requestAnimationFrame(loop);
          }
        },
        { rootMargin: "120px 0px" }
      );
      observer.observe(canvas);
    }

    let sizeObserver = null;
    const onResize = () => {
      resize();
      draw();
    };
    if (window.ResizeObserver) {
      sizeObserver = new window.ResizeObserver(onResize);
      sizeObserver.observe(canvas);
    } else {
      window.addEventListener("resize", onResize);
    }

    return () => {
      visible = false;
      if (frame) window.cancelAnimationFrame(frame);
      if (observer) observer.disconnect();
      if (sizeObserver) sizeObserver.disconnect();
      else window.removeEventListener("resize", onResize);
    };
  }, [kind]);

  return <canvas ref={canvasRef} className={`section-scene section-scene--${kind}`} aria-hidden="true" />;
}
