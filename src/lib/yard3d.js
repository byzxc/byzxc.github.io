import { SKY_SH, SKY_SUN } from "./yardSky";

// A small 3D container yard drawn with plain WebGL (no libraries), for the
// PSA page: two blocks of stacked containers, a yard gantry crane rolling
// along one block and lifting a box, trucks in the lane, a quay crane and a
// ship at the berth behind. Late-afternoon sun with soft shadows, to match the
// journey's light at the port.
//
// createYard(gl, { shadowSize }) returns { resize, render, dispose } or null.

const L = 12.2; // a 40-foot container
const W = 2.44;
const H = 2.6;

const BOX_COLORS = [
  [44, 92, 140],
  [150, 52, 42],
  [52, 112, 72],
  [192, 112, 44],
  [112, 118, 124],
  [120, 80, 50],
  [210, 205, 195],
];

// kinds of surface, read by the shader
// the card's background colour, which the far distance fades into
export const FOG = [18 / 255, 26 / 255, 38 / 255];

const PLAIN = 0;
const CONTAINER = 1;
const LAMP = 2;
const WATER = 3;
const GROUND = 4;

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// --- geometry ---------------------------------------------------------------
// one vertex: position 3, normal 3, colour 3, face uv 2, face size 2, kind 1,
// tangent 3 (the direction the face's u runs, for the surface detail maps)
const STRIDE = 17;

function mesh() {
  const v = [];
  const rgb = (c) => [c[0] / 255, c[1] / 255, c[2] / 255];
  const quad = (p0, p1, p2, p3, n, col, w, h, kind) => {
    const c = rgb(col);
    const tl = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]) || 1;
    const tg = [(p1[0] - p0[0]) / tl, (p1[1] - p0[1]) / tl, (p1[2] - p0[2]) / tl];
    const pts = [
      [p0, 0, 0],
      [p1, 1, 0],
      [p2, 1, 1],
      [p0, 0, 0],
      [p2, 1, 1],
      [p3, 0, 1],
    ];
    pts.forEach(([p, u, t]) => v.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], u, t, w, h, kind, tg[0], tg[1], tg[2]));
  };
  // a box from its lowest corner (x, y, z) and its size
  const box = (x, y, z, sx, sy, sz, col, kind = PLAIN) => {
    const X = x + sx;
    const Y = y + sy;
    const Z = z + sz;
    quad([x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z], [0, 0, 1], col, sx, sy, kind);
    quad([X, y, z], [x, y, z], [x, Y, z], [X, Y, z], [0, 0, -1], col, sx, sy, kind);
    quad([X, y, Z], [X, y, z], [X, Y, z], [X, Y, Z], [1, 0, 0], col, sz, sy, kind);
    quad([x, y, z], [x, y, Z], [x, Y, Z], [x, Y, z], [-1, 0, 0], col, sz, sy, kind);
    quad([x, Y, Z], [X, Y, Z], [X, Y, z], [x, Y, z], [0, 1, 0], col, sx, sz, kind);
    quad([x, y, z], [X, y, z], [X, y, Z], [x, y, Z], [0, -1, 0], col, sx, sz, kind);
  };
  // any four-sided face; the hint is a direction roughly outward, so the face
  // is wound to be seen from that side
  const face = (a, b, c, d, col, kind, hint) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const len = Math.hypot(n[0], n[1], n[2]);
    if (len < 1e-6) return;
    n = [n[0] / len, n[1] / len, n[2] / len];
    const fw = Math.hypot(u[0], u[1], u[2]);
    const fh = Math.hypot(w[0], w[1], w[2]);
    if (hint && n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) {
      quad(a, d, c, b, [-n[0], -n[1], -n[2]], col, fh, fw, kind);
    } else quad(a, b, c, d, n, col, fw, fh, kind);
  };
  return { v, box, face };
}

function buildStatic() {
  const m = mesh();
  const r = rng(7);
  const pick = () => BOX_COLORS[Math.floor(r() * BOX_COLORS.length)];

  // ground, the quay's edge and the sea
  const footprints = [];
  m.box(-240, -0.4, -240, 480, 0.4, 266, [66, 68, 70], GROUND);
  m.box(-240, -0.4, 26, 480, 0.4, 6, [118, 116, 112], GROUND);
  m.box(-240, -1.6, 32, 480, 0.2, 240, [22, 44, 66], WATER);
  // lane markings
  [-4.6, 2.6].forEach((z) => m.box(-60, 0, z, 120, 0.03, 0.18, [168, 140, 60]));
  for (let x = -58; x < 60; x += 8) m.box(x, 0, -1.1, 4, 0.03, 0.14, [150, 150, 150]);
  // crane rails along the quay
  [27.2, 31.2].forEach((z) => m.box(-120, 0, z, 240, 0.15, 0.25, [70, 70, 72]));

  // the far yard block; the near one, which the crane works, is drawn box by
  // box from the yard's state, so the crane can really move its containers
  const blocks = [-23];
  blocks.forEach((z0) => {
    for (let bay = 0; bay < 5; bay += 1) {
      for (let row = 0; row < 6; row += 1) {
        const edge = bay === 0 || bay === 4;
        let tiers = Math.floor(r() * 5);
        if (edge) tiers = Math.min(tiers, 2);
        const x = -33 + bay * (L + 1.0);
        const z = z0 + row * (W + 0.45);
        for (let t = 0; t < tiers; t += 1) m.box(x, t * H, z, L, H - 0.04, W, pick(), CONTAINER);
        if (tiers) footprints.push([x, z, L, W, tiers * H]);
      }
    }
  });

  // tall yard lights
  [
    [-40, -26],
    [36, -26],
    [-40, 22],
    [36, 22],
    [0, -26],
  ].forEach(([x, z]) => {
    m.box(x, 0, z, 0.5, 26, 0.5, [80, 84, 90]);
    m.box(x - 1.6, 26, z - 0.6, 3.7, 0.5, 1.7, [80, 84, 90]);
    m.box(x - 1.4, 25.7, z - 0.4, 3.3, 0.32, 1.3, [255, 206, 140], LAMP);
  });

  // a quay crane at the berth
  const qc = [96, 112, 128];
  [-6, 6].forEach((x) => {
    [27, 31].forEach((z) => m.box(x - 0.6, 0, z, 1.2, 30, 1.2, qc));
    m.box(x - 0.5, 14, 27, 1.0, 1.0, 5.2, qc);
  });
  m.box(-6.6, 29, 27, 13.2, 1.4, 5.2, qc);
  m.box(-1.2, 30, 10, 2.4, 1.6, 52, qc); // boom
  m.box(-0.8, 30.8, 22, 1.6, 9, 1.6, qc); // apex
  m.box(-2.2, 28.2, 40, 4.4, 1.8, 3.2, [60, 66, 74]); // trolley

  // a container ship at the berth
  buildShip(m, pick);
  return { data: new Float32Array(m.v), footprints };
}

