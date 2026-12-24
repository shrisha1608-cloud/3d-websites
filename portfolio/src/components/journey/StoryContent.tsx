import { Link } from 'react-router-dom';
import { ArrowUpRight, Github, ExternalLink } from 'lucide-react';
import { InternshipPanel } from '../InternshipPanel';
import { destinationFacts, type Destination, type Landmark } from '../../data/journey';
import { profile } from '../../data/profile';
import { projects, type ProjectItem } from '../../data/projects';
import { IS_DEV, isFilled, isPlaceholder, shouldShowText, visibleItems } from '../../utils/devOnly';
import { cn } from '../../utils/cn';

/** Hides landmarks in production that have nothing real to say yet. */
export function visibleLandmarks(destination: Destination): Landmark[] {
  return destination.landmarks.filter(
    (l) => shouldShowText(l.detail) || visibleItems(l.points).length > 0
  );
}

const todo = (what: string) => `[TODO] To add: ${what}.`;

/** Body text. Missing content is boxed so it cannot be mistaken for real copy. */
export function Story({ children, className }: { children: string; className?: string }) {
  if (!shouldShowText(children)) return null;
  if (isPlaceholder(children)) {
    return (
      <span className="inline-block rounded-md border border-dashed border-warm/60 px-2 py-0.5 text-[13px] leading-5 text-warm">
        {children}
      </span>
    );
  }
  return <span className={className}>{children}</span>;
}

export function StoryList({ items }: { items: string[] }) {
  const shown = visibleItems(items);
  if (!shown.length) return null;
  return (
    <ul className="space-y-2">
      {shown.map((item) => (
        <li key={item} className="flex gap-3 text-[15px] leading-relaxed text-muted">
          <span aria-hidden="true" className="mt-[10px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
          <Story>{item}</Story>
        </li>
      ))}
    </ul>
  );
}

function Block({ title, text, items }: { title: string; text?: string; items?: string[] }) {
  const list = visibleItems(items);
  if (!shouldShowText(text) && !list.length) return null;
  return (
    <div>
      <h4 className="text-sm font-semibold text-textc">{title}</h4>
      {text && (
        <p className="mt-1.5 text-[15px] leading-relaxed text-muted">
          <Story>{text}</Story>
        </p>
      )}
      {list.length > 0 && (
        <div className="mt-2">
          <StoryList items={list} />
        </div>
      )}
    </div>
  );
}

function ProjectStory({ project }: { project: ProjectItem }) {
  const or = (value: string, what: string) => (isFilled(value) ? value : todo(what));
  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <p className="text-[17px] leading-relaxed text-textc/90">{project.solution}</p>
        {project.credit && <p className="text-[15px] leading-relaxed text-textc/90">{project.credit}</p>}
        {isFilled(project.statusLabel) && <span className="chip chip-warm">{project.statusLabel}</span>}
      </div>
      <Block title="The problem" text={or(project.problem, 'the problem it solves')} />
      <Block title="Why I started it" text={or(project.whyStarted, 'why it was started')} />
      <Block title="How it developed" text={or(project.developmentJourney, 'development process')} />
      {project.technologies.length > 0 ? (
        <div>
          <h4 className="text-sm font-semibold text-textc">Technologies</h4>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {project.technologies.map((t) => (
              <span key={t} className="chip chip-neutral">
                {t}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <Block title="Technologies" text={todo('technologies used')} />
      )}
      <Block title="Built so far" items={project.built?.length ? project.built : [todo('what is built so far')]} />
      <Block title="In progress" items={project.developing} />
      <Block title="Planned" items={project.planned} />
      <Block title="What I learned" text={or(project.whatLearned, 'what it taught me')} />
      <div className="flex flex-wrap items-center gap-2 border-t border-borderc pt-4">
        <Link to={`/projects/${project.slug}`} className="btn btn-primary btn-sm">
          Open {project.title}
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
        {isFilled(project.githubUrl) && (
          <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
            <Github className="h-3.5 w-3.5" aria-hidden="true" />
            Code
          </a>
        )}
        {isFilled(project.liveUrl) && (
          <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            Live site
          </a>
        )}
        {IS_DEV && !isFilled(project.githubUrl) && !isFilled(project.liveUrl) && (
          <Story>{todo('GitHub and live links')}</Story>
        )}
      </div>
    </div>
  );
}

function ExploringList() {
  return (
    <ul className="divide-y divide-borderc">
      {profile.exploring.map((e) => (
        <li key={e.label} className="py-2.5 first:pt-0">
          <p className="text-[15px] font-medium text-textc first-letter:uppercase">
            {e.label}
            {e.status === 'revisiting' && <span className="ml-2 text-[13px] text-warm">revisiting</span>}
          </p>
          {isFilled(e.note) && <p className="text-sm text-muted">{e.note}</p>}
        </li>
      ))}
    </ul>
  );
}

interface LandmarkStoryProps {
  landmark: Landmark;
  onRoleChange: (roleId: string) => void;
}

export function LandmarkStory({ landmark, onRoleChange }: LandmarkStoryProps) {
  const project = projects.find((p) => p.slug === landmark.projectSlug);
  if (project) return <ProjectStory project={project} />;
  if (landmark.roleId) {
    return <InternshipPanel activeRoleId={landmark.roleId} onRoleChange={onRoleChange} />;
  }
  return (
    <div className="space-y-4">
      <p className="text-[17px] leading-relaxed text-textc/90">
        <Story>{landmark.detail}</Story>
      </p>
      <StoryList items={landmark.points ?? []} />
      {landmark.showsExploring && <ExploringList />}
    </div>
  );
}

/** The whole chapter: every fact, then every landmark on the island. */
export function DestinationStory({
  destination,
  onOpen,
}: {
  destination: Destination;
  onOpen: (landmarkId: string) => void;
}) {
  return (
    <div className="space-y-5">
      <StoryList items={destinationFacts(destination)} />
      <div className="border-t border-borderc pt-4">
        <h4 className="text-sm font-semibold text-textc">On this island</h4>
        <ul className="mt-2 space-y-2">
          {visibleLandmarks(destination).map((l) => (
            <li key={l.id}>
              <button type="button" onClick={() => onOpen(l.id)} className={cn('overview-item justify-between')}>
                {l.label}
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
