import {
  DifficultyId,
  EmblemId,
  getConfig,
  HAND_SKINS,
  MatchFormatId,
  RIVAL_TEAMS,
} from './constants';

export type AppTab =
  | 'dashboard'
  | 'play'
  | 'team'
  | 'shop'
  | 'tournaments'
  | 'rankings'
  | 'profile';
export type TeamSubTab = 'my_team' | 'create_team' | 'join_team';
export type ShopSubTab = 'store' | 'my_skins';
export type ProfileSubTab = 'overview' | 'my_skins' | 'settings';

export type NotificationTone = 'gold' | 'blue' | 'emerald' | 'crimson';

export interface LocalNotification {
  id: string;
  title: string;
  detail: string;
  createdAt: string;
  tone: NotificationTone;
  read: boolean;
}

export interface TournamentRound {
  roundIndex: number;
  roundName: 'Quarterfinal' | 'Semifinal' | 'Final';
  shortLabel: 'QF' | 'SF' | 'FINAL';
  rivalId: string;
  status: 'pending' | 'current' | 'won' | 'lost';
  rewardGold: number;
  rewardSilver: number;
  playerScore?: string;
  rivalScore?: string;
}

export interface TournamentState {
  id: string;
  name: string;
  status: 'active' | 'won' | 'eliminated';
  formatId: MatchFormatId;
  difficultyId: DifficultyId;
  currentRoundIndex: number;
  rounds: TournamentRound[];
  prizeGold: number;
  prizeSilver: number;
  cupsWon: number;
}

export interface PlayerRankInfo {
  level: number;
  rankTitle: 'Rookie' | 'Striker' | 'Pro' | 'All-Rounder' | 'Legend';
  rankColor: string;
  xpInLevel: number;
  xpForNext: number;
  progressPct: number;
  totalXp: number;
}
export type RewardedAdReason = 'header_coins' | 'double_coins';
export type TossCall = 'odd' | 'even';
export type InningsRole = 'bat' | 'bowl';

export type MatchPhase =
  | 'setup'
  | 'toss_call'
  | 'toss_pick'
  | 'toss_shaking'
  | 'toss_result'
  | 'ball_pick'
  | 'ball_shaking'
  | 'ball_reveal'
  | 'innings_break'
  | 'summary';

export interface SquadPlayer {
  id: string;
  name: string;
  careerRuns: number;
  careerWickets: number;
  careerMatches: number;
}

export interface CustomTeam {
  name: string;
  tag: string;
  color: string;
  emblem: EmblemId;
  captainId: string;
  players: SquadPlayer[];
}

export interface TeamMatchRecord {
  id: string;
  playedAt: string;
  rivalId: string;
  rivalName: string;
  rivalTag: string;
  formatId: MatchFormatId;
  difficultyId: DifficultyId;
  playerRuns: number;
  playerWickets: number;
  playerOvers: string;
  rivalRuns: number;
  rivalWickets: number;
  rivalOvers: string;
  outcome: 'win' | 'loss' | 'tie';
  playedByName: string;
  teamName: string;
  teamTag: string;
}

export interface TeamStats {
  matches: number;
  wins: number;
  losses: number;
  ties: number;
  totalRuns: number;
  totalWickets: number;
}

export interface TeamRecord {
  teamId: string;
  inviteCode: string;
  name: string;
  tag: string;
  color: string;
  emblem: EmblemId;
  captainId: string;
  players: SquadPlayer[];
  memberAccountIds: string[];
  stats: TeamStats;
  matchHistory: TeamMatchRecord[];
  createdAt: string;
}

export interface UserStats {
  matches: number;
  wins: number;
  losses: number;
  ties: number;
  totalRuns: number;
  totalWickets: number;
  highScore: number;
  winStreak: number;
  bestStreak: number;
  streakTarget: number;
}

export interface UserSettings {
  fastMode: boolean;
  haptics: boolean;
  reducedMotion: boolean;
  soundEnabled?: boolean;
  musicEnabled?: boolean;
}

