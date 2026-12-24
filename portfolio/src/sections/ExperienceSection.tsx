import { ExternalLink } from 'lucide-react';
import { StopHeading } from '../components/Path';
import { experienceItems } from '../data/experience';
import { internshipData } from '../data/internship';
import { isFilled, visibleItems } from '../utils/devOnly';

export function ExperienceSection() {
  const leadership = experienceItems.filter((i) => i.group === 'leadership');

  return (
    <section id="experience" aria-label="Experience and leadership" className="section-pad relative">
      <div className="container-page">
        <StopHeading title="Six months inside a working team">{internshipData.summary}</StopHeading>

        <article aria-labelledby="internship" className="card overflow-hidden">
          <header className="grid gap-6 border-b border-borderc p-6 md:grid-cols-[1fr_auto] md:items-end md:p-9">
            <div>
              <h3 id="internship" className="font-display text-h2-sm font-semibold text-textc">{internshipData.role}</h3>
              <p className="mt-1 text-lead text-warm">
                <a href={internshipData.companyUrl} target="_blank" rel="noopener noreferrer" className="underline decoration-warm/40 underline-offset-4 transition-colors hover:decoration-warm">
                  {internshipData.company}
                </a>
              </p>
            </div>
            <p className="text-body text-muted md:text-right">
              <span className="block font-display text-h3 font-semibold text-textc">{internshipData.duration}</span>
              {internshipData.started}
            </p>
          </header>

          <div className="grid divide-y divide-borderc lg:grid-cols-3 lg:divide-x lg:divide-y-0">
            {internshipData.roles.map((role) => (
              <section key={role.id} aria-label={role.label} className="flex flex-col p-6 md:p-9">
                <h4 className="text-body font-semibold text-textc">{role.id === 'ai-intern' ? 'AI applications' : role.label}</h4>
                <p className="text-small text-warm">{role.duration}</p>
                <ul className="mt-4 space-y-3 text-body text-textc/90">
                  {visibleItems(role.bullets).map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
                <p className="mt-4 text-small text-muted">{role.stack.join(', ')}</p>
                {isFilled(role.liveUrl) && (
                  <p className="mt-5">
                    <a href={role.liveUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      {role.liveLabel}
                    </a>
                  </p>
                )}
              </section>
            ))}
          </div>

          <div className="border-t border-borderc bg-surface p-6 md:px-9">
            <p className="text-body text-muted">
              <span className="font-semibold text-textc">What I took from it: </span>
              {internshipData.takeaways.map((t, i) => (i ? t.charAt(0).toLowerCase() + t.slice(1) : t)).join(', ')}.
            </p>
            {visibleItems(internshipData.todo).map((t) => (
              <p key={t} className="mt-2 text-small text-warm">{t}</p>
            ))}
          </div>
        </article>

        <h3 className="mt-16 font-display text-h2-sm font-semibold text-textc">Leading and learning with others</h3>
        <ul className="mt-6 border-t border-borderc">
          {leadership.map((item) => (
            <li key={item.id} className="grid gap-x-14 gap-y-1 border-b border-borderc py-6 md:grid-cols-12">
              <div className="md:col-span-5">
                <h4 className="text-body font-semibold text-textc">{item.title}</h4>
                <p className="text-[15px] text-muted">{item.organization}</p>
              </div>
              <p className="text-body text-textc/90 md:col-span-5">{item.summary}</p>
              <p className="text-[15px] font-medium text-warm md:col-span-2 md:text-right">{item.period}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
