// The page background as a journey: a wide landscape of layered silhouettes
// that slides sideways as you scroll down through the sections, past the
// places in Darren's career. It is drawn on a 2D canvas, in a quiet style:
// flat shapes that fade into haze with distance, soft light from a low sun,
// lit windows that glow, reflections in the water and a light grade on top.
//
// The world is measured in screen heights (1 = the height of the window), so
// it looks the same on any screen. Layers further away slide more slowly.
// Along the way:
//   dawn shore -> city (Toppan) -> container port (PSA) -> open sea
//   -> campus at night (DigiPen) -> coast with a lighthouse (contact)

export const WORLD_LENGTH = 19.5;
const HORIZON = 0.6; // share of the height where sea and sky meet
const GROUND = 0.88; // top of the path in the foreground

// layers from far to near: how fast each slides (parallax) and how much haze
// is left in its colour (1 = all haze, 0 = full silhouette)
const LAYERS = [
  { p: 0.12, haze: 0.78, base: HORIZON - 0.005 },
  { p: 0.3, haze: 0.6, base: HORIZON },
  { p: 0.55, haze: 0.38, base: HORIZON + 0.035 },
  { p: 0.8, haze: 0.2, base: HORIZON + 0.13 },
  { p: 1, haze: 0, base: GROUND },
];

// the places, in world units (screen heights)
export const ZONES = [
  { name: "dawn", from: 0, to: 3.2 },
  { name: "city", from: 3.2, to: 7.2 },
  { name: "port", from: 7.2, to: 10.8 },
  { name: "sea", from: 10.8, to: 12.8 },
  { name: "campus", from: 12.8, to: 16.2 },
  { name: "coast", from: 16.2, to: WORLD_LENGTH },
];

// the light along the way, one day from sunrise to night. sun: where the sun
// (or later the moon) sits on screen, as a share of width and height; ink: the
// colour of the nearest silhouettes; night: how much the windows and stars
// show; water: how much sea
const STOPS = [
  { x: 0, top: "#26304f", horizon: "#f0a57e", fog: "#9a7b8c", ink: "#151826", sun: [0.8, 0.57], sunColor: "#ffd2a8", sunSize: 0.05, night: 0.2, water: 0.6, warm: "#ffd29a" },
  { x: 2.6, top: "#3f5d86", horizon: "#e6c3a6", fog: "#8a97ad", ink: "#1f2638", sun: [0.76, 0.34], sunColor: "#fff1d6", sunSize: 0.04, night: 0, water: 0, warm: "#ffd29a" },
  { x: 5.5, top: "#466c99", horizon: "#c9d3da", fog: "#8fa1b4", ink: "#222a3c", sun: [0.62, 0.13], sunColor: "#fffbea", sunSize: 0.035, night: 0, water: 0, warm: "#ffd29a" },
  { x: 8.9, top: "#4a5f8a", horizon: "#e9b37c", fog: "#a98b7b", ink: "#1f2030", sun: [0.76, 0.36], sunColor: "#ffd9a0", sunSize: 0.045, night: 0.1, water: 1, warm: "#ffc777" },
  { x: 11.7, top: "#2f2b56", horizon: "#f06a3c", fog: "#8a4e57", ink: "#170f1c", sun: [0.66, 0.585], sunColor: "#ff9a5c", sunSize: 0.06, night: 0.35, water: 1, warm: "#ffbd6e" },
  { x: 14.4, top: "#191c42", horizon: "#6a548c", fog: "#3c3561", ink: "#0d0d1c", sun: [0.24, 0.22], sunColor: "#e8e4ff", sunSize: 0.016, night: 0.85, water: 0, warm: "#ffd9a0" },
  { x: 17.6, top: "#060a16", horizon: "#1e3150", fog: "#26364d", ink: "#05070e", sun: [0.3, 0.18], sunColor: "#eef2ff", sunSize: 0.02, night: 1, water: 1, warm: "#ffe2a8" },
  { x: WORLD_LENGTH, top: "#060a16", horizon: "#1e3150", fog: "#26364d", ink: "#05070e", sun: [0.3, 0.18], sunColor: "#eef2ff", sunSize: 0.02, night: 1, water: 1, warm: "#ffe2a8" },
];

/* colour helpers ---------------------------------------------------------- */

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c, a = 1) => `rgba(${c[0] | 0}, ${c[1] | 0}, ${c[2] | 0}, ${a})`;
const STOP_COLORS = STOPS.map((s) => ({
  ...s,
  top: hex(s.top),
  horizon: hex(s.horizon),
  fog: hex(s.fog),
  sunColor: hex(s.sunColor),
  warm: hex(s.warm),
  ink: hex(s.ink),
}));

