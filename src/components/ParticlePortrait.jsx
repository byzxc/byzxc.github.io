import React, { useEffect, useRef } from "react";
import { prefersReducedMotion, hasFinePointer } from "../lib/motion";

// The About photo, rebuilt from dithered dots. The dots fly in from a scatter
// when the photo scrolls into view, then the real photo fades in over them.
// Hovering turns it back into dots that shy away from the cursor; a click or
// tap blows them apart and they pull back together. Reduced motion: just the
// photo.

const STEP = 4; // CSS pixels between sampled dots
const SCALE = 1.35; // matches the photo's zoom in styles.css
const ORIGIN_X = 0.3;
const ORIGIN_Y = 0.72;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const TEAL = [94, 234, 212];

function buildParticles(img, w, h) {
  const off = document.createElement("canvas");
  off.width = Math.max(1, Math.round(w));
  off.height = Math.max(1, Math.round(h));
  const octx = off.getContext("2d");
  if (!octx) return [];
  const dw = w * SCALE;
  const dh = h * SCALE;
  octx.drawImage(img, w * ORIGIN_X * (1 - SCALE), h * ORIGIN_Y * (1 - SCALE), dw, dh);
  let data;
  try {
    data = octx.getImageData(0, 0, off.width, off.height).data;
  } catch {
    return [];
  }
  const particles = [];
  const cols = Math.floor(w / STEP);
  const rows = Math.floor(h / STEP);
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const px = Math.min(off.width - 1, Math.round(c * STEP + STEP / 2));
      const py = Math.min(off.height - 1, Math.round(r * STEP + STEP / 2));
      const i = (py * off.width + px) * 4;
      const red = data[i];
      const green = data[i + 1];
      const blue = data[i + 2];
      const lum = Math.pow((0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255, 0.9);
      const threshold = (BAYER[(r % 4) * 4 + (c % 4)] + 0.5) / 16;
      if (lum < threshold * 0.85 + 0.06) continue;
      const tint = 0.35;
      const cr = Math.round(red + (TEAL[0] - red) * tint);
      const cg = Math.round(green + (TEAL[1] - green) * tint);
      const cb = Math.round(blue + (TEAL[2] - blue) * tint);
      const hx = c * STEP + STEP / 2;
      const hy = r * STEP + STEP / 2;
      const angle = Math.random() * Math.PI * 2;
      const dist = (0.6 + Math.random() * 0.8) * Math.max(w, h);
      particles.push({
        hx,
        hy,
        x: w / 2 + Math.cos(angle) * dist,
        y: h / 2 + Math.sin(angle) * dist,
        vx: 0,
        vy: 0,
        color: `rgb(${cr}, ${cg}, ${cb})`,
      });
    }
  }
  return particles;
}

export default function ParticlePortrait({ src, alt }) {
  const figureRef = useRef(null);
  const canvasRef = useRef(null);
  const imgRef = useRef(null);

  useEffect(() => {
    const figure = figureRef.current;
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!figure || !canvas || !img || prefersReducedMotion()) return undefined;
    const ctx = canvas.getContext && canvas.getContext("2d");
    if (!ctx) return undefined;

    const fine = hasFinePointer();
    const pointer = { x: 0, y: 0, active: false };
    let particles = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let started = false;
    let settledFrames = 0;
    let formTimer = 0;
    let disposed = false;
    let cleanupObserver = () => {};

    const setFormed = (formed) => figure.classList.toggle("is-formed", formed);

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const size = STEP * 0.62;
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
      }
    };

    const step = () => {
      frame = 0;
      let moving = 0;
      const radius = 46;
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.vx += (p.hx - p.x) * 0.045;
        p.vy += (p.hy - p.y) * 0.045;
        if (pointer.active) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < radius * radius && d2 > 0.01) {
            const d = Math.sqrt(d2);
            const force = (1 - d / radius) * 3.2;
            p.vx += (dx / d) * force;
            p.vy += (dy / d) * force;
          }
        }
        p.vx *= 0.82;
        p.vy *= 0.82;
        p.x += p.vx;
        p.y += p.vy;
        if (Math.abs(p.vx) + Math.abs(p.vy) > 0.08 || Math.abs(p.hx - p.x) + Math.abs(p.hy - p.y) > 0.6) moving += 1;
      }
      draw();
      settledFrames = moving === 0 ? settledFrames + 1 : 0;
      if (!pointer.active && settledFrames > 8) {
        window.clearTimeout(formTimer);
        formTimer = window.setTimeout(() => setFormed(true), 120);
        return; // stop until something stirs it again
      }
      frame = window.requestAnimationFrame(step);
    };

    const wake = () => {
      settledFrames = 0;
      window.clearTimeout(formTimer);
      setFormed(false);
      if (!frame) frame = window.requestAnimationFrame(step);
    };

    const setup = () => {
      const box = figure.getBoundingClientRect();
      width = box.width;
      height = box.height;
      if (!width || !height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = buildParticles(img, width, height);
      if (!particles.length) {
        setFormed(true);
        return;
      }
      if (started) {
        // after a resize, jump straight to the finished photo
        particles.forEach((p) => {
          p.x = p.hx;
          p.y = p.hy;
        });
        draw();
        setFormed(true);
      } else {
        draw();
      }
    };

    const start = () => {
      if (started || disposed) return;
      started = true;
      wake();
    };

    const ready = () => {
      if (disposed) return;
      setup();
      if (!particles.length) return;
      if (!("IntersectionObserver" in window)) {
        start();
        return;
      }
      const io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            start();
            io.disconnect();
          }
        },
        { threshold: 0.35 }
      );
      io.observe(figure);
      cleanupObserver = () => io.disconnect();
    };

    figure.classList.add("is-particles");
    if (img.complete && img.naturalWidth) ready();
    else img.addEventListener("load", ready, { once: true });

    const local = (e) => {
      const box = figure.getBoundingClientRect();
      return { x: e.clientX - box.left, y: e.clientY - box.top };
    };
    const onMove = (e) => {
      if (!started) return;
      const pos = local(e);
      pointer.x = pos.x;
      pointer.y = pos.y;
      pointer.active = true;
      wake();
    };
    const onLeave = () => {
      pointer.active = false;
      if (started) wake();
    };
    const onClick = (e) => {
      if (!started) return;
      const pos = local(e);
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        const dx = p.x - pos.x;
        const dy = p.y - pos.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        const kick = 14 + Math.random() * 18;
        p.vx += (dx / d) * kick;
        p.vy += (dy / d) * kick;
      }
      wake();
    };
    if (fine) {
      figure.addEventListener("pointermove", onMove);
      figure.addEventListener("pointerleave", onLeave);
    }
    figure.addEventListener("click", onClick);

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(setup, 200);
    };
    window.addEventListener("resize", onResize);

    return () => {
      disposed = true;
      cleanupObserver();
      img.removeEventListener("load", ready);
      if (frame) window.cancelAnimationFrame(frame);
      window.clearTimeout(formTimer);
      window.clearTimeout(resizeTimer);
      figure.removeEventListener("pointermove", onMove);
      figure.removeEventListener("pointerleave", onLeave);
      figure.removeEventListener("click", onClick);
      window.removeEventListener("resize", onResize);
      figure.classList.remove("is-particles", "is-formed");
    };
  }, []);

  return (
    <figure ref={figureRef} className="about__photo reveal">
      <img ref={imgRef} src={src} alt={alt} />
      <canvas ref={canvasRef} className="about__particles" aria-hidden="true" />
    </figure>
  );
}
