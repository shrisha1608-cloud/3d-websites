import { ExternalLink, Github } from 'lucide-react';
import type { ProjectItem } from '../data/projects';
import { isFilled } from '../utils/devOnly';

/** Only links that exist are shown. */
export function ProjectLinks({ project, primary }: { project: ProjectItem; primary?: boolean }) {
  return (
    <>
      {isFilled(project.liveUrl) && (
        <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className={primary ? 'btn btn-primary' : 'btn btn-ghost btn-sm'}>
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
          Live demo
          <span className="sr-only"> of {project.title}</span>
        </a>
      )}
      {isFilled(project.githubUrl) && (
        <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className={primary ? 'btn btn-ghost' : 'btn btn-ghost btn-sm'}>
          <Github className="h-4 w-4" aria-hidden="true" />
          Code
          <span className="sr-only"> for {project.title}</span>
        </a>
      )}
    </>
  );
}
