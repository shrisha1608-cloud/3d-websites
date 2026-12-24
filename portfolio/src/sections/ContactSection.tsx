import { Copy, FileText, Github, Linkedin, Mail } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { links } from '../data/links';
import { IS_DEV, isFilled } from '../utils/devOnly';

interface ContactSectionProps {
  onToast: (msg: string) => void;
}

/** The end of the path. The sky here is the other half of the day: dusk visitors arrive at dawn. */
export function ContactSection({ onToast }: ContactSectionProps) {
  const { theme } = useTheme();
  const arrival = theme === 'dark' ? 'light' : 'dark';
  const hasResume = isFilled(links.resume);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(links.email);
      onToast('Email address copied');
    } catch {
      onToast(`Copy did not work. The address is ${links.email}`);
    }
  };

  return (
    <section id="contact" aria-label="Contact" className={`${arrival} contact relative isolate overflow-hidden text-textc`}>
      <picture aria-hidden="true">
        <source media="(max-width: 767px), (max-aspect-ratio: 1/1)" srcSet={`/hero/${arrival}-phone.webp`} width={780} height={1500} />
        <img
          src={`/hero/${arrival}-desktop.webp`}
          alt=""
          width={1920}
          height={1080}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 -z-20 h-full w-full object-cover object-[70%_70%] max-md:object-bottom portrait:object-bottom"
        />
      </picture>
      <div aria-hidden="true" className="contact-shade absolute inset-0 -z-10" />

      <div className="container-page flex min-h-[640px] flex-col justify-center py-20 max-md:min-h-[820px] max-md:justify-start max-md:pb-[330px] md:min-h-[78svh] portrait:justify-start portrait:pb-[36svh]">
        <div className="path-stop relative max-w-[560px]">
          <h2 className="font-display text-h2 font-semibold">Let&apos;s build something people can trust.</h2>
          <p className="mt-4 max-w-[46ch] text-body md:text-lead">
            I am open to internships, research conversations and people who like building with AI. Email is the
            quickest way to reach me.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a href={`mailto:${links.email}`} className="btn btn-primary text-body">
              <Mail className="h-[18px] w-[18px]" aria-hidden="true" />
              {links.email}
            </a>
            <button type="button" onClick={copyEmail} className="btn btn-ghost">
              <Copy className="h-4 w-4" aria-hidden="true" />
              Copy
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            {hasResume && (
              <a href={links.resume} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
                <FileText className="h-4 w-4" aria-hidden="true" />
                Resume
              </a>
            )}
            <a href={links.linkedin} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
              <Linkedin className="h-4 w-4" aria-hidden="true" />
              LinkedIn
            </a>
            <a href={links.github} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
              <Github className="h-4 w-4" aria-hidden="true" />
              GitHub
            </a>
          </div>
          {IS_DEV && !hasResume && (
            <p className="mt-4 text-small text-warm">[TODO] To add: resume file in src/data/links.ts</p>
          )}
        </div>
      </div>
    </section>
  );
}
