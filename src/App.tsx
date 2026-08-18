import React, { useState, useEffect } from 'react';
import { Scene } from './components/Scene';
import { Navigation } from './components/Navigation';
import { OverlayUI } from './components/OverlayUI';
import { ProjectModal } from './components/ProjectModal';
import { portfolioData } from './data/portfolioData';
type Project = typeof portfolioData.projects[number];

export const App: React.FC = () => {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeProject, setActiveProject] = useState<Project | null>(null);

  // 1. Passive scroll progress listener
  useEffect(() => {
    const handleScroll = () => {
      const totalScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (totalScroll > 0) {
        setScrollProgress(window.scrollY / totalScroll);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // 2. Keyboard driving controls (ArrowUp/W to drive forward, ArrowDown/S to drive backward)
  useEffect(() => {
    let targetScroll = window.scrollY;
    const activeKeys = new Set<string>();

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't drive if a modal is open or the user is typing in form/input fields
      const activeEl = document.activeElement;
      if (activeProject || (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA'))) {
        return;
      }
      
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        activeKeys.add('up');
        e.preventDefault();
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        activeKeys.add('down');
        e.preventDefault();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        activeKeys.delete('up');
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        activeKeys.delete('down');
      }
    };

    // Synchronize manual mousewheel/trackpad scroll gestures with the keyboard target
    const handleScrollSync = () => {
      targetScroll = window.scrollY;
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    window.addEventListener('keyup', handleKeyUp, { passive: true });
    window.addEventListener('scroll', handleScrollSync, { passive: true });

    let animationFrameId: number;
    const updateScroll = () => {
      const totalScroll = document.documentElement.scrollHeight - window.innerHeight;
      
      if (activeKeys.has('up')) {
        targetScroll = Math.min(totalScroll, targetScroll + 15);
      } else if (activeKeys.has('down')) {
        targetScroll = Math.max(0, targetScroll - 15);
      }

      // Smoothly interpolate current scroll position towards the target scroll position
      const diff = targetScroll - window.scrollY;
      if (Math.abs(diff) > 0.5) {
        window.scrollTo(0, window.scrollY + diff * 0.12);
      }

      animationFrameId = requestAnimationFrame(updateScroll);
    };

    animationFrameId = requestAnimationFrame(updateScroll);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('scroll', handleScrollSync);
      cancelAnimationFrame(animationFrameId);
    };
  }, [activeProject]);

  return (
    <div className="relative w-full bg-transparent min-h-[500vh]">
      <Navigation />
      
      <div className="fixed inset-0 w-screen h-screen z-0">
        <Scene 
          scrollProgress={scrollProgress} 
          onSelectProject={(proj) => setActiveProject(proj)} 
        />
      </div>

      <OverlayUI scrollProgress={scrollProgress} />

      <ProjectModal 
        project={activeProject} 
        onClose={() => setActiveProject(null)} 
      />
    </div>
  );
};

export default App;
