export interface InternshipRole {
  id: string;
  label: string;
  title: string;
  /** Optional date range (e.g. "Jun 2025 – Nov 2025"). Rendered only when filled. */
  period?: string;
  duration: string;
  organization: string;
  bullets: string[];
  stack: string[];
  collaborator?: string;
  liveUrl?: string;
  liveLabel?: string;
}

export const internshipData = {
  company: 'Shri Pro Craft',
  companyUrl: 'https://shriprocraft.com',
  role: 'AI Application Intern',
  tag: 'Six-month internship',
  duration: '6 months',
  started: 'Joined on 4 July',
  summary:
    'One internship, three kinds of work: AI applications, a one-month full-stack build, and the company blog.',
  todo: ['[TODO] To add: start year and end date.', '[TODO] To add: which AI applications were built and with what.'],
  roles: [
    {
      id: 'ai-intern',
      label: 'AI Application Intern',
      title: 'AI Application Intern',
      period: '',
      duration: '6 months',
      organization: 'Shri Pro Craft',
      bullets: [
        'AI application development through the six-month internship.',
        '[TODO] To add: what was built and the tools used.',
      ],
      stack: ['Applied AI'],
    },
    {
      id: 'fullstack-dev',
      label: 'Full-Stack Developer',
      title: 'Full-Stack Developer',
      period: '',
      duration: '1 month',
      organization: 'Shri Pro Craft',
      bullets: [
        'Developed Agro, an online store for farm produce, together with Sanjana Ramasamy.',
        'Full-stack features, integrations and technical documentation.',
      ],
      stack: ['PrestaShop', 'PHP', 'MySQL', 'JavaScript', 'HTML', 'CSS'],
      collaborator: 'Sanjana Ramasamy',
      liveUrl: 'https://mithran-agro-customer-app.vercel.app/',
      liveLabel: 'See the Agro store',
    },
    {
      id: 'content-strategist',
      label: 'Content',
      title: 'Content',
      period: '',
      duration: 'Alongside the internship',
      organization: 'Shri Pro Craft',
      bullets: [
        'Handled the company blog and its LinkedIn blog content.',
        'Technical research, editorial planning and clear written communication.',
      ],
      stack: ['Technical research', 'Blogging', 'LinkedIn content'],
    },
  ] as InternshipRole[],
  takeaways: [
    'Real-world development experience',
    'Working in an industry codebase',
    'Problem-solving and collaboration',
  ],
};
