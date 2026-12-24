import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export function NotFoundPage() {
  return (
    <section className="container-page flex min-h-[70svh] flex-col items-start justify-center py-20">
      <h1 className="font-display text-display font-semibold text-textc">This path ends here.</h1>
      <p className="mt-4 max-w-[46ch] text-lead text-muted">The page you followed does not exist, or it has moved.</p>
      <Link to="/" className="btn btn-primary mt-8">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Home
      </Link>
    </section>
  );
}
