import { profile } from '../data/profile';
import { links } from '../data/links';
import { milestones } from '../data/journey';
import { internshipData } from '../data/internship';
import { projects, experiments } from '../data/projects';
import { journalEntries } from '../data/journal';
import { experienceItems } from '../data/experience';
import { isFilled } from './devOnly';

export interface EmptyFieldRow {
  file: string;
  section: string;
  field: string;
}

/** Collects every empty or "To add" field across all data files. */
export function collectEmptyFields(): EmptyFieldRow[] {
  const rows: EmptyFieldRow[] = [];
  const check = (file: string, section: string, field: string, value?: string | null) => {
    if (!isFilled(value)) rows.push({ file, section, field });
  };

  check('profile.ts', 'profile', 'photo', profile.photo);
  check('profile.ts', 'profile', 'location', profile.location);

  check('links.ts', 'links', 'email', links.email);
  check('links.ts', 'links', 'github', links.github);
  check('links.ts', 'links', 'linkedin', links.linkedin);
  check('links.ts', 'links', 'resume', links.resume);

  milestones.forEach((m) => {
    check('journey.ts', `${m.number} ${m.title}`, 'period', m.period);
    m.details.forEach((d, idx) => {
      if (!isFilled(d)) rows.push({ file: 'journey.ts', section: `${m.number} ${m.title}`, field: `details[${idx}]` });
    });
  });

  internshipData.roles.forEach((r) => {
    check('internship.ts', r.label, 'period', r.period ?? r.duration);
    check('internship.ts', r.label, 'organization', r.organization);
    r.bullets.forEach((b, idx) => {
      if (!isFilled(b)) rows.push({ file: 'internship.ts', section: r.label, field: `bullets[${idx}]` });
    });
  });

  projects.forEach((p) => {
    check('projects.ts', p.title, 'tagline', p.tagline);
    check('projects.ts', p.title, 'shortDescription', p.shortDescription);
    check('projects.ts', p.title, 'githubUrl', p.githubUrl);
    check('projects.ts', p.title, 'liveUrl', p.liveUrl);
    check('projects.ts', p.title, 'problem', p.problem);
    check('projects.ts', p.title, 'whyStarted', p.whyStarted);
    check('projects.ts', p.title, 'developmentJourney', p.developmentJourney);
    check('projects.ts', p.title, 'challenges', p.challenges);
    check('projects.ts', p.title, 'whatLearned', p.whatLearned);
    if (!p.screenshots.length) {
      rows.push({ file: 'projects.ts', section: p.title, field: 'screenshots' });
    }
    if (!p.highlights?.length) {
      rows.push({ file: 'projects.ts', section: p.title, field: 'highlights' });
    }
  });

  experiments.forEach((ex) => {
    check('projects.ts', `experiment:${ex.title}`, 'githubUrl', ex.githubUrl);
    check('projects.ts', `experiment:${ex.title}`, 'liveUrl', ex.liveUrl);
    check('projects.ts', `experiment:${ex.title}`, 'description', ex.description);
  });

  if (journalEntries.length === 0) {
    rows.push({ file: 'journal.ts', section: 'journalEntries', field: 'entries (empty)' });
  }

  experienceItems.forEach((item) => {
    check('experience.ts', item.title, 'period', item.period);
    check('experience.ts', item.title, 'summary', item.summary);
  });

  return rows;
}

let logged = false;

export function logEmptyFieldsInDev() {
  if (!import.meta.env.DEV || logged) return;
  logged = true;
  const rows = collectEmptyFields();
  if (rows.length > 0) {
    console.table(rows);
  }
}
