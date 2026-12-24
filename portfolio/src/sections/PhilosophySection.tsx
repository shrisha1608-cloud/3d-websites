import { motion, useReducedMotion } from 'framer-motion';
import { profile } from '../data/profile';
import { StopHeading } from '../components/Path';

export function PhilosophySection() {
  const prefersReduced = Boolean(useReducedMotion());
  const { title, body, stages } = profile.philosophy;

  return (
    <section id="philosophy" aria-label="Learning Philosophy" className="section-pad relative pt-0">
      <div className="container-page">
        <StopHeading title={title}>{body}</StopHeading>

        <div className="relative mt-10 md:mt-14">
          {/* Subtle animated connector line across the three stages on desktop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[16.66%] right-[16.66%] top-[19px] hidden h-px bg-borderc md:block"
          >
            <motion.div
              initial={prefersReduced ? false : { scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: prefersReduced ? 0 : 0.9, ease: [0.22, 1, 0.36, 1] }}
              className="h-full w-full origin-left"
              style={{
                background: 'linear-gradient(90deg, var(--accent) 0%, var(--accent) 55%, var(--warm) 100%)',
              }}
            />
          </div>

          <ol className="grid gap-8 md:grid-cols-3 md:gap-10">
            {stages.map((stage, i) => (
              <motion.li
                key={stage.number}
                initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{
                  duration: prefersReduced ? 0 : 0.45,
                  delay: prefersReduced ? 0 : i * 0.14,
                }}
                className="relative flex flex-col items-start md:items-center md:text-center"
              >
                <span className="relative z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-accent/50 bg-bg-elevated font-mono text-[12px] font-medium tracking-wider text-accent">
                  {stage.number}
                </span>
                <h3 className="mt-5 font-display text-[24px] font-semibold uppercase tracking-[0.04em] text-textc">
                  {stage.title}
                </h3>
                <p className="mt-2.5 max-w-[30ch] text-[15px] leading-relaxed text-muted">
                  {stage.description}
                </p>
              </motion.li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
