import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Compass,
  Eye,
  FileSpreadsheet,
  FileText,
  Layers,
  Lock,
  Maximize2,
  MessageCircle,
  Printer,
  ShieldCheck,
  Sparkles,
  Target,
  Type,
  Upload,
} from 'lucide-react';
import { AuthUser } from '../types/auth';
import { buildWhatsAppProofUrl, SUPPORT_CONTACT } from '../config/pricing';
import { BrandMark } from './BrandMark';
import { HeroBackdrop } from './HeroBackdrop';
import logoImg from '../images/logo.png';

interface LandingPageProps {
  currentUser: AuthUser | null;
  onEnterStudio: () => void;
  onLoadSampleAndEnter: () => void;
  onGoPricing: () => void;
  onGoAccount: () => void;
  onGoAuth: (mode: 'login' | 'signup') => void;
  onGoAdmin: () => void;
  onLogout: () => void;
  hasSavedSession: boolean;
}

const LOOP_CERTIFICATES = [
  {
    roll: 'AIT-2026-001',
    name: 'Amina Rahman',
    program: 'Applied Data Science & Statistical Modeling',
    honors: 'With Distinction',
    fontPt: '78pt · 100%',
    nameScale: 1,
    isScaled: false,
  },
  {
    roll: 'AIT-2026-002',
    name: 'Dr. Maximilian Wellington-Smythe III',
    program: 'Executive Fellowship in Computational Architecture',
    honors: 'Summa Cum Laude',
    fontPt: '44pt · Auto-Fit',
    nameScale: 0.68,
    isScaled: true,
  },
  {
    roll: 'AIT-2026-003',
    name: 'Priya Subramanian',
    program: 'Human-Centered Interaction Design',
    honors: "Dean's Honor Roll",
    fontPt: '78pt · 100%',
    nameScale: 0.96,
    isScaled: false,
  },
  {
    roll: 'AIT-2026-004',
    name: 'Mateo Alejandro Delgado-Vargas',
    program: 'Sustainable Energy Systems Engineering',
    honors: 'With Merit',
    fontPt: '56pt · Auto-Fit',
    nameScale: 0.76,
    isScaled: true,
  },
  {
    roll: 'AIT-2026-005',
    name: 'Fatima Al-Mansoor',
    program: 'Biomedical Informatics & Clinical Systems',
    honors: 'Summa Cum Laude',
    fontPt: '78pt · 100%',
    nameScale: 0.96,
    isScaled: false,
  },
  {
    roll: 'AIT-2026-006',
    name: 'Kenji Takahashi',
    program: 'Embedded Systems & Autonomous Robotics',
    honors: 'First Class Honors',
    fontPt: '78pt · 100%',
    nameScale: 1,
    isScaled: false,
  },
];

const cssVars = (vars: Record<string, number | string>) => vars as React.CSSProperties;

const REVEAL_EASE = [0.22, 1, 0.36, 1] as const;

