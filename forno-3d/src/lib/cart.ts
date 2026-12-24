import { createStore, useStore } from './store';
import { PIZZAS, type Pizza } from './data';

export type CartItems = Partial<Record<Pizza['id'], number>>;
interface CartState {
  items: CartItems;
  open: boolean;
}

const KEY = 'forno-cart-v1';
export const MAX_QTY = 20;

function load(): CartItems {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    const out: CartItems = {};
    if (raw && typeof raw === 'object') {
      for (const p of PIZZAS) {
        const q = Number((raw as Record<string, unknown>)[p.id]);
        if (Number.isInteger(q) && q > 0) out[p.id] = Math.min(q, MAX_QTY);
      }
    }
    return out;
  } catch {
    return {};
  }
}

export const cart = createStore<CartState>({ items: load(), open: false });

cart.subscribe(() => {
  try {
    localStorage.setItem(KEY, JSON.stringify(cart.get().items));
  } catch {
    /* storage blocked: the cart still works for this visit */
  }
});

export function setQty(id: Pizza['id'], qty: number) {
  const items = { ...cart.get().items };
  if (qty <= 0) delete items[id];
  else items[id] = Math.min(MAX_QTY, qty);
  cart.set({ items });
}
export const addToCart = (id: Pizza['id'], qty = 1) => setQty(id, (cart.get().items[id] ?? 0) + qty);
export const clearCart = () => cart.set({ items: {} });
export const openCart = (open = true) => cart.set({ open });

export const countOf = (items: CartItems) => Object.values(items).reduce((a, q) => a + (q ?? 0), 0);
export const totalOf = (items: CartItems) => PIZZAS.reduce((sum, p) => sum + p.price * (items[p.id] ?? 0), 0);

export const useCart = () => useStore(cart, (s) => s);
