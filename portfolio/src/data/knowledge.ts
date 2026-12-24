import { profile } from './profile';
import { milestones, nextChapterItems } from './journey';
import { internshipData } from './internship';
import { projects, experiments } from './projects';
import { skillGroups } from './skills';
import { experienceItems } from './experience';
import { links } from './links';

export interface KnowledgeDoc {
  id: string;
  source: string;
  title: string;
  text: string;
  keywords: string[];
  nodeIds: string[];
  href?: string;
}

const PROJECT_NODE_IDS: Record<string, string[]> = {
  pragya: ['project-pragya', 'skill-rag', 'skill-llm-applications', 'chapter-ai-exploration'],
  kavach: ['project-kavach', 'skill-multilingual-detection', 'chapter-first-builds'],
  safeway: ['project-safeway', 'skill-offline-first-design', 'chapter-hackathons'],
  'namma-queue': ['project-namma-queue', 'chapter-first-builds'],
};

/**
 * Built directly from the portfolio's own data files so the live RAG demo
 * only ever answers from real, verified portfolio content.
 */
export const knowledgeCorpus: KnowledgeDoc[] = [
  {
    id: 'profile-overview',
    source: 'Profile',
    title: 'About Shri Hari Varshaa Kumar',
    text: `${profile.fullName} is an ${profile.role}, now in the ${profile.semester}. ${profile.headline} CGPA is ${profile.cgpa} as of the 2nd semester, with a year as Class Representative.`,
    keywords: ['who', 'about', 'name', 'cgpa', 'grade', 'semester', 'college', 'student', 'bio', 'summary', 'class representative', 'shri', 'hari', 'varshaa', 'she', 'her'],
    nodeIds: ['chapter-first-year', 'chapter-present'],
    href: '/#home',
  },
  {
    id: 'profile-exploring',
    source: 'Currently Exploring',
    title: 'Current learning focus',
    text: `Currently exploring: ${profile.exploring.map((e) => `${e.label} (${e.status})`).join(', ')}.`,
    keywords: ['exploring', 'learning', 'focus', 'now', 'currently', 'agents', 'rag', 'nlp'],
    nodeIds: ['chapter-present', 'skill-rag', 'skill-llm-applications'],
    href: '/#skills',
  },
  ...projects.map((p) => ({
    id: `project-${p.slug}`,
    source: p.title,
    title: p.title,
    text:
      p.shortDescription === 'To add'
        ? `${p.title} is listed in the portfolio.`
        : `${p.title}: ${p.tagline}. ${p.solution}${p.credit ? ` ${p.credit}` : ''}`,
    keywords: [
      p.title.toLowerCase(),
      p.slug,
      ...p.chips.filter((c) => !/to add/i.test(c)).map((c) => c.toLowerCase()),
      ...p.technologies.map((t) => t.toLowerCase()),
      'project',
      'build',
      'built',
    ],
    nodeIds: PROJECT_NODE_IDS[p.slug] ?? [`project-${p.slug}`],
    href: `/projects/${p.slug}`,
  })),
  ...experiments.map((ex) => ({
    id: `experiment-${ex.id}`,
    source: ex.title,
    title: ex.title,
    text: `${ex.title} (${ex.subtitle}): ${ex.description}`,
    keywords: [ex.title.toLowerCase(), ...ex.tags.map((t) => t.toLowerCase()), 'experiment', '3d'],
    nodeIds: ['skill-3d-web', 'chapter-first-builds'],
    href: '/#experiments',
  })),
  {
    id: 'internship-overview',
    source: 'Internship',
    title: 'Six-month internship at Shri Pro Craft',
    text: `${internshipData.role} at ${internshipData.company} for ${internshipData.duration}. ${internshipData.roles.flatMap((r) => r.bullets.filter((t) => !/to add/i.test(t))).join(' ')}`,
    keywords: ['internship', 'work', 'experience', 'industry', 'prestashop', 'php', 'mysql', 'shriprocraft', 'shri', 'pro', 'craft', 'sanjana', 'blog', 'content', 'agro', 'ecommerce', 'e-commerce', '6 months', 'six months', 'do'],
    nodeIds: ['chapter-internship-days', 'skill-prestashop-php-mysql', 'skill-javascript-html-css', 'skill-content-strategy'],
    href: '/#experience',
  },
  {
    id: 'skills-overview',
    source: 'Skills',
    title: 'Skills with proof',
    text: skillGroups
      .map((g) => `${g.category}: ${g.items.map((i) => `${i.skill} (${i.proof})`).join(', ')}`)
      .join('. '),
    keywords: ['skills', 'stack', 'tech', 'technologies', 'tools', 'languages', 'rag', 'llm', 'llms', 'prestashop', '3d', 'offline', 'multilingual'],
    nodeIds: ['skill-rag', 'skill-llm-applications', 'skill-multilingual-detection', 'skill-offline-first-design', 'project-pragya', 'project-kavach', 'project-safeway'],
    href: '/#skills',
  },
  {
    id: 'journey-next',
    source: 'Journey',
    title: 'Journey & Next Chapter',
    text: `Journey spans ${milestones.map((m) => m.title).join(' → ')}. Planned Next Chapter: ${nextChapterItems.map((n) => n.title).join(', ')}.`,
    keywords: ['journey', 'roadmap', 'next', 'planned', 'future', 'school', 'topper', 'hackathon', 'hackathons', 'timeline', 'blogging', 'research papers', 'ai agents'],
    nodeIds: ['chapter-school', 'chapter-present', 'planned-technical-blogging', 'planned-research-papers', 'planned-building-ai-agents'],
    href: '/#journey',
  },
  {
    id: 'experience-leadership',
    source: 'Experience',
    title: 'Experience & Leadership',
    text: experienceItems
      .filter((e) => !/to add/i.test(e.summary))
      .map((e) => `${e.title} (${e.organization}): ${e.summary}`)
      .join(' '),
    keywords: ['leadership', 'experience', 'class rep', 'representative', 'school topper', 'hackathon', 'team'],
    nodeIds: ['chapter-first-year', 'chapter-hackathons', 'chapter-school', 'chapter-internship-days'],
    href: '/#experience',
  },
  {
    id: 'contact-links',
    source: 'Contact',
    title: 'Contact & Resume',
    text:
      links.email || links.github || links.linkedin || links.resume
        ? `Available links: ${[links.email && `Email: ${links.email}`, links.github && 'GitHub', links.linkedin && 'LinkedIn', links.resume && 'Resume'].filter(Boolean).join(', ')}.`
        : 'Contact details can be configured in src/data/links.ts.',
    keywords: ['contact', 'email', 'reach', 'github', 'linkedin', 'resume', 'cv', 'hire'],
    nodeIds: ['chapter-present'],
    href: '/#contact',
  },
];

export const suggestedQuestions = [
  'What was built with RAG?',
  'Tell me about Kavach',
  'What happened in the internship?',
];
