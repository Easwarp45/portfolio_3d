import React, { useState, useEffect } from 'react';
import { Scene } from './components/Scene';
import { Navigation } from './components/Navigation';
import { OverlayUI } from './components/OverlayUI';
import { ProjectModal } from './components/ProjectModal';
import { portfolioData } from './data/portfolioData';
import { SceneErrorBoundary } from './components/SceneErrorBoundary';
import * as THREE from 'three';

type Project = typeof portfolioData.projects[number];

export const App: React.FC = () => {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [webglAvailable, setWebglAvailable] = useState(true);
  const [is404, setIs404] = useState(false);

  // Loading state machine
  const [loadingState, setLoadingState] = useState<'IDLE' | 'LOADING' | 'READY' | 'ERROR'>('IDLE');
  const [assetsLoaded, setAssetsLoaded] = useState(0);
  const [assetsTotal, setAssetsTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [fadeLoader, setFadeLoader] = useState(false);

  // 0. Route matching for 404 page
  useEffect(() => {
    const path = window.location.pathname;
    if (path !== '/' && path !== '/index.html' && path !== '') {
      setIs404(true);
    }
  }, []);

  // 0. WebGL feature capability test
  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const supported = !!(
        window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
      );
      setWebglAvailable(supported);
    } catch (e) {
      setWebglAvailable(false);
    }
  }, []);

  // 1. THREE.DefaultLoadingManager registration
  useEffect(() => {
    if (!webglAvailable) {
      setLoadingState('READY');
      return;
    }

    const manager = THREE.DefaultLoadingManager;

    manager.onStart = (_url, loaded, total) => {
      setLoadingState('LOADING');
      setAssetsLoaded(loaded);
      setAssetsTotal(total);
    };

    manager.onProgress = (_url, loaded, total) => {
      setAssetsLoaded(loaded);
      setAssetsTotal(total);
    };

    manager.onLoad = () => {
      setLoadingState('READY');
    };

    manager.onError = (url) => {
      console.warn(`Optional asset failed to load: ${url}`);
    };

    return () => {
      manager.onStart = () => {};
      manager.onProgress = () => {};
      manager.onLoad = () => {};
      manager.onError = () => {};
    };
  }, [webglAvailable]);

  // 1. Loading safety timeout (15 seconds)
  useEffect(() => {
    if (loadingState === 'LOADING') {
      const timer = setTimeout(() => {
        setLoadingState('ERROR');
      }, 15000);
      return () => clearTimeout(timer);
    }
  }, [loadingState]);

  // 1. Loading screen visual timeout
  useEffect(() => {
    if (loadingState === 'READY') {
      setFadeLoader(true);
      const timer = setTimeout(() => {
        setLoading(false);
      }, 600);
      return () => clearTimeout(timer);
    }
  }, [loadingState]);

  // 2. Passive scroll progress listener
  useEffect(() => {
    if (!webglAvailable) return;
    const handleScroll = () => {
      const totalScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (totalScroll > 0) {
        setScrollProgress(window.scrollY / totalScroll);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [webglAvailable]);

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

  if (is404) {
    return (
      <div className="min-h-screen w-full bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 text-center select-none font-sans">
        <div className="space-y-4 max-w-md border border-slate-800/80 bg-slate-900/60 backdrop-blur-xl p-8 rounded-2xl shadow-2xl">
          <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest font-mono">
            Error Code 404
          </span>
          <h1 className="text-2xl md:text-3xl font-display font-black text-white tracking-tight">
            404 — WRONG TURN
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed font-sans">
            Looks like you've taken the wrong road. Let's get you back on track.
          </p>
          <div className="pt-2">
            <button
              onClick={() => { window.location.replace('/'); }}
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2 focus:ring-offset-slate-950 cursor-pointer min-h-[44px]"
            >
              Back to Start
            </button>
          </div>
        </div>
      </div>
    );
  }

  const progressPercent = loadingState === 'READY'
    ? 100
    : loadingState === 'LOADING' && assetsTotal > 0
      ? Math.round((assetsLoaded / assetsTotal) * 100)
      : 0;

  return (
    <div className={['relative w-full bg-slate-950 text-slate-100 flex flex-col', webglAvailable ? 'min-h-[500vh]' : 'min-h-screen'].join(' ')}>
      <Navigation fallback={!webglAvailable} />
      
      {/* 3D scene wrapped in robust error boundary - mounted only when WebGL is available */}
      {webglAvailable && (
        <div className="fixed inset-0 w-screen h-screen z-0">
          <SceneErrorBoundary fallback={
            <div className="absolute inset-0 bg-slate-950 flex items-center justify-center text-slate-400 font-mono text-xs">
              WebGL is running in software fallback mode.
            </div>
          }>
            <Scene 
              scrollProgress={scrollProgress} 
              onSelectProject={(proj: any) => setActiveProject(proj)} 
              onSceneReady={() => {
                // If we are still idle (no assets ever started loading), transition to ready
                setLoadingState((prev) => (prev === 'IDLE' ? 'READY' : prev));
              }}
            />
          </SceneErrorBoundary>
        </div>
      )}

      <OverlayUI scrollProgress={scrollProgress} fallback={!webglAvailable} onSelectProject={(proj: any) => setActiveProject(proj)} />

      <ProjectModal 
        project={activeProject} 
        onClose={() => setActiveProject(null)} 
      />

      {/* Premium minimal load experience */}
      {loading && (
        <div 
          className={[
            "fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 text-slate-100 transition-opacity duration-500 ease-in-out",
            fadeLoader ? "opacity-0 pointer-events-none" : "opacity-100 pointer-events-auto"
          ].join(' ')}
        >
          <div className="flex flex-col items-center gap-6 max-w-sm w-full px-6 text-center">
            <div className="space-y-1.5">
              <h1 className="text-xl md:text-2xl font-display font-black tracking-[0.2em] text-white">
                EASWARAMURTHY P
              </h1>
              {loadingState === 'ERROR' ? (
                <p className="text-xs font-semibold font-mono tracking-widest text-rose-400">
                  3D experience is taking longer than expected.
                </p>
              ) : (
                <p className="text-xs font-semibold font-mono tracking-widest text-emerald-400">
                  {loadingState === 'IDLE' ? 'Preparing the journey...' : loadingState === 'LOADING' ? 'Loading 3D assets...' : 'Ready!'}
                </p>
              )}
            </div>

            {loadingState === 'ERROR' ? (
              <div className="flex flex-col gap-2 w-full pt-2">
                <button
                  onClick={() => window.location.reload()}
                  className="inline-flex items-center justify-center px-4 py-2 rounded-xl text-xs font-bold bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer min-h-[40px] w-full"
                >
                  Retry
                </button>
                <button
                  onClick={() => {
                    setWebglAvailable(false);
                    setLoadingState('READY');
                  }}
                  className="inline-flex items-center justify-center px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer min-h-[40px] w-full"
                >
                  Continue without 3D
                </button>
              </div>
            ) : (
              <>
                {/* Loading progress bar container */}
                <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-emerald-400 transition-all duration-300 ease-out" 
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono text-slate-500 tracking-wider">
                  {progressPercent}%
                </span>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
