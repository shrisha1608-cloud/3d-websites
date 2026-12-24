import * as THREE from 'three';

const W = 0.6;
const S = 0.17;
type P = [number, number];

/** A line of even thickness as a closed outline */
function stroke(points: P[]) {
  const left: P[] = [];
  const right: P[] = [];
  points.forEach(([x, y], i) => {
    const [ax, ay] = points[Math.max(0, i - 1)];
    const [bx, by] = points[Math.min(points.length - 1, i + 1)];
    const l = Math.hypot(bx - ax, by - ay);
    const nx = (-(by - ay) / l) * S * 0.5;
    const ny = ((bx - ax) / l) * S * 0.5;
    left.push([x + nx, y + ny]);
    right.unshift([x - nx, y - ny]);
  });
  return [...left, ...right];
}
const arc = (cx: number, cy: number, rx: number, ry: number, from: number, to: number, n = 22): P[] =>
  Array.from({ length: n }, (_, i) => {
    const a = THREE.MathUtils.degToRad(from + ((to - from) * i) / (n - 1));
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  });
const mid = W / 2;
const rx = (W - S) / 2;

const GLYPHS: Record<string, P[][]> = {
  S: [stroke([...arc(mid, 0.7075, rx, 0.2075, 28, 268), ...arc(mid, 0.2925, rx, 0.2075, 88, -152)])],
  C: [stroke(arc(mid, 0.5, rx, 0.415, 48, 312, 34))],
  K: [
    [[0, 0], [S, 0], [S, 1], [0, 1]],
    [[S * 0.9, 0.36], [W - S * 1.05, 1], [W + 0.03, 1], [S * 0.9, 0.19]],
    [[S + 0.06, 0.47], [S + 0.17, 0.6], [W + 0.06, 0], [W - S * 1.1, 0]],
  ],
  E: [[[0, 0], [W - 0.04, 0], [W - 0.04, S], [S, S], [S, 0.5 - S / 2], [W - 0.1, 0.5 - S / 2], [W - 0.1, 0.5 + S / 2], [S, 0.5 + S / 2], [S, 1 - S], [W - 0.04, 1 - S], [W - 0.04, 1], [0, 1]]],
  T: [[[mid - S / 2, 0], [mid + S / 2, 0], [mid + S / 2, 1 - S], [W, 1 - S], [W, 1], [0, 1], [0, 1 - S], [mid - S / 2, 1 - S]]],
};

/** Solid capital letters, one unit tall, centred on x, standing on y = 0. */
export function lettering(text: keyof typeof GLYPHS | string, depth = 0.14, gap = 0.17) {
  const shapes: THREE.Shape[] = [];
  const total = text.length * W + (text.length - 1) * gap;
  [...text].forEach((ch, i) => {
    const x0 = -total / 2 + i * (W + gap);
    (GLYPHS[ch] ?? []).forEach((pts) => {
      shapes.push(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x + x0, y))));
    });
  });
  return new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.014, bevelSegments: 1 });
}
