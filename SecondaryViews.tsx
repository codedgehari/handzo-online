import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Crown,
  Info,
  Lock,
  Package,
  Plus,
  RotateCw,
  Settings,
  Shield,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  User,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  EMBLEM_OPTIONS,
  EmblemId,
  getConfig,
  HAND_SKINS,
  HandSkinDef,
  JERSEY_COLORS,
  MATCH_FORMATS,
  SkinCurrency,
  SkinRarity,
  THEME,
} from './constants';
import {
  CustomTeam,
  generateUniquePlayerId,
  normalizeInviteCode,
  normalizePlayerId,
  ProfileSubTab,
  RewardedAdReason,
  ShopSubTab,
  SquadPlayer,
  TeamMatchRecord,
  TeamRecord,
  TeamSubTab,
  UserAccount,
} from './gameTypes';
import { EmblemSvg, HandSvg } from './HandSvg';
import { gameAudio } from './utils/helper';
import { CloudSyncStatus } from './utils/supabaseSync';

const RARITY_STYLES: Record<SkinRarity, string> = {
  Common: 'bg-slate-800/90 text-slate-200 border-slate-600/60',
  Rare: 'bg-cyan-950/90 text-[#00D4FF] border-[#00D4FF]/50',
  Epic: 'bg-purple-950/90 text-purple-200 border-purple-400/60',
  Legendary: 'bg-amber-950/90 text-[#F5B942] border-[#F5B942]/80',
};

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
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

