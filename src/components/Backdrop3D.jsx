import React, { useEffect, useRef, useState } from "react";
import { prefersReducedMotion, hasFinePointer } from "../lib/motion";
import { createSkyline, RIPPLE_SLOTS, SPACING } from "../lib/skyline";
import { buildMascotSheet, drawMascot } from "../lib/characters";
import { createTextAreas } from "../lib/textAreas";
import PageBackdrop from "./PageBackdrop";

// The page background: a WebGL skyline of glowing columns (see lib/skyline.js)
// with the cartoon mascots flying across it on a second, flat canvas. You glide
// forward over the field as you scroll, the view turns a little with the
// pointer, a click sends a wave through the columns, and a click on a mascot
// makes it jump. Phones and slower machines get a lighter version, and the
// older flat background stands in where WebGL isn't available.

// the mascots: which one, how far ahead (z), how high (y), how big, how fast
// across (units a second, minus for leftward) and where along the way each starts
const MASCOTS = [
  { who: 0, z: 7, y: 3.0, size: 1.1, speed: 1.9, start: 0.1 },
  { who: 1, z: 10, y: 3.6, size: 1.0, speed: -1.5, start: 0.55 },
  { who: 2, z: 13, y: 2.6, size: 1.1, speed: 2.3, start: 0.3 },
  { who: 3, z: 16, y: 4.2, size: 1.0, speed: -2.0, start: 0.85 },
  { who: 4, z: 20, y: 3.2, size: 1.1, speed: 1.7, start: 0.65 },
  { who: 5, z: 24, y: 4.6, size: 1.2, speed: -2.4, start: 0.2 },
];
const JUMP_TIME = 0.9; // seconds

function pickTier() {
  const coarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const cores = window.navigator.hardwareConcurrency || 4;
  const memory = window.navigator.deviceMemory || 8;
  return coarse || small || cores <= 4 || memory <= 4 ? "low" : "high";
}

