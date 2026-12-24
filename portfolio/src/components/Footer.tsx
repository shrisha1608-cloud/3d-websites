import { ArrowUp } from 'lucide-react';
import { FULL_NAME } from '../data/profile';

export function Footer() {
  const scrollToTop = () => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
  };

  return (
    <footer className="relative z-10 border-t border-borderc bg-bg">
      <div className="container-page flex items-center justify-between gap-4 py-6">
        <p className="text-small text-muted">© {new Date().getFullYear()} {FULL_NAME}</p>
        <button type="button" onClick={scrollToTop} className="btn btn-ghost btn-sm shrink-0">
          Back to top
          <ArrowUp className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </footer>
  );
}
