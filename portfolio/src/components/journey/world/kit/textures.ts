import * as THREE from 'three';
import { seeded } from './random';

/** Every texture is generated here, once, the first time it is needed. */
const cache = new Map<string, THREE.Texture>();
function once<T extends THREE.Texture>(key: string, make: () => T): T {
  const hit = cache.get(key);
  if (hit) return hit as T;
  const t = make();
  cache.set(key, t);
  return t;
}

/* ---------- Tiling gradient noise ---------- */
function tileNoise(period: number, seed: number) {
  const r = seeded(seed);
  const angle = Float32Array.from({ length: period * period }, () => r.next() * Math.PI * 2);
  const gx = angle.map(Math.cos);
  const gy = angle.map(Math.sin);
  const f = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x: number, y: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const u = x - xi;
    const w = y - yi;
    const at = (i: number, j: number) => {
      const k = (((yi + j) % period + period) % period) * period + (((xi + i) % period + period) % period);
      return gx[k] * (u - i) + gy[k] * (w - j);
    };
    const a = at(0, 0) + (at(1, 0) - at(0, 0)) * f(u);
    const b = at(0, 1) + (at(1, 1) - at(0, 1)) * f(u);
    return (a + (b - a) * f(w)) * 1.5;
  };
}

/**
 * The one detail map every surface shares.
 * red, green: normal; blue: craggy height; alpha: soft mottling.
 */
