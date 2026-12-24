import * as THREE from 'three';
import { LAST_STOP, places, type IslandPlace, type LandmarkPlace } from './places';

export interface Pose {
  pos: THREE.Vector3;
  look: THREE.Vector3;
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const faceDir = (p: IslandPlace) => v(Math.sin(p.face), 0, Math.cos(p.face));
export const centre = (p: IslandPlace) => v(...p.position);

export function toWorld(place: IslandPlace, local: readonly [number, number, number]) {
  return v(...local)
    .applyAxisAngle(THREE.Object3D.DEFAULT_UP, place.face)
    .add(centre(place));
}

/* ---------- Noise ---------- */
function hash(x: number, y: number, z: number) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
const fade = (t: number) => t * t * (3 - 2 * t);

/** Smooth value noise from -1 to 1. */
export function noise(x: number, y: number, z: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);
  const u = fade(x - xi);
  const w = fade(y - yi);
  const q = fade(z - zi);
  const l = THREE.MathUtils.lerp;
  const c = (a: number, b: number, d: number) => hash(xi + a, yi + b, zi + d);
  return (
    l(
      l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), w),
      l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), w),
      q
    ) * 2 - 1
  );
}

/** Ground height at a local point, relative to the island's origin. */
export function groundHeight(index: number, x: number, z: number) {
  // Only the Origin rolls everywhere. The other islands are level where people build and walk.
  if (index > 0) return 0;
  return noise(x * 0.16 + index * 17, 3, z * 0.16) * 0.32;
}

/* ---------- Camera ---------- */
export interface CameraPath {
  fov: number;
  at: (stop: number, out: Pose) => void;
  focus: (place: IslandPlace, landmark: LandmarkPlace) => Pose;
  /** 0 close to an island, 1 when the whole world is in view */
  wide: (stop: number) => number;
}

/** Steps back along `from` until every island is inside the screen, with room for the text below. */
function fitAll(from: THREE.Vector3, fov: number, aspect: number): Pose {
  const camera = new THREE.PerspectiveCamera(fov, aspect);
  const middle = places.reduce((sum, p) => sum.add(centre(p)), v(0, 0, 0)).multiplyScalar(1 / places.length);
  const dir = from.clone().normalize();
  const across = v(dir.z, 0, -dir.x).normalize();
  const look = middle.clone();
  const point = v(0, 0, 0);
  let dist = 90;
  for (let i = 0; i < 80; i += 1) {
    camera.position.copy(look).addScaledVector(dir, dist);
    camera.lookAt(look);
    camera.updateMatrixWorld();
    let left = Infinity;
    let right = -Infinity;
    places.forEach((p) => {
      [-1, 1].forEach((side) => {
        point.copy(centre(p)).addScaledVector(across, p.radius * side).project(camera);
        left = Math.min(left, point.x);
        right = Math.max(right, point.x);
      });
    });
    // Centre the islands, then back away until they fit.
    const off = (left + right) / 2;
    look.addScaledVector(v(1, 0, 0).applyQuaternion(camera.quaternion), off * dist * 0.18);
    if (Math.abs(off) < 0.02 && right - left < 1.92) break;
    if (right - left >= 1.92) dist *= 1.03;
  }
  // The title sits in the lower third, so the islands belong in the upper part.
  look.y -= dist * 0.1;
  return { pos: look.clone().addScaledVector(dir, dist), look };
}

