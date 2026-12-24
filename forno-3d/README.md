# FORNO: Crafted in Motion

A scroll-driven 3D pizzeria. One continuous kitchen, one camera: ingredients → dough → sauce → cheese → toppings → oil → oven → table.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # type-check + production build in dist/
npm run preview
npm run lint
```

`dist/` is static. Upload it to any host, including a sub-folder.

## How it works

| Part | Where |
|---|---|
| Story clock: each section is one "beat", the scene is a function of it | `src/lib/scrollState.ts`, `src/hooks/use-story-scroll.ts` |
| Copy, prices, ingredients | `src/pages/Home.tsx`, `src/lib/data.ts` |
| Page UI (nav, lab, menu, product view, cart) | `src/components/site/` |
| 3D world, assembled in one place | `src/components/three/createWorld.ts` |
| Assembly timing (when each stage starts and ends) | `CUES` in `AssemblyPizza.ts` |
| Camera positions, desktop and portrait (`m`) | `KEYS` in `CameraRig.ts` |
| Light and mood per section | `MOODS` in `Lighting.ts` |
| Pizza surfaces: sauce, melt, char, oil, topping positions | `VARIANTS` in `scripts/bake_textures.py`, then re-run it |
| Raw-to-baked change in the oven | `livingMaterials` in `pizzaMaterials.ts` |
| Textures (all procedural, no photos) | `scripts/bake_textures.py` |

## Performance

- The opening image shows at once; the live 3D replaces it when ready. Textures for lower sections load in the background.
- Every shader is compiled before the 3D appears. **Never add, remove or hide a light**: three.js would rebuild every shader mid-scroll. Borrow one from `kit.lamps`.
- Quality is picked from the graphics chip (`src/lib/quality.ts`): high, medium, low, or software when hardware acceleration is off. `governor.ts` then lowers resolution within about half a second if frames run slow.

URL switches for testing: `?quality=high|medium|low|software` (also turns the governor off), `?no3d` (fallback page).

## Before going live

- Checkout is a front-end prototype. Connect an ordering and payment backend in `src/components/site/CartDrawer.tsx`.
- Address, hours and prices are the original site's placeholder content.
- Cart thumbnails and the fallback hero in `src/assets/stills/` are renders of the scene. Re-capture them if you change a recipe.

Fonts (Manrope, Playfair Display, DM Mono) are self-hosted under the SIL Open Font License; licences sit beside them.
