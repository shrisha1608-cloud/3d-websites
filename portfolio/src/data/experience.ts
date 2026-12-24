export interface ExperienceItem {
  id: string;
  group: 'work' | 'leadership';
  title: string;
  organization: string;
  period: string;
  summary: string;
  highlights?: string[];
}

export const experienceItems: ExperienceItem[] = [
  {
    id: 'internship',
    group: 'work',
    title: 'AI Application Intern',
    organization: 'Shri Pro Craft',
    period: '6 months',
    summary:
      'AI application development for six months, one month of full-stack work building the Agro store with Sanjana Ramasamy, and the company blog and LinkedIn blog content.',
  },
  {
    id: 'hackathons',
    group: 'leadership',
    title: 'Team lead, two hackathon entries',
    organization: 'Hackathons',
    period: 'Results pending',
    summary: 'Led a team of four on one entry and a team of two on another.',
  },
  {
    id: 'class-rep',
    group: 'leadership',
    title: 'Class Representative',
    organization: 'AI & Data Science, SKCET',
    period: 'First year',
    summary: 'Selected in the first year. Held class meetings and organised student groups for events.',
  },
  {
    id: 'school-topper',
    group: 'leadership',
    title: 'School first rank, 12th public exam',
    organization: 'Devi Matriculation Higher Secondary School, Palani',
    period: '577 / 600',
    summary: 'First rank in the school in the 12th standard public examination.',
  },
];
