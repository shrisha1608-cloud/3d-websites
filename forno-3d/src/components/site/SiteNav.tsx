import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Menu, ShoppingBag, X } from 'lucide-react';
import type { SectionId } from '@/lib/scrollState';
import { countOf, openCart, useCart } from '@/lib/cart';

const LINKS: Array<{ id: SectionId; label: string; from: number; to: number }> = [
  { id: 'craft', label: 'Craft', from: 1, to: 8 },
  { id: 'menu', label: 'Menu', from: 9, to: 9 },
  { id: 'story', label: 'Story', from: 10, to: 11 },
  { id: 'order', label: 'Order', from: 12, to: 12 },
];

export default function SiteNav({ section, go }: { section: number; go: (id: SectionId) => void }) {
  const [open, setOpen] = useState(false);
  const count = countOf(useCart().items);
  const bag = (
    <button className="nav-order" onClick={() => openCart()} data-magnetic aria-label={`Open cart, ${count} ${count === 1 ? 'item' : 'items'}`}>
      <ShoppingBag size={15} aria-hidden />
      <span>Cart</span>
      <b key={count} className="bag-count" data-empty={count === 0}>{count}</b>
    </button>
  );
  return (
    <header className="nav-shell">
      <button className="brand" onClick={() => go('hero')} aria-label="FORNO, back to top">
        <span>FORNO</span>
        <small>CRAFTED IN MOTION</small>
      </button>
      <nav className="desktop-nav" aria-label="Main">
        {LINKS.map((l) => {
          const on = section >= l.from && section <= l.to;
          return (
            <button key={l.id} className="nav-link" aria-current={on ? 'true' : undefined} onClick={() => go(l.id)}>
              {l.label}
            </button>
          );
        })}
        {bag}
      </nav>
      <div className="mobile-bar">
        {bag}
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <Dialog.Trigger className="icon-btn" aria-label="Open menu">
            <Menu aria-hidden />
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Content className="mobile-drawer" aria-describedby={undefined} onCloseAutoFocus={(e) => e.preventDefault()}>
              <Dialog.Title className="drawer-kicker">FORNO / NAVIGATION</Dialog.Title>
              <Dialog.Close className="icon-btn drawer-close" aria-label="Close menu">
                <X aria-hidden />
              </Dialog.Close>
              <nav aria-label="Mobile">
                {LINKS.map((l, i) => (
                  <button
                    key={l.id}
                    style={{ ['--i' as string]: i }}
                    onClick={() => {
                      setOpen(false);
                      // wait for the scroll lock to lift
                      window.setTimeout(() => go(l.id), 60);
                    }}
                  >
                    <small>{String(i + 1).padStart(2, '0')}</small>
                    {l.label}
                  </button>
                ))}
              </nav>
              <p className="drawer-foot">Race Course Road · Coimbatore<br />12:00 — 23:00 / TUE — SUN</p>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
    </header>
  );
}