// A container ship along the quay: a shaped hull (pointed, raked bow, rounded
// stern, sheer rising to the bow, dark hull over red below the waterline), the
// accommodation block and bridge aft with its funnel, hatch covers, lashing
// bridges and containers stacked on deck, fewer rows where the bow narrows.
const SHIP_Z = 42.5; // centre line
const SHIP_X0 = -44; // stern
const SHIP_X1 = 46; // bow
const BEAM = 7.5; // half the beam
const KEEL = -6;
const deckAt = (x) => 5 + Math.max(0, (x - 18) / (SHIP_X1 - 18)) ** 2 * 2.6;
// half the beam at a point along the ship, at a height
function halfBeam(x, y) {
  const deck = deckAt(x);
  // lower down the bow ends further aft (the stem rakes forward), and the bottom turns in
  const xr = x + Math.max(0, deck - y) * 0.55 * (x > 0 ? 1 : 0);
  let hb = BEAM;
  if (xr > 20) hb = BEAM * Math.max(0, 1 - ((xr - 20) / (SHIP_X1 - 20)) ** 1.7);
  if (x < SHIP_X0 + 7) {
    const k = (SHIP_X0 + 7 - x) / 7;
    hb *= Math.sqrt(Math.max(0, 1 - k * k * 0.72));
  }
  const depth = Math.max(0, Math.min(1, (-1 - y) / (-1 - KEEL)));
  return hb * (1 - 0.42 * depth * depth);
}

function buildShip(m, pick) {
  const hullTop = [34, 44, 60];
  const bootTop = [150, 44, 36];
  const below = [118, 38, 32];
  const deckCol = [96, 48, 40];
  const levels = (x) => [deckAt(x), -0.4, -1.4, -3.6, KEEL];
  const colors = [hullTop, bootTop, below, below];
  const xs = [];
  for (let x = SHIP_X0; x <= SHIP_X1 + 0.01; x += 2) xs.push(x);
  const at = (x, y, side) => [x, y, SHIP_Z + side * halfBeam(x, y)];
  for (let i = 0; i < xs.length - 1; i += 1) {
    const xa = xs[i];
    const xb = xs[i + 1];
    const la = levels(xa);
    const lb = levels(xb);
    [1, -1].forEach((side) => {
      for (let j = 0; j < la.length - 1; j += 1) {
        const p0 = at(xa, la[j + 1], side);
        const p1 = at(xb, lb[j + 1], side);
        const p2 = at(xb, lb[j], side);
        const p3 = at(xa, la[j], side);
        m.face(p0, p1, p2, p3, colors[j], PLAIN, [0, 0, side]);
      }
    });
    // the flat bottom and the deck
    m.face(at(xa, KEEL, 1), at(xb, KEEL, 1), at(xb, KEEL, -1), at(xa, KEEL, -1), below, PLAIN, [0, -1, 0]);
    m.face(at(xa, la[0], -1), at(xb, lb[0], -1), at(xb, lb[0], 1), at(xa, la[0], 1), deckCol, PLAIN, [0, 1, 0]);
  }
  // the stern's flat transom
  const ls = levels(SHIP_X0);
  for (let j = 0; j < ls.length - 1; j += 1) {
    m.face(at(SHIP_X0, ls[j + 1], -1), at(SHIP_X0, ls[j + 1], 1), at(SHIP_X0, ls[j], 1), at(SHIP_X0, ls[j], -1), colors[j], PLAIN, [-1, 0, 0]);
  }
  // a low bulwark round the bow
  for (let i = 0; i < xs.length - 1; i += 1) {
    if (xs[i] < 24) continue;
    [1, -1].forEach((side) => {
      const a0 = at(xs[i], deckAt(xs[i]), side);
      const b0 = at(xs[i + 1], deckAt(xs[i + 1]), side);
      const a1 = [a0[0], a0[1] + 1.4, a0[2]];
      const b1 = [b0[0], b0[1] + 1.4, b0[2]];
      m.face(a0, b0, b1, a1, hullTop, PLAIN, [0, 0, side]);
      m.face(b0, a0, a1, b1, hullTop, PLAIN, [0, 0, -side]);
    });
  }

  // accommodation block and bridge, aft
  const white = [216, 216, 210];
  const glass = [30, 38, 50];
  const ax0 = -40;
  const ax1 = -31;
  const aw = 5.6;
  m.box(ax0, 5, SHIP_Z - aw, ax1 - ax0, 15.6, aw * 2, white);
  for (let lvl = 0; lvl < 5; lvl += 1) {
    const y = 6.6 + lvl * 2.9;
    m.box(ax1, y, SHIP_Z - aw + 0.6, 0.08, 1.0, aw * 2 - 1.2, glass); // front windows
    m.box(ax0 + 0.8, y, SHIP_Z + aw, ax1 - ax0 - 1.6, 1.0, 0.08, glass); // side windows
    m.box(ax0 + 0.8, y, SHIP_Z - aw - 0.08, ax1 - ax0 - 1.6, 1.0, 0.08, glass);
  }
  m.box(ax0 + 1, 20.6, SHIP_Z - BEAM - 0.6, 7.5, 2.6, (BEAM + 0.6) * 2, white); // bridge with its wings
  m.box(ax0 + 8.5, 21.4, SHIP_Z - BEAM - 0.4, 0.08, 1.1, (BEAM + 0.4) * 2, glass); // bridge windows
  m.box(ax0 + 3.5, 23.2, SHIP_Z - 0.2, 0.4, 5, 0.4, [60, 64, 70]); // mast
  m.box(ax0 + 2.5, 26.6, SHIP_Z - 1.6, 2.4, 0.25, 3.2, [60, 64, 70]); // radar
  // funnel behind the bridge
  m.box(-43.2, 5, SHIP_Z - 2.2, 3.4, 19, 4.4, [44, 48, 56]);
  m.box(-43.3, 20.5, SHIP_Z - 2.3, 3.6, 1.6, 4.6, [176, 52, 40]);

  // hatch covers, lashing bridges and containers, bay by bay
  for (let bay = 0; bay < 5; bay += 1) {
    const x0 = -28 + bay * (L + 1.0);
    const x1 = x0 + L;
    const deckY = deckAt(x1);
    const room = Math.min(halfBeam(x0, deckY), halfBeam(x1, deckY)) * 2 - 0.8;
    const rows = Math.max(1, Math.min(6, Math.floor(room / (W + 0.08))));
    const width = rows * (W + 0.08);
    const z0 = SHIP_Z - width / 2;
    m.box(x0 - 0.2, deckY, z0 - 0.2, L + 0.4, 0.9, width + 0.4, [86, 92, 98]);
    if (bay > 0) {
      m.box(x0 - 0.75, deckY, z0 - 0.3, 0.3, 2.2 * H, width + 0.6, [120, 124, 128]);
    }
    const r = rng(100 + bay);
    for (let row = 0; row < rows; row += 1) {
      const tiers = 2 + Math.floor(r() * (bay === 4 ? 2 : 4));
      for (let t = 0; t < tiers; t += 1) {
        m.box(x0, deckY + 0.9 + t * H, z0 + row * (W + 0.08) + 0.04, L, H - 0.04, W, pick(), CONTAINER);
      }
    }
  }
}

