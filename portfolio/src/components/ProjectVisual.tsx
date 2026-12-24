import type { ReactNode } from 'react';
import type { ProjectItem } from '../data/projects';
import { cn } from '../utils/cn';

/** Each project keeps its own ground colour, on the list and on its page. */
const GROUND: Record<ProjectItem['motif'], string> = {
  architecture: 'visual-pragya',
  shield: 'visual-kavach',
  route: 'visual-safeway',
  queue: 'visual-queue',
};

/** A real screenshot when there is one, otherwise a labelled drawing of the idea. */
export function ProjectVisual({ project, eager }: { project: ProjectItem; eager?: boolean }) {
  const shot = project.screenshots[0];
  let inside: ReactNode;
  let caption: string;
  if (shot) {
    inside = (
      <img
        src={shot.src}
        alt={shot.caption}
        width={shot.width}
        height={shot.height}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        className="block h-auto w-full rounded-lg shadow-soft"
      />
    );
    caption = shot.caption;
  } else if (project.motif === 'route') {
    inside = <RouteDrawing />;
    caption = 'Drawing: the shortest way crosses the flood, so the route goes around it.';
  } else {
    inside = <TokenDrawing />;
    caption = 'Drawing: a token holds the place in the queue.';
  }
  return (
    <figure>
      <div className={cn('visual', GROUND[project.motif], shot ? 'p-3 sm:p-5' : 'p-2')}>{inside}</div>
      <figcaption className="mt-3 text-small text-muted">{caption}</figcaption>
    </figure>
  );
}

const NODES: [number, number][] = [
  [60, 250], [150, 180], [150, 300], [250, 235], [255, 110], [270, 318], [360, 190], [380, 75], [385, 290], [480, 140], [490, 245], [575, 90],
];
const LINKS: [number, number][] = [
  [0, 1], [0, 2], [1, 3], [2, 3], [1, 4], [2, 5], [3, 6], [3, 5], [4, 6], [4, 7], [5, 8], [6, 9], [6, 8], [7, 9], [8, 10], [9, 10], [9, 11], [10, 11], [7, 11],
];
const line = (ids: number[]) => ids.map((i) => NODES[i].join(',')).join(' ');

function RouteDrawing() {
  return (
    <svg viewBox="0 0 640 380" className="block h-auto w-full" aria-hidden="true">
      <path d="M205 240c10-52 74-78 128-70s112 24 104 72-70 74-126 70-116-22-106-72Z" fill="#2F87A3" opacity=".5" />
      <path d="M240 238c10-34 56-48 94-44s72 16 66 46-46 46-82 44-86-14-78-46Z" fill="#2F87A3" opacity=".6" />
      {LINKS.map(([a, b]) => (
        <line key={`${a}-${b}`} x1={NODES[a][0]} y1={NODES[a][1]} x2={NODES[b][0]} y2={NODES[b][1]} stroke="#BFD9DE" strokeOpacity=".42" strokeWidth="2" />
      ))}
      <polyline points={line([0, 1, 3, 6, 9, 11])} fill="none" stroke="#F3AC7A" strokeWidth="4" strokeDasharray="3 11" strokeLinecap="round" />
      <polyline points={line([0, 1, 4, 7, 11])} fill="none" stroke="#5EEAD4" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      {NODES.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i === 0 || i === 11 ? 12 : 6} fill={i === 0 || i === 11 ? '#5EEAD4' : '#D9E8EA'} />
      ))}
      <g fontSize="16" fontWeight="600" fill="#EAF2F1">
        <text x="40" y="288">Start</text>
        <text x="546" y="58">Safer place</text>
        <text x="292" y="246">Flood</text>
      </g>
    </svg>
  );
}

function TokenDrawing() {
  return (
    <svg viewBox="0 0 640 330" className="block h-auto w-full" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} transform={`translate(${352 + i * 54} 214)`} fill={i === 2 ? '#F3AC7A' : '#F7E6D8'} opacity={i === 2 ? 1 : 0.5}>
          <circle cy="-46" r="13" />
          <path d="M-17 26v-32a17 17 0 0 1 34 0v32Z" />
        </g>
      ))}
      <path d="M330 246h260" stroke="#F7E6D8" strokeOpacity=".5" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 12" />
      <g transform="rotate(-6 180 165)">
        <path d="M70 74h220a14 14 0 0 1 14 14v48a26 26 0 0 0 0 52v48a14 14 0 0 1-14 14H70a14 14 0 0 1-14-14v-48a26 26 0 0 0 0-52V88a14 14 0 0 1 14-14Z" fill="#FFF6EC" />
        <text x="92" y="122" fontSize="19" fontWeight="600" fill="#7A3A1A">Your token</text>
        <text x="90" y="196" fontSize="66" fontWeight="600" fill="#2B2320" style={{ fontFamily: '"Fraunces Variable", Georgia, serif' }}>03</text>
        <text x="92" y="226" fontSize="15" fill="#5B4A42">Two people ahead</text>
        <path d="M206 128h34v34h-34zM250 128h22v22h-22zM206 172h22v22h-22zM238 172h12v12h-12zM256 160h16v16h-16zM244 194h28v12h-28z" fill="#2B2320" />
      </g>
    </svg>
  );
}
