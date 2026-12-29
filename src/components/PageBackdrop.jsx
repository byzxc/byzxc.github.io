import React, { useEffect, useRef } from "react";
import { prefersReducedMotion, hasFinePointer } from "../lib/motion";
import { buildMascotSheet } from "../lib/characters";
import { createTextAreas } from "../lib/textAreas";

// A 3D landscape of dots behind the whole page. It fills the lower part of
// the screen, rolls in slow waves, and you glide forward over it as you
// scroll. Cartoon mascots fly across the screen above it, waving, each with a
// shadow on the ground below; one that leaves on one side comes back on the
// other, and scrolling pushes them along a little. Clicking one makes it jump
// and spin. Moving the pointer turns the view a little, and a click on the
// ground sends a wave across it. One still frame for reduced motion.

const COLS = 128; // dots across
const ROWS = 34; // rows into the distance
const NEAR = 8; // depth of the nearest row
const CAM_H = 8.5; // how high the eye sits above the ground
const HORIZON = 0.32; // where the horizon sits, as a share of the screen height
const FPS = 24;
const RIPPLE_SPEED = 11; // ground units a second
const RIPPLE_LIFE = 2.2; // seconds
const MAX_RIPPLES = 4;
// the flying mascots: which one, how far away (z), how high above the
// ground (y), how big, how fast across (units a second, minus for leftward)
// and where along the way each one starts (0 to 1)
const FLOATERS = [
  { who: 0, z: 9, y: 6.2, size: 2.3, speed: 4.2, start: 0.1 },
  { who: 1, z: 14, y: 5, size: 2, speed: -3.4, start: 0.55 },
  { who: 2, z: 19, y: 7.5, size: 2.3, speed: 5, start: 0.3 },
  { who: 3, z: 24, y: 4.6, size: 2, speed: -4.4, start: 0.85 },
  { who: 4, z: 29, y: 8.5, size: 2.2, speed: 3.8, start: 0.65 },
  { who: 5, z: 34, y: 6, size: 2.4, speed: -5.2, start: 0.2 },
];
const JUMP_TIME = 0.9; // seconds
// four colour steps from teal on the left to violet on the right
const TINTS = [0, 1, 2, 3].map((i) => {
  const mix = i / 3;
  return `rgb(${Math.round(94 + 35 * mix)}, ${Math.round(234 - 94 * mix)}, ${Math.round(212 + 36 * mix)})`;
});