// the yard gantry crane, in its own frame: it rolls along x
const RTG_Z0 = 4 - 2.2;
const RTG_Z1 = 4 + 6 * (W + 0.45) + 1.6;
const RTG_TOP = 17;

function buildGantry() {
  const m = mesh();
  const c = [196, 162, 76];
  const dark = [70, 70, 72];
  [RTG_Z0, RTG_Z1].forEach((z) => {
    [-3.4, 3.4].forEach((x) => m.box(x - 0.45, 0.9, z - 0.45, 0.9, RTG_TOP - 0.9, 0.9, c));
    m.box(-4.3, 0, z - 0.7, 8.6, 0.9, 1.4, dark); // wheels and sill
    m.box(-3.9, RTG_TOP - 1.2, z - 0.5, 7.8, 1.2, 1.0, c);
  });
  [-3.4, 3.4].forEach((x) => m.box(x - 0.5, RTG_TOP, RTG_Z0 - 0.6, 1.0, 1.3, RTG_Z1 - RTG_Z0 + 1.2, c));
  m.box(-3.9, RTG_TOP + 1.3, RTG_Z1 - 2.6, 7.8, 2.0, 2.6, [210, 210, 205]); // engine house
  return new Float32Array(m.v);
}

// the trolley, spreader and the box it carries: moves along z and up and down
function buildTrolley() {
  const m = mesh();
  m.box(-3.8, RTG_TOP + 1.3, -1.6, 7.6, 1.4, 3.2, [180, 150, 70]);
  return new Float32Array(m.v);
}

function buildLoad(withBox, color) {
  const m = mesh();
  m.box(-L / 2, 0, -W / 2, L, 0.35, W, [60, 60, 62]); // spreader
  if (withBox) m.box(-L / 2, -H + 0.02, -W / 2, L, H - 0.04, W, color, CONTAINER);
  return new Float32Array(m.v);
}

// one container, from its lowest corner
function buildBox(color) {
  const m = mesh();
  m.box(0, 0, 0, L, H - 0.04, W, color, CONTAINER);
  return new Float32Array(m.v);
}

// the block the crane works: 5 bays along x, 6 rows across z, up to 4 high
const BLOCK_Z = 4;
const BAYS = 5;
const ROWS = 6;
const MAX_TIERS = 4;
const bayX = (bay) => -33 + bay * (L + 1.0);
const rowZ = (row) => BLOCK_Z + row * (W + 0.45);

function buildBlock() {
  const r = rng(11);
  const stacks = [];
  for (let bay = 0; bay < BAYS; bay += 1) {
    for (let row = 0; row < ROWS; row += 1) {
      const edge = bay === 0 || bay === BAYS - 1;
      let tiers = Math.floor(r() * 5);
      if (edge) tiers = Math.min(tiers, 2);
      const boxes = [];
      for (let t = 0; t < tiers; t += 1) boxes.push(Math.floor(r() * BOX_COLORS.length));
      stacks.push(boxes);
    }
  }
  return stacks;
}

// four hoist cables, one unit tall: stretched to reach the trolley
function buildCables() {
  const m = mesh();
  [-2.5, 2.5].forEach((x) => [-0.9, 0.9].forEach((z) => m.box(x - 0.06, 0, z - 0.06, 0.12, 1, 0.12, [30, 30, 30])));
  return new Float32Array(m.v);
}

