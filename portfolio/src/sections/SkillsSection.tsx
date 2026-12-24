import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { StopHeading } from '../components/Path';
import { profile } from '../data/profile';
import { skillGroups, type SkillArea, type SkillReceipt } from '../data/skills';
import { cn } from '../utils/cn';

interface Proof {
  name: string;
  href: string;
  skills: (SkillReceipt & { area: SkillArea })[];
}

/** The same skills, grouped by the work that proves them. */
const proofs: Proof[] = skillGroups
  .flatMap((g) => g.items.map((item) => ({ ...item, area: g.category })))
  .reduce<Proof[]>((all, skill) => {
    const found = all.find((p) => p.name === skill.proof);
    if (found) found.skills.push(skill);
    else all.push({ name: skill.proof, href: skill.href, skills: [skill] });
    return all;
  }, []);

export function SkillsSection() {
  const [area, setArea] = useState<SkillArea | null>(null);
  const count = area ? (skillGroups.find((g) => g.category === area)?.items.length ?? 0) : 0;

  return (
    <section id="skills" aria-label="Skills" className="section-pad relative">
      <div className="container-page">
        <StopHeading title="Skills, with the work that proves them">
          Pick an area to see where it was used, or follow a project to check it.
        </StopHeading>

        <div role="group" aria-label="Highlight an area" className="mb-8 flex flex-wrap gap-2.5">
          {skillGroups.map((g) => (
            <button
              key={g.category}
              type="button"
              aria-pressed={area === g.category}
              onClick={() => setArea(area === g.category ? null : g.category)}
              className={cn('btn btn-sm', area === g.category ? 'btn-primary' : 'btn-ghost')}
            >
              {g.category}
            </button>
          ))}
        </div>
        <p className="sr-only" aria-live="polite">
          {area ? `${count} skills highlighted in ${area}` : ''}
        </p>

        <div className="border-t border-borderc">
          {proofs.map((p) => {
            const label = (
              <>
                {p.name}
                <ArrowRight className="h-5 w-5 text-warm transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </>
            );
            const linkClass =
              'group inline-flex min-h-[44px] items-center gap-2.5 font-display text-h3 font-semibold text-textc transition-colors hover:text-accent';
            return (
              <div key={p.name} className="grid gap-x-14 gap-y-3 border-b border-borderc py-7 lg:grid-cols-12">
                <h3 className="lg:col-span-3">
                  {p.href.startsWith('/projects/') ? (
                    <Link to={p.href} className={linkClass}>{label}</Link>
                  ) : (
                    <a href={p.href.replace('/#', '#')} className={linkClass}>{label}</a>
                  )}
                </h3>
                <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:col-span-9 lg:grid-cols-3">
                  {p.skills.map((s) => (
                    <li
                      key={s.skill}
                      className={cn(
                        'border-l-2 pl-3.5 transition-[opacity,border-color] duration-300',
                        area === s.area ? 'border-warm' : 'border-transparent',
                        area && area !== s.area && 'opacity-40'
                      )}
                    >
                      <span className="block text-body font-semibold leading-snug text-textc">{s.skill}</span>
                      {s.how && <span className="mt-0.5 block text-[15px] leading-snug text-muted">{s.how}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        <p className="mt-8 max-w-[70ch] text-body text-muted">
          <span className="font-semibold text-textc">Learning now: </span>
          {profile.exploring
            .filter((e) => e.status === 'active')
            .map((e) => e.label)
            .join(', ')}
          .
        </p>
      </div>
    </section>
  );
}