export const detailTexture = () =>
  once('detail', () => {
    const N = 128;
    const octaves = [4, 8, 16, 32, 64].map((p, i) => ({ p, n: tileNoise(p, 11 + i) }));
    const soft = [3, 6, 12, 24].map((p, i) => ({ p, n: tileNoise(p, 71 + i) }));
    const h = new Float32Array(N * N);
    const m = new Float32Array(N * N);
    for (let y = 0; y < N; y += 1) {
      for (let x = 0; x < N; x += 1) {
        let v = 0;
        let a = 0.5;
        octaves.forEach(({ p, n }) => {
          v += (1 - Math.abs(n((x / N) * p, (y / N) * p)) * 1.9) * a;
          a *= 0.52;
        });
        h[y * N + x] = v;
        let s = 0;
        a = 0.55;
        soft.forEach(({ p, n }) => {
          s += n((x / N) * p, (y / N) * p) * a;
          a *= 0.55;
        });
        m[y * N + x] = s * 0.5 + 0.5;
      }
    }
    let lo = Infinity;
    let hi = -Infinity;
    h.forEach((v) => {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    });
    const data = new Uint8Array(N * N * 4);
    const g = (x: number, y: number) => (h[((y + N) % N) * N + ((x + N) % N)] - lo) / (hi - lo);
    for (let y = 0; y < N; y += 1) {
      for (let x = 0; x < N; x += 1) {
        const i = (y * N + x) * 4;
        const dx = (g(x - 1, y) - g(x + 1, y)) * 5;
        const dy = (g(x, y - 1) - g(x, y + 1)) * 5;
        const l = Math.hypot(dx, dy, 1);
        data[i] = (dx / l) * 127 + 128;
        data[i + 1] = (dy / l) * 127 + 128;
        data[i + 2] = g(x, y) * 255;
        data[i + 3] = THREE.MathUtils.clamp(m[y * N + x], 0, 1) * 255;
      }
    }
    const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

function canvas(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** A twig with a dozen leaves. Pale, so each plant can tint it. */
export const leafTexture = () =>
  once('leaf', () => {
    const t = canvas(256, 256, (g) => {
      const r = seeded(5);
      // Same colour everywhere under the alpha, so mipmaps do not get dark edges.
      g.fillStyle = 'rgba(190,196,150,0.004)';
      g.fillRect(0, 0, 256, 256);
      const leaf = (x: number, y: number, a: number, len: number) => {
        g.save();
        g.translate(x, y);
        g.rotate(a);
        const w = len * r.range(0.26, 0.34);
        const v = r.range(0.72, 1);
        g.beginPath();
        g.moveTo(0, 0);
        g.bezierCurveTo(len * 0.25, -w * 1.5, len * 0.8, -w * 0.9, len, 0);
        g.bezierCurveTo(len * 0.8, w * 0.9, len * 0.25, w * 1.5, 0, 0);
        g.fillStyle = `rgb(${225 * v},${230 * v},${188 * v})`;
        g.fill();
        g.strokeStyle = `rgba(120,130,80,0.55)`;
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(len * 0.9, 0);
        g.stroke();
        g.restore();
      };
      g.strokeStyle = 'rgb(120,100,72)';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(128, 250);
      g.quadraticCurveTo(118, 140, 132, 40);
      g.stroke();
      for (let i = 0; i < 17; i += 1) {
        const k = i / 16;
        const side = i % 2 ? 1 : -1;
        leaf(126 + Math.sin(k * 5) * 5, 226 - k * 180, -Math.PI / 2 + side * r.range(0.55, 1.15), r.range(58, 86) * (1 - k * 0.25));
      }
      leaf(132, 54, -Math.PI / 2 + 0.05, 52);
    });
    return t;
  });

/** Soft billow for clouds, smoke and mist. Alpha only. */
export const puffTexture = () =>
  once('puff', () => {
    const N = 128;
    const oct = [3, 6, 12, 24].map((p, i) => ({ p, n: tileNoise(p, 131 + i) }));
    const data = new Uint8Array(N * N * 4);
    for (let y = 0; y < N; y += 1) {
      for (let x = 0; x < N; x += 1) {
        const u = (x / (N - 1)) * 2 - 1;
        const w = (y / (N - 1)) * 2 - 1;
        let s = 0;
        let a = 0.55;
        oct.forEach(({ p, n }) => {
          s += n((x / N) * p, (y / N) * p) * a;
          a *= 0.55;
        });
        const d = 1 - Math.hypot(u, w);
        const v = THREE.MathUtils.smoothstep(d + s * 0.52, 0.06, 0.95) * THREE.MathUtils.smoothstep(d, 0, 0.25);
        const i = (y * N + x) * 4;
        data[i] = data[i + 1] = data[i + 2] = data[i + 3] = v * 255;
      }
    }
    const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    return t;
  });

/** Lines of writing, too small to read. */
export const pageTexture = () =>
  once('page', () =>
    canvas(256, 320, (g) => {
      const r = seeded(9);
      g.fillStyle = '#efe6d0';
      g.fillRect(0, 0, 256, 320);
      g.fillStyle = 'rgba(70,62,54,0.62)';
      g.fillRect(30, 30, 110, 10);
      for (let y = 58; y < 290; y += 14) {
        if (y > 128 && y < 200) continue;
        g.fillRect(30, y, r.range(120, 196), 4);
      }
      g.strokeStyle = 'rgba(60,110,104,0.8)';
      g.lineWidth = 4;
      g.beginPath();
      g.arc(92, 162, 26, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.moveTo(140, 186);
      g.lineTo(168, 138);
      g.lineTo(198, 186);
      g.closePath();
      g.stroke();
    })
  );

/** What you see through the study window: a lamp, shelves, books. */
export const studyTexture = () =>
  once('study', () =>
    canvas(512, 384, (g) => {
      const r = seeded(21);
      const bg = g.createRadialGradient(180, 210, 10, 200, 210, 400);
      bg.addColorStop(0, '#ffe2a6');
      bg.addColorStop(0.35, '#f0a95c');
      bg.addColorStop(1, '#6d3a1e');
      g.fillStyle = bg;
      g.fillRect(0, 0, 512, 384);
      const spines = ['#5b2d20', '#27504c', '#8a4a26', '#3a3431', '#a8713a', '#4c5b3a'];
      for (let row = 0; row < 3; row += 1) {
        const y = 92 + row * 98;
        g.fillStyle = '#4a2a18';
        g.fillRect(236, y, 276, 9);
        let x = 244;
        while (x < 500) {
          const w = r.range(9, 20);
          const h = r.range(48, 78);
          if (r.next() > 0.12) {
            g.fillStyle = r.pick(spines);
            g.fillRect(x, y - h, w, h);
            g.fillStyle = 'rgba(255,220,150,0.35)';
            g.fillRect(x + 2, y - h + 10, w - 4, 3);
          }
          x += w + 2;
        }
      }
    })
  );

export const chalkTexture = () =>
  once('chalk', () =>
    canvas(256, 192, (g) => {
      g.fillStyle = '#24383a';
      g.fillRect(0, 0, 256, 192);
      g.fillStyle = 'rgba(255,255,255,0.05)';
      g.fillRect(20, 100, 200, 40);
      g.strokeStyle = 'rgba(238,236,222,0.88)';
      g.lineWidth = 4;
      g.lineCap = 'round';
      g.strokeRect(30, 34, 42, 42);
      g.beginPath();
      g.arc(128, 55, 22, 0, Math.PI * 2);
      g.moveTo(182, 76);
      g.lineTo(204, 34);
      g.lineTo(226, 76);
      g.closePath();
      g.stroke();
      g.font = '600 40px Georgia, serif';
      g.fillStyle = 'rgba(238,236,222,0.88)';
      g.fillText('a b c', 34, 142);
      g.fillText('1 2 3', 138, 142);
    })
  );
