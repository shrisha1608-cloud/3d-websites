import { internshipData } from './internship';
import { projects } from './projects';

export interface Milestone {
  id: string;
  number: string;
  title: string;
  summary: string;
  /** Optional date/period string (e.g. "Jun 2025 – Nov 2025"). Rendered only when filled. */
  period?: string;
  icon: 'book' | 'compass' | 'award' | 'code' | 'briefcase' | 'sparkles' | 'users' | 'flag';
  details: string[];
  highlight?: string;
  isInternship?: boolean;
  isPresent?: boolean;
  /** Position coordinates inside the 1000x2100 journey SVG coordinate space */
  x: number;
  y: number;
  side: 'left' | 'right' | 'center';
}

export const milestones: Milestone[] = [
  {
    id: 'school',
    number: '01',
    title: 'School',
    summary: 'Where it all began.',
    icon: 'book',
    highlight: 'School topper',
    details: [
      'Devi Matriculation Higher Secondary School, Palani, up to the 12th standard.',
      'First rank in the school in the 12th public examination: 577 out of 600.',
    ],
    x: 240,
    y: 1920,
    side: 'right',
  },
  {
    id: 'entering-college',
    number: '02',
    title: 'Entering College',
    summary: 'Started AI & Data Science.',
    icon: 'compass',
    details: [
      'Started AI & Data Science in 2025 at Sri Krishna College of Engineering and Technology (SKCET), Coimbatore.',
      'Graduating in 2029.',
    ],
    x: 690,
    y: 1740,
    side: 'left',
  },
  {
    id: 'first-year',
    number: '03',
    title: 'First Year',
    summary: '9.38 CGPA, Class Representative.',
    icon: 'award',
    highlight: '9.38 CGPA',
    details: [
      '9.38 CGPA as of the 2nd semester.',
      'Class Representative in the first year: held class meetings and organised groups for events.',
    ],
    x: 280,
    y: 1555,
    side: 'right',
  },
  {
    id: 'first-builds',
    number: '04',
    title: 'First Builds',
    summary: 'First real software projects.',
    icon: 'code',
    details: [
      'Transitioned from coursework exercises into shipping working software.',
      '[TODO] To add: first project list and timeline.',
    ],
    x: 700,
    y: 1365,
    side: 'left',
  },
  {
    id: 'internship-days',
    number: '05',
    title: 'Internship Days',
    summary: 'AI, full-stack and content work at Shri Pro Craft.',
    icon: 'briefcase',
    isInternship: true,
    details: [
      'Six months at Shri Pro Craft as AI Application Intern.',
      'One month of full-stack work, building the Agro store with Sanjana Ramasamy.',
      'The company blog and its LinkedIn blog content.',
    ],
    x: 500,
    y: 1005,
    side: 'center',
  },
  {
    id: 'ai-exploration',
    number: '06',
    title: 'AI Exploration',
    summary: 'RAG, LLMs and AI applications.',
    icon: 'sparkles',
    details: [
      'Deepened focus into Retrieval-Augmented Generation (RAG), LLM workflows, and applied AI systems.',
      'Anchor project: Pragya.',
    ],
    x: 270,
    y: 635,
    side: 'right',
  },
  {
    id: 'hackathons',
    number: '07',
    title: 'Hackathons',
    summary: 'Build. Collaborate. Learn.',
    icon: 'users',
    details: [
      'Rapid prototyping and collaborative problem solving in team settings.',
      'Team lead for two hackathon entries: a team of four and a team of two. Results are pending.',
    ],
    x: 690,
    y: 445,
    side: 'left',
  },
  {
    id: 'present',
    number: '08',
    title: 'Present',
    summary: '4th semester. Still building.',
    icon: 'flag',
    isPresent: true,
    highlight: 'You are here',
    details: [
      'Currently in the 4th semester of AI & Data Science.',
      'Actively building, researching, and documenting.',
    ],
    x: 500,
    y: 255,
    side: 'right',
  },
];

export const nextChapterItems = [
  {
    title: 'Technical Blogging',
    description: 'Turning project notes and research into clear, useful posts.',
  },
  {
    title: 'Research Papers',
    description: 'Reading closely and working toward structured technical writing.',
  },
  {
    title: 'Building AI Agents',
    description: 'Exploring grounded, tool-using agent workflows.',
  },
];