export default function PageBackdrop() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !canvas.getContext) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    const still = prefersReducedMotion();
    const fine = hasFinePointer();
    // the view eases toward where the pointer is; 0.5 is the middle
    const view = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    const ripples = [];
    const sx = new Float32Array((COLS + 1) * (ROWS + 1));
    const sy = new Float32Array((COLS + 1) * (ROWS + 1));
    let width = 0;
    let height = 0;
    let focal = 1;
    let frame = 0;
    let last = 0;
    let t = 0;
    let camX = 0;
    let camZ = 0;
    let horizon = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // pick the lens so the nearest row lands on the bottom edge of the screen
      focal = (height * (1 - HORIZON) * NEAR) / CAM_H;
    };

    const ground = (gx, gz) =>
      0.65 * Math.sin(gx * 0.23 + t * 0.5) +
      0.55 * Math.sin(gz * 0.19 - t * 0.38) +
      0.4 * Math.sin((gx + gz) * 0.11 + t * 0.27);

    // where on the ground a point on the screen is, for a click
    const toGround = (px, py) => {
      const below = py - horizon;
      if (below < 4) return null;
      const z = (CAM_H * focal) / below;
      return { gx: ((px - width / 2) * z) / focal + camX, gz: z - NEAR + camZ };
    };

    // the mascots' sprite sheet, drawn once in code
    const sheet = buildMascotSheet(2);
    const jumps = FLOATERS.map(() => -10);
    const hits = [];
    // each mascot fades out while it would cross words or content, and back in over open space
    const shown = FLOATERS.map(() => 0);
    const textAreas = createTextAreas();

    const sprite = (who, row, x, y, d, angle) => {
      const c = sheet.cell;
      ctx.save();
      ctx.translate(x, y);
      if (angle) ctx.rotate(angle);
      ctx.drawImage(sheet.image, who * c, row * c, c, c, -d / 2, -d / 2, d, d);
      ctx.restore();
    };

    const drawFloaters = () => {
      hits.length = 0;
      const placed = FLOATERS.map((f, i) => {
        // fly across, wrapping round just past the edges of the screen
        const z = NEAR - 3 + f.z;
        const span = (width * z) / focal + f.size * 3;
        const along = f.start * span + f.speed * t + Math.sign(f.speed) * window.scrollY * 0.008;
        const gx = camX - span / 2 + (((along % span) + span) % span);
        return { f, i, z, gx };
      });
      placed.sort((a, b) => b.z - a.z);
      placed.forEach(({ f, i, z, gx }) => {
        const jp = Math.min(1, Math.max(0, (t - jumps[i]) / JUMP_TIME));
        const hop = jp < 1 ? Math.sin(Math.PI * jp) * 1.8 : 0;
        const spin = jp < 1 ? jp * Math.PI * 2 : 0;
        const bob = Math.sin(t * 1.1 + i * 1.7) * 0.7;
        const lift = f.y + bob + hop;
        const scale = focal / z;
        const d = f.size * scale;
        const x = width / 2 + (gx - camX) * scale;
        const y = horizon + (CAM_H - lift) * scale;
        if (x < -d * 2 || x > width + d * 2 || y < -d * 2 || y > height + d * 2) return;
        const blocked = textAreas.covers(x - d * 0.95, y - d * 0.7, x + d * 0.95, y + d * 0.6, window.performance.now());
        shown[i] = still ? (blocked ? 0 : 1) : Math.min(1, Math.max(0, shown[i] + (blocked ? -0.12 : 0.05)));
        if (shown[i] < 0.02) return;

        // a shadow on the ground right below, smaller and fainter the higher it floats
        const groundY = ground(gx, z - NEAR + camZ);
        const sy = horizon + (CAM_H - groundY) * scale;
        const away = Math.max(0, lift - groundY);
        ctx.globalAlpha = Math.max(0.15, 0.75 - away * 0.06) * shown[i];
        sprite(0, 3, x, sy, d * Math.max(0.5, 1.1 - away * 0.05), 0);

        ctx.globalAlpha = 0.92 * shown[i];
        // lean into the way it flies
        const tilt = Math.sign(f.speed) * 0.14 + Math.sin(t * 0.9 + i) * 0.06 + spin;
        const hand = d * 0.42;
        const wave = Math.sin(t * 2.6 + i * 2.1);
        // hands float beside the body, one waving
        sprite(f.who, 1, x - d * 0.66, y + d * 0.14 + Math.sin(t * 1.9 + i) * d * 0.05, hand, -0.15 + Math.sin(t * 1.4 + i) * 0.12 + spin);
        sprite(f.who, 0, x, y, d, tilt);
        sprite(f.who, 2, x + d * 0.66, y + d * (0.02 - 0.08 * wave), hand, 0.1 + wave * 0.45 + spin);
        if (shown[i] > 0.5) hits.push({ i, x, y, r: d * 0.6 });
      });
      ctx.globalAlpha = 1;
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      view.x += (view.tx - view.x) * 0.06;
      view.y += (view.ty - view.y) * 0.06;
      camX = (view.x - 0.5) * 6;
      horizon = height * (HORIZON + (view.y - 0.5) * 0.05);
      camZ = window.scrollY * 0.012 + t * 0.35;
      for (let i = ripples.length - 1; i >= 0; i -= 1) {
        if (t - ripples[i].start > RIPPLE_LIFE) ripples.splice(i, 1);
      }

      const firstRow = Math.floor(camZ);
      const firstCol = Math.round(camX) - COLS / 2;
      // work out where every point lands first, so each row can be joined up
      for (let r = 0; r <= ROWS; r += 1) {
        const gz = firstRow + r;
        const z = NEAR + gz - camZ;
        for (let c = 0; c <= COLS; c += 1) {
          const gx = firstCol + c;
          let y = ground(gx, gz);
          for (let i = 0; i < ripples.length; i += 1) {
            const rp = ripples[i];
            const age = t - rp.start;
            const gap = Math.hypot(gx - rp.gx, gz - rp.gz) - age * RIPPLE_SPEED;
            y += Math.exp(-gap * gap * 0.35) * (1 - age / RIPPLE_LIFE) * 1.6;
          }
          const k = r * (COLS + 1) + c;
          sx[k] = width / 2 + ((gx - camX) * focal) / z;
          sy[k] = horizon + ((CAM_H - y) * focal) / z;
        }
      }

      // draw from far to near
      for (let r = ROWS; r >= 0; r -= 1) {
        const z = NEAR + firstRow + r - camZ;
        // fade out toward the horizon, and fade the nearest row in as it arrives
        const depth = 1 - z / (NEAR + ROWS);
        const fog = depth * depth * Math.min(1, z - NEAR + 1);
        if (fog < 0.01) continue;
        const base = r * (COLS + 1);

        // a faint line along each row is what makes it read as ground
        ctx.globalAlpha = fog * 0.12;
        ctx.strokeStyle = TINTS[1];
        ctx.lineWidth = 1;
        ctx.beginPath();
        let started = false;
        for (let c = 0; c <= COLS; c += 1) {
          const x = sx[base + c];
          if (x < -40 || x > width + 40) {
            started = false;
            continue;
          }
          if (started) ctx.lineTo(x, sy[base + c]);
          else ctx.moveTo(x, sy[base + c]);
          started = true;
        }
        ctx.stroke();

        const size = Math.max(1, Math.min(2.6, (focal * 0.045) / z));
        ctx.globalAlpha = Math.min(0.6, fog * 0.42);
        for (let c = 0; c <= COLS; c += 1) {
          const x = sx[base + c];
          const y = sy[base + c];
          if (x < -4 || x > width + 4 || y > height + 4) continue;
          const tint = Math.min(TINTS.length - 1, Math.max(0, Math.floor((x / width) * TINTS.length)));
          ctx.fillStyle = TINTS[tint];
          ctx.fillRect(x - size / 2, y - size / 2, size, size);
        }
      }
      ctx.globalAlpha = 1;
      drawFloaters();
    };

    const loop = (now) => {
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
      view.tx = e.clientX / Math.max(1, width);
      view.ty = e.clientY / Math.max(1, height);
    };
    const onLeave = () => {
      view.tx = 0.5;
      view.ty = 0.5;
    };
    const onDown = (e) => {
      const hit = [...hits].reverse().find((h) => Math.hypot(e.clientX - h.x, e.clientY - h.y) < h.r);
      if (hit) {
        if (t - jumps[hit.i] > JUMP_TIME) jumps[hit.i] = t;
        return;
      }
      const spot = toGround(e.clientX, e.clientY);
      if (!spot) return;
      if (ripples.length >= MAX_RIPPLES) ripples.shift();
      ripples.push({ ...spot, start: t });
    };
    if (fine) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }
    window.addEventListener("pointerdown", onDown, { passive: true });
    frame = window.requestAnimationFrame(loop);

    return () => {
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
