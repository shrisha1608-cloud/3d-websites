export type ConfidenceState = 'Demonstrated' | 'Currently Exploring' | 'Learning';
export type SkillArea = 'AI' | 'Frontend' | 'Backend' | 'Writing and teamwork';

export interface SkillReceipt {
  skill: string;
  proof: string;
  href: string;
  confidence: ConfidenceState;
  /** How the project shows it, in a few words */
  how?: string;
}

export interface SkillGroup {
  category: SkillArea;
  description: string;
  items: SkillReceipt[];
}

const pragya = { proof: 'Pragya', href: '/projects/pragya', confidence: 'Demonstrated' as const };
const kavach = { proof: 'Kavach', href: '/projects/kavach', confidence: 'Demonstrated' as const };
const safeway = { proof: 'Safeway', href: '/projects/safeway', confidence: 'Demonstrated' as const };
const work = { proof: 'Internship', href: '/#experience', confidence: 'Demonstrated' as const };
const site = { proof: 'This site', href: '/#journey', confidence: 'Demonstrated' as const };

/** Every skill names the work that proves it. */
export const skillGroups: SkillGroup[] = [
  {
    category: 'AI',
    description: 'Retrieval, language models and decisions that can be checked.',
    items: [
      { skill: 'RAG pipelines', how: 'PDF to cited answer', ...pragya },
      { skill: 'Vector search with FAISS', how: 'combined with keywords', ...pragya },
      { skill: 'Claim verification', how: 'unsupported claims held back', ...pragya },
      { skill: 'LLM integration', how: 'local Qwen3 through Ollama', ...pragya },
      { skill: 'Multilingual scam detection', how: 'five languages', ...kavach },
      { skill: 'Rule-based risk decisions', how: 'rules decide, the model explains', ...kavach },
      { skill: 'A* pathfinding', how: 'weighing risk with distance', ...safeway },
      { skill: 'Gemini with Zod validation', how: 'and a fixed fallback', ...safeway },
    ],
  },
  {
    category: 'Frontend',
    description: 'Interfaces that stay useful on a phone, offline and in more than one language.',
    items: [
      { skill: 'React', how: 'the document workspace', ...pragya },
      { skill: 'Next.js and TypeScript', how: 'the checker interface', ...kavach },
      { skill: 'Offline-first web apps', how: 'service workers and IndexedDB', ...safeway },
      { skill: '3D on the web', how: 'the Journey world', ...site },
    ],
  },
  {
    category: 'Backend',
    description: 'APIs, stores and tests.',
    items: [
      { skill: 'Python and FastAPI', how: 'with 103 passing tests', ...pragya },
      { skill: 'API security and tracing', how: 'rate limits and request logs', ...kavach },
      { skill: 'PrestaShop, PHP and MySQL', how: 'full-stack store work', ...work },
    ],
  },
  {
    category: 'Writing and teamwork',
    description: 'Explaining the work and doing it with others.',
    items: [
      { skill: 'Building as a pair', how: 'with Subiksha S', ...kavach },
      { skill: 'Technical blogging', how: 'company blog and LinkedIn', ...work },
      { skill: 'Technical documentation', how: 'for the store build', ...work },
    ],
  },
];
