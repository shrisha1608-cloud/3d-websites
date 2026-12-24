export type JournalCategory = 'Research' | 'Experiment' | 'Lesson' | 'Hackathon' | 'Blog';

export interface JournalEntry {
  id: string;
  date: string;
  title: string;
  description: string;
  category: JournalCategory;
  image?: string;
  link?: string;
}

export const journalCategories: JournalCategory[] = [
  'Research',
  'Experiment',
  'Lesson',
  'Hackathon',
  'Blog',
];

/**
 * Add entries here (newest first). Kept empty until real dated notes are added —
 * components render a friendly empty state instead of invented dates or stories.
 */
export const journalEntries: JournalEntry[] = [];