/** Builds the scroll path for the current screen shape. */
export function buildCameraPath(aspect: number): CameraPath {
  const portrait = aspect < 0.85;
  const fov = portrait ? 56 : 40;
  const tanX = Math.tan(THREE.MathUtils.degToRad(fov / 2)) * aspect;
  const spread = THREE.MathUtils.clamp(0.72 / tanX, 1, 2.1);

  const stops: Pose[] = places.map((p) => {
    const dist = Math.max(p.radius * 2.45, (p.radius * (portrait ? 0.86 : 1.08)) / tanX);
    const pos = centre(p).addScaledVector(faceDir(p), dist);
    pos.y += dist * 0.3 + 1.5;
    return { pos, look: centre(p).add(v(0, p.lookY, 0)) };
  });

  const aerialLook = v(-2, 10, -4);
  const aerial: Pose = {
    pos: aerialLook.clone().add(v(-24, 58, 122).multiplyScalar(spread)),
    look: aerialLook,
  };
  // The closing view rises behind the observatory and looks back down the trail.
  const last = places[places.length - 1];
  const closeLook = v(-16, 20, -8);
  const closing = portrait
    ? fitAll(v(-46, 74, -66), fov, aspect)
    : { pos: closeLook.clone().add(v(-58, 38, -58).multiplyScalar(1.2)), look: closeLook };

  const nodes: { stop: number; pose: Pose }[] = [
    { stop: 0, pose: aerial },
    ...stops.map((pose, i) => ({ stop: i + 1, pose })),
  ];
  // It gets there by circling the observatory island at a steady rate, never crossing it.
  const pivot = centre(last);
  const from = stops[stops.length - 1];
  const r0 = from.pos.clone().sub(pivot);
  const r1 = closing.pos.clone().sub(pivot);
  const a0 = Math.atan2(r0.x, r0.z);
  let a1 = Math.atan2(r1.x, r1.z);
  if (a1 > a0) a1 -= Math.PI * 2;
  const ORBIT = 6;
  for (let k = 1; k < ORBIT; k += 1) {
    const t = k / ORBIT;
    const angle = THREE.MathUtils.lerp(a0, a1, t);
    const radius = THREE.MathUtils.lerp(Math.hypot(r0.x, r0.z), Math.hypot(r1.x, r1.z), t);
    nodes.push({
      stop: places.length + t,
      pose: {
        pos: pivot.clone().add(v(Math.sin(angle) * radius, THREE.MathUtils.lerp(r0.y, r1.y, t), Math.cos(angle) * radius)),
        look: from.look.clone().lerp(closing.look, t * t),
      },
    });
  }
  nodes.push({ stop: LAST_STOP, pose: closing });

  const posCurve = new THREE.CatmullRomCurve3(nodes.map((n) => n.pose.pos), false, 'centripetal');
  const lookCurve = new THREE.CatmullRomCurve3(nodes.map((n) => n.pose.look), false, 'centripetal');

  return {
    fov,
    at(stop, out) {
      let i = 0;
      while (i < nodes.length - 2 && stop > nodes[i + 1].stop) i += 1;
      const t = THREE.MathUtils.clamp(
        (stop - nodes[i].stop) / (nodes[i + 1].stop - nodes[i].stop),
        0,
        1
      );
      const u = (i + t) / (nodes.length - 1);
      posCurve.getPoint(u, out.pos);
      lookCurve.getPoint(u, out.look);
    },
    focus(place, landmark) {
      const look = toWorld(place, landmark.at);
      const dist = landmark.view * (portrait ? 1.35 : 1);
      // Approach slightly from the island's middle so neighbours stay out of the way.
      const side = v(landmark.at[0] * -0.045, 0, 1)
        .normalize()
        .applyAxisAngle(THREE.Object3D.DEFAULT_UP, place.face);
      const pos = look.clone().addScaledVector(side, dist);
      look.y += landmark.top * 0.46;
      pos.y += landmark.top * 0.5 + dist * 0.16;
      return { pos, look };
    },
    wide(stop) {
      return Math.max(1 - stop, stop - (LAST_STOP - 1), 0);
    },
  };
}

/* ---------- Pathway ---------- */
export interface TrailPiece {
  pos: THREE.Vector3;
  yaw: number;
  pitch: number;
  bridge: boolean;
  /** Fractional stop at which the traveller reaches this piece */
  stop: number;
}

const GAP = 0.92;

/** The part of the trail that crosses one island, in that island's own coordinates */
export function trailOn(index: number) {
  const place = places[index];
  return buildTrail()
    .filter((p) => !p.bridge && Math.round(p.stop) === index + 1)
    .map((p) => {
      const l = p.pos.clone().sub(centre(place)).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -place.face);
      return { x: l.x, z: l.z, stop: p.stop };
    });
}

export function buildTrail(): TrailPiece[] {
  const pieces: TrailPiece[] = [];
  const edge = (i: number, other: number) => {
    const p = places[i];
    const dir = centre(places[other]).sub(centre(p)).setY(0).normalize();
    return centre(p).addScaledVector(dir, p.radius * 0.93);
  };
  const add = (curve: THREE.Curve<THREE.Vector3>, bridge: boolean, from: number, to: number, island: number) => {
    const n = Math.max(2, Math.round(curve.getLength() / GAP));
    for (let k = 0; k <= n - (bridge ? 1 : 0); k += 1) {
      const t = bridge ? (k + 0.5) / n : k / n;
      const pos = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      if (!bridge) {
        const p = places[island];
        const local = pos.clone().sub(centre(p)).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -p.face);
        pos.y = p.position[1] + groundHeight(island, local.x, local.z) + 0.04;
      }
      pieces.push({
        pos,
        yaw: Math.atan2(tan.x, tan.z),
        pitch: bridge ? -Math.asin(tan.y) : 0,
        bridge,
        stop: THREE.MathUtils.lerp(from, to, t),
      });
    }
  };

  places.forEach((p, i) => {
    const mid = centre(p).addScaledVector(faceDir(p), p.radius * 0.5);
    const pts = [
      ...(i > 0 ? [edge(i, i - 1)] : []),
      mid,
      ...(i < places.length - 1 ? [edge(i, i + 1)] : []),
    ];
    const stop = i + 1;
    add(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), false, stop - (i > 0 ? 0.28 : 0), stop + 0.28, i);
    if (i < places.length - 1) {
      const a = edge(i, i + 1);
      const b = edge(i + 1, i);
      const m = a.clone().lerp(b, 0.5);
      m.y -= a.distanceTo(b) * 0.07;
      add(new THREE.QuadraticBezierCurve3(a, m, b), true, stop + 0.28, stop + 0.72, i);
    }
  });
  return pieces;
}
