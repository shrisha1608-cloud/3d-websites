"""Bakes every texture FORNO uses. No photographs: all maps are procedural.

    pip install numpy scipy opencv-python-headless
    python3 scripts/bake_textures.py            # writes src/assets/textures/*.webp

Only needed when you want to change a material; the baked files are committed.
"""
import json
import os
import sys

import cv2
import numpy as np
from scipy.spatial import cKDTree

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "src", "assets", "textures")
os.makedirs(OUT, exist_ok=True)


# ---------------------------------------------------------------- helpers
def fbm(h, w, beta=2.0, lo=1.0, hi=1e9, seed=0, ax=1.0, ay=1.0):
    """Tileable spectral noise, normalised to 0..1. ax/ay stretch it."""
    rng = np.random.default_rng(seed)
    fy = np.fft.fftfreq(h)[:, None] * h * ay
    fx = np.fft.rfftfreq(w)[None, :] * w * ax
    f = np.sqrt(fx * fx + fy * fy)
    f[0, 0] = 1
    amp = f ** (-beta / 2.0) * (f >= lo) * (f <= hi)
    amp[0, 0] = 0
    spec = amp * np.exp(2j * np.pi * rng.random(f.shape))
    n = np.fft.irfft2(spec, s=(h, w))
    a, b = np.percentile(n, [0.5, 99.5])
    return np.clip((n - a) / (b - a), 0, 1).astype(np.float32)


def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    if np.ndim(t) == 2:
        t = t[..., None]
    return np.asarray(a, np.float32) * (1 - t) + np.asarray(b, np.float32) * t