/* ================================================================== */
/* The 3D Journey world                                                */
/*                                                                     */
/* All Journey text lives in this file. Two rules:                     */
/*  - Project and internship facts are read from projects.ts and       */
/*    internship.ts, so they never drift from the other sections.      */
/*  - Missing content starts with "[TODO] To add". It shows in         */
/*    development and is hidden in production.                         */
/* ================================================================== */

export interface Landmark {
  /** Matches an entry in components/journey/world/places.ts */
  id: string;
  label: string;
  detail: string;
  points?: string[];
  /** Slug in projects.ts. The panel shows that project. */
  projectSlug?: string;
  /** Role id in internship.ts. The panel shows that role. */
  roleId?: string;
  /** Shows the "Currently exploring" list from profile.ts */
  showsExploring?: boolean;
  planned?: boolean;
  /** Shared with knowledge.ts, so "Ask about my work" can highlight landmarks */
  nodeIds: string[];
}

export interface Destination {
  id: string;
  number: string;
  name: string;
  /** Used where space is tight, such as the trail navigation */
  shortName: string;
  line: string;
  /** Milestones above whose facts belong to this destination */
  chapterIds: string[];
  isInternship?: boolean;
  isPresent?: boolean;
  landmarks: Landmark[];
}

const projectLandmark = (slug: string): Landmark => {
  const project = projects.find((p) => p.slug === slug);
  return {
    id: `project-${slug}`,
    label: project?.title ?? slug,
    detail: project?.shortDescription ?? '',
    projectSlug: slug,
    nodeIds: [`project-${slug}`],
  };
};

const ROLE_NODE_IDS: Record<string, string[]> = {
  'ai-intern': ['chapter-internship-days'],
  'fullstack-dev': ['skill-prestashop-php-mysql', 'skill-javascript-html-css'],
  'content-strategist': ['skill-content-strategy'],
};