export const CurrencyBadge: React.FC<{
  currency: SkinCurrency;
  amount: number;
  compact?: boolean;
}> = ({ currency, amount, compact = false }) => {
  const isGold = currency === 'gold';
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-lg border font-black whitespace-nowrap ${
        compact ? 'px-1.5 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      } ${
        isGold
          ? 'bg-amber-500/15 border-amber-400/60 text-amber-300'
          : 'bg-slate-400/15 border-slate-300/60 text-slate-200'
      }`}
    >
      <span
        className={`inline-block w-2.5 h-2.5 rounded-full shrink-0 ${
          isGold
            ? 'bg-gradient-to-br from-amber-200 to-amber-500'
            : 'bg-gradient-to-br from-white to-slate-400'
        }`}
      />
      <span>{amount}</span>
      {!compact && <span>{isGold ? 'Gold' : 'Silver'}</span>}
    </span>
  );
};

export const MatchHistoryList: React.FC<{
  records: TeamMatchRecord[];
  emptyMessage: string;
}> = ({ records, emptyMessage }) => {
  if (!records.length) {
    return (
      <div className="rounded-xl bg-[#0B1220] border border-slate-800 p-4 text-center text-xs text-slate-400">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {records.map((rec) => {
        const fmt =
          MATCH_FORMATS.find((f) => f.id === rec.formatId)?.name ??
          rec.formatId;
        const badgeClass =
          rec.outcome === 'win'
            ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
            : rec.outcome === 'tie'
              ? 'bg-amber-500/20 border-amber-400/60 text-amber-300'
              : 'bg-rose-500/20 border-rose-400/60 text-rose-300';
        const dateStr = (() => {
          try {
            return new Date(rec.playedAt).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
            });
          } catch {
            return '';
          }
        })();

        return (
          <div
            key={rec.id}
            className="rounded-xl bg-[#0B1220] border border-slate-800 p-3 flex flex-wrap items-center justify-between gap-2"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-extrabold text-white">
                  {rec.teamTag} vs {rec.rivalName} ({rec.rivalTag})
                </span>
                <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-800 text-sky-300">
                  {fmt} · {rec.difficultyId}
                </span>
              </div>
              <div className="text-xs text-slate-300 mt-1 font-semibold">
                <span className="text-amber-300">
                  {rec.teamTag} {rec.playerRuns}/{rec.playerWickets} (
                  {rec.playerOvers})
                </span>{' '}
                <span className="text-slate-500">vs</span>{' '}
                <span>
                  {rec.rivalTag} {rec.rivalRuns}/{rec.rivalWickets} (
                  {rec.rivalOvers})
                </span>
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">
                Captain/Player: {rec.playedByName}
                {dateStr ? ` · ${dateStr}` : ''}
              </div>
            </div>

            <span
              className={`px-2.5 py-1 rounded-lg border text-xs font-black uppercase tracking-wider shrink-0 ${badgeClass}`}
            >
              {rec.outcome === 'win'
                ? 'WIN'
                : rec.outcome === 'tie'
                  ? 'TIE'
                  : 'LOSS'}
            </span>
          </div>
        );
      })}
    </div>
  );
};

// ============================================================================
// TEAM MANAGER, CREATE TEAM & JOIN TEAM VIEW
// ============================================================================

export interface TeamManagerViewProps {
  activeSubTab: TeamSubTab;
  onChangeSubTab: (tab: TeamSubTab) => void;
  account: UserAccount;
  activeTeam: TeamRecord | null;
  allTeams: TeamRecord[];
  onUpdateTeam: (next: CustomTeam) => void;
  onCreateTeam: (payload: {
    name: string;
    tag: string;
    color: string;
    emblem: EmblemId;
    captainIndex: number;
    playerNames: string[];
  }) => string | null;
  onJoinTeam: (teamId: string) => void;
  onLeaveTeam: () => void;
  onNotify: (msg: string) => void;
}

export const TeamManagerView: React.FC<TeamManagerViewProps> = ({
  activeSubTab,
  onChangeSubTab,
  account,
  activeTeam,
  allTeams,
  onUpdateTeam,
  onCreateTeam,
  onJoinTeam,
  onLeaveTeam,
  onNotify,
}) => {
  // My Team editing state
  const [newPlayerName, setNewPlayerName] = useState('');
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);

  // Create Team form state
  const [createName, setCreateName] = useState('');
  const [createTag, setCreateTag] = useState('');
  const [createColor, setCreateColor] = useState(JERSEY_COLORS[0]);
  const [createEmblem, setCreateEmblem] = useState<EmblemId>('crown');
  const [createPlayers, setCreatePlayers] = useState<string[]>([
    account.displayName || 'Captain One',
    'Rohan Verma',
    'Alex Brooks',
  ]);
  const [createCaptainIdx, setCreateCaptainIdx] = useState(0);
  const [createError, setCreateError] = useState<string | null>(null);

  // Join Team lookup state
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinLookupError, setJoinLookupError] = useState<string | null>(null);
  const [lookedUpTeamId, setLookedUpTeamId] = useState<string | null>(null);

  const lookedUpTeam = useMemo(
    () => allTeams.find((t) => t.teamId === lookedUpTeamId) ?? null,
    [allTeams, lookedUpTeamId]
  );

  // My Team mutation helpers
  const updateField = <K extends keyof CustomTeam>(
    key: K,
    value: CustomTeam[K]
  ) => {
    if (!activeTeam) return;
    onUpdateTeam({
      name: activeTeam.name,
      tag: activeTeam.tag,
      color: activeTeam.color,
      emblem: activeTeam.emblem,
      captainId: activeTeam.captainId,
      players: activeTeam.players,
      [key]: value,
    });
  };

  const movePlayer = (index: number, delta: -1 | 1) => {
    if (!activeTeam) return;
    const target = index + delta;
    if (target < 0 || target >= activeTeam.players.length) return;
    const next = [...activeTeam.players];
    [next[index], next[target]] = [next[target], next[index]];
    gameAudio.playCrispClick();
    updateField('players', next);
  };

  const renamePlayer = (id: string, name: string) => {
    if (!activeTeam) return;
    const next = activeTeam.players.map((p) =>
      p.id === id ? { ...p, name: name.slice(0, 22) } : p
    );
    updateField('players', next);
  };

  const setCaptain = (id: string) => {
    gameAudio.playConfirmSelect();
    updateField('captainId', id);
  };

  const addPlayer = () => {
    if (!activeTeam || activeTeam.players.length >= 5) return;
    const trimmed =
      newPlayerName.trim() || `Player ${activeTeam.players.length + 1}`;
    const newP: SquadPlayer = {
      id: `p_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      name: trimmed.slice(0, 22),
      careerRuns: 0,
      careerWickets: 0,
      careerMatches: 0,
    };
    gameAudio.playConfirmSelect();
    updateField('players', [...activeTeam.players, newP]);
    setNewPlayerName('');
  };

  const removePlayer = (id: string) => {
    if (!activeTeam || activeTeam.players.length <= 3) return;
    const next = activeTeam.players.filter((p) => p.id !== id);
    const nextCap =
      activeTeam.captainId === id ? (next[0]?.id ?? '') : activeTeam.captainId;
    gameAudio.playCrispClick();
    onUpdateTeam({
      name: activeTeam.name,
      tag: activeTeam.tag,
      color: activeTeam.color,
      emblem: activeTeam.emblem,
      captainId: nextCap,
      players: next,
    });
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    const cleanName = createName.trim();
    const cleanTag = createTag
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 4);
    const cleanedPlayers = createPlayers
      .map((n, idx) => n.trim() || `Squad Player ${idx + 1}`)
      .slice(0, 5);

    if (cleanName.length < 2) {
      gameAudio.playErrorBuzz();
      setCreateError('Team Name must be at least 2 characters.');
      return;
    }
    if (cleanTag.length < 2 || cleanTag.length > 4) {
      gameAudio.playErrorBuzz();
      setCreateError('Team Short Name must be 2 to 4 letters/numbers.');
      return;
    }
    if (cleanedPlayers.length < 3 || cleanedPlayers.length > 5) {
      gameAudio.playErrorBuzz();
      setCreateError('Squad must have between 3 and 5 players.');
      return;
    }

    const err = onCreateTeam({
      name: cleanName,
      tag: cleanTag,
      color: createColor,
      emblem: createEmblem,
      captainIndex: Math.min(createCaptainIdx, cleanedPlayers.length - 1),
      playerNames: cleanedPlayers,
    });
    if (err) {
      gameAudio.playErrorBuzz();
      setCreateError(err);
    } else {
      gameAudio.playPowerupChime();
      setCreateName('');
      setCreateTag('');
      setCreatePlayers([
        account.displayName || 'Captain One',
        'Rohan Verma',
        'Alex Brooks',
      ]);
      setCreateCaptainIdx(0);
    }
  };

  const handleLookupCode = (overrideCode?: string) => {
    const raw = overrideCode !== undefined ? overrideCode : joinCodeInput;
    const normalized = normalizeInviteCode(raw);
    setJoinLookupError(null);

    if (!normalized) {
      setLookedUpTeamId(null);
      gameAudio.playErrorBuzz();
      setJoinLookupError('Please enter a Team Invitation Code (e.g. HC-7K2M-94).');
      return;
    }

    const found = allTeams.find(
      (t) =>
        normalizeInviteCode(t.inviteCode) === normalized ||
        normalizeInviteCode(t.teamId) === normalized
    );
    if (!found) {
      setLookedUpTeamId(null);
      gameAudio.playErrorBuzz();
      setJoinLookupError(
        `No local team found with code "${normalized}" in this browser.`
      );
      return;
    }

    gameAudio.playConfirmSelect();
    setLookedUpTeamId(found.teamId);
  };

  const handleCopyCode = async (label: string, value: string) => {
    gameAudio.playCrispClick();
    const ok = await copyText(value);
    onNotify(ok ? `${label} copied: ${value}` : `${label}: ${value}`);
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-3 sm:p-5 flex flex-col gap-4 pb-8">
      {/* Sub-Navigation Tabs: My Team | Create Team | Join Team */}
      <div className="grid grid-cols-3 gap-2 p-1.5 rounded-2xl bg-[#0F1624]/85 backdrop-blur-md border border-white/[0.08]">
        {(
          [
            { id: 'my_team' as const, label: 'My Team' },
            { id: 'create_team' as const, label: 'Create Team' },
            { id: 'join_team' as const, label: 'Join Team' },
          ] as const
        ).map((tab) => {
          const active = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                onChangeSubTab(tab.id);
              }}
              className={`min-h-[48px] px-2 rounded-xl font-extrabold text-xs sm:text-sm uppercase tracking-wider transition-all ${
                active
                  ? 'bg-[#00D4FF] text-[#07090F] shadow-md'
                  : 'bg-[#07090F] text-slate-300 hover:text-white border border-white/[0.08]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Local Browser Only Notice */}
      <div className="px-3.5 py-2.5 rounded-xl bg-sky-500/10 border border-sky-400/40 text-sky-200 text-xs flex items-start gap-2">
        <Info size={15} className="text-sky-400 shrink-0 mt-0.5" />
        <span>
          <strong>Local Browser Only:</strong> Team IDs and invitation codes are
          stored in this browser&apos;s shared <code>localStorage</code>{' '}
          registry so multiple local profiles on this device can create and join
          teams (not cross-device multiplayer).
        </span>
      </div>

      {/* ================================================================ */}
      {/* TAB 1: MY TEAM (Management, Invite Code, Leave Team, History)    */}
      {/* ================================================================ */}
      {activeSubTab === 'my_team' && (
        <>
          {!activeTeam ? (
            <div className="rounded-2xl bg-[#111C33] border border-[#1E335A] p-6 text-center flex flex-col items-center gap-3 shadow-xl">
              <div className="w-14 h-14 rounded-2xl bg-slate-800 border border-slate-600 flex items-center justify-center text-sky-400">
                <Shield size={28} />
              </div>
              <h2
                className="text-3xl font-black uppercase tracking-wide text-white"
                style={{ fontFamily: THEME.displayFont }}
              >
                Free Agent Status
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 max-w-md">
                You are not currently linked to a registered squad. Create a new
                team with your own unique local code or join an existing browser
                team!
              </p>
              <div className="w-full max-w-sm grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-1">
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    onChangeSubTab('create_team');
                  }}
                  className="min-h-[48px] px-4 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-black text-sm uppercase tracking-wider"
                >
                  Create Team
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    onChangeSubTab('join_team');
                  }}
                  className="min-h-[48px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm uppercase tracking-wider"
                >
                  Join by Code
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Identity, Team ID & Invitation Code Card */}
              <div className="rounded-2xl bg-[#111C33] border border-[#1E335A] p-4 shadow-xl flex flex-col gap-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-14 h-14 rounded-xl flex items-center justify-center border-2 shadow-md shrink-0"
                      style={{
                        backgroundColor: `${activeTeam.color}22`,
                        borderColor: activeTeam.color,
                      }}
                    >
                      <EmblemSvg
                        emblem={activeTeam.emblem}
                        color={activeTeam.color}
                        size={34}
                      />
                    </div>
                    <div>
                      <h2
                        className="text-2xl sm:text-3xl font-black tracking-wide uppercase text-white leading-none"
                        style={{ fontFamily: THEME.displayFont }}
                      >
                        {activeTeam.name || 'Your Squad'}
                      </h2>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                        <span
                          className="px-2 py-0.5 rounded text-xs font-extrabold tracking-wider text-slate-950"
                          style={{ backgroundColor: activeTeam.color }}
                        >
                          {activeTeam.tag || 'T20'}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#0B1220] border border-slate-700 text-[11px] font-mono font-bold text-slate-300">
                          ID: {activeTeam.teamId}
                        </span>
                        <span className="text-xs text-slate-400">
                          {activeTeam.players.length} / 5 Squad
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setConfirmLeaveOpen(true);
                    }}
                    className="min-h-[44px] px-3.5 rounded-xl bg-rose-950/70 hover:bg-rose-900/80 border border-rose-700 text-rose-200 font-extrabold text-xs uppercase tracking-wider"
                  >
                    Leave Team
                  </button>
                </div>

                {/* Invitation Code Share Box */}
                <div className="rounded-xl bg-[#0B1220] border border-amber-400/40 p-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                        Local Invitation Code
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-400/40 text-sky-300 text-[10px] font-bold uppercase">
                        Same Browser Only
                      </span>
                    </div>
                    <div
                      className="text-2xl sm:text-3xl font-black tracking-widest text-white font-mono mt-0.5"
                      style={{ fontFamily: THEME.displayFont }}
                    >
                      {activeTeam.inviteCode}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyCode('Invite Code', activeTeam.inviteCode)
                      }
                      className="min-h-[44px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs uppercase tracking-wider"
                    >
                      Copy Code
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyCode('Team ID', activeTeam.teamId)
                      }
                      className="min-h-[44px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-bold text-xs uppercase"
                    >
                      Copy ID
                    </button>
                  </div>
                </div>

                {/* Team Statistics Strip */}
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {[
                    {
                      label: 'Matches',
                      val: activeTeam.stats.matches,
                      color: 'text-white',
                    },
                    {
                      label: 'Wins',
                      val: activeTeam.stats.wins,
                      color: 'text-emerald-400',
                    },
                    {
                      label: 'Losses',
                      val: activeTeam.stats.losses,
                      color: 'text-rose-400',
                    },
                    {
                      label: 'Ties',
                      val: activeTeam.stats.ties,
                      color: 'text-amber-300',
                    },
                    {
                      label: 'Runs',
                      val: activeTeam.stats.totalRuns,
                      color: 'text-amber-400',
                    },
                    {
                      label: 'Wickets',
                      val: activeTeam.stats.totalWickets,
                      color: 'text-sky-400',
                    },
                  ].map((s) => (
                    <div
                      key={s.label}
                      className="rounded-xl bg-[#0B1220] border border-slate-800 p-2 text-center"
                    >
                      <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                        {s.label}
                      </div>
                      <div
                        className={`text-xl font-black ${s.color}`}
                        style={{ fontFamily: THEME.displayFont }}
                      >
                        {s.val}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Editable Team Identity Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Team Name
                    </span>
                    <input
                      type="text"
                      value={activeTeam.name}
                      maxLength={24}
                      onChange={(e) => updateField('name', e.target.value)}
                      className="min-h-[48px] px-3 rounded-xl bg-[#0B1220] border border-slate-700 text-white text-sm font-semibold focus:outline-none focus:border-sky-400"
                      placeholder="Metro Strikers"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Short Name / Tag (2-4 Letters)
                    </span>
                    <input
                      type="text"
                      value={activeTeam.tag}
                      maxLength={4}
                      onChange={(e) =>
                        updateField(
                          'tag',
                          e.target.value
                            .toUpperCase()
                            .replace(/[^A-Z0-9]/g, '')
                        )
                      }
                      className="min-h-[48px] px-3 rounded-xl bg-[#0B1220] border border-slate-700 text-amber-400 text-sm font-black tracking-widest uppercase focus:outline-none focus:border-sky-400"
                      placeholder="MTR"
                    />
                  </label>
                </div>

                {/* Jersey Color & Emblem Picker */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                      Team Colour
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {JERSEY_COLORS.map((hex) => {
                        const active = activeTeam.color === hex;
                        return (
                          <button
                            key={hex}
                            type="button"
                            aria-label={`Select jersey colour ${hex}`}
                            onClick={() => {
                              gameAudio.playCrispClick();
                              updateField('color', hex);
                            }}
                            className={`w-11 h-11 rounded-xl border-2 flex items-center justify-center transition-transform ${
                              active
                                ? 'border-white scale-110 shadow-lg'
                                : 'border-slate-700 hover:scale-105'
                            }`}
                            style={{ backgroundColor: hex }}
                          >
                            {active && (
                              <Check size={18} className="text-slate-950" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                      Team Logo / Emblem
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {EMBLEM_OPTIONS.map((opt) => {
                        const active = activeTeam.emblem === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-label={`Select ${opt.label} emblem`}
                            onClick={() => {
                              gameAudio.playCrispClick();
                              updateField('emblem', opt.id);
                            }}
                            className={`w-11 h-11 rounded-xl border flex items-center justify-center transition-colors ${
                              active
                                ? 'bg-sky-500/20 border-sky-400'
                                : 'bg-[#0B1220] border-slate-700 hover:border-slate-500'
                            }`}
                          >
                            <EmblemSvg
                              emblem={opt.id}
                              color={activeTeam.color}
                              size={22}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Batting Order & Squad Career Stats */}
              <div className="rounded-2xl bg-[#111C33] border border-[#1E335A] p-4 shadow-xl">
                <div className="mb-3">
                  <h3
                    className="text-xl sm:text-2xl font-black uppercase tracking-wide text-white"
                    style={{ fontFamily: THEME.displayFont }}
                  >
                    Batting Order &amp; Squad Roster (3–5 Players)
                  </h3>
                  <p className="text-xs text-slate-400">
                    Reorder batters with Up/Down, change Captain, add/remove
                    players, and track squad career stats.
                  </p>
                </div>

                <div className="flex flex-col gap-2.5">
                  {activeTeam.players.map((p, idx) => {
                    const isCap = p.id === activeTeam.captainId;
                    return (
                      <div
                        key={p.id}
                        className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-[#0B1220] border border-slate-800"
                      >
                        <span className="w-7 h-7 rounded-lg bg-slate-800 text-amber-400 font-black text-xs flex items-center justify-center shrink-0">
                          #{idx + 1}
                        </span>

                        <input
                          type="text"
                          value={p.name}
                          aria-label={`Player ${idx + 1} name`}
                          onChange={(e) => renamePlayer(p.id, e.target.value)}
                          className="flex-1 min-w-[130px] min-h-[44px] px-2.5 rounded-lg bg-[#111C33] border border-slate-700 text-white text-sm font-semibold focus:outline-none focus:border-sky-400"
                        />

                        <div className="flex items-center gap-2 text-xs font-bold px-2">
                          <span className="text-amber-400 whitespace-nowrap">
                            {p.careerRuns} RUNS
                          </span>
                          <span className="text-slate-600">·</span>
                          <span className="text-rose-400 whitespace-nowrap">
                            {p.careerWickets} WKTS
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 ml-auto">
                          <button
                            type="button"
                            onClick={() => setCaptain(p.id)}
                            title={isCap ? 'Team Captain' : 'Make Captain'}
                            className={`min-h-[44px] min-w-[44px] px-2 rounded-lg border text-xs font-bold flex items-center justify-center gap-1 transition-colors ${
                              isCap
                                ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                                : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                            }`}
                          >
                            <Crown size={15} />
                            <span className="hidden sm:inline">
                              {isCap ? 'CPT' : 'C'}
                            </span>
                          </button>

                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => movePlayer(idx, -1)}
                            aria-label="Move batter up"
                            className="min-h-[44px] min-w-[44px] rounded-lg bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs disabled:opacity-30 hover:border-sky-400"
                          >
                            ▲
                          </button>
                          <button
                            type="button"
                            disabled={idx === activeTeam.players.length - 1}
                            onClick={() => movePlayer(idx, 1)}
                            aria-label="Move batter down"
                            className="min-h-[44px] min-w-[44px] rounded-lg bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs disabled:opacity-30 hover:border-sky-400"
                          >
                            ▼
                          </button>
                          <button
                            type="button"
                            disabled={activeTeam.players.length <= 3}
                            onClick={() => removePlayer(p.id)}
                            aria-label="Remove player"
                            className="min-h-[44px] min-w-[44px] rounded-lg bg-rose-950/60 border border-rose-800/70 text-rose-300 flex items-center justify-center disabled:opacity-25 hover:bg-rose-900/70"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {activeTeam.players.length < 5 && (
                  <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-slate-800">
                    <input
                      type="text"
                      value={newPlayerName}
                      maxLength={22}
                      onChange={(e) => setNewPlayerName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') addPlayer();
                      }}
                      placeholder="New squad player name..."
                      className="flex-1 min-w-[160px] min-h-[48px] px-3 rounded-xl bg-[#0B1220] border border-slate-700 text-white text-sm focus:outline-none focus:border-sky-400"
                    />
                    <button
                      type="button"
                      onClick={addPlayer}
                      className="min-h-[48px] px-4 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-extrabold text-sm flex items-center gap-1.5"
                    >
                      <Plus size={18} />
                      ADD PLAYER
                    </button>
                  </div>
                )}
              </div>

              {/* Team Match History */}
              <div className="rounded-2xl bg-[#111C33] border border-[#1E335A] p-4 shadow-xl flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Trophy size={18} className="text-amber-400" />
                    <h3
                      className="text-xl sm:text-2xl font-black uppercase tracking-wide text-white"
                      style={{ fontFamily: THEME.displayFont }}
                    >
                      Team Match History
                    </h3>
                  </div>
                  <span className="text-xs font-bold text-slate-400">
                    {activeTeam.matchHistory.length} recorded
                  </span>
                </div>
                <MatchHistoryList
                  records={activeTeam.matchHistory}
                  emptyMessage="No matches recorded for this team yet. Play a match to log your team's broadcast history!"
                />
              </div>
            </>
          )}
        </>
      )}

      {/* ================================================================ */}
      {/* TAB 2: CREATE TEAM                                               */}
      {/* ================================================================ */}
      {activeSubTab === 'create_team' && (
        <form
          onSubmit={handleCreateSubmit}
          className="rounded-2xl bg-[#111C33] border border-[#1E335A] p-4 sm:p-5 shadow-xl flex flex-col gap-4"
        >
          <div className="flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center border-2 shrink-0"
              style={{
                backgroundColor: `${createColor}22`,
                borderColor: createColor,
              }}
            >
              <EmblemSvg emblem={createEmblem} color={createColor} size={28} />
            </div>
            <div>
              <h2
                className="text-2xl sm:text-3xl font-black uppercase tracking-wide text-white leading-none"
                style={{ fontFamily: THEME.displayFont }}
              >
                Create New Local Team
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Automatically generates a unique Team ID and Local Invitation
                Code saved to this browser.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Team Name *
              </span>
              <input
                type="text"
                required
                value={createName}
                maxLength={24}
                onChange={(e) => setCreateName(e.target.value)}
                placeholder="e.g. Floodlight Falcons"
                className="min-h-[48px] px-3 rounded-xl bg-[#0B1220] border border-slate-700 text-white text-sm font-semibold focus:outline-none focus:border-sky-400"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Team Short Name (2-4 Letters) *
              </span>
              <input
                type="text"
                required
                value={createTag}
                maxLength={4}
                onChange={(e) =>
                  setCreateTag(
                    e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')
                  )
                }
                placeholder="FLF"
                className="min-h-[48px] px-3 rounded-xl bg-[#0B1220] border border-slate-700 text-amber-400 text-sm font-black tracking-widest uppercase focus:outline-none focus:border-sky-400"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                Team Colour
              </div>
              <div className="flex flex-wrap gap-2">
                {JERSEY_COLORS.map((hex) => {
                  const active = createColor === hex;
                  return (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setCreateColor(hex);
                      }}
                      className={`w-11 h-11 rounded-xl border-2 flex items-center justify-center ${
                        active ? 'border-white scale-110' : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: hex }}
                    >
                      {active && <Check size={18} className="text-slate-950" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                Team Logo / Emblem
              </div>
              <div className="flex flex-wrap gap-2">
                {EMBLEM_OPTIONS.map((opt) => {
                  const active = createEmblem === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setCreateEmblem(opt.id);
                      }}
                      className={`w-11 h-11 rounded-xl border flex items-center justify-center ${
                        active
                          ? 'bg-sky-500/20 border-sky-400'
                          : 'bg-[#0B1220] border-slate-700'
                      }`}
                    >
                      <EmblemSvg
                        emblem={opt.id}
                        color={createColor}
                        size={22}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 3-5 Squad Players Builder */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Squad Players ({createPlayers.length}/5 · Min 3) &amp; Captain
              </span>
              {createPlayers.length < 5 && (
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setCreatePlayers((prev) => [
                      ...prev,
                      `Squad Player ${prev.length + 1}`,
                    ]);
                  }}
                  className="min-h-[38px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-sky-300 text-xs font-bold flex items-center gap-1"
                >
                  <Plus size={14} /> Add Player
                </button>
              )}
            </div>

            {createPlayers.map((name, idx) => {
              const isCap = createCaptainIdx === idx;
              return (
                <div
                  key={idx}
                  className="flex items-center gap-2 p-2 rounded-xl bg-[#0B1220] border border-slate-800"
                >
                  <span className="w-7 h-7 rounded-lg bg-slate-800 text-amber-400 font-black text-xs flex items-center justify-center shrink-0">
                    #{idx + 1}
                  </span>
                  <input
                    type="text"
                    value={name}
                    maxLength={22}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCreatePlayers((prev) =>
                        prev.map((item, i) => (i === idx ? val : item))
                      );
                    }}
                    placeholder={`Player ${idx + 1} name`}
                    className="flex-1 min-w-0 min-h-[44px] px-2.5 rounded-lg bg-[#111C33] border border-slate-700 text-white text-sm font-semibold focus:outline-none focus:border-sky-400"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setCreateCaptainIdx(idx);
                    }}
                    className={`min-h-[44px] px-2.5 rounded-lg border text-xs font-bold flex items-center gap-1 shrink-0 ${
                      isCap
                        ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                        : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Crown size={14} />
                    <span>{isCap ? 'CPT' : 'C'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={createPlayers.length <= 3}
                    onClick={() => {
                      if (createPlayers.length <= 3) return;
                      gameAudio.playCrispClick();
                      setCreatePlayers((prev) =>
                        prev.filter((_, i) => i !== idx)
                      );
                      if (createCaptainIdx >= createPlayers.length - 1) {
                        setCreateCaptainIdx(0);
                      }
                    }}
                    aria-label="Remove player"
                    className="min-h-[44px] min-w-[44px] rounded-lg bg-rose-950/60 border border-rose-800/70 text-rose-300 flex items-center justify-center disabled:opacity-25 shrink-0"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              );
            })}
          </div>

          {createError && (
            <div
              role="alert"
              className="px-3 py-2 rounded-lg bg-rose-950/85 border border-rose-500/60 text-rose-200 text-xs font-semibold"
            >
              {createError}
            </div>
          )}

          <button
            type="submit"
            className="w-full min-h-[52px] rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-base uppercase tracking-wider shadow-lg"
          >
            CREATE TEAM &amp; GENERATE CODE
          </button>
        </form>
      )}

      {/* ================================================================ */}
      {/* TAB 3: JOIN TEAM BY LOCAL INVITATION CODE                        */}
      {/* ================================================================ */}
      {activeSubTab === 'join_team' && (
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl bg-[#111C33] border border-[#1E335A] p-4 sm:p-5 shadow-xl flex flex-col gap-3">
            <div>
              <h2
                className="text-2xl sm:text-3xl font-black uppercase tracking-wide text-white leading-none"
                style={{ fontFamily: THEME.displayFont }}
              >
                Join Team by Local Code
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Enter a Team Invitation Code (e.g. <code>HC-7K2M-94</code>) or
                Team ID to inspect the squad before joining.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={joinCodeInput}
                maxLength={16}
                onChange={(e) => {
                  setJoinCodeInput(e.target.value.toUpperCase());
                  setJoinLookupError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleLookupCode();
                  }
                }}
                placeholder="Enter code e.g. HC-XXXX-XX"
                className="flex-1 min-w-[180px] min-h-[48px] px-3 rounded-xl bg-[#0B1220] border border-slate-700 text-amber-300 font-mono font-black tracking-widest uppercase text-sm focus:outline-none focus:border-sky-400"
              />
              <button
                type="button"
                onClick={() => handleLookupCode()}
                className="min-h-[48px] px-5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-black text-sm uppercase tracking-wider"
              >
                VALIDATE / LOOKUP
              </button>
            </div>

            {joinLookupError && (
              <div
                role="alert"
                className="px-3 py-2 rounded-lg bg-rose-950/85 border border-rose-500/60 text-rose-200 text-xs font-semibold"
              >
                {joinLookupError}
              </div>
            )}

            {/* Team Preview Card after successful validation */}
            {lookedUpTeam && (
              <div className="rounded-2xl bg-[#0B1220] border-2 border-sky-400/70 p-4 flex flex-col gap-3 mt-1">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center border-2 shrink-0"
                      style={{
                        backgroundColor: `${lookedUpTeam.color}22`,
                        borderColor: lookedUpTeam.color,
                      }}
                    >
                      <EmblemSvg
                        emblem={lookedUpTeam.emblem}
                        color={lookedUpTeam.color}
                        size={28}
                      />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className="px-2 py-0.5 rounded text-xs font-black text-slate-950"
                          style={{ backgroundColor: lookedUpTeam.color }}
                        >
                          {lookedUpTeam.tag}
                        </span>
                        <h3
                          className="text-2xl font-black uppercase text-white leading-none"
                          style={{ fontFamily: THEME.displayFont }}
                        >
                          {lookedUpTeam.name}
                        </h3>
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono mt-1">
                        ID: {lookedUpTeam.teamId} · Code:{' '}
                        <span className="text-amber-300 font-bold">
                          {lookedUpTeam.inviteCode}
                        </span>
                      </div>
                    </div>
                  </div>

                  {account.activeTeamId === lookedUpTeam.teamId ? (
                    <span className="px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400 text-emerald-300 text-xs font-extrabold uppercase">
                      Already Your Active Team
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playPowerupChime();
                        onJoinTeam(lookedUpTeam.teamId);
                      }}
                      className="min-h-[48px] px-5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-sm uppercase tracking-wider"
                    >
                      JOIN TEAM
                    </button>
                  )}
                </div>

                {/* Preview Team Stats */}
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {[
                    { label: 'Matches', val: lookedUpTeam.stats.matches },
                    { label: 'Wins', val: lookedUpTeam.stats.wins },
                    { label: 'Losses', val: lookedUpTeam.stats.losses },
                    { label: 'Ties', val: lookedUpTeam.stats.ties },
                    { label: 'Runs', val: lookedUpTeam.stats.totalRuns },
                    { label: 'Wickets', val: lookedUpTeam.stats.totalWickets },
                  ].map((s) => (
                    <div
                      key={s.label}
                      className="rounded-lg bg-[#111C33] border border-slate-800 p-2 text-center"
                    >
                      <div className="text-[10px] uppercase text-slate-400 font-bold">
                        {s.label}
                      </div>
                      <div
                        className="text-lg font-black text-amber-300"
                        style={{ fontFamily: THEME.displayFont }}
                      >
                        {s.val}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Preview Captain & Squad Members */}
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Squad Roster ({lookedUpTeam.players.length} Players)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {lookedUpTeam.players.map((p, idx) => {
                      const isCap = p.id === lookedUpTeam.captainId;
                      return (
                        <span
                          key={p.id}
                          className={`px-2.5 py-1 rounded-lg border text-xs font-bold flex items-center gap-1 ${
                            isCap
                              ? 'bg-amber-500/15 border-amber-400/60 text-amber-200'
                              : 'bg-[#111C33] border-slate-700 text-slate-200'
                          }`}
                        >
                          <span className="text-slate-400">#{idx + 1}</span>
                          <span>{p.name}</span>
                          {isCap && (
                            <Crown size={12} className="text-amber-400" />
                          )}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Local Browser Registry Directory (Helpful for testing & switching) */}
          <div className="rounded-2xl bg-[#111C33] border border-[#1E335A] p-4 shadow-xl flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3
                className="text-xl font-black uppercase tracking-wide text-white"
                style={{ fontFamily: THEME.displayFont }}
              >
                Teams Saved on This Browser ({allTeams.length})
              </h3>
              <span className="text-[11px] text-slate-400">
                Tap &quot;Inspect&quot; to test joining
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {allTeams.map((t) => {
                const isMine = t.teamId === account.activeTeamId;
                return (
                  <div
                    key={t.teamId}
                    className="rounded-xl bg-[#0B1220] border border-slate-800 p-3 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center border shrink-0"
                        style={{
                          backgroundColor: `${t.color}20`,
                          borderColor: t.color,
                        }}
                      >
                        <EmblemSvg
                          emblem={t.emblem}
                          color={t.color}
                          size={20}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-extrabold text-white truncate">
                          {t.name}{' '}
                          <span className="text-xs text-slate-400">
                            ({t.tag})
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-amber-300 font-bold">
                          {t.inviteCode}{' '}
                          {isMine && (
                            <span className="text-emerald-400 font-sans">
                              · Active
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setJoinCodeInput(t.inviteCode);
                        handleLookupCode(t.inviteCode);
                      }}
                      className="min-h-[40px] px-3 rounded-lg bg-slate-800 hover:bg-sky-500/20 border border-slate-600 hover:border-sky-400 text-sky-300 font-bold text-xs uppercase shrink-0"
                    >
                      Inspect
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* LEAVE TEAM CONFIRMATION MODAL */}
      {confirmLeaveOpen && activeTeam && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Leave Team"
          data-playground-modal="true"
          className="fixed inset-0 z-[70] bg-slate-950/90 backdrop-blur-sm overflow-y-auto touch-auto"
        >
          <div className="min-h-full flex flex-col items-center p-4">
            <div className="m-auto w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto rounded-2xl bg-[#111C33] border-2 border-rose-500/60 p-5 [@media(max-height:450px)]:p-3 shadow-2xl flex flex-col gap-3 text-center">
              <h3
                className="text-2xl sm:text-3xl font-black uppercase text-rose-400"
                style={{ fontFamily: THEME.displayFont }}
              >
                Leave {activeTeam.name}?
              </h3>
              <p className="text-xs sm:text-sm text-slate-300">
                You will become a Free Agent. The team stays saved in this
                browser so you or another profile can rejoin anytime with code{' '}
                <strong className="text-amber-300 font-mono">
                  {activeTeam.inviteCode}
                </strong>
                .
              </p>
              <div className="grid grid-cols-2 gap-2.5 mt-1">
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setConfirmLeaveOpen(false);
                  }}
                  className="min-h-[48px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-extrabold text-sm uppercase"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playConfirmSelect();
                    setConfirmLeaveOpen(false);
                    onLeaveTeam();
                  }}
                  className="min-h-[48px] rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-black text-sm uppercase"
                >
                  Confirm Leave
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// HAND SKIN SHOP & MY SKINS VIEW (Gold & Silver Coins + Confirmation Modal)
// ============================================================================

export interface SkinPurchaseModalProps {
  skin: HandSkinDef;
  account: UserAccount;
  previewPose?: number;
  adsLeftToday: number;
  onClose: () => void;
  onConfirmBuySkin: (skinId: string) => boolean;
  onWatchAd: () => void;
}

export const SkinPurchaseModal: React.FC<SkinPurchaseModalProps> = ({
  skin,
  account,
  previewPose = 6,
  adsLeftToday,
  onClose,
  onConfirmBuySkin,
  onWatchAd,
}) => {
  const alreadyOwned = account.unlockedSkins.includes(skin.id);
  const balance =
    skin.currency === 'gold' ? account.coins : account.silverCoins;
  const canAfford = balance >= skin.price;
  const shortfall = Math.max(0, skin.price - balance);
  const currencyLabel =
    skin.currency === 'gold' ? 'Gold Coins' : 'Silver Coins';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Confirm Hand Skin Purchase"
      data-playground-modal="true"
      className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm overflow-y-auto touch-auto"
    >
      <div className="min-h-full flex flex-col items-center p-4">
        <div className="m-auto w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto rounded-2xl bg-[#0F1624]/95 backdrop-blur-xl border-2 border-[#F5B942]/70 p-5 [@media(max-height:450px)]:p-3 shadow-2xl flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h3
              className="text-2xl sm:text-3xl font-black uppercase text-[#F5B942] leading-none"
              style={{ fontFamily: THEME.displayFont }}
            >
              Confirm Skin Purchase
            </h3>
            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                onClose();
              }}
              aria-label="Close purchase popup"
              className="min-w-[44px] min-h-[44px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white flex items-center justify-center"
            >
              <X size={18} />
            </button>
          </div>

          <div className="rounded-xl bg-[#07090F] border border-white/[0.08] p-3 flex items-center gap-3.5">
            <div className="w-24 h-24 rounded-xl bg-[#0F1624] border border-[#00D4FF]/30 flex items-center justify-center shrink-0">
              <HandSvg
                value={previewPose}
                skinId={skin.id}
                orientation="north"
                cuffColorOverride={account.team.color}
                size={86}
              />
            </div>
            <div className="min-w-0 flex-1">
              <span
                className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider mb-1 ${
                  RARITY_STYLES[skin.rarity]
                }`}
              >
                {skin.rarity}
              </span>
              <div
                className="text-2xl font-black uppercase text-white leading-tight"
                style={{ fontFamily: THEME.displayFont }}
              >
                {skin.name}
              </div>
              <p className="text-xs text-slate-400 mt-0.5">{skin.tagline}</p>
            </div>
          </div>

          <div className="rounded-xl bg-[#07090F] border border-white/[0.08] p-3 flex flex-col gap-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-semibold">Skin Price</span>
              <CurrencyBadge currency={skin.currency} amount={skin.price} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-semibold">
                Your Current {currencyLabel}
              </span>
              <CurrencyBadge currency={skin.currency} amount={balance} />
            </div>
            <div className="border-t border-white/[0.08] pt-2 flex items-center justify-between">
              <span className="text-slate-300 font-bold">
                Balance After Purchase
              </span>
              <span
                className={`font-black text-sm ${
                  canAfford ? 'text-[#22C55E]' : 'text-[#EF4444]'
                }`}
              >
                {canAfford
                  ? `${balance - skin.price} ${currencyLabel}`
                  : `Short by ${shortfall} ${currencyLabel}`}
              </span>
            </div>
          </div>

          {alreadyOwned && (
            <div className="px-3 py-2 rounded-lg bg-emerald-950/80 border border-[#22C55E]/60 text-emerald-200 text-xs font-semibold">
              You already own this skin! Duplicate purchases are blocked.
            </div>
          )}

          {!alreadyOwned && !canAfford && (
            <div
              role="alert"
              className="rounded-xl bg-rose-950/80 border border-[#EF4444]/60 p-3 flex flex-col gap-2"
            >
              <div className="text-xs font-bold text-rose-200">
                Insufficient Balance! You need{' '}
                <strong>
                  {shortfall} more {currencyLabel}
                </strong>{' '}
                to unlock {skin.name}. Play matches or watch a free Sponsor
                Break to earn coins!
              </div>
              {adsLeftToday > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onWatchAd();
                  }}
                  className="min-h-[44px] px-3 rounded-lg bg-[#F5B942] hover:bg-amber-300 text-[#07090F] font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5"
                >
                  <Zap size={14} />
                  Watch Ad (+{getConfig('watchAdCoins')} Gold &amp; +
                  {getConfig('watchAdSilverCoins')} Silver)
                </button>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5 mt-1">
            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                onClose();
              }}
              className="min-h-[48px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-white font-extrabold text-sm uppercase"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={alreadyOwned || !canAfford}
              onClick={() => {
                const ok = onConfirmBuySkin(skin.id);
                if (ok) {
                  onClose();
                }
              }}
              className="min-h-[48px] rounded-xl bg-[#22C55E] hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-[#07090F] font-black text-sm uppercase tracking-wider"
            >
              Confirm Buy
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export interface HandShopViewProps {
  activeSubTab: ShopSubTab;
  onChangeSubTab: (tab: ShopSubTab) => void;
  account: UserAccount;
  initialSkinId?: string;
  onConfirmBuySkin: (skinId: string) => boolean;
  onEquipSkin: (skinId: string) => void;
  onWatchAd: () => void;
  adsLeftToday: number;
  maxDailyAds: number;
}

export const HandShopView: React.FC<HandShopViewProps> = ({
  activeSubTab,
  onChangeSubTab,
  account,
  initialSkinId,
  onConfirmBuySkin,
  onEquipSkin,
  onWatchAd,
  adsLeftToday,
  maxDailyAds,
}) => {
  const [previewPose, setPreviewPose] = useState<number>(6);
  const [selectedSkinId, setSelectedSkinId] = useState<string>(
    initialSkinId || account.equippedSkin
  );
  const [currencyFilter, setCurrencyFilter] = useState<
    'all' | 'gold' | 'silver' | 'free'
  >('all');
  const [pendingPurchaseSkin, setPendingPurchaseSkin] =
    useState<HandSkinDef | null>(null);

  useEffect(() => {
    if (initialSkinId) {
      setSelectedSkinId(initialSkinId);
    }
  }, [initialSkinId]);

  const activePreview =
    HAND_SKINS.find((s) => s.id === selectedSkinId) ?? HAND_SKINS[0];

  const ownedSkins = useMemo(
    () => HAND_SKINS.filter((s) => account.unlockedSkins.includes(s.id)),
    [account.unlockedSkins]
  );

  const visibleSkins = useMemo(() => {
    if (activeSubTab === 'my_skins') return ownedSkins;
    if (currencyFilter === 'free') return HAND_SKINS.filter((s) => s.price === 0);
    if (currencyFilter === 'gold')
      return HAND_SKINS.filter((s) => s.price > 0 && s.currency === 'gold');
    if (currencyFilter === 'silver')
      return HAND_SKINS.filter((s) => s.price > 0 && s.currency === 'silver');
    return HAND_SKINS;
  }, [activeSubTab, currencyFilter, ownedSkins]);

  const getBalanceForCurrency = (currency: SkinCurrency) =>
    currency === 'gold' ? account.coins : account.silverCoins;

  return (
    <div className="w-full max-w-5xl mx-auto p-3 sm:p-5 flex flex-col gap-4 pb-8">
      {/* Shop Sub-Tabs: Skin Shop | My Skins */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex-1 min-w-[240px] grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-[#0F1624]/85 backdrop-blur-md border border-white/[0.08]">
          <button
            type="button"
            onClick={() => {
              gameAudio.playCrispClick();
              onChangeSubTab('store');
            }}
            className={`min-h-[48px] px-3 rounded-xl font-extrabold text-xs sm:text-sm uppercase tracking-wider transition-all ${
              activeSubTab === 'store'
                ? 'bg-[#00D4FF] text-[#07090F] shadow-md'
                : 'bg-[#07090F] text-slate-300 hover:text-white border border-white/[0.08]'
            }`}
          >
            Skin Shop ({HAND_SKINS.length})
          </button>
          <button
            type="button"
            onClick={() => {
              gameAudio.playCrispClick();
              onChangeSubTab('my_skins');
            }}
            className={`min-h-[48px] px-3 rounded-xl font-extrabold text-xs sm:text-sm uppercase tracking-wider transition-all ${
              activeSubTab === 'my_skins'
                ? 'bg-[#22C55E] text-[#07090F] shadow-md'
                : 'bg-[#07090F] text-slate-300 hover:text-white border border-white/[0.08]'
            }`}
          >
            My Skins ({ownedSkins.length}/{HAND_SKINS.length})
          </button>
        </div>

        {/* Wallet Balances Strip */}
        <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-[#0F1624]/85 backdrop-blur-md border border-white/[0.08] px-3 py-2">
          <CurrencyBadge currency="gold" amount={account.coins} />
          <CurrencyBadge currency="silver" amount={account.silverCoins} />
          <button
            type="button"
            disabled={adsLeftToday <= 0}
            onClick={onWatchAd}
            className="min-h-[38px] px-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-black text-xs uppercase flex items-center gap-1"
          >
            <Zap size={13} />
            +Coins ({adsLeftToday}/{maxDailyAds})
          </button>
        </div>
      </div>

      {/* Live Hand Showcase Banner */}
      <div className="rounded-2xl bg-gradient-to-br from-[#111C33] via-[#0F1E3A] to-[#0B1220] border border-[#1E335A] p-4 shadow-xl flex flex-col sm:flex-row items-center gap-4">
        <div className="relative w-36 h-36 sm:w-40 sm:h-40 rounded-2xl bg-[#0B1220] border border-sky-500/30 flex items-center justify-center shrink-0 overflow-hidden">
          <div
            className="absolute inset-0 opacity-25"
            style={{
              background: `radial-gradient(circle at 50% 40%, ${activePreview.highlightColor}, transparent 70%)`,
            }}
          />
          <HandSvg
            value={previewPose}
            skinId={activePreview.id}
            orientation="north"
            cuffColorOverride={account.team.color}
            size={132}
          />
        </div>

        <div className="flex-1 flex flex-col items-center sm:items-start text-center sm:text-left gap-2">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-bold border uppercase tracking-wider ${
                RARITY_STYLES[activePreview.rarity]
              }`}
            >
              {activePreview.rarity}
            </span>
            <h2
              className="text-2xl sm:text-3xl font-black uppercase tracking-wide text-white leading-none"
              style={{ fontFamily: THEME.displayFont }}
            >
              {activePreview.name}
            </h2>
            {activePreview.price === 0 ? (
              <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-400/50 text-emerald-300 text-xs font-extrabold uppercase">
                FREE
              </span>
            ) : (
              <CurrencyBadge
                currency={activePreview.currency}
                amount={activePreview.price}
              />
            )}
          </div>
          <p className="text-xs sm:text-sm text-slate-300">
            {activePreview.tagline}
          </p>

          {/* Interactive 1-6 Pose Preview Bar */}
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 mt-1">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-bold mr-1">
              Test 1–6 Fingers:
            </span>
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setPreviewPose(n);
                }}
                className={`min-w-[40px] min-h-[40px] rounded-lg font-black text-sm border transition-all ${
                  previewPose === n
                    ? 'bg-sky-400 text-slate-950 border-sky-200 scale-105'
                    : 'bg-[#0B1220] text-slate-200 border-slate-700 hover:border-sky-400'
                }`}
              >
                {n === 6 ? '6 👍' : n}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Currency Filters (Store tab only) */}
      {activeSubTab === 'store' && (
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all' as const, label: 'All Skins' },
              { id: 'silver' as const, label: 'Silver Coins' },
              { id: 'gold' as const, label: 'Gold Coins' },
              { id: 'free' as const, label: 'Free Base' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                setCurrencyFilter(f.id);
              }}
              className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-extrabold uppercase tracking-wider transition-colors ${
                currencyFilter === f.id
                  ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                  : 'bg-[#111C33] border-[#1E335A] text-slate-300 hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {/* Hand Skins Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
        {visibleSkins.map((skin) => {
          const owned = account.unlockedSkins.includes(skin.id);
          const equipped = account.equippedSkin === skin.id;
          const balance = getBalanceForCurrency(skin.currency);
          const canAfford = balance >= skin.price;
          const isPreviewed = selectedSkinId === skin.id;

          return (
            <div
              key={skin.id}
              onClick={() => setSelectedSkinId(skin.id)}
            className={`rounded-2xl p-3 bg-[#0F1624]/85 backdrop-blur-md border transition-all cursor-pointer flex flex-col gap-2.5 ${
              equipped
                ? 'border-[#22C55E] shadow-lg shadow-emerald-950/40'
                : isPreviewed
                  ? 'border-[#00D4FF]'
                  : 'border-white/[0.08] hover:border-white/25'
            }`}
          >
            <div className="flex flex-col sm:flex-row items-center gap-2.5 text-center sm:text-left">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-[#07090F] border border-white/[0.08] flex items-center justify-center shrink-0">
                <HandSvg
                  value={previewPose}
                  skinId={skin.id}
                  orientation="north"
                  cuffColorOverride={account.team.color}
                  size={64}
                />
              </div>
              <div className="flex-1 min-w-0 w-full">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1 mb-1">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${
                        RARITY_STYLES[skin.rarity]
                      }`}
                    >
                      {skin.rarity}
                    </span>
                    {!owned && skin.price > 0 && (
                      <CurrencyBadge
                        currency={skin.currency}
                        amount={skin.price}
                        compact
                      />
                    )}
                    {owned && (
                      <span className="text-[10px] font-extrabold uppercase text-emerald-400">
                        Owned
                      </span>
                    )}
                  </div>
                  <div
                    className="text-xl font-black uppercase tracking-wide text-white truncate"
                    style={{ fontFamily: THEME.displayFont }}
                  >
                    {skin.name}
                  </div>
                  <div className="text-xs text-slate-400 line-clamp-2">
                    {skin.tagline}
                  </div>
                </div>
              </div>

              <div className="mt-auto flex flex-col gap-1.5">
                {!owned && !canAfford && (
                  <div className="text-[11px] font-bold text-rose-300 text-center">
                    Insufficient Balance (Need {skin.price - balance} more{' '}
                    {skin.currency === 'gold' ? 'Gold' : 'Silver'})
                  </div>
                )}

                {equipped ? (
                  <button
                    type="button"
                    disabled
                    className="w-full min-h-[48px] rounded-xl bg-emerald-500/20 border border-emerald-400 text-emerald-300 font-extrabold text-sm flex items-center justify-center gap-1.5"
                  >
                    <Check size={17} />
                    EQUIPPED
                  </button>
                ) : owned ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedSkinId(skin.id);
                      onEquipSkin(skin.id);
                    }}
                    className="w-full min-h-[48px] rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-black text-sm uppercase tracking-wider transition-colors"
                  >
                    EQUIP
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      gameAudio.playCrispClick();
                      setSelectedSkinId(skin.id);
                      setPendingPurchaseSkin(skin);
                    }}
                    className={`w-full min-h-[48px] rounded-xl font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-colors ${
                      canAfford
                        ? skin.currency === 'gold'
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                          : 'bg-slate-200 hover:bg-white text-slate-950'
                        : 'bg-slate-800 hover:bg-slate-700 border border-rose-500/50 text-rose-200'
                    }`}
                  >
                    {!canAfford && <Lock size={15} />}
                    BUY · {skin.price}{' '}
                    {skin.currency === 'gold' ? 'GOLD' : 'SILVER'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* PURCHASE CONFIRMATION POPUP MODAL */}
      {pendingPurchaseSkin && (
        <SkinPurchaseModal
          skin={pendingPurchaseSkin}
          account={account}
          previewPose={previewPose}
          adsLeftToday={adsLeftToday}
          onClose={() => setPendingPurchaseSkin(null)}
          onConfirmBuySkin={onConfirmBuySkin}
          onWatchAd={onWatchAd}
        />
      )}
    </div>
  );
};

