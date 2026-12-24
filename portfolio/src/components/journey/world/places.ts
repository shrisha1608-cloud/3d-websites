/**
 * Where everything stands. Kept free of three.js so the page can read it
 * without loading the 3D bundle.
 *
 * World units are roughly metres. An island's local +z axis points at the
 * camera stop, so landmark positions read as (right, up, towards viewer).
 */
export type Vec3 = [number, number, number];

export interface LandmarkPlace {
  id: string;
  /** Local position of the landmark's base */
  at: Vec3;
  /** Height of its label above the base */
  top: number;
  /** Radius of the ground ring */
  ring: number;
  /** Camera distance when the landmark is opened */
  view: number;
}

export interface IslandPlace {
  id: string;
  position: Vec3;
  radius: number;
  /** Direction from the island to its camera stop, in radians around y */
  face: number;
  /** Height the camera looks at */
  lookY: number;
  landmarks: LandmarkPlace[];
}

export const places: IslandPlace[] = [
  {
    id: 'origin',
    position: [-46, 0, 34],
    radius: 9.5,
    face: -0.42,
    lookY: 1.2,
    landmarks: [
      { id: 'origin-curiosity', at: [-5.2, 0, 0.6], top: 2.5, ring: 1.7, view: 11 },
      { id: 'origin-topper', at: [5.3, 0, 0.2], top: 4, ring: 1.2, view: 11 },
    ],
  },
  {
    id: 'foundation',
    position: [-17, 4, 21],
    radius: 12.5,
    face: -0.28,
    lookY: 2.6,
    landmarks: [
      { id: 'foundation-degree', at: [-9.5, 0, -2.4], top: 5, ring: 1.9, view: 13 },
      { id: 'foundation-cgpa', at: [-1.2, 0, -3], top: 4.6, ring: 1.6, view: 12 },
      { id: 'foundation-rep', at: [8.6, 0, -1.7], top: 2.7, ring: 1.9, view: 12 },
    ],
  },
  {
    id: 'creator',
    position: [15, 7.5, 28],
    radius: 13,
    face: 0.12,
    lookY: 1.8,
    landmarks: [
      { id: 'project-pragya', at: [-8.6, 0, -0.8], top: 5.2, ring: 1.8, view: 13 },
      { id: 'project-kavach', at: [-3.4, 0, 1.6], top: 4.2, ring: 1.6, view: 12 },
      { id: 'project-safeway', at: [3.4, 0, 1.6], top: 4.6, ring: 1.6, view: 12 },
      { id: 'project-namma-queue', at: [8.6, 0, -0.8], top: 3.4, ring: 2, view: 12 },
      { id: 'creator-workshop', at: [0, 0, -5.6], top: 6.4, ring: 0, view: 17 },
    ],
  },
  {
    id: 'experience',
    position: [43, 12.5, 6],
    radius: 12.5,
    face: 0.85,
    lookY: 3,
    landmarks: [
      { id: 'role-ai-intern', at: [-7.2, 0, -0.6], top: 4.5, ring: 0, view: 12 },
      { id: 'role-fullstack-dev', at: [0, 0, -4.6], top: 7.9, ring: 0, view: 16 },
      { id: 'role-content-strategist', at: [7.2, 0, -0.6], top: 4.5, ring: 0, view: 12 },
    ],
  },
  {
    id: 'ai-exploration',
    position: [27, 18, -26],
    radius: 11.5,
    face: 1,
    lookY: 2.4,
    landmarks: [
      { id: 'ai-rag', at: [-6.6, 0, 0.6], top: 4.7, ring: 2.2, view: 12 },
      { id: 'ai-network', at: [0, 0, -2.6], top: 6.4, ring: 0, view: 17 },
      { id: 'ai-llm', at: [6.6, 0, 0.6], top: 4.3, ring: 2.1, view: 12 },
    ],
  },
  {
    id: 'challenges',
    position: [-6, 23, -36],
    radius: 12.5,
    face: 0.62,
    lookY: 2,
    landmarks: [
      { id: 'challenges-team', at: [0, 0, -1], top: 3.2, ring: 0, view: 15 },
      { id: 'challenges-results', at: [8.6, 0, 1.6], top: 4.5, ring: 1.9, view: 12 },
    ],
  },
  {
    id: 'present',
    position: [-42, 32, -30],
    radius: 16,
    face: 0.5,
    lookY: 5,
    landmarks: [
      { id: 'present-workspace', at: [-9.8, 0, 0.6], top: 4.1, ring: 0, view: 13 },
      { id: 'present-tree', at: [-2.2, 0, -0.4], top: 10.4, ring: 3.4, view: 21 },
      { id: 'present-observatory', at: [7.4, 0, -4.6], top: 12.6, ring: 0, view: 25 },
    ],
  },
];

/** Stop 0 is the aerial view, 1 to 7 are the islands, 8 is the closing overview. */
export const LAST_STOP = places.length + 1;

/** Screens of scrolling between one stop and the next. The first and last legs cover more ground. */
const LEGS = [1.2, 1, 1, 1, 1, 1, 1, 1.9];
const TOTAL = LEGS.reduce((sum, leg) => sum + leg, 0);
/** Height of the whole section in screens, including the pinned one */
export const SCROLL_SCREENS = TOTAL + 1;

/** Scroll progress (0 to 1) at which a stop is reached. */
export function stopToProgress(stop: number): number {
  return LEGS.slice(0, stop).reduce((sum, leg) => sum + leg, 0) / TOTAL;
}

/** Scroll progress to an even position along the trail (0 to 8). */
export function progressToTrail(progress: number): number {
  let left = Math.min(1, Math.max(0, progress)) * TOTAL;
  for (let i = 0; i < LEGS.length; i += 1) {
    if (left <= LEGS[i]) return i + left / LEGS[i];
    left -= LEGS[i];
  }
  return LAST_STOP;
}

const smoother = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

/**
 * Where the camera is for a scroll position. It slows down around each stop
 * but never freezes, so scrolling always moves something.
 */
export function progressToStop(progress: number): number {
  const s = progressToTrail(progress);
  const i = Math.min(LAST_STOP - 1, Math.floor(s));
  const t = s - i;
  return i + t * 0.2 + smoother(t) * 0.8;
}

/** Height profile of the trail at a fractional stop, normalised from 0 to 1. */
export function trailElevation(stop: number): number {
  const top = places[places.length - 1].position[1];
  const heights = [-0.06, ...places.map((p) => p.position[1] / top), 1.08];
  const i = Math.min(heights.length - 2, Math.max(0, Math.floor(stop)));
  const t = Math.min(1, Math.max(0, stop - i));
  const h = heights[i] + (heights[i + 1] - heights[i]) * (t * t * (3 - 2 * t));
  return (h + 0.06) / 1.14;
}