function buildTruck(color) {
  const m = mesh();
  m.box(L / 2 + 0.3, 0.5, -1.2, 3, 2.6, 2.4, [214, 214, 210]); // cab
  // windows: a band just outside the cab's walls and below its roof, so the two never share a surface
  m.box(L / 2 + 0.25, 2.1, -1.25, 3.1, 0.75, 2.5, [40, 46, 56]);
  m.box(-L / 2, 0.5, -1.15, L + 0.4, 0.5, 2.3, [50, 50, 54]); // chassis
  m.box(-L / 2, 0, -1.2, L + 3.6, 0.6, 2.4, [24, 24, 26]); // wheels
  m.box(-L / 2, 1.0, -W / 2, L, H - 0.04, W, color, CONTAINER);
  m.box(L / 2 + 3.25, 1.0, 0.7, 0.1, 0.4, 0.4, [255, 236, 200], LAMP); // headlights
  m.box(L / 2 + 3.25, 1.0, -1.1, 0.1, 0.4, 0.4, [255, 236, 200], LAMP);
  return new Float32Array(m.v);
}

// --- matrices ---------------------------------------------------------------
const mul = (a, b) => {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c += 1)
    for (let r = 0; r < 4; r += 1) {
      let s = 0;
      for (let k = 0; k < 4; k += 1) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
  return o;
};
const translate = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
const scaleY = (k) => new Float32Array([1, 0, 0, 0, 0, k, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const rotateY = (a) => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
};
const perspective = (fov, aspect, near, far) => {
  const f = 1 / Math.tan(fov / 2);
  const nf = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
};
const ortho = (l, r, b, t, n, f) =>
  new Float32Array([2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1]);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const lookAt = (eye, at, up) => {
  const z = norm(sub(eye, at));
  const x = norm(cross(up, z));
  const y = cross(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
};

// --- shaders ----------------------------------------------------------------
const VS = `
attribute vec3 aPos; attribute vec3 aNormal; attribute vec3 aColor; attribute vec4 aUv; attribute float aKind; attribute vec3 aTangent;
uniform mat4 uViewProj; uniform mat4 uModel; uniform mat4 uLight; uniform float uNormalOffset;
varying vec3 vWorld; varying vec3 vN; varying vec3 vT; varying vec3 vColor; varying vec4 vUv; varying float vKind; varying vec4 vLightPos;
void main() {
  vec4 w = uModel * vec4(aPos, 1.0);
  vWorld = w.xyz;
  vN = (uModel * vec4(aNormal, 0.0)).xyz;
  vT = (uModel * vec4(aTangent, 0.0)).xyz;
  vColor = pow(aColor, vec3(2.2));
  vUv = aUv;
  vKind = aKind;
  // look up the shadow from a point nudged off the surface, which keeps
  // soft shadows free of speckles and bands on surfaces the sun grazes
  vLightPos = uLight * (w + vec4(normalize(vN) * uNormalOffset, 0.0));
  gl_Position = uViewProj * w;
}`;

// Physically based shading: the sun with soft shadows, light from the sky
// (spherical harmonics) and blurred sky reflections, with surface detail maps
// for container steel, concrete and painted steel, and shade where things
// meet, read from a small height map of the yard.
const FS_BODY = `
varying vec3 vWorld; varying vec3 vN; varying vec3 vT; varying vec3 vColor; varying vec4 vUv; varying float vKind; varying vec4 vLightPos;
uniform vec3 uSun; uniform vec3 uSunCol; uniform vec3 uFog; uniform vec3 uEye; uniform vec3 uSH[9];
uniform sampler2D uShadow; uniform float uTexel; uniform float uShadowOn;
uniform sampler2D uHeight; uniform vec4 uHeightArea;
uniform sampler2D uSteelD; uniform sampler2D uSteelN; uniform sampler2D uGroundD; uniform sampler2D uGroundN;
uniform sampler2D uPaintD; uniform sampler2D uSky;
const float PI = 3.14159265;
float unpack(vec4 c) { return dot(c, vec4(1.0, 1.0/255.0, 1.0/65025.0, 1.0/16581375.0)); }
float tap(vec3 p, vec2 o) {
  float d = unpack(texture2D(uShadow, p.xy + o * uTexel * 2.2));
  return p.z - 0.0008 > d ? 0.0 : 1.0;
}
float shadowAt(vec3 p) {
  if (uShadowOn < 0.5) return 1.0;
  if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0) return 1.0;
  float s = tap(p, vec2(-0.94, -0.40)) + tap(p, vec2(0.95, -0.77)) + tap(p, vec2(-0.09, -0.93))
          + tap(p, vec2(0.34, 0.29)) + tap(p, vec2(-0.82, 0.54)) + tap(p, vec2(0.54, 0.84));
#if TAPS > 6
  s += tap(p, vec2(-0.38, -0.12)) + tap(p, vec2(0.44, -0.29)) + tap(p, vec2(-0.25, 0.92))
     + tap(p, vec2(0.97, 0.21)) + tap(p, vec2(-0.55, -0.80)) + tap(p, vec2(0.08, 0.52));
  return s / 12.0;
#else
  return s / 6.0;
#endif
}
vec3 skyLight(vec3 n) {
  vec3 c = uSH[0] + uSH[1] * n.y + uSH[2] * n.z + uSH[3] * n.x + uSH[4] * n.x * n.y + uSH[5] * n.y * n.z
         + uSH[6] * (3.0 * n.y * n.y - 1.0) + uSH[7] * n.x * n.z + uSH[8] * (n.x * n.x - n.z * n.z);
  return max(c, vec3(0.0));
}
vec3 skyReflect(vec3 d, float rough) {
  vec2 uv = vec2(atan(d.x, d.z) / (2.0 * PI) + 0.5, acos(clamp(d.y, -1.0, 1.0)) / PI);
  vec3 glossy = texture2D(uSky, vec2(uv.x, uv.y * 0.5)).rgb;
  vec3 dull = texture2D(uSky, vec2(uv.x, 0.5 + uv.y * 0.5)).rgb;
  vec3 c = mix(glossy, dull, smoothstep(0.15, 0.7, rough));
  return pow(c, vec3(2.2)) * 2.0;
}
float heightAt(vec2 xz) { return texture2D(uHeight, (xz - uHeightArea.xy) * uHeightArea.zw).r * 12.0; }
float occlusion(vec3 p, vec3 n) {
  if (n.y > 0.5) return 1.0 - 0.6 * clamp((heightAt(p.xz) - p.y) / 2.6, 0.0, 1.0);
  if (abs(n.y) < 0.5) return 1.0 - 0.55 * clamp((heightAt(p.xz + n.xz * 1.3) - p.y) / 4.0, 0.0, 1.0);
  return 0.7;
}
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
void main() {
  float kind = vKind;
  if (kind > 1.5 && kind < 2.5) { gl_FragColor = vec4(pow(aces(vColor * 1.6), vec3(1.0/2.2)), 1.0); return; }
  vec3 n = normalize(vN);
  vec3 t = normalize(vT - n * dot(vT, n));
  vec3 b = cross(n, t);
  vec2 m = vUv.xy * vUv.zw; // metres across the face
  vec3 albedo = vColor;
  float rough = 0.6;
  float metal = 0.0;
  vec3 rust = vec3(0.30, 0.12, 0.05);
  if (kind > 0.5 && kind < 1.5) {
    // each container picks its own part of the texture, so the rust and dents don't repeat box to box
    vec3 cell = floor(vWorld / vec3(12.2, 2.6, 2.89) + 0.001);
    float o = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
    vec2 mu = m / 1.2 + vec2(o * 7.0, o * 3.0);
    vec3 d = texture2D(uSteelD, mu).rgb;
    vec3 nm = texture2D(uSteelN, mu).rgb * 2.0 - 1.0;
    albedo *= 0.5 + 0.75 * d.r;
    albedo = mix(albedo, rust, d.b * 0.8);
    rough = d.g;
    metal = 0.15 * d.b;
    n = normalize(t * nm.x + b * nm.y + n * nm.z);
  } else if (kind > 3.5) {
    vec3 d = texture2D(uGroundD, m / 9.0).rgb;
    vec3 nm = texture2D(uGroundN, m / 9.0).rgb * 2.0 - 1.0;
    // a second, much larger sample breaks up the repeat
    float big = texture2D(uGroundD, m / 47.0 + 0.31).r;
    albedo *= (0.45 + 0.85 * d.r) * (0.75 + 0.5 * big);
    albedo = mix(albedo, vec3(0.05, 0.05, 0.055), d.b * 0.5);
    rough = d.g;
    n = normalize(t * nm.x + b * nm.y + n * nm.z);
  } else if (kind < 0.5) {
    vec3 d = texture2D(uPaintD, m / 3.0).rgb;
    albedo *= 0.7 + 0.4 * d.r;
    albedo = mix(albedo, rust, d.b * 0.3);
    rough = d.g;
  }
  vec3 v = normalize(uEye - vWorld);
  if (kind > 2.5 && kind < 3.5) {
    // the sea: a dark body with sky reflections, rippled
    float fade = 1.0 - smoothstep(40.0, 160.0, length(uEye - vWorld));
    vec2 wv = vec2(sin(vWorld.x * 0.21 + vWorld.z * 0.07) + 0.5 * sin(vWorld.x * 0.53 - vWorld.z * 0.31),
                   sin(vWorld.z * 0.27 - vWorld.x * 0.11) + 0.5 * sin(vWorld.z * 0.61 + vWorld.x * 0.19));
    vec3 wn = normalize(vec3(wv.x * 0.025 * fade, 1.0, wv.y * 0.025 * fade));
    float f = 0.02 + 0.98 * pow(1.0 - max(dot(wn, v), 0.0), 5.0);
    vec3 col = albedo * skyLight(wn) * 0.6 + skyReflect(reflect(-v, wn), 0.1) * f;
    vec3 h = normalize(uSun + v);
    col += uSunCol * pow(max(dot(wn, h), 0.0), 220.0) * 2.5;
    col = pow(aces(col), vec3(1.0/2.2));
    col = mix(col, uFog, smoothstep(90.0, 330.0, length(uEye - vWorld)));
    gl_FragColor = vec4(col, 1.0);
    return;
  }
  // darker edges, so each box reads on its own
  vec2 e = min(vUv.xy, 1.0 - vUv.xy) * vUv.zw;
  float edge = mix(0.7, 1.0, smoothstep(0.0, 0.12, min(e.x, e.y)));
  float ao = occlusion(vWorld, normalize(vN)) * edge;
  vec3 lp = vLightPos.xyz / vLightPos.w * 0.5 + 0.5;
  float sh = shadowAt(lp);
  vec3 l = uSun;
  vec3 h = normalize(l + v);
  float ndl = max(dot(n, l), 0.0);
  float ndv = max(dot(n, v), 0.001);
  float ndh = max(dot(n, h), 0.0);
  float vdh = max(dot(v, h), 0.0);
  float a = rough * rough;
  float a2 = a * a;
  float dd = ndh * ndh * (a2 - 1.0) + 1.0;
  float D = a2 / (PI * dd * dd);
  float k = (rough + 1.0) * (rough + 1.0) / 8.0;
  float G = (ndv / (ndv * (1.0 - k) + k)) * (ndl / (ndl * (1.0 - k) + k));
  vec3 F0 = mix(vec3(0.04), albedo, metal);
  vec3 F = F0 + (1.0 - F0) * pow(1.0 - vdh, 5.0);
  vec3 spec = D * G * F / (4.0 * ndv * max(ndl, 0.001));
  vec3 kd = (1.0 - F) * (1.0 - metal);
  vec3 col = (kd * albedo + spec * PI) * uSunCol * ndl * sh;
  // light from the sky, and its reflection (a quick fit for the split-sum terms)
  vec4 c0 = vec4(-1.0, -0.0275, -0.572, 0.022);
  vec4 c1 = vec4(1.0, 0.0425, 1.04, -0.04);
  vec4 r = rough * c0 + c1;
  float a004 = min(r.x * r.x, exp2(-9.28 * ndv)) * r.x + r.y;
  vec2 ab = vec2(-1.04, 1.04) * a004 + r.zw;
  vec3 specIbl = skyReflect(reflect(-v, n), rough) * (F0 * ab.x + ab.y);
  col += (albedo * (1.0 - metal) * skyLight(n) + specIbl) * ao;
  col = pow(aces(col * 0.95), vec3(1.0/2.2));
  // far away fades into the card's own colour, so the ground has no edge
  col = mix(col, uFog, smoothstep(90.0, 330.0, length(uEye - vWorld)));
  gl_FragColor = vec4(col, 1.0);
}`;

const precisionHeader = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`;

const SVS = `
attribute vec3 aPos; uniform mat4 uLight; uniform mat4 uModel;
void main() { gl_Position = uLight * uModel * vec4(aPos, 1.0); }`;

const SFS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
vec4 pack(float d) {
  vec4 e = fract(vec4(1.0, 255.0, 65025.0, 16581375.0) * d);
  return e - e.yzww * vec4(1.0/255.0, 1.0/255.0, 1.0/255.0, 0.0);
}
void main() { gl_FragColor = pack(gl_FragCoord.z); }`;

function program(gl, vs, fs) {
  const make = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, make(gl.VERTEX_SHADER, vs));
  gl.attachShader(p, make(gl.FRAGMENT_SHADER, fs));
  gl.bindAttribLocation(p, 0, "aPos");
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "link");
  return p;
}

