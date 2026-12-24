/** Texture files, fetched in parallel with the 3D code and decoded off the main thread. */
const files = import.meta.glob<string>('../assets/textures/*.webp', { eager: true, query: '?url', import: 'default' });

/** Needed for the opening shot. The page goes live as soon as these are in. */
const CORE = [
  'wood', 'wood_n', 'wood_r', 'plaster', 'plaster_n', 'flour', 'window_light',
  'house', 'house_n', 'house_d', 'rim', 'rim_n', 'rim_d',
  'pepperoni', 'pepperoni_n', 'pepperoni_d', 'basil', 'basil_n',
] as const;
/** Used further down the page: these arrive in the background, in the order they are met. */
const LATE = [
  'dough_n', 'tomato_cut', 'sauce', 'sauce_n', 'arrive', 'smoke', 'brick', 'brick_n',
  'rim_hot', 'rosso', 'rosso_n', 'rosso_d', 'picante', 'picante_n', 'picante_d',
  'verde', 'verde_n', 'verde_d', 'zucchini',
] as const;
export const TEXTURE_NAMES = [...CORE, ...LATE] as const;
export type TextureName = (typeof TEXTURE_NAMES)[number];
export type Bitmaps = Partial<Record<TextureName, ImageBitmap>>;

const watchers = new Set<(done: number) => void>();
let loaded = 0;
let pending: Promise<Bitmaps> | null = null;

async function bitmap(name: TextureName): Promise<ImageBitmap> {
  const res = await fetch(files[`../assets/textures/${name}.webp`]);
  if (!res.ok) throw new Error(`Texture ${name}: ${res.status}`);
  const img = await createImageBitmap(await res.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  loaded += 1;
  watchers.forEach((fn) => fn(Math.min(1, loaded / CORE.length)));
  return img;
}

/** Safe to call as early and as often as you like: the work happens once. */
export function loadBitmaps(): Promise<Bitmaps> {
  pending ??= Promise.all(CORE.map(async (n) => [n, await bitmap(n)] as const)).then((list) => Object.fromEntries(list) as Bitmaps);
  return pending;
}

/** Fetch the rest a few at a time, handing each one over as it lands. */
export async function loadLate(give: (name: TextureName, image: ImageBitmap) => void) {
  const queue = [...LATE];
  const lane = async () => {
    for (let n = queue.shift(); n; n = queue.shift()) {
      const name = n;
      // one retry, then carry on: a missing late texture must not take the page down
      const img = await bitmap(name).catch(() => bitmap(name)).catch(() => null);
      if (img) give(name, img);
    }
  };
  await Promise.all([lane(), lane(), lane(), lane()]);
}

export function onAssetProgress(fn: (done: number) => void) {
  watchers.add(fn);
  return () => {
    watchers.delete(fn);
  };
}
