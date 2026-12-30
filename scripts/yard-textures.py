"""Makes the 3D yard's surface textures and sky lighting (src/assets/yard/).

The textures are generated, not photographed: tileable noise shaped into
corrugated container steel, yard concrete and painted crane steel. Each
material gets a "detail" map (R: brightness, G: roughness, B: rust or stain)
and, for steel and concrete, a normal map. The sky is a golden-hour model with
the sun where the yard's sun is; it is turned into blurred reflection maps and
the nine numbers (spherical harmonics) that light the yard from the sky.

Run: python3 scripts/yard-textures.py   (needs numpy and Pillow)
"""
import json
import math
import os

import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), "..", "src", "assets", "yard")
N = 512
rng = np.random.default_rng(7)


def fbm(n, beta=2.0, aniso=(1.0, 1.0), seed=None):
    """Tileable noise from filtered random phases, scaled to 0..1."""
    g = np.random.default_rng(seed) if seed is not None else rng
    fx = np.fft.fftfreq(n)[None, :] * aniso[0]
    fy = np.fft.fftfreq(n)[:, None] * aniso[1]
    f = np.sqrt(fx * fx + fy * fy)
    f[0, 0] = 1
    spec = (g.normal(size=(n, n)) + 1j * g.normal(size=(n, n))) / f ** (beta / 2)
    spec[0, 0] = 0
    out = np.real(np.fft.ifft2(spec))
    out -= out.min()
    return out / out.max()


