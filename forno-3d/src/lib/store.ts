import { useSyncExternalStore } from 'react';

export interface Store<T> {
  get: () => T;
  set: (patch: Partial<T>) => void;
  subscribe: (fn: () => void) => () => void;
}

/** A few lines of external store: React subscribes, the render loop reads `get()` for free. */
export function createStore<T extends object>(initial: T): Store<T> {
  let state = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => state,
    set: (patch) => {
      const keys = Object.keys(patch) as Array<keyof T>;
      if (keys.every((k) => Object.is(state[k], patch[k]))) return;
      state = { ...state, ...patch };
      listeners.forEach((fn) => fn());
    },
    subscribe: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

export function useStore<T extends object, S>(store: Store<T>, pick: (s: T) => S): S {
  return useSyncExternalStore(store.subscribe, () => pick(store.get()));
}

/* ------------------------------------------------ what the visitor is pointing at */
export interface UiState {
  hoverIngredient: string | null;
  ingredient: string | null;
  hoverPizza: string | null;
  pizza: string | null;
}
export const ui = createStore<UiState>({
  hoverIngredient: null,
  ingredient: null,
  hoverPizza: null,
  pizza: null,
});

/** Extra turn applied to the selected pizza when the visitor drags it. */
export const dragSpin = { x: 0, y: 0 };

/* ------------------------------------------------ DOM elements glued to 3D positions */
const anchors = new Map<string, HTMLElement>();

export const anchorRef = (id: string) => (el: HTMLElement | null) => {
  if (el) anchors.set(id, el);
  else anchors.delete(id);
};

export function placeAnchor(id: string, x: number, y: number, size: number, visible: boolean) {
  const el = anchors.get(id);
  if (!el) return;
  const shown = visible ? 'visible' : 'hidden';
  if (el.style.visibility !== shown) el.style.visibility = shown;
  if (!visible) return;
  el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  el.style.setProperty('--size', `${size.toFixed(1)}px`);
}
