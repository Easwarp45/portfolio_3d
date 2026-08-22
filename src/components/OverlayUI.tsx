import { useState, useEffect } from 'react';
import { portfolioData } from '../data/portfolioData';

interface OverlayUIProps {
  scrollProgress?: number;
  fallback?: boolean;
  onSelectProject?: (proj: any) => void;
}

// ── Strict non-overlapping HUD windows (4% gap between each) ─────────────────
const WINDOWS = [
  { lo: 0.00, hi: 0.16 },  // 0 – Hero
  { lo: 0.22, hi: 0.38 },  // 1 – Skills    (gap 0.16–0.22)
  { lo: 0.44, hi: 0.66 },  // 2 – Projects  (gap 0.38–0.44)
  { lo: 0.70, hi: 0.88 },  // 3 – Education (gap 0.66–0.70)
  { lo: 0.92, hi: 1.00 },  // 4 – Contact   (gap 0.88–0.92)
];

function activeWin(p: number): number {
  for (let i = 0; i < WINDOWS.length; i++) {
    if (p >= WINDOWS[i].lo && p <= WINDOWS[i].hi) return i;
  }
  return -1;   // in a gap — no panel visible
}

// ── Base panel container ──────────────────────────────────────────────────────
function HUDPanel({
  visible,
  center = false,
  children,
}: {
  visible: boolean;
  center?: boolean;
  children: React.ReactNode;
}) {
  const [hovered, setHovered] = useState(false);

  // Mobile: full-width near bottom; Desktop: bottom-left anchored
  const posClass = center
    ? 'bottom-24 left-4 right-4 md:left-1/2 md:right-auto md:-translate-x-1/2 md:w-[30rem]'
    : 'bottom-24 left-4 md:left-6 md:w-[26rem]';

  const backdropFilterSupported = typeof window !== 'undefined' && window.CSS && window.CSS.supports && 
    (window.CSS.supports('backdrop-filter', 'blur(1px)') || window.CSS.supports('-webkit-backdrop-filter', 'blur(1px)'));

  const cardStyle: React.CSSProperties = {
    backgroundColor: backdropFilterSupported 
      ? (hovered ? 'rgba(5, 15, 20, 0.65)' : 'rgba(5, 15, 20, 0.55)')
      : (hovered ? 'rgba(5, 15, 20, 0.92)' : 'rgba(5, 15, 20, 0.85)'),
    backdropFilter: backdropFilterSupported ? 'blur(18px) saturate(140%)' : 'none',
    WebkitBackdropFilter: backdropFilterSupported ? 'blur(18px) saturate(140%)' : 'none',
    border: hovered ? '1px solid rgba(255, 255, 255, 0.20)' : '1px solid rgba(255, 255, 255, 0.12)',
    boxShadow: hovered 
      ? 'inset 0 1px 0 rgba(255, 255, 255, 0.12), 0 20px 60px rgba(0, 0, 0, 0.40)' 
      : 'inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 20px 60px rgba(0, 0, 0, 0.30)',
    backgroundImage: 'linear-gradient(135deg, rgba(255, 255, 255, 0.06), rgba(255, 255, 255, 0.015))',
    transform: hovered ? 'translateY(-2px)' : 'translateY(0)',
    transition: 'all 300ms cubic-bezier(0.4, 0, 0.2, 1)',
  };

  return (
    <div
      role={visible ? 'region' : undefined}
      aria-live="polite"
      className={[
        // Stack context — sit above canvas but below scrubber (z-20)
        'fixed z-20',
        posClass,
        // Transition
        'transition-all duration-300 ease-in-out',
        visible
          ? 'opacity-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 translate-y-4 pointer-events-none select-none',
      ].join(' ')}
      aria-hidden={!visible}
    >
      {/* Glass card */}
      <div 
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={cardStyle}
        className="rounded-2xl p-5 md:p-6 text-slate-100 max-h-[50vh] overflow-y-auto scrollbar-none"
      >
        {children}
      </div>
    </div>
  );
}

// ── Skill pill badge ──────────────────────────────────────────────────────────
function Badge({ label }: { label: string }) {
  return (
    <span 
      style={{
        backgroundColor: 'rgba(255, 255, 255, 0.04)',
        borderColor: 'rgba(255, 255, 255, 0.08)'
      }}
      className="px-2.5 py-1 text-xs font-mono rounded-lg border text-slate-200 leading-tight whitespace-nowrap"
    >
      {label}
    </span>
  );
}

