export const FULL_NAME = 'Shri Hari Varshaa Kumar';
export const PHOTO = ''; // e.g. '/me.jpg' (a file in /public). The hero shows it once it is set.
export const CGPA = '9.38';
export const SEMESTER = '4th semester';
export const INTERNSHIP_DURATION = '6 months';

export interface ExploringItem {
  label: string;
  status: 'active' | 'revisiting';
  note?: string;
}

export interface ExploringDirection {
  id: string;
  number: string;
  eyebrow: string;
  title: string;
  description: string;
  topics: string[];
  status: string;
  projectLink?: { label: string; to: string; note: string };
  hasWritingAction?: boolean;
}

export interface PhilosophyStage {
  number: string;
  title: string;
  description: string;
}

export const profile = {
  fullName: FULL_NAME,
  photo: PHOTO,
  role: 'AI & Data Science student at SKCET, Coimbatore.',
  headline: 'Learning. Building. Exploring.',
  subheadline:
    'Turning curiosity into code, ideas into projects, and learning into something useful.',
  tagline:
    "I'm interested in understanding how technology works and discovering how it can solve everyday problems. From experimenting with AI and building applications to exploring new ideas and writing about what I learn, I'm constantly working on becoming a better developer.",
  cgpa: CGPA,
  semester: SEMESTER,
  internshipDuration: INTERNSHIP_DURATION,
  location: '',
  bio: 'Artificial Intelligence and Data Science undergraduate focused on evidence-grounded AI, Retrieval-Augmented Generation (RAG), multilingual AI and full-stack software.',
  /** One quiet line under the hero. Each fact is short and checkable. */
  facts: [
    { value: '9.38 CGPA', label: 'as of the 2nd semester' },
    { value: '6-month internship', label: 'AI Application Intern, Shri Pro Craft' },
    { value: '2025 to 2029', label: 'AI & Data Science, SKCET' },
  ],
  exploring: [
    { label: 'RAG architectures', status: 'active', note: 'Better retrieval and evidence-grounded answers' },
    { label: 'AI agents', status: 'active', note: 'Tool-using workflows' },
    { label: 'automation workflows', status: 'active' },
    { label: 'multilingual AI', status: 'active', note: 'Scam detection people can understand' },
    { label: 'LLM evaluation', status: 'active', note: 'Measuring whether an answer can be trusted' },
    { label: 'technical writing', status: 'active', note: 'Blogging about what I build' },
    { label: 'offline-first design', status: 'revisiting', note: 'Apps for poor connectivity' },
  ] as ExploringItem[],
  exploringDirections: [
    {
      id: 'ai-agents',
      number: '01',
      eyebrow: 'AI Agents',
      title: 'Building with AI Agents',
      description:
        'Exploring how AI agents work, how they use tools, interact with systems, manage tasks and execute multi-step workflows.',
      topics: [
        'Agent architectures',
        'Tool calling',
        'Agentic workflows',
        'Multi-step reasoning',
        'AI automation',
        'Practical agent development',
      ],
      status: 'Currently Learning',
    },
    {
      id: 'ai-systems',
      number: '02',
      eyebrow: 'AI & Intelligent Systems',
      title: 'Exploring Artificial Intelligence',
      description:
        'Learning how intelligent systems can retrieve information, understand context and solve practical problems.',
      topics: [
        'Large Language Models',
        'Retrieval-Augmented Generation',
        'Embeddings',
        'Vector Search',
        'Contextual retrieval',
        'AI application development',
        'Responsible AI',
      ],
      status: 'Actively Exploring',
      projectLink: {
        label: 'View PRAGYA',
        to: '/projects/pragya',
        note: 'Practical learning experience in grounded RAG & verification',
      },
    },
    {
      id: 'technical-blogging',
      number: '03',
      eyebrow: 'Technical Blogging',
      title: 'Writing What I Learn',
      description:
        'Starting my independent technical blogging journey to document ideas, explore emerging technologies, share experiments and develop a deeper understanding of the technology around me.',
      topics: [
        'AI industry developments',
        'Emerging technologies',
        'Technical experiments',
        'Project development experiences',
        'Lessons learned',
        'Technical explanations',
      ],
      status: 'Building My Writing Journey',
      hasWritingAction: true,
    },
  ] as ExploringDirection[],
  philosophy: {
    title: 'Curiosity Drives the Process.',
    body: "I don't believe learning stops at understanding a concept. I want to experiment with it, build something meaningful, understand where it fails and discover how it can become better.",
    stages: [
      {
        number: '01',
        title: 'Learn',
        description: 'Understand concepts, explore technologies and question how things work.',
      },
      {
        number: '02',
        title: 'Build',
        description: 'Turn ideas into working prototypes and practical applications.',
      },
      {
        number: '03',
        title: 'Share',
        description: 'Document discoveries, write about experiments and exchange knowledge.',
      },
    ] as PhilosophyStage[],
  },
};
