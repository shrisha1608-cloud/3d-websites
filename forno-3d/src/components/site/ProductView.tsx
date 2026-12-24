import { useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { ShoppingBag, X } from 'lucide-react';
import { pizzaById, rupees, type Pizza } from '@/lib/data';
import { addToCart, openCart } from '@/lib/cart';
import { dragSpin, ui, useStore } from '@/lib/store';
import { STILLS } from '@/lib/stills';
import Quantity from './Quantity';

function Details({ pizza, close }: { pizza: Pizza; close: () => void }) {
  const [qty, setQty] = useState(1);
  return (
    <>
      <img className="still product-still" src={STILLS[pizza.id]} alt="" width={640} height={640} />
      <p className="eyebrow">{pizza.tag}</p>
      <Dialog.Title className="product-name">{pizza.name}</Dialog.Title>
      <Dialog.Description className="product-story">{pizza.story}</Dialog.Description>
      <ul className="product-ingredients" aria-label="Ingredients">
        {pizza.ingredients.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
      <div className="product-buy">
        <Quantity value={qty} onChange={setQty} label={pizza.name} />
        <strong>{rupees(pizza.price * qty)}</strong>
      </div>
      <button
        className="final-cta wide"
        onClick={() => {
          addToCart(pizza.id, qty);
          close();
          // let the product view finish closing before the drawer takes focus
          window.setTimeout(() => openCart(), 260);
        }}
      >
        ADD TO CART <ShoppingBag size={16} aria-hidden />
      </button>
    </>
  );
}

/** The live 3D pizza stays on stage; this panel slides in beside it. */
export default function ProductView() {
  const pizza = pizzaById(useStore(ui, (s) => s.pizza));
  const opened = useRef<string | null>(null);
  const close = () => ui.set({ pizza: null });
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  return (
    <Dialog.Root open={!!pizza} onOpenChange={(o) => !o && close()}>
      <Dialog.Portal>
        <Dialog.Overlay
          className="product-overlay"
          data-cursor="drag"
          onPointerDown={(e) => {
            drag.current = { x: e.clientX, y: e.clientY, moved: false };
            dragSpin.x = dragSpin.y = 0;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            const dx = e.clientX - d.x;
            const dy = e.clientY - d.y;
            if (Math.hypot(dx, dy) > 6) d.moved = true;
            dragSpin.y = dx * 0.009;
            dragSpin.x = Math.max(-0.5, Math.min(0.45, dy * 0.005));
          }}
          onPointerUp={() => {
            const tapped = drag.current && !drag.current.moved;
            drag.current = null;
            dragSpin.x = dragSpin.y = 0;
            if (tapped) close();
          }}
          onPointerCancel={() => {
            drag.current = null;
            dragSpin.x = dragSpin.y = 0;
          }}
        />
        {/* clicks outside are handled by the overlay, so a drag never closes the view */}
        <Dialog.Content
          className="product-panel"
          onInteractOutside={(e) => e.preventDefault()}
          onOpenAutoFocus={() => {
            opened.current = ui.get().pizza;
          }}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            // the hotspot reappears one frame after the pizza is put down
            const id = opened.current;
            window.setTimeout(() => document.getElementById(`hot-${id}`)?.focus({ preventScroll: true }), 80);
          }}
        >
          {pizza && <Details key={pizza.id} pizza={pizza} close={close} />}
          <Dialog.Close className="icon-btn panel-close" aria-label="Close product view">
            <X aria-hidden />
          </Dialog.Close>
          <p className="drag-hint" aria-hidden>DRAG THE PIZZA TO TURN IT</p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
