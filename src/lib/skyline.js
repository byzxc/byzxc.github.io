// A WebGL scene for the page background: a skyline of glowing columns laid
// out like a contribution graph, standing on a polished floor.
//
// What it does, and where:
// - Procedural instancing: one box is drawn many times in a single call; each
//   copy works out its own height and glow from a hash of its grid cell, so
//   the field never repeats and costs no memory per column.
// - PBR textures: a small normal and roughness texture is painted once on the
//   GPU at start-up, and the columns and floor are lit with a metal and
//   roughness model (GGX).
// - Planar reflection: the columns and sky are drawn upside down into their
//   own texture, which the floor reads back, blurred by its roughness.
// - Emissive bloom: the bright tops are picked out, blurred at low resolution
//   and added back.
// - Volumetric light: shafts are traced from the light low in the sky past the
//   columns, by blurring a low-resolution picture of the light toward it.
// - Colour grading: a filmic tone curve, a teal and violet split tone, a
//   vignette and a little grain.
//
// Plain WebGL 1 with the instancing extension, so it runs on most phones. The
// caller picks a quality tier; the low tier draws fewer columns at a lower
// resolution with fewer samples.

export const QUALITY = {
  high: { scale: 1, maxDpr: 1.5, refl: 0.5, rays: 40, cols: 41, rows: 30, bloomPasses: 2, fps: 60 },
  low: { scale: 0.7, maxDpr: 1, refl: 0.35, rays: 20, cols: 25, rows: 20, bloomPasses: 1, fps: 30 },
};

export const SPACING = 1.0; // distance between columns
export const CAM_HEIGHT = 4.6;
const FOV = 50; // degrees, vertical
const NEAR_ROW = 3.5; // distance in front of the camera to the first row
const MAX_RIPPLES = 4;

// the light sits low over the far end of the field, off to the right, away
// from the text, but kept on screen on narrow phone screens too
const lightDir = (tanX) => normalize3([Math.min(0.42, tanX * 0.55), 0.03, -1]);

/* small vector and matrix helpers ---------------------------------------- */

