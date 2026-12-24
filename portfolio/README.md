# Portfolio — Shri Hari Varshaa Kumar

Personal portfolio built with **React + Vite + TypeScript + Tailwind CSS + Framer Motion + React Router + Lenis + lucide-react** and a lazy-loaded **React Three Fiber** Journey world.

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```

## Editing Content

All content lives in `src/data/` — components only render data:

| File | What to edit |
|---|---|
| `src/data/profile.ts` | `FULL_NAME`, `PHOTO`, `CGPA`, `SEMESTER`, `INTERNSHIP_DURATION`, bio, pills, `exploring` |
| `src/data/journey.ts` | All Journey text: milestones, the seven destinations and their landmarks |
| `src/data/internship.ts` | Internship role tabs, bullets, stack chips, takeaways |
| `src/data/projects.ts` | `Pragya`, `Kavach`, `Safeway`, `Namma Queue`, and `experiments` strip |
| `src/data/skills.ts` | Grouped skills with proof links ("receipts") |
| `src/data/journal.ts` | Dev journal entries (newest first) |
| `src/data/experience.ts` | Work & Leadership vertical timeline |
| `src/data/links.ts` | Email, GitHub, LinkedIn, and Resume URLs |
| `src/data/knowledge.ts` | Local retrieval corpus for the "Ask about my work" mini agent (auto-built from the files above) |

## Deployment

This project is a static SPA with rewrite configs included:
- **Vercel**: `vercel.json` is preconfigured. Import the repo and deploy.
- **Netlify**: `netlify.toml` is preconfigured. Build command: `npm run build`, publish directory: `dist`.

## Journey (3D world)

The Journey section is a scroll-driven 3D world of seven floating islands.

- **Edit the text:** `src/data/journey.ts`. Entries that start with `[TODO] To add` show in development and are hidden in production. Project and internship facts come from `projects.ts` and `internship.ts`.
- **Page layer** (panels, labels, trail navigation, 2D version): `src/components/journey/`.
- **3D layer** (loaded only when needed): `src/components/journey/world/`. Island positions and camera stops are in `places.ts`, quality modes in `quality.ts`, shared materials and plants in `kit/`, and the finished Origin island in `origin/`.
- **Check performance:** add `?stats` to the address to see the frame rate, draw calls and triangles.

The 2D version appears with reduced motion turned on, without WebGL, or after "Skip 3D".

## Photo

Set `PHOTO` in `src/data/profile.ts` to an image in `/public` (for example `'/me.jpg'`) to replace the "SH" placeholder.