// ============================================================================
// PROFILE, MY SKINS COLLECTION & ACCOUNT SETTINGS VIEW
// ============================================================================

export interface ProfileViewProps {
  activeSubTab: ProfileSubTab;
  onChangeSubTab: (tab: ProfileSubTab) => void;
  account: UserAccount;
  existingAccounts: UserAccount[];
  rememberLogin: boolean;
  sfxMuted: boolean;
  isMusicMuted: boolean;
  onToggleSfx: () => void;
  onToggleMusic: () => void;
  onToggleRememberLogin: () => void;
  onUpdateDisplayName: (name: string) => void;
  onUpgradeGuest: (params: {
    username: string;
    playerId: string;
    displayName: string;
    passcode: string;
    confirmPasscode: string;
  }) => Promise<string | null>;
  onChangePasscode: (
    oldPasscode: string,
    newPasscode: string,
    confirmPasscode: string
  ) => Promise<string | null>;
  onToggleSetting: (key: 'fastMode' | 'haptics' | 'reducedMotion') => void;
  onEquipSkin: (skinId: string) => void;
  onOpenShop: () => void;
  onOpenTournaments?: () => void;
  onOpenRankings?: () => void;
  onSwitchToAuth: () => void;
  onLogout: () => void;
  onWatchAd: () => void;
  adsLeftToday: number;
  maxDailyAds: number;
  onNotify: (msg: string) => void;
  cloudSyncStatus?: CloudSyncStatus;
  cloudPlayerId?: string;
  onSyncCloudNow?: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  activeSubTab,
  onChangeSubTab,
  account,
  existingAccounts,
  rememberLogin,
  sfxMuted,
  isMusicMuted,
  onToggleSfx,
  onToggleMusic,
  onToggleRememberLogin,
  onUpdateDisplayName,
  onUpgradeGuest,
  onChangePasscode,
  onToggleSetting,
  onEquipSkin,
  onOpenShop,
  onOpenTournaments,
  onOpenRankings,
  onSwitchToAuth,
  onLogout,
  onWatchAd,
  adsLeftToday,
  maxDailyAds,
  onNotify,
  cloudSyncStatus = 'LOCAL_SAVE',
  cloudPlayerId,
  onSyncCloudNow,
}) => {
  const accountsMap = useMemo(() => {
    const map: Record<string, UserAccount> = {};
    for (const acc of existingAccounts) map[acc.id] = acc;
    return map;
  }, [existingAccounts]);

  const [nameDraft, setNameDraft] = useState(account.displayName);
  const [skinPose, setSkinPose] = useState(6);

  // Guest-to-Account upgrade form state
  const [upUsername, setUpUsername] = useState('');
  const [upPlayerId, setUpPlayerId] = useState(
    () => account.playerId || generateUniquePlayerId(accountsMap)
  );
  const [upDisplayName, setUpDisplayName] = useState(account.displayName);
  const [upPasscode, setUpPasscode] = useState('');
  const [upConfirmPasscode, setUpConfirmPasscode] = useState('');
  const [upError, setUpError] = useState<string | null>(null);
  const [upSubmitting, setUpSubmitting] = useState(false);

  // Change Passcode form state
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmNewPass, setConfirmNewPass] = useState('');
  const [passError, setPassError] = useState<string | null>(null);
  const [passSuccess, setPassSuccess] = useState<string | null>(null);
  const [passSubmitting, setPassSubmitting] = useState(false);

  useEffect(() => {
    setNameDraft(account.displayName);
    setUpDisplayName(account.displayName);
    setUpPlayerId(account.playerId || generateUniquePlayerId(accountsMap));
  }, [account.id, account.displayName, account.playerId, accountsMap]);

  const ownedSkins = useMemo(
    () => HAND_SKINS.filter((s) => account.unlockedSkins.includes(s.id)),
    [account.unlockedSkins]
  );

  const winRate =
    account.stats.matches > 0
      ? Math.round((account.stats.wins / account.stats.matches) * 100)
      : 0;

  const handleCopyPlayerId = async () => {
    gameAudio.playCrispClick();
    const ok = await copyText(account.playerId);
    onNotify(
      ok
        ? `Player ID copied: ${account.playerId}`
        : `Player ID: ${account.playerId}`
    );
  };

  const handleUpgradeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (upSubmitting) return;
    setUpError(null);
    setUpSubmitting(true);
    try {
      const err = await onUpgradeGuest({
        username: upUsername,
        playerId: upPlayerId,
        displayName: upDisplayName,
        passcode: upPasscode,
        confirmPasscode: upConfirmPasscode,
      });
      if (err) {
        gameAudio.playErrorBuzz();
        setUpError(err);
      } else {
        gameAudio.playPowerupChime();
        setUpUsername('');
        setUpPasscode('');
        setUpConfirmPasscode('');
      }
    } finally {
      setUpSubmitting(false);
    }
  };

  const handleChangePasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passSubmitting) return;
    setPassError(null);
    setPassSuccess(null);
    setPassSubmitting(true);
    try {
      const err = await onChangePasscode(oldPass, newPass, confirmNewPass);
      if (err) {
        gameAudio.playErrorBuzz();
        setPassError(err);
      } else {
        gameAudio.playConfirmSelect();
        setOldPass('');
        setNewPass('');
        setConfirmNewPass('');
        setPassSuccess('Passcode updated & securely re-hashed in localStorage.');
      }
    } finally {
      setPassSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-3 sm:p-5 flex flex-col gap-4 pb-8">
      {/* Mobile Quick Links for Tournaments & Rankings inside Profile Hub */}
      {(onOpenTournaments || onOpenRankings) && (
        <div className="md:hidden grid grid-cols-2 gap-2">
          {onOpenTournaments && (
            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                onOpenTournaments();
              }}
              className="min-h-[48px] px-3 rounded-xl bg-[#0F1624]/90 border border-[#F5B942]/45 text-[#F5B942] font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5"
            >
              <Trophy size={15} />
              Tournaments
            </button>
          )}
          {onOpenRankings && (
            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                onOpenRankings();
              }}
              className="min-h-[48px] px-3 rounded-xl bg-[#0F1624]/90 border border-[#00D4FF]/45 text-[#00D4FF] font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5"
            >
              <Star size={15} />
              Rankings
            </button>
          )}
        </div>
      )}

      {/* Profile Sub-Tabs: Overview | My Skins | Account Settings */}
      <div className="grid grid-cols-3 gap-2 p-1.5 rounded-2xl bg-[#0F1624]/85 backdrop-blur-md border border-white/[0.08]">
        {(
          [
            { id: 'overview' as const, label: 'Profile' },
            {
              id: 'my_skins' as const,
              label: `My Skins (${ownedSkins.length}/${HAND_SKINS.length})`,
            },
            { id: 'settings' as const, label: 'Account Settings' },
          ] as const
        ).map((tab) => {
          const active = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                onChangeSubTab(tab.id);
              }}
              className={`min-h-[48px] px-2 rounded-xl font-extrabold text-[11px] sm:text-sm uppercase tracking-wider transition-all ${
                active
                  ? 'bg-sky-400 text-slate-950 shadow-md'
                  : 'bg-[#0B1220] text-slate-300 hover:text-white border border-slate-800'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ================================================================ */}
      {/* TAB 1: PROFILE OVERVIEW & CAREER STATS                           */}
      {/* ================================================================ */}
      {activeSubTab === 'overview' && (
        <>
          <div className="rounded-2xl bg-[#111C33] border border-[#1E335A] p-4 shadow-xl flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-sky-500/20 border border-sky-400/60 flex items-center justify-center text-sky-300 shrink-0">
                  <User size={24} />
                </div>
                <div>
                  <h2
                    className="text-2xl sm:text-3xl font-black uppercase tracking-wide text-white leading-none"
                    style={{ fontFamily: THEME.displayFont }}
                  >
                    {account.displayName}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 mt-1.5">
                    <span className="text-xs text-slate-400">
                      {account.isGuest
                        ? 'Local Guest Profile'
                        : `@${account.username}`}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyPlayerId}
                      title="Click to copy Player ID"
                      className="px-2 py-0.5 rounded bg-[#0B1220] border border-amber-400/50 text-amber-300 font-mono text-[11px] font-bold hover:border-amber-300"
                    >
                      ID: {account.playerId} (Copy)
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <CurrencyBadge currency="gold" amount={account.coins} />
                <CurrencyBadge currency="silver" amount={account.silverCoins} />
              </div>
            </div>

            {account.isGuest && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-400/50 p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-amber-200">
                  <strong>Playing as Guest:</strong> Upgrade to a Local Account
                  to lock in your coins, skins, team, and career stats with a
                  passcode!
                </div>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    onChangeSubTab('settings');
                  }}
                  className="min-h-[42px] px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs uppercase tracking-wider shrink-0"
                >
                  Upgrade Guest Account
                </button>
              </div>
            )}
          </div>

          {/* Career Statistics */}
          <div className="rounded-2xl bg-[#111C33] border border-[#1E335A] p-4 shadow-xl">
            <div className="flex items-center gap-2 mb-3">
              <Trophy size={18} className="text-amber-400" />
              <h3
                className="text-xl sm:text-2xl font-black uppercase tracking-wide text-white"
                style={{ fontFamily: THEME.displayFont }}
              >
                Career Broadcast Record
              </h3>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                {
                  label: 'Matches',
                  val: account.stats.matches,
                  color: 'text-white',
                },
                {
                  label: 'Wins / Win %',
                  val: `${account.stats.wins} (${winRate}%)`,
                  color: 'text-emerald-400',
                },
                {
                  label: 'Career Runs',
                  val: account.stats.totalRuns,
                  color: 'text-amber-400',
                },
                {
                  label: 'Career Wickets',
                  val: account.stats.totalWickets,
                  color: 'text-rose-400',
                },
                {
                  label: 'High Score',
                  val: account.stats.highScore,
                  color: 'text-sky-400',
                },
                {
                  label: 'Win Streak / Target',
                  val: `${account.stats.winStreak} / ${account.stats.streakTarget ?? 3}`,
                  color: 'text-amber-300',
                },
                {
                  label: 'Ties / Losses',
                  val: `${account.stats.ties} / ${account.stats.losses}`,
                  color: 'text-slate-300',
                },
                {
                  label: 'Skins Owned',
                  val: `${ownedSkins.length}/${HAND_SKINS.length}`,
                  color: 'text-purple-300',
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl bg-[#0B1220] border border-slate-800 p-3 flex flex-col"
                >
                  <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                    {stat.label}
                  </span>
                  <span
                    className={`text-2xl font-black mt-0.5 ${stat.color}`}
                    style={{ fontFamily: THEME.displayFont }}
                  >
                    {stat.val}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Daily Sponsor Break */}
          <div className="rounded-2xl bg-gradient-to-br from-amber-950/40 via-[#111C33] to-[#0B1220] border border-amber-500/40 p-4 shadow-xl flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-amber-400 mb-1">
                <Sparkles size={16} />
                <span className="text-xs font-extrabold uppercase tracking-widest">
                  Stadium Sponsor Break ({adsLeftToday}/{maxDailyAds} left today)
                </span>
              </div>
              <div
                className="text-2xl font-black uppercase text-white leading-tight"
                style={{ fontFamily: THEME.displayFont }}
              >
                Earn +{getConfig('watchAdCoins')} Gold &amp; +
                {getConfig('watchAdSilverCoins')} Silver Coins
              </div>
            </div>
            <button
              type="button"
              disabled={adsLeftToday <= 0}
              onClick={onWatchAd}
              className="min-h-[48px] px-5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-black text-sm uppercase flex items-center gap-1.5"
            >
              <Zap size={16} />
              {adsLeftToday > 0 ? 'WATCH AD' : 'LIMIT REACHED'}
            </button>
          </div>

          {/* Player Recent Match History */}
          <div className="rounded-2xl bg-[#111C33] border border-[#1E335A] p-4 shadow-xl flex flex-col gap-3">
            <h3
              className="text-xl sm:text-2xl font-black uppercase tracking-wide text-white"
              style={{ fontFamily: THEME.displayFont }}
            >
              Player Match History
            </h3>
            <MatchHistoryList
              records={account.matchHistory}
              emptyMessage="You haven't completed a match yet. Jump into Play to start your career!"
            />
          </div>
        </>
      )}

      {/* ================================================================ */}
      {/* TAB 2: MY SKINS COLLECTION INSIDE PROFILE                        */}
      {/* ================================================================ */}
      {activeSubTab === 'my_skins' && (
        <div className="rounded-2xl bg-[#111C33] border border-[#1E335A] p-4 shadow-xl flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Star size={18} className="text-amber-400" />
                <h2
                  className="text-2xl sm:text-3xl font-black uppercase tracking-wide text-white leading-none"
                  style={{ fontFamily: THEME.displayFont }}
                >
                  My Skins Collection ({ownedSkins.length} / {HAND_SKINS.length})
                </h2>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                One-tap equip any unlocked hand skin to wear live in tosses and
                matches.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                onOpenShop();
              }}
              className="min-h-[46px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center gap-1.5"
            >
              <Package size={15} />
              Open Skin Shop
            </button>
          </div>

          {/* Interactive 1-6 Pose Tester */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
              Preview Pose:
            </span>
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setSkinPose(n);
                }}
                className={`min-w-[40px] min-h-[40px] rounded-lg font-black text-xs border ${
                  skinPose === n
                    ? 'bg-sky-400 text-slate-950 border-sky-200'
                    : 'bg-[#0B1220] text-slate-200 border-slate-700'
                }`}
              >
                {n === 6 ? '6 👍' : n}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {ownedSkins.map((skin) => {
              const equipped = account.equippedSkin === skin.id;
              return (
                <div
                  key={skin.id}
                  className={`rounded-2xl p-3 bg-[#0B1220] border flex flex-col gap-3 ${
                    equipped ? 'border-emerald-400' : 'border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-[72px] h-[72px] rounded-xl bg-[#111C33] border border-slate-800 p-1 flex items-center justify-center shrink-0">
                      <HandSvg
                        value={skinPose}
                        skinId={skin.id}
                        orientation="north"
                        cuffColorOverride={account.team.color}
                        size={64}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase mb-1 ${
                          RARITY_STYLES[skin.rarity]
                        }`}
                      >
                        {skin.rarity}
                      </span>
                      <div
                        className="text-xl font-black uppercase text-white truncate"
                        style={{ fontFamily: THEME.displayFont }}
                      >
                        {skin.name}
                      </div>
                    </div>
                  </div>
                  {equipped ? (
                    <button
                      type="button"
                      disabled
                      className="w-full min-h-[46px] rounded-xl bg-emerald-500/20 border border-emerald-400 text-emerald-300 font-extrabold text-xs uppercase flex items-center justify-center gap-1.5"
                    >
                      <Check size={16} />
                      EQUIPPED
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onEquipSkin(skin.id)}
                      className="w-full min-h-[46px] rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-black text-xs uppercase tracking-wider"
                    >
                      EQUIP
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB 3: ACCOUNT SETTINGS (Demo Auth, Upgrade, Passcode, Prefs)    */}
      {/* ================================================================ */}
      {activeSubTab === 'settings' && (
        <div className="flex flex-col gap-4">
          {/* Cloud Sync Status & Persistent Cloud Player ID */}
          {cloudPlayerId && (
            <div className="rounded-2xl bg-[#111C33] border border-[#1E335A] p-4 shadow-xl flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-black uppercase tracking-wider ${
                      cloudSyncStatus === 'CLOUD_SYNCED'
                        ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                        : 'bg-amber-500/15 border-amber-400/45 text-amber-300'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        cloudSyncStatus === 'CLOUD_SYNCED'
                          ? 'bg-emerald-400'
                          : 'bg-amber-400'
                      }`}
                    />
                    {cloudSyncStatus === 'CLOUD_SYNCED'
                      ? 'CLOUD SYNCED'
                      : 'LOCAL SAVE'}
                  </span>
                  <span className="text-xs font-semibold text-slate-300">
                    {cloudSyncStatus === 'CLOUD_SYNCED'
                      ? 'Profile & match results synced with Supabase'
                      : 'Offline fallback active (localStorage)'}
                  </span>
                </div>
                {onSyncCloudNow && (
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      onSyncCloudNow();
                    }}
                    className="min-h-[40px] px-3 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/60 text-sky-200 font-extrabold text-xs uppercase flex items-center gap-1.5"
                  >
                    <RotateCw size={13} />
                    Sync Now
                  </button>
                )}
              </div>

              <div className="rounded-xl bg-[#0B1220] border border-slate-800 p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Cloud Sync Player ID (Persistent UUID)
                  </div>
                  <div className="text-xs sm:text-sm font-mono font-bold text-cyan-300 break-all">
                    {cloudPlayerId}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    gameAudio.playCrispClick();
                    const ok = await copyText(cloudPlayerId);
                    onNotify(
                      ok
                        ? 'Cloud Player ID copied!'
                        : `Cloud ID: ${cloudPlayerId}`
                    );
                  }}
                  className="min-h-[40px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-bold text-xs uppercase shrink-0"
                >
                  Copy Cloud ID
                </button>
              </div>
            </div>
          )}

          {/* Demo Local Auth Notice */}
          <div className="px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-400/40 text-amber-200 text-xs flex items-start gap-2">
            <Info size={15} className="text-amber-400 shrink-0 mt-0.5" />
            <span>
              <strong>Local Demo Account System:</strong> Saved in this
              browser&apos;s <code>localStorage</code> with salted passcode
              hashes — not production-secure authentication.
            </span>
          </div>

          {/* Identity & Copyable Player ID */}
          <div className="rounded-2xl bg-[#111C33] border border-[#1E335A] p-4 shadow-xl flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Settings size={18} className="text-sky-400" />
                <h2
                  className="text-2xl font-black uppercase tracking-wide text-white"
                  style={{ fontFamily: THEME.displayFont }}
                >
                  Profile Identity &amp; Session
                </h2>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onSwitchToAuth}
                  className="min-h-[44px] px-3.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400 text-sky-200 font-extrabold text-xs uppercase"
                >
                  Switch Account
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="min-h-[44px] px-3.5 rounded-xl bg-rose-950/70 hover:bg-rose-900/80 border border-rose-700 text-rose-200 font-extrabold text-xs uppercase"
                >
                  Logout
                </button>
              </div>
            </div>

            {/* Unique Player ID Copy Bar */}
            <div className="rounded-xl bg-[#0B1220] border border-slate-800 p-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Unique Player ID (Use for Login)
                </div>
                <div className="text-lg font-mono font-black text-amber-300">
                  {account.playerId}
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopyPlayerId}
                className="min-h-[44px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs uppercase"
              >
                Copy Player ID
              </button>
            </div>

            {/* Editable Display Name */}
            <div className="flex flex-wrap gap-2 items-end">
              <label className="flex-1 min-w-[180px] flex flex-col gap-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Player Display Name
                </span>
                <input
                  type="text"
                  value={nameDraft}
                  maxLength={22}
                  onChange={(e) => setNameDraft(e.target.value)}
                  className="min-h-[48px] px-3 rounded-xl bg-[#0B1220] border border-slate-700 text-white text-sm font-semibold focus:outline-none focus:border-sky-400"
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playConfirmSelect();
                  onUpdateDisplayName(nameDraft.trim() || account.displayName);
                }}
                className="min-h-[48px] px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm uppercase"
              >
                SAVE NAME
              </button>
            </div>

            {/* Remember Login Toggle */}
            <button
              type="button"
              onClick={onToggleRememberLogin}
              className="min-h-[54px] px-3 py-2 rounded-xl bg-[#0B1220] border border-slate-800 hover:border-sky-400/60 flex items-center justify-between gap-3 text-left"
            >
              <div>
                <div className="text-sm font-bold text-white">
                  Remember Login
                </div>
                <div className="text-xs text-slate-400">
                  {rememberLogin
                    ? 'Active session persisted in localStorage across restarts.'
                    : 'Active session stored in sessionStorage (this tab only).'}
                </div>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase shrink-0 ${
                  rememberLogin
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/60'
                    : 'bg-slate-800 text-slate-400 border border-slate-700'
                }`}
              >
                {rememberLogin ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>

          {/* Guest-to-Account Upgrade OR Change Passcode */}
          {account.isGuest ? (
            <form
              onSubmit={handleUpgradeSubmit}
              className="rounded-2xl bg-[#111C33] border-2 border-amber-400/50 p-4 shadow-xl flex flex-col gap-3"
            >
              <div>
                <h3
                  className="text-2xl font-black uppercase text-amber-400 leading-none"
                  style={{ fontFamily: THEME.displayFont }}
                >
                  Upgrade Guest to Local Account
                </h3>
                <p className="text-xs text-slate-300 mt-1">
                  Preserves 100% of your Gold Coins ({account.coins}), Silver
                  Coins ({account.silverCoins}), skins ({ownedSkins.length}),
                  team, stats, and match history!
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold uppercase text-slate-300">
                    New Username *
                  </span>
                  <input
                    type="text"
                    required
                    value={upUsername}
                    maxLength={18}
                    onChange={(e) =>
                      setUpUsername(
                        e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '')
                      )
                    }
                    placeholder="striker99"
                    className="min-h-[46px] px-3 rounded-xl bg-[#0B1220] border border-slate-700 text-white text-sm font-semibold focus:outline-none focus:border-sky-400"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold uppercase text-slate-300">
                    Unique Player ID *
                  </span>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      required
                      value={upPlayerId}
                      maxLength={14}
                      onChange={(e) =>
                        setUpPlayerId(normalizePlayerId(e.target.value))
                      }
                      className="flex-1 min-w-0 min-h-[46px] px-2.5 rounded-xl bg-[#0B1220] border border-slate-700 text-amber-300 text-xs font-mono font-black uppercase focus:outline-none focus:border-sky-400"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setUpPlayerId(generateUniquePlayerId(accountsMap));
                      }}
                      aria-label="Generate Player ID"
                      className="min-w-[44px] min-h-[46px] rounded-xl bg-slate-800 border border-slate-600 text-sky-300 flex items-center justify-center"
                    >
                      <RotateCw size={15} />
                    </button>
                  </div>
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-bold uppercase text-slate-300">
                  Display Name
                </span>
                <input
                  type="text"
                  value={upDisplayName}
                  maxLength={22}
                  onChange={(e) => setUpDisplayName(e.target.value)}
                  className="min-h-[46px] px-3 rounded-xl bg-[#0B1220] border border-slate-700 text-white text-sm font-semibold focus:outline-none focus:border-sky-400"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold uppercase text-slate-300">
                    Passcode (Min 4 chars) *
                  </span>
                  <input
                    type="password"
                    required
                    value={upPasscode}
                    maxLength={24}
                    onChange={(e) => setUpPasscode(e.target.value)}
                    placeholder="••••"
                    className="min-h-[46px] px-3 rounded-xl bg-[#0B1220] border border-slate-700 text-white text-sm font-semibold focus:outline-none focus:border-sky-400"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold uppercase text-slate-300">
                    Confirm Passcode *
                  </span>
                  <input
                    type="password"
                    required
                    value={upConfirmPasscode}
                    maxLength={24}
                    onChange={(e) => setUpConfirmPasscode(e.target.value)}
                    placeholder="••••"
                    className="min-h-[46px] px-3 rounded-xl bg-[#0B1220] border border-slate-700 text-white text-sm font-semibold focus:outline-none focus:border-sky-400"
                  />
                </label>
              </div>

              {upError && (
                <div
                  role="alert"
                  className="px-3 py-2 rounded-lg bg-rose-950/85 border border-rose-500/60 text-rose-200 text-xs font-semibold"
                >
                  {upError}
                </div>
              )}

              <button
                type="submit"
                disabled={upSubmitting}
                className="w-full min-h-[48px] rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-60 text-slate-950 font-black text-sm uppercase tracking-wider"
              >
                {upSubmitting
                  ? 'UPGRADING...'
                  : 'UPGRADE GUEST & KEEP ALL PROGRESS'}
              </button>
            </form>
          ) : (
            <form
              onSubmit={handleChangePasscodeSubmit}
              className="rounded-2xl bg-[#111C33] border border-[#1E335A] p-4 shadow-xl flex flex-col gap-3"
            >
              <h3
                className="text-xl font-black uppercase text-white"
                style={{ fontFamily: THEME.displayFont }}
              >
                Change Local Passcode
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold uppercase text-slate-300">
                    Current Passcode
                  </span>
                  <input
                    type="password"
                    required
                    value={oldPass}
                    maxLength={24}
                    onChange={(e) => setOldPass(e.target.value)}
                    placeholder="••••"
                    className="min-h-[46px] px-3 rounded-xl bg-[#0B1220] border border-slate-700 text-white text-sm focus:outline-none focus:border-sky-400"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold uppercase text-slate-300">
                    New Passcode (4+)
                  </span>
                  <input
                    type="password"
                    required
                    value={newPass}
                    maxLength={24}
                    onChange={(e) => setNewPass(e.target.value)}
                    placeholder="••••"
                    className="min-h-[46px] px-3 rounded-xl bg-[#0B1220] border border-slate-700 text-white text-sm focus:outline-none focus:border-sky-400"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold uppercase text-slate-300">
                    Confirm New
                  </span>
                  <input
                    type="password"
                    required
                    value={confirmNewPass}
                    maxLength={24}
                    onChange={(e) => setConfirmNewPass(e.target.value)}
                    placeholder="••••"
                    className="min-h-[46px] px-3 rounded-xl bg-[#0B1220] border border-slate-700 text-white text-sm focus:outline-none focus:border-sky-400"
                  />
                </label>
              </div>
              {passError && (
                <div
                  role="alert"
                  className="px-3 py-2 rounded-lg bg-rose-950/85 border border-rose-500/60 text-rose-200 text-xs font-semibold"
                >
                  {passError}
                </div>
              )}
              {passSuccess && (
                <div className="px-3 py-2 rounded-lg bg-emerald-950/80 border border-emerald-500/60 text-emerald-200 text-xs font-semibold">
                  {passSuccess}
                </div>
              )}
              <button
                type="submit"
                disabled={passSubmitting}
                className="min-h-[46px] px-5 self-start rounded-xl bg-sky-400 hover:bg-sky-300 disabled:opacity-60 text-slate-950 font-black text-xs uppercase tracking-wider"
              >
                {passSubmitting ? 'UPDATING...' : 'UPDATE PASSCODE'}
              </button>
            </form>
          )}

          {/* Audio, BGM & Accessibility Preferences */}
          <div className="rounded-2xl bg-[#111C33] border border-[#1E335A] p-4 shadow-xl flex flex-col gap-2.5">
            <h3
              className="text-xl font-black uppercase tracking-wide text-white"
              style={{ fontFamily: THEME.displayFont }}
            >
              Audio, BGM &amp; Match Preferences
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onToggleSfx}
                className="min-h-[54px] px-3 py-2 rounded-xl bg-[#0B1220] border border-slate-800 hover:border-sky-400/60 flex items-center justify-between gap-3 text-left"
              >
                <div className="flex items-center gap-2.5">
                  {sfxMuted ? (
                    <VolumeX size={18} className="text-rose-400" />
                  ) : (
                    <Volume2 size={18} className="text-emerald-400" />
                  )}
                  <div>
                    <div className="text-sm font-bold text-white">
                      Sound Effects (SFX)
                    </div>
                    <div className="text-xs text-slate-400">
                      Bat cracks, stumps, chimes &amp; clicks.
                    </div>
                  </div>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase shrink-0 ${
                    !sfxMuted
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/60'
                      : 'bg-slate-800 text-slate-400 border border-slate-700'
                  }`}
                >
                  {sfxMuted ? 'OFF' : 'ON'}
                </span>
              </button>

              <button
                type="button"
                onClick={onToggleMusic}
                className="min-h-[54px] px-3 py-2 rounded-xl bg-[#0B1220] border border-slate-800 hover:border-sky-400/60 flex items-center justify-between gap-3 text-left"
              >
                <div className="flex items-center gap-2.5">
                  {isMusicMuted ? (
                    <VolumeX size={18} className="text-rose-400" />
                  ) : (
                    <Volume2 size={18} className="text-emerald-400" />
                  )}
                  <div>
                    <div className="text-sm font-bold text-white">
                      Stadium Music (BGM)
                    </div>
                    <div className="text-xs text-slate-400">
                      Night-match ambient soundtrack.
                    </div>
                  </div>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase shrink-0 ${
                    !isMusicMuted
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/60'
                      : 'bg-slate-800 text-slate-400 border border-slate-700'
                  }`}
                >
                  {isMusicMuted ? 'OFF' : 'ON'}
                </span>
              </button>
            </div>

            {(
              [
                {
                  key: 'fastMode' as const,
                  title: 'Fast Mode',
                  desc: 'Compresses 3-shake countdown for rapid-fire deliveries.',
                },
                {
                  key: 'haptics' as const,
                  title: 'Vibration Haptics',
                  desc: 'Tactile pulse on shakes, boundaries, and wickets.',
                },
                {
                  key: 'reducedMotion' as const,
                  title: 'Reduced Motion',
                  desc: 'Replaces hand shakes and pitch micro-shake with crisp fades.',
                },
              ] as const
            ).map((item) => {
              const on = account.settings[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onToggleSetting(item.key)}
                  className="min-h-[54px] px-3 py-2 rounded-xl bg-[#0B1220] border border-slate-800 hover:border-sky-400/60 flex items-center justify-between gap-3 text-left"
                >
                  <div>
                    <div className="text-sm font-bold text-white">
                      {item.title}
                    </div>
                    <div className="text-xs text-slate-400">{item.desc}</div>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase shrink-0 ${
                      on
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/60'
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}
                  >
                    {on ? 'ON' : 'OFF'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// REWARDED AD MODAL (Abstracted showRewardedAd(reason) UI)
// ============================================================================

export interface RewardedAdModalProps {
  reason: RewardedAdReason;
  secondsLeft: number;
  totalSeconds: number;
  onCancel: () => void;
  onClaim: () => void;
}

export const RewardedAdModal: React.FC<RewardedAdModalProps> = ({
  reason,
  secondsLeft,
  totalSeconds,
  onCancel,
  onClaim,
}) => {
  const ready = secondsLeft <= 0;
  const pct = Math.min(
    100,
    Math.max(
      0,
      ((totalSeconds - secondsLeft) / Math.max(1, totalSeconds)) * 100
    )
  );
  const rewardLabel =
    reason === 'double_coins'
      ? '2x Match Gold & Silver Bonus'
      : `+${getConfig('watchAdCoins')} Gold & +${getConfig('watchAdSilverCoins')} Silver Coins`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Stadium Sponsor Break"
      data-playground-modal="true"
      className="fixed inset-0 z-[70] bg-slate-950/90 backdrop-blur-sm overflow-y-auto touch-auto"
    >
      <div className="min-h-full flex flex-col items-center p-4">
        <div className="m-auto w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto rounded-2xl bg-[#0F1624]/95 backdrop-blur-xl border-2 border-[#F5B942]/70 p-5 [@media(max-height:450px)]:p-3 shadow-2xl flex flex-col items-center gap-3.5 text-center">
          <div className="w-full flex items-center justify-between">
            <span className="px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[11px] font-extrabold uppercase tracking-wider">
              Stadium Sponsor Break
            </span>
            <button
              type="button"
              onClick={onCancel}
              aria-label="Close sponsor break"
              className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center"
            >
              <X size={18} />
            </button>
          </div>

          <div className="w-full rounded-xl bg-gradient-to-br from-[#0B1220] via-[#17284B] to-[#0B1220] border border-sky-500/30 p-4 flex flex-col items-center gap-2">
            <Sparkles size={32} className="text-amber-400 animate-pulse" />
            <div
              className="text-2xl sm:text-3xl font-black uppercase tracking-wide text-white"
              style={{ fontFamily: THEME.displayFont }}
            >
              Floodlight Broadcast Partner
            </div>
            <p className="text-xs text-slate-300">
              Simulated 5-second sponsor spot · Reward:{' '}
              <span className="text-amber-300 font-bold">{rewardLabel}</span>
            </p>
          </div>

          <div className="w-full h-3 rounded-full bg-slate-900 overflow-hidden border border-slate-700">
            <div
              className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>

          {ready ? (
            <button
              type="button"
              autoFocus
              onClick={onClaim}
              className="w-full min-h-[48px] rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-base uppercase tracking-wide shadow-lg"
            >
              CLAIM {rewardLabel}
            </button>
          ) : (
            <div className="text-sm font-bold text-amber-300">
              Reward unlocks in {secondsLeft}s...
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