function normalize3(v) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}
function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function perspective(fovy, aspect, near, far) {
  const f = 1 / Math.tan(fovy / 2);
  const nf = 1 / (near - far);
  return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
}
function lookAt(eye, target) {
  const f = normalize3([target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]]);
  const r = normalize3(cross(f, [0, 1, 0]));
  const u = cross(r, f);
  const view = [
    r[0], u[0], -f[0], 0,
    r[1], u[1], -f[1], 0,
    r[2], u[2], -f[2], 0,
    -(r[0] * eye[0] + r[1] * eye[1] + r[2] * eye[2]),
    -(u[0] * eye[0] + u[1] * eye[1] + u[2] * eye[2]),
    f[0] * eye[0] + f[1] * eye[1] + f[2] * eye[2],
    1,
  ];
  return { view, right: r, up: u, fwd: f };
}
function multiply(a, b) {
  const out = new Array(16);
  for (let c = 0; c < 4; c += 1) {
    for (let r = 0; r < 4; r += 1) {
      out[c * 4 + r] =
        a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
  }
  return out;
}

/* shaders ----------------------------------------------------------------- */

const COMMON = `
precision highp float;
uniform vec3 uLight;
uniform float uOutScale;
const vec3 SKY_TOP = vec3(0.004, 0.006, 0.014);
const vec3 SKY_HORIZON = vec3(0.016, 0.014, 0.045);
const vec3 LIGHT_COLOR = vec3(0.62, 0.55, 1.0);
const vec3 FOG = vec3(0.011, 0.01, 0.028);
vec3 skyColor(vec3 dir, float lightOnly) {
  float h = clamp(dir.y, -1.0, 1.0);
  vec3 base = mix(SKY_HORIZON, SKY_TOP, smoothstep(0.0, 0.45, h));
  float d = max(dot(dir, uLight), 0.0);
  vec3 sun = LIGHT_COLOR * (pow(d, 900.0) * 10.0 + pow(d, 220.0) * mix(0.5, 0.2, lightOnly));
  vec3 halo = LIGHT_COLOR * pow(d, 14.0) * 0.05;
  return mix(base + halo, vec3(0.0), lightOnly) + sun;
}
`;

const SKY_VS = `
attribute vec2 aPos;
varying vec2 vNdc;
void main() {
  vNdc = aPos;
  gl_Position = vec4(aPos, 0.9999, 1.0);
}
`;

const SKY_FS = `${COMMON}
varying vec2 vNdc;
uniform vec3 uRight;
uniform vec3 uUp;
uniform vec3 uFwd;
uniform vec2 uTan;
uniform float uMirror;
uniform float uLightOnly;
void main() {
  vec3 dir = normalize(uFwd + vNdc.x * uTan.x * uRight + vNdc.y * uTan.y * uUp);
  dir.y *= uMirror;
  gl_FragColor = vec4(skyColor(dir, uLightOnly) * uOutScale, 1.0);
}
`;

// the columns: one box, drawn once per grid cell
const BOX_VS = `
precision highp float;
attribute vec3 aPos;
attribute vec3 aNormal;
attribute vec2 aCell;
uniform mat4 uViewProj;
uniform float uRowBase;
uniform float uCamZ;
uniform float uHalfCols;
uniform float uRows;
uniform float uTime;
uniform float uMirror;
uniform vec4 uRipples[${MAX_RIPPLES}];
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vLocal;
varying float vLevel;
varying float vGlow;
varying float vH;
varying float vTop;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  float col = aCell.x - uHalfCols;
  float row = aCell.y + uRowBase;
  vec2 cell = vec2(col, row);
  // busier bands come and go, like a contribution graph over a year
  float busy = 0.5 + 0.25 * sin(row * 0.23 + col * 0.05) + 0.25 * sin(col * 0.31 - row * 0.11);
  float r = hash(cell) * (1.35 - busy * 0.7);
  float level = r < 0.04 ? 4.0 : r < 0.1 ? 3.0 : r < 0.19 ? 2.0 : r < 0.32 ? 1.0 : 0.0;

  // empty days are flat tiles, so the polished floor shows between the columns
  float h = level < 0.5 ? 0.015 : level * level * 0.11 + 0.12 + level * 0.04 * sin(uTime * 0.8 + col * 0.4 + row * 0.7);
  // toward the back the columns rise into a skyline, which the light shines through
  float back = smoothstep(uRows * 0.55, uRows, aCell.y);
  h += back * (1.2 + pow(hash(cell + 7.3), 2.0) * 7.0) * step(0.4, hash(cell + 2.1));
  vec3 cellPos = vec3(col * ${SPACING.toFixed(1)}, 0.0, -(row * ${SPACING.toFixed(1)} - uCamZ) - ${NEAR_ROW.toFixed(1)});
  float glow = 0.0;
  for (int i = 0; i < ${MAX_RIPPLES}; i++) {
    vec4 rp = uRipples[i];
    float age = uTime - rp.z;
    if (rp.w > 0.0 && age > 0.0 && age < 3.0) {
      float d = distance(cellPos.xz, rp.xy);
      float ring = exp(-pow(d - age * 7.0, 2.0) * 0.4) * (1.0 - age / 3.0);
      h += ring * 0.8;
      glow += ring;
    }
  }

  vec3 local = aPos;
  vec3 world = cellPos + vec3(aPos.x * 0.72, aPos.y * h, aPos.z * 0.72);
  world.y *= uMirror;
  vWorld = world;
  vNormal = vec3(aNormal.x, aNormal.y * uMirror, aNormal.z);
  vLocal = vec3(local.x, local.y * h, local.z);
  vLevel = level;
  vGlow = glow;
  vH = h;
  vTop = aNormal.y;
  gl_Position = uViewProj * vec4(world, 1.0);
}
`;

const LIGHTING = `
uniform sampler2D uMaterial;
uniform vec3 uCamPos;
const float PI = 3.14159265;
float ggx(float nh, float rough) {
  float a = rough * rough;
  float a2 = a * a;
  float d = nh * nh * (a2 - 1.0) + 1.0;
  return a2 / (PI * d * d);
}
float smithG(float nv, float nl, float rough) {
  float k = (rough + 1.0) * (rough + 1.0) / 8.0;
  return (nv / (nv * (1.0 - k) + k)) * (nl / (nl * (1.0 - k) + k));
}
vec3 fresnel(float c, vec3 f0) {
  return f0 + (1.0 - f0) * pow(1.0 - c, 5.0);
}
// light from the low sun plus a dim sky, for a surface with these properties
vec3 shade(vec3 n, vec3 v, vec3 albedo, float metal, float rough) {
  vec3 l = uLight;
  vec3 h = normalize(l + v);
  float nl = max(dot(n, l), 0.0);
  float nv = max(dot(n, v), 0.001);
  float nh = max(dot(n, h), 0.0);
  vec3 f0 = mix(vec3(0.04), albedo, metal);
  vec3 f = fresnel(max(dot(h, v), 0.0), f0);
  vec3 spec = ggx(nh, rough) * smithG(nv, nl, rough) * f / max(4.0 * nv * nl, 0.001);
  vec3 diff = (1.0 - f) * (1.0 - metal) * albedo / PI;
  vec3 direct = (diff + spec) * LIGHT_COLOR * 3.2 * nl;
  vec3 ambient = albedo * mix(vec3(0.01, 0.012, 0.02), vec3(0.05, 0.05, 0.12), n.y * 0.5 + 0.5) * (1.0 - metal * 0.6);
  return direct + ambient;
}
vec3 fogged(vec3 c, vec3 world) {
  float d = length(world - uCamPos);
  return mix(c, FOG, 1.0 - exp(-d * 0.035));
}
`;

const BOX_FS = `${COMMON}${LIGHTING}
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vLocal;
varying float vLevel;
varying float vGlow;
varying float vH;
varying float vTop;
uniform float uOcclusion;
// GitHub-like greens, from faint to bright
vec3 levelColor(float level) {
  if (level < 1.5) return vec3(0.002, 0.03, 0.012);
  if (level < 2.5) return vec3(0.0, 0.08, 0.03);
  if (level < 3.5) return vec3(0.01, 0.22, 0.06);
  return vec3(0.04, 0.5, 0.12);
}
void main() {
  vec3 n = normalize(vNormal);
  bool top = vTop > 0.5;
  bool cap = abs(vTop) > 0.5; // top or bottom
  // face texture coordinates: across the face, and up the column on the sides
  vec2 uv = cap ? vLocal.xz + 0.5 : vec2(vLocal.x + vLocal.z + 0.5, vLocal.y * 1.25);
  vec4 m = texture2D(uMaterial, uv * 0.5);
  vec3 tn = m.xyz * 2.0 - 1.0;
  // bend the normal by the texture, in the plane of the face
  vec3 t = cap ? vec3(1.0, 0.0, 0.0) : normalize(vec3(n.z, 0.0, -n.x));
  vec3 b = cross(n, t);
  n = normalize(n + (t * tn.x + b * tn.y) * (top ? 0.08 : 0.3));

  vec3 v = normalize(uCamPos - vWorld);
  float rough = mix(0.22, 0.55, m.w);
  vec3 albedo = vec3(0.03, 0.035, 0.045);
  vec3 c = shade(n, v, albedo, 0.75, rough);

  float lit = vLevel / 4.0;
  vec3 emit = vec3(0.0);
  if (vLevel > 0.5 && vTop > -0.5) {
    // the tops glow; the sides only in a thin band just under the top
    float edge = top ? 1.0 : smoothstep(0.8, 1.0, abs(vLocal.y) / max(vH, 0.001));
    emit = levelColor(vLevel) * edge * (top ? 1.0 + lit * 2.4 : 0.7);
  }
  emit += vec3(0.1, 0.7, 0.35) * vGlow * (top ? 1.2 : 0.12);
  // the nearest columns glow less, so the text over them stays easy to read
  emit *= mix(0.35, 1.0, smoothstep(5.0, 13.0, length(vWorld - uCamPos)));
  c += emit;

  if (uOcclusion > 0.5) {
    gl_FragColor = vec4(emit * 0.08 * uOutScale, 1.0);
    return;
  }
  gl_FragColor = vec4(fogged(c, vWorld) * uOutScale, 1.0);
}
`;

const FLOOR_VS = `
precision highp float;
attribute vec2 aPos;
uniform mat4 uViewProj;
uniform float uCamX;
varying vec3 vWorld;
void main() {
  // a big square under the field, from just behind the camera to far ahead
  vec3 world = vec3(aPos.x * 60.0 + uCamX, 0.0, -aPos.y * 60.0 - 50.0);
  vWorld = world;
  gl_Position = uViewProj * vec4(world, 1.0);
}
`;

const FLOOR_FS = `${COMMON}${LIGHTING}
varying vec3 vWorld;
uniform sampler2D uReflection;
uniform vec2 uResolution;
uniform float uCamZ;
uniform float uBlur;
void main() {
  // tiles line up with the columns and move with them
  vec2 tile = vec2(vWorld.x, vWorld.z - uCamZ) / ${SPACING.toFixed(1)} + 0.5;
  vec4 m = texture2D(uMaterial, fract(tile) * 0.5 + 0.5);
  vec2 g = abs(fract(tile) - 0.5);
  float grout = smoothstep(0.47, 0.5, max(g.x, g.y));
  vec3 tn = m.xyz * 2.0 - 1.0;
  vec3 n = normalize(vec3(tn.x * 0.05, 1.0, tn.y * 0.05));
  float rough = mix(0.06, 0.22, m.w) + grout * 0.4;

  vec3 v = normalize(uCamPos - vWorld);
  vec3 albedo = vec3(0.012, 0.014, 0.02);
  vec3 c = shade(n, v, albedo, 0.0, rough);

  // the mirrored scene, nudged by the surface and softened by its roughness
  vec2 suv = gl_FragCoord.xy / uResolution + n.xz * 0.04;
  float spread = rough * uBlur;
  vec3 refl = texture2D(uReflection, suv).rgb * 0.4;
  refl += texture2D(uReflection, suv + vec2(spread, 0.0)).rgb * 0.15;
  refl += texture2D(uReflection, suv - vec2(spread, 0.0)).rgb * 0.15;
  refl += texture2D(uReflection, suv + vec2(0.0, spread * 1.6)).rgb * 0.15;
  refl += texture2D(uReflection, suv - vec2(0.0, spread * 1.6)).rgb * 0.15;
  float f = 0.04 + 0.96 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
  float amount = mix(0.55, 1.0, f) * (1.0 - grout * 0.6) * (1.0 - rough * 0.6);
  c += refl / uOutScale * amount;
  gl_FragColor = vec4(fogged(c, vWorld) * uOutScale, 1.0);
}
`;

// paints the shared normal and roughness texture once
const MATERIAL_FS = `
precision highp float;
varying vec2 vNdc;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float height(vec2 uv, bool brushed) {
  if (brushed) {
    // brushed metal: long streaks one way
    return noise(vec2(uv.x * 3.0, uv.y * 160.0)) * 0.6 + noise(vec2(uv.x * 8.0, uv.y * 420.0)) * 0.4;
  }
  // polished stone: soft blotches and fine speckle
  return noise(uv * 6.0) * 0.6 + noise(uv * 24.0) * 0.3 + noise(uv * 90.0) * 0.1;
}
void main() {
  vec2 p = vNdc * 0.5 + 0.5; // 0..1 across the texture
  // the left half is for the columns (brushed), the right half for the floor
  bool brushed = p.x < 0.5;
  vec2 uv = fract(p * 2.0);
  float e = 1.0 / 256.0;
  float h0 = height(uv, brushed);
  float hx = height(uv + vec2(e, 0.0), brushed);
  float hy = height(uv + vec2(0.0, e), brushed);
  vec3 n = normalize(vec3((h0 - hx) * 6.0, (h0 - hy) * 6.0, 1.0));
  float rough = brushed ? 0.35 + noise(uv * 5.0) * 0.5 : 0.15 + noise(uv * 3.0) * 0.7;
  gl_FragColor = vec4(n * 0.5 + 0.5, rough);
}
`;

const POST_VS = `
attribute vec2 aPos;
varying vec2 vUv;
varying vec2 vNdc;
void main() {
  vUv = aPos * 0.5 + 0.5;
  vNdc = aPos;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const BRIGHT_FS = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform float uOutScale;
uniform vec2 uTexel;
void main() {
  vec3 c = vec3(0.0);
  c += texture2D(uTex, vUv + uTexel * vec2(-1.0, -1.0)).rgb;
  c += texture2D(uTex, vUv + uTexel * vec2(1.0, -1.0)).rgb;
  c += texture2D(uTex, vUv + uTexel * vec2(-1.0, 1.0)).rgb;
  c += texture2D(uTex, vUv + uTexel * vec2(1.0, 1.0)).rgb;
  c = c * 0.25 / uOutScale;
  float l = max(c.r, max(c.g, c.b));
  float soft = clamp(l - 0.6, 0.0, 1.0);
  soft = soft * soft / (4.0 * 0.4 + 0.0001);
  float w = max(soft, l - 1.0) / max(l, 0.0001);
  gl_FragColor = vec4(c * w * uOutScale, 1.0);
}
`;

const BLUR_FS = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uDir;
void main() {
  vec3 c = texture2D(uTex, vUv).rgb * 0.227;
  c += texture2D(uTex, vUv + uDir * 1.385).rgb * 0.316;
  c += texture2D(uTex, vUv - uDir * 1.385).rgb * 0.316;
  c += texture2D(uTex, vUv + uDir * 3.231).rgb * 0.07;
  c += texture2D(uTex, vUv - uDir * 3.231).rgb * 0.07;
  gl_FragColor = vec4(c, 1.0);
}
`;

const rayShader = (samples) => `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uLightUv;
uniform float uStrength;
void main() {
  vec2 delta = (vUv - uLightUv) / ${samples.toFixed(1)} * 0.9;
  vec2 uv = vUv;
  vec3 c = vec3(0.0);
  float decay = 1.0;
  for (int i = 0; i < ${samples}; i++) {
    uv -= delta;
    c += texture2D(uTex, uv).rgb * decay;
    decay *= 0.955;
  }
  gl_FragColor = vec4(c / ${samples.toFixed(1)} * uStrength, 1.0);
}
`;

const COMPOSITE_FS = `
precision mediump float;
varying vec2 vUv;
varying vec2 vNdc;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform sampler2D uRays;
uniform float uOutScale;
uniform float uExposure;
uniform float uTime;
vec3 aces(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}
void main() {
  vec3 c = texture2D(uScene, vUv).rgb / uOutScale;
  c += texture2D(uBloom, vUv).rgb / uOutScale * 0.6;
  c += texture2D(uRays, vUv).rgb / uOutScale * vec3(0.75, 0.7, 1.0);
  c = aces(c * uExposure);
  // colour grading: cool teal shadows, soft violet highlights
  float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
  vec3 shadowTint = vec3(0.0, 0.004, 0.006);
  vec3 highTint = vec3(0.03, 0.0, 0.045);
  c += shadowTint * (1.0 - smoothstep(0.0, 0.35, luma)) + highTint * smoothstep(0.4, 1.0, luma);
  c = mix(vec3(luma), c, 1.08);
  c = pow(max(c, 0.0), vec3(0.95));
  // vignette
  float vig = 1.0 - dot(vNdc * vec2(0.7, 0.9), vNdc * vec2(0.7, 0.9)) * 0.45;
  c *= vig;
  c = pow(c, vec3(1.0 / 2.2));
  // a little grain so the gradients don't band
  float n = fract(sin(dot(gl_FragCoord.xy + uTime, vec2(12.9898, 78.233))) * 43758.5453);
  c += (n - 0.5) / 160.0;
  gl_FragColor = vec4(c, 1.0);
}
`;

/* set-up helpers ---------------------------------------------------------- */

function compile(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh);
    gl.deleteShader(sh);
    throw new Error(`shader: ${log}`);
  }
  return sh;
}

function program(gl, vs, fs, attribs) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
  attribs.forEach((name, i) => gl.bindAttribLocation(p, i, name));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`link: ${gl.getProgramInfoLog(p)}`);
  const u = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i += 1) {
    const info = gl.getActiveUniform(p, i);
    const name = info.name.replace(/\[0\]$/, "");
    u[name] = gl.getUniformLocation(p, info.name);
  }
  return { p, u };
}

// the best colour format we can draw into: half float, float, or plain bytes
function pickFormat(gl) {
  const half = gl.getExtension("OES_texture_half_float");
  gl.getExtension("EXT_color_buffer_half_float");
  const full = gl.getExtension("OES_texture_float");
  gl.getExtension("WEBGL_color_buffer_float");
  const candidates = [];
  if (half) candidates.push({ type: half.HALF_FLOAT_OES, scale: 1 });
  if (full) candidates.push({ type: gl.FLOAT, scale: 1 });
  candidates.push({ type: gl.UNSIGNED_BYTE, scale: 0.25 });
  for (let i = 0; i < candidates.length; i += 1) {
    const c = candidates[i];
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 4, 4, 0, gl.RGBA, c.type, null);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(fb);
    gl.deleteTexture(tex);
    if (ok) return c;
  }
  return candidates[candidates.length - 1];
}

function makeTarget(gl, w, h, type, depth, filter = gl.LINEAR) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, type, null);
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  let rb = null;
  if (depth) {
    rb = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { tex, fb, rb, w, h };
}

function freeTarget(gl, t) {
  if (!t) return;
  gl.deleteTexture(t.tex);
  gl.deleteFramebuffer(t.fb);
  if (t.rb) gl.deleteRenderbuffer(t.rb);
}

// a unit box from y = 0 to 1, with flat normals on each face
function boxGeometry() {
  const faces = [
    [[0, 1, 0], [[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]]],
    [[0, 0, 1], [[-1, 0, 1], [1, 0, 1], [1, 1, 1], [-1, 1, 1]]],
    [[0, 0, -1], [[1, 0, -1], [-1, 0, -1], [-1, 1, -1], [1, 1, -1]]],
    [[1, 0, 0], [[1, 0, 1], [1, 0, -1], [1, 1, -1], [1, 1, 1]]],
    [[-1, 0, 0], [[-1, 0, -1], [-1, 0, 1], [-1, 1, 1], [-1, 1, -1]]],
    // the bottom is never seen directly, but it closes the box in the reflection
    [[0, -1, 0], [[-1, 0, 1], [1, 0, 1], [1, 0, -1], [-1, 0, -1]]],
  ];
  const data = [];
  const index = [];
  faces.forEach(([n, corners], f) => {
    corners.forEach((c) => data.push(c[0] * 0.5, c[1], c[2] * 0.5, n[0], n[1], n[2]));
    const b = f * 4;
    index.push(b, b + 1, b + 2, b, b + 2, b + 3);
  });
  return { data: new Float32Array(data), index: new Uint16Array(index) };
}

/* the scene --------------------------------------------------------------- */

export function createSkyline(canvas, tierName = "high") {
  const gl =
    canvas.getContext("webgl", { antialias: false, alpha: false, depth: true, powerPreference: "low-power" }) ||
    canvas.getContext("experimental-webgl");
  if (!gl) return null;
  const inst = gl.getExtension("ANGLE_instanced_arrays");
  if (!inst) return null;

  let tier = QUALITY[tierName] || QUALITY.high;
  const fmt = pickFormat(gl);

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  const box = boxGeometry();
  const boxBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, boxBuf);
  gl.bufferData(gl.ARRAY_BUFFER, box.data, gl.STATIC_DRAW);
  const boxIdx = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, boxIdx);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, box.index, gl.STATIC_DRAW);
  const cellBuf = gl.createBuffer();
  let cellCount = 0;

  const progs = {
    sky: program(gl, SKY_VS, SKY_FS, ["aPos"]),
    box: program(gl, BOX_VS, BOX_FS, ["aPos", "aNormal", "aCell"]),
    floor: program(gl, FLOOR_VS, FLOOR_FS, ["aPos"]),
    material: program(gl, SKY_VS, MATERIAL_FS, ["aPos"]),
    bright: program(gl, POST_VS, BRIGHT_FS, ["aPos"]),
    blur: program(gl, POST_VS, BLUR_FS, ["aPos"]),
    composite: program(gl, POST_VS, COMPOSITE_FS, ["aPos"]),
    rays: null,
  };

  const buildCells = () => {
    const cells = [];
    for (let r = 0; r < tier.rows; r += 1) {
      for (let c = 0; c < tier.cols; c += 1) cells.push(c, r);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, cellBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(cells), gl.STATIC_DRAW);
    cellCount = tier.cols * tier.rows;
    progs.rays = program(gl, POST_VS, rayShader(tier.rays), ["aPos"]);
  };
  buildCells();

  // paint the material texture once
  const material = makeTarget(gl, 512, 512, gl.UNSIGNED_BYTE, false);
  gl.bindTexture(gl.TEXTURE_2D, material.tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  gl.bindFramebuffer(gl.FRAMEBUFFER, material.fb);
  gl.viewport(0, 0, 512, 512);
  gl.useProgram(progs.material.p);
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.bindTexture(gl.TEXTURE_2D, material.tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);

  let width = 1;
  let height = 1;
  let targets = null;
  let camera = null;

  const freeTargets = () => {
    if (!targets) return;
    Object.values(targets).forEach((t) => freeTarget(gl, t));
    targets = null;
  };

  const resize = (cssW, cssH, dpr) => {
    const ratio = Math.min(dpr || 1, tier.maxDpr) * tier.scale;
    width = Math.max(2, Math.round(cssW * ratio));
    height = Math.max(2, Math.round(cssH * ratio));
    canvas.width = width;
    canvas.height = height;
    freeTargets();
    const q = (s) => [Math.max(2, Math.round(width * s)), Math.max(2, Math.round(height * s))];
    const [rw, rh] = q(tier.refl);
    const [hw, hh] = q(0.5);
    const [qw, qh] = q(0.25);
    targets = {
      scene: makeTarget(gl, width, height, fmt.type, true),
      refl: makeTarget(gl, rw, rh, fmt.type, true),
      occ: makeTarget(gl, qw, qh, fmt.type, true),
      rays: makeTarget(gl, qw, qh, fmt.type, false),
      brightA: makeTarget(gl, hw, hh, fmt.type, false),
      brightB: makeTarget(gl, hw, hh, fmt.type, false),
      smallA: makeTarget(gl, qw, qh, fmt.type, false),
      smallB: makeTarget(gl, qw, qh, fmt.type, false),
    };
  };

  const setTier = (name) => {
    if (!QUALITY[name] || QUALITY[name] === tier) return;
    tier = QUALITY[name];
    buildCells();
  };

  const bindQuad = () => {
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.disableVertexAttribArray(1);
    gl.disableVertexAttribArray(2);
  };

  const target = (t) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null);
    gl.viewport(0, 0, t ? t.w : width, t ? t.h : height);
  };

  const drawSky = (mirror, lightOnly) => {
    const s = progs.sky;
    gl.useProgram(s.p);
    gl.uniform3fv(s.u.uRight, camera.right);
    gl.uniform3fv(s.u.uUp, camera.up);
    gl.uniform3fv(s.u.uFwd, camera.fwd);
    gl.uniform2f(s.u.uTan, camera.tanX, camera.tanY);
    gl.uniform1f(s.u.uMirror, mirror);
    gl.uniform1f(s.u.uLightOnly, lightOnly);
    gl.uniform3fv(s.u.uLight, camera.light);
    gl.uniform1f(s.u.uOutScale, fmt.scale);
    bindQuad();
    gl.depthMask(false);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.depthMask(true);
  };

  const drawBoxes = (mirror, occlusion, state) => {
    const b = progs.box;
    gl.useProgram(b.p);
    gl.uniformMatrix4fv(b.u.uViewProj, false, camera.viewProj);
    gl.uniform1f(b.u.uRowBase, state.rowBase);
    gl.uniform1f(b.u.uCamZ, state.camZ);
    gl.uniform1f(b.u.uHalfCols, Math.floor(tier.cols / 2) - Math.round(state.camX / SPACING));
    gl.uniform1f(b.u.uTime, state.time);
    gl.uniform1f(b.u.uRows, tier.rows);
    gl.uniform1f(b.u.uMirror, mirror);
    gl.uniform4fv(b.u.uRipples, state.ripples);
    gl.uniform1f(b.u.uOcclusion, occlusion);
    gl.uniform3fv(b.u.uLight, camera.light);
    gl.uniform3fv(b.u.uCamPos, camera.eye);
    gl.uniform1f(b.u.uOutScale, fmt.scale);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, material.tex);
    gl.uniform1i(b.u.uMaterial, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, boxBuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ARRAY_BUFFER, cellBuf);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);
    inst.vertexAttribDivisorANGLE(2, 1);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, boxIdx);
    inst.drawElementsInstancedANGLE(gl.TRIANGLES, box.index.length, gl.UNSIGNED_SHORT, 0, cellCount);
    inst.vertexAttribDivisorANGLE(2, 0);
    gl.disableVertexAttribArray(1);
    gl.disableVertexAttribArray(2);
  };

  const drawFloor = (state) => {
    const f = progs.floor;
    gl.useProgram(f.p);
    gl.uniformMatrix4fv(f.u.uViewProj, false, camera.viewProj);
    gl.uniform1f(f.u.uCamX, state.camX);
    gl.uniform1f(f.u.uCamZ, state.camZ);
    gl.uniform3fv(f.u.uLight, camera.light);
    gl.uniform3fv(f.u.uCamPos, camera.eye);
    gl.uniform1f(f.u.uOutScale, fmt.scale);
    gl.uniform2f(f.u.uResolution, width, height);
    gl.uniform1f(f.u.uBlur, 0.02);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, material.tex);
    gl.uniform1i(f.u.uMaterial, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, targets.refl.tex);
    gl.uniform1i(f.u.uReflection, 1);
    bindQuad();
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.activeTexture(gl.TEXTURE0);
  };

  const post = (prog, out, tex, uniforms) => {
    target(out);
    gl.useProgram(prog.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(prog.u.uTex, 0);
    uniforms(prog.u);
    bindQuad();
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  const blur = (a, b, passes) => {
    for (let i = 0; i < passes; i += 1) {
      post(progs.blur, b, a.tex, (u) => gl.uniform2f(u.uDir, 1 / a.w, 0));
      post(progs.blur, a, b.tex, (u) => gl.uniform2f(u.uDir, 0, 1 / a.h));
    }
  };

  // camera for this frame: where it stands, the matrices, and where the light lands on screen
  const setCamera = (state) => {
    const eye = [state.camX + state.lookX * 1.2, CAM_HEIGHT + state.lookY * 0.5, 0];
    const look = lookAt(eye, [state.camX + state.lookX * 2.4, 0.0 + state.lookY * 0.4, -17]);
    const aspect = width / height;
    const fovy = (FOV * Math.PI) / 180;
    const proj = perspective(fovy, aspect, 0.1, 120);
    const viewProj = multiply(proj, look.view);
    const tanY = Math.tan(fovy / 2);
    camera = { eye, ...look, viewProj, tanX: tanY * aspect, tanY, light: lightDir(tanY * aspect) };
    const L = camera.light;
    const far = [eye[0] + L[0] * 100, eye[1] + L[1] * 100, eye[2] + L[2] * 100];
    const p = project(far);
    camera.lightUv = p ? [p.x / width, 1 - p.y / height] : [0.5, 1.4];
    camera.lightVisible = !!p;
  };

  // world point to canvas pixels (y down), or null when behind the camera
  const project = (pt) => {
    const m = camera.viewProj;
    const x = m[0] * pt[0] + m[4] * pt[1] + m[8] * pt[2] + m[12];
    const y = m[1] * pt[0] + m[5] * pt[1] + m[9] * pt[2] + m[13];
    const w = m[3] * pt[0] + m[7] * pt[1] + m[11] * pt[2] + m[15];
    if (w <= 0.01) return null;
    return { x: ((x / w) * 0.5 + 0.5) * width, y: (1 - ((y / w) * 0.5 + 0.5)) * height, scale: height / (2 * camera.tanY * w) };
  };

  // where a point on the canvas meets the floor, in world units
  const toFloor = (px, py) => {
    const nx = (px / width) * 2 - 1;
    const ny = 1 - (py / height) * 2;
    const d = [0, 1, 2].map((k) => camera.fwd[k] + nx * camera.tanX * camera.right[k] + ny * camera.tanY * camera.up[k]);
    if (d[1] >= -0.01) return null;
    const s = -camera.eye[1] / d[1];
    return [camera.eye[0] + d[0] * s, camera.eye[2] + d[2] * s];
  };

  const render = (state) => {
    if (!targets) return;
    setCamera(state);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.clearColor(0, 0, 0, 1);

    // 1. the mirrored world, for the floor to reflect
    target(targets.refl);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    drawSky(-1, 0);
    drawBoxes(-1, 0, state);

    // 2. a small picture of just the light, with the columns in front of it
    target(targets.occ);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    drawSky(1, 1);
    drawBoxes(1, 1, state);

    // 3. the scene itself
    target(targets.scene);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    drawSky(1, 0);
    drawFloor(state);
    drawBoxes(1, 0, state);
    gl.disable(gl.DEPTH_TEST);

    // 4. bloom: the bright parts, blurred at half and quarter size
    post(progs.bright, targets.brightA, targets.scene.tex, (u) => {
      gl.uniform1f(u.uOutScale, fmt.scale);
      gl.uniform2f(u.uTexel, 0.5 / width, 0.5 / height);
    });
    blur(targets.brightA, targets.brightB, 1);
    if (tier.bloomPasses > 1) {
      post(progs.blur, targets.smallA, targets.brightA.tex, (u) => gl.uniform2f(u.uDir, 0, 0));
      blur(targets.smallA, targets.smallB, tier.bloomPasses);
    }

    // 5. light shafts, traced toward the light
    post(progs.rays, targets.rays, targets.occ.tex, (u) => {
      gl.uniform2fv(u.uLightUv, camera.lightUv);
      gl.uniform1f(u.uStrength, camera.lightVisible ? 0.32 * state.rays : 0);
    });

    // 6. put it together, tone it and grade it
    target(null);
    const c = progs.composite;
    gl.useProgram(c.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, targets.scene.tex);
    gl.uniform1i(c.u.uScene, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, (tier.bloomPasses > 1 ? targets.smallA : targets.brightA).tex);
    gl.uniform1i(c.u.uBloom, 1);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, targets.rays.tex);
    gl.uniform1i(c.u.uRays, 2);
    gl.uniform1f(c.u.uOutScale, fmt.scale);
    gl.uniform1f(c.u.uExposure, state.exposure);
    gl.uniform1f(c.u.uTime, state.time % 100);
    bindQuad();
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.activeTexture(gl.TEXTURE0);
  };

  const destroy = () => {
    freeTargets();
    freeTarget(gl, material);
    const lose = gl.getExtension("WEBGL_lose_context");
    if (lose) lose.loseContext();
  };

  return {
    gl,
    resize,
    render,
    project,
    toFloor,
    setTier,
    destroy,
    get tier() {
      return tier;
    },
    get size() {
      return { width, height };
    },
    // for tests: the off-screen pictures of the last frame
    get targets() {
      return targets;
    },
  };
}

export const RIPPLE_SLOTS = MAX_RIPPLES;
