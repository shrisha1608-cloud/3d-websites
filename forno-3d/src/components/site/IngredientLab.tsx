import { X } from 'lucide-react';
import { INGREDIENTS } from '@/lib/data';
import { anchorRef, ui, useStore } from '@/lib/store';
import Lines from './Lines';
import Section from './Section';

export default function IngredientLab() {
  const picked = useStore(ui, (s) => s.ingredient);
  const hover = useStore(ui, (s) => s.hoverIngredient);
  const item = INGREDIENTS.find((i) => i.id === picked);

  return (
    <Section id="craft">
      <div className="section-copy">
        <p className="eyebrow" data-fade>01 / THE LAB</p>
        <Lines lines={['EVERYTHING', 'STARTS', <em key="a">with an</em>, <em key="b">ingredient.</em>]} />
        <div className="lab-panel" aria-live="polite" data-fade>
          {item ? (
            <div className="lab-card" key={item.id}>
              <div className="lab-card-head">
                <h3>{item.name}</h3>
                <button className="icon-btn" onClick={() => ui.set({ ingredient: null })} aria-label={`Close ${item.name} details`}>
                  <X size={18} aria-hidden />
                </button>
              </div>
              <p>{item.detail}</p>
              <dl>
                {item.facts.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : (
            <p className="lab-intro">
              Nothing hides here. <span className="for-mouse">Hover to wake an ingredient, click to open it up.</span>
              <span className="for-touch">Tap an ingredient to open it up.</span>
            </p>
          )}
        </div>
      </div>
      <ul className="hotspots lab-spots" aria-label="Ingredients">
        {INGREDIENTS.map((i) => (
          <li key={i.id} className="anchor" ref={anchorRef(`ing-${i.id}`)}>
            <button
              className="hot"
              data-cursor={picked === i.id ? 'close' : 'open'}
              aria-pressed={picked === i.id}
              aria-label={`${i.name}. ${i.line}`}
              onPointerEnter={(e) => e.pointerType === 'mouse' && ui.set({ hoverIngredient: i.id })}
              onPointerLeave={() => ui.set({ hoverIngredient: null })}
              onFocus={(e) => e.currentTarget.matches(':focus-visible') && ui.set({ hoverIngredient: i.id })}
              onBlur={() => ui.set({ hoverIngredient: null })}
              onClick={() => ui.set({ ingredient: picked === i.id ? null : i.id })}
            />
            <span className="hot-label" data-on={hover === i.id || picked === i.id} aria-hidden>
              <strong>{i.name}</strong>
              <small>{i.line}</small>
            </span>
          </li>
        ))}
      </ul>
    </Section>
  );
}
