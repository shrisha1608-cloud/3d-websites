import { useEffect, useRef } from 'react';
import { ArrowDown, ArrowRight, FileText, Github, Linkedin, Mail } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { profile } from '../data/profile';
import { links } from '../data/links';
import { isFilled } from '../utils/devOnly';

/** Pixels the picture may drift with the pointer */
const DRIFT = 14;

/**
 * The first screen. The picture is a still of the real Journey world, so Home
 * shows where the scroll leads without loading any 3D.
 */
export function HeroSection() {
  const { theme } = useTheme();
  const scene = useRef<HTMLDivElement>(null);

  // The world leans a little towards the pointer. Skipped on touch and with reduced motion.
  useEffect(() => {
    const el = scene.current;
    if (!el || !window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      if (frame || window.scrollY > window.innerHeight) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        el.style.setProperty('--dx', `${(0.5 - e.clientX / window.innerWidth) * 2 * DRIFT}px`);
        el.style.setProperty('--dy', `${(0.5 - e.clientY / window.innerHeight) * DRIFT}px`);
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById(id)?.scrollIntoView({ behavior: still || id !== 'journey' ? ('instant' as ScrollBehavior) : 'smooth' });
  };

  return (
    <section id="home" aria-label="Introduction" className="hero relative isolate overflow-hidden">
      <div ref={scene} aria-hidden="true" className="hero-scene absolute inset-0 -z-10">
        <picture>
          <source media="(max-width: 767px), (max-aspect-ratio: 1/1)" srcSet={`/hero/${theme}-phone.webp`} width={780} height={1500} />
          <img
            src={`/hero/${theme}-desktop.webp`}
            alt=""
            width={1920}
            height={1080}
            decoding="async"
            className="hero-picture"
          />
        </picture>
        <div className="hero-mist" />
      </div>
      <div aria-hidden="true" className="hero-shade absolute inset-0 -z-10" />

      <div className="container-page flex min-h-[calc(100svh-67px)] flex-col justify-between gap-6 py-6 sm:py-8 lg:py-9">
        <div className="flex flex-1 flex-col justify-center portrait:justify-start">
          <div className="max-w-[580px] xl:max-w-[630px]">
            {isFilled(profile.photo) && (
              <img
                src={profile.photo}
                alt={`Portrait of ${profile.fullName}`}
                width={76}
                height={76}
                className="mb-4 h-[76px] w-[76px] rounded-full border-2 border-warm object-cover object-top"
              />
            )}

            <h1 className="font-display font-semibold uppercase leading-[1.06] tracking-[0.03em] text-textc" style={{ fontSize: 'clamp(30px, 3.6vw, 52px)' }}>
              {profile.fullName}
            </h1>

            <p className="mt-2.5 font-display text-[20px] font-medium tracking-[-0.01em] text-accent sm:mt-3 sm:text-[24px]">
              {profile.headline}
            </p>

            <p className="mt-2 max-w-[50ch] text-[15px] font-medium leading-snug text-textc/90 sm:text-[17px]">
              {profile.subheadline}
            </p>

            <div className="mt-3.5 max-w-[54ch] space-y-1.5 border-l-2 border-accent/50 pl-3.5">
              <p className="text-[13px] font-semibold tracking-[0.01em] text-textc/90 sm:text-[14px]">
                {profile.role}
              </p>
              <p className="text-[13.5px] leading-relaxed text-textc/78 sm:text-[14.5px]">
                {profile.tagline}
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:mt-6">
              <a href="#projects" onClick={go('projects')} className="btn btn-primary btn-sm sm:px-5 sm:py-2.5 sm:text-sm">
                View projects
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a href="#exploring" onClick={go('exploring')} className="btn btn-ghost btn-sm sm:px-5 sm:py-2.5 sm:text-sm">
                Currently exploring
              </a>
              {isFilled(links.resume) && (
                <a href={links.resume} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm sm:px-4 sm:py-2.5 sm:text-sm">
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  Resume
                </a>
              )}
              <a href={`mailto:${links.email}`} className="btn btn-ghost btn-sm sm:px-4 sm:py-2.5 sm:text-sm">
                <Mail className="h-4 w-4" aria-hidden="true" />
                Email me
              </a>
              <a href={links.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn profile" className="btn btn-ghost btn-icon !h-10 !w-10">
                <Linkedin className="h-[17px] w-[17px]" aria-hidden="true" />
              </a>
              <a href={links.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub profile" className="btn btn-ghost btn-icon !h-10 !w-10">
                <Github className="h-[17px] w-[17px]" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* On phones this gap leaves the islands in view. */}
        <div aria-hidden="true" className="hidden h-[34svh] min-h-[210px] max-md:block portrait:block" />

        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <dl className="grid gap-x-8 gap-y-2.5 sm:grid-cols-3">
            {profile.facts.map((f) => (
              <div key={f.value} className="flex flex-col">
                <dt className="order-2 text-[12px] text-textc/75 sm:text-[13px]">{f.label}</dt>
                <dd className="font-display text-[18px] font-semibold leading-tight text-textc sm:text-[20px]">{f.value}</dd>
              </div>
            ))}
          </dl>
          <a href="#journey" onClick={go('journey')} className="btn btn-ghost btn-sm shrink-0 self-start whitespace-nowrap sm:px-5 sm:py-2.5 sm:text-sm md:self-auto">
            Travel the journey
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
