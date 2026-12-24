export interface Ingredient {
  id: string;
  name: string;
  line: string;
  detail: string;
  facts: Array<[string, string]>;
}

export const INGREDIENTS: Ingredient[] = [
  {
    id: 'tomato',
    name: 'Tomato',
    line: 'Bright, sweet, barely touched.',
    detail: 'Crushed by hand with sea salt and nothing else. It goes on raw, so the oven is the first heat it meets.',
    facts: [['Role', 'Sauce'], ['Enters at', 'Stage 02']],
  },
  {
    id: 'mozzarella',
    name: 'Mozzarella',
    line: 'Soft, milky, torn not grated.',
    detail: 'Pulled into uneven pieces so some pool, some blister, and no two bites melt the same way.',
    facts: [['Role', 'The melt'], ['Enters at', 'Stage 03']],
  },
  {
    id: 'basil',
    name: 'Basil',
    line: 'Green, peppery, last to arrive.',
    detail: 'Whole leaves dropped from above. The heat wilts the edges and wakes up the scent.',
    facts: [['Role', 'Lift'], ['Enters at', 'Stage 04']],
  },
  {
    id: 'pepperoni',
    name: 'Pepperoni',
    line: 'Smoky, spiced, crisp at the rim.',
    detail: 'Sliced thick enough to curl into cups that catch their own oil as they char.',
    facts: [['Role', 'Heat'], ['Enters at', 'Stage 04']],
  },
  {
    id: 'dough',
    name: 'Dough',
    line: 'Flour, water, salt, patience.',
    detail: 'Fermented for 48 hours, then stretched by hand and left uneven enough to feel alive.',
    facts: [['Rest', '48 hours'], ['Enters at', 'Stage 01']],
  },
  {
    id: 'oil',
    name: 'Olive oil',
    line: 'Golden, grassy, the last word.',
    detail: 'One slow ribbon before the fire. It carries every other flavour across the surface.',
    facts: [['Role', 'Finish'], ['Enters at', 'Stage 05']],
  },
];

export interface Pizza {
  id: 'rosso' | 'picante' | 'verde';
  name: string;
  detail: string;
  price: number;
  tag: string;
  story: string;
  ingredients: string[];
}

export const PIZZAS: Pizza[] = [
  {
    id: 'rosso',
    name: 'ROSSO',
    detail: 'Tomato · basil · smoked mozzarella',
    price: 449,
    tag: 'SIGNATURE',
    story: 'The one we measure everything else against. Tomato first, smoke second, basil to finish.',
    ingredients: ['Tomato', 'Smoked mozzarella', 'Basil', 'Olive oil', 'Sea salt'],
  },
  {
    id: 'picante',
    name: 'PICANTE',
    detail: 'Pepperoni · chili oil · aged mozzarella',
    price: 499,
    tag: 'FIRED UP',
    story: 'Pepperoni curled at the edges, each cup holding its own small pool of chili oil.',
    ingredients: ['Tomato', 'Aged mozzarella', 'Pepperoni', 'Red chili', 'Chili oil'],
  },
  {
    id: 'verde',
    name: 'VERDE',
    detail: 'Basil · olive oil · garden vegetables',
    price: 469,
    tag: 'FRESH',
    story: 'A green base instead of red, with charred courgette, olives and a lot of basil.',
    ingredients: ['Basil', 'Mozzarella', 'Courgette', 'Olives', 'Olive oil'],
  },
];

export const pizzaById = (id: string | null) => PIZZAS.find((p) => p.id === id) ?? null;

export const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;

export const STAGES = [
  { n: '01', label: 'DOUGH', section: 'dough' },
  { n: '02', label: 'SAUCE', section: 'sauce' },
  { n: '03', label: 'CHEESE', section: 'cheese' },
  { n: '04', label: 'TOPPINGS', section: 'toppings' },
  { n: '05', label: 'OIL', section: 'oil' },
  { n: '06', label: 'FIRE', section: 'oven' },
  { n: '07', label: 'FORNO', section: 'final' },
] as const;
