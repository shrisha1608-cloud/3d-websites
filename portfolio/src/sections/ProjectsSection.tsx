import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Mountain, Sparkles } from 'lucide-react';
import { experiments, projects, type ProjectItem } from '../data/projects';
import { HeroAskBar } from '../components/HeroAskBar';
import { StopHeading } from '../components/Path';
import { ProjectLinks } from '../components/ProjectLinks';
import { ProjectVisual } from '../components/ProjectVisual';
import { isFilled } from '../utils/devOnly';
import { cn } from '../utils/cn';

function ProjectRow({ project, flip }: { project: ProjectItem; flip: boolean }) {
  const status = [
    { label: 'Working now', text: project.now, dot: 'bg-accent' },
    { label: 'Next', text: project.next, dot: 'border-2 border-warm' },
  ].filter((s) => isFilled(s.text));

  return (
    <article aria-labelledby={`project-${project.slug}`} className="grid items-center gap-8 lg:grid-cols-12 lg:gap-14">
      <div className={cn('lg:col-span-7', flip && 'lg:order-2')}>
        <ProjectVisual project={project} />
      </div>
      <div className="lg:col-span-5">
        <h3 id={`project-${project.slug}`} className="font-display text-h2-sm font-semibold text-textc">
          {project.title}
        </h3>
        <p className="mt-1 text-lead text-warm">{project.tagline}</p>
        <p className="mt-5 text-body text-textc">{project.problem}</p>
        <p className="mt-3 text-body text-muted">{project.solution}</p>
        {project.credit && <p className="mt-3 text-body text-textc">{project.credit}</p>}

        <dl className="mt-5 space-y-2.5 border-t border-borderc pt-5">
          {status.map((s) => (
            <div key={s.label} className="relative pl-[22px] text-[15px] leading-relaxed">
              <dt className="inline font-semibold text-textc">
                <span aria-hidden="true" className={cn('absolute left-0 top-[7px] h-2.5 w-2.5 rounded-full', s.dot)} />
                {s.label}:{' '}
              </dt>
              <dd className="inline text-muted">{s.text}</dd>
            </div>
          ))}
        </dl>
        {project.technologies.length > 0 && (
          <p className="mt-4 text-small text-muted">
            <span className="sr-only">Technologies: </span>
            {project.technologies.slice(0, 7).join(', ')}
          </p>
        )}

        <div className="mt-6 flex flex-wrap gap-2.5">
          <Link to={`/projects/${project.slug}`} className="btn btn-primary btn-sm group">
            Read the story
            <span className="sr-only"> of {project.title}</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
          <ProjectLinks project={project} />
        </div>
      </div>
    </article>
  );
}

export function ProjectsSection() {
  return (
    <section id="projects" aria-label="Projects" className="section-pad relative">
      <div className="container-page">
        <StopHeading title="Real problems, built step by step">
          Five projects at different stages — including my Smart India Hackathon build. Each one says what works today and what comes next.
        </StopHeading>

        <div className="space-y-20 md:space-y-28">
          {projects.map((p, i) => (
            <ProjectRow key={p.slug} project={p} flip={i % 2 === 1} />
          ))}
        </div>

        {/* Interactive 3D Journey showcase */}
        <article
          aria-labelledby="project-3d-journey"
          className="card mt-20 overflow-hidden border-accent/30 p-6 sm:p-8 md:mt-28 lg:grid lg:grid-cols-12 lg:items-center lg:gap-10"
        >
          <div className="lg:col-span-5">
            <p className="inline-flex items-center gap-2 rounded-full border border-accent/35 bg-accent/10 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.12em] text-accent">
              <Mountain className="h-3.5 w-3.5" aria-hidden="true" />
              Interactive 3D Experience
            </p>
            <h3 id="project-3d-journey" className="mt-4 font-display text-h2-sm font-semibold text-textc">
              The 3D Floating-Island Journey
            </h3>
            <p className="mt-3 text-body text-muted">
              My own interactive 3D world built with React Three Fiber and Three.js — seven custom islands
              (Origin, Foundation, Creator, Experience, AI Lab, Challenges, and Present) connected by
              bridges, height fog, dynamic lighting, and scroll-driven camera travel.
            </p>
            <p className="mt-3 text-small text-muted">
              React Three Fiber, Three.js, GLSL Shaders, Procedural Textures, Post-processing
            </p>
            <div className="mt-6">
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('open-3d-journey'))}
                onMouseEnter={() => void import('../components/journey/world/JourneyWorld')}
                className="btn btn-primary btn-sm group"
              >
                Launch 3D Journey
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="mt-6 lg:col-span-7 lg:mt-0">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('open-3d-journey'))}
              onMouseEnter={() => void import('../components/journey/world/JourneyWorld')}
              aria-label="Launch the interactive 3D floating-island journey"
              className="group relative block w-full overflow-hidden rounded-xl border border-borderc focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <img
                src="/hero/dark-desktop.webp"
                alt="Preview of the seven custom-built 3D floating islands at dusk"
                width={1920}
                height={1080}
                loading="lazy"
                decoding="async"
                className="block h-auto w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-bg/70 via-transparent to-transparent"
              />
              <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-bg/85 px-3 py-1 text-[12px] font-medium text-accent backdrop-blur-sm">
                <Mountain className="h-3.5 w-3.5" aria-hidden="true" />
                Click to enter 3D world
              </span>
            </button>
          </div>
        </article>

        <div id="experiments" className="mt-16 border-t border-borderc pt-12 md:mt-20">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.14em] text-accent">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                3D Websites
              </p>
              <h3 className="mt-2 font-display text-h3 font-semibold text-textc">
                Interactive WebGL &amp; Three.js Experiments
              </h3>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {experiments
              .filter((e) => isFilled(e.description))
              .map((e) => (
                <article key={e.id} className="card flex flex-col overflow-hidden transition-colors hover:border-accent/40">
                  {e.preview && (
                    <a
                      href={e.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${e.title}`}
                      className="group block overflow-hidden border-b border-borderc"
                    >
                      <img
                        src={e.preview}
                        alt={`${e.title} preview`}
                        width={1440}
                        height={810}
                        loading="lazy"
                        decoding="async"
                        className="block aspect-video w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </a>
                  )}
                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-muted">{e.subtitle}</p>
                      <h4 className="mt-1.5 font-display text-[22px] font-semibold text-textc">{e.title}</h4>
                      <p className="mt-2 text-[15px] leading-relaxed text-muted">{e.description}</p>
                      <p className="mt-3 text-small text-muted">{e.tags.join(', ')}</p>
                    </div>
                    {(e.liveUrl || e.githubUrl) && (
                      <div className="mt-5 flex flex-wrap gap-2.5">
                        {e.liveUrl && (
                          <a
                            href={e.liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-ghost btn-sm group"
                          >
                            Open 3D Site
                            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                          </a>
                        )}
                        {e.githubUrl && (
                          <a
                            href={e.githubUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-ghost btn-sm"
                          >
                            GitHub
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              ))}
          </div>

          <div className="mt-14 max-w-2xl">
            <h3 className="mb-4 font-display text-h3 font-semibold text-textc">Looking for something specific?</h3>
            <HeroAskBar />
          </div>
        </div>
      </div>
    </section>
  );
}