export function createYard(gl, options = {}) {
  if (!gl) return null;
  const lite = !!options.lite; // phones: fewer shadow samples
  const main = program(gl, VS, `${precisionHeader}#define TAPS ${lite ? 6 : 12}\n${FS_BODY}`);
  const shade = program(gl, SVS, SFS);
  const loc = (p, n) => gl.getUniformLocation(p, n);
  const attr = ["aPos", "aNormal", "aColor", "aUv", "aKind", "aTangent"].map((n) => gl.getAttribLocation(main, n));
  const sizes = [3, 3, 3, 4, 1, 3];

  const upload = (data) => {
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return { buf, count: data.length / STRIDE };
  };
  const boxParts = BOX_COLORS.map((c) => upload(buildBox(c)));
  const still = buildStatic();
  const parts = {
    yard: upload(still.data),
    gantry: upload(buildGantry()),
    trolley: upload(buildTrolley()),
    empty: upload(buildLoad(false)),
    cables: upload(buildCables()),
    truckA: upload(buildTruck(BOX_COLORS[0])),
    truckB: upload(buildTruck(BOX_COLORS[1])),
  };

  // shadow map: depth packed into an ordinary colour texture, so it works everywhere
  const size = options.shadowSize || 1024;
  const shadowTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, shadowTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const depth = gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, size, size);
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, shadowTex, 0);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  const shadowOn = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  // surface detail textures: a flat stand-in until each picture has loaded
  const aniso =
    gl.getExtension("EXT_texture_filter_anisotropic") || gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic");
  const makeTexture = (rgba) => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(rgba));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return tex;
  };
  const textures = {
    steelD: makeTexture([184, 120, 0, 255]),
    steelN: makeTexture([128, 128, 255, 255]),
    groundD: makeTexture([158, 224, 0, 255]),
    groundN: makeTexture([128, 128, 255, 255]),
    paintD: makeTexture([189, 128, 0, 255]),
    sky: makeTexture([120, 110, 100, 255]),
  };
  // a picture is an <img> or { width, height, data } with RGBA bytes
  const setImage = (name, img) => {
    const tex = textures[name];
    if (!tex || !img) return;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (img.data) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, img.width, img.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, img.data);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    if (name === "sky") {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return;
    }
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, lite ? 2 : 8);
  };

  // a soft height map of the yard, for the shade where containers stand close
  // together and where they meet the ground; redrawn when the crane moves a box
  const HM_W = 256;
  const HM_D = 160;
  const HM_X0 = -64;
  const HM_Z0 = -48;
  const HM_CELL = 0.5;
  const heightTex = gl.createTexture();
  const heights = new Float32Array(HM_W * HM_D);
  const blurred = new Float32Array(HM_W * HM_D);
  const bytes = new Uint8Array(HM_W * HM_D * 4);
  gl.bindTexture(gl.TEXTURE_2D, heightTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, HM_W, HM_D, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const blurPass = (src, dst, dx, dy, radius) => {
    for (let z = 0; z < HM_D; z += 1)
      for (let x = 0; x < HM_W; x += 1) {
        let sum = 0;
        let n = 0;
        for (let k = -radius; k <= radius; k += 1) {
          const xx = x + k * dx;
          const zz = z + k * dy;
          if (xx < 0 || zz < 0 || xx >= HM_W || zz >= HM_D) continue;
          sum += src[zz * HM_W + xx];
          n += 1;
        }
        dst[z * HM_W + x] = sum / n;
      }
  };
  const drawHeights = (rects) => {
    heights.fill(0);
    rects.forEach(([x, z, w, d, h]) => {
      const x0 = Math.max(0, Math.floor((x - HM_X0) / HM_CELL));
      const x1 = Math.min(HM_W, Math.ceil((x + w - HM_X0) / HM_CELL));
      const z0 = Math.max(0, Math.floor((z - HM_Z0) / HM_CELL));
      const z1 = Math.min(HM_D, Math.ceil((z + d - HM_Z0) / HM_CELL));
      for (let zz = z0; zz < z1; zz += 1)
        for (let xx = x0; xx < x1; xx += 1) heights[zz * HM_W + xx] = Math.max(heights[zz * HM_W + xx], h);
    });
    blurPass(heights, blurred, 1, 0, 4);
    blurPass(blurred, heights, 0, 1, 4);
    for (let i = 0; i < heights.length; i += 1) {
      const v = Math.min(255, Math.round((heights[i] / 12) * 255));
      bytes[i * 4] = v;
      bytes[i * 4 + 1] = v;
      bytes[i * 4 + 2] = v;
      bytes[i * 4 + 3] = 255;
    }
    gl.bindTexture(gl.TEXTURE_2D, heightTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, HM_W, HM_D, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
  };

  // light from the golden-hour sky: the shader evaluates the polynomials, so
  // the basis constants are folded into the colours here
  const SH_K = [0.282095, 0.488603, 0.488603, 0.488603, 1.092548, 1.092548, 0.315392, 1.092548, 0.546274];
  const shFlat = new Float32Array(27);
  SKY_SH.forEach((c, i) => {
    for (let k = 0; k < 3; k += 1) shFlat[i * 3 + k] = c[k] * SH_K[i];
  });

  // late-afternoon sun, low in the west
  const sun = norm(SKY_SUN);
  const lightView = lookAt([sun[0] * 120, sun[1] * 120, sun[2] * 120], [0, 0, 4], [0, 1, 0]);
  const lightMat = mul(ortho(-80, 80, -60, 60, 10, 260), lightView);

  let width = 1;
  let height = 1;

  const bind = (part, shadowPass) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, part.buf);
    if (shadowPass) {
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, STRIDE * 4, 0);
      return;
    }
    let off = 0;
    attr.forEach((a, i) => {
      if (a >= 0) {
        gl.enableVertexAttribArray(a);
        gl.vertexAttribPointer(a, sizes[i], gl.FLOAT, false, STRIDE * 4, off * 4);
      }
      off += sizes[i];
    });
  };

  // The crane's work, one job after another: roll along the block to a bay,
  // run the trolley across to a stack, lower the spreader and lift its top
  // container, carry it across the rows and set it down on another stack.
  // The containers really move, so the block slowly changes as it works.
  const stacks = buildBlock();
  let heightsDirty = true;
  const stackAt = (bay, row) => stacks[bay * ROWS + row];
  const RAISED = RTG_TOP - 1.2;
  const JOB = 17; // seconds per job
  const pickRand = rng(5);
  let job = null;

  const planJob = (start, fromBay, fromZ) => {
    // a bay with a box to lift and room to set it down
    for (let tries = 0; tries < 40; tries += 1) {
      const bay = Math.floor(pickRand() * BAYS);
      if (bay === fromBay && tries < 20) continue;
      const rows = [...Array(ROWS).keys()];
      const full = rows.filter((row) => stackAt(bay, row).length > 0);
      const room = rows.filter((row) => stackAt(bay, row).length < MAX_TIERS);
      if (!full.length || !room.length) continue;
      const pick = full[Math.floor(pickRand() * full.length)];
      const choices = room.filter((row) => row !== pick);
      if (!choices.length) continue;
      const drop = choices[Math.floor(pickRand() * choices.length)];
      return { start, fromBay, fromZ, bay, pick, drop, box: null, grabbed: false, placed: false };
    }
    return { start, fromBay, fromZ, bay: fromBay, pick: -1, drop: -1, box: null, grabbed: true, placed: true };
  };

  const ease = (k) => {
    const c = Math.min(1, Math.max(0, k));
    return c * c * (3 - 2 * c);
  };

  const layout = (t) => {
    if (!job) job = planJob(t, 2, rowZ(2) + W / 2);
    while (t >= job.start + JOB) {
      // finish the job's moves in case frames were skipped
      if (!job.grabbed && job.pick >= 0) job.box = stackAt(job.bay, job.pick).pop();
      if (!job.placed && job.box != null) stackAt(job.bay, job.drop).push(job.box);
      heightsDirty = true;
      job = planJob(job.start + JOB, job.bay, job.drop >= 0 ? rowZ(job.drop) + W / 2 : job.fromZ);
    }
    const k = t - job.start;
    const centreX = (bay) => bayX(bay) + L / 2;
    const gx = centreX(job.fromBay) + (centreX(job.bay) - centreX(job.fromBay)) * ease(k / 6);
    const pickZ = job.pick >= 0 ? rowZ(job.pick) + W / 2 : job.fromZ;
    const dropZ = job.drop >= 0 ? rowZ(job.drop) + W / 2 : job.fromZ;
    const pickH = job.pick >= 0 ? (stackAt(job.bay, job.pick).length + (job.grabbed ? 1 : 0)) * H : RAISED;
    const dropH = job.drop >= 0 ? (stackAt(job.bay, job.drop).length + (job.placed ? 0 : 1)) * H : RAISED;
    let tz = job.fromZ;
    let hoistY = RAISED;
    if (k >= 6 && k < 8) tz = job.fromZ + (pickZ - job.fromZ) * ease((k - 6) / 2);
    else if (k >= 8 && k < 11) {
      tz = pickZ;
      // down to the top box, a short pause, and back up
      const d = k < 9.5 ? ease((k - 8) / 1.5) : 1 - ease((k - 9.5) / 1.5);
      hoistY = RAISED + (pickH - RAISED) * d;
      if (k >= 9.5 && !job.grabbed) {
        job.box = job.pick >= 0 ? stackAt(job.bay, job.pick).pop() : null;
        job.grabbed = true;
        heightsDirty = true;
      }
    } else if (k >= 11 && k < 13.5) tz = pickZ + (dropZ - pickZ) * ease((k - 11) / 2.5);
    else if (k >= 13.5) {
      tz = dropZ;
      const d = k < 15 ? ease((k - 13.5) / 1.5) : 1 - ease((k - 15) / 1.5);
      hoistY = RAISED + (dropH - RAISED) * d;
      if (k >= 15 && !job.placed) {
        if (job.box != null) stackAt(job.bay, job.drop).push(job.box);
        job.box = null;
        job.placed = true;
        heightsDirty = true;
      }
    }

    const lane = (speed, offset) => {
      const span = 130;
      const p = ((t * speed + offset) % span + span) % span;
      return p - span / 2;
    };
    const list = [
      { part: parts.gantry, model: translate(gx, 0, 0) },
      { part: parts.trolley, model: translate(gx, 0, tz) },
      { part: parts.empty, model: translate(gx, hoistY, tz) },
      { part: parts.cables, model: mul(translate(gx, hoistY + 0.35, tz), scaleY(RTG_TOP + 1.3 - hoistY - 0.35)) },
      { part: parts.truckA, model: translate(lane(7, 0), 0, -2.6) },
      { part: parts.truckB, model: mul(translate(-lane(5.5, 50), 0, 0.6), rotateY(Math.PI)) },
    ];
    if (job.box != null && job.grabbed && !job.placed) {
      list.push({ part: boxParts[job.box], model: translate(gx - L / 2, hoistY - H + 0.02, tz - W / 2) });
    }
    // the block's containers, as they stand now
    for (let bay = 0; bay < BAYS; bay += 1) {
      for (let row = 0; row < ROWS; row += 1) {
        stackAt(bay, row).forEach((c, tier) => {
          list.push({ part: boxParts[c], model: translate(bayX(bay), tier * H, rowZ(row)) });
        });
      }
    }
    return list;
  };

  const identity = translate(0, 0, 0);

  const resize = (w, h) => {
    width = Math.max(1, w);
    height = Math.max(1, h);
  };

  // view: { yaw, pitch, time }
  const render = (view) => {
    const t = view.time || 0;
    const moving = [{ part: parts.yard, model: identity }, ...layout(t)];
    if (heightsDirty) {
      heightsDirty = false;
      const rects = still.footprints.slice();
      for (let bay = 0; bay < BAYS; bay += 1)
        for (let row = 0; row < ROWS; row += 1) {
          const n = stackAt(bay, row).length;
          if (n) rects.push([bayX(bay), rowZ(row), L, W, n * H]);
        }
      drawHeights(rects);
    }
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);

    if (shadowOn) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.viewport(0, 0, size, size);
      gl.clearColor(1, 1, 1, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(shade);
      gl.uniformMatrix4fv(loc(shade, "uLight"), false, lightMat);
      moving.forEach(({ part, model }) => {
        gl.uniformMatrix4fv(loc(shade, "uModel"), false, model);
        bind(part, true);
        gl.drawArrays(gl.TRIANGLES, 0, part.count);
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    gl.viewport(0, 0, width, height);
    gl.clearColor(FOG[0], FOG[1], FOG[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const target = view.target || [0, 2, 7];
    const dist = view.distance || 138;
    const eye = [
      target[0] + Math.sin(view.yaw) * Math.cos(view.pitch) * dist,
      target[1] + Math.sin(view.pitch) * dist,
      target[2] + Math.cos(view.yaw) * Math.cos(view.pitch) * dist,
    ];
    const viewProj = mul(perspective(((width < height * 1.5 ? 36 : 30) * Math.PI) / 180, width / height, 2, 800), lookAt(eye, target, [0, 1, 0]));
    gl.useProgram(main);
    gl.uniformMatrix4fv(loc(main, "uViewProj"), false, viewProj);
    gl.uniformMatrix4fv(loc(main, "uLight"), false, lightMat);
    gl.uniform1f(loc(main, "uNormalOffset"), (160 / size) * 2.5);
    gl.uniform3fv(loc(main, "uSun"), sun);
    gl.uniform3fv(loc(main, "uSunCol"), [2.6, 1.8, 1.15]);
    gl.uniform3fv(loc(main, "uSH"), shFlat);
    gl.uniform4f(loc(main, "uHeightArea"), HM_X0, HM_Z0, 1 / (HM_W * HM_CELL), 1 / (HM_D * HM_CELL));
    gl.uniform3fv(loc(main, "uFog"), FOG);
    gl.uniform3fv(loc(main, "uEye"), eye);
    gl.uniform1f(loc(main, "uTexel"), 1 / size);
    gl.uniform1f(loc(main, "uShadowOn"), shadowOn ? 1 : 0);
    [
      ["uShadow", shadowTex],
      ["uHeight", heightTex],
      ["uSteelD", textures.steelD],
      ["uSteelN", textures.steelN],
      ["uGroundD", textures.groundD],
      ["uGroundN", textures.groundN],
      ["uPaintD", textures.paintD],
      ["uSky", textures.sky],
    ].forEach(([name, tex], unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(loc(main, name), unit);
    });
    moving.forEach(({ part, model }) => {
      gl.uniformMatrix4fv(loc(main, "uModel"), false, model);
      bind(part, false);
      gl.drawArrays(gl.TRIANGLES, 0, part.count);
    });
  };

  const dispose = () => {
    Object.values(parts).forEach((p) => gl.deleteBuffer(p.buf));
    boxParts.forEach((p) => gl.deleteBuffer(p.buf));
    gl.deleteTexture(shadowTex);
    gl.deleteTexture(heightTex);
    Object.values(textures).forEach((tex) => gl.deleteTexture(tex));
    gl.deleteRenderbuffer(depth);
    gl.deleteFramebuffer(fbo);
    gl.deleteProgram(main);
    gl.deleteProgram(shade);
  };

  return { resize, render, dispose, setImage };
}