export default function Backdrop3D() {
  const glRef = useRef(null);
  const flatRef = useRef(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    if (fallback) return undefined;
    const glCanvas = glRef.current;
    const flat = flatRef.current;
    let scene = null;
    try {
      scene = createSkyline(glCanvas, pickTier());
    } catch {
      scene = null;
    }
    if (!scene) {
      setFallback(true);
      return undefined;
    }

    const ctx = flat.getContext("2d");
    const sheet = buildMascotSheet(2);
    const still = prefersReducedMotion();
    const fine = hasFinePointer();
    const ripples = new Float32Array(RIPPLE_SLOTS * 4);
    let nextRipple = 0;
    const jumps = MASCOTS.map(() => -10);
    // each mascot fades out while it would cross words or content, and back in over open space
    const shown = MASCOTS.map(() => 0);
    const textAreas = createTextAreas();
    const hits = [];
    const view = { x: 0, y: 0, tx: 0, ty: 0 };
    let cssW = 1;
    let cssH = 1;
    let ratio = 1; // WebGL pixels per CSS pixel
    let flatRatio = 1;
    let t = 0;
    let last = 0;
    let frame = 0;
    let dead = false;
    let slowFrames = 0;

    const resize = () => {
      cssW = window.innerWidth;
      cssH = window.innerHeight;
      const dpr = window.devicePixelRatio || 1;
      scene.resize(cssW, cssH, dpr);
      ratio = scene.size.width / cssW;
      textAreas.refresh();
      flatRatio = Math.min(dpr, 2);
      flat.width = Math.round(cssW * flatRatio);
      flat.height = Math.round(cssH * flatRatio);
    };

    const sceneState = () => {
      const camZ = window.scrollY * 0.006 + t * 0.25;
      return {
        time: t,
        camX: 0,
        camZ,
        rowBase: Math.floor(camZ / SPACING),
        lookX: view.x,
        lookY: view.y,
        ripples,
        // a little darker once you scroll past the top, so the text stays easy to read
        exposure: 1 - Math.min(1, window.scrollY / cssH) * 0.3,
        rays: 1,
      };
    };

    // world point to CSS pixels
    const toScreen = (pt) => {
      const p = scene.project(pt);
      return p ? { x: p.x / ratio, y: p.y / ratio, scale: p.scale / ratio } : null;
    };

    const drawMascots = () => {
      ctx.setTransform(flatRatio, 0, 0, flatRatio, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);
      hits.length = 0;
      const order = MASCOTS.map((m, i) => ({ m, i })).sort((a, b) => b.m.z - a.m.z);
      order.forEach(({ m, i }) => {
        // fly across at this depth, wrapping round just past the screen's edges
        const probe = toScreen([0, m.y, -m.z]);
        if (!probe) return;
        const halfSpan = cssW / 2 / probe.scale + m.size * 2;
        const span = halfSpan * 2;
        const along = m.start * span + m.speed * t + Math.sign(m.speed) * window.scrollY * 0.004;
        const wx = -halfSpan + (((along % span) + span) % span);
        const jp = Math.min(1, Math.max(0, (t - jumps[i]) / JUMP_TIME));
        const hop = jp < 1 ? Math.sin(Math.PI * jp) * 0.9 : 0;
        const spin = jp < 1 ? jp * Math.PI * 2 : 0;
        const bob = Math.sin(t * 1.1 + i * 1.7) * 0.25;
        const p = toScreen([wx, m.y + bob + hop, -m.z]);
        const g = toScreen([wx, 0, -m.z]);
        if (!p) return;
        const d = m.size * p.scale;
        if (p.x < -d * 2 || p.x > cssW + d * 2 || p.y < -d * 2 || p.y > cssH + d * 2) return;
        // the mascot with its hands
        const blocked = textAreas.covers(p.x - d * 0.95, p.y - d * 0.7, p.x + d * 0.95, p.y + d * 0.6, window.performance.now());
        shown[i] = still ? (blocked ? 0 : 1) : Math.min(1, Math.max(0, shown[i] + (blocked ? -0.12 : 0.05)));
        if (shown[i] < 0.02) return;
        ctx.globalAlpha = 0.95 * shown[i];
        drawMascot(ctx, sheet, {
          who: m.who,
          x: p.x,
          y: p.y,
          d,
          t,
          i,
          spin,
          lean: Math.sign(m.speed) * 0.14,
          shadowY: g ? g.y : null,
          shadowAlpha: 0.35,
        });
        if (shown[i] > 0.5) hits.push({ i, x: p.x, y: p.y, r: d * 0.6 });
      });
      ctx.globalAlpha = 1;
    };

    const draw = () => {
      view.x += (view.tx - view.x) * 0.05;
      view.y += (view.ty - view.y) * 0.05;
      scene.render(sceneState());
      drawMascots();
    };

    const loop = (now) => {
      frame = window.requestAnimationFrame(loop);
      if (document.hidden) {
        last = now;
        return;
      }
      const fps = scene.tier.fps;
      const gap = now - last;
      if (last && gap < 1000 / fps - 2) return;
      if (last) {
        t += Math.min(gap, 100) / 1000;
        // a machine that can't keep up gets the lighter version
        if (scene.tier.fps === 60 && gap > 34) slowFrames += 1;
        else slowFrames = Math.max(0, slowFrames - 1);
        if (slowFrames > 45) {
          scene.setTier("low");
          resize();
          slowFrames = 0;
        }
      }
      last = now;
      draw();
    };

    const onScrollStill = () => {
      if (!frame) frame = window.requestAnimationFrame(() => {
        frame = 0;
        draw();
      });
    };

    const onMove = (e) => {
      view.tx = (e.clientX / cssW - 0.5) * 2;
      view.ty = (e.clientY / cssH - 0.5) * 2;
    };
    const onLeave = () => {
      view.tx = 0;
      view.ty = 0;
    };
    const onDown = (e) => {
      if (e.target.closest && e.target.closest("a, button, input, textarea, select, label")) return;
      const hit = [...hits].reverse().find((h) => Math.hypot(e.clientX - h.x, e.clientY - h.y) < h.r);
      if (hit) {
        if (t - jumps[hit.i] > JUMP_TIME) jumps[hit.i] = t;
        if (still) onScrollStill();
        return;
      }
      const spot = scene.toFloor(e.clientX * ratio, e.clientY * ratio);
      if (!spot || still) return;
      ripples.set([spot[0], spot[1], t, 1], (nextRipple % RIPPLE_SLOTS) * 4);
      nextRipple += 1;
    };
    const onLost = (e) => {
      e.preventDefault();
      dead = true;
      window.cancelAnimationFrame(frame);
      setFallback(true);
    };

    resize();
    window.addEventListener("resize", resize);
    glCanvas.addEventListener("webglcontextlost", onLost);
    window.addEventListener("pointerdown", onDown, { passive: true });
    if (fine && !still) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }
    if (still) {
      t = 4;
      draw();
      window.addEventListener("scroll", onScrollStill, { passive: true });
    } else {
      frame = window.requestAnimationFrame(loop);
    }

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", onScrollStill);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      glCanvas.removeEventListener("webglcontextlost", onLost);
      if (!dead) scene.destroy();
    };
  }, [fallback]);

  if (fallback) return <PageBackdrop />;
  return (
    <>
      <canvas ref={glRef} className="backdrop backdrop--gl" aria-hidden="true" />
      <canvas ref={flatRef} className="backdrop" aria-hidden="true" />
    </>
  );
}