export const destinations: Destination[] = [
  {
    id: 'origin',
    number: '01',
    name: 'The Origin',
    shortName: 'Origin',
    line: 'Where everything began',
    chapterIds: ['school'],
    landmarks: [
      {
        id: 'origin-topper',
        label: 'School topper',
        detail: 'First rank in the school in the 12th public examination, with 577 out of 600.',
        points: ['Devi Matriculation Higher Secondary School, Palani.'],
        nodeIds: ['chapter-school'],
      },
      {
        id: 'origin-curiosity',
        label: 'Early curiosity',
        detail: 'Where it all began.',
        points: ['[TODO] To add: early interests and what sparked them.'],
        nodeIds: ['chapter-school'],
      },
    ],
  },
  {
    id: 'foundation',
    number: '02',
    name: 'The Foundation',
    shortName: 'Foundation',
    line: 'Building my knowledge',
    chapterIds: ['entering-college', 'first-year'],
    landmarks: [
      {
        id: 'foundation-degree',
        label: 'AI & Data Science',
        detail: 'AI & Data Science at Sri Krishna College of Engineering and Technology (SKCET), Coimbatore.',
        points: ['2025 to 2029.', 'Now in the 4th semester.'],
        nodeIds: ['chapter-entering-college'],
      },
      {
        id: 'foundation-cgpa',
        label: '9.38 CGPA',
        detail: '9.38 CGPA as of the 2nd semester.',
        nodeIds: ['chapter-first-year'],
      },
      {
        id: 'foundation-rep',
        label: 'Class Representative',
        detail: 'Selected as Class Representative in the first year.',
        points: ['Held class meetings.', 'Organised student groups for events.'],
        nodeIds: ['chapter-first-year'],
      },
    ],
  },
  {
    id: 'creator',
    number: '03',
    name: 'The Creator',
    shortName: 'Creator',
    line: 'Turning ideas into reality',
    chapterIds: ['first-builds'],
    landmarks: [
      projectLandmark('pragya'),
      projectLandmark('kavach'),
      projectLandmark('safeway'),
      projectLandmark('namma-queue'),
      {
        id: 'creator-workshop',
        label: 'First builds',
        detail: 'Moved from coursework exercises to shipping working software.',
        points: [
          'Full-stack builds, end to end.',
          '3D websites: explorations in interactive 3D web scenes and subtle motion.',
          '[TODO] To add: first project list and timeline.',
        ],
        nodeIds: ['chapter-first-builds', 'skill-3d-web'],
      },
    ],
  },
  {
    id: 'experience',
    number: '04',
    name: 'Professional Experience',
    shortName: 'Experience',
    line: 'Learning beyond classrooms',
    chapterIds: ['internship-days'],
    isInternship: true,
    landmarks: internshipData.roles.map((role) => ({
      id: `role-${role.id}`,
      label: role.label,
      detail: role.bullets[0] ?? role.title,
      roleId: role.id,
      nodeIds: ROLE_NODE_IDS[role.id] ?? [],
    })),
  },
  {
    id: 'ai-exploration',
    number: '05',
    name: 'AI Exploration',
    shortName: 'AI',
    line: 'Exploring new possibilities',
    chapterIds: ['ai-exploration'],
    landmarks: [
      {
        id: 'ai-rag',
        label: 'RAG systems',
        detail: 'Retrieval-Augmented Generation: grounding a model in real documents before it answers.',
        points: [
          'Main project: Pragya.',
          'Moved from splitting text by character count to paragraph-aware chunks.',
          'Vector search with FAISS, and answers tied to their source.',
        ],
        nodeIds: ['skill-rag'],
      },
      {
        id: 'ai-llm',
        label: 'LLMs',
        detail: 'How large language models work, where they help and where they go wrong.',
        points: ['Structured prompting.', 'Connecting models to real applications.', 'Checking answers instead of trusting them.'],
        nodeIds: ['skill-llm-applications'],
      },
      {
        id: 'ai-network',
        label: 'Applied AI',
        detail: 'Putting AI into applications that solve a practical problem.',
        points: [
          'Pragya: answers from documents, with evidence.',
          'Kavach: scam checks in five languages.',
          'Safeway: AI alongside a fixed risk engine.',
          'Exploring next: AI agents, better retrieval, LLM evaluation and multimodal AI.',
        ],
        nodeIds: ['chapter-ai-exploration'],
      },
    ],
  },
  {
    id: 'challenges',
    number: '06',
    name: 'Challenges',
    shortName: 'Challenges',
    line: 'Learning through innovation',
    chapterIds: ['hackathons'],
    landmarks: [
      {
        id: 'challenges-team',
        label: 'Build together',
        detail: 'Rapid prototyping and collaborative problem solving in team settings.',
        nodeIds: ['chapter-hackathons'],
      },
      {
        id: 'challenges-results',
        label: 'Hackathon results',
        detail: 'Two entries as team lead. Results are still to come.',
        points: ['One entry with a team of four.', 'One entry with a team of two.'],
        nodeIds: [],
      },
    ],
  },
  {
    id: 'present',
    number: '07',
    name: 'Present and Beyond',
    shortName: 'Present',
    line: 'The journey continues',
    chapterIds: ['present'],
    isPresent: true,
    landmarks: [
      {
        id: 'present-tree',
        label: 'Where I am now',
        detail: 'Currently in the 4th semester of AI & Data Science.',
        points: ['Six-month internship at Shri Pro Craft.', 'Learning RAG, LLM agents and automation workflows.', 'Writing blog posts about the work.'],
        nodeIds: ['chapter-present'],
      },
      {
        id: 'present-workspace',
        label: 'Currently exploring',
        detail: 'What I am learning and working through at the moment.',
        showsExploring: true,
        nodeIds: ['chapter-present'],
      },
      {
        id: 'present-observatory',
        label: 'What comes next',
        detail: 'Planned next steps.',
        points: [
          ...nextChapterItems.map((item) => `${item.title}: ${item.description}`),
          'Ambition: to grow into an Applied AI and Generative AI Engineer with a research-minded approach.',
          'Hackathons and working with other developers stay part of the plan.',
        ],
        planned: true,
        nodeIds: ['planned-technical-blogging', 'planned-research-papers', 'planned-building-ai-agents'],
      },
    ],
  },
];

/** Every milestone fact that belongs to a destination, in order. */
export function destinationFacts(destination: Destination): string[] {
  return destination.chapterIds.flatMap(
    (id) => milestones.find((m) => m.id === id)?.details ?? []
  );
}

export const journeyCopy = {
  eyebrow: 'The journey so far',
  title: 'The Making of an AI Builder',
  intro: 'Seven islands, one path. Scroll to travel it.',
  hintMouse: 'Drag to look around. Select a landmark to read its story.',
  hintTouch: 'Swipe sideways to look around. Tap a landmark to read its story.',
  introFlat: 'Select any chapter to read what shaped that stage.',
  closing: 'Still learning. Still building. Still exploring.',
};