// the light at a point along the world, blended between the stops
function lightAt(x) {
  let i = 0;
  while (i < STOP_COLORS.length - 2 && x > STOP_COLORS[i + 1].x) i += 1;
  const a = STOP_COLORS[i];
  const b = STOP_COLORS[i + 1];
  const t = Math.min(1, Math.max(0, (x - a.x) / (b.x - a.x)));
  const e = t * t * (3 - 2 * t);
  const num = (k) => a[k] + (b[k] - a[k]) * e;
  return {
    top: mix(a.top, b.top, e),
    horizon: mix(a.horizon, b.horizon, e),
    fog: mix(a.fog, b.fog, e),
    sunColor: mix(a.sunColor, b.sunColor, e),
    warm: mix(a.warm, b.warm, e),
    ink: mix(a.ink, b.ink, e),
    sun: [a.sun[0] + (b.sun[0] - a.sun[0]) * e, a.sun[1] + (b.sun[1] - a.sun[1]) * e],
    sunSize: num("sunSize"),
    night: num("night"),
    water: num("water"),
  };
}

/* the landscape, made once ----------------------------------------------- */

function random(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// fills a stretch of one layer with things, spaced out across it
function scatter(items, rnd, from, to, gapMin, gapMax, make) {
  let x = from + rnd() * gapMax;
  while (x < to) {
    const item = make(x, rnd);
    if (item) items.push(item);
    x += gapMin + rnd() * (gapMax - gapMin);
  }
}

function windows(rnd, cols, rows, chance) {
  const lit = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) if (rnd() < chance) lit.push(c, r);
  }
  return lit;
}

function buildWorld() {
  const layers = LAYERS.map(() => []);
  ZONES.forEach((zone, zi) => {
    const rnd = random(1000 + zi * 97);
    LAYERS.forEach((layer, li) => {
      const a = zone.from * layer.p;
      const b = zone.to * layer.p;
      const items = layers[li];
      const z = zone.name;
      if (li === 0) return; // the far hills are one long ridge, drawn apart
      if (li === 1) {
        if (z === "dawn") scatter(items, rnd, a + 0.25, b, 0.012, 0.035, (x, r) => ({ type: "tower", x, w: 0.012 + r() * 0.02, h: 0.03 + r() * r() * 0.09, lit: [] }));
        if (z === "city") scatter(items, rnd, a, b, 0.01, 0.03, (x, r) => ({ type: "tower", x, w: 0.018 + r() * 0.03, h: 0.06 + r() * r() * 0.22, spire: r() < 0.2, lit: [] }));
        if (z === "port" || z === "sea" || z === "coast") scatter(items, rnd, a, b, 0.08, 0.22, (x, r) => ({ type: "ship", x, w: 0.08 + r() * 0.08, h: 0.012 + r() * 0.01 }));
        if (z === "port") scatter(items, rnd, a, b, 0.04, 0.09, (x, r) => ({ type: "crane", x, h: 0.07 + r() * 0.03, w: 0.03, lit: false }));
        if (z === "campus") scatter(items, rnd, a, b, 0.05, 0.12, (x, r) => ({ type: "building", x, w: 0.05 + r() * 0.06, h: 0.02 + r() * 0.02, lit: windows(r, 6, 2, 0.4) }));
        if (z === "coast") items.push({ type: "headland", x: a + (b - a) * 0.55, w: 0.5, h: 0.06 });
      }
      if (li === 2) {
        if (z === "dawn") scatter(items, rnd, a, b, 0.03, 0.09, (x, r) => ({ type: "tree", x, s: 0.03 + r() * 0.03 }));
        if (z === "city") scatter(items, rnd, a, b, 0.012, 0.05, (x, r) => ({ type: "tower", x, w: 0.04 + r() * 0.05, h: 0.12 + r() * r() * 0.3, spire: r() < 0.15, lit: windows(r, 5, 14, 0.18) }));
        if (z === "port") {
          scatter(items, rnd, a, b, 0.14, 0.24, (x, r) => ({ type: "crane", x, h: 0.16 + r() * 0.05, w: 0.07, lit: true }));
          scatter(items, rnd, a, b, 0.05, 0.12, (x, r) => ({ type: "containers", x, w: 0.06 + r() * 0.08, rows: 2 + Math.floor(r() * 3), seed: Math.floor(r() * 1e6) }));
        }
        if (z === "sea") items.push({ type: "ship", x: a + (b - a) * 0.45, w: 0.42, h: 0.05, big: true });
        if (z === "campus") {
          scatter(items, rnd, a, b, 0.16, 0.26, (x, r) => ({ type: "building", x, w: 0.18 + r() * 0.14, h: 0.08 + r() * 0.07, lit: windows(r, 10, 3, 0.5), dome: r() < 0.35 }));
          scatter(items, rnd, a, b, 0.12, 0.25, (x, r) => ({ type: "tree", x, s: 0.035 + r() * 0.025 }));
        }
        if (z === "coast") items.push({ type: "lighthouse", x: a + (b - a) * 0.5, h: 0.2 });
      }
      if (li === 3) {
        if (z === "dawn") scatter(items, rnd, a, b, 0.05, 0.12, (x, r) => ({ type: "tree", x, s: 0.06 + r() * 0.05 }));
        if (z === "city") scatter(items, rnd, a, b, 0.12, 0.3, (x, r) => ({ type: "tower", x, w: 0.07 + r() * 0.06, h: 0.16 + r() * 0.22, lit: windows(r, 7, 24, 0.14) }));
        if (z === "port") scatter(items, rnd, a, b, 0.09, 0.2, (x, r) => ({ type: "containers", x, w: 0.12 + r() * 0.14, rows: 3 + Math.floor(r() * 3), seed: Math.floor(r() * 1e6) }));
        if (z === "sea" || z === "coast") scatter(items, rnd, a, b, 0.3, 0.6, (x) => ({ type: "rock", x, w: 0.08, h: 0.03 }));
        if (z === "campus") scatter(items, rnd, a, b, 0.25, 0.5, (x, r) => ({ type: "tree", x, s: 0.06 + r() * 0.04 }));
      }
      if (li === 4) {
        scatter(items, rnd, a, b, 0.35, 0.6, (x) => ({ type: "lamp", x, h: 0.16 }));
        if (z === "city" || z === "port") scatter(items, rnd, a, b, 0.06, 0.06, (x) => ({ type: "post", x }));
        if (z === "dawn" || z === "campus" || z === "coast") scatter(items, rnd, a, b, 0.02, 0.06, (x, r) => ({ type: "grass", x, h: 0.015 + r() * 0.02 }));
      }
    });
  });
  // stars, fixed to the sky
  const rnd = random(7);
  const stars = [];
  for (let i = 0; i < 140; i += 1) stars.push([rnd() * 3, rnd() * HORIZON * 0.85, 0.3 + rnd() * 0.7, rnd() * 6.28]);
  return { layers, stars };
}