export const LandingPage: React.FC<LandingPageProps> = ({
  currentUser,
  onEnterStudio,
  onLoadSampleAndEnter,
  onGoPricing,
  onGoAccount,
  onGoAuth,
  onGoAdmin,
  onLogout,
  hasSavedSession,
}) => {
  const heroRef = useRef<HTMLDivElement | null>(null);
  const burgerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loopIdx, setLoopIdx] = useState(0);
  const [previewPaused, setPreviewPaused] = useState(false);

  // Continuous Live Certificate Preview loop (pauses smoothly on hover)
  useEffect(() => {
    if (previewPaused) return;
    const id = window.setInterval(() => {
      setLoopIdx((prev) => (prev + 1) % LOOP_CERTIFICATES.length);
    }, 2400);
    return () => window.clearInterval(id);
  }, [previewPaused]);

  // WAAPI Entrance Timeline — exact ConSentinel timings, easings, and self-cleanup
  useEffect(() => {
    const docEl = document.documentElement;
    const root = heroRef.current;
    if (!root) return;

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!('animate' in Element.prototype) || prefersReduced) {
      docEl.classList.remove('pre');
      return;
    }

    if (!docEl.classList.contains('pre')) {
      docEl.classList.add('pre');
    }

    const EXPO = 'cubic-bezier(.16,1,.3,1)';
    const SOFT = 'cubic-bezier(.22,.7,.25,1)';
    const GLASS = 'cubic-bezier(.2,.75,.28,1)';
    const s = window.matchMedia('(max-width: 640px)').matches ? 0.86 : 1;

    const running: Animation[] = [];

    const run = (
      el: Element | null,
      kf: Keyframe[],
      duration: number,
      delay: number,
      easing: string
    ) => {
      if (!el) return;
      const anim = el.animate(kf, {
        duration: duration * s,
        delay: delay * s,
        easing,
        fill: 'both',
      });
      running.push(anim);
    };

    const rise = (el: Element | null, delay: number, dur: number) =>
      run(
        el,
        [
          { clipPath: 'inset(100% 0 -14% 0)', translate: '0 .16em' },
          { clipPath: 'inset(-18% 0 -14% 0)', translate: '0 0' },
        ],
        dur,
        delay,
        EXPO
      );

    const lift = (el: Element | null, delay: number, dist = '.7em', dur = 560) =>
      run(
        el,
        [
          { opacity: 0, translate: `0 ${dist}` },
          { opacity: 1, translate: '0 0' },
        ],
        dur,
        delay,
        SOFT
      );

    const settle = (el: Element | null, delay: number, dur = 760, from = 0.985, dist = '1.1em') =>
      run(
        el,
        [
          { opacity: 0, scale: String(from), translate: `0 ${dist}` },
          { opacity: 1, scale: '1', translate: '0 0' },
        ],
        dur,
        delay,
        GLASS
      );

    const h1Lines = root.querySelectorAll('h1 .sx');
    const nums = root.querySelectorAll('.num');
    const lbls = root.querySelectorAll('.lbl');

    lift(root.querySelector('.brand'), 60, '.55em', 600);
    settle(root.querySelector('.nav'), 150, 700, 0.99, '.5em');
    settle(root.querySelector('.cta'), 200, 700, 0.985, '.5em');
    settle(root.querySelector('.user-chip'), 260, 680, 0.985, '.4em');
    settle(root.querySelector('.burger'), 150, 700, 0.9, '.4em');
    lift(root.querySelector('.eyebrow'), 300, '.8em', 520);
    rise(h1Lines[0] ?? null, 380, 980);
    rise(h1Lines[1] ?? null, 470, 980);
    settle(root.querySelector('.play'), 720, 640, 0.88, '.3em');
    lift(root.querySelector('.tag'), 770, '.7em', 560);
    settle(root.querySelector('.panel'), 800, 880, 0.982, '1.4em');
    run(root.querySelector('.dot'), [{ scale: '0' }, { scale: '1' }], 520, 1080, EXPO);
    run(root.querySelector('.track i'), [{ scale: '0 1' }, { scale: '1 1' }], 820, 1120, EXPO);
    rise(nums[0] ?? null, 920, 860);
    rise(nums[1] ?? null, 990, 860);
    lift(lbls[0] ?? null, 1030, '.6em', 520);
    lift(lbls[1] ?? null, 1075, '.6em', 520);
    run(root.querySelector('.slash'), [{ scale: '1 0' }, { scale: '1 1' }], 700, 1010, EXPO);
    settle(root.querySelector('.meet'), 1140, 820, 0.985, '1.2em');

    let cancelled = false;
    Promise.all(running.map((a) => a.finished.catch(() => {}))).then(() => {
      if (cancelled) return;
      docEl.classList.remove('pre');
      running.forEach((a) => {
        try {
          a.cancel();
        } catch {
          // Ignore
        }
      });
      running.length = 0;
    });

    return () => {
      cancelled = true;
      docEl.classList.remove('pre');
      running.forEach((a) => {
        try {
          a.cancel();
        } catch {
          // Ignore
        }
      });
    };
  }, []);

  // Burger menu outside-click, Escape, and aspect-ratio close handler
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!menuOpen) return;
      const target = e.target as Node | null;
      if (
        target &&
        !burgerRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        setMenuOpen(false);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && menuOpen) {
        setMenuOpen(false);
        burgerRef.current?.focus();
      }
    };

    const mq = window.matchMedia('(min-aspect-ratio: 1/1)');
    const onMqChange = (ev: MediaQueryListEvent) => {
      if (ev.matches) setMenuOpen(false);
    };

    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    mq.addEventListener('change', onMqChange);

    return () => {
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
      mq.removeEventListener('change', onMqChange);
    };
  }, [menuOpen]);

  const activeCert = LOOP_CERTIFICATES[loopIdx];
  const progressPct = Math.round(((loopIdx + 1) / LOOP_CERTIFICATES.length) * 100);

  const primaryCtaLabel = currentUser
    ? hasSavedSession
      ? 'Resume Studio'
      : 'Open Studio'
    : 'Get free plan';

  const handlePrimaryCta = (e: React.MouseEvent) => {
    e.preventDefault();
    setMenuOpen(false);
    if (currentUser) {
      onEnterStudio();
    } else {
      onGoAuth('signup');
    }
  };

  const scrollToSection = (id: string) => {
    setMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const whatsappSupportUrl = buildWhatsAppProofUrl(
    'Hello CertiFlow Support, I would like to learn more about institutional bulk certificate plans.'
  );

  return (
    <div id="top" className="min-h-screen bg-[#E6EDF6] text-[#020C21] scroll-smooth">
      {/* ═══════════════════════════════════════════════════════════════════════
          SECTION 1 — FULL-VIEWPORT CONSENTINEL CRYSTAL-SPHERE HERO
      ═══════════════════════════════════════════════════════════════════════ */}
      <section ref={heroRef} className="cs-page">
        <div className="card">
          <HeroBackdrop />
          <div className="tint" />

          <div className="stack">
            {/* ── HEADER ROW ── */}
            <div className="row">
              <a
                className="brand l t"
                style={cssVars({ '--x': 62, '--y': 38 })}
                href="#top"
                onClick={(e) => {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                <span className="mark" aria-hidden="true">
                  <img src={logoImg} alt="" />
                </span>
                <b>CertiFlow</b>
              </a>

              <button
                ref={burgerRef}
                className="burger"
                type="button"
                aria-label="Open menu"
                aria-expanded={menuOpen ? 'true' : 'false'}
                aria-controls="site-menu"
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen((v) => !v);
                }}
              >
                <i />
                <i />
              </button>

              <div
                ref={menuRef}
                className="menu"
                id="site-menu"
                {...(menuOpen ? { 'data-open': '' } : {})}
              >
                <nav className="nav" aria-label="Primary navigation">
                  <a
                    href="/studio"
                    className="nav-item"
                    onClick={(e) => {
                      e.preventDefault();
                      setMenuOpen(false);
                      onEnterStudio();
                    }}
                  >
                    <svg viewBox="0 0 20 21" fill="none" aria-hidden="true">
                      <path
                        d="M2 8.4 10 2l8 6.4V18a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z"
                        stroke="#020C21"
                        strokeWidth="1.95"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span>Studio</span>
                  </a>
                  <hr className="n-div" />
                  <a
                    href="/pricing"
                    className="nav-item"
                    onClick={(e) => {
                      e.preventDefault();
                      setMenuOpen(false);
                      onGoPricing();
                    }}
                  >
                    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                      <rect
                        x="1"
                        y="1"
                        width="7.4"
                        height="7.4"
                        rx="1.7"
                        stroke="#020C21"
                        strokeWidth="1.95"
                      />
                      <rect
                        x="11.6"
                        y="1"
                        width="7.4"
                        height="7.4"
                        rx="1.7"
                        stroke="#020C21"
                        strokeWidth="1.95"
                      />
                      <rect
                        x="1"
                        y="11.6"
                        width="7.4"
                        height="7.4"
                        rx="1.7"
                        stroke="#020C21"
                        strokeWidth="1.95"
                      />
                      <rect
                        x="11.6"
                        y="11.6"
                        width="7.4"
                        height="7.4"
                        rx="1.7"
                        stroke="#020C21"
                        strokeWidth="1.95"
                      />
                    </svg>
                    <span>Pricing</span>
                  </a>
                </nav>

                <a
                  className="cta l t r"
                  style={cssVars({ '--x': 34, '--y': 30 })}
                  href={currentUser ? '/studio' : '/signup'}
                  onClick={handlePrimaryCta}
                >
                  <span>{primaryCtaLabel}</span>
                  <i className="knob" aria-hidden="true">
                    <svg viewBox="0 0 18 18" fill="none" aria-hidden="true">
                      <path
                        d="m6.6 3.6 6 5.4-6 5.4"
                        stroke="#fff"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </i>
                </a>
              </div>
            </div>

            {/* Signed-in Account Utility Pill (hidden when signed out) */}
            {currentUser && (
              <div className="user-chip">
                <button type="button" onClick={onGoAccount}>
                  Account
                </button>
                {currentUser.role === 'admin' && (
                  <button type="button" className="admin-btn" onClick={onGoAdmin}>
                    Admin
                  </button>
                )}
                <button type="button" className="signout-btn" onClick={onLogout}>
                  Sign Out
                </button>
              </div>
            )}

            {/* ── HERO BLOCK ── */}
            <div className="hero-blk">
              <p
                className="eyebrow l c sx"
                style={cssVars({ '--x': 65.7, '--y': -209.2, '--sx': 0.9293 })}
              >
                100% client-side bulk studio
              </p>

              <h1 className="l c" style={cssVars({ '--x': 62.6, '--y': -167.3 })}>
                <span className="sx" style={cssVars({ '--sx': 0.9431 })}>
                  Bulk Certificates
                </span>
                <br />
                <span className="sx" style={cssVars({ '--sx': 0.9792 })}>
                  Made Effortless
                </span>
              </h1>

              <div className="tagrow">
                <button
                  type="button"
                  className="play l c"
                  style={cssVars({ '--x': 66, '--y': 34 })}
                  aria-label="Load interactive sample certificate batch"
                  title="Try Interactive Sample Batch"
                  onClick={onLoadSampleAndEnter}
                >
                  <svg viewBox="0 0 13 14" fill="none" aria-hidden="true">
                    <path d="M1.4 1.3 11.6 7 1.4 12.7z" fill="#0b1526" />
                  </svg>
                </button>
                <span
                  className="tag l c sx"
                  style={cssVars({ '--x': 131, '--y': 48.7, '--sx': 0.8973 })}
                >
                  Upload Template. Auto-Fit Names. Export.
                </span>
              </div>

              {/* ── RIGHT-SIDE LIVE CERTIFICATE PREVIEW GLASS PANEL (ENLARGED & INTERACTIVE) ── */}
              <aside
                className="panel l c r"
                style={cssVars({ '--x': 34, '--y': -215 })}
                onMouseEnter={() => setPreviewPaused(true)}
                onMouseLeave={() => setPreviewPaused(false)}
              >
                <div className="panel-head">
                  <span className="panel-title-wrap">
                    <span className="dot" aria-hidden="true" />
                    <span className="p-title">Live Preview</span>
                  </span>
                  <span className="p-badge">
                    {previewPaused ? 'Paused · ' : ''}
                    {String(loopIdx + 1).padStart(2, '0')}/
                    {String(LOOP_CERTIFICATES.length).padStart(2, '0')} · {activeCert.fontPt}
                  </span>
                </div>

                <div className="cert-card">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeCert.roll}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.28, ease: REVEAL_EASE }}
                      className="cert-frame"
                    >
                      <div className="cert-meta">
                        <span>Alderbrook Institute</span>
                        <span>{activeCert.roll}</span>
                      </div>
                      <div className="cert-heading">Certificate of Achievement</div>
                      <div className="cert-presented">Proudly presented to</div>
                      <div className="cert-name-box">
                        <div
                          className="cert-name"
                          style={{ fontSize: `calc(${22 * activeCert.nameScale} * var(--u))` }}
                        >
                          {activeCert.name}
                        </div>
                      </div>
                      <div className="cert-program">{activeCert.program}</div>
                      <div className="cert-foot">
                        <span>{activeCert.honors}</span>
                        <span>Auto-Fit Active</span>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>

                <div className="cert-dots" role="tablist" aria-label="Select sample recipient">
                  {LOOP_CERTIFICATES.map((cert, idx) => (
                    <button
                      key={cert.roll}
                      type="button"
                      className="cert-dot-btn"
                      data-active={idx === loopIdx ? 'true' : 'false'}
                      aria-label={`Preview ${cert.name}`}
                      onClick={() => setLoopIdx(idx)}
                    />
                  ))}
                </div>

                <div className="scale">
                  <span>{activeCert.isScaled ? 'Auto-Shrunk to Fit' : 'Full Size Fit'}</span>
                  <span>{progressPct}% Batch</span>
                </div>
                <div className="track">
                  <i style={{ width: `${progressPct}%` }} />
                </div>
              </aside>
            </div>

            {/* ── BOTTOM STATS + SAMPLE PILL ROW ── */}
            <div className="row">
              <div className="stats">
                <div className="stat">
                  <span
                    className="num l b sx"
                    style={cssVars({ '--x': 64, '--y': 64, '--sx': 1 })}
                  >
                    100%
                  </span>
                  <span
                    className="lbl l b sx"
                    style={cssVars({ '--x': 312, '--y': 74, '--sx': 0.9634 })}
                  >
                    Local
                    <br />
                    Browser
                    <br />
                    Privacy
                  </span>
                </div>

                <span
                  className="slash l b"
                  style={cssVars({ '--x': 432, '--y': 76 })}
                  aria-hidden="true"
                />

                <div className="stat">
                  <span
                    className="num l b sx"
                    style={cssVars({ '--x': 484, '--y': 64, '--sx': 0.9858 })}
                  >
                    500+
                  </span>
                  <span
                    className="lbl l b sx"
                    style={cssVars({ '--x': 724, '--y': 94, '--sx': 0.9209 })}
                  >
                    Certs
                    <br />
                    Per Min
                  </span>
                </div>
              </div>

              <a
                className="meet l b r"
                style={cssVars({ '--x': 34, '--y': 66 })}
                href="/studio"
                onClick={(e) => {
                  e.preventDefault();
                  onLoadSampleAndEnter();
                }}
              >
                <span className="thumb" aria-hidden="true">
                  <svg viewBox="0 0 40 40" fill="none">
                    <rect
                      x="6"
                      y="9"
                      width="28"
                      height="21"
                      rx="3"
                      fill="#FFFFFF"
                      stroke="#0F1B31"
                      strokeWidth="1.6"
                    />
                    <line
                      x1="11"
                      y1="15"
                      x2="25"
                      y2="15"
                      stroke="#4A78B0"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                    <line
                      x1="11"
                      y1="20"
                      x2="21"
                      y2="20"
                      stroke="#0F1B31"
                      strokeOpacity="0.45"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    <circle
                      cx="27.5"
                      cy="23.5"
                      r="4.5"
                      fill="#4A78B0"
                      fillOpacity="0.18"
                      stroke="#0F1B31"
                      strokeWidth="1.4"
                    />
                    <path
                      d="M25.8 27.6V33l1.7-1.1 1.7 1.1v-5.4"
                      stroke="#4A78B0"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <b>Try Sample</b>
                <i className="knob" aria-hidden="true">
                  <svg viewBox="0 0 18 18" fill="none" aria-hidden="true">
                    <path
                      d="m6.6 3.6 6 5.4-6 5.4"
                      stroke="#fff"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </i>
              </a>
            </div>
          </div>

          {/* Subtle Scroll-Down Cue to Explore Full Website */}
          <button
            type="button"
            className="cs-scroll-cue"
            onClick={() => scrollToSection('workflow')}
            aria-label="Scroll to workflow section"
          >
            <span>Explore Workflow</span>
            <ChevronDown aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
          SECTION 2 — HOW CERTIFLOW WORKS (4-STEP WORKFLOW)
      ═══════════════════════════════════════════════════════════════════════ */}
      <section id="workflow" className="py-20 sm:py-28 px-6 sm:px-10 studio-mat border-t border-white/80">
        <div className="max-w-6xl mx-auto space-y-12 sm:space-y-14">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.6, ease: REVEAL_EASE }}
            className="flex flex-col md:flex-row md:items-end justify-between gap-6"
          >
            <div className="max-w-2xl space-y-3.5">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/70 px-3.5 py-1 text-xs font-medium text-[#4A78B0] backdrop-blur-md">
                <Sparkles className="w-3.5 h-3.5" />
                Zero-Friction Workflow
              </span>
              <h2 className="text-3xl sm:text-4xl font-light tracking-[-0.03em] text-[#020C21]">
                From spreadsheet to print-ready stack in four steps.
              </h2>
              <p className="text-sm sm:text-base text-[#26354E] leading-relaxed">
                Stop duplicating slides in Canva or typing student names one by one. CertiFlow binds
                your existing design directly to your Excel or CSV roster inside your browser.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button type="button" onClick={onLoadSampleAndEnter} className="btn-secondary px-5 py-2.5">
                Load Sample Batch
              </button>
              <button type="button" onClick={onEnterStudio} className="btn-primary px-5 py-2.5">
                <span>Open Studio</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                step: '01',
                icon: Upload,
                title: 'Upload Template',
                desc: 'Drop any high-resolution PNG, JPG, WebP, or single-page PDF certificate design straight onto the canvas.',
              },
              {
                step: '02',
                icon: FileSpreadsheet,
                title: 'Import Excel / CSV',
                desc: 'Load your student roster (.xlsx or .csv). CertiFlow auto-detects Name, Program, Honors, and Date columns.',
              },
              {
                step: '03',
                icon: Maximize2,
                title: 'Auto-Fit & Review',
                desc: 'Preview the longest student name in one click, verify full-screen, and let Auto-Fit shrink overflow automatically.',
              },
              {
                step: '04',
                icon: Printer,
                title: 'Bulk Export Locally',
                desc: 'Generate a merged print-shop PDF, a ZIP of individual named PDFs, or high-res PNGs via Web Workers.',
              },
            ].map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 26 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.18 }}
                transition={{ duration: 0.52, delay: idx * 0.08, ease: REVEAL_EASE }}
                className="panel-interactive glow-card group p-7 flex flex-col justify-between gap-6"
              >
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-2xl bg-[#E6EDF6] border border-white flex items-center justify-center text-[#0F1B31] group-hover:scale-110 transition-transform duration-300">
                    <item.icon className="w-5 h-5 text-[#4A78B0]" />
                  </div>
                  <span className="font-mono text-xs font-medium text-[#33415C] group-hover:text-[#4A78B0] transition-colors">
                    {item.step}
                  </span>
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-medium tracking-[-0.02em] text-[#020C21]">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#26354E] leading-relaxed">{item.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
          SECTION 3 — CAPABILITIES & PRIVACY ARCHITECTURE
      ═══════════════════════════════════════════════════════════════════════ */}
      <section id="features" className="py-20 sm:py-28 px-6 sm:px-10 bg-[#EDF2F9] border-t border-white/80">
        <div className="max-w-6xl mx-auto space-y-12 sm:space-y-14">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.6, ease: REVEAL_EASE }}
            className="text-center max-w-2xl mx-auto space-y-3.5"
          >
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#4A78B0] block">
              Engineered for Precision
            </span>
            <h2 className="text-3xl sm:text-4xl font-light tracking-[-0.03em] text-[#020C21]">
              Built for schools, universities, NGOs &amp; event teams.
            </h2>
            <p className="text-sm sm:text-base text-[#26354E] leading-relaxed">
              Every detail of the Studio is tuned for real-world graduation batches, exam offices,
              and corporate workshops.
            </p>
          </motion.div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: ShieldCheck,
                title: '100% Client-Side Privacy',
                desc: 'Templates, student lists, and exported PDFs never leave your device. Zero cloud storage of sensitive student records.',
              },
              {
                icon: Type,
                title: 'Smart Auto-Fit Typography',
                desc: 'Long multi-part names automatically scale down inside their bounding box with a configurable minimum font floor.',
              },
              {
                icon: Eye,
                title: 'Full-Screen Batch Review',
                desc: 'Flip through recipients with arrow keys in Full-Screen Review Mode and jump straight to the longest name in one click.',
              },
              {
                icon: Layers,
                title: 'Custom Fonts & Seals',
                desc: 'Upload institutional .ttf or .otf fonts, transparent director signatures, and gold seals with magnetic center snapping.',
              },
              {
                icon: FileText,
                title: 'Inline Typo Editing',
                desc: 'Spot a misspelled student name in the Excel Data Grid? Fix it right inside CertiFlow and exclude rows on the fly.',
              },
              {
                icon: Lock,
                title: 'Reusable Layout JSON',
                desc: 'Save your normalized coordinate template as JSON and reuse it every semester without realigning a single field.',
              },
            ].map((feat, idx) => (
              <motion.div
                key={feat.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.16 }}
                transition={{ duration: 0.5, delay: (idx % 3) * 0.08, ease: REVEAL_EASE }}
                className="panel-interactive glow-card group p-7 space-y-3.5"
              >
                <div className="w-10 h-10 rounded-xl bg-[#E6EDF6] flex items-center justify-center text-[#4A78B0] group-hover:scale-110 transition-transform duration-300">
                  <feat.icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-medium text-[#020C21]">{feat.title}</h3>
                <p className="text-xs sm:text-sm text-[#26354E] leading-relaxed">{feat.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
          SECTION 4 — VISION & MISSION
      ═══════════════════════════════════════════════════════════════════════ */}
      <section id="vision" className="py-20 sm:py-28 px-6 sm:px-10 studio-mat border-t border-white/80">
        <div className="max-w-6xl mx-auto space-y-12 sm:space-y-14">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.6, ease: REVEAL_EASE }}
            className="text-center max-w-2xl mx-auto space-y-3.5"
          >
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#4A78B0] block">
              Purpose &amp; Direction
            </span>
            <h2 className="text-3xl sm:text-4xl font-light tracking-[-0.03em] text-[#020C21]">
              Our Vision &amp; Mission
            </h2>
            <p className="text-sm sm:text-base text-[#26354E] leading-relaxed">
              Why we built CertiFlow as a privacy-first, high-speed credential studio for educators
              and organizers worldwide.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-6 lg:gap-8">
            {/* Vision Card */}
            <motion.article
              initial={{ opacity: 0, y: 26 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, delay: 0.05, ease: REVEAL_EASE }}
              className="panel-interactive glow-card group p-8 sm:p-9 space-y-5 relative"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-[#0F1B31] text-white flex items-center justify-center shadow-md group-hover:scale-110 transition-transform duration-300">
                  <Compass className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#4A78B0] block">
                    01 · Long-Term Direction
                  </span>
                  <h3 className="text-xl font-medium tracking-[-0.02em] text-[#020C21]">
                    Our Vision
                  </h3>
                </div>
              </div>
              <p className="text-sm text-[#1E2B44] leading-relaxed">
                To become the trusted global standard for institutional certificate production —
                where every school, university, training academy, and nonprofit can issue
                print-perfect credentials in minutes without sacrificing design quality or student
                data privacy.
              </p>
              <ul className="space-y-2.5 pt-2 text-xs text-[#26354E]">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#4A78B0] shrink-0" />
                  <span>Built for institutional clarity across local &amp; international teams</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#4A78B0] shrink-0" />
                  <span>Zero-upload architecture that keeps student rosters private forever</span>
                </li>
              </ul>
            </motion.article>

            {/* Mission Card */}
            <motion.article
              initial={{ opacity: 0, y: 26 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, delay: 0.14, ease: REVEAL_EASE }}
              className="panel-interactive glow-card group p-8 sm:p-9 space-y-5 relative"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-[#0F1B31] text-white flex items-center justify-center shadow-md group-hover:scale-110 transition-transform duration-300">
                  <Target className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#4A78B0] block">
                    02 · Daily Commitment
                  </span>
                  <h3 className="text-xl font-medium tracking-[-0.02em] text-[#020C21]">
                    Our Mission
                  </h3>
                </div>
              </div>
              <p className="text-sm text-[#1E2B44] leading-relaxed">
                To eliminate hours of repetitive manual copy-pasting before convocations, bootcamps,
                and annual prize distributions by combining browser-native speed, intelligent
                Auto-Fit typography, and effortless print-ready exports in one calm workspace.
              </p>
              <ul className="space-y-2.5 pt-2 text-xs text-[#26354E]">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#4A78B0] shrink-0" />
                  <span>Turn 500-student certificate runs from a full workday into under 60 seconds</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#4A78B0] shrink-0" />
                  <span>Catch every edge case with Longest-Name Preview &amp; Full-Screen Review</span>
                </li>
              </ul>
            </motion.article>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
          SECTION 5 — COMPLETE WEBSITE FOOTER
      ═══════════════════════════════════════════════════════════════════════ */}
      <footer className="bg-[#0F1B31] text-white/85 border-t border-[#1A2B45]">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.55, ease: REVEAL_EASE }}
          className="max-w-6xl mx-auto px-6 sm:px-10 py-16 grid sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12"
        >
          {/* Brand Column */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-sm">
                <BrandMark size={30} />
              </div>
              <span className="text-base font-semibold tracking-[-0.02em] text-white">CertiFlow</span>
            </div>
            <p className="text-xs text-white/85 leading-relaxed">
              100% client-side bulk certificate generation studio built for schools, universities,
              NGOs, and event organizers. Zero server uploads of student rosters.
            </p>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[11px] text-white/90">
              <ShieldCheck className="w-3.5 h-3.5 text-[#7CA8DC]" />
              <span>Local Browser Processing</span>
            </div>
          </div>

          {/* Product Links */}
          <div className="space-y-3">
            <h4 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#A8CCF8]">
              Product
            </h4>
            <ul className="space-y-2 text-xs text-white/90">
              <li>
                <button type="button" onClick={onEnterStudio} className="hover:text-white transition-colors">
                  Certificate Studio
                </button>
              </li>
              <li>
                <button type="button" onClick={onLoadSampleAndEnter} className="hover:text-white transition-colors">
                  Try Interactive Sample
                </button>
              </li>
              <li>
                <button type="button" onClick={onGoPricing} className="hover:text-white transition-colors">
                  Pricing (PKR &amp; USD)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => (currentUser ? onGoAccount() : onGoAuth('login'))}
                  className="hover:text-white transition-colors"
                >
                  {currentUser ? 'My Account & Plan' : 'Sign In / Free Trial'}
                </button>
              </li>
            </ul>
          </div>

          {/* Explore Links */}
          <div className="space-y-3">
            <h4 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#A8CCF8]">
              Explore
            </h4>
            <ul className="space-y-2 text-xs text-white/90">
              <li>
                <button type="button" onClick={() => scrollToSection('workflow')} className="hover:text-white transition-colors">
                  4-Step Workflow
                </button>
              </li>
              <li>
                <button type="button" onClick={() => scrollToSection('features')} className="hover:text-white transition-colors">
                  Auto-Fit &amp; Privacy Features
                </button>
              </li>
              <li>
                <button type="button" onClick={() => scrollToSection('vision')} className="hover:text-white transition-colors">
                  Vision &amp; Mission
                </button>
              </li>
              {currentUser?.role === 'admin' && (
                <li>
                  <button type="button" onClick={onGoAdmin} className="hover:text-white transition-colors">
                    Admin Control Panel
                  </button>
                </li>
              )}
            </ul>
          </div>

          {/* Support & Contact */}
          <div className="space-y-3">
            <h4 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#A8CCF8]">
              Support &amp; Billing
            </h4>
            <p className="text-xs text-white/85 leading-relaxed">
              Need institutional activation or custom onboarding? Reach our support desk directly.
            </p>
            <div className="space-y-2 pt-1">
              <a
                href={whatsappSupportUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-white text-[#0F1B31] px-4 py-2 text-xs font-medium hover:bg-[#E6EDF6] transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#4A78B0]" />
                <span>WhatsApp ({SUPPORT_CONTACT.whatsappDisplay})</span>
              </a>
              <p className="font-mono text-[11px] text-white/80">{SUPPORT_CONTACT.supportEmail}</p>
            </div>
          </div>
        </motion.div>

        <div className="border-t border-white/15">
          <div className="max-w-6xl mx-auto px-6 sm:px-10 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-white/80">
            <span>© {new Date().getFullYear()} CertiFlow. All rights reserved.</span>
            <span>100% Client-Side Bulk Certificate Studio · Zero Server Uploads</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
