import { useCallback, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, ChevronDown, Flame, Leaf, MapPin, ShoppingBag, Sparkles } from 'lucide-react';
import '../App.css';
import Lines from '@/components/site/Lines';
import Section from '@/components/site/Section';
import SiteNav from '@/components/site/SiteNav';
import SceneLayer from '@/components/site/SceneLayer';
import IngredientLab from '@/components/site/IngredientLab';
import PizzaMenu from '@/components/site/PizzaMenu';
import ProductView from '@/components/site/ProductView';
import CartDrawer from '@/components/site/CartDrawer';
import StageRail from '@/components/site/StageRail';
import LocalTime from '@/components/site/LocalTime';
import { usePointerCraft } from '@/hooks/use-pointer-craft';
import { useStoryScroll } from '@/hooks/use-story-scroll';
import { hasWebGL } from '@/lib/quality';
import { ui, useStore } from '@/lib/store';
import type { SectionId } from '@/lib/scrollState';

const MAPS = 'https://www.google.com/maps/search/?api=1&query=Race+Course+Road+Coimbatore';
/** Sections staged after dark: copy and navigation switch to cream. */
const NIGHT = new Set([7, 8, 9]);

export default function Home() {
  const page = useRef<HTMLElement>(null);
  const story = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(hasWebGL);
  const [notice, setNotice] = useState({ text: '', id: 0 });
  const section = useStoryScroll(page, story);
  usePointerCraft(cursor);
  const viewing = useStore(ui, (s) => !!s.pizza);

  const go = useCallback((id: SectionId) => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById(id)?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  }, []);
  const announce = useCallback((text: string) => setNotice((n) => ({ text, id: n.id + 1 })), []);
  const fail = useCallback(() => setLive(false), []);

  return (
    <main ref={page} className={`forno-page ${live ? 'has-3d' : 'no-3d'}`} data-night={NIGHT.has(section)} data-product={viewing}>
      <SceneLayer live={live} onFail={fail} />
      <div className="grain" aria-hidden />
      <SiteNav section={section} go={go} />

      <div ref={story} className="story-scroll">
        <Section id="hero">
          <div className="hero-copy">
            <p className="eyebrow" data-fade><Sparkles size={13} aria-hidden /> A NEW KIND OF PIZZERIA</p>
            <Lines as="h1" lines={['CRAFTED', <em key="a">in motion.</em>]} />
            <p className="hero-sub" data-fade>Pizza, reimagined as a moving story. Scroll to watch every layer become the one worth remembering.</p>
            <div data-fade>
              <button className="round-cta" onClick={() => go('craft')} data-magnetic>
                EXPLORE THE CRAFT <ArrowDown size={16} aria-hidden />
              </button>
            </div>
          </div>
          <div className="hero-side-note" aria-hidden>SCROLL <ChevronDown size={15} /></div>
          <div className="hero-meta" data-fade>
            <LocalTime />
            <span>FRESH FROM THE FIRE</span>
            <span>COIMBATORE / INDIA</span>
          </div>
        </Section>

        <IngredientLab />

        <Section id="dough" side="right">
          <div className="section-copy">
            <p className="eyebrow" data-fade>02 / HANDS FIRST</p>
            <Lines lines={['IT STARTS', <em key="a">with dough.</em>]} />
            <p data-fade>Fermented slowly. Stretched by hand. Left just uneven enough to feel alive.</p>
            <div className="stat-row" data-fade>
              <div><strong>48H</strong><span>FERMENT</span></div>
              <div><strong>450°</strong><span>OVEN HEAT</span></div>
            </div>
          </div>
        </Section>

        <Section id="sauce">
          <div className="section-copy">
            <p className="eyebrow" data-fade>03 / TOMATO</p>
            <Lines lines={['THE FIRST', <em key="a">layer.</em>]} />
            <p data-fade>Bright tomato, sea salt and olive oil. Spread thin enough to let the fire do the talking.</p>
          </div>
        </Section>

        <Section id="cheese">
          <div className="section-copy">
            <p className="eyebrow" data-fade>04 / MOZZARELLA</p>
            <Lines lines={['THEN COMES', <em key="a">the melt.</em>]} />
            <p data-fade>Cheese doesn't land. It falls. Every piece finds its own place, then melts into the next.</p>
            <p className="cheese-tag" data-fade>STRETCH / MELT / BUBBLE</p>
          </div>
        </Section>

        <Section id="toppings" side="right">
          <div className="section-copy">
            <p className="eyebrow" data-fade>05 / THE FINISH</p>
            <Lines lines={['A LITTLE', <em key="a">chaos.</em>]} />
            <p data-fade>Pepperoni from the edge. Basil from above. The best part is never perfectly planned.</p>
          </div>
        </Section>

        <Section id="oil">
          <div className="section-copy">
            <p className="eyebrow" data-fade>06 / OLIVE OIL</p>
            <Lines lines={['ONE FINAL', <em key="a">ribbon.</em>]} />
            <p data-fade>Poured slowly, from high up, so it lands where it wants to.</p>
          </div>
        </Section>

        <Section id="oven">
          <div className="section-copy">
            <p className="eyebrow" data-fade><Flame size={14} aria-hidden /> 07 / FIRE</p>
            <Lines lines={['NOW,', <em key="a">we wait.</em>]} />
            <p data-fade>450 degrees. Ninety seconds. The oven turns ingredients into memory.</p>
            <p className="cheese-tag" data-fade>WOOD / HEAT / TIME</p>
          </div>
        </Section>

        <Section id="final" side="right">
          <div className="section-copy">
            <p className="eyebrow" data-fade>08 / NINETY SECONDS LATER</p>
            <Lines lines={['WORTH', <em key="a">the wait.</em>]} />
            <p data-fade>Blistered, bubbling, still moving. Straight from the fire to the board.</p>
          </div>
        </Section>

        <PizzaMenu announce={announce} />

        <Section id="story">
          <div className="story-copy">
            <p className="eyebrow" data-fade>10 / THE FORNO STORY</p>
            <Lines lines={["WE DON'T", <em key="a">make fast food.</em>]} />
            <p className="large-p" data-fade>
              We make a small ritual worth slowing down for. Dough gets time. Fire gets attention. Ingredients get a voice. You get the first slice.
            </p>
            <p className="signature" data-fade>FORNO / SINCE 2026</p>
          </div>
          <ul className="story-strip" data-fade>
            <li>HAND STRETCHED</li>
            <li><Leaf size={14} aria-hidden /> SMALL BATCH</li>
            <li>WOOD FIRED</li>
            <li>NO SHORTCUTS</li>
          </ul>
        </Section>

        <Section id="visit" side="right">
          <div className="section-copy visit-card">
            <p className="eyebrow" data-fade>11 / COME BY</p>
            <Lines lines={['THE FIRE', <em key="a">is better</em>, <em key="b">in person.</em>]} />
            <p data-fade>Drop in for a slice, stay for the whole table.</p>
            <div className="address" data-fade>
              <MapPin size={18} aria-hidden />
              <address>
                <strong>FORNO HOUSE</strong>
                <span>Race Course Road · Coimbatore</span>
                <span>12:00 — 23:00 / TUE — SUN</span>
              </address>
            </div>
            <div data-fade>
              <a className="outline-cta" href={MAPS} target="_blank" rel="noreferrer" data-magnetic>
                GET DIRECTIONS <ArrowRight size={16} aria-hidden />
              </a>
            </div>
          </div>
        </Section>

        <Section id="order">
          <div className="section-copy">
            <p className="eyebrow" data-fade>12 / THE REVEAL</p>
            <Lines lines={['CRAFTED', 'TO BE', <em key="a" className="hot-word">remembered.</em>]} />
            <p data-fade>One last turn around the table. Then take it home.</p>
            <div data-fade>
              <button className="final-cta" onClick={() => go('menu')} data-magnetic>
                ORDER A PIZZA <ShoppingBag size={16} aria-hidden />
              </button>
            </div>
          </div>
          <div className="final-stamp" aria-hidden>FORNO<small>CRAFTED IN MOTION</small></div>
        </Section>
      </div>

      <footer className="footer">
        <div className="footer-brand"><strong>FORNO</strong><span>CRAFTED IN MOTION</span></div>
        <nav className="footer-links" aria-label="Footer">
          <button onClick={() => go('craft')}>Craft</button>
          <button onClick={() => go('menu')}>Menu</button>
          <button onClick={() => go('story')}>Story</button>
          <button onClick={() => go('order')}>Order</button>
        </nav>
        <div className="footer-bottom">
          <span>COIMBATORE / INDIA</span>
          <span>© 2026 FORNO</span>
          <button onClick={() => go('hero')}>BACK TO TOP ↑</button>
        </div>
      </footer>

      <StageRail section={section} go={go} />
      <ProductView />
      <CartDrawer browse={() => go('menu')} />
      <div className="toast" role="status" key={notice.id} data-on={!!notice.text}>{notice.text}</div>
      <div ref={cursor} className="cursor-ring" data-mode="gone" aria-hidden><span /></div>
    </main>
  );
}
