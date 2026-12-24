import { milestones, nextChapterItems } from './journey';
import { projects } from './projects';
import { skillGroups } from './skills';

export type GraphNodeType = 'chapter' | 'project' | 'skill' | 'planned';

export interface GraphNode {
  id: string;
  type: GraphNodeType;
  label: string;
  subtitle?: string;
  position: [number, number, number];
  size: number;
  color: string;
  href?: string;
  chapterIndex?: number;
}

export interface GraphEdge {
  from: string;
  to: string;
}

/** Deterministic chapter curve positions (ascending CatmullRom path, 01 → 08) */
const CHAPTER_POSITIONS: Array<[number, number, number]> = [
  [-5.2, -3.2, -2.5], // 01 School
  [-3.2, -2.2, 0.4],  // 02 Entering College
  [-1.2, -1.3, -1.8], // 03 First Year
  [0.9, -0.5, 0.6],   // 04 First Builds
  [2.7, 0.2, -1.2],   // 05 Internship Days
  [0.8, 1.3, -3.0],   // 06 AI Exploration
  [-1.6, 2.2, -1.4],  // 07 Hackathons
  [0.2, 3.1, 0.4],    // 08 Present
];

/** Map each project slug to the chapter node it connects to */
const PROJECT_TO_CHAPTER: Record<string, string> = {
  pragya: 'chapter-ai-exploration',
  kavach: 'chapter-first-builds',
  safeway: 'chapter-hackathons',
  'namma-queue': 'chapter-first-builds',
};

/** Map each proof label in skills.ts to its graph project node id (if any) */
const PROOF_TO_NODE: Record<string, string> = {
  Pragya: 'project-pragya',
  Kavach: 'project-kavach',
  Safeway: 'project-safeway',
  Internship: 'chapter-internship-days',
  'This site': 'chapter-first-builds',
};

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function buildGraph(): { nodes: GraphNode[]; edges: GraphEdge[]; chapterCurvePoints: Array<[number, number, number]> } {
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];

  // 1. Chapter nodes (larger, warm accent)
  milestones.forEach((m, idx) => {
    const pos = CHAPTER_POSITIONS[idx] ?? [idx * 1.1 - 3, idx * 0.5 - 2, 0];
    nodes.push({
      id: `chapter-${m.id}`,
      type: 'chapter',
      label: `${m.number} ${m.title}`,
      subtitle: m.summary,
      position: pos,
      size: m.isInternship || m.isPresent ? 0.34 : 0.27,
      color: '#F59E6B',
      href: '/#journey',
      chapterIndex: idx,
    });
  });

  // 2. Project nodes (medium, teal accent) positioned near their chapter
  const projectOffsets: Array<[number, number, number]> = [
    [1.45, 0.75, 1.35],  // Pragya
    [-1.4, -0.55, 1.6],  // Kavach
    [1.35, 0.45, 1.55],  // Safeway
    [0.85, -1.05, -1.4], // Namma Queue
  ];

  const nodeMap = new Map<string, GraphNode>();
  nodes.forEach((n) => nodeMap.set(n.id, n));

  projects.forEach((p, idx) => {
    const chapterId = PROJECT_TO_CHAPTER[p.slug] ?? 'chapter-first-builds';
    const anchor = nodeMap.get(chapterId)?.position ?? [0, 0, 0];
    const off = projectOffsets[idx % projectOffsets.length];
    const pos: [number, number, number] = [
      anchor[0] + off[0],
      anchor[1] + off[1],
      anchor[2] + off[2],
    ];
    const node: GraphNode = {
      id: `project-${p.slug}`,
      type: 'project',
      label: p.title,
      subtitle: p.tagline,
      position: pos,
      size: p.featured ? 0.25 : 0.2,
      color: '#5EEAD4',
      href: `/projects/${p.slug}`,
    };
    nodes.push(node);
    nodeMap.set(node.id, node);
    edges.push({ from: node.id, to: chapterId });
  });

  // 3. Skill nodes (small, muted teal) orbiting their proving project / chapter
  let skillIdx = 0;
  skillGroups.forEach((group) => {
    group.items.forEach((item) => {
      const targetId = PROOF_TO_NODE[item.proof] ?? 'chapter-internship-days';
      const anchor = nodeMap.get(targetId)?.position ?? [0, 0, 0];
      const angle = skillIdx * 2.15 + 0.6;
      const radius = 1.15 + (skillIdx % 2) * 0.38;
      const pos: [number, number, number] = [
        anchor[0] + Math.cos(angle) * radius,
        anchor[1] + Math.sin(angle * 1.3) * 0.65,
        anchor[2] + Math.sin(angle) * radius,
      ];
      const id = `skill-${slugify(item.skill)}`;
      const node: GraphNode = {
        id,
        type: 'skill',
        label: item.skill,
        subtitle: `${group.category} · ${item.proof}`,
        position: pos,
        size: 0.13,
        color: '#5E9E99',
        href: item.href,
      };
      nodes.push(node);
      nodeMap.set(id, node);
      edges.push({ from: id, to: targetId });
      skillIdx += 1;
    });
  });

  // 4. Planned Next Chapter nodes (faint, drifting in at 08 Present)
  const presentAnchor = nodeMap.get('chapter-present')?.position ?? [0.2, 3.1, 0.4];
  const plannedOffsets: Array<[number, number, number]> = [
    [-1.7, 1.05, 0.9],
    [0.05, 1.35, -1.3],
    [1.75, 0.95, 0.7],
  ];
  nextChapterItems.forEach((item, idx) => {
    const off = plannedOffsets[idx % plannedOffsets.length];
    const id = `planned-${slugify(item.title)}`;
    const node: GraphNode = {
      id,
      type: 'planned',
      label: item.title,
      subtitle: 'Planned',
      position: [presentAnchor[0] + off[0], presentAnchor[1] + off[1], presentAnchor[2] + off[2]],
      size: 0.16,
      color: '#F59E6B',
      href: '/#journey',
    };
    nodes.push(node);
    nodeMap.set(id, node);
    edges.push({ from: 'chapter-present', to: id });
  });

  // 5. Connect sequential chapters 01 → 08
  for (let i = 0; i < milestones.length - 1; i += 1) {
    edges.push({
      from: `chapter-${milestones[i].id}`,
      to: `chapter-${milestones[i + 1].id}`,
    });
  }

  return {
    nodes,
    edges,
    chapterCurvePoints: milestones.map((_, idx) => CHAPTER_POSITIONS[idx] ?? [0, 0, 0]),
  };
}

export const graphData = buildGraph();
export const graphNodesById = new Map(graphData.nodes.map((n) => [n.id, n]));