export interface UserAccount {
  id: string;
  playerId: string; // Unique editable Player ID e.g. PLY-7K4M
  username: string;
  /** Deprecated legacy plaintext field — automatically migrated & deleted */
  passcode?: string;
  passcodeHash: string;
  passcodeSalt: string;
  isGuest: boolean;
  displayName: string;
  coins: number; // Gold Coins (preserved key for legacy compatibility)
  silverCoins: number; // Silver Coins
  unlockedSkins: string[];
  equippedSkin: string;
  dailyAdsDate: string;
  dailyAdsUsed: number;
  /** Active team ID in localStorage team registry; null = Free Agent (left team) */
  activeTeamId: string | null;
  /** Active squad snapshot used in matches & backwards compatibility */
  team: CustomTeam;
  stats: UserStats;
  matchHistory: TeamMatchRecord[];
  settings: UserSettings;
  xp: number;
  tournament: TournamentState;
  notifications: LocalNotification[];
}

export interface LocalStoreData {
  accounts: Record<string, UserAccount>;
  teams: Record<string, TeamRecord>;
  activeAccountId: string | null;
  rememberLogin: boolean;
}

export interface LivePlayerMatchStat {
  id: string;
  name: string;
  runs: number;
  ballsFaced: number;
  fours: number;
  sixes: number;
  isOut: boolean;
  ballsBowled: number;
  runsConceded: number;
  wickets: number;
}

export interface BallOutcomeRecord {
  ballNumber: number;
  playerPick: number;
  cpuPick: number;
  runsAwarded: number;
  isWicket: boolean;
  label: string; // '1'..'6' or 'W'
  battingSide: 'player' | 'cpu';
}

export interface InningsState {
  battingSide: 'player' | 'cpu';
  runs: number;
  wickets: number;
  balls: number;
  recentBalls: BallOutcomeRecord[];
  batterStats: Record<string, LivePlayerMatchStat>;
  bowlerStats: Record<string, LivePlayerMatchStat>;
}

export interface CalloutVisual {
  text: string;
  subtext: string;
  tone: 'amber' | 'emerald' | 'crimson' | 'azure';
  fx: 'none' | 'ball' | 'stumps' | 'trophy' | 'coins';
}

export interface ActiveMatchState {
  formatId: MatchFormatId;
  difficultyId: DifficultyId;
  rivalId: string;
  phase: MatchPhase;
  tossCall: TossCall | null;
  tossWinner: 'player' | 'cpu' | null;
  tossPlayerPick: number;
  tossCpuPick: number;
  inningsNumber: 1 | 2;
  target: number | null;
  innings1: InningsState | null;
  currentInnings: InningsState | null;
  playerHandValue: number; // 0 = closed fist, 1..6 = reveal
  cpuHandValue: number;
  shakeStep: number; // 0..3
  lastCallout: CalloutVisual | null;
  playerPickHistory: number[];
  result: 'win' | 'loss' | 'tie' | null;
  resultHeadline: string;
  resultDetail: string;
  baseCoinsEarned: number;
  baseSilverEarned: number;
  doubledCoinsClaimed: boolean;
  matchScoreValue: number;
  isTournamentMatch?: boolean;
  tournamentRoundIndex?: number;
}

