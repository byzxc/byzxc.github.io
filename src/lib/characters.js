// The cartoon mascots that float over the background landscape: an original
// little character drawn in code in the site's own colours, in six variants.
// They are laid out on a sheet of 160 px cells: row 0 holds the bodies, row 1
// the left hands, row 2 the right hands, and row 3 the shadow in its first cell.

export const CELL = 160;
export const CHARACTER_COUNT = 6;

const INK = "#1e2338";

// colours from light at the top to deep at the bottom, and a face for each
const MASCOTS = [
  { top: "#99f6e4", bottom: "#0d9488", face: "happy" },
  { top: "#ddd6fe", bottom: "#7c3aed", face: "wink" },
  { top: "#c7d2fe", bottom: "#4f46e5", face: "smile" },
  { top: "#bbf7d0", bottom: "#16a34a", face: "wow" },
  { top: "#fde68a", bottom: "#d97706", face: "grin" },
  { top: "#bae6fd", bottom: "#0284c7", face: "sleepy" },
];

function bodyPath(ctx) {
  // a soft gumdrop: round on top, wider and flatter at the bottom
  ctx.beginPath();
  ctx.moveTo(80, 38);
  ctx.bezierCurveTo(118, 38, 142, 72, 144, 108);
  ctx.bezierCurveTo(146, 138, 120, 148, 80, 148);
  ctx.bezierCurveTo(40, 148, 14, 138, 16, 108);
  ctx.bezierCurveTo(18, 72, 42, 38, 80, 38);
  ctx.closePath();
}

function shade(ctx, cx, cy, r) {
  // the light comes from the upper left, so the lower right sits in shadow
  const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r * 1.25);
  g.addColorStop(0, "rgba(255, 255, 255, 0)");
  g.addColorStop(0.7, "rgba(0, 0, 0, 0)");
  g.addColorStop(1, "rgba(0, 0, 0, 0.28)");
  return g;
}