def normal_map(h, strength):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 0.5 * strength
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 0.5 * strength
    # image rows go down, the texture's v goes up
    n = np.stack([-dx, dy, np.ones_like(h)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return n * 0.5 + 0.5


def save(name, rgb, quality=86):
    img = Image.fromarray((np.clip(rgb, 0, 1) * 255 + 0.5).astype(np.uint8))
    img.save(os.path.join(OUT, name), quality=quality, optimize=True)


def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


x = np.arange(N) / N
X, Y = np.meshgrid(x, x)

# --- corrugated container steel: 1.2 m square, 4 ribs across --------------
ribs = 4
p = (X * ribs) % 1.0
profile = smooth(0.08, 0.22, p) - smooth(0.58, 0.72, p)  # trapezoid ribs
dents = fbm(N, 2.6, seed=1)
peel = fbm(N, 0.9, seed=2)
height = profile * 1.0 + (dents - 0.5) * 0.25 + (peel - 0.5) * 0.03
streak = fbm(N, 2.2, aniso=(0.6, 6.0), seed=3)  # long vertical drips
blotch = fbm(N, 3.2, seed=4)  # broad patches, not speckles
rust = np.clip(smooth(0.7, 0.86, blotch) * 0.7 + smooth(0.72, 0.92, streak) * 0.55, 0, 1)
grime = smooth(0.4, 0.9, streak) * 0.5 + (dents - 0.5) * 0.3
bright = np.clip(0.72 - grime * 0.25 + (peel - 0.5) * 0.08 - (1 - profile) * 0.05, 0, 1)
rough = np.clip(0.42 + grime * 0.2 + rust * 0.4 + (peel - 0.5) * 0.08, 0, 1)
save("steel-detail.jpg", np.stack([bright, rough, rust], -1))
save("steel-normal.jpg", normal_map(height, 7.0))

# --- yard concrete: 6 m square slab, joints along two edges -------------------
mottle = fbm(N, 2.3, seed=5)
fine = fbm(N, 0.6, seed=6)
stain = fbm(N, 2.8, seed=7)
d = np.minimum(np.minimum(X, 1 - X), np.minimum(Y, 1 - Y))
joint = 1 - smooth(0.0, 0.006, d)
crack_src = fbm(N, 2.0, seed=8)
crack = 1 - smooth(0.0, 0.012, np.abs(crack_src - 0.5))
crack *= smooth(0.55, 0.75, fbm(N, 2.5, seed=9))
oil = smooth(0.68, 0.85, stain)
bright = np.clip(0.62 + (mottle - 0.5) * 0.25 + (fine - 0.5) * 0.18 - joint * 0.35 - crack * 0.3 - oil * 0.2, 0, 1)
rough = np.clip(0.88 + (fine - 0.5) * 0.1 - oil * 0.35, 0, 1)
height = (fine - 0.5) * 0.6 + (mottle - 0.5) * 0.3 - joint * 1.0 - crack * 0.6
save("concrete-detail.jpg", np.stack([bright, rough, oil], -1))
save("concrete-normal.jpg", normal_map(height, 3.0))

# --- painted crane steel: 2 m square, scratches and a few chips ---------------
paint = fbm(N, 1.6, seed=10)
wear = fbm(N, 2.4, seed=11)
scratch = np.zeros((N, N))
for _ in range(90):
    x0, y0 = rng.integers(0, N, 2)
    ang = rng.uniform(0, math.pi)
    length = rng.integers(20, 120)
    for t in range(length):
        xx = int(x0 + math.cos(ang) * t) % N
        yy = int(y0 + math.sin(ang) * t) % N
        scratch[yy, xx] = 1
scratch = np.clip(scratch + np.roll(scratch, 1, 1) * 0.5, 0, 1)
chips = smooth(0.82, 0.9, wear)
bright = np.clip(0.74 + (paint - 0.5) * 0.1 + scratch * 0.18 - smooth(0.5, 0.9, wear) * 0.12, 0, 1)
rough = np.clip(0.5 + (paint - 0.5) * 0.12 + smooth(0.5, 0.9, wear) * 0.2 - scratch * 0.15, 0, 1)
save("paint-detail.jpg", np.stack([bright, rough, chips], -1))

# --- golden-hour sky ------------------------------------------------------------
SUN = np.array([0.7, 0.4, -0.55])
SUN /= np.linalg.norm(SUN)
W, Hh = 256, 128
u = (np.arange(W) + 0.5) / W
v = (np.arange(Hh) + 0.5) / Hh
U, V = np.meshgrid(u, v)
phi = (U - 0.5) * 2 * math.pi
theta = V * math.pi
D = np.stack([np.sin(theta) * np.sin(phi), np.cos(theta), np.sin(theta) * np.cos(phi)], -1)
up = D[..., 1]
cosS = np.clip(D @ SUN, -1, 1)
zenith = np.array([0.16, 0.27, 0.52])
horizon = np.array([1.05, 0.66, 0.42])
t = np.clip(1 - np.clip(up, 0, 1), 0, 1) ** 3
sky = zenith[None, None] * (1 - t[..., None]) + horizon[None, None] * t[..., None]
glow = (np.clip(cosS, 0, 1) ** 6)[..., None] * np.array([1.4, 0.85, 0.45]) + (np.clip(cosS, 0, 1) ** 60)[..., None] * np.array([3.0, 2.2, 1.3])
sky = sky + glow * (0.35 + 0.65 * t[..., None])
ground = np.array([0.2, 0.17, 0.14]) * (0.6 + 0.4 * np.clip(1 + up, 0, 1)[..., None])
env = np.where((up >= 0)[..., None], sky, ground)

# nine spherical-harmonic numbers for light from the sky, per colour, already
# convolved for diffuse surfaces and divided by pi
dw = (2 * math.pi / W) * (math.pi / Hh) * np.sin(theta)
xs, ys, zs = D[..., 0], D[..., 1], D[..., 2]
basis = [
    0.282095 * np.ones_like(xs),
    0.488603 * ys, 0.488603 * zs, 0.488603 * xs,
    1.092548 * xs * ys, 1.092548 * ys * zs, 0.315392 * (3 * zs * zs - 1) * 0 + 0.315392 * (3 * ys * ys - 1),
    1.092548 * xs * zs, 0.546274 * (xs * xs - zs * zs),
]
A = [math.pi, 2 * math.pi / 3, 2 * math.pi / 3, 2 * math.pi / 3, math.pi / 4, math.pi / 4, math.pi / 4, math.pi / 4, math.pi / 4]
sh = []
for b, a in zip(basis, A):
    c = (env * (b * dw)[..., None]).sum((0, 1)) * a / math.pi
    sh.append([round(float(k), 5) for k in c])

# blurred reflections: a glossy and a rough version, stacked in one picture
def blur_env(power, w=64, h=32):
    uu = (np.arange(w) + 0.5) / w
    vv = (np.arange(h) + 0.5) / h
    UU, VV = np.meshgrid(uu, vv)
    ph = (UU - 0.5) * 2 * math.pi
    th = VV * math.pi
    Dd = np.stack([np.sin(th) * np.sin(ph), np.cos(th), np.sin(th) * np.cos(ph)], -1).reshape(-1, 3)
    src = D.reshape(-1, 3)
    wsrc = dw.reshape(-1)
    col = env.reshape(-1, 3)
    out = np.zeros((Dd.shape[0], 3))
    for i in range(0, Dd.shape[0], 256):
        k = np.clip(Dd[i:i + 256] @ src.T, 0, 1) ** power * wsrc[None]
        out[i:i + 256] = (k @ col) / k.sum(1, keepdims=True)
    return out.reshape(h, w, 3)

glossy = blur_env(64)
roughenv = blur_env(6)
stack = np.concatenate([glossy, roughenv], 0) / 2.0  # stored at half, the shader doubles it
srgb = np.clip(stack, 0, 1) ** (1 / 2.2)
Image.fromarray((srgb * 255 + 0.5).astype(np.uint8)).save(os.path.join(OUT, "sky-reflect.png"), optimize=True)

with open(os.path.join(os.path.dirname(__file__), "..", "src", "lib", "yardSky.js"), "w") as f:
    f.write("// Made by scripts/yard-textures.py: the golden-hour sky's light, as nine\n")
    f.write("// spherical-harmonic colours (already convolved for diffuse surfaces).\n")
    f.write("export const SKY_SH = " + json.dumps(sh) + ";\n")
    f.write("export const SKY_SUN = " + json.dumps([round(float(k), 4) for k in SUN]) + ";\n")
print("done", sh[0])