const STORAGE_KEY = 'floodlight_hand_cricket_v1';
const SESSION_ACCOUNT_KEY = 'floodlight_hand_cricket_session_acc';
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomChars(len: number): string {
  let out = '';
  for (let i = 0; i < len; i++) {
    out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return out;
}

export function generateSalt(): string {
  try {
    if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
      const bytes = new Uint8Array(12);
      window.crypto.getRandomValues(bytes);
      return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    // Fallback below
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 14)}`;
}

/** Deterministic non-plaintext fallback hash when crypto.subtle is unavailable */
function fallbackHashHex(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let round = 0; round < 64; round++) {
    const str = `${round}:${input}:${h1 ^ h2}`;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 ^= ch;
      h1 = Math.imul(h1, 0x01000193) >>> 0;
      h2 ^= ch + ((h1 << 6) | (h1 >>> 26));
      h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
    }
  }
  return (
    h1.toString(16).padStart(8, '0') +
    h2.toString(16).padStart(8, '0') +
    ((h1 ^ h2) >>> 0).toString(16).padStart(8, '0')
  );
}

/**
 * Hashes a passcode with a per-user salt via Web Crypto SHA-256,
 * falling back cleanly to a deterministic salted hash if SubtleCrypto is unavailable.
 * Never returns or stores plain-text passcodes.
 */
export async function hashPasscode(
  passcode: string,
  salt: string
): Promise<string> {
  const payload = `fhc_v2:${salt}:${passcode}`;
  try {
    if (
      typeof window !== 'undefined' &&
      window.crypto?.subtle &&
      typeof TextEncoder !== 'undefined'
    ) {
      const encoded = new TextEncoder().encode(payload);
      const digest = await window.crypto.subtle.digest('SHA-256', encoded);
      const hex = Array.from(new Uint8Array(digest), (b) =>
        b.toString(16).padStart(2, '0')
      ).join('');
      return `sha256:${hex}`;
    }
  } catch {
    // Use fallback below
  }
  return `fnv:${fallbackHashHex(payload)}`;
}

export async function verifyAccountPasscode(
  account: UserAccount,
  candidate: string
): Promise<boolean> {
  if (account.passcodeHash && account.passcodeSalt) {
    if (account.passcodeHash.startsWith('fnv:')) {
      const expected = `fnv:${fallbackHashHex(`fhc_v2:${account.passcodeSalt}:${candidate}`)}`;
      return expected === account.passcodeHash;
    }
    const computed = await hashPasscode(candidate, account.passcodeSalt);
    return computed === account.passcodeHash;
  }
  // Legacy unmigrated fallback so pre-existing accounts are never locked out
  if (typeof account.passcode === 'string' && account.passcode.length > 0) {
    return account.passcode === candidate;
  }
  return false;
}

export async function migrateLegacyPasscodes(
  store: LocalStoreData
): Promise<{ store: LocalStoreData; changed: boolean }> {
  let changed = false;
  const nextAccounts: Record<string, UserAccount> = { ...store.accounts };

  for (const [id, acc] of Object.entries(store.accounts)) {
    const hasPlaintextKey = Object.prototype.hasOwnProperty.call(
      acc,
      'passcode'
    );
    if (!hasPlaintextKey) continue;

    changed = true;
    const legacyPlain = typeof acc.passcode === 'string' ? acc.passcode : '';
    let passcodeHash = acc.passcodeHash || '';
    let passcodeSalt = acc.passcodeSalt || '';

    if (legacyPlain.length > 0 && !passcodeHash) {
      passcodeSalt = passcodeSalt || generateSalt();
      passcodeHash = await hashPasscode(legacyPlain, passcodeSalt);
    }

    const cleaned: UserAccount = {
      ...acc,
      passcodeHash,
      passcodeSalt,
    };
    delete cleaned.passcode;
    nextAccounts[id] = cleaned;
  }

  return {
    store: changed ? { ...store, accounts: nextAccounts } : store,
    changed,
  };
}

export function normalizePlayerId(raw: string): string {
  return raw
    .toUpperCase()
    .trim()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 14);
}

export function normalizeInviteCode(raw: string): string {
  return raw
    .toUpperCase()
    .trim()
    .replace(/[^A-Z0-9-]/g, '');
}

export function generateUniquePlayerId(
  accounts: Record<string, UserAccount>
): string {
  const used = new Set(
    Object.values(accounts).map((a) => normalizePlayerId(a.playerId || ''))
  );
  for (let i = 0; i < 100; i++) {
    const candidate = `PLY-${randomChars(4)}`;
    if (!used.has(candidate)) return candidate;
  }
  return `PLY-${Date.now().toString(36).slice(-4).toUpperCase()}`;
}

export function generateUniqueTeamId(
  teams: Record<string, TeamRecord>
): string {
  const used = new Set(Object.keys(teams));
  for (let i = 0; i < 100; i++) {
    const candidate = `TM-${randomChars(6)}`;
    if (!used.has(candidate)) return candidate;
  }
  return `TM-${Date.now().toString(36).slice(-6).toUpperCase()}`;
}

export function generateUniqueInviteCode(
  teams: Record<string, TeamRecord>
): string {
  const used = new Set(
    Object.values(teams).map((t) => normalizeInviteCode(t.inviteCode))
  );
  for (let i = 0; i < 100; i++) {
    const candidate = `HC-${randomChars(4)}-${randomChars(2)}`;
    if (!used.has(candidate)) return candidate;
  }
  return `HC-${randomChars(4)}-${Date.now().toString().slice(-2)}`;
}

export function getLocalDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDefaultTeam(): CustomTeam {
  const players: SquadPlayer[] = [
    {
      id: 'p1',
      name: 'Alex Mercer',
      careerRuns: 0,
      careerWickets: 0,
      careerMatches: 0,
    },
    {
      id: 'p2',
      name: 'Samir Patel',
      careerRuns: 0,
      careerWickets: 0,
      careerMatches: 0,
    },
    {
      id: 'p3',
      name: 'Jordan Reid',
      careerRuns: 0,
      careerWickets: 0,
      careerMatches: 0,
    },
    {
      id: 'p4',
      name: 'Maya Chen',
      careerRuns: 0,
      careerWickets: 0,
      careerMatches: 0,
    },
  ];
  return {
    name: 'Metro Strikers',
    tag: 'MTR',
    color: '#38BDF8',
    emblem: 'crown',
    captainId: 'p1',
    players,
  };
}

export function createTeamRecordFromCustom(params: {
  team: CustomTeam;
  ownerAccountId: string;
  existingTeams: Record<string, TeamRecord>;
  initialStats?: Partial<TeamStats>;
}): TeamRecord {
  const teamId = generateUniqueTeamId(params.existingTeams);
  const inviteCode = generateUniqueInviteCode(params.existingTeams);
  return {
    teamId,
    inviteCode,
    name: params.team.name.trim() || 'Metro Strikers',
    tag:
      params.team.tag
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 4) || 'MTR',
    color: params.team.color || '#38BDF8',
    emblem: params.team.emblem || 'crown',
    captainId: params.team.captainId || params.team.players[0]?.id || '',
    players: params.team.players.map((p) => ({ ...p })),
    memberAccountIds: [params.ownerAccountId],
    stats: {
      matches: params.initialStats?.matches ?? 0,
      wins: params.initialStats?.wins ?? 0,
      losses: params.initialStats?.losses ?? 0,
      ties: params.initialStats?.ties ?? 0,
      totalRuns: params.initialStats?.totalRuns ?? 0,
      totalWickets: params.initialStats?.totalWickets ?? 0,
    },
    matchHistory: [],
    createdAt: new Date().toISOString(),
  };
}

export function teamRecordToCustomTeam(rec: TeamRecord): CustomTeam {
  return {
    name: rec.name,
    tag: rec.tag,
    color: rec.color,
    emblem: rec.emblem,
    captainId: rec.captainId,
    players: rec.players.map((p) => ({ ...p })),
  };
}

export function getPlayerRankInfo(xp: number): PlayerRankInfo {
  const safeXp = Math.max(0, Math.floor(Number.isFinite(xp) ? xp : 0));
  const xpPerLevel = 200;
  const level = Math.floor(safeXp / xpPerLevel) + 1;
  const xpInLevel = safeXp % xpPerLevel;
  const progressPct = Math.min(100, Math.round((xpInLevel / xpPerLevel) * 100));

  let rankTitle: PlayerRankInfo['rankTitle'] = 'Rookie';
  let rankColor = '#94A3B8';
  if (level >= 12) {
    rankTitle = 'Legend';
    rankColor = '#F5B942';
  } else if (level >= 8) {
    rankTitle = 'All-Rounder';
    rankColor = '#A855F7';
  } else if (level >= 5) {
    rankTitle = 'Pro';
    rankColor = '#00D4FF';
  } else if (level >= 3) {
    rankTitle = 'Striker';
    rankColor = '#22C55E';
  }

  return {
    level,
    rankTitle,
    rankColor,
    xpInLevel,
    xpForNext: xpPerLevel,
    progressPct,
    totalXp: safeXp,
  };
}

export function createFloodlightCup(params?: {
  formatId?: MatchFormatId;
  difficultyId?: DifficultyId;
  cupsWon?: number;
}): TournamentState {
  const formatId = params?.formatId ?? 'blitz_t3';
  const difficultyId = params?.difficultyId ?? 'pro';
  const cupsWon = params?.cupsWon ?? 0;

  // Pick 3 distinct international city rivals for QF -> SF -> Final
  const pool = [...RIVAL_TEAMS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const chosen = pool.slice(0, 3);

  const rounds: TournamentRound[] = [
    {
      roundIndex: 0,
      roundName: 'Quarterfinal',
      shortLabel: 'QF',
      rivalId: chosen[0]?.id ?? 'syd',
      status: 'current',
      rewardGold: 45,
      rewardSilver: 70,
    },
    {
      roundIndex: 1,
      roundName: 'Semifinal',
      shortLabel: 'SF',
      rivalId: chosen[1]?.id ?? 'ldn',
      status: 'pending',
      rewardGold: 75,
      rewardSilver: 110,
    },
    {
      roundIndex: 2,
      roundName: 'Final',
      shortLabel: 'FINAL',
      rivalId: chosen[2]?.id ?? 'chn',
      status: 'pending',
      rewardGold: 180,
      rewardSilver: 260,
    },
  ];

  return {
    id: `cup_${Date.now()}`,
    name: 'Floodlight Knockout Cup',
    status: 'active',
    formatId,
    difficultyId,
    currentRoundIndex: 0,
    rounds,
    prizeGold: 300,
    prizeSilver: 440,
    cupsWon,
  };
}

export function createDefaultNotifications(): LocalNotification[] {
  return [
    {
      id: 'notif_welcome',
      title: 'Welcome to HANDZO',
      detail: 'Floodlight Cup is live! Win 3 knockout rounds for 300 Gold & 440 Silver.',
      createdAt: new Date().toISOString(),
      tone: 'blue',
      read: false,
    },
  ];
}

export function createAccount(params: {
  username: string;
  passcodeHash?: string;
  passcodeSalt?: string;
  playerId?: string;
  displayName: string;
  isGuest: boolean;
  existingAccounts?: Record<string, UserAccount>;
  activeTeamId?: string | null;
  team?: CustomTeam;
}): UserAccount {
  const freeSkins = HAND_SKINS.filter((s) => s.price === 0).map((s) => s.id);
  const prefersReduced =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cleanUser = params.username.toLowerCase().trim();
  const id = params.isGuest ? 'guest_local' : `acc_${cleanUser}`;
  const playerId = params.playerId
    ? normalizePlayerId(params.playerId)
    : generateUniquePlayerId(params.existingAccounts ?? {});

  return {
    id,
    playerId,
    username: cleanUser,
    passcodeHash: params.passcodeHash ?? '',
    passcodeSalt: params.passcodeSalt ?? '',
    isGuest: params.isGuest,
    displayName: params.displayName.trim() || 'Night Striker',
    coins: getConfig('startingCoins') as number,
    silverCoins: getConfig('startingSilverCoins') as number,
    unlockedSkins: freeSkins,
    equippedSkin: freeSkins[0] ?? 'warm_ivory',
    dailyAdsDate: getLocalDateKey(),
    dailyAdsUsed: 0,
    activeTeamId: params.activeTeamId ?? null,
    team: params.team ?? createDefaultTeam(),
    stats: {
      matches: 0,
      wins: 0,
      losses: 0,
      ties: 0,
      totalRuns: 0,
      totalWickets: 0,
      highScore: 0,
      winStreak: 0,
      bestStreak: 0,
      streakTarget: 3,
    },
    matchHistory: [],
    settings: {
      fastMode: false,
      haptics: true,
      reducedMotion: prefersReduced,
      soundEnabled: true,
      musicEnabled: true,
    },
    xp: 0,
    tournament: createFloodlightCup(),
    notifications: createDefaultNotifications(),
  };
}

export function normalizeAccountDailyAds(account: UserAccount): UserAccount {
  const today = getLocalDateKey();
  if (account.dailyAdsDate !== today) {
    return {
      ...account,
      dailyAdsDate: today,
      dailyAdsUsed: 0,
    };
  }
  return account;
}

/**
 * Non-destructively loads & migrates existing localStorage accounts, coins,
 * skins, stats, and custom teams into the shared browser team registry.
 */
export function loadLocalStore(): LocalStoreData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const sessionAccId = (() => {
      try {
        return window.sessionStorage.getItem(SESSION_ACCOUNT_KEY);
      } catch {
        return null;
      }
    })();

    if (!raw) {
      return {
        accounts: {},
        teams: {},
        activeAccountId: null,
        rememberLogin: true,
      };
    }

    const parsed = JSON.parse(raw) as Partial<LocalStoreData>;
    if (!parsed || typeof parsed !== 'object' || !parsed.accounts) {
      return {
        accounts: {},
        teams: {},
        activeAccountId: null,
        rememberLogin: true,
      };
    }

    const freeSkinIds = HAND_SKINS.filter((s) => s.price === 0).map((s) => s.id);
    const teams: Record<string, TeamRecord> = {};
    if (parsed.teams && typeof parsed.teams === 'object') {
      for (const [tid, rec] of Object.entries(parsed.teams)) {
        if (rec && rec.teamId && Array.isArray(rec.players)) {
          teams[tid] = {
            ...rec,
            memberAccountIds: Array.isArray(rec.memberAccountIds)
              ? rec.memberAccountIds
              : [],
            stats: {
              matches: rec.stats?.matches ?? 0,
              wins: rec.stats?.wins ?? 0,
              losses: rec.stats?.losses ?? 0,
              ties: rec.stats?.ties ?? 0,
              totalRuns: rec.stats?.totalRuns ?? 0,
              totalWickets: rec.stats?.totalWickets ?? 0,
            },
            matchHistory: Array.isArray(rec.matchHistory)
              ? rec.matchHistory
              : [],
          };
        }
      }
    }

    const normalizedAccounts: Record<string, UserAccount> = {};
    for (const [key, rawAcc] of Object.entries(parsed.accounts)) {
      if (!rawAcc || !rawAcc.id || !rawAcc.team || !Array.isArray(rawAcc.team.players)) {
        continue;
      }

      const acc = normalizeAccountDailyAds(rawAcc as UserAccount);
      const mergedUnlocked = Array.from(
        new Set([...freeSkinIds, ...(Array.isArray(acc.unlockedSkins) ? acc.unlockedSkins : [])])
      );
      const silverCoins =
        typeof acc.silverCoins === 'number' && Number.isFinite(acc.silverCoins)
          ? acc.silverCoins
          : (getConfig('startingSilverCoins') as number);

      const playerId =
        typeof acc.playerId === 'string' && acc.playerId.trim().length >= 3
          ? normalizePlayerId(acc.playerId)
          : generateUniquePlayerId(normalizedAccounts);

      // Non-destructively migrate legacy custom team into shared localStorage team registry
      let activeTeamId: string | null =
        (rawAcc as Partial<UserAccount>).activeTeamId === undefined
          ? null
          : acc.activeTeamId;

      if ((rawAcc as Partial<UserAccount>).activeTeamId === undefined) {
        // Legacy account with custom team -> register it into teams registry automatically
        const migratedTeam = createTeamRecordFromCustom({
          team: acc.team,
          ownerAccountId: acc.id,
          existingTeams: teams,
          initialStats: {
            matches: acc.stats?.matches ?? 0,
            wins: acc.stats?.wins ?? 0,
            losses: acc.stats?.losses ?? 0,
            ties: acc.stats?.ties ?? 0,
            totalRuns: acc.stats?.totalRuns ?? 0,
            totalWickets: acc.stats?.totalWickets ?? 0,
          },
        });
        teams[migratedTeam.teamId] = migratedTeam;
        activeTeamId = migratedTeam.teamId;
      } else if (activeTeamId !== null && !teams[activeTeamId]) {
        // Re-register if dangling pointer
        const recovered = createTeamRecordFromCustom({
          team: acc.team,
          ownerAccountId: acc.id,
          existingTeams: teams,
        });
        teams[recovered.teamId] = recovered;
        activeTeamId = recovered.teamId;
      }

      const syncedTeam =
        activeTeamId && teams[activeTeamId]
          ? teamRecordToCustomTeam(teams[activeTeamId])
          : acc.team;

      const computedLegacyXp =
        (acc.stats?.wins ?? 0) * 120 +
        (acc.stats?.ties ?? 0) * 65 +
        (acc.stats?.losses ?? 0) * 35 +
        Math.floor((acc.stats?.totalRuns ?? 0) / 2);

      const safeXp =
        typeof acc.xp === 'number' && Number.isFinite(acc.xp)
          ? acc.xp
          : computedLegacyXp;

      const safeTournament: TournamentState =
        acc.tournament &&
        Array.isArray(acc.tournament.rounds) &&
        acc.tournament.rounds.length === 3
          ? acc.tournament
          : createFloodlightCup();

      const safeNotifications: LocalNotification[] =
        Array.isArray(acc.notifications) && acc.notifications.length > 0
          ? acc.notifications.slice(0, 15)
          : createDefaultNotifications();

      const safeWinStreak =
        typeof acc.stats?.winStreak === 'number' &&
        Number.isFinite(acc.stats.winStreak)
          ? Math.max(0, Math.floor(acc.stats.winStreak))
          : 0;
      const safeStreakTarget =
        typeof acc.stats?.streakTarget === 'number' &&
        Number.isFinite(acc.stats.streakTarget) &&
        acc.stats.streakTarget >= 1
          ? Math.floor(acc.stats.streakTarget)
          : Math.max(3, safeWinStreak >= 3 ? safeWinStreak + 2 : 3);

      normalizedAccounts[key] = {
        ...acc,
        playerId,
        passcodeHash: acc.passcodeHash ?? '',
        passcodeSalt: acc.passcodeSalt ?? '',
        silverCoins,
        unlockedSkins: mergedUnlocked,
        equippedSkin: mergedUnlocked.includes(acc.equippedSkin)
          ? acc.equippedSkin
          : freeSkinIds[0] ?? 'warm_ivory',
        activeTeamId,
        team: syncedTeam,
        stats: {
          matches: acc.stats?.matches ?? 0,
          wins: acc.stats?.wins ?? 0,
          losses: acc.stats?.losses ?? 0,
          ties: acc.stats?.ties ?? 0,
          totalRuns: acc.stats?.totalRuns ?? 0,
          totalWickets: acc.stats?.totalWickets ?? 0,
          highScore: acc.stats?.highScore ?? 0,
          winStreak: safeWinStreak,
          bestStreak: acc.stats?.bestStreak ?? safeWinStreak,
          streakTarget: safeStreakTarget,
        },
        matchHistory: Array.isArray(acc.matchHistory) ? acc.matchHistory : [],
        xp: safeXp,
        tournament: safeTournament,
        notifications: safeNotifications,
      };
    }

    const rememberLogin =
      typeof parsed.rememberLogin === 'boolean' ? parsed.rememberLogin : true;

    let activeId: string | null = null;
    if (sessionAccId && normalizedAccounts[sessionAccId]) {
      activeId = sessionAccId;
    } else if (
      parsed.activeAccountId &&
      normalizedAccounts[parsed.activeAccountId]
    ) {
      activeId = parsed.activeAccountId;
    }

    return {
      accounts: normalizedAccounts,
      teams,
      activeAccountId: activeId,
      rememberLogin,
    };
  } catch {
    return {
      accounts: {},
      teams: {},
      activeAccountId: null,
      rememberLogin: true,
    };
  }
}

export function saveLocalStore(store: LocalStoreData): void {
  try {
    const persistedPayload: LocalStoreData = {
      ...store,
      activeAccountId: store.rememberLogin ? store.activeAccountId : null,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persistedPayload));

    if (store.rememberLogin) {
      window.sessionStorage.removeItem(SESSION_ACCOUNT_KEY);
    } else if (store.activeAccountId) {
      window.sessionStorage.setItem(SESSION_ACCOUNT_KEY, store.activeAccountId);
    } else {
      window.sessionStorage.removeItem(SESSION_ACCOUNT_KEY);
    }
  } catch {
    // Ignore storage quota errors in sandboxed iframes
  }
}

export function formatOvers(balls: number): string {
  const completed = Math.floor(balls / 6);
  const rem = balls % 6;
  return `${completed}.${rem}`;
}

/**
 * Adaptive Cricket AI Engine.
 * - Rookie: Uniform random 1..6.
 * - Pro: Situational chase awareness + moderate recent frequency tracking.
 * - Legend: Actively models recent and overall frequency distribution to hunt
 *   favorite numbers when bowling and evade traps when batting.
 * - Assist mode (optional Game Menu toggle): gently softens AI reads without
 *   eliminating the risk-reward tension.
 */
export function pickCpuNumber(params: {
  difficulty: DifficultyId;
  cpuIsBatting: boolean;
  playerHistory: number[];
  runsNeeded: number | null;
  ballsLeft: number | null;
  assistOn: boolean;
  playerPicked?: number;
}): number {
  const {
    difficulty,
    cpuIsBatting,
    playerHistory,
    runsNeeded,
    ballsLeft,
    assistOn,
    playerPicked,
  } = params;

  const uniformPick = () => 1 + Math.floor(Math.random() * 6);

  const counts: Record<number, number> = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 };
  playerHistory.forEach((n, idx) => {
    if (n >= 1 && n <= 6) {
      const recencyWeight = idx >= playerHistory.length - 5 ? 2.2 : 1.0;
      counts[n] += recencyWeight;
    }
  });

  const sampleWeighted = (weights: number[]): number => {
    const total = weights.reduce((a, b) => a + Math.max(0.01, b), 0);
    let r = Math.random() * total;
    for (let i = 0; i < 6; i++) {
      r -= Math.max(0.01, weights[i]);
      if (r <= 0) return i + 1;
    }
    return 6;
  };

  let choice = uniformPick();

  if (difficulty === 'rookie') {
    choice = uniformPick();
  } else if (difficulty === 'pro') {
    if (!cpuIsBatting) {
      if (Math.random() < 0.45 && playerHistory.length >= 2) {
        const weights = [1, 2, 3, 4, 5, 6].map((n) => counts[n]);
        choice = sampleWeighted(weights);
      } else {
        choice = sampleWeighted([0.9, 1.0, 1.0, 1.25, 1.15, 1.35]);
      }
    } else {
      const lastPlayer = playerHistory[playerHistory.length - 1];
      const weights = [1, 2, 3, 4, 5, 6].map((n) => {
        let w = n >= 4 ? 1.35 : 0.85;
        if (runsNeeded !== null && runsNeeded <= 6) {
          w = n >= runsNeeded ? 1.8 : 0.6;
        } else if (ballsLeft !== null && ballsLeft <= 3) {
          w = n >= 4 ? 1.9 : 0.45;
        }
        if (n === lastPlayer) w *= 0.65;
        return w;
      });
      choice = sampleWeighted(weights);
    }
  } else {
    if (!cpuIsBatting) {
      const weights = [1, 2, 3, 4, 5, 6].map((n) => {
        let w = Math.pow(counts[n], 1.45);
        if (runsNeeded !== null && runsNeeded <= 6 && n === runsNeeded) {
          w *= 1.6;
        }
        if (ballsLeft !== null && ballsLeft <= 3 && n >= 5) {
          w *= 1.4;
        }
        return w;
      });
      choice = sampleWeighted(weights);
    } else {
      const maxCount = Math.max(...Object.values(counts));
      const weights = [1, 2, 3, 4, 5, 6].map((n) => {
        const threat = counts[n] / Math.max(1, maxCount);
        let w = (1.3 - threat * 0.85) * (0.7 + n * 0.16);
        if (runsNeeded !== null && runsNeeded <= 6 && n >= runsNeeded) {
          w *= 1.65;
        } else if (ballsLeft !== null && ballsLeft <= 4 && n >= 5) {
          w *= 1.6;
        }
        return Math.max(0.15, w);
      });
      choice = sampleWeighted(weights);
    }
  }

  const mercy = getConfig('assistAiMercy') as number;
  if (
    assistOn &&
    !cpuIsBatting &&
    playerPicked !== undefined &&
    choice === playerPicked &&
    Math.random() < mercy
  ) {
    const others = [1, 2, 3, 4, 5, 6].filter((n) => n !== playerPicked);
    choice = others[Math.floor(Math.random() * others.length)];
  }

  return choice;
}
