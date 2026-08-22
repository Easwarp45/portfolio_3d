import { useState, useEffect } from 'react';
import { portfolioData } from '../data/portfolioData';

const NAV_ITEMS = [
  { label: 'Start',      t: 0.00 },
  { label: 'Skills',     t: 0.25 },
  { label: 'Projects',   t: 0.50 },
  { label: 'Experience', t: 0.75 },
  { label: 'Contact',    t: 1.00 },
];

// Which nav item is currently active based on scroll progress
function getActiveIdx(p: number): number {
  if (p < 0.20) return 0;
  if (p < 0.44) return 1;
  if (p < 0.68) return 2;
  if (p < 0.90) return 3;
  return 4;
}

export function Navigation({ fallback = false }: { fallback?: boolean } = {}) {
  const [progress, setProgress] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [active2DIdx, setActive2DIdx] = useState(0);
  const dev = portfolioData.developer;

  useEffect(() => {
    if (fallback) return;
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? window.scrollY / max : 0);
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [fallback]);

  useEffect(() => {
    if (!fallback) return;
    const onScroll2D = () => {
      setScrolled(window.scrollY > 20);
      const scrollY = window.scrollY;
      const offsets = NAV_ITEMS.map((item) => {
        const id = item.label === 'Start' ? 'start' : item.label.toLowerCase();
        const el = document.getElementById(id);
        return {
          label: item.label,
          offset: el ? Math.abs(el.offsetTop - scrollY - 120) : Infinity,
        };
      });
      const closest = offsets.reduce((min, cur) => (cur.offset < min.offset ? cur : min), offsets[0]);
      const idx = NAV_ITEMS.findIndex((item) => item.label === closest.label);
      setActive2DIdx(idx >= 0 ? idx : 0);
    };

    window.addEventListener('scroll', onScroll2D, { passive: true });
    onScroll2D();
    return () => window.removeEventListener('scroll', onScroll2D);
  }, [fallback]);

  const jumpTo = (item: typeof NAV_ITEMS[number]) => {
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    if (fallback) {
      const elementId = item.label === 'Start' ? 'start' : item.label.toLowerCase();
      document.getElementById(elementId)?.scrollIntoView({ behavior });
    } else {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max > 0) {
        window.scrollTo({ top: item.t * max, behavior });
      }
    }
  };

  const activeIdx = fallback ? active2DIdx : getActiveIdx(progress);

  return (
    <header
      role="banner"
      className={[
        'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
        scrolled
          ? 'backdrop-blur-lg bg-slate-950/80 border-b border-slate-800/60 shadow-md py-2.5'
          : 'bg-transparent py-4',
      ].join(' ')}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">

        {/* ── Brand ─────────────────────────────────────────────────────── */}
        <button
          onClick={() => jumpTo(NAV_ITEMS[0])}
          aria-label="Go to start"
          className="flex items-center gap-2.5 rounded-lg p-1 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 cursor-pointer"
        >
          {/* Pulsing green status dot */}
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
          </span>
          <div className="text-left">
            <p className="text-sm font-display font-black text-white leading-tight tracking-wide">
              {dev.name}
            </p>
            <p className="hidden sm:block text-[10px] text-slate-400 leading-tight font-sans">
              {dev.role.split('|')[0].trim()}
            </p>
          </div>
        </button>

        {/* ── Section nav ───────────────────────────────────────────────── */}
        <nav
          aria-label="Portfolio sections"
          className="hidden md:flex items-center gap-0.5"
        >
          {NAV_ITEMS.map((item, i) => {
            const isActive = activeIdx === i;
            return (
              <button
                key={item.label}
                onClick={() => jumpTo(item)}
                aria-label={`Navigate to ${item.label}`}
                aria-current={isActive ? 'step' : undefined}
                className={[
                  'px-3 py-1.5 rounded-full font-sans text-[12px] font-semibold tracking-wide transition-all duration-200 cursor-pointer min-h-[36px]',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-1 focus-visible:ring-offset-slate-950',
                  isActive
                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-white/8',
                ].join(' ')}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* ── Right CTAs ────────────────────────────────────────────────── */}
        <div className="flex items-center gap-2">
          <a
            href={dev.resumePdfPath}
            download
            aria-label="Download resume PDF"
            className={[
              'hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-sans text-[12px] font-semibold tracking-wide transition-all duration-200 cursor-pointer min-h-[36px]',
              'border border-emerald-500/60 text-emerald-400 hover:bg-emerald-500/10',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400',
            ].join(' ')}
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Resume
          </a>

          <a
            href={`mailto:${dev.email}`}
            aria-label="Email Easwaramurthy"
            className={[
              'inline-flex items-center px-4 py-1.5 rounded-full font-sans text-[12px] font-bold tracking-wide transition-all duration-200 cursor-pointer min-h-[36px]',
              'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950',
            ].join(' ')}
          >
            Hire Me
          </a>
        </div>
      </div>
    </header>
  );
}
