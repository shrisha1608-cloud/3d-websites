import { Plus } from 'lucide-react';
import { PIZZAS, rupees, type Pizza } from '@/lib/data';
import { addToCart } from '@/lib/cart';
import { anchorRef, ui, useStore } from '@/lib/store';
import { STILLS } from '@/lib/stills';
import Lines from './Lines';
import Section from './Section';

export default function PizzaMenu({ announce }: { announce: (msg: string) => void }) {
  const hover = useStore(ui, (s) => s.hoverPizza);
  const add = (p: Pizza) => {
    addToCart(p.id);
    announce(`${p.name} added to cart`);
  };
  return (
    <Section id="menu" side="full">
      <div className="menu-heading">
        <div>
          <p className="eyebrow" data-fade>09 / SIGNATURES</p>
          <Lines lines={['MADE FOR', <em key="a">the table.</em>]} />
        </div>
        <p data-fade>Three pizzas. One rule: keep the ingredient list short enough that every ingredient matters.</p>
      </div>
      <ul className="hotspots menu-spots" aria-label="Signature pizzas">
        {PIZZAS.map((p) => (
          <li key={p.id} className="anchor" ref={anchorRef(`pz-${p.id}`)} data-on={hover === p.id}>
            <img className="still" src={STILLS[p.id]} alt="" width={640} height={640} loading="lazy" />
            <button
              id={`hot-${p.id}`}
              className="hot"
              data-cursor="view"
              aria-label={`View ${p.name}, ${rupees(p.price)}`}
              onPointerEnter={(e) => e.pointerType === 'mouse' && ui.set({ hoverPizza: p.id })}
              onPointerLeave={() => ui.set({ hoverPizza: null })}
              onFocus={(e) => e.currentTarget.matches(':focus-visible') && ui.set({ hoverPizza: p.id })}
              onBlur={() => ui.set({ hoverPizza: null })}
              onClick={() => ui.set({ pizza: p.id, hoverPizza: null })}
            />
            <div className="pizza-caption">
              <small>{p.tag}</small>
              <div className="pizza-line">
                <h3>{p.name}</h3>
                <span>{rupees(p.price)}</span>
                <button className="add-btn" onClick={() => add(p)} aria-label={`Add ${p.name} to cart`} data-magnetic>
                  <Plus size={18} aria-hidden />
                </button>
              </div>
              <p>{p.detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}
