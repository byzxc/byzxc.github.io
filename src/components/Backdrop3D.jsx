import React, { useEffect, useRef, useState } from "react";
import { prefersReducedMotion, hasFinePointer } from "../lib/motion";
import { createSkyline, RIPPLE_SLOTS, SPACING } from "../lib/skyline";
import PageBackdrop from "./PageBackdrop";

// The page background: a WebGL skyline of glowing columns (see lib/skyline.js).
// You glide forward over the field as you scroll, the view turns a little with
// the pointer, and a click sends a wave through the columns. Phones and slower
// machines get a lighter version, and the older flat background stands in
// where WebGL isn't available. The mascots live in the page itself
// (Mascot.jsx), in places of their own.

function pickTier() {
  const coarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const cores = window.navigator.hardwareConcurrency || 4;
  const memory = window.navigator.deviceMemory || 8;
  return coarse || small || cores <= 4 || memory <= 4 ? "low" : "high";
}

export default function Backdrop3D() {
  const glRef = useRef(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    if (fallback) return undefined;
    const canvas = glRef.current;
    let scene = null;
    try {
      scene = createSkyline(canvas, pickTier());
    } catch {
      scene = null;
    }
    if (!scene) {
      setFallback(true);
      return undefined;
    }

    const still = prefersReducedMotion();
    const fine = hasFinePointer();
    const ripples = new Float32Array(RIPPLE_SLOTS * 4);
    let nextRipple = 0;
    const view = { x: 0, y: 0, tx: 0, ty: 0 };
    let cssW = 1;
    let cssH = 1;
    let ratio = 1; // WebGL pixels per CSS pixel
    let t = 0;
    let last = 0;
    let frame = 0;
    let dead = false;
    let slowFrames = 0;

    const draw = () => {
      view.x += (view.tx - view.x) * 0.05;
      view.y += (view.ty - view.y) * 0.05;
      const camZ = window.scrollY * 0.006 + t * 0.25;
      scene.render({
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
      });
    };

    const resize = () => {
      cssW = window.innerWidth;
      cssH = window.innerHeight;
      scene.resize(cssW, cssH, window.devicePixelRatio || 1);
      ratio = scene.size.width / cssW;
      if (still) draw();
    };

    const loop = (now) => {
      frame = window.requestAnimationFrame(loop);
      if (document.hidden) {
        last = now;
        return;
      }
      const gap = now - last;
      if (last && gap < 1000 / scene.tier.fps - 2) return;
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
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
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
      if (still) return;
      if (e.target.closest && e.target.closest("a, button, input, textarea, select, label, .mascot")) return;
      const spot = scene.toFloor(e.clientX * ratio, e.clientY * ratio);
      if (!spot) return;
      ripples.set([spot[0], spot[1], t, 1], (nextRipple % RIPPLE_SLOTS) * 4);
      nextRipple += 1;
    };
    const onLost = (e) => {
      e.preventDefault();
      dead = true;
      window.cancelAnimationFrame(frame);
      setFallback(true);
    };

    if (still) t = 4;
    resize();
    window.addEventListener("resize", resize);
    canvas.addEventListener("webglcontextlost", onLost);
    window.addEventListener("pointerdown", onDown, { passive: true });
    if (fine && !still) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }
    if (still) window.addEventListener("scroll", onScrollStill, { passive: true });
    else frame = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", onScrollStill);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("webglcontextlost", onLost);
      if (!dead) scene.destroy();
    };
  }, [fallback]);

  if (fallback) return <PageBackdrop mascots={false} />;
  return <canvas ref={glRef} className="backdrop backdrop--gl" aria-hidden="true" />;
}
