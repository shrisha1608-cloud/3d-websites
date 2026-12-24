import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { ArrowRight, Trash2, X } from 'lucide-react';
import { PIZZAS, rupees, type Pizza } from '@/lib/data';
import { clearCart, countOf, openCart, setQty, totalOf, useCart } from '@/lib/cart';
import { STILLS } from '@/lib/stills';
import Quantity from './Quantity';

export default function CartDrawer({ browse }: { browse: () => void }) {
  const { items, open } = useCart();
  const [checkout, setCheckout] = useState(false);
  const [removed, setRemoved] = useState<{ pizza: Pizza; qty: number } | null>(null);
  const lines = PIZZAS.filter((p) => items[p.id]);
  const total = totalOf(items);
  const count = countOf(items);

  const remove = (p: Pizza) => {
    setRemoved({ pizza: p, qty: items[p.id] ?? 1 });
    setQty(p.id, 0);
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(o) => {
        openCart(o);
        if (!o) {
          setCheckout(false);
          setRemoved(null);
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="cart-overlay" />
        <Dialog.Content className="cart-drawer" aria-describedby={undefined}>
          <header>
            <Dialog.Title>{checkout ? 'Checkout' : 'Your table'}</Dialog.Title>
            <Dialog.Close className="icon-btn" aria-label="Close cart">
              <X aria-hidden />
            </Dialog.Close>
          </header>

          {checkout ? (
            <div className="cart-body cart-proto">
              <p className="large-p">This is where checkout would begin.</p>
              <p>
                FORNO is a front-end prototype. No order has been sent and nothing has been charged for your {count} {count === 1 ? 'pizza' : 'pizzas'} ({rupees(total)}).
              </p>
              <button className="outline-cta" onClick={() => setCheckout(false)}>BACK TO CART</button>
              <button
                className="text-btn"
                onClick={() => {
                  clearCart();
                  setRemoved(null);
                  setCheckout(false);
                }}
              >
                Clear the cart
              </button>
            </div>
          ) : (
            <>
              <div className="cart-body">
                {lines.length === 0 && (
                  <div className="cart-empty">
                    <p className="large-p">Nothing on the table yet.</p>
                    <button
                      className="outline-cta"
                      onClick={() => {
                        openCart(false);
                        window.setTimeout(browse, 60);
                      }}
                    >
                      SEE THE MENU <ArrowRight size={16} aria-hidden />
                    </button>
                  </div>
                )}
                <ul>
                  {lines.map((p) => (
                    <li key={p.id} className="cart-line">
                      <img src={STILLS[p.id]} alt="" width={84} height={84} />
                      <div>
                        <h3>{p.name}</h3>
                        <small>{rupees(p.price)} each</small>
                        <Quantity value={items[p.id] ?? 0} onChange={(v) => setQty(p.id, v)} label={p.name} />
                      </div>
                      <div className="cart-line-end">
                        <strong>{rupees(p.price * (items[p.id] ?? 0))}</strong>
                        <button className="icon-btn" onClick={() => remove(p)} aria-label={`Remove ${p.name}`}>
                          <Trash2 size={17} aria-hidden />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
                <div role="status" className="cart-undo">
                  {removed && !items[removed.pizza.id] && (
                    <>
                      {removed.pizza.name} removed.{' '}
                      <button
                        className="text-btn"
                        onClick={() => {
                          setQty(removed.pizza.id, removed.qty);
                          setRemoved(null);
                        }}
                      >
                        Undo
                      </button>
                    </>
                  )}
                </div>
              </div>
              {lines.length > 0 && (
                <footer>
                  <div className="cart-total">
                    <span>Total</span>
                    <strong aria-live="polite">{rupees(total)}</strong>
                  </div>
                  <button className="final-cta wide" onClick={() => setCheckout(true)}>
                    CHECKOUT <ArrowRight size={16} aria-hidden />
                  </button>
                  <small>Prototype: no payment is taken.</small>
                </footer>
              )}
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
