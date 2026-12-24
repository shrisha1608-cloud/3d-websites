import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { GraphProvider } from '../context/GraphContext';
import { Path } from '../components/Path';
import { HeroSection } from '../sections/HeroSection';
import { JourneySection } from '../sections/JourneySection';
import { ExploringSection } from '../sections/ExploringSection';
import { PhilosophySection } from '../sections/PhilosophySection';
import { ProjectsSection } from '../sections/ProjectsSection';
import { SkillsSection } from '../sections/SkillsSection';
import { ExperienceSection } from '../sections/ExperienceSection';
import { ContactSection } from '../sections/ContactSection';

interface HomePageProps {
  onToast: (msg: string) => void;
}

export function HomePage({ onToast }: HomePageProps) {
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.slice(1);
      const timer = setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'instant' as ScrollBehavior, block: 'start' });
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [location.hash]);

  return (
    <GraphProvider>
      <div className="relative z-10">
        <HeroSection />
        <JourneySection />
        <Path>
          <ExploringSection />
          <PhilosophySection />
          <ProjectsSection />
          <SkillsSection />
          <ExperienceSection />
        </Path>
        <ContactSection onToast={onToast} />
      </div>
    </GraphProvider>
  );
}
