import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { projects } from '../data/projects';
import { InteractiveArchitecture } from '../components/InteractiveArchitecture';
import { ProjectLinks } from '../components/ProjectLinks';
import { ProjectVisual } from '../components/ProjectVisual';
import { NotFoundPage } from './NotFoundPage';
import { isFilled, visibleItems } from '../utils/devOnly';
import { cn } from '../utils/cn';

function List({ items }: { items: string[] }) {
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item} className="flex gap-3 text-body text-textc/90">
          <span aria-hidden="true" className="mt-[11px] h-1.5 w-1.5 shrink-0 rounded-full bg-warm" />
          {item}
        </li>
      ))}
    </ul>
  );
}

export function ProjectDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const index = projects.findIndex((p) => p.slug === slug);
  const project = index >= 0 ? projects[index] : undefined;
  const next = index >= 0 ? projects[(index + 1) % projects.length] : undefined;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    const before = document.title;
    if (project) document.title = `${project.title} | Shri Hari Varshaa Kumar`;
    return () => {
      document.title = before;
    };
  }, [project]);

  if (!project) return <NotFoundPage />;

  const story = [
    { heading: 'The problem', body: project.problem },
    { heading: 'What it does about it', body: project.solution },
    { heading: 'Why it matters', body: project.whyMatters },
    { heading: 'Who it is for', body: project.targetUsers },
    { heading: 'Why I started it', body: project.whyStarted },
    { heading: 'Who built it', body: project.contribution },
    { heading: 'How it grew', body: project.developmentJourney },
    { heading: 'The hard part', body: project.challenges },
  ].filter((s) => isFilled(s.body));
  const decisions = visibleItems(project.engineeringDecisions);
  const limitations = visibleItems(project.limitations);
  const stages = [
    { label: 'Built', items: visibleItems(project.built), dot: 'bg-accent' },
    { label: 'In progress', items: visibleItems(project.developing), dot: 'bg-warm' },
    { label: 'Planned', items: visibleItems(project.planned), dot: 'border-2 border-warm' },
  ].filter((s) => s.items.length > 0);
  const moreShots = project.screenshots.slice(1);

  return (
    <article className="container-page pb-20 pt-8 md:pt-12">
      <Link to="/#projects" className="back-link">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        All projects
      </Link>

      <header className="mt-6 grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-5">
          <h1 className="font-display text-display font-semibold text-textc">{project.title}</h1>
          <p className="mt-3 text-lead text-warm">{project.tagline}</p>
          <p className="mt-5 text-body text-textc">{project.shortDescription}</p>
          <p className="mt-4 text-body text-muted">
            {project.statusLabel}
            {project.credit ? `. ${project.credit}` : '.'}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <ProjectLinks project={project} primary />
          </div>
        </div>
        <div className="lg:col-span-7">
          <ProjectVisual project={project} eager />
        </div>
      </header>

      {project.highlights && project.highlights.length > 0 && (
        <dl className="mt-12 grid gap-6 border-y border-borderc py-8 sm:grid-cols-3">
          {project.highlights.map((h) => (
            <div key={h.label} className="flex flex-col">
              <dt className="order-2 mt-1 text-[15px] text-muted">{h.label}</dt>
              <dd className="font-display text-h3 font-semibold text-textc">{h.value}</dd>
            </div>
          ))}
        </dl>
      )}

      <section aria-labelledby="stage" className="mt-14">
        <h2 id="stage" className="font-display text-h2-sm font-semibold text-textc">Where it stands</h2>
        <div className="mt-6 grid gap-8 md:grid-cols-3">
          {stages.map((s) => (
            <div key={s.label} className="border-t-2 border-borderc pt-4">
              <h3 className="flex items-center gap-2.5 font-sans text-body font-semibold text-textc">
                <span aria-hidden="true" className={cn('h-2.5 w-2.5 rounded-full', s.dot)} />
                {s.label}
              </h3>
              <ul className="mt-3 space-y-2 text-[15px] leading-relaxed text-muted">
                {s.items.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-16 grid items-start gap-14 lg:grid-cols-12">
        <div className="space-y-10 lg:col-span-7">
          {story.map((s) => (
            <section key={s.heading}>
              <h2 className="font-display text-h3 font-semibold text-textc">{s.heading}</h2>
              <p className="mt-2 max-w-[66ch] text-body text-textc/90">{s.body}</p>
            </section>
          ))}
          {decisions.length > 0 && (
            <section>
              <h2 className="mb-4 font-display text-h3 font-semibold text-textc">Decisions that shaped it</h2>
              <List items={decisions} />
            </section>
          )}
          {limitations.length > 0 && (
            <section>
              <h2 className="mb-4 font-display text-h3 font-semibold text-textc">What it cannot do yet</h2>
              <List items={limitations} />
            </section>
          )}
          {isFilled(project.whatLearned) && (
            <section>
              <h2 className="font-display text-h3 font-semibold text-textc">What I learned</h2>
              <p className="mt-2 max-w-[66ch] text-body text-textc/90">{project.whatLearned}</p>
            </section>
          )}
        </div>

        <aside className="space-y-12 lg:sticky lg:top-24 lg:col-span-5">
          {project.architecture && project.architecture.length > 0 && (
            <section>
              <h2 className="mb-4 font-display text-h3 font-semibold text-textc">How it works</h2>
              <InteractiveArchitecture nodes={project.architecture} note={project.architectureNote} />
            </section>
          )}
          {project.technologies.length > 0 && (
            <section>
              <h2 className="font-display text-h3 font-semibold text-textc">Built with</h2>
              <p className="mt-2 text-body text-muted">{project.technologies.join(', ')}</p>
            </section>
          )}
        </aside>
      </div>

      {moreShots.length > 0 && (
        <section aria-labelledby="shots" className="mt-16">
          <h2 id="shots" className="font-display text-h2-sm font-semibold text-textc">Screens</h2>
          <div className={cn('mt-6 grid items-start gap-8', moreShots.length > 1 && 'md:grid-cols-2')}>
            {moreShots.map((s) => (
              <figure key={s.src} className="max-w-[860px]">
                <img src={s.src} alt={s.caption} width={s.width} height={s.height} loading="lazy" decoding="async" className="h-auto w-full rounded-card border border-borderc" />
                <figcaption className="mt-3 text-small text-muted">{s.caption}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {next && (
        <Link to={`/projects/${next.slug}`} className="group mt-20 flex items-center justify-between gap-6 border-t border-borderc pt-8">
          <span>
            <span className="block text-[15px] text-muted">Next project</span>
            <span className="font-display text-h2-sm font-semibold text-textc transition-colors group-hover:text-accent">{next.title}</span>
          </span>
          <ArrowRight className="h-7 w-7 shrink-0 text-warm transition-transform group-hover:translate-x-1.5" aria-hidden="true" />
        </Link>
      )}
    </article>
  );
}