function eye(ctx, x, y, open) {
  if (open) {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(x, y, 8.5, 11.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(x - 2.5, y - 4, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 2.5, y + 3.5, 1.4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // a closed, happy eye: an upside-down U
    ctx.beginPath();
    ctx.arc(x, y + 3, 8, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  }
}

function face(ctx, kind) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  const left = 59;
  const right = 101;
  const ey = 98;
  if (kind === "sleepy") {
    [left, right].forEach((x) => {
      ctx.beginPath();
      ctx.moveTo(x - 8, ey + 2);
      ctx.lineTo(x + 8, ey + 2);
      ctx.stroke();
    });
  } else {
    eye(ctx, left, ey, kind !== "smile");
    eye(ctx, right, ey, kind !== "smile" && kind !== "wink");
  }
  // rosy cheeks
  ctx.fillStyle = "rgba(251, 113, 133, 0.45)";
  [44, 116].forEach((x) => {
    ctx.beginPath();
    ctx.ellipse(x, 116, 9, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.strokeStyle = INK;
  if (kind === "wow") {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(80, 121, 5, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "grin") {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(68, 113);
    ctx.quadraticCurveTo(80, 116, 92, 113);
    ctx.quadraticCurveTo(90, 129, 80, 129);
    ctx.quadraticCurveTo(70, 129, 68, 113);
    ctx.fill();
    ctx.fillStyle = "#fb7185";
    ctx.beginPath();
    ctx.ellipse(80, 125, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "sleepy") {
    ctx.beginPath();
    ctx.arc(80, 116, 5, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(80, 112, 8, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();
  }
}

function drawMascotBody(ctx, m) {
  // antenna, behind the body
  ctx.strokeStyle = m.bottom;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(80, 44);
  ctx.quadraticCurveTo(82, 26, 92, 16);
  ctx.stroke();
  const glow = ctx.createRadialGradient(93, 14, 0, 93, 14, 14);
  glow.addColorStop(0, "rgba(255, 255, 255, 0.95)");
  glow.addColorStop(0.35, m.top);
  glow.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(93, 14, 14, 0, Math.PI * 2);
  ctx.fill();

  const fill = ctx.createLinearGradient(0, 38, 0, 148);
  fill.addColorStop(0, m.top);
  fill.addColorStop(1, m.bottom);
  bodyPath(ctx);
  ctx.fillStyle = fill;
  ctx.fill();
  bodyPath(ctx);
  ctx.fillStyle = shade(ctx, 80, 98, 66);
  ctx.fill();
  // a soft shine on the upper left
  ctx.save();
  ctx.translate(54, 64);
  ctx.rotate(-0.6);
  ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
  ctx.beginPath();
  ctx.ellipse(0, 0, 16, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  face(ctx, m.face);
}

function drawMascotHand(ctx, m) {
  const fill = ctx.createLinearGradient(0, 58, 0, 102);
  fill.addColorStop(0, m.top);
  fill.addColorStop(1, m.bottom);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(80, 80, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = shade(ctx, 80, 80, 21);
  ctx.beginPath();
  ctx.arc(80, 80, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
  ctx.beginPath();
  ctx.ellipse(73, 72, 6, 3.5, -0.6, 0, Math.PI * 2);
  ctx.fill();
}

// Draws the mascot sheet once, at `scale` times the cell size for sharp edges.
export function buildMascotSheet(scale = 2) {
  const sheet = document.createElement("canvas");
  sheet.width = CELL * CHARACTER_COUNT * scale;
  sheet.height = CELL * 4 * scale;
  const ctx = sheet.getContext("2d");
  if (!ctx) return null;
  MASCOTS.forEach((m, i) => {
    [0, 1, 2].forEach((row) => {
      ctx.setTransform(scale, 0, 0, scale, i * CELL * scale, row * CELL * scale);
      if (row === 0) drawMascotBody(ctx, m);
      else drawMascotHand(ctx, m);
    });
  });
  ctx.setTransform(scale, 0, 0, scale, 0, 3 * CELL * scale);
  const g = ctx.createRadialGradient(80, 80, 0, 80, 80, 48);
  g.addColorStop(0, "rgba(0, 0, 0, 0.45)");
  g.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = g;
  ctx.save();
  ctx.translate(80, 80);
  ctx.scale(1, 0.4);
  ctx.translate(-80, -80);
  ctx.beginPath();
  ctx.arc(80, 80, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  return { image: sheet, cell: CELL * scale };
}

// Draws one mascot from the sheet at (x, y), d pixels across: its body, a hand
// on each side (one waving), and its shadow at shadowY when one is given.
// i offsets its little movements from the others; spin turns it during a jump;
// lean tips it toward the way it is going.
export function drawMascot(ctx, sheet, { who, x, y, d, t, i, spin = 0, lean = 0, shadowY = null, shadowAlpha = 0.5 }) {
  const c = sheet.cell;
  const sprite = (row, sx, sy, size, angle, col = who) => {
    ctx.save();
    ctx.translate(sx, sy);
    if (angle) ctx.rotate(angle);
    ctx.drawImage(sheet.image, col * c, row * c, c, c, -size / 2, -size / 2, size, size);
    ctx.restore();
  };
  const alpha = ctx.globalAlpha;
  if (shadowY !== null) {
    ctx.globalAlpha = alpha * shadowAlpha;
    sprite(3, x, shadowY, d, 0, 0);
    ctx.globalAlpha = alpha;
  }
  const tilt = lean + Math.sin(t * 0.9 + i) * 0.06 + spin;
  const hand = d * 0.42;
  const wave = Math.sin(t * 2.6 + i * 2.1);
  sprite(1, x - d * 0.66, y + d * 0.14 + Math.sin(t * 1.9 + i) * d * 0.05, hand, -0.15 + Math.sin(t * 1.4 + i) * 0.12 + spin);
  sprite(0, x, y, d, tilt);
  sprite(2, x + d * 0.66, y + d * (0.02 - 0.08 * wave), hand, 0.1 + wave * 0.45 + spin);
}