// ── Action link inside card ───────────────────────────────────────────────────
function CardLink({
  href,
  label,
  external = true,
  download = false,
  variant = 'primary',
}: {
  href: string;
  label: string;
  external?: boolean;
  download?: boolean;
  variant?: 'primary' | 'ghost';
}) {
  const base = [
    'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950',
    'min-h-[44px]',
  ];
  const styles =
    variant === 'primary'
      ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
      : 'bg-slate-800/70 border border-slate-700 text-slate-200 hover:bg-slate-700';

  return (
    <a
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      download={download || undefined}
      aria-label={label}
      className={[...base, styles].join(' ')}
    >
      {label}
    </a>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
export function OverlayUI({ scrollProgress: propScrollProgress, fallback = false, onSelectProject }: OverlayUIProps = {}) {
  const [localProgress, setLocalProgress] = useState(0);
  const [showHint, setShowHint]           = useState(true);

  useEffect(() => {
    if (propScrollProgress !== undefined || fallback) return;
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p   = max > 0 ? window.scrollY / max : 0;
      setLocalProgress(p);
      if (p > 0.04) setShowHint(false);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [propScrollProgress, fallback]);

  const progress = propScrollProgress ?? localProgress;

  useEffect(() => {
    if (progress > 0.04) setShowHint(false);
  }, [progress]);

  const jumpTo = (idx: number) => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (max > 0) window.scrollTo({ top: (idx / 4) * max, behavior: 'smooth' });
  };

  const win = activeWin(progress);
  const dev = portfolioData.developer;

  // ── Project auto-advance inside Projects window ─────────────────────────
  const pw   = WINDOWS[2];
  const pfrac = Math.min(1, Math.max(0, (progress - pw.lo) / (pw.hi - pw.lo)));
  const pidx  = Math.min(portfolioData.projects.length - 1, Math.floor(pfrac * portfolioData.projects.length));
  const proj  = portfolioData.projects[pidx];

  // ── Education auto-advance inside Education window ──────────────────────
  const ew    = WINDOWS[3];
  const efrac = Math.min(1, Math.max(0, (progress - ew.lo) / (ew.hi - ew.lo)));
  const eidx  = Math.min(portfolioData.educationAndTraining.length - 1, Math.floor(efrac * portfolioData.educationAndTraining.length));
  const edu   = portfolioData.educationAndTraining[eidx];

  // 4 condensed skill categories for the overlay
  const SKILL_GROUPS = [
    {
      cat: 'Languages',
      skills: ['Python', 'Java', 'C++', 'SQL', 'C', 'TypeScript', 'JavaScript'],
    },
    {
      cat: 'Frontend',
      skills: ['React', 'Next.js', 'Tailwind CSS', 'HTML5', 'CSS3'],
    },
    {
      cat: 'Backend & Cloud',
      skills: ['Node.js', 'REST APIs', 'PostgreSQL', 'MySQL', 'Supabase', 'Git', 'Vercel'],
    },
    {
      cat: 'Core Foundations',
      skills: ['DSA', 'System Design', 'DBMS', 'OS', 'Computer Networks', 'OOP'],
    },
  ];

  if (fallback) {
    return (
      <main className="relative max-w-4xl mx-auto px-4 pt-28 pb-20 space-y-12 z-10 text-slate-100">
        
        {/* ── Start Section ── */}
        <section id="start">
          <div className="backdrop-blur-xl bg-slate-900/90 border border-slate-700/60 shadow-2xl rounded-2xl p-6 md:p-8">
            <div className="space-y-3.5">
              <span className="text-xs uppercase tracking-widest text-emerald-400 font-semibold font-mono">
                PORTFOLIO • 2026
              </span>
              <div>
                <h1 className="text-3xl md:text-4xl font-bold font-display text-white tracking-tight leading-tight">
                  {dev.name}
                </h1>
                <p className="text-base md:text-lg font-medium text-emerald-400 mt-1 font-sans">
                  Software Developer | Full Stack Engineer
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-400 font-mono">
                <svg className="w-3.5 h-3.5 shrink-0 text-slate-500" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Chennai, Tamil Nadu, India
              </span>
              <p className="text-[15px] text-slate-300 leading-relaxed font-sans">
                Computer Science undergraduate building full-stack applications, mobile experiences, and security-focused SaaS platforms.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <a href="#projects" onClick={(e) => { e.preventDefault(); document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' }); }} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-500 text-slate-950 hover:bg-emerald-400 cursor-pointer min-h-[44px]">
                  View Projects
                </a>
                <CardLink href={dev.resumePdfPath} label="Resume PDF ↓" external={false} download variant="ghost" />
                <CardLink href={dev.linkedinUrl} label="LinkedIn" variant="ghost" />
                <CardLink href={dev.githubUrl} label="GitHub" variant="ghost" />
              </div>
            </div>
          </div>
        </section>

        {/* ── Skills Section ── */}
        <section id="skills">
          <div className="backdrop-blur-xl bg-slate-900/90 border border-slate-700/60 shadow-2xl rounded-2xl p-6 md:p-8">
            <div className="space-y-4">
              <span className="text-xs uppercase tracking-widest text-emerald-400 font-semibold font-mono">
                Tech Stack
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {SKILL_GROUPS.map((g) => (
                  <div key={g.cat}>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 font-mono">
                      {g.cat}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {g.skills.map((s) => <Badge key={s} label={s} />)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── Projects Section ── */}
        <section id="projects" className="space-y-6">
          <div className="backdrop-blur-xl bg-slate-900/90 border border-slate-700/60 shadow-2xl rounded-2xl p-6 md:p-8">
            <span className="text-xs uppercase tracking-widest text-emerald-400 font-semibold font-mono block mb-4">
              Project Spotlight
            </span>
            <div className="space-y-8">
              {portfolioData.projects.map((p, index) => (
                <div key={p.title} className="p-5 bg-slate-950/60 rounded-xl border border-slate-800/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-emerald-400 font-bold">
                      PROJECT 0{index + 1}
                    </span>
                    <span className="px-2 py-0.5 text-[10px] font-mono rounded bg-slate-800 text-slate-400 border border-slate-700">
                      {p.category}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-xl font-bold font-display text-white">{p.title}</h3>
                    <p className="text-xs text-slate-400 mt-0.5 font-sans">{p.tagline}</p>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed font-sans">
                    {p.description}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {p.techStack.slice(0, 5).map((t) => <Badge key={t} label={t} />)}
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      onClick={() => onSelectProject?.(p)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-500 text-slate-950 hover:bg-emerald-400 cursor-pointer min-h-[44px]"
                    >
                      View Details
                    </button>
                    {p.liveUrl && (
                      <CardLink href={p.liveUrl} label="Live Demo →" variant="ghost" />
                    )}
                    {p.githubUrl && (
                      <CardLink href={p.githubUrl} label="GitHub" variant="ghost" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Experience & Education Section ── */}
        <section id="experience" className="space-y-6">
          <div className="backdrop-blur-xl bg-slate-900/90 border border-slate-700/60 shadow-2xl rounded-2xl p-6 md:p-8">
            <span className="text-xs uppercase tracking-widest text-emerald-400 font-semibold font-mono block mb-4">
              Education & Experience
            </span>
            <div className="space-y-6">
              {portfolioData.educationAndTraining.map((e, index) => (
                <div key={index} className="space-y-2">
                  <div>
                    <p className="text-[11px] text-emerald-400 font-bold font-mono">{e.period}</p>
                    <h3 className="text-base font-bold font-display text-white mt-0.5">{e.role}</h3>
                    <p className="text-xs text-slate-400 font-sans">
                      {e.organization}{e.location ? ` · ${e.location}` : ''}
                    </p>
                  </div>
                  <ul className="space-y-1">
                    {e.highlights.slice(0, 3).map((h, hi) => (
                      <li key={hi} className="flex gap-2 text-xs text-slate-300 leading-relaxed font-sans">
                        <span className="text-emerald-400 shrink-0">▸</span>
                        {h}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            
            {/* Certifications in Fallback */}
            <div className="pt-4 mt-6 border-t border-slate-800/80">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 font-mono">
                Certifications
              </p>
              <div className="flex flex-wrap gap-1.5">
                {portfolioData.certifications.map((c) => (
                  <Badge key={c.name} label={`${c.name} · ${c.year}`} />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── Contact Section ── */}
        <section id="contact">
          <div className="backdrop-blur-xl bg-slate-900/90 border border-slate-700/60 shadow-2xl rounded-2xl p-6 md:p-8 text-center space-y-4">
            <span className="text-xs uppercase tracking-widest text-emerald-400 font-semibold font-mono">
              Get In Touch
            </span>
            <h2 className="text-2xl font-bold font-display text-white">Let's Build Something Together</h2>
            <div className="space-y-0.5">
              <p className="text-[15px] text-slate-300 font-sans">{dev.email}</p>
              <p className="text-[13px] text-slate-500 font-mono">{dev.phone}</p>
            </div>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              <CardLink href={`mailto:${dev.email}`} label="Send Email" external={false} variant="primary" />
              <CardLink href={`tel:${dev.phone.replace(/\s/g, '')}`} label="Call" external={false} variant="ghost" />
              <CardLink href={dev.linkedinUrl} label="LinkedIn" variant="ghost" />
              <CardLink href={dev.githubUrl} label="GitHub" variant="ghost" />
              <CardLink href={dev.resumePdfPath} label="Resume PDF ↓" external={false} download variant="ghost" />
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <>
      {/* ── Scroll hint ─────────────────────────────────────────────────── */}
      {showHint && (
        <div
          aria-hidden="true"
          className="fixed bottom-28 left-1/2 z-20 pointer-events-none select-none flex flex-col items-center gap-1.5 animate-bounce-slow"
        >
          <span className="text-[11px] font-bold tracking-[0.2em] uppercase text-white/60 font-sans">
            Scroll to Drive
          </span>
          <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      )}

      {/* ── 0. Hero / Bio ─────────────────────────────────────────────── */}
      <HUDPanel visible={win === 0}>
        <div className="space-y-3.5">
          {/* Section tag */}
          <span className="text-xs uppercase tracking-[0.15em] text-emerald-400 font-semibold font-mono">
            PORTFOLIO • 2026
          </span>

          {/* Name & role */}
          <div>
            <h1 className="text-3xl md:text-4xl font-bold font-display text-white tracking-tight leading-tight">
              {dev.name}
            </h1>
            <p className="text-base md:text-lg font-medium text-emerald-400 mt-1 font-sans">
              Software Developer | Full Stack Engineer
            </p>
          </div>

          {/* Location */}
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-400 font-mono">
            <svg className="w-3.5 h-3.5 shrink-0 text-slate-500" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            Chennai, Tamil Nadu, India
          </span>

          {/* Concise summary */}
          <p className="text-[15px] text-slate-300 leading-relaxed font-sans">
            Computer Science undergraduate building full-stack applications, mobile experiences, and security-focused SaaS platforms.
          </p>

          {/* Action row */}
          <div className="flex flex-wrap gap-2 pt-1">
            <CardLink href={`mailto:${dev.email}`} label="Hire Me" external={false} variant="primary" />
            <CardLink href={dev.resumePdfPath} label="Resume PDF ↓" external={false} download variant="ghost" />
            <CardLink href={dev.linkedinUrl} label="LinkedIn" variant="ghost" />
            <CardLink href={dev.githubUrl} label="GitHub" variant="ghost" />
          </div>
        </div>
      </HUDPanel>

      {/* ── 1. Skills Radar ───────────────────────────────────────────── */}
      <HUDPanel visible={win === 1}>
        <div className="space-y-4">
          <span className="text-xs uppercase tracking-[0.15em] text-emerald-400 font-semibold font-mono">
            Tech Stack
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {SKILL_GROUPS.map((g) => (
              <div key={g.cat}>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 font-mono">
                  {g.cat}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {g.skills.map((s) => <Badge key={s} label={s} />)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </HUDPanel>

      {/* ── 2. Project Spotlight ──────────────────────────────────────── */}
      <HUDPanel visible={win === 2}>
        {proj && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-[0.15em] text-emerald-400 font-semibold font-mono">
                Project {pidx + 1} / {portfolioData.projects.length}
              </span>
              {/* Dot progress */}
              <div className="flex gap-1">
                {portfolioData.projects.map((_, i) => (
                  <span
                    key={i}
                    className={`w-1.5 h-1.5 rounded-full transition-colors duration-300 ${i === pidx ? 'bg-emerald-400' : 'bg-slate-600'}`}
                  />
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-2xl font-bold font-display text-white tracking-tight">{proj.title}</h2>
              <p className="text-sm text-slate-400 mt-0.5 font-sans">{proj.tagline}</p>
            </div>

            <p className="text-[15px] text-slate-300 leading-relaxed font-sans line-clamp-3">
              {proj.description}
            </p>

            <div className="flex flex-wrap gap-1.5">
              {proj.techStack.slice(0, 6).map((t) => <Badge key={t} label={t} />)}
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {proj.liveUrl && (
                <CardLink href={proj.liveUrl} label="Live Demo →" variant="primary" />
              )}
              {proj.githubUrl && (
                <CardLink href={proj.githubUrl} label="GitHub Repo" variant="ghost" />
              )}
            </div>
          </div>
        )}
      </HUDPanel>

      {/* ── 3. Education & Experience ─────────────────────────────────── */}
      <HUDPanel visible={win === 3}>
        {edu && (
          <div className="space-y-3.5">
            <span className="text-xs uppercase tracking-[0.15em] text-emerald-400 font-semibold font-mono">
              Education & Training
            </span>

            {/* Active entry */}
            <div>
              <p className="text-[11px] text-emerald-400 font-bold font-mono mb-0.5">{edu.period}</p>
              <h2 className="text-lg font-bold font-display text-white leading-snug">{edu.role}</h2>
              <p className="text-[13px] text-slate-400 mt-0.5 font-sans">
                {edu.organization}{edu.location ? ` · ${edu.location}` : ''}
              </p>
            </div>

            <ul className="space-y-1.5">
              {edu.highlights.slice(0, 3).map((h, i) => (
                <li key={i} className="flex gap-2 text-[13px] text-slate-300 leading-relaxed font-sans">
                  <span className="text-emerald-400 shrink-0 mt-0.5" aria-hidden="true">▸</span>
                  {h}
                </li>
              ))}
            </ul>

            {/* Certification strip */}
            <div className="pt-2 border-t border-white/10">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 font-mono">
                Certifications
              </p>
              <div className="flex flex-wrap gap-1.5">
                {portfolioData.certifications.slice(0, 4).map((c) => (
                  <Badge key={c.name} label={`${c.name} · ${c.year}`} />
                ))}
              </div>
            </div>
          </div>
        )}
      </HUDPanel>

      {/* ── 4. Contact Station ────────────────────────────────────────── */}
      <HUDPanel visible={win === 4} center>
        <div className="space-y-3.5 text-center">
          <span className="text-xs uppercase tracking-[0.15em] text-emerald-400 font-semibold font-mono">
            Get In Touch
          </span>
          <h2 className="text-2xl font-bold font-display text-white">Let's Build Something</h2>
          <div className="space-y-0.5">
            <p className="text-[15px] text-slate-300 font-sans">{dev.email}</p>
            <p className="text-[13px] text-slate-500 font-mono">{dev.phone}</p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            <CardLink href={`mailto:${dev.email}`} label="Send Email" external={false} variant="primary" />
            <CardLink href={`tel:${dev.phone.replace(/\s/g, '')}`} label="Call" external={false} variant="ghost" />
            <CardLink href={dev.linkedinUrl} label="LinkedIn" variant="ghost" />
            <CardLink href={dev.githubUrl} label="GitHub" variant="ghost" />
            <CardLink href={dev.resumePdfPath} label="Resume ↓" external={false} download variant="ghost" />
          </div>
        </div>
      </HUDPanel>

      {/* ── Bottom milestone scrubber (always visible) ────────────────── */}
      <nav
        aria-label="Journey progress"
        className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 pointer-events-auto"
      >
        <div className="flex items-center gap-0.5 bg-slate-950/85 border border-slate-700/60 rounded-full px-2 py-1.5 shadow-xl backdrop-blur-xl">
          {/* Progress track */}
          <div className="relative w-20 h-[3px] bg-slate-700 rounded-full overflow-hidden mx-2">
            <div
              className="absolute inset-y-0 left-0 bg-emerald-400 rounded-full transition-all duration-100"
              style={{ width: `${progress * 100}%` }}
              role="progressbar"
              aria-valuenow={Math.round(progress * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Scroll progress"
            />
          </div>

          <div className="w-px h-4 bg-slate-700 mx-1" aria-hidden="true" />

          {['Start', 'Skills', 'Projects', 'Exp', 'Contact'].map((label, idx) => {
            const isActive = win === idx;
            return (
              <button
                key={idx}
                onClick={() => jumpTo(idx)}
                aria-label={`Jump to ${label}`}
                aria-current={isActive ? 'step' : undefined}
                className={[
                  'px-2.5 py-1 rounded-full text-[11px] font-semibold font-sans transition-all duration-200 cursor-pointer min-h-[36px]',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400',
                  isActive
                    ? 'bg-emerald-400 text-slate-950 font-bold shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-white/8',
                ].join(' ')}
              >
                {label}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
