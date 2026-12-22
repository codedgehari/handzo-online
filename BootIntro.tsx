import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ASSETS_MANIFEST, getConfig, THEME } from './constants';
import { gameAudio } from './utils/helper';

export interface BootIntroProps {
  /** Whether sound effects are enabled in persisted user settings. */
  soundEnabled: boolean;
  /** In-app reduced-motion setting (combined with OS prefers-reduced-motion). */
  reducedMotion: boolean;
  /** Invoked once Stage 2 finishes its cross-fade out or the user skips. */
  onComplete: () => void;
}

type BootStagePhase =
  | 'stage1_pre'
  | 'stage1_in'
  | 'stage1_hold'
  | 'stage1_out'
  | 'stage2_pre'
  | 'stage2_in'
  | 'stage2_hold'
  | 'stage2_out';

const STAGE1_FADE_IN_MS = 600;
const STAGE1_HOLD_MS = 1400;
const STAGE1_FADE_OUT_MS = 450;

const STAGE2_FADE_IN_MS = 500;
const STAGE2_HOLD_MS = 1600;
const STAGE2_FADE_OUT_MS = 500;

export const BootIntro: React.FC<BootIntroProps> = ({
  soundEnabled,
  reducedMotion,
  onComplete,
}) => {
  const [phase, setPhase] = useState<BootStagePhase>('stage1_pre');
  const [leveqLogoError, setLeveqLogoError] = useState(false);
  const [logoLoadError, setLogoLoadError] = useState(false);
  const [osReducedMotion, setOsReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const leveqLogoSrc = ASSETS_MANIFEST.leveq_logo;
  const leveqLogoAspectRatio = getConfig('assetLeveqLogoAspectRatio') as number;
  const vyroxLogoSrc = ASSETS_MANIFEST.vyrox_logo;
  const vyroxLogoAspectRatio = getConfig('assetVyroxLogoAspectRatio') as number;

  const completedRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const rafRef = useRef<number | null>(null);
  const skipBtnRef = useRef<HTMLButtonElement>(null);
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const effectiveReducedMotion = reducedMotion || osReducedMotion;

  // Listen to OS prefers-reduced-motion changes
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setOsReducedMotion(e.matches);
    setOsReducedMotion(mql.matches);
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    }
    return undefined;
  }, []);

  // Eagerly preload leveq_logo & vyrox_logo on mount so both stages reveal instantaneously
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let active = true;
    if (leveqLogoSrc) {
      const preloadLeveq = new Image();
      preloadLeveq.onload = () => {
        if (active) setLeveqLogoError(false);
      };
      preloadLeveq.onerror = () => {
        if (active) setLeveqLogoError(true);
      };
      preloadLeveq.src = leveqLogoSrc;
    }
    if (vyroxLogoSrc) {
      const preloadVyrox = new Image();
      preloadVyrox.onload = () => {
        if (active) setLogoLoadError(false);
      };
      preloadVyrox.onerror = () => {
        if (active) setLogoLoadError(true);
      };
      preloadVyrox.src = vyroxLogoSrc;
    }
    return () => {
      active = false;
    };
  }, [leveqLogoSrc, vyroxLogoSrc]);

  // Inject scoped keyframe animations once for sweeping stadium floodlights, crest sheen & glow pulse
  useEffect(() => {
    if (typeof document === 'undefined') return;
    let style = document.getElementById(
      'fhc-boot-intro-keyframes'
    ) as HTMLStyleElement | null;
    if (!style) {
      style = document.createElement('style');
      style.id = 'fhc-boot-intro-keyframes';
      document.head.appendChild(style);
    }
    style.textContent = `
      @keyframes fhcBeamSweepLeft {
        0% { transform: rotate(-28deg) translateX(-10%); opacity: 0.22; }
        50% { transform: rotate(-10deg) translateX(6%); opacity: 0.44; }
        100% { transform: rotate(-22deg) translateX(-4%); opacity: 0.26; }
      }
      @keyframes fhcBeamSweepRight {
        0% { transform: rotate(28deg) translateX(10%); opacity: 0.2; }
        50% { transform: rotate(12deg) translateX(-6%); opacity: 0.42; }
        100% { transform: rotate(24deg) translateX(4%); opacity: 0.24; }
      }
      @keyframes fhcFlareSweep {
        0% { transform: translateX(-140%) skewX(-24deg); opacity: 0; }
        20% { opacity: 0.85; }
        70% { opacity: 0.7; }
        100% { transform: translateX(220%) skewX(-24deg); opacity: 0; }
      }
      @keyframes fhcLogoFloodlightSweep {
        0% { transform: translateX(-150%) skewX(-26deg); opacity: 0; }
        18% { opacity: 0.92; }
        68% { opacity: 0.82; }
        100% { transform: translateX(240%) skewX(-26deg); opacity: 0; }
      }
      @keyframes fhcLogoGlowPulse {
        0%, 100% {
          filter: drop-shadow(0 0 18px rgba(0, 212, 255, 0.34))
                  drop-shadow(0 0 28px rgba(245, 185, 66, 0.28))
                  drop-shadow(0 12px 24px rgba(0, 0, 0, 0.85));
        }
        50% {
          filter: drop-shadow(0 0 26px rgba(0, 212, 255, 0.56))
                  drop-shadow(0 0 38px rgba(245, 185, 66, 0.48))
                  drop-shadow(0 14px 28px rgba(0, 0, 0, 0.9));
        }
      }
      @keyframes fhcAuraPulse {
        0%, 100% { opacity: 0.52; transform: scale(0.97); }
        50% { opacity: 0.88; transform: scale(1.04); }
      }
    `;
  }, []);

  const cleanupAllTimers = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const finishIntro = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    cleanupAllTimers();
    onCompleteRef.current();
  }, [cleanupAllTimers]);

  // Master two-stage boot sequence timeline
  useEffect(() => {
    const schedule = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        timersRef.current = timersRef.current.filter((t) => t !== id);
        if (!completedRef.current) fn();
      }, ms);
      timersRef.current.push(id);
    };

    // Kick off Stage 1 fade-in on next animation frame so CSS opacity 0 -> 1 transitions cleanly
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      if (completedRef.current) return;
      setPhase('stage1_in');

      let t = STAGE1_FADE_IN_MS;
      schedule(() => setPhase('stage1_hold'), t);

      t += STAGE1_HOLD_MS;
      schedule(() => setPhase('stage1_out'), t);

      t += STAGE1_FADE_OUT_MS;
      schedule(() => {
        setPhase('stage2_pre');
        // Play subtle stadium rumble / metallic sting ONLY if sound is enabled & AudioContext unlocks cleanly
        if (soundEnabledRef.current) {
          gameAudio.playBootIntroSting(
            () => !completedRef.current && soundEnabledRef.current
          );
        }
        rafRef.current = window.requestAnimationFrame(() => {
          rafRef.current = null;
          if (!completedRef.current) {
            setPhase('stage2_in');
          }
        });
      }, t);

      t += STAGE2_FADE_IN_MS;
      schedule(() => setPhase('stage2_hold'), t);

      t += STAGE2_HOLD_MS;
      schedule(() => setPhase('stage2_out'), t);

      t += STAGE2_FADE_OUT_MS;
      schedule(() => finishIntro(), t);
    });

    return () => {
      cleanupAllTimers();
    };
  }, [cleanupAllTimers, finishIntro]);

  // Capture-phase keyboard blocking: Space/Enter skips; all game shortcuts (1-6, Esc, arrows) blocked
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (completedRef.current) return;

      const isSpace = e.key === ' ' || e.code === 'Space';
      const isEnter = e.key === 'Enter' || e.code === 'Enter';

      if (isSpace || isEnter) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        finishIntro();
        return;
      }

      if (e.key === 'Tab') {
        e.preventDefault();
        e.stopPropagation();
        skipBtnRef.current?.focus();
        return;
      }

      // Block every other shortcut (keys 1-6, Escape, WASD, arrows, etc.) from reaching lobby underneath
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [finishIntro]);

  const isStage1 =
    phase === 'stage1_pre' ||
    phase === 'stage1_in' ||
    phase === 'stage1_hold' ||
    phase === 'stage1_out';

  const isStage2 =
    phase === 'stage2_pre' ||
    phase === 'stage2_in' ||
    phase === 'stage2_hold' ||
    phase === 'stage2_out';

  const overlayFadingOut = phase === 'stage2_out';

  const stage1Opacity =
    phase === 'stage1_in' || phase === 'stage1_hold' ? 1 : 0;
  const stage1DurationMs =
    phase === 'stage1_out' ? STAGE1_FADE_OUT_MS : STAGE1_FADE_IN_MS;

  const stage2Opacity =
    phase === 'stage2_in' || phase === 'stage2_hold' || phase === 'stage2_out'
      ? 1
      : 0;
  const stage2Zooming = phase === 'stage2_hold' || phase === 'stage2_out';
  const stage2ZoomDurationMs = STAGE2_HOLD_MS + STAGE2_FADE_OUT_MS;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Game Startup Introduction"
      data-testid="boot-intro-overlay"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
      className="fixed inset-0 z-[100] pointer-events-auto select-none touch-none overflow-hidden flex flex-col items-center justify-center bg-[#05070C]"
      style={{
        opacity: overlayFadingOut ? 0 : 1,
        transition: `opacity ${STAGE2_FADE_OUT_MS}ms ease-in-out`,
        background:
          'radial-gradient(ellipse at 50% 42%, #0C1322 0%, #07090F 52%, #05070C 100%)',
      }}
    >
      {/* Subtle Night-Stadium Floodlight Beams */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none overflow-hidden"
      >
        {/* Left Stadium Floodlight Beam */}
        <div
          className="absolute -top-24 -left-16 w-[55vw] max-w-[680px] h-[135vh] origin-top-left"
          style={{
            background: isStage2
              ? 'linear-gradient(180deg, rgba(0,212,255,0.22) 0%, rgba(0,212,255,0.06) 45%, transparent 82%)'
              : 'linear-gradient(180deg, rgba(226,238,255,0.20) 0%, rgba(148,186,255,0.05) 45%, transparent 82%)',
            clipPath: 'polygon(0% 0%, 26% 0%, 100% 100%, 42% 100%)',
            filter: 'blur(20px)',
            animation: effectiveReducedMotion
              ? 'none'
              : 'fhcBeamSweepLeft 3.8s ease-in-out infinite alternate',
            opacity: effectiveReducedMotion ? 0.22 : undefined,
            transition: 'background 500ms ease',
          }}
        />

        {/* Right Stadium Floodlight Beam */}
        <div
          className="absolute -top-24 -right-16 w-[55vw] max-w-[680px] h-[135vh] origin-top-right"
          style={{
            background: isStage2
              ? 'linear-gradient(180deg, rgba(245,185,66,0.20) 0%, rgba(245,185,66,0.05) 45%, transparent 82%)'
              : 'linear-gradient(180deg, rgba(226,238,255,0.18) 0%, rgba(148,186,255,0.04) 45%, transparent 82%)',
            clipPath: 'polygon(74% 0%, 100% 0%, 58% 100%, 0% 100%)',
            filter: 'blur(20px)',
            animation: effectiveReducedMotion
              ? 'none'
              : 'fhcBeamSweepRight 4.1s ease-in-out infinite alternate',
            opacity: effectiveReducedMotion ? 0.2 : undefined,
            transition: 'background 500ms ease',
          }}
        />

        {/* Subtle Stadium Top Floodlight Source Glints */}
        <div
          className="absolute top-0 left-[12%] w-32 h-32 rounded-full blur-3xl opacity-35"
          style={{
            background: isStage2 ? '#00D4FF' : '#DBEAFE',
            transition: 'background 500ms ease',
          }}
        />
        <div
          className="absolute top-0 right-[12%] w-32 h-32 rounded-full blur-3xl opacity-30"
          style={{
            background: isStage2 ? '#F5B942' : '#DBEAFE',
            transition: 'background 500ms ease',
          }}
        />

        {/* Soft Radial Edge Vignette */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at center, transparent 34%, rgba(3, 5, 10, 0.72) 76%, rgba(2, 4, 8, 0.96) 100%)',
          }}
        />
      </div>

      {/* ==================================================================== */}
      {/* STAGE 1: LEVEQ TECHNOLOGY PRESENTS                                   */}
      {/* ==================================================================== */}
      {isStage1 && (
        <div
          data-testid="boot-stage-1"
          className="relative z-10 flex flex-col items-center justify-center px-6 text-center max-w-4xl"
          style={{
            opacity: stage1Opacity,
            transform: effectiveReducedMotion
              ? 'none'
              : phase === 'stage1_pre'
                ? 'scale(0.96) translateY(8px)'
                : phase === 'stage1_out'
                  ? 'scale(1.02)'
                  : 'scale(1) translateY(0px)',
            filter:
              !effectiveReducedMotion && phase === 'stage1_out'
                ? 'blur(4px)'
                : 'none',
            transition: effectiveReducedMotion
              ? `opacity ${stage1DurationMs}ms ease`
              : `opacity ${stage1DurationMs}ms ease, transform ${stage1DurationMs}ms cubic-bezier(0.22, 1, 0.36, 1), filter ${stage1DurationMs}ms ease`,
          }}
        >
          {!leveqLogoError && leveqLogoSrc ? (
            <div className="relative flex flex-col items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute -inset-10 sm:-inset-16 pointer-events-none rounded-full blur-3xl"
                style={{
                  background:
                    'radial-gradient(circle at 50% 45%, rgba(0, 212, 255, 0.24), transparent 62%)',
                  animation: effectiveReducedMotion
                    ? 'none'
                    : 'fhcAuraPulse 2.4s ease-in-out infinite',
                }}
              />
              <div
                className="relative flex items-center justify-center"
                style={{
                  width: `min(58vw, 310px, calc(44vh * ${leveqLogoAspectRatio}))`,
                  aspectRatio: `${leveqLogoAspectRatio}`,
                }}
              >
                <img
                  src={leveqLogoSrc}
                  alt="LEVEQ TECHNOLOGY"
                  data-testid="leveq-boot-logo"
                  draggable={false}
                  onError={() => setLeveqLogoError(true)}
                  className="relative z-10 w-full h-full object-contain block select-none"
                  style={{
                    filter:
                      'drop-shadow(0 0 18px rgba(0, 212, 255, 0.34)) drop-shadow(0 12px 24px rgba(0, 0, 0, 0.85))',
                  }}
                />
                {!effectiveReducedMotion && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
                    style={{
                      maskImage: `url("${leveqLogoSrc}")`,
                      WebkitMaskImage: `url("${leveqLogoSrc}")`,
                      maskSize: 'contain',
                      WebkitMaskSize: 'contain',
                      maskRepeat: 'no-repeat',
                      WebkitMaskRepeat: 'no-repeat',
                      maskPosition: 'center',
                      WebkitMaskPosition: 'center',
                    }}
                  >
                    <div
                      className="absolute -inset-y-6 left-0 w-[44%]"
                      style={{
                        background:
                          'linear-gradient(105deg, transparent 0%, rgba(255, 255, 255, 0.72) 50%, rgba(0, 212, 255, 0.45) 74%, transparent 100%)',
                        filter: 'blur(4px)',
                        mixBlendMode: 'screen',
                        animation:
                          'fhcLogoFloodlightSweep 1.05s cubic-bezier(0.22, 1, 0.36, 1) 0.14s forwards',
                        opacity: 0,
                      }}
                    />
                  </div>
                )}
              </div>
              <div className="my-3 sm:my-4 w-28 sm:w-44 h-[2px] bg-gradient-to-r from-transparent via-cyan-300/60 to-transparent" />
              <p
                className="text-xs sm:text-sm md:text-base font-bold uppercase tracking-[0.46em] text-slate-200/90 pl-[0.46em]"
                style={{ fontFamily: THEME.bodyFont }}
              >
                LEVEQ TECHNOLOGY PRESENTS
              </p>
            </div>
          ) : (
            <>
              <div className="mb-3 sm:mb-4 flex items-center gap-2.5 opacity-75">
                <span className="w-8 sm:w-12 h-[1px] bg-gradient-to-r from-transparent to-slate-300/70" />
                <span className="w-1.5 h-1.5 rotate-45 bg-slate-200/90 shadow-[0_0_10px_rgba(255,255,255,0.65)]" />
                <span className="w-8 sm:w-12 h-[1px] bg-gradient-to-l from-transparent to-slate-300/70" />
              </div>
              <h1
                className="text-4xl sm:text-6xl md:text-7xl [@media(max-height:450px)]:text-4xl font-black uppercase tracking-[0.14em] leading-none text-white"
                style={{
                  fontFamily: THEME.displayFont,
                  textShadow:
                    '0 0 28px rgba(186, 230, 253, 0.28), 0 4px 18px rgba(0, 0, 0, 0.85)',
                }}
              >
                LEVEQ TECHNOLOGY
              </h1>
              <div className="my-3 sm:my-4 w-28 sm:w-44 h-[2px] bg-gradient-to-r from-transparent via-slate-300/60 to-transparent" />
              <p
                className="text-xs sm:text-sm md:text-base font-bold uppercase tracking-[0.46em] text-slate-300/90 pl-[0.46em]"
                style={{ fontFamily: THEME.bodyFont }}
              >
                PRESENTS
              </p>
            </>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* STAGE 2: VYROX GAMING STUDIO LOGO ASSET                              */}
      {/* ==================================================================== */}
      {isStage2 && (
        <div
          data-testid="boot-stage-2"
          className="relative z-10 w-full h-full flex items-center justify-center px-8 py-12 sm:px-14 sm:py-16 [@media(max-height:450px)]:py-8"
          style={{
            opacity: stage2Opacity,
            transition: `opacity ${STAGE2_FADE_IN_MS}ms ease-out`,
          }}
        >
          <div
            className="relative flex flex-col items-center justify-center"
            style={{
              transform: effectiveReducedMotion
                ? 'none'
                : stage2Zooming
                  ? 'scale(1.05)'
                  : 'scale(1)',
              transition: effectiveReducedMotion
                ? 'none'
                : `transform ${stage2ZoomDurationMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
              willChange: effectiveReducedMotion ? undefined : 'transform',
            }}
          >
            {/* Dual Electric-Cyan (#00D4FF) & Gold (#F5B942) Ambient Stadium Aura behind Crest */}
            <div
              aria-hidden="true"
              className="absolute -inset-12 sm:-inset-20 pointer-events-none rounded-full blur-3xl"
              style={{
                background:
                  'radial-gradient(circle at 36% 46%, rgba(0, 212, 255, 0.28), transparent 58%), radial-gradient(circle at 64% 50%, rgba(245, 185, 66, 0.28), transparent 58%)',
                animation: effectiveReducedMotion
                  ? 'none'
                  : 'fhcAuraPulse 2.2s ease-in-out infinite',
              }}
            />

            {!logoLoadError ? (
              <div
                className="relative flex items-center justify-center"
                style={{
                  width: `min(74vw, 440px, calc(52vh * ${vyroxLogoAspectRatio}))`,
                  aspectRatio: `${vyroxLogoAspectRatio}`,
                }}
              >
                {/* Centered VYROX GAMING STUDIO Logo Asset with Ambient Gold/Cyan Drop-Shadow Glow */}
                <img
                  src={vyroxLogoSrc}
                  alt="VYROX GAMING STUDIO"
                  data-testid="vyrox-boot-logo"
                  draggable={false}
                  onError={() => setLogoLoadError(true)}
                  className="relative z-10 w-full h-full object-contain block select-none"
                  style={{
                    filter:
                      'drop-shadow(0 0 18px rgba(0, 212, 255, 0.36)) drop-shadow(0 0 28px rgba(245, 185, 66, 0.3)) drop-shadow(0 12px 24px rgba(0, 0, 0, 0.85))',
                    animation: effectiveReducedMotion
                      ? 'none'
                      : 'fhcLogoGlowPulse 2.1s ease-in-out infinite',
                  }}
                />

                {/* Crisp Diagonal Stadium Floodlight Sheen Sweep Masked to Logo Crest & Typography */}
                {!effectiveReducedMotion && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
                    style={{
                      maskImage: `url("${vyroxLogoSrc}")`,
                      WebkitMaskImage: `url("${vyroxLogoSrc}")`,
                      maskSize: 'contain',
                      WebkitMaskSize: 'contain',
                      maskRepeat: 'no-repeat',
                      WebkitMaskRepeat: 'no-repeat',
                      maskPosition: 'center',
                      WebkitMaskPosition: 'center',
                    }}
                  >
                    <div
                      className="absolute -inset-y-6 left-0 w-[44%]"
                      style={{
                        background:
                          'linear-gradient(105deg, transparent 0%, rgba(245, 185, 66, 0.28) 26%, rgba(255, 255, 255, 0.72) 50%, rgba(0, 212, 255, 0.45) 74%, transparent 100%)',
                        filter: 'blur(4px)',
                        mixBlendMode: 'screen',
                        animation:
                          'fhcLogoFloodlightSweep 1.05s cubic-bezier(0.22, 1, 0.36, 1) 0.16s forwards',
                        opacity: 0,
                      }}
                    />
                  </div>
                )}
              </div>
            ) : (
              /* Graceful Accessible Text Fallback ONLY if vyrox_logo image fails to load */
              <div className="relative overflow-hidden px-4 py-2 text-center">
                <h1
                  className="relative z-10 text-5xl sm:text-7xl [@media(max-height:450px)]:text-4xl font-black uppercase tracking-[0.12em] leading-none flex flex-wrap items-center justify-center gap-x-3"
                  style={{ fontFamily: THEME.displayFont }}
                >
                  <span className="text-[#00D4FF]">VYROX</span>
                  <span className="text-[#F5B942]">GAMING</span>
                </h1>
                <p
                  className="mt-2 text-xs font-extrabold uppercase tracking-[0.38em] text-slate-300"
                  style={{ fontFamily: THEME.bodyFont }}
                >
                  GAMING STUDIO
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* DISCREET BOTTOM-RIGHT SKIP >> BUTTON (>= 48px tap target)            */}
      {/* ==================================================================== */}
      <button
        ref={skipBtnRef}
        type="button"
        data-testid="boot-skip-button"
        aria-label="Skip intro sequence"
        onClick={(e) => {
          e.stopPropagation();
          finishIntro();
        }}
        className="fixed right-8 z-[110] min-h-[48px] min-w-[100px] px-4 py-2 rounded-full bg-[#0F1624]/75 hover:bg-[#0F1624]/95 active:scale-95 border border-white/20 hover:border-[#00D4FF]/70 text-slate-200 hover:text-white backdrop-blur-md text-xs sm:text-sm font-extrabold uppercase tracking-[0.18em] flex items-center justify-center gap-1.5 shadow-lg transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00D4FF]"
        style={{
          bottom: 'calc(28px + env(safe-area-inset-bottom, 0px))',
          fontFamily: THEME.bodyFont,
        }}
      >
        <span>SKIP</span>
        <span aria-hidden="true" className="text-[#00D4FF] tracking-tighter">
          &gt;&gt;
        </span>
      </button>
    </div>
  );
};
