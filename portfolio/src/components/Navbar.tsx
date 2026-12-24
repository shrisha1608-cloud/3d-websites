import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { FULL_NAME } from '../data/profile';
import { cn } from '../utils/cn';

const NAV_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'journey', label: 'Journey' },
  { id: 'exploring', label: 'Exploring' },
  { id: 'projects', label: 'Projects' },
  { id: 'skills', label: 'Skills' },
  { id: 'experience', label: 'Experience' },
  { id: 'contact', label: 'Contact' },
];

export function Navbar() {
  const { theme, toggleTheme } = useTheme();
  const [activeId, setActiveId] = useState('home');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (location.pathname !== '/') {
      if (location.pathname.startsWith('/projects/')) setActiveId('projects');
      return;
    }

    const sections = NAV_LINKS.map((l) => document.getElementById(l.id)).filter(
      (el): el is HTMLElement => Boolean(el)
    );
    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((e) => e.isIntersecting);
        if (hit?.target.id) {
          setActiveId(hit.target.id);
        }
      },
      { rootMargin: '-45% 0px -50% 0px', threshold: 0 }
    );

    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [location.pathname]);

  const handleNavClick = (id: string) => {
    setMobileOpen(false);
    if (location.pathname !== '/') {
      navigate(`/#${id}`);
      return;
    }
    const target = document.getElementById(id);
    if (target) {
      // Long trips would run through the whole pinned Journey, so only short ones are animated.
      const far = Math.abs(target.getBoundingClientRect().top) > window.innerHeight * 1.5;
      target.scrollIntoView({
        behavior: far ? ('instant' as ScrollBehavior) : 'smooth',
        block: 'start',
      });
    }
  };

  return (
    <header
      className={cn(
        'sticky top-0 z-50 w-full transition-colors duration-300',
        scrolled ? 'border-b border-borderc' : 'border-b border-transparent'
      )}
      style={{
        backgroundColor: 'var(--nav-bg)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
      }}
    >
      <nav
        aria-label="Primary navigation"
        className="container-page flex h-16 items-center justify-between"
      >
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="group flex items-center gap-2 min-h-[44px] text-left font-display text-[18px] font-semibold text-textc"
        >
          <span className="truncate max-w-[230px] sm:max-w-none">{FULL_NAME}</span>
        </button>

        {/* Desktop links */}
        <ul className="hidden lg:flex items-center gap-2">
          {NAV_LINKS.map((link) => {
            const active = activeId === link.id;
            return (
              <li key={link.id}>
                <button
                  type="button"
                  onClick={() => handleNavClick(link.id)}
                  className={cn(
                    'relative px-3 py-2 text-[15px] font-medium rounded-full transition-colors duration-200',
                    active ? 'text-textc' : 'text-muted hover:text-textc'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                      className="absolute inset-0 -z-10 rounded-full bg-surface-strong border border-borderc"
                    />
                  )}
                  {link.label}
                </button>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-borderc bg-surface text-textc transition-colors hover:border-accent/60 hover:text-accent"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex lg:hidden h-11 w-11 items-center justify-center rounded-full border border-borderc bg-surface text-textc transition-colors hover:border-accent/60"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </nav>

      {/* Thin scroll-progress bar */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX }}
        className="h-[2px] w-full origin-left bg-gradient-to-r from-accent-strong via-accent to-warm"
      />

      {/* Mobile slide-down menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="absolute inset-x-0 top-full overflow-hidden border-b border-borderc shadow-soft lg:hidden"
            style={{ backgroundColor: 'var(--bg-elevated)' }}
          >
            <ul className="flex flex-col gap-1 px-4 py-3">
              {NAV_LINKS.map((link) => {
                const active = activeId === link.id;
                return (
                  <li key={link.id}>
                    <button
                      type="button"
                      onClick={() => handleNavClick(link.id)}
                      className={cn(
                        'w-full text-left px-4 py-3 rounded-xl text-body font-medium transition-colors',
                        active
                          ? 'bg-surface-strong text-accent border border-borderc'
                          : 'text-muted hover:text-textc hover:bg-surface'
                      )}
                    >
                      {link.label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