def rgb(h):
    h = h.lstrip("#")
    return np.array([int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


def flat(h, w, c):
    return np.broadcast_to(rgb(c), (h, w, 3)).astype(np.float32).copy()


def normal(height, strength, wrap=True):
    if wrap:
        dx = np.roll(height, -1, 1) - np.roll(height, 1, 1)
        dy = np.roll(height, -1, 0) - np.roll(height, 1, 0)
    else:
        dy, dx = np.gradient(height)
        dx, dy = dx * 2, dy * 2
    n = np.dstack([-dx * strength, dy * strength, np.ones_like(height)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    return n * 0.5 + 0.5


def save(name, img, q=86):
    q = min(q, 62) if name.endswith("_n") else min(q, 80)
    img = np.clip(img * 255 + 0.5, 0, 255).astype(np.uint8)
    if img.ndim == 3:
        img = img[..., ::-1]
    p = os.path.join(OUT, name + ".webp")
    cv2.imwrite(p, img, [cv2.IMWRITE_WEBP_QUALITY, q])
    print(f"{name:18s} {img.shape[1]}x{img.shape[0]}  {os.path.getsize(p) // 1024} KB")


def grid(n):
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    x = (x + 0.5) / n * 2 - 1
    y = (y + 0.5) / n * 2 - 1
    return x, y


# ---------------------------------------------------------------- wood
def wood():
    h, w = 1024, 2048
    planks = 4
    ph = h // planks
    alb = np.zeros((h, w, 3), np.float32)
    hgt = np.zeros((h, w), np.float32)
    rough = np.zeros((h, w), np.float32)
    yy, xx = np.mgrid[0:ph, 0:w].astype(np.float32)
    for i in range(planks):
        wob = fbm(ph, w, 3.0, 1, 12, 10 + i, ax=1.6, ay=0.5)
        rings = yy / ph * 9 + wob * 9 + i * 3.1
        # one soft knot per plank
        kx, ky = [420, 1500, 980, 1810][i], [0.35, 0.62, 0.7, 0.3][i] * ph
        d = np.sqrt(((xx - kx) / 3.4) ** 2 + (yy - ky) ** 2)
        k = np.exp(-((d / 26) ** 2))
        rings += k * 3
        g = 0.5 + 0.5 * np.sin(rings * 2 * np.pi)
        g = g**1.6
        fine = fbm(ph, w, 0.9, 6, 900, 30 + i, ax=9, ay=0.35)
        pores = ss(0.72, 0.95, fbm(ph, w, 0.4, 20, 1200, 50 + i, ax=14, ay=0.5))
        base = mix(rgb(["#bd9b76", "#b3906b", "#c5a581", "#b8956f"][i]), rgb("#8a6748"), g * 0.42)
        base = mix(base, rgb("#6b4c34"), np.clip(k * 0.5, 0, 0.35))
        base = base * (0.84 + 0.3 * fine[..., None])
        base = mix(base, rgb("#5f3a20"), pores * 0.35)
        s = slice(i * ph, (i + 1) * ph)
        edge = np.minimum(yy, ph - 1 - yy)
        gap = 1 - ss(0.5, 4.5, edge)
        base = mix(base, rgb("#2c1a10"), gap * 0.9)
        alb[s] = base
        hgt[s] = -g * 0.25 - pores * 0.35 + fine * 0.25 - gap * 3.0
        rough[s] = 0.56 + 0.2 * fine + 0.18 * pores - 0.08 * g + gap * 0.3
    # flour worked into the grain, faint scratches
    fl = ss(0.58, 0.9, fbm(h, w, 1.9, 2, 400, 77)) * 0.18
    alb = mix(alb, rgb("#efe2cc"), fl)
    save("wood", alb, 82)
    save("wood_n", normal(cv2.GaussianBlur(hgt, (0, 0), 0.7), 1.1), 80)
    save("wood_r", cv2.resize(rough, (1024, 512), interpolation=cv2.INTER_AREA), 70)


# ---------------------------------------------------------------- plaster
def plaster():
    n = 512
    a = fbm(n, n, 2.6, 1, 60, 3)
    b = fbm(n, n, 1.4, 12, 256, 4)
    trowel = fbm(n, n, 2.2, 2, 90, 5, ax=0.6, ay=2.2)
    hgt = a * 5 + b * 1.2 + trowel * 4
    save("plaster_n", normal(hgt, 0.8), 80)
    save("plaster", 0.84 + 0.16 * (0.6 * a + 0.4 * trowel), 70)


# ---------------------------------------------------------------- brick
def brick():
    n = 1024
    rows, cols = 8, 4
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    warpx = (fbm(n, n, 2.0, 2, 60, 21) - 0.5) * 12
    warpy = (fbm(n, n, 2.0, 2, 60, 22) - 0.5) * 9
    bh, bw = n / rows, n / cols
    r = np.floor(y / bh)
    xo = x + (r % 2) * bw / 2
    c = np.floor(xo / bw) % cols
    fx = (xo % bw) + warpx
    fy = (y % bh) + warpy
    d = np.minimum(np.minimum(fx, bw - fx), np.minimum(fy, bh - fy))
    m = ss(7, 15, d)
    rng = np.random.default_rng(5)
    tint = rng.random((rows, cols))[r.astype(int), c.astype(int)].astype(np.float32)
    rough = fbm(n, n, 1.5, 4, 512, 23)
    coarse = fbm(n, n, 2.4, 2, 80, 24)
    col = mix(rgb("#b3684a"), rgb("#8d4a33"), tint)
    col = mix(col, rgb("#cf9a72"), ss(0.6, 0.95, coarse) * 0.55)
    col = mix(col, rgb("#4a2a1f"), ss(0.55, 0.9, 1 - coarse) * 0.5)
    col = col * (0.78 + 0.4 * rough[..., None])
    mortar = mix(rgb("#cbb596"), rgb("#a58c6e"), rough)
    img = mix(mortar, col, m)
    pits = ss(0.8, 0.95, fbm(n, n, 0.8, 20, 300, 25)) * m
    hgt = m * 7 + rough * 2.2 * m + coarse * 3 - pits * 3
    save("brick", img, 82)
    save("brick_n", normal(cv2.GaussianBlur(hgt, (0, 0), 1.0), 0.7), 80)


# ---------------------------------------------------------------- pizza
R_DISC = 2.75  # must match PIZZA_R in pizzaGeometry.ts
N = 1024
PX = N / (2 * R_DISC)  # texels per world unit
HEIGHT_RANGE = 26.0  # texels of relief stored in the 0..1 height channel
RIM_W, RIM_H = 3072, 256


def ramp(t, stops):
    """Colour ramp through (position, hex) stops."""
    xs = [a for a, _ in stops]
    cs = np.stack([rgb(c) for _, c in stops])
    return np.dstack([np.interp(t, xs, cs[:, k]) for k in range(3)]).astype(np.float32)


def domes(qx, qy, pts, rad, power=0.55, k=5, wrap=None):
    """Overlapping bubbles. Returns height in texels, the winner's index and its 0..1 centre distance."""
    tree = cKDTree(pts, boxsize=wrap)
    d, idx = tree.query(np.stack([qx.ravel(), qy.ravel()], -1), k=k, workers=-1)
    r = rad[idx]
    t = np.clip(1 - (d / r) ** 2, 0, 1)
    h = t**power * r
    w = h.argmax(1)
    row = np.arange(len(w))
    sh = qx.shape
    return h[row, w].reshape(sh).astype(np.float32), idx[row, w].reshape(sh), np.clip(d[row, w] / r[row, w], 0, 1).reshape(sh).astype(np.float32)


def occlusion(h, amount=1.0):
    """Creases go dark, ridges stay light. Baked once so the browser never computes it."""
    o = np.zeros_like(h)
    for s, w in ((3, 0.5), (9, 0.3), (24, 0.2)):
        o += w * np.clip((cv2.GaussianBlur(h, (0, 0), s) - h) / (s * 0.75), 0, 1)
    return 1 - np.clip(o * amount, 0, 0.85)


def rim(name, seed, char_amount, relief=True):
    """The crust, unrolled: x runs around the pizza, y runs inside edge -> top -> outside -> underneath."""
    h, w = RIM_H, RIM_W
    iso = lambda sd, beta, lo, hi: fbm(h, w, beta, lo, hi, sd, ax=h / w)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    s = (y + 0.5) / h
    rng = np.random.default_rng(seed)
    low, mid, fine = iso(seed + 1, 3.2, 1, 30), iso(seed + 2, 2.4, 3, 90), iso(seed + 3, 1.5, 12, 128)
    wx, wy = x + (mid - 0.5) * 16, y + (iso(seed + 4, 2.4, 3, 90) - 0.5) * 16
    wx %= w
    wy = np.clip(wy, 0, h * 1.999)

    def scatter(n, s0, s1, r0, r1, pw):
        pts = np.stack([rng.random(n) * w, (s0 + (s1 - s0) * rng.beta(1.6, 1.8, n)) * h], -1)
        return pts, r0 + (r1 - r0) * rng.random(n) ** pw

    box = [w, h * 2]
    P1, R1 = scatter(150, 0.08, 0.72, 13, 46, 2.0)
    P2, R2 = scatter(1300, 0.02, 0.85, 2.5, 11, 2.4)
    d1, i1, c1 = domes(wx, wy, P1, R1, 0.62, 6, box)
    d2, i2, c2 = domes(wx, wy, P2, R2, 0.6, 5, box)
    pores = ss(0.8, 0.95, iso(seed + 5, 0.9, 14, 90))
    crack = (1 - ss(0.0, 0.022, np.abs(iso(seed + 6, 2.2, 2, 60) - 0.5))) * ss(0.45, 0.7, low)
    wrinkle = iso(seed + 8, 2.0, 4, 60)
    H = d1 * 0.5 + d2 * 0.46 + (low - 0.5) * 16 + (mid - 0.5) * 6 + (wrinkle - 0.5) * 3 + (fine - 0.5) * 0.55 - pores * 0.8 - crack * 2.6
    H = cv2.GaussianBlur(H, (0, 0), 1.1)

    top = np.exp(-(((s - 0.4) / 0.2) ** 2))
    outer = np.exp(-(((s - 0.66) / 0.2) ** 2))
    toast = 0.17 + 0.36 * top + 0.24 * outer + (low - 0.5) * 0.62 + (mid - 0.5) * 0.3 + d1 / 46 * 0.42 + d2 / 11 * 0.10 + (fine - 0.5) * 0.09
    toast = np.clip(toast + 0.12 * ss(0.8, 1.0, s) - 0.1 * (1 - ss(0.0, 0.14, s)), 0, 1)
    c = ramp(toast, [(0, "#f0dcb4"), (0.18, "#ebcb92"), (0.36, "#dfa95f"), (0.55, "#c8843c"), (0.74, "#a05c26"), (0.9, "#6f3a19"), (1, "#4a2412")])
    # leopard spots: only some blisters catch, and they catch at the top
    lit1 = rng.random(len(P1)) < 0.34 * char_amount
    lit2 = rng.random(len(P2)) < 0.17 * char_amount
    edge = (fine - 0.5) * 0.22 + (mid - 0.5) * 0.6
    zone = np.clip(top * 1.25 + outer * 0.65, 0, 1)
    k1 = (1 - ss(0.18, 0.74, c1 + edge)) * lit1[i1] * (d1 > 0) * zone
    k2 = (1 - ss(0.3, 0.95, c2 + edge)) * lit2[i2] * (d2 > 0) * zone
    char = np.clip(np.maximum(k1, k2 * 0.95), 0, 1)
    halo = np.clip(cv2.GaussianBlur(char, (0, 0), 7) * 1.5, 0, 1)
    c = mix(c, rgb("#8a4a1e"), halo * 0.62)
    c = mix(c, rgb("#3a1d10"), ss(0.2, 0.62, char) * 0.94)
    c = mix(c, rgb("#17100d"), ss(0.6, 0.98, char) * 0.85)
    dust = ss(0.52, 0.86, iso(seed + 7, 2.3, 3, 128)) * (1 - ss(0.1, 0.4, char)) * (0.35 + 0.65 * outer)
    c = mix(c, rgb("#f7ecd6"), dust * 0.38)
    # sauce and oil that crept up the inside
    creep = 1 - ss(0.03, 0.1 + 0.09 * (mid - 0.3), s)
    c = mix(c, rgb("#a23a14"), np.clip(creep, 0, 1) * 0.75)
    c = c * (0.93 + 0.14 * fine[..., None])
    c = c * mix(np.float32([0.62, 0.42, 0.3]), np.float32([1, 1, 1]), occlusion(H, 1.15))
    save(name, c, 80)
    if not relief:
        return
    save(name + "_n", normal(H, 0.5), 76)
    hh = np.clip(H / 40 + 0.4, 0, 1)
    rough = 0.74 + 0.12 * char + 0.1 * dust - 0.16 * ss(0.5, 0.8, toast) - 0.2 * np.clip(creep, 0, 1)
    save(name + "_d", cv2.resize(np.dstack([hh, rough, np.zeros_like(hh)]), (1536, 128), interpolation=cv2.INTER_AREA), 80)


# ------------- where everything sits. Shared with the scene through layout.json
def poisson(rng, items, slices=0):
    """items: (kind, count, foot, max_r). Golden-angle start, never on a cut line."""
    out, taken = {}, []
    for kind, n, foot, rmax in items:
        out[kind] = []
        for i in range(n):
            for t in range(900):
                a = i * 2.399 + rng.random() * 0.9 if t < 60 else rng.random() * 2 * np.pi
                r = np.sqrt((i + 0.3 + rng.random() * 0.6) / n) * rmax if t < 60 else np.sqrt(rng.random()) * rmax
                x, z = np.cos(a) * r, np.sin(a) * r
                slack = 1.0 if t < 500 else 0.84
                if any(np.hypot(x - p, z - q) < (f + foot) * slack for p, q, f in taken):
                    continue
                if slices:
                    st = 2 * np.pi / slices
                    l = np.arctan2(z, x) % st
                    if r * np.sin(min(l, st - l)) < foot * 0.96:
                        continue
                taken.append((x, z, foot))
                out[kind].append([x, z, rng.random() * 2 * np.pi, 0.86 + rng.random() * 0.26])
                break
    return out


VARIANTS = {
    # name: seed, slices, toppings, cheese spots (count, min gap, radius range), cheese threshold, palette
    "house": dict(seed=3, slices=8, items=[("pepperoni", 9, 0.42, 1.78), ("basil", 6, 0.33, 1.7)], cheese=(17, 0.62, 0.30, 0.46), th=0.42, brown=0.8, sauce="red"),
    "rosso": dict(seed=12, slices=0, items=[("basil", 7, 0.36, 1.45)], cheese=(13, 0.78, 0.34, 0.54), th=0.47, brown=0.75, sauce="red"),
    "picante": dict(seed=21, slices=0, items=[("pepperoni", 14, 0.41, 1.86), ("chili", 13, 0.12, 1.9)], cheese=(22, 0.52, 0.32, 0.48), th=0.38, brown=1.25, sauce="red"),
    "verde": dict(seed=34, slices=0, items=[("zucchini", 9, 0.35, 1.75), ("olive", 9, 0.16, 1.85), ("basil", 5, 0.33, 1.4)], cheese=(18, 0.58, 0.32, 0.52), th=0.36, brown=0.9, sauce="green"),
}
FOOT = {"pepperoni": 0.43, "basil": 0.3, "chili": 0.1, "zucchini": 0.34, "olive": 0.15}


def sauce_layer(seed, green=False):
    """Crushed tomato (or basil oil and herbs): height in texels, colour, roughness."""
    n = N
    rng = np.random.default_rng(seed + 900)
    x, y = grid(n)
    gx, gy = np.mgrid[0:n, 0:n][::-1].astype(np.float32)
    a, b, f = fbm(n, n, 3.0, 2, 120, seed + 40), fbm(n, n, 2.2, 8, 260, seed + 41), fbm(n, n, 1.4, 40, 500, seed + 42)
    warp = (b - 0.5) * 14
    P = rng.random((900, 2)) * n
    R = 3 + rng.random(900) ** 2.2 * 15
    pulp, ip, cp = domes(gx + warp, gy + (f - 0.5) * 6 - warp, P, R, 0.5, 4)
    r = np.sqrt(x * x + y * y)
    th = np.arctan2(y, x)
    ridge = 0.5 + 0.5 * np.cos((r / 0.8 * 3.4 - th / (2 * np.pi) + (a - 0.5) * 0.9) * 2 * np.pi)
    H = a * 9 + ridge * 3.2 + pulp * 0.36 + b * 3.4 + f * 0.7
    thick = np.clip(a * 0.55 + ridge * 0.22 + b * 0.3, 0, 1)
    if green:
        c = ramp(thick, [(0, "#b9a04e"), (0.35, "#8a8a35"), (0.65, "#5f6f26"), (1, "#3f5219")])
        bits = np.array([rgb(h) for h in ("#35501a", "#6c7f2c", "#a3a550", "#2c4216", "#87913a")])[rng.integers(0, 5, 900)]
    else:
        c = ramp(thick, [(0, "#c65a22"), (0.3, "#b23a14"), (0.6, "#98240c"), (1, "#7c1808")])
        bits = np.array([rgb(h) for h in ("#8a1a08", "#b5320f", "#c4481c", "#76140a", "#a82a0e")])[rng.integers(0, 5, 900)]
    c = mix(c, bits[ip], (1 - ss(0.55, 1.0, cp)) * (pulp > 0) * 0.62)
    c = c * (0.86 + 0.26 * b[..., None])
    rough = 0.42 + 0.16 * f - 0.14 * ss(0.4, 0.7, 1 - a) + 0.06 * b
    # herb flecks
    q = rng.random((130, 2)) * 2 - 1
    d, _ = cKDTree(q).query(np.stack([x * 1.0 + (f - 0.5) * 0.02, y], -1).reshape(-1, 2))
    fleck = 1 - ss(0.004, 0.0085, d.reshape(n, n).astype(np.float32) + (b - 0.5) * 0.004)
    c = mix(c, rgb("#2f3a17"), fleck * 0.8)
    H += fleck * 1.2
    return H, c, rough, a, b, f


def surface(name):
    """One finished pizza from rim to rim: sauce, pooled mozzarella, browning, oil and contact shading."""
    v = VARIANTS[name]
    n = N
    seed = v["seed"]
    rng = np.random.default_rng(seed)
    x, y = grid(n)
    X, Z = x * R_DISC, y * R_DISC
    gx, gy = np.mgrid[0:n, 0:n][::-1].astype(np.float32)
    r = np.sqrt(x * x + y * y)
    layout = poisson(rng, v["items"], v["slices"])
    H, c, rough, a, b, f = sauce_layer(seed, v["sauce"] == "green")

    count, gap, r0, r1 = v["cheese"]
    spots = []
    for _ in range(20000):
        if len(spots) == count:
            break
        q, t = np.sqrt(rng.random()) * 1.95, rng.random() * 2 * np.pi
        p = (np.cos(t) * q, np.sin(t) * q)
        if all(np.hypot(p[0] - s[0], p[1] - s[1]) > gap for s in spots):
            spots.append((p[0], p[1], r0 + rng.random() * (r1 - r0)))
    n1, n2 = fbm(n, n, 3.4, 2, 60, seed + 50), fbm(n, n, 3.4, 2, 60, seed + 51)
    m1, m2 = fbm(n, n, 2.6, 8, 160, seed + 52), fbm(n, n, 2.6, 8, 160, seed + 53)
    wx, wz = X + (n1 - 0.5) * 0.62 + (m1 - 0.5) * 0.16, Z + (n2 - 0.5) * 0.62 + (m2 - 0.5) * 0.16
    acc = np.zeros((n, n), np.float32)
    for sx, sz, sr in spots:
        ang, sq = rng.random() * np.pi, 0.72 + rng.random() * 0.5
        dx, dz = wx - sx, wz - sz
        u, w = dx * np.cos(ang) + dz * np.sin(ang), -dx * np.sin(ang) + dz * np.cos(ang)
        acc += np.exp(-((u * u * sq + w * w / sq) / (sr * sr)) * 0.95)
    acc *= 1 - ss(0.735, 0.79, r + (m1 - 0.5) * 0.04)
    th = v["th"]
    cv = ss(th - 0.03, th + 0.13, acc + (n1 - 0.5) * 0.1)
    body = np.clip((acc - th) / 0.9, 0, 1) ** 0.5
    P = rng.random((520, 2)) * n
    R = 3.5 + rng.random(520) ** 2.0 * 21
    bub, ib, cb = domes(gx + (m1 - 0.5) * 22, gy + (m2 - 0.5) * 22, P, R, 0.55, 4)
    pop = rng.random(520) < 0.3  # burst bubbles leave a shallow crater
    bubble = bub * (0.34 + 0.0 * bub) * np.where(pop[ib], ss(0.35, 0.95, cb) * 1.1, 1.0)
    Hc = body * 13 + bubble * body * 1.0 + (n2 - 0.5) * 9 + (n1 - 0.5) * 5 + (m1 - 0.5) * 2.0
    Hc = cv2.GaussianBlur(Hc, (0, 0), 1.6)  # melted things have no grit
    H = H * (1 - cv) + Hc * cv

    # colour of the melt: milky where thick, amber and see-through where thin
    milk = ramp(np.clip(body * 1.15 + (m2 - 0.5) * 0.3, 0, 1), [(0, "#dd9c55"), (0.22, "#ecc583"), (0.5, "#f1dcae"), (1, "#f8ebcd")])
    if v["sauce"] == "green":
        milk = mix(milk, rgb("#efe0a8"), 0.25)
    gold = np.clip(ss(0.5, 0.95, bub / 16 * 0.85 + n1 * 0.42) * v["brown"] + ss(0.62, 0.9, n2) * 0.4 * v["brown"], 0, 1)
    milk = mix(milk, rgb("#e2a64f"), gold * 0.72)
    hot = (rng.random(520) < 0.30 * v["brown"])[ib] * (1 - ss(0.25, 0.85, cb + (f - 0.5) * 0.5 + (m1 - 0.5) * 0.5)) * (bub > 0) * ss(0.25, 0.6, body)
    milk = mix(milk, rgb("#b06a28"), np.clip(cv2.GaussianBlur(hot.astype(np.float32), (0, 0), 4) * 1.4, 0, 1) * 0.75)
    milk = mix(milk, rgb("#6b3416"), ss(0.35, 0.95, hot) * 0.8)
    c = mix(c, milk, np.clip(cv, 0, 1) * (0.72 + 0.28 * ss(0.05, 0.3, body)))
    # orange oil weeping out along the edge of the cheese
    weep = np.exp(-(((acc - th + 0.03) / 0.085) ** 2)) * ss(0.35, 0.7, n1)
    c = mix(c, rgb("#d07a22" if v["sauce"] == "red" else "#b79a35"), weep * 0.5)
    rough = rough * (1 - cv) + (0.25 + 0.05 * f + 0.2 * gold + 0.22 * hot) * cv
    # oil finds the low ground
    sm = cv2.GaussianBlur(H, (0, 0), 7)
    pool = ss(0.5, 0.75, fbm(n, n, 3.0, 3, 60, seed + 60)) * ss(-0.5, 2.5, sm - H) * (1 - ss(0.72, 0.77, r))
    oil = np.clip(pool + weep * 0.7, 0, 1)
    c = mix(c, c * rgb("#ffb35a") * 1.05, oil * 0.5)
    rough = rough * (1 - oil * 0.72) + 0.1 * oil * 0.72
    H = H * (1 - oil * 0.45) + sm * oil * 0.45

    # caramelised edge where the sauce meets the crust
    e = r + (n1 - 0.5) * 0.035 + (m2 - 0.5) * 0.03
    dry = ss(0.70, 0.775, e)
    c = mix(c, rgb("#6d2410" if v["sauce"] == "red" else "#6a5a22"), dry * 0.5 * (1 - cv * 0.6))
    bare = ss(0.775, 0.80, e)
    c = mix(c, mix(rgb("#d79a55"), rgb("#b8702f"), n2), bare)
    rough = rough + 0.25 * bare
    H = H * (1 - bare * 0.8)

    # toppings press in, and leave a soft shadow and a stain underneath
    contact = np.zeros((n, n), np.float32)
    for kind, list_ in layout.items():
        for it in list_:
            d = np.hypot(X - it[0], Z - it[1]) / (FOOT[kind] * it[3])
            soft = 0.9 if kind == "basil" else 1.0
            contact = np.maximum(contact, (1 - ss(0.82, 1.24, d)) * soft)
            j, i = int((it[1] / R_DISC + 1) * n / 2), int((it[0] / R_DISC + 1) * n / 2)
            rad = max(3, int(FOOT[kind] * PX * 0.5))
            it.append(float(np.percentile(H[max(0, j - rad) : j + rad, max(0, i - rad) : i + rad], 72) / PX))
    c = c * mix(np.float32([1, 1, 1]), np.float32([0.42, 0.26, 0.17]), contact * 0.7)
    c = c * mix(np.float32([0.5, 0.32, 0.24]), np.float32([1, 1, 1]), occlusion(H, 1.1))

    save(f"{name}", c, 82)
    save(f"{name}_n", normal(cv2.GaussianBlur(H, (0, 0), 0.8), 0.5, False), 82)
    order = np.clip(1.02 - acc / 1.25, 0, 1)
    d = np.dstack([np.clip(H / HEIGHT_RANGE, 0, 1), np.clip(rough, 0.05, 1), order])
    save(f"{name}_d", cv2.resize(d, (512, 512), interpolation=cv2.INTER_AREA), 84)
    return {"cheese": [[round(float(q), 3) for q in s] for s in spots], **{k: [[round(float(q), 3) for q in s] for s in l] for k, l in layout.items()}}


def pizza():
    out = {k: surface(k) for k in VARIANTS}
    json.dump(out, open(os.path.join(OUT, "layout.json"), "w"))
    rim("rim", 700, 0.85)
    rim("rim_hot", 700, 2.1, relief=False)
    # freshly spread sauce, before any heat, and the order in which the ladle reaches it
    n = N
    H, c, rough, a, b, f = sauce_layer(3)
    c = np.clip(c * 1.12, 0, 1) * mix(np.float32([0.6, 0.4, 0.3]), np.float32([1, 1, 1]), occlusion(H, 0.9))
    save("sauce", c, 80)
    save("sauce_n", normal(cv2.GaussianBlur(H, (0, 0), 0.9), 0.5, False), 78)
    x, y = grid(n)
    r, th = np.sqrt(x * x + y * y), np.arctan2(y, x)
    turn = (r / 0.8 * 3.4 - th / (2 * np.pi)) % 1.0
    arrive = np.clip(r / 0.8, 0, 1) * 0.88 + (turn - 0.5) * 0.12 + (a - 0.5) * 0.2 + (b - 0.5) * 0.05
    arrive = np.where(r > 0.782 + (a - 0.5) * 0.05, 1.0, np.clip(arrive, 0.02, 0.96)).astype(np.float32)
    save("arrive", cv2.resize(np.dstack([arrive, np.clip(H / HEIGHT_RANGE, 0, 1), rough]), (512, 512), interpolation=cv2.INTER_AREA), 88)


def dough():
    n = 512
    a = fbm(n, n, 2.6, 3, 120, 51)
    pores = ss(0.78, 0.96, fbm(n, n, 1.4, 14, 110, 52))
    hgt = a * 6 - pores * 1.6 + fbm(n, n, 1.2, 40, 220, 53) * 0.7
    save("dough_n", normal(cv2.GaussianBlur(hgt, (0, 0), 0.8), 0.5), 80)


def pepperoni():
    """Three different slices side by side."""
    n = 512
    A, B, D = [], [], []
    for k in range(3):
        rng = np.random.default_rng(60 + k)
        x, y = grid(n)
        gx, gy = np.mgrid[0:n, 0:n][::-1].astype(np.float32)
        r = np.sqrt(x * x + y * y)
        a, b, f = fbm(n, n, 3.0, 2, 60, 600 + k), fbm(n, n, 2.0, 8, 160, 610 + k), fbm(n, n, 1.4, 30, 256, 620 + k)
        # coarse grind: meat grains with fat between and inside
        P = rng.random((520, 2)) * n
        R = 8 + rng.random(520) ** 1.6 * 20
        g, ig, cg = domes(gx + (b - 0.5) * 26, gy + (a - 0.5) * 26, P, R, 0.4, 5)
        tone = rng.random(520)[ig]
        fat = ((rng.random(520) < 0.2)[ig] * (1 - ss(0.35, 0.72, cg + (b - 0.5) * 0.7 + (f - 0.5) * 0.4))).astype(np.float32)
        c = ramp(tone * 0.6 + a * 0.4, [(0, "#74200f"), (0.4, "#8f2c14"), (0.75, "#a63a1b"), (1, "#b64c26")])
        c = mix(c, rgb("#5f170b"), ss(0.7, 1.0, cg) * 0.42)
        c = mix(c, rgb("#d58a55"), np.clip(fat, 0, 1) * 0.8)
        c = c * (0.86 + 0.28 * f[..., None])
        e = r + (a - 0.5) * 0.16 + (b - 0.5) * 0.07
        c = mix(c, rgb("#6a1c0c"), ss(0.62, 0.86, e) * 0.7)
        c = mix(c, rgb("#2e0f08"), ss(0.84, 0.985, e) * (0.45 + 0.75 * ss(0.35, 0.7, a)))
        Q = rng.random((60, 2)) * n
        bl, _, cbl = domes(gx, gy, Q, 7 + rng.random(60) ** 2 * 22, 0.55, 3)
        c = mix(c, rgb("#4a160a"), (1 - ss(0.2, 0.8, cbl)) * (bl > 0) * 0.35)
        oil = ss(0.62, 0.2, r + (a - 0.5) * 0.5)
        c = mix(c, c * rgb("#ff9a44") * 1.15, oil * 0.35)
        H = g * 0.14 - fat * 1.4 + bl * 0.14 + a * 5 + f * 1.0
        c = c * mix(np.float32([0.55, 0.35, 0.28]), np.float32([1, 1, 1]), occlusion(H, 0.9))
        rough = np.clip(0.44 + 0.14 * f - 0.24 * oil + 0.2 * ss(0.84, 0.98, e) - 0.1 * fat, 0.12, 1)
        A.append(c), B.append(normal(cv2.GaussianBlur(H, (0, 0), 0.9), 0.55, False)), D.append(np.dstack([rough] * 3))
    save("pepperoni", np.hstack(A), 82)
    save("pepperoni_n", np.hstack(B), 80)
    save("pepperoni_d", cv2.resize(np.hstack(D), (384, 128), interpolation=cv2.INTER_AREA), 80)


def basil():
    n = 512
    x, y = grid(n)  # x across, y along the leaf (stem at the bottom)
    a, b, f = fbm(n, n, 3.0, 2, 60, 71), fbm(n, n, 2.2, 8, 160, 72), fbm(n, n, 1.4, 30, 256, 73)
    ax = np.abs(x + (a - 0.5) * 0.05)
    t = (y + 1) / 2
    mid = np.exp(-((ax / (0.012 + 0.02 * t)) ** 2))
    # side veins leave the midrib and bend towards the tip
    phase_ = y * 3.3 - 0.0 + 2.1 * ax**0.72 + np.sign(x) * 0.16 + (a - 0.5) * 0.35
    q = phase_ % 1.0
    dq = np.minimum(q, 1 - q)
    vein = np.exp(-((dq / (0.05 * (1.1 - 0.75 * np.clip(ax, 0, 1)))) ** 2))
    # fine net between them
    rng = np.random.default_rng(74)
    d, _ = cKDTree(rng.random((1500, 2)) * 2 - 1).query(np.stack([x + (b - 0.5) * 0.05, y], -1).reshape(-1, 2), k=2)
    net = 1 - ss(0.0, 0.012, (d[:, 1] - d[:, 0]).reshape(n, n).astype(np.float32))
    puff = np.sin(np.clip(q, 0, 1) * np.pi) ** 0.8
    c = ramp(np.clip(0.35 * a + 0.35 * b + 0.3 * puff, 0, 1), [(0, "#1c3a12"), (0.4, "#2f5a1c"), (0.7, "#467728"), (1, "#6a9a3c")])
    c = mix(c, rgb("#88ad55"), np.clip(vein * 0.5 + net * 0.13, 0, 1))
    c = mix(c, rgb("#a9c47c"), mid * 0.8)
    wilt = ss(0.72, 1.0, ax + (a - 0.5) * 0.4) * 0.5 + ss(0.8, 0.98, b * 0.5 + a * 0.55) * 0.5
    c = mix(c, rgb("#3a3a14"), np.clip(wilt, 0, 1) * 0.55)
    c = c * (0.88 + 0.24 * f[..., None])
    H = puff * 15 * (1 - ax * 0.4) - vein * 3 - mid * 9 - net * 0.9 + b * 5 + f * 0.6
    c = c * mix(np.float32([0.5, 0.55, 0.4]), np.float32([1, 1, 1]), occlusion(H, 0.8))
    save("basil", c, 84)
    save("basil_n", normal(cv2.GaussianBlur(H, (0, 0), 1.2), 0.5, False), 80)


def tomato_cut():
    n = 512
    x, y = grid(n)
    r = np.sqrt(x * x + y * y)
    th = np.arctan2(y, x)
    a = fbm(n, n, 1.8, 3, 160, 81)
    k = 5
    s = np.cos(th * k + (a - 0.5) * 1.2)
    core = 0.2 + 0.05 * s
    cavity = ss(core, core + 0.07, r) * (1 - ss(0.68, 0.76, r)) * ss(-0.35, 0.15, s)
    c = mix(rgb("#cf3a22"), rgb("#e4573a"), a)
    c = mix(c, rgb("#ec8f6c"), (1 - ss(0.1, 0.24, r)) * 0.75)
    c = mix(c, rgb("#b9341a"), cavity * 0.85)
    c = mix(c, rgb("#a81f12"), ss(0.92, 0.98, r))
    rng = np.random.default_rng(8)
    seeds = np.zeros((n, n), np.float32)
    for i in range(k):
        for _ in range(9):
            ang = (i * 2 * np.pi + rng.normal(0, 0.62)) / k
            q = 0.34 + rng.random() * 0.3
            cx, cy = np.cos(ang) * q, np.sin(ang) * q
            dx, dy = x - cx, y - cy
            u = dx * np.cos(ang) + dy * np.sin(ang)
            w = -dx * np.sin(ang) + dy * np.cos(ang)
            seeds = np.maximum(seeds, 1 - ss(0.6, 1.0, np.sqrt((u / 0.055) ** 2 + (w / 0.032) ** 2)))
    c = mix(c, rgb("#eec27a"), seeds * 0.9)
    save("tomato_cut", c * (0.94 + 0.1 * a[..., None]), 86)


def zucchini():
    n = 256
    x, y = grid(n)
    r = np.sqrt(x * x + y * y)
    a = fbm(n, n, 1.6, 3, 100, 91)
    c = mix(rgb("#e4e2a4"), rgb("#cdd183"), a)
    ring = np.exp(-(((r - 0.45) / 0.09) ** 2))
    c = mix(c, rgb("#b9c06c"), ring * 0.6)
    c = mix(c, rgb("#3d5a22"), ss(0.86, 0.93, r))
    grill = np.exp(-((((x * 0.8 + y * 0.6) * 2.6) % 1.0 - 0.5) / 0.1) ** 2)
    c = mix(c, rgb("#5e3716"), grill * 0.72 * ss(0.3, 0.6, a + 0.2))
    save("zucchini", c, 82)


def flour():
    n = 1024
    x, y = grid(n)
    r = np.sqrt(x * x + y * y)
    a = fbm(n, n, 3.0, 2, 300, 101)
    g = fbm(n, n, 0.5, 60, 512, 102)
    base = np.exp(-((np.maximum(r - 0.42, 0) / 0.2) ** 2))
    dust = ss(0.3, 0.95, a * 0.8 + g * 0.22) * base
    specks = ss(0.93, 0.99, g) * np.exp(-((r / 0.75) ** 4))
    save("flour", np.clip(dust * 0.85 + specks * 0.6, 0, 1) * (1 - ss(0.9, 1.0, r)), 80)


def window_light():
    n = 512
    y, x = np.mgrid[0:n, 0:n].astype(np.float32) / n
    u = x + (y - 0.5) * 0.34
    v = y
    img = np.zeros((n, n), np.float32)
    for i in range(3):
        for j in range(4):
            x0, y0 = 0.2 + i * 0.2, 0.1 + j * 0.2
            img = np.maximum(
                img,
                ss(x0, x0 + 0.004, u) * (1 - ss(x0 + 0.176, x0 + 0.18, u)) * ss(y0, y0 + 0.004, v) * (1 - ss(y0 + 0.176, y0 + 0.18, v)),
            )
    leaf = ss(0.5, 0.66, fbm(n, n, 2.4, 2, 24, 111))
    img *= 1 - leaf * ss(0.25, 0.8, u) * 0.75
    img = cv2.GaussianBlur(img, (0, 0), 6) * 0.7 + cv2.GaussianBlur(img, (0, 0), 16) * 0.3
    save("window_light", img, 82)


def smoke():
    n = 256
    save("smoke", np.dstack([fbm(n, n, 2.3, 1, 60, 121), fbm(n, n, 1.7, 3, 100, 122), fbm(n, n, 2.0, 2, 60, 123)]), 82)


ALL = [wood, plaster, brick, pizza, dough, pepperoni, basil, tomato_cut, zucchini, flour, window_light, smoke]
if __name__ == "__main__":
    pick = set(sys.argv[1:])
    for f in ALL:
        if not pick or f.__name__ in pick:
            f()
