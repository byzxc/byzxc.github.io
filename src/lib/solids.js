// Floating 3D shapes for the page background: a cube, a crystal, a twenty-
// sided gem, a pyramid and a ring. Each is a list of corners and flat faces,
// drawn with a simple light so they read as solid glass.

const PHI = (1 + Math.sqrt(5)) / 2;

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

// scale to a radius of 1, then work out each face's outward normal once
function solid(verts, faces, anchorOf = () => [0, 0, 0]) {
  const r = Math.max(...verts.map((v) => Math.hypot(v[0], v[1], v[2])));
  const v = verts.map((p) => [p[0] / r, p[1] / r, p[2] / r]);
  const normals = faces.map((f) => {
    const c = f.reduce((s, i) => [s[0] + v[i][0] / f.length, s[1] + v[i][1] / f.length, s[2] + v[i][2] / f.length], [0, 0, 0]);
    let n = unit(cross(sub(v[f[1]], v[f[0]]), sub(v[f[2]], v[f[0]])));
    if (dot(n, sub(c, anchorOf(c))) < 0) n = [-n[0], -n[1], -n[2]];
    return n;
  });
  return { v, faces, normals };
}

const cube = solid(
  [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => [x, y, z]))),
  [
    [0, 1, 3, 2],
    [4, 6, 7, 5],
    [0, 4, 5, 1],
    [2, 3, 7, 6],
    [0, 2, 6, 4],
    [1, 5, 7, 3],
  ]
);

const crystal = solid(
  [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1.5, 0],
    [0, -1.5, 0],
    [0, 0, 1],
    [0, 0, -1],
  ],
  [
    [0, 2, 4],
    [0, 4, 3],
    [0, 3, 5],
    [0, 5, 2],
    [1, 4, 2],
    [1, 3, 4],
    [1, 5, 3],
    [1, 2, 5],
  ]
);

const gem = solid(
  [
    [-1, PHI, 0],
    [1, PHI, 0],
    [-1, -PHI, 0],
    [1, -PHI, 0],
    [0, -1, PHI],
    [0, 1, PHI],
    [0, -1, -PHI],
    [0, 1, -PHI],
    [PHI, 0, -1],
    [PHI, 0, 1],
    [-PHI, 0, -1],
    [-PHI, 0, 1],
  ],
  [
    [0, 11, 5],
    [0, 5, 1],
    [0, 1, 7],
    [0, 7, 10],
    [0, 10, 11],
    [1, 5, 9],
    [5, 11, 4],
    [11, 10, 2],
    [10, 7, 6],
    [7, 1, 8],
    [3, 9, 4],
    [3, 4, 2],
    [3, 2, 6],
    [3, 6, 8],
    [3, 8, 9],
    [4, 9, 5],
    [2, 4, 11],
    [6, 2, 10],
    [8, 6, 7],
    [9, 8, 1],
  ]
);

const pyramid = solid(
  [
    [1, 1, 1],
    [1, -1, -1],
    [-1, 1, -1],
    [-1, -1, 1],
  ],
  [
    [0, 1, 2],
    [0, 3, 1],
    [0, 2, 3],
    [1, 3, 2],
  ]
);

const ring = (() => {
  const U = 16;
  const V = 7;
  const R = 1;
  const r = 0.36;
  const verts = [];
  for (let i = 0; i < U; i += 1) {
    const u = (i / U) * Math.PI * 2;
    for (let j = 0; j < V; j += 1) {
      const w = (j / V) * Math.PI * 2;
      verts.push([(R + r * Math.cos(w)) * Math.cos(u), r * Math.sin(w), (R + r * Math.cos(w)) * Math.sin(u)]);
    }
  }
  const faces = [];
  for (let i = 0; i < U; i += 1) {
    for (let j = 0; j < V; j += 1) {
      const a = i * V + j;
      const b = ((i + 1) % U) * V + j;
      const c = ((i + 1) % U) * V + ((j + 1) % V);
      const d = i * V + ((j + 1) % V);
      faces.push([a, b, c, d]);
    }
  }
  // a ring face points away from the middle of the tube, not from the centre
  return solid(verts, faces, (c) => {
    const l = Math.hypot(c[0], c[2]) || 1;
    return [(c[0] / l) * (R / (R + r)), 0, (c[2] / l) * (R / (R + r))];
  });
})();

export const SHAPES = [cube, crystal, gem, pyramid, ring];

// teal, indigo and violet, as red, green and blue
export const SHAPE_TINTS = [
  [94, 234, 212],
  [129, 140, 248],
  [192, 132, 252],
];

// light from the upper left, a little in front
const LIGHT = unit([-0.5, 0.75, -0.6]);

const rotate = (p, cx, sx, cy, sy) => {
  // turn about x, then about y
  const y1 = p[1] * cx - p[2] * sx;
  const z1 = p[1] * sx + p[2] * cx;
  return [p[0] * cy + z1 * sy, y1, -p[0] * sy + z1 * cy];
};

// Draws one shape. `at` is its centre in camera space (x right, y up, z away),
// `project` turns a camera-space point into screen coordinates, and `fade`
// scales how strongly it shows. Returns false when it is too close to draw.
export function drawSolid(ctx, shape, tint, at, size, angleX, angleY, fade, project) {
  const cx = Math.cos(angleX);
  const sx = Math.sin(angleX);
  const cy = Math.cos(angleY);
  const sy = Math.sin(angleY);
  const pts = shape.v.map((p) => {
    const q = rotate(p, cx, sx, cy, sy);
    return [at[0] + q[0] * size, at[1] + q[1] * size, at[2] + q[2] * size];
  });
  if (pts.some((p) => p[2] < 1.2)) return false;
  const scr = pts.map(project);

  const front = [];
  const back = [];
  shape.faces.forEach((f, i) => {
    const n = rotate(shape.normals[i], cx, sx, cy, sy);
    let depth = 0;
    let mx = 0;
    let my = 0;
    f.forEach((k) => {
      mx += pts[k][0];
      my += pts[k][1];
      depth += pts[k][2];
    });
    const centre = [mx / f.length, my / f.length, depth / f.length];
    const face = { f, depth: centre[2], light: 0.3 + 0.7 * Math.max(0, dot(n, LIGHT)) };
    if (dot(n, centre) < 0) front.push(face);
    else back.push(face);
  });
  const trace = (f) => {
    ctx.beginPath();
    ctx.moveTo(scr[f[0]][0], scr[f[0]][1]);
    for (let k = 1; k < f.length; k += 1) ctx.lineTo(scr[f[k]][0], scr[f[k]][1]);
    ctx.closePath();
  };

  const [r, g, b] = tint;
  ctx.lineWidth = 1;
  // the far side shows faintly through the glass
  ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(0.12 * fade).toFixed(3)})`;
  back.forEach((face) => {
    trace(face.f);
    ctx.stroke();
  });
  front.sort((p, q) => q.depth - p.depth);
  front.forEach((face) => {
    const l = face.light;
    trace(face.f);
    ctx.fillStyle = `rgba(${Math.round(r * l)}, ${Math.round(g * l)}, ${Math.round(b * l)}, ${(0.24 * fade).toFixed(3)})`;
    ctx.fill();
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${((0.25 + 0.35 * l) * fade).toFixed(3)})`;
    ctx.stroke();
  });
  return true;
}
