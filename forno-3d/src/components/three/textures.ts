import * as THREE from 'three';
import { TEXTURE_NAMES, type Bitmaps, type TextureName } from '@/lib/assets';

export type Textures = Record<TextureName, THREE.Texture>;

const COLOR = new Set<TextureName>(['wood', 'brick', 'house', 'rosso', 'picante', 'verde', 'rim', 'rim_hot', 'sauce', 'pepperoni', 'basil', 'tomato_cut', 'zucchini']);
const TILED = new Set<TextureName>(['wood', 'wood_n', 'wood_r', 'plaster', 'plaster_n', 'brick', 'brick_n', 'dough_n', 'smoke', 'rim', 'rim_n', 'rim_d', 'rim_hot']);
/** Clones share one image, but each has to be told when that image arrives. */
const copies = new WeakMap<THREE.Texture, THREE.Texture[]>();

export function prepareTextures(ready: Bitmaps, anisotropy: number): Textures {
  const out = {} as Textures;
  for (const name of TEXTURE_NAMES) {
    const t = new THREE.Texture();
    t.flipY = false; // already flipped while decoding
    t.colorSpace = COLOR.has(name) ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    if (TILED.has(name)) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = anisotropy;
    out[name] = t;
    const img = ready[name];
    if (img) fill(t, img);
  }
  return out;
}

/** Give a texture, and every copy of it, its picture. Returns all of them for upload. */
export function fill(t: THREE.Texture, image: ImageBitmap): THREE.Texture[] {
  t.image = image as unknown as HTMLImageElement;
  const all = [t, ...(copies.get(t) ?? [])];
  all.forEach((x) => (x.needsUpdate = true));
  return all;
}

/** Same image, different tiling. Clones share the GPU upload. */
export function tiled(t: THREE.Texture, x: number, y: number, offsetX = 0): THREE.Texture {
  const c = t.clone();
  c.repeat.set(x, y);
  c.offset.x = offsetX;
  if (!t.image) c.version = 0; // nothing to upload yet
  copies.set(t, [...(copies.get(t) ?? []), c]);
  return c;
}
