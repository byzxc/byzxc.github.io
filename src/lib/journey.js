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
  { x: 14.4, top: "#262c63", horizon: "#9a84c6", fog: "#5f5c93", ink: "#1d2039", sun: [0.24, 0.22], sunColor: "#eae6ff", sunSize: 0.018, night: 0.72, water: 0, warm: "#ffd9a0" },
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
export function lightAt(x) {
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
        if (z === "city") scatter(items, rnd, a, b, 0.01, 0.03, (x, r) => ({ type: "tower", x, w: 0.018 + r() * 0.03, h: 0.06 + r() * r() * 0.22, spire: r() < 0.2, lit: windows(r, 4, 10, 0.2) }));
        if (z === "port" || z === "sea" || z === "coast") scatter(items, rnd, a, b, 0.08, 0.22, (x, r) => ({ type: "ship", x, w: 0.08 + r() * 0.08, h: 0.012 + r() * 0.01 }));
        if (z === "port") scatter(items, rnd, a, b, 0.04, 0.09, (x, r) => ({ type: "crane", x, h: 0.07 + r() * 0.03, w: 0.03, lit: false }));
        if (z === "campus") scatter(items, rnd, a, b, 0.05, 0.12, (x, r) => ({ type: "building", x, w: 0.05 + r() * 0.06, h: 0.02 + r() * 0.02, lit: windows(r, 6, 2, 0.55) }));
        if (z === "coast") items.push({ type: "headland", x: a + (b - a) * 0.55, w: 0.5, h: 0.06 });
      }
      if (li === 2) {
        if (z === "dawn") scatter(items, rnd, a, b, 0.03, 0.09, (x, r) => ({ type: "tree", x, s: 0.03 + r() * 0.03 }));
        if (z === "city") scatter(items, rnd, a, b, 0.012, 0.05, (x, r) => ({ type: "tower", x, w: 0.04 + r() * 0.05, h: 0.12 + r() * r() * 0.3, spire: r() < 0.15, lit: windows(r, 5, 14, 0.24) }));
        if (z === "port") {
          // the container yard: long blocks of stacked boxes, gantry cranes
          // straddling them, and tall light masts
          scatter(items, rnd, a, b, 0.07, 0.1, (x, r) => ({ type: "containers", x, w: 0.08 + r() * 0.05, rows: 3 + Math.floor(r() * 3), seed: Math.floor(r() * 1e6) }));
          scatter(items, rnd, a, b, 0.2, 0.32, (x, r) => ({ type: "rtg", x, w: 0.11, h: 0.11 + r() * 0.02, seed: r() * 10 }));
          scatter(items, rnd, a, b, 0.45, 0.7, (x) => ({ type: "mast", x, h: 0.22 }));
        }
        if (z === "sea") items.push({ type: "ship", x: a + (b - a) * 0.45, w: 0.42, h: 0.05, big: true });
        if (z === "campus") {
          scatter(items, rnd, a, b, 0.16, 0.26, (x, r) => ({ type: "building", x, w: 0.18 + r() * 0.14, h: 0.08 + r() * 0.07, lit: windows(r, 10, 3, 0.68), dome: r() < 0.35 }));
          scatter(items, rnd, a, b, 0.12, 0.25, (x, r) => ({ type: "tree", x, s: 0.035 + r() * 0.025 }));
        }
        if (z === "coast") items.push({ type: "lighthouse", x: a + (b - a) * 0.5, h: 0.2 });
        if (z === "sea" || z === "coast") scatter(items, rnd, a, b, 0.25, 0.45, (x, r) => ({ type: "buoy", x, green: r() < 0.5 }));
      }
      if (li === 3) {
        if (z === "dawn") scatter(items, rnd, a, b, 0.05, 0.12, (x, r) => ({ type: "tree", x, s: 0.06 + r() * 0.05, palm: r() < 0.22 }));
        if (z === "city") scatter(items, rnd, a, b, 0.12, 0.3, (x, r) => ({ type: "tower", x, w: 0.07 + r() * 0.06, h: 0.16 + r() * 0.22, lit: windows(r, 7, 24, 0.24) }));
        if (z === "port") {
          scatter(items, rnd, a, b, 0.14, 0.2, (x, r) => ({ type: "containers", x, w: 0.14 + r() * 0.08, rows: 3 + Math.floor(r() * 3), seed: Math.floor(r() * 1e6) }));
          scatter(items, rnd, a, b, 0.4, 0.6, (x, r) => ({ type: "rtg", x, w: 0.2, h: 0.2 + r() * 0.03, seed: r() * 10 }));
          scatter(items, rnd, a, b, 0.7, 1.0, (x) => ({ type: "mast", x, h: 0.38 }));
          // prime movers driving between the rows, each on its own stretch
          scatter(items, rnd, a, b, 0.35, 0.55, (x, r) => ({ type: "truck", x, from: x - 0.3, to: x + 0.3, speed: (r() < 0.5 ? -1 : 1) * (0.02 + r() * 0.02), phase: r(), seed: Math.floor(r() * 1e6) }));
        }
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
  // soft clouds drifting across the sky, each a few puffs
  const clouds = [];
  for (let i = 0; i < 9; i += 1) {
    const puffs = [];
    const n = 4 + Math.floor(rnd() * 4);
    for (let k = 0; k < n; k += 1) puffs.push([(k / n - 0.5) * 0.9 + (rnd() - 0.5) * 0.15, (rnd() - 0.5) * 0.25, 0.25 + rnd() * 0.3]);
    clouds.push({ x: rnd(), y: 0.07 + rnd() * 0.3, w: 0.22 + rnd() * 0.35, speed: 0.004 + rnd() * 0.008, puffs });
  }
  // fireflies over the campus lawns at night
  const flies = [];
  for (let i = 0; i < 26; i += 1) flies.push([rnd(), 0.72 + rnd() * 0.14, rnd() * 6.28, 0.5 + rnd()]);
  return { layers, stars, clouds, flies };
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

// shipping container colours: blue, red, green, orange, grey and brown
const BOX_COLORS = [[44, 92, 140], [150, 52, 42], [52, 112, 72], [192, 112, 44], [112, 118, 124], [120, 80, 50]];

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
  const lite = !!options.lite; // phones: fewer clouds and fireflies
  let now = 0; // the time of the frame being drawn, for things that move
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
    facadeCache.clear();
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

  // A lit window after dark: its brightness drifts a little, a soft bloom
  // spreads round it, and now and then a glint sparkles off the glass.
  // seed is a fixed number from 0 to 1 for this window.
  const windowLight = (x, y, w, h, color, a, seed, bloom, glint = bloom) => {
    const drift = 0.8 + 0.2 * Math.sin(now * (0.35 + seed * 0.7) + seed * 40);
    const k = a * drift;
    ctx.fillStyle = css(color, k);
    ctx.fillRect(x, y, w, h);
    const cx = x + w / 2;
    const cy = y + h / 2;
    if (bloom > 0 && (!lite || seed < 0.4)) {
      const g = Math.max(w, h) * (3 + seed * 2);
      ctx.globalAlpha = Math.min(1, k * 0.45 * bloom);
      ctx.drawImage(glow, cx - g / 2, cy - g / 2, g, g);
      ctx.globalAlpha = 1;
    }
    // a few windows catch a brief glint every several seconds
    if (glint > 0 && seed < (lite ? 0.03 : 0.07)) {
      const period = 5 + seed * 60;
      const t = (now / period + seed * 13) % 1;
      if (t < 0.08) {
        const f = Math.sin((t / 0.08) * Math.PI) * glint;
        const len = Math.max(w, h) * (2.2 + seed * 10);
        ctx.strokeStyle = css(mix(color, [255, 255, 255], 0.6), 0.9 * f);
        ctx.lineWidth = Math.max(0.6, h * 0.18);
        ctx.beginPath();
        ctx.moveTo(cx - len, cy);
        ctx.lineTo(cx + len, cy);
        ctx.moveTo(cx, cy - len * 0.7);
        ctx.lineTo(cx, cy + len * 0.7);
        ctx.stroke();
        ctx.globalAlpha = 0.8 * f;
        ctx.drawImage(glow, cx - len, cy - len, len * 2, len * 2);
        ctx.globalAlpha = 1;
      }
    }
  };

  // Towers have real facades: glass curtain walls, strip windows or punched
  // windows in stone, drawn from a small one-window pattern per layer, style
  // and light, so a whole face costs one fill. The sun lights one side, the
  // sky shows in the glass, offices glow a little by day and much more at night.
  const facadeCache = new Map();
  const CELL = [0, 0.0045, 0.0065, 0.0095];
  const cellSize = (li, style) => {
    const h = Math.max(2.5, H() * CELL[li]);
    // style 3: campus halls, with taller floors and wide window bays
    if (style === 3) return [h * 3.4, h * 2.3];
    return [h * (style === 0 ? 1.25 : style === 1 ? 1.7 : 1.1), h];
  };
  const facadePattern = (li, style, L) => {
    const key = `${li}|${style}|${L.ink.map((c) => Math.round(c / 6)).join(",")}|${L.top.map((c) => Math.round(c / 10)).join(",")}`;
    let pat = facadeCache.get(key);
    if (pat) return pat;
    if (facadeCache.size > 80) facadeCache.clear();
    const [cwu, chu] = cellSize(li, style);
    const cw = Math.max(2, Math.round(cwu * ratio));
    const ch = Math.max(2, Math.round(chu * ratio));
    const tile = doc.createElement("canvas");
    tile.width = cw;
    tile.height = ch;
    const t = tile.getContext("2d");
    const haze = LAYERS[li].haze;
    const base = mix(L.ink, L.fog, haze);
    const sky = mix(L.top, L.horizon, 0.45);
    const near = 1 - haze;
    const glass = mix(base, sky, 0.22 * near);
    const dark = mix(base, [0, 0, 0], 0.3 * near);
    const stone = mix(base, mix(L.fog, L.horizon, 0.3), 0.16 * near);
    if (style === 0) {
      t.fillStyle = css(glass);
      t.fillRect(0, 0, cw, ch);
      t.fillStyle = css(dark);
      t.fillRect(cw - Math.max(1, cw * 0.1), 0, Math.max(1, cw * 0.1), ch); // mullion
      t.fillRect(0, ch - Math.max(1, ch * 0.2), cw, Math.max(1, ch * 0.2)); // floor slab
    } else if (style === 1) {
      t.fillStyle = css(stone);
      t.fillRect(0, 0, cw, ch);
      t.fillStyle = css(mix(glass, [0, 0, 0], 0.15 * near));
      t.fillRect(0, 0, cw, Math.max(1, ch * 0.58)); // a band of windows
      t.fillStyle = css(dark);
      t.fillRect(cw - 1, 0, 1, Math.max(1, ch * 0.58));
    } else {
      t.fillStyle = css(stone);
      t.fillRect(0, 0, cw, ch);
      t.fillStyle = css(mix(dark, sky, 0.12 * near));
      t.fillRect(Math.round(cw * 0.22), Math.round(ch * 0.18), Math.max(1, Math.round(cw * 0.56)), Math.max(1, Math.round(ch * 0.55)));
    }
    pat = ctx.createPattern(tile, "repeat");
    // drawn at the screen's own sharpness, then scaled back to page units
    const Matrix = options.DOMMatrix || (typeof window !== "undefined" ? window.DOMMatrix : null);
    if (pat && pat.setTransform && Matrix) pat.setTransform(new Matrix().scale(1 / ratio));
    facadeCache.set(key, pat);
    return pat;
  };

  const drawTower = (it, x, base, L, li) => {
    const s = H();
    const w = it.w * s;
    const h = it.h * s;
    const haze = LAYERS[li].haze;
    const near = 1 - haze;
    const night = L.night;
    const hash = Math.abs(Math.sin(it.x * 91.7)) * 43758.5453;
    const pick = hash - Math.floor(hash);
    const style = pick < 0.45 ? 0 : pick < 0.75 ? 1 : 2;
    const setback = li >= 2 && (pick * 7) % 1 > 0.55;
    const parts = setback
      ? [
          [x - w / 2, base - h * 0.78, w, h * 0.78],
          [x - w * 0.36, base - h, w * 0.72, h * 0.22],
        ]
      : [[x - w / 2, base - h, w, h]];
    const pat = facadePattern(li, style, L);
    const [cw, ch] = cellSize(li, style);
    const sunSide = L.sun[0] * width > x ? 1 : -1;
    parts.forEach(([px, py, pw, ph]) => {
      ctx.save();
      ctx.translate(px, py);
      ctx.fillStyle = pat || css(mix(L.ink, L.fog, haze));
      ctx.fillRect(0, 0, pw, ph);
      // the sky's reflection, brighter higher up
      const g = ctx.createLinearGradient(0, 0, 0, ph);
      g.addColorStop(0, css(mix(L.top, L.horizon, 0.6), 0.16 * near));
      g.addColorStop(1, css(L.ink, 0.12 * near));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, pw, ph);
      // the side facing the sun catches the light; the other side is in shade
      const edge = Math.max(1, pw * 0.14);
      ctx.fillStyle = css(L.sunColor, 0.2 * near * (1 - night));
      ctx.fillRect(sunSide > 0 ? pw - edge : 0, 0, edge, ph);
      ctx.fillStyle = css(L.ink, 0.18 * near);
      ctx.fillRect(sunSide > 0 ? 0 : pw - edge, 0, edge, ph);
      // a lighter parapet along the roof
      ctx.fillStyle = css(mix(L.fog, L.horizon, 0.4), 0.35 * near);
      ctx.fillRect(0, 0, pw, Math.max(1, ch * 0.35));
      // offices with their lights on: a few by day, many more at night
      const lightA = 0.2 * near * (1 - night) + 0.6 * night * (1 - haze * 0.6);
      if (it.lit.length && lightA > 0.01) {
        const cols = Math.max(1, Math.floor(pw / cw));
        const rows = Math.max(1, Math.floor(ph / ch) - 1);
        ctx.globalCompositeOperation = "lighter";
        for (let k = 0; k < it.lit.length; k += 2) {
          // now and then a window goes dark or comes on
          if (((it.lit[k] * 7 + it.lit[k + 1] * 13 + Math.floor(now * 0.25 + it.x * 50)) % 17) === 0) continue;
          const c = it.lit[k] % cols;
          const r = (it.lit[k + 1] + (it.lit[k] >> 2)) % rows;
          const wx = c * cw + cw * 0.12;
          const wy = (r + 1) * ch + ch * 0.12;
          const seed = (Math.abs(Math.sin(it.x * 57.3 + c * 9.1 + r * 31.7)) * 9301.7) % 1;
          windowLight(wx, wy, cw * 0.66, ch * 0.5, L.warm, lightA, seed, night > 0.25 ? night * near : 0, night > 0.25 ? night * near : (1 - night) * near * 0.9);
        }
        ctx.globalCompositeOperation = "source-over";
      }
      ctx.restore();
    });
    // what stands on the roof
    const top = setback ? parts[1] : parts[0];
    ctx.fillStyle = css(mix(L.ink, L.fog, haze * 0.9));
    if (li >= 2) {
      ctx.fillRect(top[0] + top[2] * 0.15, top[1] - ch * 0.9, top[2] * 0.22, ch * 0.9);
      ctx.fillRect(top[0] + top[2] * 0.55, top[1] - ch * 0.6, top[2] * 0.3, ch * 0.6);
    }
    if (it.spire || (li >= 2 && pick > 0.85)) {
      const sh = h * (it.spire ? 0.18 : 0.1);
      ctx.fillRect(x - Math.max(1, w * 0.03), top[1] - sh, Math.max(2, w * 0.06), sh);
      if (night > 0.2) {
        ctx.globalCompositeOperation = "lighter";
        const blink = Math.sin(now * 2 + it.x * 30) > 0 ? 1 : 0.2;
        light(x - 1, top[1] - sh - 2, 2, 2, [255, 80, 60], 0.9 * night * blink, s * 0.02);
        ctx.globalCompositeOperation = "source-over";
      }
    }
  };

  // Trees: a tapered trunk with branches, and a crown made of many leaf
  // clusters, drawn in three tones (the crown, its shaded underside and the
  // sunlit side), in a few shapes: wide rain trees, round trees, tall narrow
  // ones and the odd palm by the shore. Each sways a little in the breeze.
  const treeShape = (it, li) => {
    const cacheKey = lite ? "shapeLite" : "shape";
    if (it[cacheKey]) return it[cacheKey];
    const seed = Math.abs(Math.sin(it.x * 127.1)) * 43758.5453;
    const rnd = random(Math.floor(seed) % 100000);
    const pick = rnd();
    const kind = it.palm ? "palm" : pick < 0.45 ? "rain" : pick < 0.85 ? "round" : "tall";
    const crown =
      kind === "rain" ? { cx: 0, cy: -1.02, rx: 0.95, ry: 0.34 } : kind === "tall" ? { cx: 0, cy: -1.35, rx: 0.3, ry: 0.78 } : { cx: 0, cy: -1.15, rx: 0.55, ry: 0.52 };
    const count = Math.round((li >= 3 ? 70 : 34) * (lite ? 0.5 : 1));
    const clusters = [];
    for (let i = 0; i < count; i += 1) {
      const a = rnd() * Math.PI * 2;
      const d = Math.sqrt(rnd());
      const cx = crown.cx + Math.cos(a) * d * crown.rx * 0.9;
      // crowns are fuller on top and flatter underneath
      let cy = crown.cy + Math.sin(a) * d * crown.ry * 0.9;
      if (cy > crown.cy) cy = crown.cy + (cy - crown.cy) * 0.55;
      const rad = 0.06 + rnd() * 0.08 + (1 - d) * 0.06;
      clusters.push([cx, cy, rad, d]);
    }
    const fronds = [];
    for (let f = 0; f < 9; f += 1) fronds.push(-Math.PI + 0.25 + (f / 8) * (Math.PI - 0.5) + (rnd() - 0.5) * 0.15);
    const shape = { kind, crown, clusters, fronds, lean: (rnd() - 0.5) * 0.08 };
    it[cacheKey] = shape;
    return shape;
  };

  const drawTree = (it, x, base, L, li) => {
    const s = H();
    const r = it.s * s;
    const shape = treeShape(it, li);
    const haze = LAYERS[li].haze;
    const near = 1 - haze;
    const day = 1 - L.night;
    const body = mix(L.ink, L.fog, haze);
    const shadeCol = css(mix(body, [0, 0, 0], 0.16 * near));
    const rimCol = css(mix(body, mix(L.sunColor, L.horizon, 0.5), 0.16 * near * day));
    const sunSide = L.sun[0] * width > x ? 1 : -1;
    const sway = Math.sin(now * 0.9 + it.x * 17) * 0.022 + Math.sin(now * 2.1 + it.x * 5) * 0.007;
    ctx.save();
    ctx.translate(x, base);
    ctx.transform(1, 0, sway, 1, 0, 0); // the top moves more than the base
    ctx.scale(r, r);
    ctx.fillStyle = css(body);
    ctx.strokeStyle = css(body);
    const { kind, crown, clusters } = shape;
    if (kind === "palm") {
      // a slender curved trunk, and fronds that arch out and droop at the tips
      const tx = 0.2;
      const ty = -1.55;
      ctx.beginPath();
      ctx.moveTo(-0.035, 0);
      ctx.quadraticCurveTo(0.1 + shape.lean, -0.8, tx - 0.015, ty);
      ctx.lineTo(tx + 0.015, ty);
      ctx.quadraticCurveTo(0.14 + shape.lean, -0.8, 0.035, 0);
      ctx.fill();
      ctx.lineCap = "round";
      shape.fronds.forEach((ang, f) => {
        const a = ang + Math.sin(now * 1.3 + f + it.x * 3) * 0.035;
        const len = 0.62 + (f % 3) * 0.06;
        const dx = Math.cos(a);
        const dy = Math.sin(a);
        const ex = tx + dx * len;
        const ey = ty + dy * len * 0.35 + len * 0.45 * Math.abs(dx);
        ctx.lineWidth = 0.055;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.quadraticCurveTo(tx + dx * len * 0.55, ty + dy * len * 0.6, ex, ey);
        ctx.stroke();
        // the leaflets, a feathery fringe hanging off each frond
        ctx.lineWidth = 0.012;
        ctx.beginPath();
        for (let k = 2; k < 9; k += 1) {
          const t = k / 9;
          const px = tx + (tx + dx * len * 0.55 - tx) * 2 * t * (1 - t) + (ex - tx) * t * t;
          const py = ty + (dy * len * 0.6) * 2 * t * (1 - t) + (ey - ty) * t * t;
          ctx.moveTo(px, py);
          ctx.lineTo(px + dx * 0.03, py + 0.1 * (1 - t * 0.5));
        }
        ctx.stroke();
      });
      ctx.restore();
      return;
    }
    // trunk, tapering, with branches into the crown
    const top = crown.cy + crown.ry * 0.25;
    ctx.beginPath();
    ctx.moveTo(-0.065, 0);
    ctx.quadraticCurveTo(-0.05, top * 0.5, -0.03 + shape.lean, top);
    ctx.lineTo(0.03 + shape.lean, top);
    ctx.quadraticCurveTo(0.05, top * 0.5, 0.065, 0);
    ctx.fill();
    ctx.lineWidth = 0.035;
    ctx.beginPath();
    ctx.moveTo(shape.lean * 0.6, top * 0.72);
    ctx.quadraticCurveTo(-crown.rx * 0.2, crown.cy + crown.ry * 0.3, -crown.rx * 0.6, crown.cy + crown.ry * 0.12);
    ctx.moveTo(shape.lean * 0.6, top * 0.68);
    ctx.quadraticCurveTo(crown.rx * 0.2, crown.cy + crown.ry * 0.3, crown.rx * 0.55, crown.cy + crown.ry * 0.05);
    ctx.stroke();
    // the crown, as one mass of leaf clusters with a ragged edge
    ctx.beginPath();
    clusters.forEach(([cx, cy, rad]) => {
      ctx.moveTo(cx + rad, cy);
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    });
    ctx.fill();
    // a soft shade under it and on the side away from the sun
    ctx.fillStyle = shadeCol;
    ctx.beginPath();
    clusters.forEach(([cx, cy, rad]) => {
      const away = cx * sunSide < 0;
      if (cy < crown.cy + crown.ry * 0.05 && !away) return;
      ctx.moveTo(cx + rad * 0.8, cy + rad * 0.2);
      ctx.arc(cx, cy + rad * 0.2, rad * 0.8, 0, Math.PI * 2);
    });
    ctx.fill();
    // light catching the outer leaves on the sun's side
    if (day > 0.05) {
      ctx.fillStyle = rimCol;
      ctx.beginPath();
      clusters.forEach(([cx, cy, rad, d]) => {
        if (d < 0.55 || cx * sunSide < -crown.rx * 0.1 || cy > crown.cy + crown.ry * 0.2) return;
        const ox = sunSide * rad * 0.3;
        ctx.moveTo(cx + ox + rad * 0.5, cy - rad * 0.3);
        ctx.arc(cx + ox, cy - rad * 0.3, rad * 0.5, 0, Math.PI * 2);
      });
      ctx.fill();
    }
    ctx.restore();
  };

  // Ships: a hull with a raked bow and a red band at the waterline, the
  // bridge and funnel aft, and (on container ships) coloured boxes on deck.
  const drawShip = (it, x, base, L, li) => {
    const s = H();
    const w = it.w * s;
    const h = it.h * s;
    const haze = LAYERS[li].haze;
    const near = 1 - haze;
    const night = L.night;
    const body = mix(L.ink, L.fog, haze);
    const face = Math.sin(it.x * 31.7) > 0 ? 1 : -1; // which way the bow points
    const X = (u) => x + u * w * face;
    ctx.fillStyle = css(body);
    // hull, with a little sheer toward the bow
    ctx.beginPath();
    ctx.moveTo(X(-0.5), base - h);
    ctx.quadraticCurveTo(X(0.1), base - h * 1.02, X(0.5), base - h * 1.25);
    ctx.quadraticCurveTo(X(0.46), base - h * 0.4, X(0.38), base);
    ctx.lineTo(X(-0.47), base);
    ctx.quadraticCurveTo(X(-0.51), base - h * 0.5, X(-0.5), base - h);
    ctx.fill();
    // a red band at the waterline and a lit edge along the deck
    ctx.fillStyle = css(mix(body, [150, 46, 36], 0.4 * near));
    ctx.fillRect(Math.min(X(-0.47), X(0.38)), base - h * 0.2, Math.abs(X(0.38) - X(-0.47)), h * 0.2);
    ctx.fillStyle = css(mix(L.fog, L.sunColor, 0.4), 0.25 * near * (1 - night));
    ctx.fillRect(Math.min(X(-0.5), X(0.45)), base - h * 1.05, Math.abs(X(0.45) - X(-0.5)), Math.max(1, h * 0.08));
    // bridge and accommodation aft, and the funnel behind
    ctx.fillStyle = css(mix(body, mix(L.fog, [235, 235, 230], 0.5), 0.35 * near));
    const bx0 = X(-0.44);
    const bx1 = X(-0.3);
    ctx.fillRect(Math.min(bx0, bx1), base - h * 3.1, Math.abs(bx1 - bx0), h * 2.1);
    ctx.fillRect(Math.min(X(-0.46), X(-0.27)), base - h * 3.3, Math.abs(X(-0.27) - X(-0.46)), h * 0.35);
    ctx.fillStyle = css(body);
    ctx.fillRect(Math.min(X(-0.5), X(-0.46)), base - h * 3.0, Math.abs(X(-0.46) - X(-0.5)), h * 2.0);
    ctx.fillStyle = css(mix(body, [176, 52, 40], 0.45 * near));
    ctx.fillRect(Math.min(X(-0.5), X(-0.46)), base - h * 2.85, Math.abs(X(-0.46) - X(-0.5)), h * 0.25);
    // containers stacked on deck, bay by bay
    const bays = it.big ? 11 : 6;
    const bayW = 0.68 / bays;
    for (let k = 0; k < bays; k += 1) {
      const tiers = 1 + ((k * 7 + Math.floor(it.x * 13)) % 3);
      for (let t = 0; t < tiers; t += 1) {
        const c = BOX_COLORS[(k * 5 + t * 3 + Math.floor(it.x * 7)) % BOX_COLORS.length];
        ctx.fillStyle = css(mix(body, c, (0.22 + 0.3 * (1 - night)) * near));
        const u0 = -0.25 + k * bayW;
        const xa = X(u0);
        const xb = X(u0 + bayW * 0.92);
        ctx.fillRect(Math.min(xa, xb), base - h * (1.05 + (t + 1) * 0.42), Math.abs(xb - xa), h * 0.4);
      }
    }
    if (night > 0.2) {
      ctx.globalCompositeOperation = "lighter";
      light(X(-0.37), base - h * 2.9, 2, 2, L.warm, 0.8 * night, it.big ? s * 0.03 : s * 0.015);
      for (let k = 0; k < 4; k += 1) light(X(-0.42 + k * 0.03), base - h * 2.3, 2, 1.5, L.warm, 0.6 * night, 0);
      light(X(0.48), base - h * 1.4, 1.5, 1.5, [120, 255, 140], 0.7 * night, s * 0.012);
      ctx.globalCompositeOperation = "source-over";
    }
  };

  // Low campus buildings: stone with punched windows, a sunlit side, a
  // parapet, domes shaded round, and windows lit after dark.
  const drawBuilding = (it, x, base, L, li) => {
    const s = H();
    const w = it.w * s;
    const h = it.h * s;
    const haze = LAYERS[li].haze;
    const near = 1 - haze;
    const night = L.night;
    const body = mix(L.ink, L.fog, haze);
    const pat = facadePattern(li, 3, L);
    const [cw, ch] = cellSize(li, 3);
    ctx.save();
    ctx.translate(x - w / 2, base - h);
    ctx.fillStyle = pat || css(body);
    ctx.fillRect(0, 0, w, h);
    const sunSide = L.sun[0] * width > x ? 1 : -1;
    const edge = Math.max(1, w * 0.06);
    ctx.fillStyle = css(L.sunColor, 0.16 * near * (1 - night) + 0.22 * near * night);
    ctx.fillRect(sunSide > 0 ? w - edge : 0, 0, edge, h);
    if (night > 0.3) {
      // moonlight washing down the walls, brightest along the roofline
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, css(mix(L.fog, L.sunColor, 0.5), 0.26 * near * night));
      g.addColorStop(1, css(L.fog, 0.06 * night));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.fillStyle = css(mix(L.fog, L.horizon, 0.4), 0.3 * near);
    ctx.fillRect(-w * 0.02, -2, w * 1.04, 3);
    if (it.lit.length && night > 0.05) {
      const cols = Math.max(1, Math.floor(w / cw));
      const rows = Math.max(1, Math.floor(h / ch));
      ctx.globalCompositeOperation = "lighter";
      // each window is on or off by a fixed hash, so the pattern holds still
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const on = Math.abs(Math.sin(it.x * 91.7 + c * 12.9 + r * 78.2)) * 43758.5 % 1;
          if (on > 0.42) continue;
          const seed = (on * 7.31 + c * 0.137 + r * 0.291) % 1;
          windowLight(c * cw + cw * 0.22, r * ch + ch * 0.18, cw * 0.56, ch * 0.55, L.warm, (0.55 + on) * night * (1 - haze * 0.5), seed, night * near);
        }
      }
      ctx.globalCompositeOperation = "source-over";
    }
    ctx.restore();
    if (it.dome) {
      const dx = x + w * 0.25;
      const dr = h * 0.45;
      ctx.fillStyle = css(body);
      ctx.beginPath();
      ctx.arc(dx, base - h, dr, Math.PI, 0);
      ctx.fill();
      const g = ctx.createRadialGradient(dx + sunSide * dr * 0.4, base - h - dr * 0.6, 0, dx, base - h, dr);
      g.addColorStop(0, css(mix(L.sunColor, L.horizon, 0.5), 0.3 * near * (1 - night * 0.7) + 0.3 * near * night));
      g.addColorStop(1, css(L.ink, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(dx, base - h, dr, Math.PI, 0);
      ctx.fill();
    }
  };

  // Rock and headland surfaces: lit along the top, darker toward the water.
  const shadeMass = (top, bottom, L, li, a) => {
    const near = 1 - LAYERS[li].haze;
    const g = ctx.createLinearGradient(0, top, 0, bottom);
    g.addColorStop(0, css(mix(L.horizon, L.sunColor, 0.3), a * near * (1 - L.night * 0.6)));
    g.addColorStop(0.5, css(L.ink, 0));
    g.addColorStop(1, css([0, 0, 0], 0.18 * near));
    ctx.fillStyle = g;
    ctx.fill();
  };

  const drawItem = (it, xAt, baseAt, col, L, li) => {
    let x = xAt;
    let base = baseAt;
    const s = H();
    const nightA = L.night;
    ctx.fillStyle = col;
    switch (it.type) {
      case "tower": {
        drawTower(it, x, base, L, li);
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
        // the trolley runs out along the boom and back, lowering its load
        const run = 0.5 + 0.5 * Math.sin(now * 0.35 + it.x * 40);
        const tx = x - w * 1.3 + run * w * 2.2;
        ctx.fillRect(tx - w * 0.08, base - h * 0.74 + leg, w * 0.16, leg * 1.2);
        ctx.fillRect(tx - 0.5, base - h * 0.72, 1, h * (0.1 + 0.2 * (1 - run)));
        ctx.fillRect(tx - w * 0.12, base - h * (0.62 - 0.2 * (1 - run)), w * 0.24, h * 0.05);
        if (it.lit && nightA > 0.1) {
          ctx.globalCompositeOperation = "lighter";
          const blink = Math.sin(now * 2.4 + it.x * 20) > 0.2 ? 1 : 0.25;
          light(x - 1, base - h - 3, 2, 2, [255, 90, 70], 0.9 * nightA * blink, s * 0.03);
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
            const tint = BOX_COLORS[Math.floor(rnd() * BOX_COLORS.length)];
            ctx.fillStyle = col;
            ctx.fillRect(x - w / 2 + c * cw + 1, base - (r + 1) * ch, cw - 2, ch - 1);
            // the box colours show by day and fade into silhouette at night
            ctx.fillStyle = css(tint, (0.1 + 0.3 * (1 - nightA)) * (1 - LAYERS[li].haze));
            ctx.fillRect(x - w / 2 + c * cw + 1, base - (r + 1) * ch, cw - 2, ch - 1);
          }
        }
        break;
      }
      case "ship": {
        // ships move slowly along the water and rock a little
        x += Math.sin(now * 0.04 + it.x * 9) * s * 0.06 * (it.big ? 0.4 : 1);
        base += Math.sin(now * 0.9 + it.x * 5) * it.h * s * 0.04;
        drawShip(it, x, base, L, li);
        break;
      }
      case "rtg": {
        // a yard gantry crane straddling a block of boxes, rolling slowly along it
        const w = it.w * s;
        const h = it.h * s;
        const gx = x + Math.sin(now * 0.08 + it.seed) * s * 0.05;
        const leg = Math.max(1.5, w * 0.045);
        ctx.fillRect(gx - w / 2, base - h, leg, h);
        ctx.fillRect(gx + w / 2 - leg, base - h, leg, h);
        ctx.fillRect(gx - w / 2 - leg, base - h, w + leg * 2, leg * 1.8);
        ctx.fillRect(gx - w / 2, base - h * 0.5, leg * 2.5, leg);
        ctx.fillRect(gx + w / 2 - leg * 2.5, base - h * 0.5, leg * 2.5, leg);
        // its trolley slides across, lifting a box
        const run = 0.5 + 0.5 * Math.sin(now * 0.5 + it.seed * 3);
        const tx = gx - w * 0.4 + run * w * 0.8;
        ctx.fillRect(tx - w * 0.07, base - h + leg * 1.8, w * 0.14, leg * 1.4);
        const drop = h * (0.25 + 0.25 * Math.sin(now * 0.7 + it.seed));
        ctx.fillRect(tx - 0.5, base - h + leg * 3, 1, drop);
        ctx.fillRect(tx - w * 0.12, base - h + leg * 3 + drop, w * 0.24, h * 0.09);
        ctx.fillStyle = css(BOX_COLORS[Math.floor(it.seed) % BOX_COLORS.length], (0.1 + 0.3 * (1 - nightA)) * (1 - LAYERS[li].haze));
        ctx.fillRect(tx - w * 0.12, base - h + leg * 3 + drop, w * 0.24, h * 0.09);
        ctx.fillStyle = col;
        ctx.globalCompositeOperation = "lighter";
        light(gx - w / 2 + leg, base - h + leg * 2, 2, 2, [255, 196, 90], 0.7 * Math.max(0.3, nightA), s * 0.03);
        ctx.globalCompositeOperation = "source-over";
        break;
      }
      case "mast": {
        // a tall yard light, already on in the late afternoon
        const h = it.h * s;
        ctx.fillRect(x - 1.5, base - h, 3, h);
        ctx.fillRect(x - s * 0.014, base - h, s * 0.028, 3);
        ctx.globalCompositeOperation = "lighter";
        const on = Math.max(0.35, nightA);
        for (let k = -1; k <= 1; k += 1) light(x + k * s * 0.008 - 1.5, base - h + 4, 3, 2, [255, 214, 150], 0.9 * on, s * 0.07);
        ctx.globalCompositeOperation = "source-over";
        break;
      }
      case "truck": {
        // a prime mover pulling a box along its stretch of the yard road
        const len = it.to - it.from;
        const k = (((now * it.speed) / len + it.phase) % 1 + 1) % 1;
        const tx = (sx(it.from + k * len, LAYERS[li].p, 0) - sx(it.x, LAYERS[li].p, 0)) + x;
        const dir = it.speed > 0 ? 1 : -1;
        const u = s * 0.012;
        ctx.save();
        ctx.translate(tx, base);
        ctx.scale(dir, 1);
        ctx.fillRect(-u * 5, -u * 1.1, u * 7, u * 0.5); // trailer
        ctx.fillRect(-u * 4.8, -u * 2.6, u * 6.2, u * 1.5); // its box
        ctx.fillStyle = css(BOX_COLORS[it.seed % BOX_COLORS.length], (0.1 + 0.3 * (1 - nightA)) * (1 - LAYERS[li].haze));
        ctx.fillRect(-u * 4.8, -u * 2.6, u * 6.2, u * 1.5);
        ctx.fillStyle = col;
        ctx.fillRect(u * 2.2, -u * 2.2, u * 1.8, u * 2.2); // cab
        ctx.fillRect(-u * 5, -u * 0.7, u * 9, u * 0.7); // chassis
        ctx.globalCompositeOperation = "lighter";
        light(u * 3.9, -u * 0.9, 2, 1.5, [255, 236, 190], 0.8, s * 0.025);
        ctx.restore();
        break;
      }
      case "building": {
        drawBuilding(it, x, base, L, li);
        break;
      }
      case "tree": {
        drawTree(it, x, base, L, li);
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
        shadeMass(base - h, base, L, li, 0.25);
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
        // pale bands on the tower, and the keeper's cottage with a lit window
        ctx.fillStyle = css(mix(L.ink, mix(L.fog, [230, 230, 225], 0.5), 0.3));
        [0.15, 0.38].forEach((k) => ctx.fillRect(x - h * 0.08 + k * h * 0.02, top - h * (k + 0.1), h * 0.16 - k * h * 0.04, h * 0.08));
        ctx.fillStyle = col;
        ctx.fillRect(x + h * 0.14, top - h * 0.12, h * 0.28, h * 0.12);
        ctx.beginPath();
        ctx.moveTo(x + h * 0.12, top - h * 0.12);
        ctx.lineTo(x + h * 0.28, top - h * 0.2);
        ctx.lineTo(x + h * 0.44, top - h * 0.12);
        ctx.fill();
        if (nightA > 0.2) {
          ctx.globalCompositeOperation = "lighter";
          light(x + h * 0.22, top - h * 0.09, h * 0.05, h * 0.04, L.warm, 0.7 * nightA, s * 0.015);
          ctx.globalCompositeOperation = "source-over";
        }
        it.lamp = [x, top - h * 0.7];
        break;
      }
      case "buoy": {
        // a channel marker bobbing on the swell, its light blinking
        const h = s * 0.014;
        const bob = Math.sin(now * 1.4 + it.x * 11) * h * 0.18;
        const tilt = Math.sin(now * 1.1 + it.x * 7) * 0.12;
        ctx.save();
        ctx.translate(x, base - s * 0.004 + bob);
        ctx.rotate(tilt);
        ctx.fillRect(-h * 0.35, -h * 0.25, h * 0.7, h * 0.4);
        ctx.fillRect(-h * 0.08, -h, h * 0.16, h * 0.8);
        const lit = (now * 0.8 + it.x * 3) % 2.5 < 0.35;
        const c = it.green ? [90, 255, 140] : [255, 80, 70];
        ctx.fillStyle = css(mix(L.ink, c, 0.5));
        ctx.fillRect(-h * 0.14, -h * 1.15, h * 0.28, h * 0.25);
        if (lit && L.night > 0.3) {
          ctx.globalCompositeOperation = "lighter";
          light(-h * 0.1, -h * 1.12, h * 0.2, h * 0.2, c, 0.9 * L.night, s * 0.03);
          ctx.globalCompositeOperation = "source-over";
        }
        ctx.restore();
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
        shadeMass(base - h * 1.1, base, L, li, 0.3);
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
  const drawRidge = (camX, col, base, L) => {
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
    if (L) {
      // light along the ridge line, and the slopes fading into haze below it
      const g = ctx.createLinearGradient(0, base - s * 0.09, 0, base);
      g.addColorStop(0, css(mix(L.horizon, L.sunColor, 0.4), 0.22 * (1 - L.night * 0.7)));
      g.addColorStop(1, css(L.fog, 0.1));
      ctx.fillStyle = g;
      ctx.fill();
    }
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
    now = time;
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

    if (L.night > 0.6) drawShootingStar(L, time, s, horizonY);
    drawClouds(camX, L, time, s);
    if (L.night < 0.4) drawBirds(L, time, s);
    if (L.night > 0.6) drawPlane(L, time, s);

    // hills and land, far to near, each layer hazier the further it is
    for (let li = 0; li < LAYERS.length; li += 1) {
      const layer = LAYERS[li];
      const col = css(mix(L.ink, L.fog, layer.haze));
      const base = layer.base * s;
      if (li === 0) {
        drawRidge(camX, col, base, L);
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
      if (li === 2) drawMist(camX, L, time, s, base);
      if (li === 3 && L.night > 0.5 && L.water < 0.5) drawFireflies(L, time, s);
      if (li === 3 && mascotState) drawMascot(mascotState, L, time);
    }

    // phones keep the light, the grade and the vignette, and skip only the film grain
    const fx = options.fx || (lite ? { grain: false } : {});
    // shafts of light from the sun over the scene
    if (fx.rays !== false) drawRays(sunX, sunY, L, time, s);

    // grade: a cool cast in the shadows, a vignette and fine grain
    if (fx.grade !== false) {
      ctx.globalCompositeOperation = "soft-light";
      ctx.fillStyle = "rgba(40, 70, 110, 0.35)";
      ctx.fillRect(0, 0, width, s);
      ctx.globalCompositeOperation = "source-over";
    }
    if (fx.vignette !== false) {
      const vig = ctx.createRadialGradient(width / 2, s * 0.45, s * 0.2, width / 2, s * 0.5, Math.max(width, s) * 0.85);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(0,0,0,0.55)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, width, s);
    }
    if (grainPattern && fx.grain !== false) {
      ctx.globalAlpha = 0.035;
      ctx.fillStyle = grainPattern;
      ctx.fillRect(0, 0, width, s);
      ctx.globalAlpha = 1;
    }
  };

  // the sea: sky colours, darker, with the far land mirrored in it
  // low mist drifting slowly across the land, thicker over the water
  const drawMist = (camX, L, time, s, y) => {
    const n = lite ? 2 : 4;
    const a = (0.07 + 0.08 * Math.min(1, L.water) + 0.05 * L.night) * (lite ? 0.8 : 1);
    const col = mix(L.fog, L.horizon, 0.3);
    for (let i = 0; i < n; i += 1) {
      const span = width * 1.6;
      const cx = ((((i * 0.37 + time * (0.006 + i * 0.002) - camX * 0.04) % 1) + 1) % 1) * (span + width * 0.8) - width * 0.4;
      const cy = y - s * (0.01 + i * 0.012);
      const rw = width * (0.35 + i * 0.08);
      const rh = s * (0.025 + i * 0.006);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(rw / rh, 1);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rh);
      g.addColorStop(0, css(col, a * (0.7 + 0.3 * Math.sin(time * 0.2 + i))));
      g.addColorStop(1, css(col, 0));
      ctx.fillStyle = g;
      ctx.fillRect(-rh, -rh, rh * 2, rh * 2);
      ctx.restore();
    }
  };

  // now and then a shooting star crosses the night sky
  const drawShootingStar = (L, time, s, horizonY) => {
    const period = 9;
    const n = Math.floor(time / period);
    const t = (time % period) / period;
    if (t > 0.08) return;
    const r = random(n * 7919 + 13);
    const x0 = width * (0.15 + r() * 0.7);
    const y0 = horizonY * (0.08 + r() * 0.35);
    const dir = r() < 0.5 ? -1 : 1;
    const k = t / 0.08;
    const len = s * 0.12;
    const hx = x0 + dir * len * 2.2 * k;
    const hy = y0 + len * 0.9 * k;
    const a = Math.sin(k * Math.PI) * (L.night - 0.6) * 2.5;
    const g = ctx.createLinearGradient(hx, hy, hx - dir * len, hy - len * 0.4);
    g.addColorStop(0, `rgba(240, 244, 255, ${Math.min(1, a).toFixed(3)})`);
    g.addColorStop(1, "rgba(240, 244, 255, 0)");
    ctx.strokeStyle = g;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx - dir * len, hy - len * 0.4);
    ctx.stroke();
  };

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
    // glints where the sun's path meets the ripples
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const glints = lite ? 10 : 22;
    for (let i = 0; i < glints; i += 1) {
      const k = ((i * 0.618) % 1);
      const y = horizonY + (shore - horizonY) * k * k;
      const spread = s * (0.02 + k * 0.14);
      const gx = sunX + Math.sin(i * 12.9 + time * 0.7) * spread;
      const a = Math.max(0, Math.sin(time * 3 + i * 2.3)) * (0.5 - L.night * 0.3) * Math.min(1, L.water);
      if (a < 0.05) continue;
      ctx.globalAlpha = a;
      ctx.drawImage(glow, gx - s * 0.01, y - s * 0.004, s * 0.02, s * 0.008);
    }
    ctx.restore();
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

  // soft clouds, lit from the side of the sun, drifting with time and scroll
  const drawClouds = (camX, L, time, s) => {
    const day = 1 - L.night;
    const lit = mix(mix(L.horizon, L.sunColor, 0.4), [255, 255, 255], day * 0.35);
    const shade = mix(L.top, L.fog, 0.5);
    const span = width * 1.6;
    const list = lite ? world.clouds.slice(0, 4) : world.clouds;
    list.forEach((c) => {
      const cx = ((((c.x - camX * 0.03 + time * c.speed) % 1) + 1) % 1) * span - width * 0.3;
      const cy = c.y * s;
      const cw = c.w * s;
      const a = (0.16 + day * 0.22) * (1 - L.night * 0.55);
      c.puffs.forEach(([dx, dy, r]) => {
        const px = cx + dx * cw;
        const py = cy + dy * cw * 0.4;
        const pr = r * cw * 0.5;
        const g = ctx.createRadialGradient(px, py - pr * 0.3, 0, px, py, pr);
        g.addColorStop(0, css(lit, a));
        g.addColorStop(0.6, css(mix(lit, shade, 0.5), a * 0.6));
        g.addColorStop(1, css(shade, 0));
        ctx.fillStyle = g;
        ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
      });
    });
  };

  // a few birds flying across in a loose line, wings beating
  const drawBirds = (L, time, s) => {
    const col = css(mix(L.ink, L.fog, 0.35), 0.85);
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(1, s * 0.0018);
    const count = lite ? 3 : 6;
    const loop = 38; // seconds to cross
    const k = (time % loop) / loop;
    for (let i = 0; i < count; i += 1) {
      const bx = (k * 1.3 - 0.15) * width - i * s * 0.035;
      const by = s * (0.2 + 0.03 * Math.sin(i * 1.9) + 0.01 * Math.sin(time * 0.6 + i));
      const flap = Math.sin(time * 7 + i * 1.3) * s * 0.006;
      const span = s * 0.012;
      ctx.beginPath();
      ctx.moveTo(bx - span, by - flap);
      ctx.quadraticCurveTo(bx - span * 0.4, by - span * 0.2, bx, by);
      ctx.quadraticCurveTo(bx + span * 0.4, by - span * 0.2, bx + span, by - flap);
      ctx.stroke();
    }
  };

  // a plane high up at night, its lights blinking as it crosses
  const drawPlane = (L, time, s) => {
    const loop = 55;
    const k = (time % loop) / loop;
    const px = (1.2 - k * 1.4) * width;
    const py = s * (0.12 + k * 0.05);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
    ctx.fillRect(px, py, 1.5, 1.5);
    if (Math.sin(time * 6) > 0.6) {
      ctx.globalAlpha = 0.9;
      ctx.drawImage(glow, px - s * 0.012, py - s * 0.012, s * 0.024, s * 0.024);
    }
    ctx.restore();
  };

  // fireflies drifting over the lawns at night, glowing and fading
  const drawFireflies = (L, time, s) => {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const list = lite ? world.flies.slice(0, 12) : world.flies;
    const a0 = (L.night - 0.5) * 2;
    list.forEach(([fx, fy, ph, sp]) => {
      const x = (fx + Math.sin(time * 0.2 * sp + ph) * 0.04) * width;
      const y = (fy + Math.sin(time * 0.5 * sp + ph * 2) * 0.012) * s;
      const a = a0 * Math.max(0, Math.sin(time * 1.1 * sp + ph));
      if (a < 0.03) return;
      ctx.globalAlpha = a;
      ctx.fillStyle = "rgba(220, 255, 150, 1)";
      ctx.fillRect(x - 1, y - 1, 2, 2);
      ctx.drawImage(glow, x - s * 0.015, y - s * 0.015, s * 0.03, s * 0.03);
    });
    ctx.restore();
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
