import React, { useMemo, useState } from 'react';
import {
  Activity,
  Check,
  Crown,
  Info,
  Lock,
  Package,
  Play,
  RotateCw,
  Shield,
  Trophy,
  User,
  Zap,
} from 'lucide-react';
import {
  DIFFICULTY_TIERS,
  DifficultyId,
  HAND_SKINS,
  HandSkinDef,
  MATCH_FORMATS,
  MatchFormatId,
  RIVAL_TEAMS,
  RivalTeamDef,
  SkinRarity,
  THEME,
} from './constants';
import {
  ActiveMatchState,
  formatOvers,
  getPlayerRankInfo,
  ProfileSubTab,
  ShopSubTab,
  TeamRecord,
  TeamSubTab,
  TournamentState,
  UserAccount,
} from './gameTypes';
import { EmblemSvg, HandSvg } from './HandSvg';
import { CurrencyBadge } from './SecondaryViews';
import { gameAudio } from './utils/helper';

// ============================================================================
// CRISP INLINE SVG ICONS (Guaranteed TS-safe, no guessed Lucide names)
// ============================================================================

export const IconSearch: React.FC<{ size?: number; className?: string }> = ({
  size = 16,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <circle cx="11" cy="11" r="7" />
    <line x1="20" y1="20" x2="16.2" y2="16.2" />
  </svg>
);

export const IconBell: React.FC<{ size?: number; className?: string }> = ({
  size = 16,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </svg>
);

export const IconCopy: React.FC<{ size?: number; className?: string }> = ({
  size = 14,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </svg>
);

export const IconDashboard: React.FC<{ size?: number; className?: string }> = ({
  size = 17,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.1"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect x="3" y="3" width="8" height="8" rx="2" />
    <rect x="13" y="3" width="8" height="5" rx="2" />
    <rect x="13" y="10" width="8" height="11" rx="2" />
    <rect x="3" y="13" width="8" height="8" rx="2" />
  </svg>
);

export const IconRankings: React.FC<{ size?: number; className?: string }> = ({
  size = 17,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.1"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect x="3" y="12" width="5" height="9" rx="1" />
    <rect x="9.5" y="5" width="5" height="16" rx="1" />
    <rect x="16" y="9" width="5" height="12" rx="1" />
  </svg>
);

export const IconGtnMark: React.FC<{ size?: number; className?: string }> = ({
  size = 34,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 40 40"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="gtnShieldGrad" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#00D4FF" />
        <stop offset="55%" stopColor="#0284C7" />
        <stop offset="100%" stopColor="#F5B942" />
      </linearGradient>
    </defs>
    <path
      d="M20 3L34 8.5V19.5C34 27.8 27.6 34.4 20 37C12.4 34.4 6 27.8 6 19.5V8.5L20 3Z"
      fill="#0F1624"
      stroke="url(#gtnShieldGrad)"
      strokeWidth="2.5"
    />
    <path
      d="M22.5 10L13.5 21.5H19.5L17.5 30L26.5 18.5H20.5L22.5 10Z"
      fill="#F5B942"
      stroke="#07090F"
      strokeWidth="1"
      strokeLinejoin="round"
    />
  </svg>
);

const RARITY_BADGE: Record<SkinRarity, string> = {
  Common: 'bg-slate-800/90 text-slate-200 border-slate-600/60',
  Rare: 'bg-cyan-950/90 text-[#00D4FF] border-[#00D4FF]/50',
  Epic: 'bg-purple-950/90 text-purple-200 border-purple-400/50',
  Legendary: 'bg-amber-950/90 text-[#F5B942] border-[#F5B942]/70',
};

// ============================================================================
// CIRCULAR SVG PROGRESS / AD LIMIT RING
// ============================================================================

export const CircularProgressRing: React.FC<{
  percent: number;
  size?: number;
  strokeWidth?: number;
  color: string;
  trackColor?: string;
  centerTop: string;
  centerBottom: string;
}> = ({
  percent,
  size = 92,
  strokeWidth = 7,
  color,
  trackColor = 'rgba(255,255,255,0.08)',
  centerTop,
  centerBottom,
}) => {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
  const radius = Math.max(1, (size - strokeWidth) / 2);
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{
            transition: 'stroke-dashoffset 400ms ease',
            filter: `drop-shadow(0 0 6px ${color}66)`,
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-tight px-1">
        <span
          className="text-xl font-black tracking-wide text-white"
          style={{ fontFamily: THEME.displayFont }}
        >
          {centerTop}
        </span>
        <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
          {centerBottom}
        </span>
      </div>
    </div>
  );
};

async function copyQuick(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    return true;
  } catch {
    return false;
  }
}

// ============================================================================
// DASHBOARD BENTO VIEW
// ============================================================================

export interface DashboardViewProps {
  account: UserAccount;
  activeTeam: TeamRecord | null;
  match: ActiveMatchState;
  selectedFormat: MatchFormatId;
  selectedDifficulty: DifficultyId;
  selectedRivalId: string;
  onSelectFormat: (fmt: MatchFormatId) => void;
  onSelectDifficulty: (diff: DifficultyId) => void;
  onSelectRival: (rivalId: string) => void;
  onLaunchMatch: () => void;
  onResumeMatch: () => void;
  onOpenShop: (sub: ShopSubTab) => void;
  onOpenTeam: (sub: TeamSubTab) => void;
  onOpenProfile: (sub: ProfileSubTab) => void;
  onOpenTournaments: () => void;
  onOpenRankings: () => void;
  onOpenAuth: () => void;
  onPlayTournamentRound: () => void;
  onRequestBuySkin: (skin: HandSkinDef) => void;
  onEquipSkin: (skinId: string) => void;
  onWatchAd: () => void;
  adsLeftToday: number;
  maxDailyAds: number;
  onNotify: (msg: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  account,
  activeTeam,
  match,
  selectedFormat,
  selectedDifficulty,
  selectedRivalId,
  onSelectFormat,
  onSelectDifficulty,
  onSelectRival,
  onLaunchMatch,
  onResumeMatch,
  onOpenShop,
  onOpenTeam,
  onOpenProfile,
  onOpenTournaments,
  onOpenRankings,
  onOpenAuth,
  onPlayTournamentRound,
  onRequestBuySkin,
  onEquipSkin,
  onWatchAd,
  adsLeftToday,
  maxDailyAds,
  onNotify,
}) => {
  const [bentoSkinTab, setBentoSkinTab] = useState<'shop' | 'owned'>('shop');

  const isMatchActive = match.phase !== 'setup' && match.phase !== 'summary';
  const activeRival: RivalTeamDef = useMemo(() => {
    const id = isMatchActive ? match.rivalId : selectedRivalId;
    return RIVAL_TEAMS.find((r) => r.id === id) ?? RIVAL_TEAMS[0];
  }, [isMatchActive, match.rivalId, selectedRivalId]);

  const activeFmt = useMemo(
    () =>
      MATCH_FORMATS.find(
        (f) => f.id === (isMatchActive ? match.formatId : selectedFormat)
      ) ?? MATCH_FORMATS[2],
    [isMatchActive, match.formatId, selectedFormat]
  );

  const activeDiff = useMemo(
    () =>
      DIFFICULTY_TIERS.find(
        (d) =>
          d.id === (isMatchActive ? match.difficultyId : selectedDifficulty)
      ) ?? DIFFICULTY_TIERS[1],
    [isMatchActive, match.difficultyId, selectedDifficulty]
  );

  const rankInfo = useMemo(() => getPlayerRankInfo(account.xp), [account.xp]);
  const winRate =
    account.stats.matches > 0
      ? Math.round((account.stats.wins / account.stats.matches) * 100)
      : 0;

  // Match status badge text
  const matchStateBadge = useMemo(() => {
    if (!isMatchActive) return 'TOSS READY';
    if (
      match.phase === 'toss_call' ||
      match.phase === 'toss_pick' ||
      match.phase === 'toss_shaking' ||
      match.phase === 'toss_result'
    ) {
      return 'TOSS LIVE';
    }
    if (match.phase === 'innings_break') return 'INNINGS BREAK';
    return match.inningsNumber === 2 ? 'CHASE LIVE' : 'INNINGS 1 LIVE';
  }, [isMatchActive, match.phase, match.inningsNumber]);

  // Circular ring computation
  const ringData = useMemo(() => {
    if (isMatchActive && match.currentInnings) {
      const inn = match.currentInnings;
      let pct = 18;
      let top = `${inn.runs}/${inn.wickets}`;
      let bottom = `OVR ${formatOvers(inn.balls)}`;

      if (match.inningsNumber === 2 && match.target) {
        pct = Math.min(100, Math.round((inn.runs / Math.max(1, match.target)) * 100));
        top = `${pct}%`;
        bottom = `OF ${match.target}`;
      } else if (activeFmt.maxBalls) {
        pct = Math.min(100, Math.round((inn.balls / activeFmt.maxBalls) * 100));
        top = `${inn.balls}/${activeFmt.maxBalls}`;
        bottom = 'BALLS';
      } else {
        pct = Math.min(100, Math.round((inn.wickets / Math.max(1, activeFmt.maxWickets)) * 100));
      }
      return {
        percent: pct,
        color: '#00D4FF',
        centerTop: top,
        centerBottom: bottom,
        caption: 'Live Match Progress',
      };
    }

    const adPct = Math.round((adsLeftToday / Math.max(1, maxDailyAds)) * 100);
    return {
      percent: adPct,
      color: '#F5B942',
      centerTop: `${adsLeftToday}/${maxDailyAds}`,
      centerBottom: 'AD LIMIT',
      caption: `${winRate}% Win Rate · ${account.stats.wins}W-${account.stats.losses}L`,
    };
  }, [
    isMatchActive,
    match.currentInnings,
    match.inningsNumber,
    match.target,
    activeFmt,
    adsLeftToday,
    maxDailyAds,
    winRate,
    account.stats.wins,
    account.stats.losses,
  ]);

  const displayedSkins = useMemo(() => {
    if (bentoSkinTab === 'owned') {
      return HAND_SKINS.filter((s) => account.unlockedSkins.includes(s.id));
    }
    return HAND_SKINS;
  }, [bentoSkinTab, account.unlockedSkins]);

  const cup: TournamentState = account.tournament;
  const activeCupRound = cup.rounds[cup.currentRoundIndex] ?? cup.rounds[0];
  const cupRival =
    RIVAL_TEAMS.find((r) => r.id === activeCupRound?.rivalId) ?? RIVAL_TEAMS[0];

  return (
    <div className="w-full max-w-[1380px] mx-auto p-3 sm:p-4 lg:p-5 flex flex-col gap-4 pb-8">
      {/* ==================================================================== */}
      {/* HERO CARD — LIVE HAND CRICKET MATCH CARD                             */}
      {/* ==================================================================== */}
      <section className="relative overflow-hidden rounded-2xl bg-[#0F1624]/80 backdrop-blur-md border border-white/[0.08] shadow-2xl">
        {/* Subtle esports neon ambient corners */}
        <div
          className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full opacity-20 blur-3xl"
          style={{ background: '#00D4FF' }}
        />
        <div
          className="pointer-events-none absolute -bottom-24 -right-24 w-72 h-72 rounded-full opacity-15 blur-3xl"
          style={{ background: '#F5B942' }}
        />

        <div className="relative z-10 p-4 sm:p-5 flex flex-col gap-4">
          {/* Top Hero Header Row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-extrabold uppercase tracking-widest ${
                  isMatchActive
                    ? 'bg-[#22C55E]/15 border-[#22C55E]/60 text-[#22C55E]'
                    : 'bg-[#00D4FF]/15 border-[#00D4FF]/50 text-[#00D4FF]'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    isMatchActive ? 'bg-[#22C55E] animate-pulse' : 'bg-[#00D4FF]'
                  }`}
                />
                {matchStateBadge}
              </span>

              <span className="px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] text-[11px] font-bold text-slate-300">
                {activeFmt.name} · {activeFmt.shortLabel}
              </span>

              <span className="px-2.5 py-1 rounded-full bg-[#F5B942]/15 border border-[#F5B942]/40 text-[11px] font-extrabold text-[#F5B942]">
                {activeDiff.name} · {activeDiff.coinMultiplier}x Coins
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                onOpenRankings();
              }}
              className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-[11px] font-bold text-slate-300 hover:text-white transition-colors"
            >
              City League Standings →
            </button>
          </div>

          {/* Middle Hero Grid: Matchup Info + Pitch Hand-vs-Hand Preview + Progress Ring */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            {/* Left: Live Score / Fixture Readout & CTA */}
            <div className="lg:col-span-5 flex flex-col gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                  {isMatchActive ? 'Live Floodlight Broadcast' : 'Featured Night Fixture'}
                </div>
                <h1
                  className="text-3xl sm:text-4xl font-black uppercase tracking-wide text-white leading-tight mt-0.5"
                  style={{ fontFamily: THEME.displayFont }}
                >
                  <span style={{ color: account.team.color }}>
                    {account.team.name}
                  </span>{' '}
                  <span className="text-slate-500 text-2xl">VS</span>{' '}
                  <span style={{ color: activeRival.color }}>
                    {activeRival.name}
                  </span>
                </h1>
              </div>

              {isMatchActive && match.currentInnings ? (
                <div className="rounded-xl bg-[#07090F]/80 border border-white/[0.08] p-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {match.currentInnings.battingSide === 'player'
                        ? `${account.team.tag} BATTING`
                        : `${activeRival.tag} BATTING`}
                    </div>
                    <div
                      className="text-3xl font-black text-[#F5B942] leading-none mt-0.5"
                      style={{ fontFamily: THEME.displayFont }}
                    >
                      {match.currentInnings.runs}/{match.currentInnings.wickets}{' '}
                      <span className="text-sm text-slate-300 font-bold">
                        ({formatOvers(match.currentInnings.balls)} OVR)
                      </span>
                    </div>
                  </div>
                  {match.target && (
                    <div className="px-2.5 py-1 rounded-lg bg-[#22C55E]/15 border border-[#22C55E]/40 text-right">
                      <div className="text-[10px] uppercase font-bold text-[#22C55E]">
                        Target
                      </div>
                      <div
                        className="text-xl font-black text-white leading-none"
                        style={{ fontFamily: THEME.displayFont }}
                      >
                        {match.target}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Call <strong className="text-[#00D4FF]">Odd / Even</strong> at
                  the toss, outread{' '}
                  <strong className="text-white">{activeRival.city}</strong>{' '}
                  with 1–6 fingers, and earn{' '}
                  <strong className="text-[#F5B942]">Gold &amp; Silver Coins</strong>{' '}
                  + XP toward your next Rank!
                </p>
              )}

              {/* Prominent Launch / Resume Match CTA */}
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playConfirmSelect();
                    if (isMatchActive) {
                      onResumeMatch();
                    } else {
                      onLaunchMatch();
                    }
                  }}
                  className="flex-1 min-w-[180px] min-h-[52px] px-5 rounded-xl bg-gradient-to-r from-[#00D4FF] via-sky-400 to-[#F5B942] hover:brightness-110 text-[#07090F] font-black text-lg uppercase tracking-wider shadow-lg shadow-cyan-950/60 flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
                  style={{ fontFamily: THEME.displayFont }}
                >
                  <Play size={20} />
                  {isMatchActive ? 'RESUME LIVE MATCH' : 'LAUNCH MATCH'}
                </button>

                {isMatchActive && (
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      onLaunchMatch();
                    }}
                    className="min-h-[52px] px-4 rounded-xl bg-[#07090F]/80 hover:bg-white/[0.08] border border-white/[0.12] text-slate-200 font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5"
                  >
                    <RotateCw size={15} />
                    New Match
                  </button>
                )}
              </div>
            </div>

            {/* Center: Hand-vs-Hand Top-Down Mown Floodlight Pitch Preview */}
            <div className="lg:col-span-5">
              <div
                className="relative rounded-2xl border border-white/[0.10] overflow-hidden min-h-[168px] sm:min-h-[184px] flex items-center justify-between px-3 sm:px-5 py-3 shadow-inner"
                style={{
                  backgroundImage:
                    'linear-gradient(90deg, rgba(7,9,15,0.65), rgba(16,85,54,0.45) 30%, rgba(22,101,62,0.52) 50%, rgba(16,85,54,0.45) 70%, rgba(7,9,15,0.65)), url(assets/images/stadium_pitch_bg.png)',
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }}
              >
                {/* Crisp white pitch crease center strip */}
                <div className="pointer-events-none absolute inset-y-3 left-1/2 -translate-x-1/2 w-[2px] bg-white/25" />
                <div className="pointer-events-none absolute top-1/2 inset-x-4 h-[1px] bg-white/15" />

                {/* Player Equipped Hand */}
                <div className="relative z-10 flex flex-col items-center gap-1">
                  <div className="px-2 py-0.5 rounded-full bg-[#07090F]/85 border border-[#00D4FF]/50 text-[10px] font-black text-white flex items-center gap-1">
                    <EmblemSvg
                      emblem={account.team.emblem}
                      color={account.team.color}
                      size={12}
                    />
                    <span>{account.team.tag}</span>
                  </div>
                  <div className="drop-shadow-[0_6px_16px_rgba(0,212,255,0.35)]">
                    <HandSvg
                      value={isMatchActive && match.playerHandValue > 0 ? match.playerHandValue : 6}
                      skinId={account.equippedSkin}
                      orientation="north"
                      cuffColorOverride={account.team.color}
                      size={92}
                    />
                  </div>
                  <span className="text-[10px] font-bold text-[#00D4FF] uppercase tracking-wider bg-[#07090F]/80 px-2 py-0.5 rounded">
                    Your Hand
                  </span>
                </div>

                {/* Center VS Crest */}
                <div className="relative z-10 flex flex-col items-center gap-1">
                  <div
                    className="w-11 h-11 rounded-full bg-[#07090F]/90 border-2 border-[#F5B942] shadow-[0_0_20px_rgba(245,185,66,0.45)] flex items-center justify-center text-[#F5B942] font-black text-lg"
                    style={{ fontFamily: THEME.displayFont }}
                  >
                    VS
                  </div>
                  <span className="text-[9px] font-extrabold uppercase tracking-widest text-white/80 bg-[#07090F]/75 px-2 py-0.5 rounded-full">
                    Pitch Duel
                  </span>
                </div>

                {/* Rival Hand */}
                <div className="relative z-10 flex flex-col items-center gap-1">
                  <div className="px-2 py-0.5 rounded-full bg-[#07090F]/85 border border-white/20 text-[10px] font-black text-white flex items-center gap-1">
                    <EmblemSvg
                      emblem={activeRival.emblem}
                      color={activeRival.color}
                      size={12}
                    />
                    <span>{activeRival.tag}</span>
                  </div>
                  <div className="drop-shadow-[0_6px_16px_rgba(239,68,68,0.28)]">
                    <HandSvg
                      value={isMatchActive && match.cpuHandValue > 0 ? match.cpuHandValue : 4}
                      skinId={activeRival.handSkinId}
                      orientation="south"
                      cuffColorOverride={activeRival.color}
                      size={92}
                    />
                  </div>
                  <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider bg-[#07090F]/80 px-2 py-0.5 rounded">
                    {activeRival.city}
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Circular SVG Match Progress / Ad Limit Ring */}
            <div className="lg:col-span-2 flex flex-row lg:flex-col items-center justify-between lg:justify-center gap-3 rounded-2xl bg-[#07090F]/70 border border-white/[0.08] p-3">
              <CircularProgressRing
                percent={ringData.percent}
                size={88}
                strokeWidth={7}
                color={ringData.color}
                centerTop={ringData.centerTop}
                centerBottom={ringData.centerBottom}
              />
              <div className="flex flex-col items-start lg:items-center text-left lg:text-center gap-1 min-w-0">
                <div className="text-[11px] font-extrabold text-white">
                  {ringData.caption}
                </div>
                {!isMatchActive && (
                  <button
                    type="button"
                    disabled={adsLeftToday <= 0}
                    onClick={onWatchAd}
                    className="min-h-[36px] px-3 rounded-lg bg-[#F5B942]/15 hover:bg-[#F5B942]/25 border border-[#F5B942]/50 disabled:opacity-40 text-[#F5B942] font-extrabold text-[11px] uppercase tracking-wider flex items-center gap-1 transition-colors"
                  >
                    <Zap size={12} />
                    {adsLeftToday > 0 ? 'Watch Ad +Coins' : '0 Ads Left'}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Quick-Select Horizontal Scrollable Pills (Format, Difficulty, Rival) */}
          <div className="flex flex-col gap-2 pt-2 border-t border-white/[0.06]">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {/* Format Pills */}
              <div className="flex flex-col gap-1 min-w-0">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                  Match Format
                </span>
                <div className="w-full overflow-x-auto touch-auto whitespace-nowrap snap-x flex items-center gap-1.5 pb-1">
                  {MATCH_FORMATS.map((fmt) => {
                    const active = selectedFormat === fmt.id;
                    return (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => {
                          gameAudio.playCrispClick();
                          onSelectFormat(fmt.id);
                        }}
                        className={`snap-start min-h-[44px] px-3.5 rounded-xl border text-xs font-extrabold transition-all shrink-0 flex items-center gap-1.5 ${
                          active
                            ? 'bg-[#00D4FF]/20 border-[#00D4FF] text-[#00D4FF] shadow-[0_0_12px_rgba(0,212,255,0.2)]'
                            : 'bg-[#07090F]/80 border-white/[0.08] text-slate-300 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        <span>{fmt.name}</span>
                        <span className="text-[10px] opacity-75 font-bold">
                          {fmt.shortLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Difficulty Pills */}
              <div className="flex flex-col gap-1 min-w-0">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                  AI Difficulty &amp; Coin Multiplier
                </span>
                <div className="w-full overflow-x-auto touch-auto whitespace-nowrap snap-x flex items-center gap-1.5 pb-1">
                  {DIFFICULTY_TIERS.map((tier) => {
                    const active = selectedDifficulty === tier.id;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => {
                          gameAudio.playCrispClick();
                          onSelectDifficulty(tier.id);
                        }}
                        className={`snap-start min-h-[44px] px-3.5 rounded-xl border text-xs font-extrabold transition-all shrink-0 flex items-center gap-1.5 ${
                          active
                            ? 'bg-[#F5B942]/20 border-[#F5B942] text-[#F5B942] shadow-[0_0_12px_rgba(245,185,66,0.2)]'
                            : 'bg-[#07090F]/80 border-white/[0.08] text-slate-300 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        <span>{tier.name}</span>
                        <span className="px-1.5 py-0.5 rounded bg-black/40 text-[10px] font-black">
                          {tier.coinMultiplier}x
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Rival Horizontal Scroll Strip */}
            <div className="flex flex-col gap-1 min-w-0">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                Quick Select City Rival
              </span>
              <div className="w-full overflow-x-auto touch-auto whitespace-nowrap snap-x flex items-center gap-1.5 pb-1">
                {RIVAL_TEAMS.map((r) => {
                  const active = selectedRivalId === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        onSelectRival(r.id);
                      }}
                      className={`snap-start min-h-[44px] px-3 rounded-xl border text-xs font-extrabold transition-all shrink-0 flex items-center gap-1.5 ${
                        active
                          ? 'bg-white/[0.10] border-[#00D4FF] text-white'
                          : 'bg-[#07090F]/80 border-white/[0.08] text-slate-400 hover:text-white hover:border-white/20'
                      }`}
                    >
                      <EmblemSvg emblem={r.emblem} color={r.color} size={15} />
                      <span style={{ color: active ? r.color : undefined }}>
                        {r.tag}
                      </span>
                      <span className="text-[11px] font-semibold opacity-90">
                        {r.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================================================================== */}
      {/* LOWER BENTO GRID (3 CARDS)                                           */}
      {/* ==================================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
        {/* ------------------------------------------------------------------ */}
        {/* CARD 1 — HAND SKINS SHOP & INVENTORY                               */}
        {/* ------------------------------------------------------------------ */}
        <section className="rounded-2xl bg-[#0F1624]/80 backdrop-blur-md border border-white/[0.08] p-4 shadow-xl flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#F5B942]/15 border border-[#F5B942]/40 flex items-center justify-center text-[#F5B942] shrink-0">
                <Package size={16} />
              </div>
              <div className="min-w-0">
                <h2
                  className="text-2xl font-black uppercase tracking-wide text-white leading-none truncate"
                  style={{ fontFamily: THEME.displayFont }}
                >
                  Hand Skins
                </h2>
                <div className="text-[11px] text-slate-400 font-semibold">
                  {account.unlockedSkins.length}/{HAND_SKINS.length} Unlocked
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                onOpenShop(bentoSkinTab === 'owned' ? 'my_skins' : 'store');
              }}
              className="text-xs font-extrabold text-[#00D4FF] hover:text-cyan-200 whitespace-nowrap"
            >
              Full Shop →
            </button>
          </div>

          {/* Shop vs Owned Toggle */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#07090F] border border-white/[0.08]">
            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                setBentoSkinTab('shop');
              }}
              className={`min-h-[40px] rounded-lg text-xs font-extrabold uppercase tracking-wider transition-colors ${
                bentoSkinTab === 'shop'
                  ? 'bg-[#00D4FF] text-[#07090F]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Shop ({HAND_SKINS.length})
            </button>
            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                setBentoSkinTab('owned');
              }}
              className={`min-h-[40px] rounded-lg text-xs font-extrabold uppercase tracking-wider transition-colors ${
                bentoSkinTab === 'owned'
                  ? 'bg-[#22C55E] text-[#07090F]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Owned ({account.unlockedSkins.length})
            </button>
          </div>

          {/* 2-Column Scrollable Skins Bento Grid */}
          <div className="grid grid-cols-2 gap-2.5 max-h-[420px] overflow-y-auto touch-auto pr-0.5">
            {displayedSkins.map((skin) => {
              const owned = account.unlockedSkins.includes(skin.id);
              const equipped = account.equippedSkin === skin.id;
              const bal =
                skin.currency === 'gold' ? account.coins : account.silverCoins;
              const canAfford = bal >= skin.price;

              return (
                <div
                  key={skin.id}
                  className={`rounded-xl p-2.5 bg-[#07090F]/85 border flex flex-col gap-2 transition-all ${
                    equipped
                      ? 'border-[#22C55E]/70 shadow-[0_0_12px_rgba(34,197,94,0.18)]'
                      : 'border-white/[0.08] hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold border uppercase ${RARITY_BADGE[skin.rarity]}`}
                    >
                      {skin.rarity}
                    </span>
                    {owned ? (
                      <span className="text-[9px] font-black uppercase text-[#22C55E]">
                        OWNED
                      </span>
                    ) : (
                      <CurrencyBadge
                        currency={skin.currency}
                        amount={skin.price}
                        compact
                      />
                    )}
                  </div>

                  <div className="h-16 rounded-lg bg-[#0F1624] border border-white/[0.06] flex items-center justify-center">
                    <HandSvg
                      value={6}
                      skinId={skin.id}
                      orientation="north"
                      cuffColorOverride={account.team.color}
                      size={56}
                    />
                  </div>

                  <div
                    className="text-base font-black uppercase tracking-wide text-white truncate leading-none"
                    style={{ fontFamily: THEME.displayFont }}
                  >
                    {skin.name}
                  </div>

                  {equipped ? (
                    <button
                      type="button"
                      disabled
                      className="w-full min-h-[44px] rounded-lg bg-[#22C55E]/15 border border-[#22C55E]/60 text-[#22C55E] font-extrabold text-[11px] uppercase flex items-center justify-center gap-1"
                    >
                      <Check size={13} />
                      EQUIPPED
                    </button>
                  ) : owned ? (
                    <button
                      type="button"
                      onClick={() => onEquipSkin(skin.id)}
                      className="w-full min-h-[44px] rounded-lg bg-[#00D4FF] hover:bg-cyan-300 text-[#07090F] font-black text-[11px] uppercase tracking-wider"
                    >
                      EQUIP
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        onRequestBuySkin(skin);
                      }}
                      className={`w-full min-h-[44px] rounded-lg font-black text-[11px] uppercase tracking-wider flex items-center justify-center gap-1 ${
                        canAfford
                          ? skin.currency === 'gold'
                            ? 'bg-[#F5B942] hover:bg-amber-300 text-[#07090F]'
                            : 'bg-slate-200 hover:bg-white text-[#07090F]'
                          : 'bg-slate-900 hover:bg-slate-800 border border-[#EF4444]/50 text-rose-300'
                      }`}
                    >
                      {!canAfford && <Lock size={12} />}
                      BUY
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* ------------------------------------------------------------------ */}
        {/* CARD 2 — TEAM HUB CARD                                             */}
        {/* ------------------------------------------------------------------ */}
        <section className="rounded-2xl bg-[#0F1624]/80 backdrop-blur-md border border-white/[0.08] p-4 shadow-xl flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#00D4FF]/15 border border-[#00D4FF]/40 flex items-center justify-center text-[#00D4FF] shrink-0">
                <Shield size={16} />
              </div>
              <div className="min-w-0">
                <h2
                  className="text-2xl font-black uppercase tracking-wide text-white leading-none truncate"
                  style={{ fontFamily: THEME.displayFont }}
                >
                  Team Hub
                </h2>
                <div className="text-[11px] text-slate-400 font-semibold">
                  {activeTeam ? 'Active Local Squad' : 'Free Agent Status'}
                </div>
              </div>
            </div>

            <span className="px-2 py-0.5 rounded-full bg-[#00D4FF]/10 border border-[#00D4FF]/35 text-[#00D4FF] text-[10px] font-bold whitespace-nowrap">
              Same browser/device only
            </span>
          </div>

          {/* Active Squad Identity Box */}
          <div className="rounded-xl bg-[#07090F]/85 border border-white/[0.08] p-3.5 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center border-2 shrink-0"
                style={{
                  backgroundColor: `${account.team.color}20`,
                  borderColor: account.team.color,
                }}
              >
                <EmblemSvg
                  emblem={account.team.emblem}
                  color={account.team.color}
                  size={28}
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="px-1.5 py-0.5 rounded text-[10px] font-black uppercase text-[#07090F]"
                    style={{ backgroundColor: account.team.color }}
                  >
                    {account.team.tag}
                  </span>
                  <span
                    className="text-xl font-black uppercase text-white truncate leading-none"
                    style={{ fontFamily: THEME.displayFont }}
                  >
                    {account.team.name}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-1">
                  <Crown size={12} className="text-[#F5B942] shrink-0" />
                  <span className="truncate">
                    CPT:{' '}
                    <strong className="text-slate-200">
                      {account.team.players.find(
                        (p) => p.id === account.team.captainId
                      )?.name ??
                        account.team.players[0]?.name ??
                        'Captain'}
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Local-Only Invite Code Row */}
            {activeTeam ? (
              <div className="rounded-lg bg-[#0F1624] border border-[#F5B942]/35 p-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#F5B942]">
                    Local Invite Code
                  </div>
                  <div className="text-base font-mono font-black tracking-widest text-white truncate">
                    {activeTeam.inviteCode}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    gameAudio.playCrispClick();
                    const ok = await copyQuick(activeTeam.inviteCode);
                    onNotify(
                      ok
                        ? `Copied invite code: ${activeTeam.inviteCode}`
                        : `Code: ${activeTeam.inviteCode}`
                    );
                  }}
                  className="min-h-[42px] px-3 rounded-lg bg-[#F5B942] hover:bg-amber-300 text-[#07090F] font-black text-xs uppercase tracking-wider flex items-center gap-1 shrink-0"
                >
                  <IconCopy size={13} />
                  Copy
                </button>
              </div>
            ) : (
              <div className="rounded-lg bg-[#0F1624] border border-white/[0.08] p-2.5 text-xs text-slate-400">
                Create a squad to generate a local invite code or join an
                existing team on this browser.
              </div>
            )}

            {/* Squad Member Chips (3-5 players) */}
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Active Squad ({account.team.players.length}/5)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {account.team.players.map((p, i) => {
                  const isCap = p.id === account.team.captainId;
                  return (
                    <span
                      key={p.id}
                      className={`px-2 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 ${
                        isCap
                          ? 'bg-[#F5B942]/15 border-[#F5B942]/50 text-[#F5B942]'
                          : 'bg-[#0F1624] border-white/[0.08] text-slate-200'
                      }`}
                    >
                      <span className="text-[10px] opacity-60">#{i + 1}</span>
                      <span>{p.name}</span>
                      {isCap && <Crown size={11} />}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Quick Team Actions (>= 48px) */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                onOpenTeam('my_team');
              }}
              className="min-h-[48px] px-2 rounded-xl bg-[#00D4FF]/15 hover:bg-[#00D4FF]/25 border border-[#00D4FF]/50 text-[#00D4FF] font-extrabold text-xs uppercase tracking-wider"
            >
              My Team
            </button>
            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                onOpenTeam('create_team');
              }}
              className="min-h-[48px] px-2 rounded-xl bg-[#22C55E]/15 hover:bg-[#22C55E]/25 border border-[#22C55E]/50 text-[#22C55E] font-extrabold text-xs uppercase tracking-wider"
            >
              Create
            </button>
            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                onOpenTeam('join_team');
              }}
              className="min-h-[48px] px-2 rounded-xl bg-[#F5B942]/15 hover:bg-[#F5B942]/25 border border-[#F5B942]/50 text-[#F5B942] font-extrabold text-xs uppercase tracking-wider"
            >
              Join Code
            </button>
          </div>
        </section>

        {/* ------------------------------------------------------------------ */}
        {/* CARD 3 — PROFILE, RECENT RESULTS, TOURNAMENT & DEMO LOGIN NOTICE   */}
        {/* ------------------------------------------------------------------ */}
        <section className="rounded-2xl bg-[#0F1624]/80 backdrop-blur-md border border-white/[0.08] p-4 shadow-xl flex flex-col gap-3.5">
          {/* Compact Player Profile + Demo localStorage Login Indicator */}
          <div className="rounded-xl bg-[#07090F]/85 border border-white/[0.08] p-3 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center border shrink-0"
                  style={{
                    backgroundColor: `${rankInfo.rankColor}20`,
                    borderColor: `${rankInfo.rankColor}80`,
                    color: rankInfo.rankColor,
                  }}
                >
                  <User size={18} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-extrabold text-white truncate">
                      {account.displayName}
                    </span>
                    <span
                      className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase text-[#07090F] shrink-0"
                      style={{ backgroundColor: rankInfo.rankColor }}
                    >
                      {rankInfo.rankTitle} · Lv {rankInfo.level}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-400 truncate">
                    {account.isGuest ? 'Guest' : `@${account.username}`} ·{' '}
                    <span className="text-[#F5B942]">{account.playerId}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  onOpenAuth();
                }}
                className="min-h-[40px] px-2.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.10] text-[11px] font-bold text-slate-200 shrink-0"
              >
                {account.isGuest ? 'Login' : 'Switch'}
              </button>
            </div>

            {/* Clear Demo localStorage Login indicator */}
            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#F5B942]/10 border border-[#F5B942]/30 text-[10px] font-bold text-[#F5B942]">
              <span className="flex items-center gap-1.5 min-w-0">
                <Info size={12} className="shrink-0" />
                <span className="truncate">
                  Demo localStorage Login · Saved locally in this browser
                </span>
              </span>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  onOpenProfile('settings');
                }}
                className="underline hover:text-white shrink-0"
              >
                Settings
              </button>
            </div>
          </div>

          {/* Recent Match Results Pills (W / L / T) */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                Recent Match Results
              </span>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  onOpenProfile('overview');
                }}
                className="text-[11px] font-bold text-[#00D4FF] hover:text-cyan-200"
              >
                Career Stats →
              </button>
            </div>

            {account.matchHistory.length === 0 ? (
              <div className="rounded-xl bg-[#07090F]/70 border border-white/[0.06] px-3 py-2.5 text-[11px] text-slate-400">
                No fixtures completed yet — launch a match to build your W/L
                streak!
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {account.matchHistory.slice(0, 6).map((rec) => {
                  const pillStyle =
                    rec.outcome === 'win'
                      ? 'bg-[#22C55E]/15 border-[#22C55E]/60 text-[#22C55E]'
                      : rec.outcome === 'tie'
                        ? 'bg-[#F5B942]/15 border-[#F5B942]/60 text-[#F5B942]'
                        : 'bg-[#EF4444]/15 border-[#EF4444]/60 text-[#EF4444]';
                  const letter =
                    rec.outcome === 'win'
                      ? 'W'
                      : rec.outcome === 'tie'
                        ? 'T'
                        : 'L';
                  return (
                    <div
                      key={rec.id}
                      title={`${rec.teamTag} ${rec.playerRuns}/${rec.playerWickets} vs ${rec.rivalTag} ${rec.rivalRuns}/${rec.rivalWickets}`}
                      className={`px-2 py-1 rounded-lg border text-[11px] font-extrabold flex items-center gap-1.5 ${pillStyle}`}
                    >
                      <span className="font-black">{letter}</span>
                      <span className="text-[10px] text-slate-200 font-semibold">
                        {rec.playerRuns}/{rec.playerWickets} vs {rec.rivalTag}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Active Tournament Card (3-Round Knockout Cup) */}
          <div className="rounded-xl bg-gradient-to-br from-[#F5B942]/15 via-[#07090F]/90 to-[#00D4FF]/10 border border-[#F5B942]/40 p-3.5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <img
                  src="assets/images/championship_trophy.png"
                  alt="Floodlight Cup Trophy"
                  className="w-10 h-10 object-contain shrink-0 drop-shadow-[0_0_10px_rgba(245,185,66,0.45)]"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-black uppercase tracking-widest text-[#F5B942]">
                      Active Tournament
                    </span>
                    {cup.cupsWon > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-[#F5B942]/20 text-[#F5B942] text-[9px] font-black">
                        {cup.cupsWon}x Champ
                      </span>
                    )}
                  </div>
                  <h3
                    className="text-xl font-black uppercase text-white leading-tight truncate"
                    style={{ fontFamily: THEME.displayFont }}
                  >
                    {cup.name}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  onOpenTournaments();
                }}
                className="text-[11px] font-extrabold text-[#00D4FF] hover:text-cyan-200 shrink-0"
              >
                Bracket →
              </button>
            </div>

            {/* 3-Round Progress Tracker */}
            <div className="grid grid-cols-3 gap-1.5">
              {cup.rounds.map((rd) => {
                const rv =
                  RIVAL_TEAMS.find((r) => r.id === rd.rivalId) ??
                  RIVAL_TEAMS[0];
                const style =
                  rd.status === 'won'
                    ? 'bg-[#22C55E]/20 border-[#22C55E]/60 text-[#22C55E]'
                    : rd.status === 'current'
                      ? 'bg-[#00D4FF]/20 border-[#00D4FF] text-white'
                      : rd.status === 'lost'
                        ? 'bg-[#EF4444]/20 border-[#EF4444]/60 text-[#EF4444]'
                        : 'bg-[#07090F]/80 border-white/[0.08] text-slate-500';
                return (
                  <div
                    key={rd.roundIndex}
                    className={`rounded-lg border p-1.5 text-center ${style}`}
                  >
                    <div className="text-[9px] font-black uppercase tracking-wider">
                      {rd.shortLabel}
                    </div>
                    <div className="text-[11px] font-extrabold truncate">
                      {rd.status === 'won'
                        ? 'WON ✓'
                        : rd.status === 'lost'
                          ? 'OUT'
                          : `vs ${rv.tag}`}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-300">
              <span>Prize Pool (Free Virtual):</span>
              <span className="font-black text-[#F5B942]">
                +{cup.prizeGold}G · +{cup.prizeSilver}S
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                gameAudio.playConfirmSelect();
                if (cup.status === 'active') {
                  onPlayTournamentRound();
                } else {
                  onOpenTournaments();
                }
              }}
              className="w-full min-h-[48px] rounded-xl bg-[#F5B942] hover:bg-amber-300 text-[#07090F] font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg"
            >
              <Trophy size={16} />
              {cup.status === 'active'
                ? `Play ${activeCupRound.roundName} vs ${cupRival.tag}`
                : cup.status === 'won'
                  ? 'Cup Won! Start Next Season'
                  : 'Restart Knockout Cup'}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};

// ============================================================================
// DEDICATED TOURNAMENTS VIEW (3-Round Floodlight Knockout Cup)
// ============================================================================

export interface TournamentsViewProps {
  account: UserAccount;
  onPlayRound: () => void;
  onStartFreshCup: (fmt: MatchFormatId, diff: DifficultyId) => void;
}

export const TournamentsView: React.FC<TournamentsViewProps> = ({
  account,
  onPlayRound,
  onStartFreshCup,
}) => {
  const cup = account.tournament;
  const [newFormat, setNewFormat] = useState<MatchFormatId>(cup.formatId);
  const [newDifficulty, setNewDifficulty] = useState<DifficultyId>(
    cup.difficultyId
  );

  const currentRound = cup.rounds[cup.currentRoundIndex] ?? cup.rounds[0];
  const currentRival =
    RIVAL_TEAMS.find((r) => r.id === currentRound?.rivalId) ?? RIVAL_TEAMS[0];
  const cupFmt =
    MATCH_FORMATS.find((f) => f.id === cup.formatId) ?? MATCH_FORMATS[2];
  const cupDiff =
    DIFFICULTY_TIERS.find((d) => d.id === cup.difficultyId) ??
    DIFFICULTY_TIERS[1];

  return (
    <div className="w-full max-w-5xl mx-auto p-3 sm:p-5 flex flex-col gap-4 pb-8">
      {/* Cup Hero Header */}
      <div className="rounded-2xl bg-[#0F1624]/80 backdrop-blur-md border border-[#F5B942]/35 p-4 sm:p-5 shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#07090F] border border-[#F5B942]/40 flex items-center justify-center shrink-0 p-2">
            <img
              src="assets/images/championship_trophy.png"
              alt="Championship Trophy"
              className="w-full h-full object-contain drop-shadow-[0_0_12px_rgba(245,185,66,0.5)]"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full bg-[#F5B942]/15 border border-[#F5B942]/50 text-[#F5B942] text-[10px] font-black uppercase tracking-widest">
                Single-Player Knockout
              </span>
              <span className="px-2 py-0.5 rounded-full bg-white/[0.06] text-slate-300 text-[10px] font-bold">
                {cupFmt.name} · {cupDiff.name}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#22C55E] text-[10px] font-extrabold">
                Trophies Won: {cup.cupsWon}
              </span>
            </div>
            <h1
              className="text-3xl sm:text-4xl font-black uppercase tracking-wide text-white leading-none"
              style={{ fontFamily: THEME.displayFont }}
            >
              {cup.name}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Defeat 3 international city rivals in a row — Quarterfinal,
              Semifinal, and Final — to claim{' '}
              <strong className="text-[#F5B942]">
                +{cup.prizeGold} Gold &amp; +{cup.prizeSilver} Silver Coins
              </strong>{' '}
              plus bonus XP!
            </p>
          </div>
        </div>

        {cup.status === 'active' ? (
          <button
            type="button"
            onClick={() => {
              gameAudio.playConfirmSelect();
              onPlayRound();
            }}
            className="w-full sm:w-auto min-h-[52px] px-6 rounded-xl bg-gradient-to-r from-[#00D4FF] to-[#F5B942] hover:brightness-110 text-[#07090F] font-black text-base uppercase tracking-wider flex items-center justify-center gap-2 shrink-0"
          >
            <Play size={18} />
            Play {currentRound.roundName}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              gameAudio.playConfirmSelect();
              onStartFreshCup(newFormat, newDifficulty);
            }}
            className="w-full sm:w-auto min-h-[52px] px-6 rounded-xl bg-[#22C55E] hover:bg-emerald-400 text-[#07090F] font-black text-base uppercase tracking-wider flex items-center justify-center gap-2 shrink-0"
          >
            <RotateCw size={18} />
            Start New Cup
          </button>
        )}
      </div>

      {/* Cup Status Banner */}
      {cup.status === 'won' && (
        <div className="rounded-2xl bg-[#22C55E]/15 border border-[#22C55E]/60 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Trophy size={26} className="text-[#F5B942]" />
            <div>
              <div
                className="text-2xl font-black uppercase text-[#22C55E] leading-none"
                style={{ fontFamily: THEME.displayFont }}
              >
                CHAMPIONS OF THE FLOODLIGHT CUP!
              </div>
              <div className="text-xs text-slate-200 mt-0.5">
                {account.team.name} swept all 3 knockout rounds! Start a fresh
                bracket below to defend your title.
              </div>
            </div>
          </div>
        </div>
      )}

      {cup.status === 'eliminated' && (
        <div className="rounded-2xl bg-[#EF4444]/15 border border-[#EF4444]/60 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div
              className="text-2xl font-black uppercase text-[#EF4444] leading-none"
              style={{ fontFamily: THEME.displayFont }}
            >
              KNOCKED OUT IN THE {currentRound.roundName.toUpperCase()}
            </div>
            <div className="text-xs text-slate-200 mt-0.5">
              Regroup and launch a new 3-round bracket anytime — zero entry fee!
            </div>
          </div>
        </div>
      )}

      {/* 3-Round Visual Knockout Bracket */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {cup.rounds.map((rd) => {
          const rival =
            RIVAL_TEAMS.find((r) => r.id === rd.rivalId) ?? RIVAL_TEAMS[0];
          const isCurrent = cup.status === 'active' && rd.status === 'current';
          const borderStyle =
            rd.status === 'won'
              ? 'border-[#22C55E]/70 bg-[#22C55E]/5'
              : isCurrent
                ? 'border-[#00D4FF] bg-[#00D4FF]/10 shadow-[0_0_24px_rgba(0,212,255,0.16)]'
                : rd.status === 'lost'
                  ? 'border-[#EF4444]/70 bg-[#EF4444]/5'
                  : 'border-white/[0.08] bg-[#0F1624]/70 opacity-80';

          return (
            <div
              key={rd.roundIndex}
              className={`rounded-2xl border p-4 backdrop-blur-md flex flex-col gap-3 ${borderStyle}`}
            >
              <div className="flex items-center justify-between">
                <span
                  className="text-xl font-black uppercase tracking-wider text-white"
                  style={{ fontFamily: THEME.displayFont }}
                >
                  Round {rd.roundIndex + 1} · {rd.roundName}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                    rd.status === 'won'
                      ? 'bg-[#22C55E]/20 text-[#22C55E]'
                      : isCurrent
                        ? 'bg-[#00D4FF]/20 text-[#00D4FF]'
                        : rd.status === 'lost'
                          ? 'bg-[#EF4444]/20 text-[#EF4444]'
                          : 'bg-white/[0.06] text-slate-400'
                  }`}
                >
                  {rd.status === 'won'
                    ? 'ADVANCED'
                    : isCurrent
                      ? 'UP NEXT'
                      : rd.status === 'lost'
                        ? 'ELIMINATED'
                        : 'LOCKED'}
                </span>
              </div>

              {/* Matchup Card */}
              <div className="rounded-xl bg-[#07090F]/85 border border-white/[0.08] p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <EmblemSvg
                      emblem={account.team.emblem}
                      color={account.team.color}
                      size={18}
                    />
                    <span className="text-xs font-extrabold text-white truncate">
                      {account.team.name}
                    </span>
                  </div>
                  <span className="text-xs font-black text-[#F5B942]">
                    {rd.playerScore ?? '—'}
                  </span>
                </div>

                <div className="border-t border-white/[0.06]" />

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <EmblemSvg
                      emblem={rival.emblem}
                      color={rival.color}
                      size={18}
                    />
                    <span className="text-xs font-extrabold text-slate-200 truncate">
                      {rival.name}
                    </span>
                  </div>
                  <span className="text-xs font-black text-slate-300">
                    {rd.rivalScore ?? '—'}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400 font-semibold">
                  Round Bonus
                </span>
                <span className="font-black text-[#F5B942]">
                  +{rd.rewardGold}G · +{rd.rewardSilver}S
                </span>
              </div>

              {isCurrent && (
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playConfirmSelect();
                    onPlayRound();
                  }}
                  className="mt-auto w-full min-h-[48px] rounded-xl bg-[#00D4FF] hover:bg-cyan-300 text-[#07090F] font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5"
                >
                  <Play size={15} />
                  Play vs {currentRival.tag}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Configure & Reset Cup Panel */}
      <div className="rounded-2xl bg-[#0F1624]/80 backdrop-blur-md border border-white/[0.08] p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              className="text-xl font-black uppercase text-white"
              style={{ fontFamily: THEME.displayFont }}
            >
              Configure New Cup Run
            </h2>
            <p className="text-xs text-slate-400">
              Free single-player tournament entry. Pick format &amp; difficulty
              to draw a fresh 3-rival knockout bracket.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              gameAudio.playConfirmSelect();
              onStartFreshCup(newFormat, newDifficulty);
            }}
            className="min-h-[48px] px-4 rounded-xl bg-[#F5B942] hover:bg-amber-300 text-[#07090F] font-black text-xs uppercase tracking-wider flex items-center gap-1.5"
          >
            <RotateCw size={14} />
            Start Fresh Bracket
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-wrap gap-1.5">
            {MATCH_FORMATS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setNewFormat(f.id);
                }}
                className={`min-h-[42px] px-3 rounded-xl border text-xs font-extrabold ${
                  newFormat === f.id
                    ? 'bg-[#00D4FF]/20 border-[#00D4FF] text-[#00D4FF]'
                    : 'bg-[#07090F] border-white/[0.08] text-slate-300'
                }`}
              >
                {f.name}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {DIFFICULTY_TIERS.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setNewDifficulty(d.id);
                }}
                className={`min-h-[42px] px-3 rounded-xl border text-xs font-extrabold ${
                  newDifficulty === d.id
                    ? 'bg-[#F5B942]/20 border-[#F5B942] text-[#F5B942]'
                    : 'bg-[#07090F] border-white/[0.08] text-slate-300'
                }`}
              >
                {d.name} ({d.coinMultiplier}x)
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// DEDICATED RANKINGS VIEW (Single-Player International City League Standings)
// ============================================================================

export interface RankingsViewProps {
  account: UserAccount;
  allTeams: TeamRecord[];
  onChallengeRival: (rivalId: string) => void;
}

interface LeagueRow {
  id: string;
  name: string;
  tag: string;
  cityLabel: string;
  color: string;
  emblem: RivalTeamDef['emblem'];
  isPlayerTeam: boolean;
  isLocalTeam: boolean;
  rivalId?: string;
  matches: number;
  wins: number;
  losses: number;
  ties: number;
  runs: number;
  nrr: number;
  points: number;
}

const RIVAL_BASELINES: Record<
  string,
  { matches: number; wins: number; losses: number; runs: number; nrr: number }
> = {
  syd: { matches: 6, wins: 4, losses: 2, runs: 214, nrr: 0.84 },
  ldn: { matches: 6, wins: 4, losses: 2, runs: 198, nrr: 0.42 },
  chn: { matches: 6, wins: 5, losses: 1, runs: 242, nrr: 1.35 },
  cpt: { matches: 6, wins: 3, losses: 3, runs: 186, nrr: 0.08 },
  kgn: { matches: 6, wins: 3, losses: 3, runs: 191, nrr: -0.15 },
  wlg: { matches: 6, wins: 2, losses: 4, runs: 162, nrr: -0.68 },
};

export const RankingsView: React.FC<RankingsViewProps> = ({
  account,
  allTeams,
  onChallengeRival,
}) => {
  const rows: LeagueRow[] = useMemo(() => {
    const list: LeagueRow[] = [];

    // 1. Add all local browser teams (highlighting the player's active team)
    for (const t of allTeams) {
      const isMine = t.teamId === account.activeTeamId;
      const m = t.stats.matches;
      const w = t.stats.wins;
      const l = t.stats.losses;
      const ti = t.stats.ties;
      const pts = w * 2 + ti;
      const avgRuns = m > 0 ? t.stats.totalRuns / m : 0;
      const nrr =
        m > 0
          ? Number((((w - l) * 0.45 + (avgRuns - 25) * 0.03)).toFixed(2))
          : 0;
      list.push({
        id: t.teamId,
        name: t.name,
        tag: t.tag,
        cityLabel: isMine ? 'Your Active Squad' : 'Local Browser Team',
        color: t.color,
        emblem: t.emblem,
        isPlayerTeam: isMine,
        isLocalTeam: true,
        matches: m,
        wins: w,
        losses: l,
        ties: ti,
        runs: t.stats.totalRuns,
        nrr,
        points: pts,
      });
    }

    // If player is a Free Agent (no activeTeamId), still display their current XI
    if (!account.activeTeamId) {
      const m = account.stats.matches;
      const w = account.stats.wins;
      const l = account.stats.losses;
      const ti = account.stats.ties;
      const pts = w * 2 + ti;
      const nrr =
        m > 0
          ? Number(((w - l) * 0.45 + (account.stats.totalRuns / m - 25) * 0.03).toFixed(2))
          : 0;
      list.push({
        id: 'player_free_agent',
        name: account.team.name,
        tag: account.team.tag,
        cityLabel: 'Your Active Squad',
        color: account.team.color,
        emblem: account.team.emblem,
        isPlayerTeam: true,
        isLocalTeam: true,
        matches: m,
        wins: w,
        losses: l,
        ties: ti,
        runs: account.stats.totalRuns,
        nrr,
        points: pts,
      });
    }

    // 2. Add the 6 International City Rivals dynamically adjusted by player's match history
    for (const r of RIVAL_TEAMS) {
      const base = RIVAL_BASELINES[r.id] ?? {
        matches: 6,
        wins: 3,
        losses: 3,
        runs: 180,
        nrr: 0,
      };
      const vsMatches = account.matchHistory.filter((h) => h.rivalId === r.id);
      const extraWins = vsMatches.filter((h) => h.outcome === 'loss').length;
      const extraLosses = vsMatches.filter((h) => h.outcome === 'win').length;
      const extraTies = vsMatches.filter((h) => h.outcome === 'tie').length;
      const extraRuns = vsMatches.reduce((acc, h) => acc + h.rivalRuns, 0);

      const matches = base.matches + vsMatches.length;
      const wins = base.wins + extraWins;
      const losses = base.losses + extraLosses;
      const ties = extraTies;
      const runs = base.runs + extraRuns;
      const points = wins * 2 + ties;
      const nrr = Number(
        (base.nrr + (extraWins - extraLosses) * 0.18).toFixed(2)
      );

      list.push({
        id: `rival_${r.id}`,
        name: r.name,
        tag: r.tag,
        cityLabel: r.city,
        color: r.color,
        emblem: r.emblem,
        isPlayerTeam: false,
        isLocalTeam: false,
        rivalId: r.id,
        matches,
        wins,
        losses,
        ties,
        runs,
        nrr,
        points,
      });
    }

    return list.sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.nrr !== a.nrr) return b.nrr - a.nrr;
      return b.runs - a.runs;
    });
  }, [account, allTeams]);

  const playerPos = rows.findIndex((r) => r.isPlayerTeam) + 1;

  return (
    <div className="w-full max-w-5xl mx-auto p-3 sm:p-5 flex flex-col gap-4 pb-8">
      <div className="rounded-2xl bg-[#0F1624]/80 backdrop-blur-md border border-white/[0.08] p-4 sm:p-5 shadow-xl flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#00D4FF]/15 border border-[#00D4FF]/40 text-[#00D4FF] text-[10px] font-black uppercase tracking-widest mb-1">
            <Activity size={12} />
            Single-Player City League
          </div>
          <h1
            className="text-3xl sm:text-4xl font-black uppercase tracking-wide text-white leading-none"
            style={{ fontFamily: THEME.displayFont }}
          >
            International City Rankings
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Live table comparing your custom squad and local browser teams
            against all 6 International City Rivals. Win = 2 pts, Tie = 1 pt.
          </p>
        </div>

        <div className="rounded-xl bg-[#07090F] border border-[#F5B942]/40 px-4 py-2.5 text-center">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Your Position
          </div>
          <div
            className="text-3xl font-black text-[#F5B942] leading-none"
            style={{ fontFamily: THEME.displayFont }}
          >
            #{playerPos || '—'}{' '}
            <span className="text-xs text-slate-400 font-bold">
              / {rows.length}
            </span>
          </div>
        </div>
      </div>

      {/* Responsive Standings Table */}
      <div className="rounded-2xl bg-[#0F1624]/80 backdrop-blur-md border border-white/[0.08] overflow-hidden shadow-xl">
        <div className="w-full overflow-x-auto touch-auto">
          <table className="w-full text-left border-collapse min-w-[540px]">
            <thead>
              <tr className="bg-[#07090F]/90 border-b border-white/[0.08] text-[10px] font-black uppercase tracking-widest text-slate-400">
                <th className="py-3 px-3">#</th>
                <th className="py-3 px-3">Squad</th>
                <th className="py-3 px-2 text-center">M</th>
                <th className="py-3 px-2 text-center">W</th>
                <th className="py-3 px-2 text-center">L</th>
                <th className="py-3 px-2 text-center">RUNS</th>
                <th className="py-3 px-2 text-center">NRR</th>
                <th className="py-3 px-3 text-center">PTS</th>
                <th className="py-3 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr
                  key={row.id}
                  className={`border-b border-white/[0.05] transition-colors ${
                    row.isPlayerTeam
                      ? 'bg-[#00D4FF]/10'
                      : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <td className="py-3 px-3">
                    <span
                      className={`inline-flex w-7 h-7 rounded-lg items-center justify-center text-xs font-black ${
                        idx === 0
                          ? 'bg-[#F5B942] text-[#07090F]'
                          : idx === 1
                            ? 'bg-slate-300 text-[#07090F]'
                            : idx === 2
                              ? 'bg-amber-700 text-white'
                              : 'bg-white/[0.05] text-slate-300'
                      }`}
                    >
                      {idx + 1}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-9 h-9 rounded-lg flex items-center justify-center border shrink-0"
                        style={{
                          backgroundColor: `${row.color}20`,
                          borderColor: row.color,
                        }}
                      >
                        <EmblemSvg
                          emblem={row.emblem}
                          color={row.color}
                          size={18}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-extrabold text-white truncate">
                            {row.name}
                          </span>
                          <span
                            className="px-1.5 py-0.5 rounded text-[9px] font-black text-[#07090F]"
                            style={{ backgroundColor: row.color }}
                          >
                            {row.tag}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 font-semibold">
                          {row.cityLabel}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-2 text-center text-xs font-bold text-slate-300">
                    {row.matches}
                  </td>
                  <td className="py-3 px-2 text-center text-xs font-extrabold text-[#22C55E]">
                    {row.wins}
                  </td>
                  <td className="py-3 px-2 text-center text-xs font-extrabold text-[#EF4444]">
                    {row.losses}
                  </td>
                  <td className="py-3 px-2 text-center text-xs font-bold text-[#F5B942]">
                    {row.runs}
                  </td>
                  <td className="py-3 px-2 text-center text-xs font-mono font-bold text-slate-300">
                    {row.nrr >= 0 ? `+${row.nrr.toFixed(2)}` : row.nrr.toFixed(2)}
                  </td>
                  <td className="py-3 px-3 text-center">
                    <span
                      className="text-xl font-black text-white"
                      style={{ fontFamily: THEME.displayFont }}
                    >
                      {row.points}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right">
                    {row.rivalId ? (
                      <button
                        type="button"
                        onClick={() => {
                          gameAudio.playConfirmSelect();
                          onChallengeRival(row.rivalId!);
                        }}
                        className="min-h-[38px] px-3 rounded-lg bg-[#00D4FF]/15 hover:bg-[#00D4FF] border border-[#00D4FF]/50 text-[#00D4FF] hover:text-[#07090F] font-extrabold text-[11px] uppercase tracking-wider transition-colors"
                      >
                        Challenge
                      </button>
                    ) : (
                      <span className="px-2 py-1 rounded bg-white/[0.06] text-[10px] font-bold text-slate-400 uppercase">
                        {row.isPlayerTeam ? 'You' : 'Local'}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
