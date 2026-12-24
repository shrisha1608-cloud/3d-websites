import * as THREE from 'three';
import { seeded, type Random } from './random';

/** Drawn once per key and reused. Everything on a screen or sign is made here. */
const cache = new Map<string, THREE.CanvasTexture>();
export function drawn(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, r: Random) => void) {
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!, seeded(key.length * 31 + key.charCodeAt(0)));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  cache.set(key, t);
  return t;
}
export const SANS = '"Inter", system-ui, sans-serif';
export const MONO = '"JetBrains Mono", ui-monospace, monospace';
export const SERIF = '"Fraunces", Georgia, serif';

const CODE = ['#5eead4', '#f59e6b', '#e6f2f0', '#93aba8', '#e9be6a'];

/** Lines of code. Tiles vertically, so it can scroll. */
export const codeScreen = () => {
  const t = drawn('code', 256, 512, (g, r) => {
    g.fillStyle = '#0c1a1d';
    g.fillRect(0, 0, 256, 512);
    for (let y = 10; y < 508; y += 16) {
      let x = 16 + Math.floor(r.range(0, 4)) * 16;
      const words = Math.floor(r.range(1, 5));
      for (let k = 0; k < words && x < 230; k += 1) {
        const w = r.range(14, 54);
        g.fillStyle = r.pick(CODE);
        g.globalAlpha = 0.9;
        g.fillRect(x, y, Math.min(w, 240 - x), 7);
        x += w + 8;
      }
    }
  });
  t.wrapT = THREE.RepeatWrapping;
  return t;
};

/** A small layered network, for AI work */
export const networkScreen = () =>
  drawn('network', 320, 200, (g) => {
    g.fillStyle = '#0a191d';
    g.fillRect(0, 0, 320, 200);
    const layers = [3, 5, 5, 2].map((n, l) => Array.from({ length: n }, (_, i) => [50 + l * 72, 100 + (i - (n - 1) / 2) * 34]));
    g.strokeStyle = 'rgba(94,234,212,0.4)';
    g.lineWidth = 1.5;
    layers.slice(0, -1).forEach((a, l) => a.forEach(([x, y]) => layers[l + 1].forEach(([u, w]) => {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(u, w);
      g.stroke();
    })));
    layers.flat().forEach(([x, y], i) => {
      g.fillStyle = i % 4 === 1 ? '#f59e6b' : '#5eead4';
      g.beginPath();
      g.arc(x, y, 8, 0, 7);
      g.fill();
    });
  });

/** A farm shop's product grid */
export const shopScreen = () =>
  drawn('shop', 512, 320, (g) => {
    g.fillStyle = '#f3efe2';
    g.fillRect(0, 0, 512, 320);
    g.fillStyle = '#3f7a4c';
    g.fillRect(0, 0, 512, 46);
    g.fillStyle = '#f3efe2';
    g.fillRect(20, 16, 90, 14);
    g.fillRect(400, 14, 92, 18);
    const tones = ['#d9572f', '#e5a835', '#6f9a3e', '#8a5a8f', '#c98a4a', '#4f8f5e'];
    for (let i = 0; i < 6; i += 1) {
      const x = 20 + (i % 3) * 162;
      const y = 62 + Math.floor(i / 3) * 128;
      g.fillStyle = '#ffffff';
      g.fillRect(x, y, 148, 116);
      g.fillStyle = tones[i];
      g.beginPath();
      g.arc(x + 74, y + 42, 26, 0, 7);
      g.fill();
      g.fillStyle = '#5b6a5a';
      g.fillRect(x + 14, y + 78, 84, 8);
      g.fillStyle = '#e07b39';
      g.fillRect(x + 14, y + 94, 48, 12);
    }
  });

/** Text page with a picture, for writing work */
export const articleScreen = () =>
  drawn('article', 320, 400, (g, r) => {
    g.fillStyle = '#f6f0e1';
    g.fillRect(0, 0, 320, 400);
    g.fillStyle = '#2d4043';
    g.fillRect(28, 30, 220, 20);
    g.fillRect(28, 58, 150, 20);
    g.fillStyle = '#d98d62';
    g.fillRect(28, 96, 264, 92);
    g.fillStyle = '#3f8f86';
    g.beginPath();
    g.moveTo(28, 188);
    g.lineTo(120, 120);
    g.lineTo(190, 188);
    g.fill();
    g.fillStyle = 'rgba(45,64,67,0.55)';
    for (let y = 206; y < 380; y += 14) g.fillRect(28, y, r.range(180, 264), 6);
  });

/** Plain sign. `ink` on `ground`, sized to fit. */
export const sign = (text: string, w: number, h: number, ink = '#f3ead6', ground = '#1d2f32', font = SANS, weight = 700) =>
  drawn(`sign:${text}:${w}:${h}:${ink}:${ground}`, w, h, (g) => {
    if (ground !== 'none') {
      g.fillStyle = ground;
      g.fillRect(0, 0, w, h);
    }
    const lines = text.split('\n');
    let size = (h / lines.length) * 0.66;
    g.font = `${weight} ${size}px ${font}`;
    const widest = Math.max(...lines.map((l) => g.measureText(l).width));
    if (widest > w * 0.88) size *= (w * 0.88) / widest;
    g.font = `${weight} ${size}px ${font}`;
    g.fillStyle = ink;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    lines.forEach((l, i) => g.fillText(l, w / 2, (h / lines.length) * (i + 0.54)));
  });