// height of the far hills at a point, smooth and varied
function ridge(x) {
  return (
    0.035 * Math.sin(x * 2.1) +
    0.022 * Math.sin(x * 5.3 + 1.3) +
    0.012 * Math.sin(x * 13.7 + 0.4) +
    0.05
  );
}

/* drawing ----------------------------------------------------------------- */

function glowSprite(doc) {
  const c = doc.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,0.9)");
  grad.addColorStop(0.25, "rgba(255,255,255,0.35)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return c;
}

function grainTile(doc) {
  const c = doc.createElement("canvas");
  c.width = 96;
  c.height = 96;
  const g = c.getContext("2d");
  const img = g.createImageData(96, 96);
  const rnd = random(3);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = rnd() * 255;
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

export function createJourney(canvas, options = {}) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const doc = options.document || document;
  const world = buildWorld();
  const glow = glowSprite(doc);
  const grain = grainTile(doc);
  const mascot = options.mascot || null; // { image, cell } sprite sheet
  let width = 1;
  let height = 1;
  let ratio = 1;
  let grainPattern = null;

  const resize = (cssW, cssH, dpr) => {
    ratio = Math.min(dpr || 1, options.maxDpr || 1.5);
    width = cssW;
    height = cssH;
    canvas.width = Math.round(cssW * ratio);
    canvas.height = Math.round(cssH * ratio);
    grainPattern = ctx.createPattern(grain, "repeat");
  };

  const H = () => height;
  const sx = (layerX, p, camX) => (layerX - camX * p) * H() + width * 0.5;

  // a lit window, with a soft glow on the brighter ones
  const light = (x, y, w, h, color, a, glowSize) => {
    ctx.fillStyle = css(color, a);
    ctx.fillRect(x, y, w, h);
    if (glowSize) {
      ctx.globalAlpha = a * 0.5;
      ctx.drawImage(glow, x + w / 2 - glowSize / 2, y + h / 2 - glowSize / 2, glowSize, glowSize);
      ctx.globalAlpha = 1;
    }
  };

  const drawItem = (it, x, base, col, L, li) => {
    const s = H();
    const nightA = L.night;
    ctx.fillStyle = col;
    switch (it.type) {
      case "tower": {
        const w = it.w * s;
        const h = it.h * s;
        ctx.fillRect(x - w / 2, base - h, w, h);
        if (it.spire) ctx.fillRect(x - w * 0.06, base - h - h * 0.18, w * 0.12, h * 0.18);
        if (it.lit.length && nightA > 0.05) {
          const cols = 5 + (li === 3 ? 2 : 0);
          const rows = li === 3 ? 24 : 14;
          const cw = (w * 0.8) / cols;
          const rh = (h * 0.85) / rows;
          ctx.globalCompositeOperation = "lighter";
          for (let k = 0; k < it.lit.length; k += 2) {
            const wx = x - w * 0.4 + it.lit[k] * cw + cw * 0.25;
            const wy = base - h + h * 0.08 + it.lit[k + 1] * rh + rh * 0.25;
            light(wx, wy, cw * 0.5, rh * 0.45, L.warm, 0.55 * nightA * (1 - LAYERS[li].haze * 0.6), 0);
          }
          ctx.globalCompositeOperation = "source-over";
        }
        break;
      }
      case "crane": {
        const h = it.h * s;
        const w = it.w * s;
        const leg = Math.max(1.5, w * 0.06);
        ctx.fillRect(x - w / 2, base - h * 0.62, leg, h * 0.62);
        ctx.fillRect(x + w / 2 - leg, base - h * 0.62, leg, h * 0.62);
        ctx.fillRect(x - w / 2, base - h * 0.64, w, leg * 1.6);
        ctx.fillRect(x - w * 0.15, base - h, w * 0.3, h * 0.38);
        // the boom reaching out over the water, and its back stay
        ctx.fillRect(x - w * 1.4, base - h * 0.74, w * 2.6, leg * 1.3);
        ctx.beginPath();
        ctx.moveTo(x, base - h);
        ctx.lineTo(x - w * 1.3, base - h * 0.74);
        ctx.lineTo(x - w * 1.3, base - h * 0.72);
        ctx.lineTo(x, base - h * 0.97);
        ctx.fill();
        if (it.lit && nightA > 0.1) {
          ctx.globalCompositeOperation = "lighter";
          light(x - 1, base - h - 3, 2, 2, [255, 90, 70], 0.9 * nightA, s * 0.03);
          light(x - w * 1.35, base - h * 0.74, 2, 2, [255, 200, 120], 0.8 * nightA, s * 0.025);
          ctx.globalCompositeOperation = "source-over";
        }
        break;
      }
      case "containers": {
        const w = it.w * s;
        const ch = s * (li === 3 ? 0.03 : 0.018);
        const rnd = random(it.seed);
        for (let r = 0; r < it.rows; r += 1) {
          const n = Math.max(1, Math.floor((w / (ch * 2.2)) * (1 - r * 0.12)));
          const cw = w / n;
          for (let c = 0; c < n; c += 1) {
            if (r > 0 && rnd() < 0.25) continue;
            // a faint tint per box, barely seen through the haze
            const tint = [[120, 60, 50], [50, 80, 110], [90, 100, 70], [130, 110, 70]][Math.floor(rnd() * 4)];
            ctx.fillStyle = col;
            ctx.fillRect(x - w / 2 + c * cw + 1, base - (r + 1) * ch, cw - 2, ch - 1);
            ctx.fillStyle = css(tint, 0.12 * (1 - LAYERS[li].haze));
            ctx.fillRect(x - w / 2 + c * cw + 1, base - (r + 1) * ch, cw - 2, ch - 1);
          }
        }
        break;
      }
      case "ship": {
        const w = it.w * s;
        const h = it.h * s;
        ctx.beginPath();
        ctx.moveTo(x - w / 2, base - h);
        ctx.lineTo(x + w / 2, base - h);
        ctx.lineTo(x + w * 0.44, base);
        ctx.lineTo(x - w * 0.47, base);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(x + w * 0.22, base - h * 2.6, w * 0.14, h * 1.6);
        if (it.big) {
          // a deck of containers
          for (let k = 0; k < 9; k += 1) ctx.fillRect(x - w * 0.42 + k * w * 0.068, base - h * (1.6 + ((k * 7) % 3) * 0.25), w * 0.062, h * (0.6 + ((k * 7) % 3) * 0.25));
        }
        if (nightA > 0.2) {
          ctx.globalCompositeOperation = "lighter";
          light(x + w * 0.28, base - h * 2.3, 2, 2, L.warm, 0.8 * nightA, it.big ? s * 0.03 : s * 0.015);
          if (it.big) for (let k = 0; k < 5; k += 1) light(x + w * 0.24 + k * w * 0.02, base - h * 1.6, 2, 1.5, L.warm, 0.6 * nightA, 0);
          ctx.globalCompositeOperation = "source-over";
        }
        break;
      }
      case "building": {
        const w = it.w * s;
        const h = it.h * s;
        ctx.fillRect(x - w / 2, base - h, w, h);
        ctx.fillRect(x - w * 0.52, base - h - 2, w * 1.04, 3);
        if (it.dome) {
          ctx.beginPath();
          ctx.arc(x + w * 0.25, base - h, h * 0.45, Math.PI, 0);
          ctx.fill();
        }
        if (nightA > 0.1) {
          ctx.globalCompositeOperation = "lighter";
          const cw = (w * 0.9) / 10;
          for (let k = 0; k < it.lit.length; k += 2) {
            light(x - w * 0.45 + it.lit[k] * cw + 1, base - h + h * 0.2 + it.lit[k + 1] * h * 0.25, cw - 2, h * 0.12, L.warm, 0.5 * nightA * (1 - LAYERS[li].haze * 0.5), 0);
          }
          ctx.globalCompositeOperation = "source-over";
        }
        break;
      }
      case "tree": {
        const r = it.s * s;
        ctx.fillRect(x - r * 0.06, base - r * 0.9, r * 0.12, r * 0.9);
        ctx.beginPath();
        ctx.ellipse(x, base - r * 1.2, r * 0.55, r * 0.6, 0, 0, Math.PI * 2);
        ctx.ellipse(x - r * 0.35, base - r * 0.85, r * 0.4, r * 0.35, 0, 0, Math.PI * 2);
        ctx.ellipse(x + r * 0.38, base - r * 0.9, r * 0.42, r * 0.38, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case "headland": {
        const w = it.w * s;
        const h = it.h * s;
        ctx.beginPath();
        ctx.moveTo(x - w / 2, base);
        ctx.bezierCurveTo(x - w * 0.3, base - h * 0.2, x - w * 0.1, base - h, x + w * 0.1, base - h);
        ctx.bezierCurveTo(x + w * 0.3, base - h, x + w * 0.35, base - h * 0.4, x + w / 2, base);
        ctx.fill();
        break;
      }
      case "lighthouse": {
        const h = it.h * s;
        // the cliff it stands on
        ctx.beginPath();
        ctx.moveTo(x - h * 1.6, base);
        ctx.lineTo(x - h * 0.9, base - h * 0.35);
        ctx.lineTo(x + h * 0.6, base - h * 0.38);
        ctx.lineTo(x + h * 1.2, base);
        ctx.fill();
        const top = base - h * 0.37;
        ctx.beginPath();
        ctx.moveTo(x - h * 0.09, top);
        ctx.lineTo(x - h * 0.06, top - h * 0.6);
        ctx.lineTo(x + h * 0.06, top - h * 0.6);
        ctx.lineTo(x + h * 0.09, top);
        ctx.fill();
        ctx.fillRect(x - h * 0.08, top - h * 0.66, h * 0.16, h * 0.03);
        ctx.fillRect(x - h * 0.05, top - h * 0.74, h * 0.1, h * 0.08);
        it.lamp = [x, top - h * 0.7];
        break;
      }
      case "rock": {
        const w = it.w * s;
        const h = it.h * s;
        ctx.beginPath();
        ctx.moveTo(x - w / 2, base);
        ctx.quadraticCurveTo(x - w * 0.2, base - h * 1.2, x + w * 0.1, base - h);
        ctx.quadraticCurveTo(x + w * 0.4, base - h * 0.6, x + w / 2, base);
        ctx.fill();
        break;
      }
      case "lamp": {
        const h = it.h * s;
        ctx.fillRect(x - 1.5, base - h, 3, h);
        ctx.fillRect(x - 1.5, base - h, h * 0.12, 3);
        if (nightA > 0.15) {
          ctx.globalCompositeOperation = "lighter";
          light(x + h * 0.1 - 2, base - h + 3, 4, 3, L.warm, 0.9 * nightA, s * 0.09);
          ctx.globalCompositeOperation = "source-over";
        }
        break;
      }
      case "post":
        ctx.fillRect(x - 1, base - s * 0.035, 2, s * 0.035);
        ctx.fillRect(x - s * 0.03, base - s * 0.034, s * 0.06, 1.5);
        break;
      case "grass":
        ctx.beginPath();
        ctx.moveTo(x - 2, base);
        ctx.lineTo(x - 0.5, base - it.h * s);
        ctx.lineTo(x + 1, base);
        ctx.lineTo(x + 3, base - it.h * s * 0.7);
        ctx.lineTo(x + 4, base);
        ctx.fill();
        break;
      default:
    }
  };

  // the far hills: one long ridge across the whole world
  const drawRidge = (camX, col, base) => {
    const s = H();
    const p = LAYERS[0].p;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, base);
    for (let px = 0; px <= width + 8; px += 8) {
      const lx = (px - width * 0.5) / s + camX * p;
      ctx.lineTo(px, base - ridge(lx * 3) * s);
    }
    ctx.lineTo(width, base);
    ctx.closePath();
    ctx.fill();
  };

  // a soft band of haze lying over the land at a height
  const haze = (y, depth, color, a) => {
    const g = ctx.createLinearGradient(0, y - depth, 0, y + depth * 0.4);
    g.addColorStop(0, css(color, 0));
    g.addColorStop(0.7, css(color, a));
    g.addColorStop(1, css(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, y - depth, width, depth * 1.4);
  };

  const visible = (items, p, camX, pad) => {
    const half = width / (2 * H()) + pad;
    const c = camX * p;
    return items.filter((it) => it.x > c - half && it.x < c + half);
  };

  const render = (state) => {
    const { camX, time, mascotState } = state;
    const s = H();
    const L = lightAt(camX);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const horizonY = HORIZON * s;

    // sky
    const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
    sky.addColorStop(0, css(L.top));
    sky.addColorStop(0.7, css(mix(L.top, L.horizon, 0.55)));
    sky.addColorStop(1, css(L.horizon));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, horizonY + 2);

    // stars
    if (L.night > 0.3) {
      const a = (L.night - 0.3) / 0.7;
      world.stars.forEach(([x, y, b, ph]) => {
        const px = ((((x - camX * 0.02) % 3) + 3) % 3) / 3 * width * 1.0;
        const tw = 0.7 + 0.3 * Math.sin(time * 1.3 + ph);
        ctx.fillStyle = `rgba(235, 238, 255, ${(a * b * tw * (1 - y / horizonY * 0.9)).toFixed(3)})`;
        ctx.fillRect(px, y * s, b > 0.8 ? 1.6 : 1, b > 0.8 ? 1.6 : 1);
      });
    }

    // the sun or moon, its glow and its shafts of light
    const sunX = L.sun[0] * width;
    const sunY = L.sun[1] * s;
    const sr = L.sunSize * s;
    const halo = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, sr * 14);
    halo.addColorStop(0, css(L.sunColor, 0.5));
    halo.addColorStop(0.2, css(L.sunColor, 0.14));
    halo.addColorStop(1, css(L.sunColor, 0));
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, width, horizonY + 4);
    ctx.fillStyle = css(mix(L.sunColor, [255, 255, 255], 0.35), 0.95);
    ctx.beginPath();
    ctx.arc(sunX, sunY, sr, 0, Math.PI * 2);
    ctx.fill();

    // hills and land, far to near, each layer hazier the further it is
    for (let li = 0; li < LAYERS.length; li += 1) {
      const layer = LAYERS[li];
      const col = css(mix(L.ink, L.fog, layer.haze));
      const base = layer.base * s;
      if (li === 0) {
        drawRidge(camX, col, base);
        haze(base, s * 0.08, L.fog, 0.5);
        // flat land from the horizon to the near shore, hazy with distance
        const land = ctx.createLinearGradient(0, horizonY, 0, LAYERS[3].base * s);
        land.addColorStop(0, css(mix(L.ink, L.fog, 0.55)));
        land.addColorStop(1, css(mix(L.ink, L.fog, 0.25)));
        ctx.fillStyle = land;
        ctx.fillRect(0, horizonY, width, LAYERS[3].base * s - horizonY + 1);
        // water from the horizon to the shore, where there is sea
        if (L.water > 0.02) drawWater(camX, L, horizonY, time);
        continue;
      }
      if (li === 3) {
        // the land between the water and the path
        ctx.fillStyle = css(mix(L.ink, L.fog, 0.14));
        ctx.fillRect(0, base, width, GROUND * s - base + 1);
        ctx.fillStyle = css(mix(L.ink, L.horizon, 0.25), 0.6);
        ctx.fillRect(0, base, width, 1);
      }
      if (li === 4) {
        // the path in front
        ctx.fillStyle = css(mix(L.ink, [0, 0, 0], 0.35));
        ctx.fillRect(0, base, width, s - base + 2);
        ctx.fillStyle = css(mix(L.ink, L.horizon, 0.18));
        ctx.fillRect(0, base, width, 1.5);
      }
      const items = visible(world.layers[li], layer.p, camX, 0.6);
      items.forEach((it) => drawItem(it, sx(it.x, layer.p, camX), base, col, L, li));
      if (li === 2) {
        // the lighthouse's turning beam, through the haze
        items.forEach((it) => {
          if (it.type === "lighthouse" && it.lamp) drawBeam(it.lamp, L, time, s);
        });
      }
      if (li < 3) haze(base, s * 0.05 * (3 - li), L.fog, 0.35 - li * 0.08);
      if (li === 3 && mascotState) drawMascot(mascotState, L, time);
    }

    // shafts of light from the sun over the scene
    drawRays(sunX, sunY, L, time, s);

    // grade: a cool cast in the shadows, a vignette and fine grain
    ctx.globalCompositeOperation = "soft-light";
    ctx.fillStyle = "rgba(40, 70, 110, 0.35)";
    ctx.fillRect(0, 0, width, s);
    ctx.globalCompositeOperation = "source-over";
    const vig = ctx.createRadialGradient(width / 2, s * 0.45, s * 0.2, width / 2, s * 0.5, Math.max(width, s) * 0.85);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(0,0,0,0.55)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, s);
    if (grainPattern) {
      ctx.globalAlpha = 0.035;
      ctx.fillStyle = grainPattern;
      ctx.fillRect(0, 0, width, s);
      ctx.globalAlpha = 1;
    }
  };

  // the sea: sky colours, darker, with the far land mirrored in it
  const drawWater = (camX, L, horizonY, time) => {
    const s = H();
    const shore = LAYERS[3].base * s;
    ctx.globalAlpha = Math.min(1, L.water);
    const g = ctx.createLinearGradient(0, horizonY, 0, shore);
    g.addColorStop(0, css(mix(L.horizon, L.ink, 0.35)));
    g.addColorStop(1, css(mix(L.top, L.ink, 0.6)));
    ctx.fillStyle = g;
    ctx.fillRect(0, horizonY, width, shore - horizonY + 2);
    // the sun's path on the water
    const sunX = L.sun[0] * width;
    const path = ctx.createLinearGradient(0, horizonY, 0, shore);
    path.addColorStop(0, css(L.sunColor, 0.35));
    path.addColorStop(1, css(L.sunColor, 0));
    ctx.fillStyle = path;
    for (let y = horizonY; y < shore; y += 3) {
      const k = (y - horizonY) / (shore - horizonY);
      const w = s * (0.02 + k * 0.12) * (0.6 + 0.4 * Math.sin(y * 0.9 + time * 2));
      ctx.fillRect(sunX - w / 2 + Math.sin(y * 0.3 + time) * 4, y, w, 1.2);
    }
    // the land across the water, upside down and faint
    ctx.save();
    ctx.translate(0, horizonY * 2);
    ctx.scale(1, -1);
    ctx.globalAlpha = Math.min(1, L.water) * 0.22;
    [1, 2].forEach((li) => {
      const layer = LAYERS[li];
      const col = css(mix(L.ink, L.fog, layer.haze * 0.8));
      visible(world.layers[li], layer.p, camX, 0.6).forEach((it) => {
        if (it.type === "lighthouse") return;
        drawItem(it, sx(it.x, layer.p, camX), horizonY, col, { ...L, night: L.night * 0.6 }, li);
      });
    });
    ctx.restore();
    // ripples
    ctx.globalAlpha = Math.min(1, L.water) * 0.25;
    ctx.fillStyle = css(L.horizon, 0.5);
    for (let y = horizonY + 4; y < shore; y += 6) {
      const k = (y - horizonY) / (shore - horizonY);
      for (let x = ((time * 8 * (1 + k)) % 40) - 40; x < width; x += 40 + k * 30) {
        ctx.fillRect(x + Math.sin(y) * 20, y, 6 + k * 18, 1);
      }
    }
    ctx.globalAlpha = 1;
  };

  // crepuscular rays: shafts fanning up and out from a low sun, in the sky only
  const drawRays = (x, y, L, time, s) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, HORIZON * s);
    ctx.clip();
    ctx.globalCompositeOperation = "lighter";
    // a few soft, uneven shafts, so it reads as light through haze rather than a sunburst
    const ANGLES = [-2.75, -2.3, -1.95, -1.42, -1.05, -0.62, -0.3];
    for (let i = 0; i < ANGLES.length; i += 1) {
      const ang = ANGLES[i] + Math.sin(time * 0.12 + i * 1.3) * 0.04;
      const len = s * (0.6 + ((i * 37) % 10) / 14);
      const spread = 0.06 + ((i * 53) % 7) / 90;
      const g = ctx.createRadialGradient(x, y, 0, x, y, len);
      const a = (0.022 + 0.014 * Math.sin(time * 0.35 + i * 2.1)) * (1 - L.night * 0.7);
      g.addColorStop(0, css(L.sunColor, a));
      g.addColorStop(1, css(L.sunColor, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.arc(x, y, len, ang - spread, ang + spread);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  };

  const drawBeam = (lamp, L, time, s) => {
    const [x, y] = lamp;
    const ang = time * 0.9;
    const dir = Math.cos(ang); // swings left and right as it turns
    const len = s * 1.4 * Math.abs(dir) + s * 0.1;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(x, y, 0, x, y, len);
    g.addColorStop(0, css(L.warm, 0.35));
    g.addColorStop(1, css(L.warm, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    const base = dir > 0 ? 0 : Math.PI;
    ctx.moveTo(x, y);
    ctx.arc(x, y, len, base - 0.06, base + 0.06);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 0.8;
    ctx.drawImage(glow, x - s * 0.05, y - s * 0.05, s * 0.1, s * 0.1);
    ctx.restore();
  };

  // the mascot walking along the path: a dark figure with a rim of light and a glowing antenna
  const tint = doc.createElement("canvas");
  const drawMascot = (m, L, time) => {
    if (!mascot) return;
    const s = H();
    const d = s * 0.085;
    const x = m.x;
    const hop = m.jump > 0 ? Math.sin(Math.PI * m.jump) * d * 0.8 : 0;
    const walk = m.moving ? Math.abs(Math.sin(time * 9)) * d * 0.08 : Math.sin(time * 1.6) * d * 0.03;
    const y = GROUND * s - d * 0.52 - hop - walk;
    const size = Math.ceil(d * 1.6);
    if (tint.width !== size) {
      tint.width = size;
      tint.height = size;
    }
    const t = tint.getContext("2d");
    t.setTransform(1, 0, 0, 1, 0, 0);
    t.globalCompositeOperation = "source-over";
    t.clearRect(0, 0, size, size);
    const c = mascot.cell;
    const who = m.who || 0;
    t.translate(size / 2, size / 2);
    if (m.facing < 0) t.scale(-1, 1);
    t.rotate((m.jump > 0 ? m.jump * Math.PI * 2 : 0) + (m.moving ? 0.08 : 0));
    t.drawImage(mascot.image, who * c, 1 * c, c, c, -d * 0.87, -d * 0.07, d * 0.42, d * 0.42);
    t.drawImage(mascot.image, who * c, 0, c, c, -d / 2, -d / 2, d, d);
    t.drawImage(mascot.image, who * c, 2 * c, c, c, d * 0.45, -d * 0.2 + Math.sin(time * 4) * d * 0.05, d * 0.42, d * 0.42);
    // darken it toward the scene's silhouettes, keeping a little of its colour
    t.setTransform(1, 0, 0, 1, 0, 0);
    t.globalCompositeOperation = "source-atop";
    t.fillStyle = css(mix(L.ink, L.fog, 0.2), 0.62);
    t.fillRect(0, 0, size, size);
    // shadow on the path
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.beginPath();
    ctx.ellipse(x, GROUND * s + 1, d * 0.4 * (1 - hop / (d * 1.6)), d * 0.07, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(tint, x - size / 2, y - size / 2);
    // the antenna's light
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const ax = x + (m.facing < 0 ? -1 : 1) * d * 0.08;
    const ay = y - d * 0.41;
    ctx.globalAlpha = 0.85;
    ctx.drawImage(glow, ax - d * 0.3, ay - d * 0.3, d * 0.6, d * 0.6);
    ctx.restore();
  };

  return { resize, render, lightAt };
}
