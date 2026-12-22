// tslint:disable
/* eslint-disable */
import {
  ArrowLeft,
  Gamepad,
  HelpCircle,
  Home,
  Menu,
  Package,
  Play,
  Plus,
  RotateCw,
  Settings,
  Shield,
  Sparkles,
  Star,
  Trophy,
  User,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AuthModal } from './AuthModal';
import { BootIntro } from './BootIntro';
import {
  ASSETS_MANIFEST,
  BACKGROUND_MUSIC_PATH,
  DIFFICULTY_TIERS,
  DifficultyId,
  EmblemId,
  getConfig,
  HAND_SKINS,
  HandSkinDef,
  MATCH_FORMATS,
  MatchFormatId,
  RIVAL_TEAMS,
  RivalTeamDef,
  SPRITE_CONFIGS,
  THEME,
} from './constants';
import {
  DashboardView,
  IconBell,
  IconDashboard,
  IconGtnMark,
  IconRankings,
  IconSearch,
  RankingsView,
  TournamentsView,
} from './EsportsViews';
import {
  ActiveMatchState,
  AppTab,
  BallOutcomeRecord,
  CalloutVisual,
  createAccount,
  createDefaultTeam,
  createFloodlightCup,
  createTeamRecordFromCustom,
  CustomTeam,
  formatOvers,
  generateSalt,
  getPlayerRankInfo,
  hashPasscode,
  InningsRole,
  InningsState,
  LivePlayerMatchStat,
  loadLocalStore,
  LocalNotification,
  LocalStoreData,
  migrateLegacyPasscodes,
  normalizeAccountDailyAds,
  normalizePlayerId,
  NotificationTone,
  pickCpuNumber,
  ProfileSubTab,
  RewardedAdReason,
  saveLocalStore,
  ShopSubTab,
  SquadPlayer,
  TeamMatchRecord,
  TeamRecord,
  teamRecordToCustomTeam,
  TeamSubTab,
  TossCall,
  TournamentState,
  UserAccount,
  verifyAccountPasscode,
} from './gameTypes';
import { EmblemSvg, HandSvg } from './HandSvg';
import {
  HandShopView,
  ProfileView,
  RewardedAdModal,
  SkinPurchaseModal,
  TeamManagerView,
} from './SecondaryViews';
import { SpriteAnimationState, SpriteRenderer } from './SpriteRenderer';
import BackgroundMusic from './utils/BackgroundMusic';
import {
  createFixedStepper,
  drawBackground,
  gameAudio,
  GameState,
  MenuOverlay,
  prepareCanvas,
  useAssets,
  useInput,
  useIsMobile,
  usePageVisibility,
} from './utils/helper';
import {
  CloudSyncStatus,
  getOrCreateCloudPlayerId,
  loadOrCreateCloudProfile,
  PlayerProfileSnapshot,
  syncMatchEndToCloud,
  upsertCloudProfile,
} from './utils/supabaseSync';
import {
  usePlayground,
  usePlaygroundGameLifecycle,
  usePlaygroundResume,
  useRpc,
} from './utils/usePlayground';

interface CustomWindow extends Window {
  canHandleBackKey?: boolean;
}

interface FxParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  kind: 'spark' | 'coin';
}

interface CanvasFxState {
  particles: FxParticle[];
  shakeTimer: number;
  shakeIntensity: number;
  burstKind: 'none' | 'ball' | 'stumps' | 'trophy' | 'coins';
  burstTimer: number;
  burstMax: number;
  ballAnim: SpriteAnimationState;
  stumpAnim: SpriteAnimationState;
  coinAnim: SpriteAnimationState;
  trophyAnim: SpriteAnimationState;
  time: number;
  urgency: number;
  reducedMotion: boolean;
}

function buildInitialInnings(
  battingSide: 'player' | 'cpu',
  playerTeam: CustomTeam,
  rival: RivalTeamDef
): InningsState {
  const batterStats: Record<string, LivePlayerMatchStat> = {};
  const bowlerStats: Record<string, LivePlayerMatchStat> = {};

  const batters =
    battingSide === 'player'
      ? playerTeam.players.map((p) => ({ id: p.id, name: p.name }))
      : rival.roster.map((name, idx) => ({ id: `${rival.id}_b_${idx}`, name }));

  const bowlers =
    battingSide === 'player'
      ? rival.roster.map((name, idx) => ({ id: `${rival.id}_b_${idx}`, name }))
      : playerTeam.players.map((p) => ({ id: p.id, name: p.name }));

  for (const b of batters) {
    batterStats[b.id] = {
      id: b.id,
      name: b.name,
      runs: 0,
      ballsFaced: 0,
      fours: 0,
      sixes: 0,
      isOut: false,
      ballsBowled: 0,
      runsConceded: 0,
      wickets: 0,
    };
  }
  for (const bw of bowlers) {
    bowlerStats[bw.id] = {
      id: bw.id,
      name: bw.name,
      runs: 0,
      ballsFaced: 0,
      fours: 0,
      sixes: 0,
      isOut: false,
      ballsBowled: 0,
      runsConceded: 0,
      wickets: 0,
    };
  }

  return {
    battingSide,
    runs: 0,
    wickets: 0,
    balls: 0,
    recentBalls: [],
    batterStats,
    bowlerStats,
  };
}

function createEmptyMatch(
  formatId: MatchFormatId,
  difficultyId: DifficultyId,
  rivalId: string
): ActiveMatchState {
  return {
    formatId,
    difficultyId,
    rivalId,
    phase: 'setup',
    tossCall: null,
    tossWinner: null,
    tossPlayerPick: 0,
    tossCpuPick: 0,
    inningsNumber: 1,
    target: null,
    innings1: null,
    currentInnings: null,
    playerHandValue: 0,
    cpuHandValue: 0,
    shakeStep: 0,
    lastCallout: null,
    playerPickHistory: [],
    result: null,
    resultHeadline: '',
    resultDetail: '',
    baseCoinsEarned: 0,
    baseSilverEarned: 0,
    doubledCoinsClaimed: false,
    matchScoreValue: 0,
  };
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stepperRef = useRef<ReturnType<typeof createFixedStepper>>();
  const lastCancelRef = useRef(false);
  const activeTimersRef = useRef<number[]>([]);

  // Sprite renderers (instantiated once using exact metadata dimensions)
  const coinRendererRef = useRef<SpriteRenderer | null>(null);
  const ballRendererRef = useRef<SpriteRenderer | null>(null);
  const trophyRendererRef = useRef<SpriteRenderer | null>(null);
  const stumpRendererRef = useRef<SpriteRenderer | null>(null);
  if (!coinRendererRef.current) {
    coinRendererRef.current = new SpriteRenderer(SPRITE_CONFIGS.coin);
  }
  if (!ballRendererRef.current) {
    ballRendererRef.current = new SpriteRenderer(SPRITE_CONFIGS.ball);
  }
  if (!trophyRendererRef.current) {
    trophyRendererRef.current = new SpriteRenderer(SPRITE_CONFIGS.trophy);
  }
  if (!stumpRendererRef.current) {
    stumpRendererRef.current = new SpriteRenderer(SPRITE_CONFIGS.stumps);
  }

  // --- PLAYGROUND SDK INTEGRATION ---
  const { sdk, isReady } = usePlayground();
  const [exitChat] = useRpc<Record<string, unknown>, void>('ExitChat');
  const { assets, isReady: assetsReady } = useAssets(ASSETS_MANIFEST);
  const isPageVisible = usePageVisibility();
  const isMobile = useIsMobile();

  const canvasWidth = getConfig('baseCanvasWidth') as number;
  const canvasHeight = getConfig('baseCanvasHeight') as number;

  // Load Google Fonts (Big Shoulders Display + Figtree) and sync document title
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title = 'HANDZO';
    if (!document.getElementById('fhc-google-fonts')) {
      const link = document.createElement('link');
      link.id = 'fhc-google-fonts';
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@700;800;900&family=Figtree:wght@400;500;600;700;800&display=swap';
      document.head.appendChild(link);
    }
    gameAudio.setVolume(getConfig('defaultSfxVolume') as number);
  }, []);

  // --- LOCAL ACCOUNT & TEAM REGISTRY STORE ---
  const [store, setStore] = useState<LocalStoreData>(() => {
    const loaded = loadLocalStore();
    if (!loaded.activeAccountId || !loaded.accounts[loaded.activeAccountId]) {
      const nextTeams = { ...loaded.teams };
      let guest = loaded.accounts['guest_local'];
      if (!guest) {
        const defaultTeam = createDefaultTeam();
        const teamRec = createTeamRecordFromCustom({
          team: defaultTeam,
          ownerAccountId: 'guest_local',
          existingTeams: nextTeams,
        });
        nextTeams[teamRec.teamId] = teamRec;
        guest = createAccount({
          username: 'guest',
          displayName: 'Night Striker',
          isGuest: true,
          existingAccounts: loaded.accounts,
          activeTeamId: teamRec.teamId,
          team: teamRecordToCustomTeam(teamRec),
        });
      }
      const next: LocalStoreData = {
        accounts: { ...loaded.accounts, [guest.id]: guest },
        teams: nextTeams,
        activeAccountId: guest.id,
        rememberLogin: loaded.rememberLogin,
      };
      saveLocalStore(next);
      return next;
    }
    // Persist migrated structure non-destructively
    saveLocalStore(loaded);
    return loaded;
  });

  // Non-destructively migrate any legacy plain-text passcodes into salted hashes
  useEffect(() => {
    let active = true;
    void migrateLegacyPasscodes(store).then(({ store: migrated, changed }) => {
      if (active && changed) {
        setStore(migrated);
        saveLocalStore(migrated);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const activeAccount: UserAccount = useMemo(() => {
    const found =
      (store.activeAccountId && store.accounts[store.activeAccountId]) ||
      Object.values(store.accounts)[0] ||
      createAccount({
        username: 'guest',
        displayName: 'Night Striker',
        isGuest: true,
      });
    return normalizeAccountDailyAds(found);
  }, [store]);

  const activeTeamRecord: TeamRecord | null = useMemo(() => {
    if (!activeAccount.activeTeamId) return null;
    return store.teams[activeAccount.activeTeamId] ?? null;
  }, [activeAccount.activeTeamId, store.teams]);

  const allTeams: TeamRecord[] = useMemo(
    () => Object.values(store.teams),
    [store.teams]
  );

  const updateActiveAccount = useCallback(
    (updater: (acc: UserAccount) => UserAccount) => {
      setStore((prev) => {
        const id = prev.activeAccountId;
        if (!id || !prev.accounts[id]) return prev;
        const normalized = normalizeAccountDailyAds(prev.accounts[id]);
        const updated = updater(normalized);
        const next: LocalStoreData = {
          ...prev,
          accounts: { ...prev.accounts, [id]: updated },
        };
        saveLocalStore(next);
        return next;
      });
    },
    []
  );

  // --- APP NAVIGATION & OVERLAY STATES ---
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [teamSubTab, setTeamSubTab] = useState<TeamSubTab>('my_team');
  const [shopSubTab, setShopSubTab] = useState<ShopSubTab>('store');
  const [profileSubTab, setProfileSubTab] = useState<ProfileSubTab>('overview');
  const [shopHighlightSkinId, setShopHighlightSkinId] = useState<
    string | undefined
  >(undefined);
  const [dashboardBuySkin, setDashboardBuySkin] = useState<HandSkinDef | null>(
    null
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [bootIntroActive, setBootIntroActive] = useState(true);
  const bootIntroActiveRef = useRef(bootIntroActive);
  bootIntroActiveRef.current = bootIntroActive;
  const [isGameMenuOpen, setIsGameMenuOpen] = useState(false);
  const [isHowToPlayOpen, setIsHowToPlayOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [sfxMuted, setSfxMuted] = useState<boolean>(
    () => activeAccount.settings.soundEnabled === false
  );
  const [isMusicMuted, setIsMusicMuted] = useState<boolean>(
    () => activeAccount.settings.musicEnabled === false
  );
  const [assistOn, setAssistOn] = useState(false); // Single-player Assist toggle (off by default)

  // Keep audio mute state synced with persisted account preferences
  useEffect(() => {
    const persistedSfxMuted = activeAccount.settings.soundEnabled === false;
    const persistedMusicMuted = activeAccount.settings.musicEnabled === false;
    setSfxMuted(persistedSfxMuted);
    setIsMusicMuted(persistedMusicMuted);
    gameAudio.setMuted(persistedSfxMuted);
  }, [
    activeAccount.id,
    activeAccount.settings.soundEnabled,
    activeAccount.settings.musicEnabled,
  ]);

  const handleToggleSfx = useCallback(() => {
    const muted = gameAudio.toggleMute();
    setSfxMuted(muted);
    updateActiveAccount((acc) => ({
      ...acc,
      settings: { ...acc.settings, soundEnabled: !muted },
    }));
  }, [updateActiveAccount]);

  const handleToggleMusic = useCallback(() => {
    gameAudio.playCrispClick();
    setIsMusicMuted((prev) => {
      const nextMuted = !prev;
      updateActiveAccount((acc) => ({
        ...acc,
        settings: { ...acc.settings, musicEnabled: !nextMuted },
      }));
      return nextMuted;
    });
  }, [updateActiveAccount]);
  const [liveAnnouncement, setLiveAnnouncement] = useState(
    'Welcome to HANDZO Hand Cricket.'
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const pushNotification = useCallback(
    (title: string, detail: string, tone: NotificationTone = 'blue') => {
      const notif: LocalNotification = {
        id: `n_${Date.now()}_${Math.floor(Math.random() * 999)}`,
        title,
        detail,
        createdAt: new Date().toISOString(),
        tone,
        read: false,
      };
      updateActiveAccount((acc) => ({
        ...acc,
        notifications: [notif, ...(acc.notifications || [])].slice(0, 15),
      }));
    },
    [updateActiveAccount]
  );

  const markAllNotificationsRead = useCallback(() => {
    updateActiveAccount((acc) => ({
      ...acc,
      notifications: (acc.notifications || []).map((n) => ({
        ...n,
        read: true,
      })),
    }));
  }, [updateActiveAccount]);

  // Rewarded Ad abstracted hook state
  const [rewardedAdState, setRewardedAdState] = useState<{
    open: boolean;
    reason: RewardedAdReason;
    secondsLeft: number;
    totalSeconds: number;
  } | null>(null);
  const rewardedAdResolverRef = useRef<((completed: boolean) => void) | null>(
    null
  );

  // Match Configuration & Active Match State
  const [selectedFormat, setSelectedFormat] =
    useState<MatchFormatId>('blitz_t3');
  const [selectedDifficulty, setSelectedDifficulty] =
    useState<DifficultyId>('pro');
  const [selectedRivalId, setSelectedRivalId] = useState<string>(
    RIVAL_TEAMS[0].id
  );
  const [match, setMatch] = useState<ActiveMatchState>(() =>
    createEmptyMatch('blitz_t3', 'pro', RIVAL_TEAMS[0].id)
  );

  const matchRef = useRef(match);
  matchRef.current = match;
  const activeAccountRef = useRef(activeAccount);
  activeAccountRef.current = activeAccount;
  const assistOnRef = useRef(assistOn);
  assistOnRef.current = assistOn;

  // --- SUPABASE CLOUD SYNC STATE (Non-blocking, localStorage offline fallback) ---
  const cloudPlayerId = useMemo(() => getOrCreateCloudPlayerId(), []);
  const [cloudSyncStatus, setCloudSyncStatus] =
    useState<CloudSyncStatus>('LOCAL_SAVE');
  const localMutationVersionRef = useRef(0);

  const buildCloudProfileSnapshot = useCallback(
    (acc: UserAccount): PlayerProfileSnapshot => ({
      coins: Math.max(0, Math.floor(acc.coins)),
      streak_count: Math.max(0, Math.floor(acc.stats.winStreak ?? 0)),
      streak_target: Math.max(1, Math.floor(acc.stats.streakTarget ?? 3)),
      wins: Math.max(0, Math.floor(acc.stats.wins ?? 0)),
      matches: Math.max(0, Math.floor(acc.stats.matches ?? 0)),
    }),
    []
  );

  const pushProfileSnapshotToCloud = useCallback(
    (snapshot: PlayerProfileSnapshot) => {
      void upsertCloudProfile(snapshot).then((status) => {
        setCloudSyncStatus(status);
      });
    },
    []
  );

  // On game load: fetch or insert player_profiles row for persistent player_id
  useEffect(() => {
    let mounted = true;
    const loadVersion = localMutationVersionRef.current;
    const initialSnapshot = buildCloudProfileSnapshot(activeAccountRef.current);

    void loadOrCreateCloudProfile(initialSnapshot).then((res) => {
      if (!mounted) return;
      setCloudSyncStatus(res.status);

      if (
        res.status === 'CLOUD_SYNCED' &&
        res.profile &&
        localMutationVersionRef.current === loadVersion
      ) {
        const cloudProfile = res.profile;
        updateActiveAccount((acc) => ({
          ...acc,
          coins: cloudProfile.coins,
          stats: {
            ...acc.stats,
            winStreak: cloudProfile.streak_count,
            streakTarget: cloudProfile.streak_target,
            bestStreak: Math.max(
              acc.stats.bestStreak ?? 0,
              cloudProfile.streak_count
            ),
            wins: cloudProfile.wins,
            matches: cloudProfile.matches,
          },
        }));
      }
    });

    return () => {
      mounted = false;
    };
  }, [buildCloudProfileSnapshot, updateActiveAccount]);

  // High-frequency Canvas FX state (strictly in useRef, never useState)
  const fxRef = useRef<CanvasFxState>({
    particles: [],
    shakeTimer: 0,
    shakeIntensity: 0,
    burstKind: 'none',
    burstTimer: 0,
    burstMax: 1.4,
    ballAnim: { currentAction: 'idle', currentFrame: 0, timer: 0 },
    stumpAnim: { currentAction: 'idle', currentFrame: 0, timer: 0 },
    coinAnim: { currentAction: 'idle', currentFrame: 0, timer: 0 },
    trophyAnim: { currentAction: 'idle', currentFrame: 0, timer: 0 },
    time: 0,
    urgency: 0,
    reducedMotion: false,
  });

  // Do not remove: Playground save/resume
  const { initialLevel, initialScore, persistenceEnabled, autoStartPending } =
    usePlaygroundResume({
      isReady,
      assetsReady,
      onAutoStart: () => {
        if (gameStateRef.current.status === 'START') {
          initGame();
        }
      },
    });

  const startLevel = initialLevel;
  const startScore = initialScore;

  const levelStartScoreRef = useRef(startScore);
  const prevLevelRef = useRef(startLevel);
  const runWonRef = useRef(false);

  const [gameState, setGameState] = useState<GameState>({
    status: 'START',
    score: startScore,
    level: startLevel,
  });

  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  useEffect(() => {
    if (gameState.level !== prevLevelRef.current) {
      prevLevelRef.current = gameState.level;
      levelStartScoreRef.current = gameStateRef.current.score;
    }
  }, [gameState.level]);

  useEffect(() => {
    if (gameState.status === 'VICTORY') {
      runWonRef.current = true;
    }
  }, [gameState.status]);

  // Win/Lose audio stingers tied to gameState.status
  useEffect(() => {
    if (gameState.status === 'GAME_OVER') {
      gameAudio.playDefeatMotif();
    } else if (gameState.status === 'VICTORY') {
      gameAudio.playVictoryFanfare();
    }
  }, [gameState.status]);

  useEffect(() => {
    const canHandleBackKey = gameState.status !== 'START';
    (window as CustomWindow).canHandleBackKey = canHandleBackKey;
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(
        {
          type: 'PLAYGROUND_CAN_HANDLE_BACK_KEY',
          value: canHandleBackKey,
        },
        '*'
      );
    }
  }, [gameState.status]);

  const inputRef = useInput(canvasRef, !bootIntroActive, {
    width: canvasWidth,
    height: canvasHeight,
  });

  // Timer helpers
  const clearAllMatchTimers = useCallback(() => {
    for (const id of activeTimersRef.current) {
      window.clearTimeout(id);
    }
    activeTimersRef.current = [];
  }, []);

  const scheduleMatchTimer = useCallback((fn: () => void, delayMs: number) => {
    const id = window.setTimeout(() => {
      activeTimersRef.current = activeTimersRef.current.filter((t) => t !== id);
      fn();
    }, delayMs);
    activeTimersRef.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    return () => clearAllMatchTimers();
  }, [clearAllMatchTimers]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2600);
  }, []);

  const triggerHaptic = useCallback((pattern: number | number[]) => {
    if (!activeAccountRef.current.settings.haptics) return;
    try {
      navigator.vibrate?.(pattern);
    } catch {
      // Ignore haptics errors on unsupported devices
    }
  }, []);

  const triggerCanvasFx = useCallback(
    (
      kind: 'ball' | 'stumps' | 'trophy' | 'coins',
      color: string,
      shakeAmount = 0
    ) => {
      const fx = fxRef.current;
      fx.burstKind = kind;
      fx.burstMax = kind === 'trophy' ? 3.5 : 1.5;
      fx.burstTimer = fx.burstMax;
      if (!activeAccountRef.current.settings.reducedMotion && shakeAmount > 0) {
        fx.shakeIntensity = shakeAmount;
        fx.shakeTimer = 0.36;
      }

      const cx = canvasWidth / 2;
      const cy = canvasHeight / 2;
      const count = kind === 'coins' ? 18 : 26;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const speed = 130 + Math.random() * 290;
        fx.particles.push({
          x: cx + (Math.random() - 0.5) * 60,
          y: cy + (Math.random() - 0.5) * 40,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (kind === 'coins' ? 120 : 20),
          size: kind === 'coins' ? 38 : 4 + Math.random() * 6,
          color,
          life: 0,
          maxLife: 0.7 + Math.random() * 0.65,
          kind: kind === 'coins' ? 'coin' : 'spark',
        });
      }
    },
    [canvasWidth, canvasHeight]
  );

  // Sync reducedMotion & urgency to fxRef
  useEffect(() => {
    fxRef.current.reducedMotion = activeAccount.settings.reducedMotion;
  }, [activeAccount.settings.reducedMotion]);

  useEffect(() => {
    const fmt =
      MATCH_FORMATS.find((f) => f.id === match.formatId) ?? MATCH_FORMATS[2];
    const inn = match.currentInnings;
    if (
      match.phase !== 'setup' &&
      match.phase !== 'summary' &&
      inn &&
      match.inningsNumber === 2
    ) {
      const ballsLeft =
        fmt.maxBalls !== null ? Math.max(0, fmt.maxBalls - inn.balls) : 99;
      const wktsLeft = Math.max(0, fmt.maxWickets - inn.wickets);
      fxRef.current.urgency = ballsLeft <= 6 || wktsLeft <= 1 ? 1 : 0.35;
    } else {
      fxRef.current.urgency = 0;
    }
  }, [match]);

  // --- SINGLE ABSTRACTED REWARDED AD HOOK ---
  // Replaceable by AdMob / Google IMA SDK in production builds.
  const showRewardedAd = useCallback(
    (reason: RewardedAdReason): Promise<boolean> => {
      return new Promise((resolve) => {
        if (rewardedAdResolverRef.current) {
          rewardedAdResolverRef.current(false);
        }
        rewardedAdResolverRef.current = resolve;
        const total = Math.max(
          1,
          Math.round(getConfig('adCountdownSeconds') as number)
        );
        setRewardedAdState({
          open: true,
          reason,
          secondsLeft: total,
          totalSeconds: total,
        });
      });
    },
    []
  );

  useEffect(() => {
    if (!rewardedAdState?.open || rewardedAdState.secondsLeft <= 0) return;
    const t = window.setTimeout(() => {
      setRewardedAdState((prev) =>
        prev ? { ...prev, secondsLeft: Math.max(0, prev.secondsLeft - 1) } : null
      );
    }, 1000);
    return () => window.clearTimeout(t);
  }, [rewardedAdState]);

  const closeRewardedAd = useCallback((completed: boolean) => {
    setRewardedAdState(null);
    const resolver = rewardedAdResolverRef.current;
    rewardedAdResolverRef.current = null;
    if (resolver) resolver(completed);
  }, []);

  const maxDailyAds = getConfig('maxDailyAds') as number;
  const adsLeftToday = Math.max(0, maxDailyAds - activeAccount.dailyAdsUsed);

  const handleHeaderWatchAd = useCallback(async () => {
    if (adsLeftToday <= 0) {
      gameAudio.playErrorBuzz();
      showToast('Daily Sponsor Break limit reached (0 left today).');
      return;
    }
    gameAudio.playCrispClick();
    const completed = await showRewardedAd('header_coins');
    if (completed) {
      const goldReward = getConfig('watchAdCoins') as number;
      const silverReward = getConfig('watchAdSilverCoins') as number;
      const currAcc = activeAccountRef.current;
      const nextSnapshot = buildCloudProfileSnapshot({
        ...currAcc,
        coins: currAcc.coins + goldReward,
      });
      localMutationVersionRef.current += 1;
      updateActiveAccount((acc) => ({
        ...acc,
        coins: acc.coins + goldReward,
        silverCoins: acc.silverCoins + silverReward,
        dailyAdsUsed: acc.dailyAdsUsed + 1,
        notifications: [
          {
            id: `n_ad_${Date.now()}`,
            title: 'Sponsor Break Bonus',
            detail: `Earned +${goldReward} Gold & +${silverReward} Silver Coins.`,
            createdAt: new Date().toISOString(),
            tone: 'gold' as NotificationTone,
            read: false,
          },
          ...(acc.notifications || []),
        ].slice(0, 15),
      }));
      pushProfileSnapshotToCloud(nextSnapshot);
      gameAudio.playCoinPickup();
      gameAudio.playPowerupChime();
      triggerCanvasFx('coins', THEME.amber, 0);
      showToast(`+${goldReward} Gold & +${silverReward} Silver Coins credited!`);
      setLiveAnnouncement(
        `Earned ${goldReward} gold coins and ${silverReward} silver coins.`
      );
    }
  }, [
    adsLeftToday,
    showRewardedAd,
    updateActiveAccount,
    triggerCanvasFx,
    showToast,
    buildCloudProfileSnapshot,
    pushProfileSnapshotToCloud,
  ]);

  const handleDoubleMatchCoins = useCallback(async () => {
    if (
      matchRef.current.doubledCoinsClaimed ||
      matchRef.current.baseCoinsEarned <= 0
    ) {
      return;
    }
    gameAudio.playCrispClick();
    const completed = await showRewardedAd('double_coins');
    if (completed) {
      const goldBonus = matchRef.current.baseCoinsEarned;
      const silverBonus = matchRef.current.baseSilverEarned;
      const currAcc = activeAccountRef.current;
      const nextSnapshot = buildCloudProfileSnapshot({
        ...currAcc,
        coins: currAcc.coins + goldBonus,
      });
      localMutationVersionRef.current += 1;
      updateActiveAccount((acc) => ({
        ...acc,
        coins: acc.coins + goldBonus,
        silverCoins: acc.silverCoins + silverBonus,
      }));
      pushProfileSnapshotToCloud(nextSnapshot);
      setMatch((prev) => ({ ...prev, doubledCoinsClaimed: true }));
      gameAudio.playCoinPickup();
      gameAudio.playLevelUpStinger();
      triggerCanvasFx('coins', THEME.amber, 0);
      showToast(
        `Doubled! +${goldBonus} Gold & +${silverBonus} Silver bonus awarded!`
      );
    }
  }, [
    showRewardedAd,
    updateActiveAccount,
    triggerCanvasFx,
    showToast,
    buildCloudProfileSnapshot,
    pushProfileSnapshotToCloud,
  ]);

  // --- CORE LIFECYCLE (Playground SDK compatible) ---
  const resetToMatchSetup = useCallback(() => {
    clearAllMatchTimers();
    fxRef.current.particles = [];
    fxRef.current.burstKind = 'none';
    fxRef.current.burstTimer = 0;
    fxRef.current.shakeTimer = 0;
    setMatch(
      createEmptyMatch(selectedFormat, selectedDifficulty, selectedRivalId)
    );
  }, [clearAllMatchTimers, selectedFormat, selectedDifficulty, selectedRivalId]);

  const startRun = useCallback(
    (level: number, score: number) => {
      clearAllMatchTimers();
      levelStartScoreRef.current = score;
      prevLevelRef.current = level;
      runWonRef.current = false;
      setIsGameMenuOpen(false);
      setIsHowToPlayOpen(false);
      setActiveTab('dashboard');
      fxRef.current.particles = [];
      fxRef.current.burstKind = 'none';
      fxRef.current.burstTimer = 0;
      setMatch(
        createEmptyMatch(selectedFormat, selectedDifficulty, selectedRivalId)
      );
      setGameState((prev) => ({
        ...prev,
        status: 'PLAYING',
        level,
        score,
      }));
      if (sdk) {
        sdk.startGame();
      }
    },
    [
      clearAllMatchTimers,
      sdk,
      selectedFormat,
      selectedDifficulty,
      selectedRivalId,
    ]
  );

  const initGame = useCallback(() => {
    if (persistenceEnabled && !runWonRef.current) {
      startRun(gameStateRef.current.level, levelStartScoreRef.current);
    } else {
      startRun(1, 0);
    }
  }, [startRun, persistenceEnabled]);

  const resetGame = useCallback(() => {
    startRun(1, 0);
  }, [startRun]);

  usePlaygroundGameLifecycle(gameState, sdk);

  const hasAutoplayed = useRef(false);
  useEffect(() => {
    if (
      !hasAutoplayed.current &&
      new URLSearchParams(window.location.search).has('autoplay')
    ) {
      hasAutoplayed.current = true;
      initGame();
    }
  }, [initGame]);

  // --- LOCAL DEMO ACCOUNT HANDLERS (Salted Hash + Remember Login + Upgrade) ---
  const handleLogin = useCallback(
    async (
      identifier: string,
      passcode: string,
      rememberLogin: boolean
    ): Promise<string | null> => {
      const trimmed = identifier.trim();
      const lower = trimmed.toLowerCase();
      const upperPid = normalizePlayerId(trimmed);

      const existing = Object.values(store.accounts).find(
        (acc) =>
          !acc.isGuest &&
          (acc.username.toLowerCase() === lower ||
            normalizePlayerId(acc.playerId) === upperPid)
      );

      if (!existing) {
        return 'Account not found on this browser. Check Username / Player ID or Register.';
      }

      const valid = await verifyAccountPasscode(existing, passcode);
      if (!valid) {
        return 'Incorrect passcode for this local account.';
      }

      // If legacy plaintext passcode was still present, upgrade to salted hash now
      let upgradedAcc = existing;
      if (!existing.passcodeHash || existing.passcode !== undefined) {
        const salt = existing.passcodeSalt || generateSalt();
        const hashed = await hashPasscode(passcode, salt);
        upgradedAcc = { ...existing, passcodeHash: hashed, passcodeSalt: salt };
        delete upgradedAcc.passcode;
      }

      const next: LocalStoreData = {
        ...store,
        accounts: { ...store.accounts, [upgradedAcc.id]: upgradedAcc },
        activeAccountId: upgradedAcc.id,
        rememberLogin,
      };
      setStore(next);
      saveLocalStore(next);
      setAuthModalOpen(false);
      showToast(`Welcome back, ${upgradedAcc.displayName}!`);
      return null;
    },
    [store, showToast]
  );

  const handleRegister = useCallback(
    async (params: {
      username: string;
      playerId: string;
      passcode: string;
      confirmPasscode: string;
      displayName: string;
      rememberLogin: boolean;
    }): Promise<string | null> => {
      const cleanUser = params.username
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9_]/g, '');
      const cleanPid = normalizePlayerId(params.playerId);

      if (cleanUser.length < 3) {
        return 'Username must be at least 3 letters/numbers.';
      }
      if (cleanPid.length < 4) {
        return 'Unique Player ID must be at least 4 characters.';
      }
      if (params.passcode.length < 4) {
        return 'Passcode must be at least 4 characters.';
      }
      if (params.passcode !== params.confirmPasscode) {
        return 'Passcode and Confirm Passcode must match.';
      }

      const id = `acc_${cleanUser}`;
      if (store.accounts[id]) {
        return 'That username is already registered in this browser.';
      }
      const duplicatePid = Object.values(store.accounts).some(
        (a) => normalizePlayerId(a.playerId) === cleanPid
      );
      if (duplicatePid) {
        return `Player ID ${cleanPid} is already taken. Choose or generate a unique ID.`;
      }

      const salt = generateSalt();
      const passcodeHash = await hashPasscode(params.passcode, salt);
      const defaultTeam = createDefaultTeam();
      const newTeamRec = createTeamRecordFromCustom({
        team: defaultTeam,
        ownerAccountId: id,
        existingTeams: store.teams,
      });

      const newAcc = createAccount({
        username: cleanUser,
        playerId: cleanPid,
        passcodeHash,
        passcodeSalt: salt,
        displayName: params.displayName.trim() || cleanUser,
        isGuest: false,
        existingAccounts: store.accounts,
        activeTeamId: newTeamRec.teamId,
        team: teamRecordToCustomTeam(newTeamRec),
      });

      const next: LocalStoreData = {
        accounts: { ...store.accounts, [id]: newAcc },
        teams: { ...store.teams, [newTeamRec.teamId]: newTeamRec },
        activeAccountId: id,
        rememberLogin: params.rememberLogin,
      };
      setStore(next);
      saveLocalStore(next);
      setAuthModalOpen(false);
      showToast(
        `Account @${cleanUser} (${cleanPid}) created! +${newAcc.coins}G / +${newAcc.silverCoins}S`
      );
      return null;
    },
    [store, showToast]
  );

  const handleUpgradeGuest = useCallback(
    async (params: {
      username: string;
      playerId: string;
      displayName: string;
      passcode: string;
      confirmPasscode: string;
    }): Promise<string | null> => {
      if (!activeAccount.isGuest) {
        return 'This profile is already a registered local account.';
      }
      const cleanUser = params.username
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9_]/g, '');
      const cleanPid = normalizePlayerId(params.playerId);

      if (cleanUser.length < 3) {
        return 'Username must be at least 3 letters/numbers.';
      }
      if (cleanPid.length < 4) {
        return 'Unique Player ID must be at least 4 characters.';
      }
      if (params.passcode.length < 4) {
        return 'Passcode must be at least 4 characters.';
      }
      if (params.passcode !== params.confirmPasscode) {
        return 'Passcode and Confirm Passcode must match.';
      }

      const newId = `acc_${cleanUser}`;
      if (store.accounts[newId]) {
        return 'That username is already registered in this browser.';
      }
      const duplicatePid = Object.values(store.accounts).some(
        (a) =>
          a.id !== activeAccount.id &&
          normalizePlayerId(a.playerId) === cleanPid
      );
      if (duplicatePid) {
        return `Player ID ${cleanPid} is already used by another profile.`;
      }

      const salt = generateSalt();
      const passcodeHash = await hashPasscode(params.passcode, salt);

      // Preserve 100% of guest coins, skins, team, stats, match history, and settings!
      const upgraded: UserAccount = {
        ...activeAccount,
        id: newId,
        username: cleanUser,
        playerId: cleanPid,
        displayName: params.displayName.trim() || activeAccount.displayName,
        passcodeHash,
        passcodeSalt: salt,
        isGuest: false,
      };
      delete upgraded.passcode;

      const nextTeams = { ...store.teams };
      if (upgraded.activeTeamId && nextTeams[upgraded.activeTeamId]) {
        const rec = nextTeams[upgraded.activeTeamId];
        nextTeams[upgraded.activeTeamId] = {
          ...rec,
          memberAccountIds: Array.from(
            new Set([
              ...rec.memberAccountIds.filter((mid) => mid !== activeAccount.id),
              newId,
            ])
          ),
        };
      }

      const nextAccounts = { ...store.accounts, [newId]: upgraded };
      const next: LocalStoreData = {
        ...store,
        accounts: nextAccounts,
        teams: nextTeams,
        activeAccountId: newId,
      };
      setStore(next);
      saveLocalStore(next);
      showToast(
        `Guest upgraded to @${cleanUser} (${cleanPid})! All progress preserved.`
      );
      return null;
    },
    [activeAccount, store, showToast]
  );

  const handleChangePasscode = useCallback(
    async (
      oldPass: string,
      newPass: string,
      confirmPass: string
    ): Promise<string | null> => {
      if (activeAccount.isGuest) {
        return 'Upgrade your Guest profile first to set a passcode.';
      }
      const validOld = await verifyAccountPasscode(activeAccount, oldPass);
      if (!validOld) {
        return 'Current passcode is incorrect.';
      }
      if (newPass.length < 4) {
        return 'New passcode must be at least 4 characters.';
      }
      if (newPass !== confirmPass) {
        return 'New passcode and Confirm Passcode do not match.';
      }
      const salt = generateSalt();
      const hashed = await hashPasscode(newPass, salt);
      updateActiveAccount((acc) => {
        const next: UserAccount = {
          ...acc,
          passcodeHash: hashed,
          passcodeSalt: salt,
        };
        delete next.passcode;
        return next;
      });
      showToast('Local passcode updated!');
      return null;
    },
    [activeAccount, updateActiveAccount, showToast]
  );

  const handleToggleRememberLogin = useCallback(() => {
    gameAudio.playCrispClick();
    setStore((prev) => {
      const next: LocalStoreData = {
        ...prev,
        rememberLogin: !prev.rememberLogin,
      };
      saveLocalStore(next);
      return next;
    });
  }, []);

  const handlePlayAsGuest = useCallback(() => {
    const guestId = 'guest_local';
    const nextTeams = { ...store.teams };
    let existingGuest = store.accounts[guestId];
    if (!existingGuest) {
      const defaultTeam = createDefaultTeam();
      const teamRec = createTeamRecordFromCustom({
        team: defaultTeam,
        ownerAccountId: guestId,
        existingTeams: nextTeams,
      });
      nextTeams[teamRec.teamId] = teamRec;
      existingGuest = createAccount({
        username: 'guest',
        displayName: 'Night Striker',
        isGuest: true,
        existingAccounts: store.accounts,
        activeTeamId: teamRec.teamId,
        team: teamRecordToCustomTeam(teamRec),
      });
    }
    const next: LocalStoreData = {
      ...store,
      accounts: { ...store.accounts, [guestId]: existingGuest },
      teams: nextTeams,
      activeAccountId: guestId,
    };
    setStore(next);
    saveLocalStore(next);
    setAuthModalOpen(false);
    showToast('Signed in as Guest.');
  }, [store, showToast]);

  const handleLogout = useCallback(() => {
    gameAudio.playCrispClick();
    try {
      window.sessionStorage.removeItem('floodlight_hand_cricket_session_acc');
    } catch {
      // ignore
    }
    setStore((prev) => {
      const guestId = 'guest_local';
      const nextTeams = { ...prev.teams };
      let guest = prev.accounts[guestId];
      if (!guest) {
        const defaultTeam = createDefaultTeam();
        const teamRec = createTeamRecordFromCustom({
          team: defaultTeam,
          ownerAccountId: guestId,
          existingTeams: nextTeams,
        });
        nextTeams[teamRec.teamId] = teamRec;
        guest = createAccount({
          username: 'guest',
          displayName: 'Night Striker',
          isGuest: true,
          existingAccounts: prev.accounts,
          activeTeamId: teamRec.teamId,
          team: teamRecordToCustomTeam(teamRec),
        });
      }
      const next: LocalStoreData = {
        ...prev,
        accounts: { ...prev.accounts, [guestId]: guest },
        teams: nextTeams,
        activeAccountId: guestId,
      };
      saveLocalStore(next);
      return next;
    });
    setAuthModalOpen(true);
    showToast('Logged out — sign in or continue as Guest.');
  }, [showToast]);

  // --- LOCAL TEAM REGISTRY HANDLERS ---
  const handleUpdateActiveTeam = useCallback((nextTeam: CustomTeam) => {
    setStore((prev) => {
      const accId = prev.activeAccountId;
      if (!accId || !prev.accounts[accId]) return prev;
      const acc = prev.accounts[accId];
      const nextTeams = { ...prev.teams };
      const nextAccounts = { ...prev.accounts };

      if (acc.activeTeamId && nextTeams[acc.activeTeamId]) {
        const updatedRec: TeamRecord = {
          ...nextTeams[acc.activeTeamId],
          name: nextTeam.name,
          tag: nextTeam.tag,
          color: nextTeam.color,
          emblem: nextTeam.emblem,
          captainId: nextTeam.captainId,
          players: nextTeam.players,
        };
        nextTeams[acc.activeTeamId] = updatedRec;
        const snapshot = teamRecordToCustomTeam(updatedRec);
        for (const [id, member] of Object.entries(nextAccounts)) {
          if (member.activeTeamId === acc.activeTeamId) {
            nextAccounts[id] = { ...member, team: snapshot };
          }
        }
      } else {
        nextAccounts[accId] = { ...acc, team: nextTeam };
      }

      const next: LocalStoreData = {
        ...prev,
        accounts: nextAccounts,
        teams: nextTeams,
      };
      saveLocalStore(next);
      return next;
    });
  }, []);

  const handleCreateTeam = useCallback(
    (payload: {
      name: string;
      tag: string;
      color: string;
      emblem: EmblemId;
      captainIndex: number;
      playerNames: string[];
    }): string | null => {
      const players: SquadPlayer[] = payload.playerNames.map((n, idx) => ({
        id: `p_${Date.now()}_${idx}`,
        name: n.trim().slice(0, 22) || `Player ${idx + 1}`,
        careerRuns: 0,
        careerWickets: 0,
        careerMatches: 0,
      }));
      const captainId = players[payload.captainIndex]?.id ?? players[0]?.id ?? '';
      const custom: CustomTeam = {
        name: payload.name.trim(),
        tag: payload.tag.toUpperCase().slice(0, 4),
        color: payload.color,
        emblem: payload.emblem,
        captainId,
        players,
      };

      let createdCode = '';
      setStore((prev) => {
        const accId = prev.activeAccountId;
        if (!accId || !prev.accounts[accId]) return prev;
        const acc = prev.accounts[accId];
        const nextTeams = { ...prev.teams };

        if (acc.activeTeamId && nextTeams[acc.activeTeamId]) {
          const oldRec = nextTeams[acc.activeTeamId];
          nextTeams[acc.activeTeamId] = {
            ...oldRec,
            memberAccountIds: oldRec.memberAccountIds.filter(
              (id) => id !== accId
            ),
          };
        }

        const newRec = createTeamRecordFromCustom({
          team: custom,
          ownerAccountId: accId,
          existingTeams: nextTeams,
        });
        createdCode = newRec.inviteCode;
        nextTeams[newRec.teamId] = newRec;

        const next: LocalStoreData = {
          ...prev,
          teams: nextTeams,
          accounts: {
            ...prev.accounts,
            [accId]: {
              ...acc,
              activeTeamId: newRec.teamId,
              team: teamRecordToCustomTeam(newRec),
            },
          },
        };
        saveLocalStore(next);
        return next;
      });

      setTeamSubTab('my_team');
      pushNotification(
        `Team Created: ${payload.name}`,
        createdCode
          ? `Local invite code ${createdCode} is ready to share on this browser.`
          : 'Your new local squad is active!',
        'emerald'
      );
      showToast(
        createdCode
          ? `Team "${payload.name}" created! Code: ${createdCode}`
          : `Team "${payload.name}" created!`
      );
      return null;
    },
    [showToast, pushNotification]
  );

  const handleJoinTeam = useCallback(
    (teamId: string) => {
      let joinedName = '';
      setStore((prev) => {
        const accId = prev.activeAccountId;
        if (!accId || !prev.accounts[accId]) return prev;
        const target = prev.teams[teamId];
        if (!target) return prev;
        joinedName = target.name;
        const acc = prev.accounts[accId];
        const nextTeams = { ...prev.teams };

        if (
          acc.activeTeamId &&
          acc.activeTeamId !== teamId &&
          nextTeams[acc.activeTeamId]
        ) {
          const oldRec = nextTeams[acc.activeTeamId];
          nextTeams[acc.activeTeamId] = {
            ...oldRec,
            memberAccountIds: oldRec.memberAccountIds.filter(
              (id) => id !== accId
            ),
          };
        }

        const updatedTarget: TeamRecord = {
          ...target,
          memberAccountIds: Array.from(
            new Set([...target.memberAccountIds, accId])
          ),
        };
        nextTeams[teamId] = updatedTarget;

        const next: LocalStoreData = {
          ...prev,
          teams: nextTeams,
          accounts: {
            ...prev.accounts,
            [accId]: {
              ...acc,
              activeTeamId: teamId,
              team: teamRecordToCustomTeam(updatedTarget),
            },
          },
        };
        saveLocalStore(next);
        return next;
      });

      setTeamSubTab('my_team');
      if (joinedName) {
        pushNotification(
          `Joined ${joinedName}`,
          'Squad roster & local team history synced to your profile.',
          'blue'
        );
        showToast(`Joined ${joinedName}!`);
      }
    },
    [showToast, pushNotification]
  );

  const handleLeaveTeam = useCallback(() => {
    setStore((prev) => {
      const accId = prev.activeAccountId;
      if (!accId || !prev.accounts[accId]) return prev;
      const acc = prev.accounts[accId];
      const nextTeams = { ...prev.teams };

      if (acc.activeTeamId && nextTeams[acc.activeTeamId]) {
        const oldRec = nextTeams[acc.activeTeamId];
        nextTeams[acc.activeTeamId] = {
          ...oldRec,
          memberAccountIds: oldRec.memberAccountIds.filter((id) => id !== accId),
        };
      }

      const freeAgentTeam: CustomTeam = {
        ...createDefaultTeam(),
        name: `${acc.displayName} XI`,
        tag: 'FA',
      };

      const next: LocalStoreData = {
        ...prev,
        teams: nextTeams,
        accounts: {
          ...prev.accounts,
          [accId]: {
            ...acc,
            activeTeamId: null,
            team: freeAgentTeam,
          },
        },
      };
      saveLocalStore(next);
      return next;
    });
    showToast('Left team safely. You can rejoin with the invite code anytime.');
  }, [showToast]);

  // --- SKIN PURCHASE & EQUIP HANDLERS (Duplicate & Balance Guards) ---
  const handleConfirmBuySkin = useCallback(
    (skinId: string): boolean => {
      const skin = HAND_SKINS.find((s) => s.id === skinId);
      if (!skin) return false;
      const acc = activeAccountRef.current;

      // Logic guard: prevent purchasing an already-owned skin
      if (acc.unlockedSkins.includes(skinId)) {
        gameAudio.playErrorBuzz();
        showToast('You already own this skin!');
        return false;
      }

      const isGold = skin.currency === 'gold';
      const currentBal = isGold ? acc.coins : acc.silverCoins;
      if (currentBal < skin.price) {
        gameAudio.playErrorBuzz();
        showToast(
          `Insufficient ${isGold ? 'Gold' : 'Silver'} Coins balance!`
        );
        return false;
      }

      const nextCoins = isGold ? acc.coins - skin.price : acc.coins;
      const nextSnapshot = buildCloudProfileSnapshot({
        ...acc,
        coins: nextCoins,
      });
      localMutationVersionRef.current += 1;
      updateActiveAccount((curr) => {
        if (curr.unlockedSkins.includes(skinId)) return curr;
        const bal = isGold ? curr.coins : curr.silverCoins;
        if (bal < skin.price) return curr;
        return {
          ...curr,
          coins: isGold ? curr.coins - skin.price : curr.coins,
          silverCoins: isGold ? curr.silverCoins : curr.silverCoins - skin.price,
          unlockedSkins: [...curr.unlockedSkins, skinId],
          notifications: [
            {
              id: `n_skin_${Date.now()}`,
              title: `Unlocked ${skin.name}`,
              detail: `${skin.rarity} hand skin added to My Skins.`,
              createdAt: new Date().toISOString(),
              tone: 'gold' as NotificationTone,
              read: false,
            },
            ...(curr.notifications || []),
          ].slice(0, 15),
        };
      });
      if (isGold) {
        pushProfileSnapshotToCloud(nextSnapshot);
      }

      gameAudio.playCoinPickup();
      gameAudio.playPowerupChime();
      triggerCanvasFx('coins', THEME.amber, 0);
      showToast(`${skin.name} purchased! Tap EQUIP to wear it in matches.`);
      return true;
    },
    [
      updateActiveAccount,
      triggerCanvasFx,
      showToast,
      buildCloudProfileSnapshot,
      pushProfileSnapshotToCloud,
    ]
  );

  const handleEquipSkin = useCallback(
    (skinId: string) => {
      if (!activeAccountRef.current.unlockedSkins.includes(skinId)) {
        gameAudio.playErrorBuzz();
        return;
      }
      const skin = HAND_SKINS.find((s) => s.id === skinId);
      gameAudio.playConfirmSelect();
      updateActiveAccount((acc) => ({
        ...acc,
        equippedSkin: skinId,
      }));
      showToast(`${skin?.name ?? 'Hand skin'} equipped!`);
    },
    [updateActiveAccount, showToast]
  );

  // --- MATCH ENGINE ---
  const currentFormat = useMemo(
    () =>
      MATCH_FORMATS.find((f) => f.id === match.formatId) ?? MATCH_FORMATS[2],
    [match.formatId]
  );
  const currentDifficulty = useMemo(
    () =>
      DIFFICULTY_TIERS.find((d) => d.id === match.difficultyId) ??
      DIFFICULTY_TIERS[1],
    [match.difficultyId]
  );
  const currentRival = useMemo(
    () => RIVAL_TEAMS.find((r) => r.id === match.rivalId) ?? RIVAL_TEAMS[0],
    [match.rivalId]
  );
  const setupRival = useMemo(
    () => RIVAL_TEAMS.find((r) => r.id === selectedRivalId) ?? RIVAL_TEAMS[0],
    [selectedRivalId]
  );

  const startNewMatch = useCallback(
    (
      fmtId = selectedFormat,
      diffId = selectedDifficulty,
      rivId = selectedRivalId,
      skipLifecycleRestart = false,
      tournamentMeta?: { isTournament: boolean; roundIndex: number }
    ) => {
      clearAllMatchTimers();
      gameAudio.playConfirmSelect();
      triggerHaptic(15);
      const fresh = createEmptyMatch(fmtId, diffId, rivId);
      fresh.phase = 'toss_call';
      if (tournamentMeta?.isTournament) {
        fresh.isTournamentMatch = true;
        fresh.tournamentRoundIndex = tournamentMeta.roundIndex;
      }
      setMatch(fresh);
      setActiveTab('play');
      if (!skipLifecycleRestart && gameStateRef.current.status !== 'PLAYING') {
        setGameState((prev) => ({
          ...prev,
          status: 'PLAYING',
          score: levelStartScoreRef.current,
        }));
        sdk?.startGame();
      }
      const rival = RIVAL_TEAMS.find((r) => r.id === rivId) ?? RIVAL_TEAMS[0];
      setLiveAnnouncement(
        `Match started against ${rival.name}. Call Odd or Even for the toss.`
      );
    },
    [
      clearAllMatchTimers,
      selectedFormat,
      selectedDifficulty,
      selectedRivalId,
      sdk,
      triggerHaptic,
    ]
  );

  const handleCallToss = useCallback(
    (call: TossCall) => {
      gameAudio.playConfirmSelect();
      triggerHaptic(12);
      setMatch((prev) => ({
        ...prev,
        tossCall: call,
        phase: 'toss_pick',
        playerHandValue: 0,
        cpuHandValue: 0,
      }));
      setLiveAnnouncement(
        `You called ${call.toUpperCase()}. Pick 1 to 6 fingers for the toss.`
      );
    },
    [triggerHaptic]
  );

  const runShakeCadence = useCallback(
    (onReveal: () => void) => {
      const acc = activeAccountRef.current;
      if (acc.settings.reducedMotion) {
        setMatch((prev) => ({ ...prev, shakeStep: 0 }));
        scheduleMatchTimer(onReveal, 140);
        return;
      }
      const totalMs = acc.settings.fastMode
        ? (getConfig('fastShakeDurationMs') as number)
        : (getConfig('shakeDurationMs') as number);
      const stepMs = Math.max(85, Math.floor(totalMs / 3));

      setMatch((prev) => ({ ...prev, shakeStep: 1 }));
      gameAudio.playJumpLandingThud();
      triggerHaptic(10);

      scheduleMatchTimer(() => {
        setMatch((prev) => ({ ...prev, shakeStep: 2 }));
        gameAudio.playJumpLandingThud();
        triggerHaptic(10);
      }, stepMs);

      scheduleMatchTimer(() => {
        setMatch((prev) => ({ ...prev, shakeStep: 3 }));
        gameAudio.playJumpLandingThud();
        triggerHaptic(14);
      }, stepMs * 2);

      scheduleMatchTimer(() => {
        setMatch((prev) => ({ ...prev, shakeStep: 0 }));
        onReveal();
      }, stepMs * 3);
    },
    [scheduleMatchTimer, triggerHaptic]
  );

  const beginInnings = useCallback(
    (inningsNumber: 1 | 2, playerRole: InningsRole, prevInnings1?: InningsState | null) => {
      const m = matchRef.current;
      const rival =
        RIVAL_TEAMS.find((r) => r.id === m.rivalId) ?? RIVAL_TEAMS[0];
      const battingSide: 'player' | 'cpu' =
        playerRole === 'bat' ? 'player' : 'cpu';
      const inn = buildInitialInnings(
        battingSide,
        activeAccountRef.current.team,
        rival
      );
      const target =
        inningsNumber === 2 && prevInnings1 ? prevInnings1.runs + 1 : null;

      gameAudio.playConfirmSelect();
      setMatch((prev) => ({
        ...prev,
        inningsNumber,
        innings1: inningsNumber === 2 ? prevInnings1 ?? prev.innings1 : null,
        currentInnings: inn,
        target,
        phase: 'ball_pick',
        playerHandValue: 0,
        cpuHandValue: 0,
        lastCallout: {
          text:
            inningsNumber === 1
              ? playerRole === 'bat'
                ? 'YOU BAT FIRST!'
                : 'YOU BOWL FIRST!'
              : `TARGET: ${target}`,
          subtext:
            playerRole === 'bat'
              ? 'Pick 1-6 to score — avoid matching the bowler!'
              : 'Match the batter’s finger pick to take a WICKET!',
          tone: 'azure',
          fx: 'ball',
        },
      }));
      triggerCanvasFx('ball', THEME.azure, 0);
      setLiveAnnouncement(
        inningsNumber === 1
          ? `Innings 1 underway. You are ${playerRole === 'bat' ? 'batting' : 'bowling'}.`
          : `Innings 2 chase! Target is ${target} runs.`
      );
    },
    [triggerCanvasFx]
  );

  const handleTossFingerPick = useCallback(
    (playerNum: number) => {
      const curr = matchRef.current;
      if (curr.phase !== 'toss_pick' || !curr.tossCall) return;

      const cpuNum = 1 + Math.floor(Math.random() * 6);
      const sum = playerNum + cpuNum;
      const isOdd = sum % 2 === 1;
      const playerWonToss =
        (curr.tossCall === 'odd' && isOdd) ||
        (curr.tossCall === 'even' && !isOdd);

      gameAudio.playCrispClick();
      setMatch((prev) => ({
        ...prev,
        phase: 'toss_shaking',
        tossPlayerPick: playerNum,
        tossCpuPick: cpuNum,
        playerHandValue: 0,
        cpuHandValue: 0,
        lastCallout: null,
      }));

      runShakeCadence(() => {
        const cpuChoice: InningsRole = Math.random() < 0.52 ? 'bat' : 'bowl';
        if (playerWonToss) {
          gameAudio.playPowerupChime();
          triggerCanvasFx('ball', THEME.emerald, 0);
        } else {
          gameAudio.playHoverMicroTone();
          triggerCanvasFx('ball', THEME.amber, 0);
        }

        const rival =
          RIVAL_TEAMS.find((r) => r.id === matchRef.current.rivalId) ??
          RIVAL_TEAMS[0];

        setMatch((prev) => ({
          ...prev,
          phase: 'toss_result',
          tossWinner: playerWonToss ? 'player' : 'cpu',
          playerHandValue: playerNum,
          cpuHandValue: cpuNum,
          lastCallout: {
            text: playerWonToss ? 'YOU WON THE TOSS!' : `${rival.tag} WON TOSS`,
            subtext: `${playerNum} + ${cpuNum} = ${sum} (${isOdd ? 'ODD' : 'EVEN'})${
              playerWonToss
                ? ' · Choose Bat or Bowl'
                : ` · ${rival.name} elected to ${cpuChoice.toUpperCase()} first`
            }`,
            tone: playerWonToss ? 'emerald' : 'amber',
            fx: 'ball',
          },
        }));

        setLiveAnnouncement(
          playerWonToss
            ? `Toss sum ${sum}, ${isOdd ? 'Odd' : 'Even'}. You won the toss! Choose Bat or Bowl.`
            : `Toss sum ${sum}, ${isOdd ? 'Odd' : 'Even'}. ${rival.name} won the toss and chose to ${cpuChoice} first.`
        );

        if (!playerWonToss) {
          const playerRole: InningsRole = cpuChoice === 'bat' ? 'bowl' : 'bat';
          scheduleMatchTimer(() => {
            if (matchRef.current.phase === 'toss_result') {
              beginInnings(1, playerRole);
            }
          }, 1900);
        }
      });
    },
    [runShakeCadence, triggerCanvasFx, scheduleMatchTimer, beginInnings]
  );

  const finalizeMatch = useCallback(
    (
      finalInnings1: InningsState,
      finalInnings2: InningsState,
      outcome: 'win' | 'loss' | 'tie',
      headline: string,
      detail: string
    ) => {
      const m = matchRef.current;
      const fmt =
        MATCH_FORMATS.find((f) => f.id === m.formatId) ?? MATCH_FORMATS[2];
      const diff =
        DIFFICULTY_TIERS.find((d) => d.id === m.difficultyId) ??
        DIFFICULTY_TIERS[1];

      const rival =
        RIVAL_TEAMS.find((r) => r.id === m.rivalId) ?? RIVAL_TEAMS[0];

      const baseGold =
        outcome === 'win'
          ? (getConfig('winCoinReward') as number)
          : outcome === 'tie'
            ? (getConfig('tieCoinReward') as number)
            : (getConfig('lossCoinReward') as number);
      const baseSilver =
        outcome === 'win'
          ? (getConfig('winSilverReward') as number)
          : outcome === 'tie'
            ? (getConfig('tieSilverReward') as number)
            : (getConfig('lossSilverReward') as number);

      const earnedCoins = Math.round(baseGold * diff.coinMultiplier);
      const earnedSilver = Math.round(baseSilver * diff.coinMultiplier);

      // Compute player batting & bowling totals from both innings
      const playerBattingInnings =
        finalInnings1.battingSide === 'player' ? finalInnings1 : finalInnings2;
      const playerBowlingInnings =
        finalInnings1.battingSide === 'cpu' ? finalInnings1 : finalInnings2;

      const playerMatchRuns = playerBattingInnings.runs;
      const playerMatchWickets = playerBowlingInnings.wickets;
      const bonusScore =
        outcome === 'win' ? (getConfig('victoryBonusPoints') as number) : 0;
      const matchPoints = playerMatchRuns + playerMatchWickets * 5 + bonusScore;

      // Pre-compute post-match cloud profile snapshot so Supabase sync runs non-blocking
      const preAcc = activeAccountRef.current;
      let preCupGoldBonus = 0;
      if (
        outcome === 'win' &&
        m.isTournamentMatch &&
        preAcc.tournament &&
        preAcc.tournament.status === 'active'
      ) {
        const preRdIdx =
          m.tournamentRoundIndex ?? preAcc.tournament.currentRoundIndex;
        preCupGoldBonus = preAcc.tournament.rounds[preRdIdx]?.rewardGold ?? 0;
      }
      const preStreak = preAcc.stats.winStreak ?? 0;
      const preStreakTarget = Math.max(1, preAcc.stats.streakTarget ?? 3);
      const computedNextStreak =
        outcome === 'win'
          ? preStreak + 1
          : outcome === 'loss'
            ? 0
            : preStreak;
      const computedNextStreakTarget = Math.max(
        preStreakTarget,
        computedNextStreak >= preStreakTarget
          ? preStreakTarget + 2
          : preStreakTarget
      );

      const postMatchCloudProfile: PlayerProfileSnapshot = {
        coins: Math.max(
          0,
          Math.floor(preAcc.coins + earnedCoins + preCupGoldBonus)
        ),
        streak_count: computedNextStreak,
        streak_target: computedNextStreakTarget,
        wins: preAcc.stats.wins + (outcome === 'win' ? 1 : 0),
        matches: preAcc.stats.matches + 1,
      };
      localMutationVersionRef.current += 1;

      // Persist career stats, Gold + Silver coins, Player Match History, and Team Match History
      setStore((prev) => {
        const accId = prev.activeAccountId;
        if (!accId || !prev.accounts[accId]) return prev;
        const acc = normalizeAccountDailyAds(prev.accounts[accId]);

        const matchRecord: TeamMatchRecord = {
          id: `m_${Date.now()}_${Math.floor(Math.random() * 999)}`,
          playedAt: new Date().toISOString(),
          rivalId: rival.id,
          rivalName: rival.name,
          rivalTag: rival.tag,
          formatId: m.formatId,
          difficultyId: m.difficultyId,
          playerRuns: playerBattingInnings.runs,
          playerWickets: playerBattingInnings.wickets,
          playerOvers: formatOvers(playerBattingInnings.balls),
          rivalRuns: playerBowlingInnings.runs,
          rivalWickets: playerBowlingInnings.wickets,
          rivalOvers: formatOvers(playerBowlingInnings.balls),
          outcome,
          playedByName: acc.displayName,
          teamName: acc.team.name,
          teamTag: acc.team.tag,
        };

        const applyPlayerStats = (players: SquadPlayer[]) =>
          players.map((p) => {
            const batStat = playerBattingInnings.batterStats[p.id];
            const bowlStat = playerBowlingInnings.bowlerStats[p.id];
            return {
              ...p,
              careerRuns: p.careerRuns + (batStat?.runs ?? 0),
              careerWickets: p.careerWickets + (bowlStat?.wickets ?? 0),
              careerMatches: p.careerMatches + 1,
            };
          });

        const nextPlayers = applyPlayerStats(acc.team.players);
        const prevStreak = acc.stats.winStreak ?? 0;
        const prevTarget = Math.max(1, acc.stats.streakTarget ?? 3);
        const nextStreak =
          outcome === 'win'
            ? prevStreak + 1
            : outcome === 'loss'
              ? 0
              : prevStreak;
        const nextStreakTarget = Math.max(
          prevTarget,
          nextStreak >= prevTarget ? prevTarget + 2 : prevTarget
        );
        let bonusXp =
          (outcome === 'win' ? 120 : outcome === 'tie' ? 65 : 35) +
          Math.floor(playerMatchRuns / 2);
        let cupGoldBonus = 0;
        let cupSilverBonus = 0;
        let nextTournament: TournamentState = acc.tournament;
        const newNotifs: LocalNotification[] = [
          {
            id: `n_match_${Date.now()}`,
            title:
              outcome === 'win'
                ? `Victory vs ${rival.name}`
                : outcome === 'tie'
                  ? `Match Tied vs ${rival.name}`
                  : `Defeat vs ${rival.name}`,
            detail: `${acc.team.tag} ${playerBattingInnings.runs}/${playerBattingInnings.wickets} vs ${rival.tag} ${playerBowlingInnings.runs}/${playerBowlingInnings.wickets} · +${earnedCoins}G +${earnedSilver}S`,
            createdAt: new Date().toISOString(),
            tone:
              outcome === 'win'
                ? 'emerald'
                : outcome === 'tie'
                  ? 'gold'
                  : 'crimson',
            read: false,
          },
        ];

        // Advance single-player Floodlight Knockout Cup if this was a tournament fixture
        if (
          m.isTournamentMatch &&
          acc.tournament &&
          acc.tournament.status === 'active'
        ) {
          const rIdx =
            m.tournamentRoundIndex ?? acc.tournament.currentRoundIndex;
          const activeRd = acc.tournament.rounds[rIdx];
          if (activeRd) {
            const pScoreStr = `${playerBattingInnings.runs}/${playerBattingInnings.wickets}`;
            const rScoreStr = `${playerBowlingInnings.runs}/${playerBowlingInnings.wickets}`;
            const nextRounds = acc.tournament.rounds.map((r) => ({ ...r }));

            if (outcome === 'win') {
              nextRounds[rIdx] = {
                ...nextRounds[rIdx],
                status: 'won',
                playerScore: pScoreStr,
                rivalScore: rScoreStr,
              };
              cupGoldBonus += activeRd.rewardGold;
              cupSilverBonus += activeRd.rewardSilver;
              bonusXp += 80;

              if (rIdx + 1 < nextRounds.length) {
                nextRounds[rIdx + 1] = {
                  ...nextRounds[rIdx + 1],
                  status: 'current',
                };
                nextTournament = {
                  ...acc.tournament,
                  currentRoundIndex: rIdx + 1,
                  rounds: nextRounds,
                };
                newNotifs.unshift({
                  id: `n_cup_${Date.now()}`,
                  title: `Cup Round Won!`,
                  detail: `Advanced to ${nextRounds[rIdx + 1].roundName}! Bonus +${activeRd.rewardGold}G / +${activeRd.rewardSilver}S.`,
                  createdAt: new Date().toISOString(),
                  tone: 'gold',
                  read: false,
                });
              } else {
                bonusXp += 200;
                nextTournament = {
                  ...acc.tournament,
                  status: 'won',
                  cupsWon: (acc.tournament.cupsWon ?? 0) + 1,
                  rounds: nextRounds,
                };
                newNotifs.unshift({
                  id: `n_cup_win_${Date.now()}`,
                  title: 'FLOODLIGHT CUP CHAMPIONS!',
                  detail: `Swept the Finals! Trophy #${nextTournament.cupsWon} + ${activeRd.rewardGold}G / ${activeRd.rewardSilver}S bonus!`,
                  createdAt: new Date().toISOString(),
                  tone: 'gold',
                  read: false,
                });
              }
            } else if (outcome === 'loss') {
              nextRounds[rIdx] = {
                ...nextRounds[rIdx],
                status: 'lost',
                playerScore: pScoreStr,
                rivalScore: rScoreStr,
              };
              nextTournament = {
                ...acc.tournament,
                status: 'eliminated',
                rounds: nextRounds,
              };
              newNotifs.unshift({
                id: `n_cup_out_${Date.now()}`,
                title: `Eliminated in ${activeRd.roundName}`,
                detail: 'Start a fresh Floodlight Cup bracket anytime.',
                createdAt: new Date().toISOString(),
                tone: 'crimson',
                read: false,
              });
            }
          }
        }

        const updatedAcc: UserAccount = {
          ...acc,
          coins: acc.coins + earnedCoins + cupGoldBonus,
          silverCoins: acc.silverCoins + earnedSilver + cupSilverBonus,
          xp: (acc.xp ?? 0) + bonusXp,
          tournament: nextTournament,
          notifications: [...newNotifs, ...(acc.notifications || [])].slice(
            0,
            15
          ),
          team: { ...acc.team, players: nextPlayers },
          matchHistory: [matchRecord, ...(acc.matchHistory || [])].slice(0, 25),
          stats: {
            matches: acc.stats.matches + 1,
            wins: acc.stats.wins + (outcome === 'win' ? 1 : 0),
            losses: acc.stats.losses + (outcome === 'loss' ? 1 : 0),
            ties: acc.stats.ties + (outcome === 'tie' ? 1 : 0),
            totalRuns: acc.stats.totalRuns + playerMatchRuns,
            totalWickets: acc.stats.totalWickets + playerMatchWickets,
            highScore: Math.max(acc.stats.highScore, playerMatchRuns),
            winStreak: nextStreak,
            bestStreak: Math.max(acc.stats.bestStreak, nextStreak),
            streakTarget: nextStreakTarget,
          },
        };

        const nextTeams = { ...prev.teams };
        const nextAccounts: Record<string, UserAccount> = {
          ...prev.accounts,
          [accId]: updatedAcc,
        };

        if (acc.activeTeamId && nextTeams[acc.activeTeamId]) {
          const teamRec = nextTeams[acc.activeTeamId];
          const updatedTeamRec: TeamRecord = {
            ...teamRec,
            players: applyPlayerStats(teamRec.players),
            stats: {
              matches: teamRec.stats.matches + 1,
              wins: teamRec.stats.wins + (outcome === 'win' ? 1 : 0),
              losses: teamRec.stats.losses + (outcome === 'loss' ? 1 : 0),
              ties: teamRec.stats.ties + (outcome === 'tie' ? 1 : 0),
              totalRuns: teamRec.stats.totalRuns + playerMatchRuns,
              totalWickets: teamRec.stats.totalWickets + playerMatchWickets,
            },
            matchHistory: [matchRecord, ...(teamRec.matchHistory || [])].slice(
              0,
              25
            ),
          };
          nextTeams[acc.activeTeamId] = updatedTeamRec;
          const syncedTeam = teamRecordToCustomTeam(updatedTeamRec);
          for (const [id, member] of Object.entries(nextAccounts)) {
            if (member.activeTeamId === acc.activeTeamId) {
              nextAccounts[id] = { ...member, team: syncedTeam };
            }
          }
        }

        const next: LocalStoreData = {
          ...prev,
          accounts: nextAccounts,
          teams: nextTeams,
        };
        saveLocalStore(next);
        return next;
      });

      // Non-blocking cloud sync: upsert player_profiles & insert match_results
      void syncMatchEndToCloud({
        profile: postMatchCloudProfile,
        match: {
          rival: rival.name,
          format: fmt.name,
          difficulty: diff.name,
          runs: playerMatchRuns,
          won: outcome === 'win',
          earned_coins: earnedCoins,
        },
      }).then((status) => {
        setCloudSyncStatus(status);
      });

      if (outcome === 'win') {
        triggerCanvasFx('trophy', THEME.amber, 0);
        triggerHaptic([30, 40, 60]);
      } else {
        triggerCanvasFx('coins', THEME.azure, 0);
        triggerHaptic([40, 30, 40]);
      }

      setMatch((prev) => ({
        ...prev,
        phase: 'summary',
        innings1: finalInnings1,
        currentInnings: finalInnings2,
        result: outcome,
        resultHeadline: headline,
        resultDetail: detail,
        baseCoinsEarned: earnedCoins,
        baseSilverEarned: earnedSilver,
        doubledCoinsClaimed: false,
        matchScoreValue: matchPoints,
      }));

      setGameState((prev) => ({
        ...prev,
        score: prev.score + matchPoints,
        status: outcome === 'win' ? 'VICTORY' : 'GAME_OVER',
      }));

      setLiveAnnouncement(
        `${headline}. ${detail}. Earned ${earnedCoins} gold coins and ${earnedSilver} silver coins.`
      );
    },
    [triggerCanvasFx, triggerHaptic]
  );

  const handleBallFingerPick = useCallback(
    (playerNum: number) => {
      const curr = matchRef.current;
      if (curr.phase !== 'ball_pick' || !curr.currentInnings) return;

      const fmt =
        MATCH_FORMATS.find((f) => f.id === curr.formatId) ?? MATCH_FORMATS[2];
      const inn = curr.currentInnings;
      const cpuIsBatting = inn.battingSide === 'cpu';
      const runsNeeded =
        curr.inningsNumber === 2 && curr.target !== null
          ? Math.max(0, curr.target - inn.runs)
          : null;
      const ballsLeft =
        fmt.maxBalls !== null ? Math.max(0, fmt.maxBalls - inn.balls) : null;

      const cpuNum = pickCpuNumber({
        difficulty: curr.difficultyId,
        cpuIsBatting,
        playerHistory: curr.playerPickHistory,
        runsNeeded,
        ballsLeft,
        assistOn: assistOnRef.current,
        playerPicked: playerNum,
      });

      gameAudio.playCrispClick();
      setMatch((prev) => ({
        ...prev,
        phase: 'ball_shaking',
        playerHandValue: 0,
        cpuHandValue: 0,
        lastCallout: null,
      }));

      runShakeCadence(() => {
        const latest = matchRef.current;
        const activeInn = latest.currentInnings;
        if (!activeInn) return;

        const battingSide = activeInn.battingSide;
        const isMatch = playerNum === cpuNum;
        const batterList = Object.values(activeInn.batterStats);
        const bowlerList = Object.values(activeInn.bowlerStats);
        const currentBatter =
          batterList[activeInn.wickets % Math.max(1, batterList.length)];
        const currentBowler =
          bowlerList[
            Math.floor(activeInn.balls / 6) % Math.max(1, bowlerList.length)
          ];

        const nextBalls = activeInn.balls + 1;
        let nextRuns = activeInn.runs;
        let nextWickets = activeInn.wickets;
        let runsAwarded = 0;

        const nextBatterStats = { ...activeInn.batterStats };
        const nextBowlerStats = { ...activeInn.bowlerStats };

        const batStat = currentBatter
          ? { ...nextBatterStats[currentBatter.id] }
          : null;
        const bowlStat = currentBowler
          ? { ...nextBowlerStats[currentBowler.id] }
          : null;

        let callout: CalloutVisual;

        if (isMatch) {
          nextWickets += 1;
          if (batStat) {
            batStat.ballsFaced += 1;
            batStat.isOut = true;
            nextBatterStats[batStat.id] = batStat;
          }
          if (bowlStat) {
            bowlStat.ballsBowled += 1;
            bowlStat.wickets += 1;
            nextBowlerStats[bowlStat.id] = bowlStat;
          }

          if (battingSide === 'player') {
            gameAudio.playSwordClash();
            gameAudio.playErrorBuzz();
            triggerCanvasFx('stumps', THEME.crimson, 12);
            triggerHaptic([35, 30, 55]);
            callout = {
              text: 'OUT!',
              subtext: `Bowled on ${playerNum}! ${batStat?.name ?? 'Batter'} departs for ${batStat?.runs ?? 0}`,
              tone: 'crimson',
              fx: 'stumps',
            };
          } else {
            gameAudio.playSwordClash();
            gameAudio.playPowerupChime();
            triggerCanvasFx('stumps', THEME.emerald, 10);
            triggerHaptic([25, 25, 45]);
            callout = {
              text: 'WICKET!',
              subtext: `Clean bowled on ${cpuNum}! ${bowlStat?.name ?? 'Bowler'} strikes!`,
              tone: 'emerald',
              fx: 'stumps',
            };
          }
        } else {
          runsAwarded = battingSide === 'player' ? playerNum : cpuNum;
          nextRuns += runsAwarded;

          if (batStat) {
            batStat.runs += runsAwarded;
            batStat.ballsFaced += 1;
            if (runsAwarded === 4) batStat.fours += 1;
            if (runsAwarded === 6) batStat.sixes += 1;
            nextBatterStats[batStat.id] = batStat;
          }
          if (bowlStat) {
            bowlStat.ballsBowled += 1;
            bowlStat.runsConceded += runsAwarded;
            nextBowlerStats[bowlStat.id] = bowlStat;
          }

          if (runsAwarded === 6) {
            gameAudio.playMeleePunch();
            gameAudio.playLevelUpStinger();
            triggerCanvasFx(
              'ball',
              battingSide === 'player' ? THEME.amber : THEME.crimson,
              9
            );
            triggerHaptic([20, 20, 35]);
            callout = {
              text: 'SIX!',
              subtext:
                battingSide === 'player'
                  ? `Massive thumbs-up maximum by ${batStat?.name ?? 'Batter'}!`
                  : `Rival smashes 6! (${cpuNum} vs ${playerNum})`,
              tone: battingSide === 'player' ? 'amber' : 'crimson',
              fx: 'ball',
            };
          } else if (runsAwarded === 4) {
            gameAudio.playMeleePunch();
            gameAudio.playPowerupChime();
            triggerCanvasFx(
              'ball',
              battingSide === 'player' ? THEME.emerald : THEME.amber,
              5
            );
            triggerHaptic(22);
            callout = {
              text: 'FOUR!',
              subtext:
                battingSide === 'player'
                  ? `Cracking boundary to the rope!`
                  : `Rival finds the gap for 4!`,
              tone: battingSide === 'player' ? 'emerald' : 'amber',
              fx: 'ball',
            };
          } else {
            gameAudio.playMeleePunch();
            triggerHaptic(10);
            callout = {
              text: `+${runsAwarded} ${runsAwarded === 1 ? 'RUN' : 'RUNS'}`,
              subtext:
                battingSide === 'player'
                  ? `${batStat?.name ?? 'Batter'} rotates the strike`
                  : `Rival adds ${runsAwarded} (${cpuNum} vs your ${playerNum})`,
              tone: 'azure',
              fx: 'none',
            };
          }
        }

        const ballRec: BallOutcomeRecord = {
          ballNumber: nextBalls,
          playerPick: playerNum,
          cpuPick: cpuNum,
          runsAwarded,
          isWicket: isMatch,
          label: isMatch ? 'W' : String(runsAwarded),
          battingSide,
        };

        const updatedInnings: InningsState = {
          ...activeInn,
          runs: nextRuns,
          wickets: nextWickets,
          balls: nextBalls,
          recentBalls: [...activeInn.recentBalls, ballRec].slice(-6),
          batterStats: nextBatterStats,
          bowlerStats: nextBowlerStats,
        };

        const nextHistory = [...latest.playerPickHistory, playerNum].slice(-24);

        // Live Playground SDK score progress while batting
        if (battingSide === 'player' && runsAwarded > 0) {
          setGameState((prev) => ({ ...prev, score: prev.score + runsAwarded }));
        } else if (battingSide === 'cpu' && isMatch) {
          setGameState((prev) => ({ ...prev, score: prev.score + 5 }));
        }

        // Check innings end / match end conditions
        const outOfWickets = nextWickets >= fmt.maxWickets;
        const outOfBalls = fmt.maxBalls !== null && nextBalls >= fmt.maxBalls;
        const chaseCompleted =
          latest.inningsNumber === 2 &&
          latest.target !== null &&
          nextRuns >= latest.target;

        const inningsEnded = outOfWickets || outOfBalls || chaseCompleted;

        setMatch((prev) => ({
          ...prev,
          phase: 'ball_reveal',
          currentInnings: updatedInnings,
          playerHandValue: playerNum,
          cpuHandValue: cpuNum,
          playerPickHistory: nextHistory,
          lastCallout: callout,
        }));

        setLiveAnnouncement(
          `${callout.text} ${callout.subtext}. Score ${nextRuns} for ${nextWickets} in ${formatOvers(nextBalls)} overs.`
        );

        const nextDelay = activeAccountRef.current.settings.fastMode ? 650 : 1050;

        scheduleMatchTimer(() => {
          if (matchRef.current.phase !== 'ball_reveal') return;
          if (!inningsEnded) {
            setMatch((prev) => ({ ...prev, phase: 'ball_pick' }));
            return;
          }

          if (latest.inningsNumber === 1) {
            setMatch((prev) => ({
              ...prev,
              phase: 'innings_break',
              innings1: updatedInnings,
              target: updatedInnings.runs + 1,
            }));
            setLiveAnnouncement(
              `Innings 1 complete! Total ${updatedInnings.runs} for ${updatedInnings.wickets}. Target for Innings 2 is ${updatedInnings.runs + 1}.`
            );
          } else {
            const inn1 = latest.innings1 ?? updatedInnings;
            const target = latest.target ?? inn1.runs + 1;
            const rival =
              RIVAL_TEAMS.find((r) => r.id === latest.rivalId) ?? RIVAL_TEAMS[0];
            const playerChasing = updatedInnings.battingSide === 'player';

            let outcome: 'win' | 'loss' | 'tie';
            let headline: string;
            let detail: string;

            if (updatedInnings.runs >= target) {
              const wktsRem = Math.max(1, fmt.maxWickets - updatedInnings.wickets);
              if (playerChasing) {
                outcome = 'win';
                headline = 'VICTORY! CHASE COMPLETE';
                detail = `${activeAccountRef.current.team.name} won by ${wktsRem} ${wktsRem === 1 ? 'wicket' : 'wickets'}!`;
              } else {
                outcome = 'loss';
                headline = 'DEFEAT UNDER THE LIGHTS';
                detail = `${rival.name} chased the target with ${wktsRem} ${wktsRem === 1 ? 'wicket' : 'wickets'} in hand.`;
              }
            } else if (updatedInnings.runs === target - 1) {
              outcome = 'tie';
              headline = 'THRILLING MATCH TIE!';
              detail = `Both teams finished dead level on ${updatedInnings.runs} runs!`;
            } else {
              const margin = target - 1 - updatedInnings.runs;
              if (!playerChasing) {
                outcome = 'win';
                headline = 'VICTORY! TOTAL DEFENDED';
                detail = `${activeAccountRef.current.team.name} defended cleanly by ${margin} ${margin === 1 ? 'run' : 'runs'}!`;
              } else {
                outcome = 'loss';
                headline = 'FELL SHORT IN THE CHASE';
                detail = `${rival.name} won by ${margin} ${margin === 1 ? 'run' : 'runs'}.`;
              }
            }

            finalizeMatch(inn1, updatedInnings, outcome, headline, detail);
          }
        }, nextDelay);
      });
    },
    [
      runShakeCadence,
      triggerCanvasFx,
      triggerHaptic,
      scheduleMatchTimer,
      finalizeMatch,
    ]
  );

  // --- KEYBOARD 1-6 & ESCAPE SHORTCUTS ---
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (bootIntroActiveRef.current) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const isEditingInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (e.key === 'Escape' || e.code === 'Escape') {
        if (e.repeat) return;
        if (rewardedAdState?.open) {
          closeRewardedAd(false);
          return;
        }
        if (authModalOpen) {
          setAuthModalOpen(false);
          return;
        }
        if (isHowToPlayOpen) {
          setIsHowToPlayOpen(false);
          return;
        }
        if (gameStateRef.current.status === 'PLAYING') {
          setIsGameMenuOpen((open) => !open);
          return;
        }
        if (gameStateRef.current.status === 'PAUSED') {
          setGameState((prev) => ({ ...prev, status: 'PLAYING' }));
          return;
        }
        return;
      }

      if (
        isEditingInput ||
        isGameMenuOpen ||
        isHowToPlayOpen ||
        authModalOpen ||
        rewardedAdState?.open ||
        gameStateRef.current.status !== 'PLAYING'
      ) {
        return;
      }

      if (e.key >= '1' && e.key <= '6') {
        const num = Number(e.key);
        if (matchRef.current.phase === 'toss_pick') {
          e.preventDefault();
          handleTossFingerPick(num);
        } else if (matchRef.current.phase === 'ball_pick') {
          e.preventDefault();
          handleBallFingerPick(num);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isGameMenuOpen,
    isHowToPlayOpen,
    authModalOpen,
    rewardedAdState,
    closeRewardedAd,
    handleTossFingerPick,
    handleBallFingerPick,
  ]);

  // --- 60 FPS CANVAS SIMULATION & RENDERING ---
  const update = (dt: number) => {
    if (
      isGameMenuOpen ||
      isHowToPlayOpen ||
      gameStateRef.current.status === 'PAUSED'
    ) {
      return;
    }

    const fx = fxRef.current;
    fx.time += dt;

    if (fx.shakeTimer > 0) {
      fx.shakeTimer = Math.max(0, fx.shakeTimer - dt);
    }
    if (fx.burstTimer > 0) {
      fx.burstTimer = Math.max(0, fx.burstTimer - dt);
      if (fx.burstTimer === 0) {
        fx.burstKind = 'none';
      }
    }

    // Advance all 4 SpriteRenderer animations cleanly
    if (ballRendererRef.current) {
      fx.ballAnim = ballRendererRef.current.getNextState(fx.ballAnim, dt);
    }
    if (stumpRendererRef.current) {
      fx.stumpAnim = stumpRendererRef.current.getNextState(fx.stumpAnim, dt);
    }
    if (coinRendererRef.current) {
      fx.coinAnim = coinRendererRef.current.getNextState(fx.coinAnim, dt);
    }
    if (trophyRendererRef.current) {
      fx.trophyAnim = trophyRendererRef.current.getNextState(fx.trophyAnim, dt);
    }

    // Update particles
    for (let i = fx.particles.length - 1; i >= 0; i--) {
      const p = fx.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        fx.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.kind === 'coin' ? 420 * dt : 90 * dt;
      p.vx *= Math.pow(0.96, dt * 60);
    }
  };

  const draw = (ctx: CanvasRenderingContext2D) => {
    prepareCanvas(ctx, canvasWidth, canvasHeight);
    ctx.imageSmoothingEnabled = true;

    const fx = fxRef.current;
    ctx.save();

    // Subtle damped micro-shake on SIX!, OUT!, and WICKET!
    if (fx.shakeTimer > 0 && !fx.reducedMotion) {
      const mag = fx.shakeIntensity * (fx.shakeTimer / 0.36);
      const sx = (Math.random() - 0.5) * 2 * mag;
      const sy = (Math.random() - 0.5) * 2 * mag;
      ctx.translate(sx, sy);
    }

    // 1. Seam-free top-down floodlit stadium pitch background
    drawBackground(
      ctx,
      assets['stadium_pitch_bg'],
      canvasWidth,
      canvasHeight,
      THEME.bgDeep,
      0,
      0
    );

    // 2. Floodlight corner illumination & chase urgency rim glow
    const urgencyPulse =
      fx.urgency > 0 ? 0.14 + Math.sin(fx.time * 5.2) * 0.06 * fx.urgency : 0.08;
    const corners: [number, number][] = [
      [0, 0],
      [canvasWidth, 0],
      [0, canvasHeight],
      [canvasWidth, canvasHeight],
    ];
    for (const [cx, cy] of corners) {
      const grad = ctx.createRadialGradient(
        cx,
        cy,
        10,
        cx,
        cy,
        Math.max(1, canvasWidth * 0.42)
      );
      const glowColor =
        fx.urgency >= 0.9
          ? `rgba(245, 158, 11, ${urgencyPulse.toFixed(3)})`
          : `rgba(56, 189, 248, ${urgencyPulse.toFixed(3)})`;
      grad.addColorStop(0, glowColor);
      grad.addColorStop(1, 'rgba(11, 18, 32, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    }

    // 3. Subtle center wicket showdown spotlight lane
    const laneGrad = ctx.createRadialGradient(
      canvasWidth / 2,
      canvasHeight / 2,
      20,
      canvasWidth / 2,
      canvasHeight / 2,
      Math.max(1, canvasHeight * 0.46)
    );
    laneGrad.addColorStop(0, 'rgba(56, 189, 248, 0.10)');
    laneGrad.addColorStop(1, 'rgba(11, 18, 32, 0.25)');
    ctx.fillStyle = laneGrad;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // 4. Ambient spinning cricket ball on the right crease side during active play
    const ballW = getConfig('assetCricketBallWidth') as number;
    const ballH = getConfig('assetCricketBallHeight') as number;
    if (
      ballRendererRef.current &&
      matchRef.current.phase !== 'setup' &&
      fx.burstKind === 'none'
    ) {
      const bobY = Math.sin(fx.time * 3.2) * 6;
      ctx.save();
      ctx.globalAlpha = 0.88;
      ballRendererRef.current.draw(
        ctx,
        fx.ballAnim,
        canvasWidth - ballW * 1.45,
        canvasHeight / 2 - ballH / 2 + bobY,
        ballW * 0.72,
        ballH * 0.72,
        assets
      );
      ctx.restore();
    }

    // 5. Center Sprite Effects (Ball Burst, Rattling LED Zing Stumps, Trophy)
    if (fx.burstTimer > 0 && fx.burstKind !== 'none') {
      const progress = 1 - fx.burstTimer / Math.max(0.01, fx.burstMax);
      const alpha = progress < 0.75 ? 1 : Math.max(0, (1 - progress) / 0.25);
      const popScale =
        progress < 0.18
          ? 0.65 + (progress / 0.18) * 0.45
          : 1.1 - Math.min(0.1, (progress - 0.18) * 0.2);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(canvasWidth / 2, canvasHeight / 2);
      ctx.scale(popScale, popScale);

      if (fx.burstKind === 'ball' && ballRendererRef.current) {
        const w = ballW * 1.4;
        const h = ballH * 1.4;
        ballRendererRef.current.draw(ctx, fx.ballAnim, -w / 2, -h / 2, w, h, assets);
      } else if (fx.burstKind === 'stumps' && stumpRendererRef.current) {
        const w = (getConfig('assetStumpBailWidth') as number) * 1.45;
        const h = (getConfig('assetStumpBailHeight') as number) * 1.45;
        stumpRendererRef.current.draw(
          ctx,
          fx.stumpAnim,
          -w / 2,
          -h / 2,
          w,
          h,
          assets
        );
      } else if (fx.burstKind === 'trophy' && trophyRendererRef.current) {
        const w = (getConfig('assetTrophyWidth') as number) * 1.5;
        const h = (getConfig('assetTrophyHeight') as number) * 1.5;
        trophyRendererRef.current.draw(
          ctx,
          fx.trophyAnim,
          -w / 2,
          -h / 2,
          w,
          h,
          assets
        );
      }
      ctx.restore();
    }

    // 6. Particles (sparks & animated gold_coin_token bursts)
    const coinW = getConfig('assetGoldCoinWidth') as number;
    const coinH = getConfig('assetGoldCoinHeight') as number;
    for (let i = 0; i < fx.particles.length; i++) {
      const p = fx.particles[i];
      const alpha = Math.max(0, 1 - p.life / Math.max(0.01, p.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.kind === 'coin' && coinRendererRef.current) {
        const drawW = coinW * 0.65;
        const drawH = coinH * 0.65;
        coinRendererRef.current.draw(
          ctx,
          fx.coinAnim,
          p.x - drawW / 2,
          p.y - drawH / 2,
          drawW,
          drawH,
          assets
        );
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0, p.size * alpha), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();
  };

  // Ref-cached game loop (zero reactive dependencies)
  const updateRef = useRef(update);
  const drawRef = useRef(draw);
  updateRef.current = update;
  drawRef.current = draw;

  const drawCanvasFrame = useCallback(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) drawRef.current(ctx);
  }, []);

  const handleCancelInput = useCallback(() => {
    const input = inputRef.current;
    if (!input) return;
    const cancelPressed = input.actions.cancel;
    if (cancelPressed && !lastCancelRef.current) {
      if (gameStateRef.current.status === 'START') {
        exitChat({}).catch(() => {});
      }
    }
    lastCancelRef.current = cancelPressed;
  }, [exitChat, inputRef]);

  useEffect(() => {
    if (!isPageVisible) return;

    stepperRef.current = createFixedStepper(
      getConfig('stepMs') as number,
      getConfig('maxSubSteps') as number
    );
    let raf = 0;
    const loop = (time: number) => {
      handleCancelInput();
      stepperRef.current?.(time, (dt) => updateRef.current(dt));
      drawCanvasFrame();
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [assetsReady, drawCanvasFrame, handleCancelInput, isPageVisible]);

  // --- TOURNAMENT & SEARCH HELPERS ---
  const handlePlayTournamentRound = useCallback(() => {
    const cup = activeAccountRef.current.tournament;
    if (!cup || cup.status !== 'active') {
      setActiveTab('tournaments');
      return;
    }
    const rd = cup.rounds[cup.currentRoundIndex] ?? cup.rounds[0];
    setSelectedFormat(cup.formatId);
    setSelectedDifficulty(cup.difficultyId);
    setSelectedRivalId(rd.rivalId);
    startNewMatch(cup.formatId, cup.difficultyId, rd.rivalId, false, {
      isTournament: true,
      roundIndex: rd.roundIndex,
    });
  }, [startNewMatch]);

  const handleStartFreshCup = useCallback(
    (fmt: MatchFormatId, diff: DifficultyId) => {
      updateActiveAccount((acc) => ({
        ...acc,
        tournament: createFloodlightCup({
          formatId: fmt,
          difficultyId: diff,
          cupsWon: acc.tournament?.cupsWon ?? 0,
        }),
      }));
      showToast('Fresh 3-round Floodlight Knockout Cup drawn!');
    },
    [updateActiveAccount, showToast]
  );

  const handleChallengeRival = useCallback(
    (rivalId: string) => {
      setSelectedRivalId(rivalId);
      startNewMatch(selectedFormat, selectedDifficulty, rivalId);
    },
    [selectedFormat, selectedDifficulty, startNewMatch]
  );

  const rankInfo = useMemo(
    () => getPlayerRankInfo(activeAccount.xp),
    [activeAccount.xp]
  );

  const unreadCount = useMemo(
    () => (activeAccount.notifications || []).filter((n) => !n.read).length,
    [activeAccount.notifications]
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const items: {
      id: string;
      kind: 'Skin' | 'Rival' | 'View';
      label: string;
      sub: string;
      action: () => void;
    }[] = [];

    for (const skin of HAND_SKINS) {
      if (
        skin.name.toLowerCase().includes(q) ||
        skin.rarity.toLowerCase().includes(q)
      ) {
        items.push({
          id: `sr_skin_${skin.id}`,
          kind: 'Skin',
          label: skin.name,
          sub: `${skin.rarity} · ${skin.price === 0 ? 'Free' : `${skin.price} ${skin.currency === 'gold' ? 'Gold' : 'Silver'}`}`,
          action: () => {
            setShopHighlightSkinId(skin.id);
            setShopSubTab('store');
            setActiveTab('shop');
          },
        });
      }
    }

    for (const r of RIVAL_TEAMS) {
      if (
        r.name.toLowerCase().includes(q) ||
        r.city.toLowerCase().includes(q) ||
        r.tag.toLowerCase().includes(q)
      ) {
        items.push({
          id: `sr_rival_${r.id}`,
          kind: 'Rival',
          label: `${r.name} (${r.tag})`,
          sub: `${r.city} · Select rival & open Dashboard`,
          action: () => {
            setSelectedRivalId(r.id);
            setActiveTab('dashboard');
          },
        });
      }
    }

    const navMatches: { label: string; sub: string; go: () => void }[] = [
      {
        label: 'Dashboard',
        sub: 'Esports Bento Hub',
        go: () => setActiveTab('dashboard'),
      },
      {
        label: 'Play Arena',
        sub: 'Live Floodlight Pitch',
        go: () => setActiveTab('play'),
      },
      {
        label: 'My Skins',
        sub: 'Owned Hand Skins',
        go: () => {
          setShopSubTab('my_skins');
          setActiveTab('shop');
        },
      },
      {
        label: 'Skin Shop',
        sub: 'Browse all hand skins',
        go: () => {
          setShopSubTab('store');
          setActiveTab('shop');
        },
      },
      {
        label: 'My Team',
        sub: 'Manage squad & invite code',
        go: () => {
          setTeamSubTab('my_team');
          setActiveTab('team');
        },
      },
      {
        label: 'Create Team',
        sub: 'Build a new local squad',
        go: () => {
          setTeamSubTab('create_team');
          setActiveTab('team');
        },
      },
      {
        label: 'Join Team',
        sub: 'Join by local code',
        go: () => {
          setTeamSubTab('join_team');
          setActiveTab('team');
        },
      },
      {
        label: 'Tournaments',
        sub: '3-Round Floodlight Cup',
        go: () => setActiveTab('tournaments'),
      },
      {
        label: 'Rankings',
        sub: 'International City League',
        go: () => setActiveTab('rankings'),
      },
      {
        label: 'Player Profile',
        sub: 'Career Stats & History',
        go: () => {
          setProfileSubTab('overview');
          setActiveTab('profile');
        },
      },
      {
        label: 'Account Settings',
        sub: 'Passcode, Audio & Preferences',
        go: () => {
          setProfileSubTab('settings');
          setActiveTab('profile');
        },
      },
    ];

    for (const nav of navMatches) {
      if (
        nav.label.toLowerCase().includes(q) ||
        nav.sub.toLowerCase().includes(q)
      ) {
        items.push({
          id: `sr_nav_${nav.label}`,
          kind: 'View',
          label: nav.label,
          sub: nav.sub,
          action: nav.go,
        });
      }
    }

    return items.slice(0, 8);
  }, [searchQuery]);

  // --- DERIVED MATCH TELEMETRY ---
  const isLiveMatch = activeTab === 'play' && match.phase !== 'setup';
  const currentInnings = match.currentInnings;
  const activeBatter = useMemo(() => {
    if (!currentInnings) return null;
    const list = Object.values(currentInnings.batterStats);
    return list[currentInnings.wickets % Math.max(1, list.length)] ?? null;
  }, [currentInnings]);

  const activeBowler = useMemo(() => {
    if (!currentInnings) return null;
    const list = Object.values(currentInnings.bowlerStats);
    return (
      list[Math.floor(currentInnings.balls / 6) % Math.max(1, list.length)] ??
      null
    );
  }, [currentInnings]);

  const chaseNeedText = useMemo(() => {
    if (
      match.inningsNumber !== 2 ||
      match.target === null ||
      !currentInnings
    ) {
      return null;
    }
    const runsNeeded = Math.max(0, match.target - currentInnings.runs);
    if (currentFormat.maxBalls === null) {
      const wktsLeft = Math.max(
        0,
        currentFormat.maxWickets - currentInnings.wickets
      );
      return `Need ${runsNeeded} ${runsNeeded === 1 ? 'run' : 'runs'} · ${wktsLeft} ${wktsLeft === 1 ? 'wicket' : 'wickets'} left`;
    }
    const ballsLeft = Math.max(0, currentFormat.maxBalls - currentInnings.balls);
    return `Need ${runsNeeded} ${runsNeeded === 1 ? 'run' : 'runs'} from ${ballsLeft} ${ballsLeft === 1 ? 'ball' : 'balls'}`;
  }, [match.inningsNumber, match.target, currentInnings, currentFormat]);

  const isMusicPlaying =
    !bootIntroActive &&
    gameState.status === 'PLAYING' &&
    !isGameMenuOpen &&
    !rewardedAdState?.open;

  // Hand shake vertical displacement (cubic-bezier feel)
  const shakeOffsetPx =
    match.shakeStep === 1
      ? 16
      : match.shakeStep === 2
        ? -12
        : match.shakeStep === 3
          ? 20
          : 0;

  const isPickingFingers =
    match.phase === 'toss_pick' || match.phase === 'ball_pick';

  // Full 11-item Desktop/Tablet Sidebar Navigation Specification
  const sidebarNavItems: {
    id: string;
    label: string;
    active: boolean;
    icon: React.ReactNode;
    badge?: string;
    onClick: () => void;
  }[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      active: activeTab === 'dashboard',
      icon: <IconDashboard size={16} />,
      onClick: () => setActiveTab('dashboard'),
    },
    {
      id: 'play_arena',
      label: 'Play Arena',
      active: activeTab === 'play',
      icon: <Gamepad size={16} />,
      badge: match.phase !== 'setup' && match.phase !== 'summary' ? 'LIVE' : undefined,
      onClick: () => setActiveTab('play'),
    },
    {
      id: 'my_skins',
      label: 'My Skins',
      active: activeTab === 'shop' && shopSubTab === 'my_skins',
      icon: <Star size={16} />,
      badge: `${activeAccount.unlockedSkins.length}/${HAND_SKINS.length}`,
      onClick: () => {
        setShopSubTab('my_skins');
        setActiveTab('shop');
      },
    },
    {
      id: 'skin_shop',
      label: 'Skin Shop',
      active: activeTab === 'shop' && shopSubTab === 'store',
      icon: <Package size={16} />,
      onClick: () => {
        setShopSubTab('store');
        setActiveTab('shop');
      },
    },
    {
      id: 'my_team',
      label: 'My Team',
      active: activeTab === 'team' && teamSubTab === 'my_team',
      icon: <Shield size={16} />,
      onClick: () => {
        setTeamSubTab('my_team');
        setActiveTab('team');
      },
    },
    {
      id: 'create_team',
      label: 'Create Team',
      active: activeTab === 'team' && teamSubTab === 'create_team',
      icon: <Plus size={16} />,
      onClick: () => {
        setTeamSubTab('create_team');
        setActiveTab('team');
      },
    },
    {
      id: 'join_team',
      label: 'Join Team',
      active: activeTab === 'team' && teamSubTab === 'join_team',
      icon: <Sparkles size={16} />,
      onClick: () => {
        setTeamSubTab('join_team');
        setActiveTab('team');
      },
    },
    {
      id: 'tournaments',
      label: 'Tournaments',
      active: activeTab === 'tournaments',
      icon: <Trophy size={16} />,
      badge:
        activeAccount.tournament.status === 'active'
          ? activeAccount.tournament.rounds[
              activeAccount.tournament.currentRoundIndex
            ]?.shortLabel
          : undefined,
      onClick: () => setActiveTab('tournaments'),
    },
    {
      id: 'rankings',
      label: 'Rankings',
      active: activeTab === 'rankings',
      icon: <IconRankings size={16} />,
      onClick: () => setActiveTab('rankings'),
    },
    {
      id: 'player_profile',
      label: 'Player Profile',
      active: activeTab === 'profile' && profileSubTab !== 'settings',
      icon: <User size={16} />,
      onClick: () => {
        setProfileSubTab('overview');
        setActiveTab('profile');
      },
    },
    {
      id: 'account_settings',
      label: 'Account Settings',
      active: activeTab === 'profile' && profileSubTab === 'settings',
      icon: <Settings size={16} />,
      onClick: () => {
        setProfileSubTab('settings');
        setActiveTab('profile');
      },
    },
  ];

  // --- RENDER ---
  return (
    <div
      className="fixed inset-0 w-screen h-screen overflow-hidden touch-none flex flex-row bg-[#07090F] text-slate-50 select-none"
      style={{ fontFamily: THEME.bodyFont }}
    >
      {/* Screen-reader live match announcer */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {!assetsReady && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#07090F] text-white gap-3">
          <Sparkles size={32} className="text-[#F5B942] animate-spin" />
          <div
            className="text-2xl font-black uppercase tracking-widest text-[#F5B942]"
            style={{ fontFamily: THEME.displayFont }}
          >
            Powering Stadium Floodlights...
          </div>
        </div>
      )}

      <BackgroundMusic
        url={BACKGROUND_MUSIC_PATH}
        isPlaying={isMusicPlaying}
        isMuted={isMusicMuted}
        volume={getConfig('defaultMusicVolume') as number}
      />

      {/* ==================================================================== */}
      {/* DESKTOP & TABLET LEFT SIDEBAR (>= 768px Bento Dashboard Navigation)  */}
      {/* ==================================================================== */}
      <aside
        aria-label="Primary esports sidebar navigation"
        className={`hidden md:flex ${
          isLiveMatch ? '[@media(max-height:450px)]:hidden' : ''
        } flex-col w-56 xl:w-64 shrink-0 bg-[#0A0E17]/95 backdrop-blur-xl border-r border-white/[0.08] p-3 gap-3 z-20`}
      >
        {/* HANDZO Brand Mark */}
        <button
          type="button"
          onClick={() => {
            gameAudio.playCrispClick();
            setActiveTab('dashboard');
          }}
          className="flex items-center gap-2.5 px-1.5 py-1 rounded-xl hover:bg-white/[0.04] transition-colors text-left"
        >
          <IconGtnMark size={34} className="shrink-0" />
          <div className="min-w-0">
            <div
              className="text-2xl font-black uppercase tracking-wider text-white leading-none truncate"
              style={{ fontFamily: THEME.displayFont }}
            >
              HANDZO
            </div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-[#F5B942] mt-0.5 truncate">
              Hand Cricket
            </div>
          </div>
        </button>

        {/* Player Rank Badge Card */}
        <div className="rounded-xl bg-[#0F1624]/90 border border-white/[0.08] p-2.5 flex items-center gap-2.5">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 font-black text-base"
            style={{
              backgroundColor: `${rankInfo.rankColor}20`,
              borderColor: `${rankInfo.rankColor}80`,
              color: rankInfo.rankColor,
              fontFamily: THEME.displayFont,
            }}
          >
            L{rankInfo.level}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span
                className="text-xs font-black uppercase tracking-wider truncate"
                style={{ color: rankInfo.rankColor }}
              >
                {rankInfo.rankTitle}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-[#F5B942]/15 border border-[#F5B942]/40 text-[#F5B942] text-[9px] font-black shrink-0">
                LVL {rankInfo.level}
              </span>
            </div>
            <div className="text-xs font-bold text-slate-200 truncate">
              {activeAccount.displayName}
            </div>
          </div>
        </div>

        {/* 11-Item Functional Sidebar Menu */}
        <nav className="flex-1 min-h-0 overflow-y-auto touch-auto flex flex-col gap-1 pr-0.5">
          {sidebarNavItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                setNotificationsOpen(false);
                item.onClick();
              }}
              className={`relative min-h-[42px] px-3 rounded-xl text-xs font-extrabold tracking-wide flex items-center justify-between gap-2 border transition-all focus-visible:outline-2 focus-visible:outline-[#00D4FF] ${
                item.active
                  ? 'bg-[#00D4FF]/15 border-[#00D4FF]/50 text-[#00D4FF] shadow-[0_0_14px_rgba(0,212,255,0.14)]'
                  : 'bg-transparent border-transparent text-slate-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              {item.active && (
                <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r bg-[#00D4FF]" />
              )}
              <span className="flex items-center gap-2.5 min-w-0">
                <span className="shrink-0">{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge && (
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase shrink-0 ${
                    item.badge === 'LIVE'
                      ? 'bg-[#22C55E] text-[#07090F]'
                      : 'bg-white/[0.08] text-slate-200'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* Bottom XP / Level Progress Bar */}
        <div className="rounded-xl bg-[#0F1624]/90 border border-white/[0.08] p-2.5 flex flex-col gap-1.5 shrink-0">
          <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider">
            <span className="text-slate-300">Level {rankInfo.level} XP</span>
            <span className="text-[#F5B942]">
              {rankInfo.xpInLevel}/{rankInfo.xpForNext}
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-[#07090F] overflow-hidden border border-white/[0.06]">
            <div
              className="h-full bg-gradient-to-r from-[#00D4FF] to-[#F5B942] transition-all duration-500"
              style={{ width: `${Math.max(4, rankInfo.progressPct)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold">
            <span>Total {rankInfo.totalXp} XP</span>
            <span>{rankInfo.progressPct}%</span>
          </div>
        </div>
      </aside>

      {/* ==================================================================== */}
      {/* RIGHT MAIN SHELL: TOP BAR + WORKSPACE + MOBILE 5-TAB BOTTOM BAR      */}
      {/* ==================================================================== */}
      <div className="flex-1 min-w-0 min-h-0 flex flex-col relative overflow-hidden">
        {/* TOP ESPORTS HEADER BAR (Strict 360px portrait zero-overflow fit) */}
        <header className="w-full max-w-full overflow-x-hidden flex flex-wrap items-center justify-between gap-x-1.5 gap-y-1 px-2 sm:px-3 py-1.5 bg-[#0A0E17]/95 backdrop-blur-md border-b border-white/[0.08] shrink-0 z-30">
          {/* Left group: Mobile Brand + Search Input + Live Score Pill */}
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {/* Mobile Compact Brand */}
            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                setActiveTab('dashboard');
              }}
              className="md:hidden flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-[#0F1624] border border-white/[0.08] whitespace-nowrap"
            >
              <IconGtnMark size={17} />
              <span
                className="text-xs font-black tracking-wider uppercase text-[#00D4FF]"
                style={{ fontFamily: THEME.displayFont }}
              >
                HANDZO
              </span>
            </button>

            {/* Mobile Search Toggle */}
            <button
              type="button"
              aria-label="Toggle search"
              onClick={() => {
                gameAudio.playCrispClick();
                setMobileSearchOpen((v) => !v);
                setNotificationsOpen(false);
              }}
              className={`md:hidden px-1.5 py-1 rounded-lg border text-xs flex items-center justify-center ${
                mobileSearchOpen
                  ? 'bg-[#00D4FF]/20 border-[#00D4FF] text-[#00D4FF]'
                  : 'bg-[#0F1624] border-white/[0.08] text-slate-300'
              }`}
            >
              <IconSearch size={14} />
            </button>

            {/* Desktop/Tablet Inline Search Input */}
            <div className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-xl bg-[#0F1624] border border-white/[0.10] focus-within:border-[#00D4FF]/70 w-52 lg:w-64 transition-colors">
              <IconSearch size={14} className="text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => {
                  setSearchFocused(true);
                  setNotificationsOpen(false);
                }}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder="Search skins, rivals, views..."
                aria-label="Search skins, rivals, or views"
                className="w-full bg-transparent text-xs font-semibold text-white placeholder-slate-500 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="text-slate-400 hover:text-white"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {isLiveMatch && currentInnings && (
              <div className="px-1.5 py-0.5 rounded-md bg-[#F5B942]/15 border border-[#F5B942]/50 text-[#F5B942] text-[10px] sm:text-xs font-extrabold whitespace-nowrap">
                {currentInnings.runs}/{currentInnings.wickets} (
                {formatOvers(currentInnings.balls)})
              </div>
            )}
          </div>

          {/* Right group: Cloud Sync Pill + Gold/Silver Coins + Watch Ad + Bell + Menu */}
          <div className="flex flex-wrap items-center gap-1 min-w-0">
            {/* Subtle Supabase Cloud Sync / Local Save Status Pill */}
            <div
              title={
                cloudSyncStatus === 'CLOUD_SYNCED'
                  ? `Supabase Cloud Synced · Player ID ${cloudPlayerId}`
                  : 'Offline fallback active · Saved to browser localStorage'
              }
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[9px] sm:text-[10px] font-extrabold tracking-wide whitespace-nowrap ${
                cloudSyncStatus === 'CLOUD_SYNCED'
                  ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300'
                  : 'bg-amber-500/10 border-amber-400/35 text-amber-300'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  cloudSyncStatus === 'CLOUD_SYNCED'
                    ? 'bg-emerald-400 animate-pulse'
                    : 'bg-amber-400'
                }`}
              />
              <span>
                {cloudSyncStatus === 'CLOUD_SYNCED'
                  ? 'CLOUD SYNCED'
                  : 'LOCAL SAVE'}
              </span>
            </div>

              {/* Active Login Player ID */}
              <div
                title={`${activeAccount.isGuest ? 'Guest' : 'Logged-in'} Player ID: ${activeAccount.playerId}`}
                className="px-1.5 py-0.5 rounded-lg bg-amber-400/10 border border-amber-400/40 text-[9px] sm:text-[10px] font-black text-amber-300 flex items-center gap-1 whitespace-nowrap"
              >
                <User size={11} className="shrink-0" />
                <span className="max-[420px]:hidden">
                  {activeAccount.isGuest ? 'Guest ID' : 'ID'}
                </span>
                <span className="font-mono">{activeAccount.playerId}</span>
              </div>

            {/* Gold Coin Chip */}
            <div
              title={`Gold Coins: ${activeAccount.coins}`}
              className="px-1.5 py-0.5 rounded-lg bg-[#F5B942]/15 border border-[#F5B942]/55 text-[10px] sm:text-xs font-black text-[#F5B942] flex items-center gap-1 whitespace-nowrap"
            >
              <span className="w-2 h-2 rounded-full bg-gradient-to-br from-amber-200 to-[#F5B942] shrink-0" />
              <span>{activeAccount.coins}</span>
              <span className="max-[420px]:hidden text-[10px] opacity-80">G</span>
            </div>

            {/* Silver Coin Chip */}
            <div
              title={`Silver Coins: ${activeAccount.silverCoins}`}
              className="px-1.5 py-0.5 rounded-lg bg-slate-400/15 border border-slate-300/45 text-[10px] sm:text-xs font-black text-slate-200 flex items-center gap-1 whitespace-nowrap"
            >
              <span className="w-2 h-2 rounded-full bg-gradient-to-br from-white to-slate-400 shrink-0" />
              <span>{activeAccount.silverCoins}</span>
              <span className="max-[420px]:hidden text-[10px] opacity-80">S</span>
            </div>

            {/* Watch Ads Bonus Button with Daily Limit Badge */}
            <button
              type="button"
              onClick={handleHeaderWatchAd}
              title={`Watch 5s Sponsor Break for +${getConfig('watchAdCoins')} Gold & +${getConfig('watchAdSilverCoins')} Silver (${adsLeftToday}/${maxDailyAds} left today)`}
              aria-label={`Watch ad for coins, ${adsLeftToday} of ${maxDailyAds} left today`}
              className="px-1.5 py-0.5 rounded-lg bg-[#F5B942] hover:bg-amber-300 text-[#07090F] font-black text-[10px] sm:text-xs flex items-center gap-0.5 transition-colors whitespace-nowrap"
            >
              <Plus size={12} />
              <span className="max-[400px]:hidden">Ad</span>
              <span className="px-1 rounded bg-black/20 text-[9px] font-black">
                {adsLeftToday}/{maxDailyAds}
              </span>
            </button>

            {/* Notification Bell with Unread Badge */}
            <button
              type="button"
              aria-label={`Notifications, ${unreadCount} unread`}
              onClick={() => {
                gameAudio.playCrispClick();
                setNotificationsOpen((open) => {
                  const next = !open;
                  if (next && unreadCount > 0) {
                    markAllNotificationsRead();
                  }
                  return next;
                });
                setSearchFocused(false);
                setMobileSearchOpen(false);
              }}
              className={`relative px-1.5 py-1 rounded-lg border text-xs flex items-center justify-center transition-colors ${
                notificationsOpen
                  ? 'bg-[#00D4FF]/20 border-[#00D4FF] text-[#00D4FF]'
                  : 'bg-[#0F1624] border-white/[0.10] text-slate-200 hover:border-white/25'
              }`}
            >
              <IconBell size={14} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[15px] h-[15px] px-0.5 rounded-full bg-[#EF4444] text-white text-[9px] font-black flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {/* Top-Right Menu Button */}
            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                setNotificationsOpen(false);
                setIsGameMenuOpen(true);
              }}
              aria-label="Open Game Menu"
              className="shrink-0 ml-0.5 px-2 py-1 rounded-lg bg-[#0F1624] hover:bg-[#00D4FF]/20 border border-[#00D4FF]/55 text-white text-[11px] sm:text-xs font-extrabold flex items-center gap-1 focus-visible:outline-2 focus-visible:outline-[#00D4FF] whitespace-nowrap"
            >
              <Menu size={14} />
              <span className="max-[359px]:hidden">Menu</span>
            </button>
          </div>
        </header>

        {/* COLLAPSIBLE MOBILE SEARCH BAR (Rendered outside <header> for 0px header overflow) */}
        {mobileSearchOpen && (
          <div className="md:hidden w-full bg-[#0A0E17] border-b border-white/[0.08] px-3 py-2 flex items-center gap-2 z-30">
            <IconSearch size={15} className="text-[#00D4FF] shrink-0" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchFocused(true);
              }}
              placeholder="Search skins, rivals, tournaments..."
              className="flex-1 bg-transparent text-xs font-semibold text-white placeholder-slate-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setMobileSearchOpen(false);
                setSearchFocused(false);
              }}
              className="text-slate-400 hover:text-white p-1"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* LIVE SEARCH RESULTS POPOVER */}
        {searchFocused && searchQuery.trim().length > 0 && (
          <div className="fixed top-14 left-3 md:left-60 xl:left-[268px] z-[60] w-[calc(100vw-24px)] max-w-sm rounded-2xl bg-[#0F1624]/95 backdrop-blur-xl border border-[#00D4FF]/40 shadow-2xl p-2 flex flex-col gap-1">
            <div className="flex items-center justify-between px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              <span>Search Results ({searchResults.length})</span>
              <button
                type="button"
                onClick={() => {
                  setSearchFocused(false);
                  setMobileSearchOpen(false);
                }}
                className="text-slate-400 hover:text-white"
              >
                Close
              </button>
            </div>
            {searchResults.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-slate-400">
                No matching skins, rivals, or views for &quot;{searchQuery}&quot;.
              </div>
            ) : (
              searchResults.map((res) => (
                <button
                  key={res.id}
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    res.action();
                    setSearchQuery('');
                    setSearchFocused(false);
                    setMobileSearchOpen(false);
                  }}
                  className="w-full px-3 py-2 rounded-xl hover:bg-white/[0.08] text-left flex items-center justify-between gap-2 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-white truncate">
                      {res.label}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {res.sub}
                    </div>
                  </div>
                  <span className="px-1.5 py-0.5 rounded bg-[#00D4FF]/15 border border-[#00D4FF]/35 text-[#00D4FF] text-[9px] font-black uppercase shrink-0">
                    {res.kind}
                  </span>
                </button>
              ))
            )}
          </div>
        )}

        {/* NOTIFICATION BELL DROPDOWN POPOVER */}
        {notificationsOpen && (
          <div className="fixed top-12 right-2 sm:right-4 z-[60] w-[calc(100vw-16px)] max-w-xs sm:max-w-sm rounded-2xl bg-[#0F1624]/95 backdrop-blur-xl border border-white/[0.12] shadow-2xl p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
              <div className="flex items-center gap-1.5">
                <IconBell size={14} className="text-[#F5B942]" />
                <span className="text-xs font-black uppercase tracking-wider text-white">
                  Local Activity Feed
                </span>
              </div>
              <button
                type="button"
                onClick={() => setNotificationsOpen(false)}
                aria-label="Close notifications"
                className="text-slate-400 hover:text-white p-1"
              >
                <X size={15} />
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto touch-auto flex flex-col gap-1.5">
              {(activeAccount.notifications || []).length === 0 ? (
                <div className="py-4 text-center text-xs text-slate-400">
                  No recent events yet.
                </div>
              ) : (
                (activeAccount.notifications || []).map((n) => {
                  const dotColor =
                    n.tone === 'gold'
                      ? 'bg-[#F5B942]'
                      : n.tone === 'emerald'
                        ? 'bg-[#22C55E]'
                        : n.tone === 'crimson'
                          ? 'bg-[#EF4444]'
                          : 'bg-[#00D4FF]';
                  return (
                    <div
                      key={n.id}
                      className="rounded-xl bg-[#07090F]/85 border border-white/[0.06] p-2.5 flex items-start gap-2"
                    >
                      <span
                        className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${dotColor}`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-extrabold text-white leading-tight">
                          {n.title}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                          {n.detail}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TOAST NOTIFICATION */}
        {toastMessage && (
          <div className="fixed top-14 left-1/2 -translate-x-1/2 z-[65] px-4 py-2 rounded-full bg-[#0F1624]/95 border border-[#F5B942] text-[#F5B942] text-xs font-extrabold shadow-2xl pointer-events-none">
            {toastMessage}
          </div>
        )}

        {/* WORKSPACE STAGE */}
        <main
          className="flex-1 min-w-0 min-h-0 relative flex flex-col overflow-hidden"
          onClick={() => {
            if (notificationsOpen) setNotificationsOpen(false);
            if (searchFocused) setSearchFocused(false);
          }}
        >
          {/* Persistent Full-Arena Floodlight Pitch Canvas Layer */}
          <div
            className={`absolute inset-0 flex items-center justify-center bg-[#07090F] pointer-events-none transition-opacity duration-300 ${
              isLiveMatch ? 'opacity-100' : 'opacity-20'
            }`}
          >
            <canvas
              ref={canvasRef}
              width={canvasWidth}
              height={canvasHeight}
              style={{
                aspectRatio: `${canvasWidth} / ${canvasHeight}`,
                width: `min(100%, calc(100vh * ${canvasWidth} / ${canvasHeight}))`,
              }}
              className="h-auto max-w-full max-h-full"
            />
          </div>

          {/* ============================================================== */}
          {/* VIEW 1: ESPORTS BENTO DASHBOARD                                */}
          {/* ============================================================== */}
          {activeTab === 'dashboard' && (
            <div className="relative z-10 flex-1 min-h-0 overflow-y-auto touch-auto">
              <DashboardView
                account={activeAccount}
                activeTeam={activeTeamRecord}
                match={match}
                selectedFormat={selectedFormat}
                selectedDifficulty={selectedDifficulty}
                selectedRivalId={selectedRivalId}
                onSelectFormat={setSelectedFormat}
                onSelectDifficulty={setSelectedDifficulty}
                onSelectRival={setSelectedRivalId}
                onLaunchMatch={() => startNewMatch()}
                onResumeMatch={() => setActiveTab('play')}
                onOpenShop={(sub) => {
                  setShopSubTab(sub);
                  setActiveTab('shop');
                }}
                onOpenTeam={(sub) => {
                  setTeamSubTab(sub);
                  setActiveTab('team');
                }}
                onOpenProfile={(sub) => {
                  setProfileSubTab(sub);
                  setActiveTab('profile');
                }}
                onOpenTournaments={() => setActiveTab('tournaments')}
                onOpenRankings={() => setActiveTab('rankings')}
                onOpenAuth={() => setAuthModalOpen(true)}
                onPlayTournamentRound={handlePlayTournamentRound}
                onRequestBuySkin={(skin) => setDashboardBuySkin(skin)}
                onEquipSkin={handleEquipSkin}
                onWatchAd={handleHeaderWatchAd}
                adsLeftToday={adsLeftToday}
                maxDailyAds={maxDailyAds}
                onNotify={showToast}
              />
            </div>
          )}

          {/* ============================================================== */}
          {/* VIEW 2: PLAY ARENA (Setup Launchpad & Live Pitch Duel)         */}
          {/* ============================================================== */}
          {activeTab === 'play' && (
            <div className="relative z-10 flex-1 min-h-0 flex flex-col overflow-hidden">
              {/* Arena Setup Launcher (when no match is active) */}
              {match.phase === 'setup' && (
                <div className="flex-1 min-h-0 overflow-y-auto touch-auto p-3 sm:p-5">
                  <div className="w-full max-w-4xl mx-auto flex flex-col gap-4 pb-8">
                    <div className="rounded-2xl bg-[#0F1624]/85 backdrop-blur-md border border-white/[0.08] p-4 sm:p-5 shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div>
                        <button
                          type="button"
                          onClick={() => {
                            gameAudio.playCrispClick();
                            setActiveTab('dashboard');
                          }}
                          className="inline-flex items-center gap-1 text-xs font-extrabold text-[#00D4FF] hover:text-cyan-200 mb-2"
                        >
                          <ArrowLeft size={14} />
                          Back to Dashboard
                        </button>
                        <h1
                          className="text-3xl sm:text-4xl font-black uppercase tracking-wide text-white leading-none"
                          style={{ fontFamily: THEME.displayFont }}
                        >
                          {activeAccount.team.name} vs{' '}
                          <span style={{ color: setupRival.color }}>
                            {setupRival.name}
                          </span>
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-300 mt-1">
                          Select your format, AI difficulty, and city rival,
                          then step onto the floodlit pitch!
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => startNewMatch()}
                        className="w-full sm:w-auto min-h-[54px] px-7 rounded-2xl bg-gradient-to-r from-[#00D4FF] to-[#F5B942] hover:brightness-110 text-[#07090F] font-black text-lg uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 shrink-0 transition-transform active:scale-95"
                        style={{ fontFamily: THEME.displayFont }}
                      >
                        <Play size={20} />
                        LAUNCH MATCH
                      </button>
                    </div>

                    {/* Format & Difficulty Pickers */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="rounded-2xl bg-[#0F1624]/85 backdrop-blur-md border border-white/[0.08] p-4 flex flex-col gap-2.5">
                        <h2
                          className="text-xl font-black uppercase tracking-wide text-[#F5B942]"
                          style={{ fontFamily: THEME.displayFont }}
                        >
                          1. Select Match Format
                        </h2>
                        <div className="flex flex-col gap-2">
                          {MATCH_FORMATS.map((fmt) => {
                            const active = selectedFormat === fmt.id;
                            return (
                              <button
                                key={fmt.id}
                                type="button"
                                onClick={() => {
                                  gameAudio.playCrispClick();
                                  setSelectedFormat(fmt.id);
                                }}
                                className={`min-h-[56px] p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-2 ${
                                  active
                                    ? 'bg-[#00D4FF]/15 border-[#00D4FF] shadow-md'
                                    : 'bg-[#07090F]/90 border-white/[0.08] hover:border-white/25'
                                }`}
                              >
                                <div>
                                  <div className="text-sm font-extrabold text-white">
                                    {fmt.name}
                                  </div>
                                  <div className="text-[11px] text-slate-400">
                                    {fmt.description}
                                  </div>
                                </div>
                                <span className="px-2 py-1 rounded-lg bg-[#0F1624] border border-white/[0.10] text-[#F5B942] text-[10px] font-black whitespace-nowrap shrink-0">
                                  {fmt.shortLabel}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="rounded-2xl bg-[#0F1624]/85 backdrop-blur-md border border-white/[0.08] p-4 flex flex-col gap-2.5">
                        <h2
                          className="text-xl font-black uppercase tracking-wide text-[#F5B942]"
                          style={{ fontFamily: THEME.displayFont }}
                        >
                          2. Select AI Difficulty
                        </h2>
                        <div className="flex flex-col gap-2">
                          {DIFFICULTY_TIERS.map((tier) => {
                            const active = selectedDifficulty === tier.id;
                            return (
                              <button
                                key={tier.id}
                                type="button"
                                onClick={() => {
                                  gameAudio.playCrispClick();
                                  setSelectedDifficulty(tier.id);
                                }}
                                className={`min-h-[56px] p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-2 ${
                                  active
                                    ? 'bg-[#00D4FF]/15 border-[#00D4FF] shadow-md'
                                    : 'bg-[#07090F]/90 border-white/[0.08] hover:border-white/25'
                                }`}
                              >
                                <div>
                                  <div className="text-sm font-extrabold text-white">
                                    {tier.name}
                                  </div>
                                  <div className="text-[11px] text-slate-400">
                                    {tier.description}
                                  </div>
                                </div>
                                <span
                                  className="px-2 py-1 rounded-lg text-[#07090F] text-[11px] font-black whitespace-nowrap shrink-0"
                                  style={{ backgroundColor: tier.badgeColor }}
                                >
                                  {tier.coinMultiplier}x COINS
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Rival Selector Grid */}
                    <div className="rounded-2xl bg-[#0F1624]/85 backdrop-blur-md border border-white/[0.08] p-4 flex flex-col gap-2.5">
                      <h2
                        className="text-xl font-black uppercase tracking-wide text-[#F5B942]"
                        style={{ fontFamily: THEME.displayFont }}
                      >
                        3. Choose International City Rival
                      </h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {RIVAL_TEAMS.map((rival) => {
                          const active = selectedRivalId === rival.id;
                          return (
                            <button
                              key={rival.id}
                              type="button"
                              onClick={() => {
                                gameAudio.playCrispClick();
                                setSelectedRivalId(rival.id);
                              }}
                              className={`min-h-[64px] p-3 rounded-xl border text-left transition-all flex items-center gap-3 ${
                                active
                                  ? 'bg-[#00D4FF]/15 border-[#00D4FF] shadow-lg'
                                  : 'bg-[#07090F]/90 border-white/[0.08] hover:border-white/25'
                              }`}
                            >
                              <div
                                className="w-11 h-11 rounded-xl flex items-center justify-center border shrink-0"
                                style={{
                                  backgroundColor: `${rival.color}22`,
                                  borderColor: rival.color,
                                }}
                              >
                                <EmblemSvg
                                  emblem={rival.emblem}
                                  color={rival.color}
                                  size={24}
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className="text-xs font-black px-1.5 py-0.5 rounded text-[#07090F]"
                                    style={{ backgroundColor: rival.color }}
                                  >
                                    {rival.tag}
                                  </span>
                                  <span className="text-sm font-extrabold text-white truncate">
                                    {rival.name}
                                  </span>
                                </div>
                                <div className="text-[11px] text-slate-400 truncate mt-0.5">
                                  XI: {rival.roster.slice(0, 3).join(', ')}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* === LIVE MATCH ARENA (Toss, Hero Pitch Hand Duel, Innings Break) === */}
              {match.phase !== 'setup' && (
                <div className="flex-1 min-h-0 flex flex-col [@media(max-height:450px)]:flex-row overflow-hidden">
                  {/* LEFT / MAIN COLUMN: Broadcast Scoreboard + Vertical Hand Showdown */}
                  <div className="flex-1 min-w-0 min-h-0 flex flex-col justify-between p-2 sm:p-3 gap-1.5">
                    {/* Broadcast Telemetry Ribbon */}
                    <div className="w-full max-w-3xl mx-auto rounded-xl bg-[#0A0E17]/90 backdrop-blur-md border border-white/[0.10] px-2.5 py-1.5 shadow-xl flex flex-col gap-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {/* Teams & Score */}
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="px-1.5 py-0.5 rounded text-[11px] font-black text-[#07090F]"
                            style={{
                              backgroundColor:
                                currentInnings?.battingSide === 'cpu'
                                  ? currentRival.color
                                  : activeAccount.team.color,
                            }}
                          >
                            {currentInnings?.battingSide === 'cpu'
                              ? currentRival.tag
                              : activeAccount.team.tag}
                          </span>
                          <span
                            className="text-2xl sm:text-3xl font-black text-[#F5B942] leading-none"
                            style={{ fontFamily: THEME.displayFont }}
                          >
                            {currentInnings
                              ? `${currentInnings.runs}/${currentInnings.wickets}`
                              : 'TOSS'}
                          </span>
                          {currentInnings && (
                            <span className="text-xs font-bold text-slate-300">
                              OVR {formatOvers(currentInnings.balls)}
                              {currentFormat.overs !== null
                                ? `/${currentFormat.overs}`
                                : ''}
                            </span>
                          )}
                          <span className="px-1.5 py-0.5 rounded bg-[#00D4FF]/15 border border-[#00D4FF]/40 text-[10px] font-extrabold text-[#00D4FF] uppercase">
                            {currentInnings
                              ? currentInnings.battingSide === 'player'
                                ? 'BATTING'
                                : 'BOWLING'
                              : match.isTournamentMatch
                                ? 'CUP FIXTURE'
                                : `${currentFormat.name} · ${currentDifficulty.name}`}
                          </span>
                        </div>

                        {/* Quick Fast Mode toggle & Last-6-Balls Tracker */}
                        <div className="flex items-center gap-1.5">
                          {currentInnings && (
                            <div
                              className="flex items-center gap-1"
                              aria-label="Recent balls"
                            >
                              {Array.from({ length: 6 }).map((_, i) => {
                                const b = currentInnings.recentBalls[i];
                                const pillStyle = !b
                                  ? 'bg-[#07090F] border-white/[0.10] text-slate-600'
                                  : b.isWicket
                                    ? 'bg-[#EF4444] border-rose-300 text-white'
                                    : b.runsAwarded === 6 || b.runsAwarded === 4
                                      ? 'bg-[#F5B942] border-amber-200 text-[#07090F]'
                                      : 'bg-slate-800 border-slate-600 text-slate-200';
                                return (
                                  <span
                                    key={i}
                                    className={`w-6 h-6 rounded-full border text-[11px] font-black flex items-center justify-center ${pillStyle}`}
                                  >
                                    {b ? b.label : '·'}
                                  </span>
                                );
                              })}
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              gameAudio.playCrispClick();
                              updateActiveAccount((acc) => ({
                                ...acc,
                                settings: {
                                  ...acc.settings,
                                  fastMode: !acc.settings.fastMode,
                                },
                              }));
                            }}
                            className={`px-2 py-1 rounded-lg border text-[10px] font-extrabold uppercase flex items-center gap-1 ${
                              activeAccount.settings.fastMode
                                ? 'bg-[#F5B942] text-[#07090F] border-amber-200'
                                : 'bg-[#07090F] text-slate-300 border-white/[0.10]'
                            }`}
                          >
                            <Zap size={11} />
                            Fast
                          </button>
                        </div>
                      </div>

                      {/* Batter / Bowler Live Stats & Chase Ribbon */}
                      {currentInnings && (
                        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[11px] border-t border-white/[0.08] pt-1">
                          <div className="flex flex-wrap items-center gap-2 text-slate-300">
                            {activeBatter && (
                              <span>
                                <strong className="text-white">BAT:</strong>{' '}
                                {activeBatter.name}{' '}
                                <span className="text-[#F5B942] font-bold">
                                  {activeBatter.runs}({activeBatter.ballsFaced})
                                </span>
                              </span>
                            )}
                            <span className="text-slate-600">|</span>
                            {activeBowler && (
                              <span>
                                <strong className="text-white">BOWL:</strong>{' '}
                                {activeBowler.name}{' '}
                                <span className="text-[#00D4FF] font-bold">
                                  {activeBowler.wickets}-{activeBowler.runsConceded}
                                </span>
                              </span>
                            )}
                          </div>

                          {chaseNeedText && (
                            <span className="px-2 py-0.5 rounded-full bg-[#22C55E]/20 border border-[#22C55E]/60 text-[#22C55E] font-extrabold text-[11px]">
                              Target {match.target} · {chaseNeedText}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* HERO PITCH VERTICAL HEAD-TO-HEAD HAND SHOWDOWN */}
                    <div className="flex-1 min-h-0 relative flex flex-col items-center justify-between py-1 sm:py-2 pointer-events-none">
                      {/* TOP END: Rival Hand facing 6 o'clock South */}
                      <div className="flex flex-col items-center">
                        <div className="px-2.5 py-0.5 rounded-full bg-[#07090F]/90 border border-white/[0.12] text-[11px] font-extrabold text-slate-200 flex items-center gap-1.5 mb-0.5">
                          <EmblemSvg
                            emblem={currentRival.emblem}
                            color={currentRival.color}
                            size={14}
                          />
                          <span>{currentRival.name}</span>
                          {match.cpuHandValue > 0 && (
                            <span className="text-[#F5B942] font-black">
                              · {match.cpuHandValue}
                            </span>
                          )}
                        </div>
                        <div
                          className="transition-transform duration-150 ease-out"
                          style={{
                            transform: `translateY(${shakeOffsetPx}px)`,
                          }}
                        >
                          <HandSvg
                            value={match.cpuHandValue}
                            skinId={currentRival.handSkinId}
                            orientation="south"
                            cuffColorOverride={currentRival.color}
                            className="w-28 h-28 sm:w-36 sm:h-36 [@media(max-height:450px)]:w-20 [@media(max-height:450px)]:h-20"
                          />
                        </div>
                      </div>

                      {/* CENTER CALLOUT BANNER (FOUR!, SIX!, OUT!, WICKET!, TOSS) */}
                      <div className="my-auto z-20 flex flex-col items-center text-center px-2">
                        {match.lastCallout && (
                          <div
                            className={`px-4 py-1.5 rounded-2xl border-2 shadow-2xl backdrop-blur-md transition-all ${
                              match.lastCallout.tone === 'crimson'
                                ? 'bg-rose-950/90 border-[#EF4444] text-rose-100'
                                : match.lastCallout.tone === 'emerald'
                                  ? 'bg-emerald-950/90 border-[#22C55E] text-emerald-100'
                                  : match.lastCallout.tone === 'amber'
                                    ? 'bg-amber-950/90 border-[#F5B942] text-amber-100'
                                    : 'bg-[#07090F]/90 border-[#00D4FF] text-cyan-100'
                            }`}
                          >
                            <div
                              className="text-3xl sm:text-5xl [@media(max-height:450px)]:text-2xl font-black uppercase tracking-wider leading-none"
                              style={{ fontFamily: THEME.displayFont }}
                            >
                              {match.lastCallout.text}
                            </div>
                            <div className="text-[11px] sm:text-xs font-semibold opacity-90 mt-0.5">
                              {match.lastCallout.subtext}
                            </div>
                          </div>
                        )}

                        {match.shakeStep > 0 && (
                          <div
                            className="px-4 py-1 rounded-full bg-[#07090F]/90 border border-[#00D4FF] text-[#00D4FF] text-2xl font-black tracking-widest uppercase"
                            style={{ fontFamily: THEME.displayFont }}
                          >
                            {match.shakeStep === 1
                              ? 'READY...'
                              : match.shakeStep === 2
                                ? 'SET...'
                                : 'SHOW!'}
                          </div>
                        )}
                      </div>

                      {/* BOTTOM END: Player Equipped Hand facing 12 o'clock North */}
                      <div className="flex flex-col items-center">
                        <div
                          className="transition-transform duration-150 ease-out"
                          style={{
                            transform: `translateY(${-shakeOffsetPx}px)`,
                          }}
                        >
                          <HandSvg
                            value={match.playerHandValue}
                            skinId={activeAccount.equippedSkin}
                            orientation="north"
                            cuffColorOverride={activeAccount.team.color}
                            className="w-28 h-28 sm:w-36 sm:h-36 [@media(max-height:450px)]:w-20 [@media(max-height:450px)]:h-20"
                          />
                        </div>
                        <div className="px-2.5 py-0.5 rounded-full bg-[#07090F]/90 border border-[#00D4FF]/50 text-[11px] font-extrabold text-white flex items-center gap-1.5 mt-0.5">
                          <EmblemSvg
                            emblem={activeAccount.team.emblem}
                            color={activeAccount.team.color}
                            size={14}
                          />
                          <span>{activeAccount.team.name}</span>
                          {match.playerHandValue > 0 && (
                            <span className="text-[#00D4FF] font-black">
                              · {match.playerHandValue}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* ACTION DOCK: Bottom on Portrait/Desktop, Right Panel on Short-Landscape */}
                  <div className="w-full [@media(max-height:450px)]:w-64 shrink-0 bg-[#0A0E17]/95 border-t [@media(max-height:450px)]:border-t-0 [@media(max-height:450px)]:border-l border-white/[0.10] p-2.5 sm:p-3 flex flex-col justify-center gap-2 z-20">
                    {/* Phase: Odd/Even Toss Call */}
                    {match.phase === 'toss_call' && (
                      <div className="w-full max-w-xl mx-auto flex flex-col items-center gap-2">
                        <div
                          className="text-xl font-black uppercase tracking-wider text-[#F5B942]"
                          style={{ fontFamily: THEME.displayFont }}
                        >
                          Coin-Free Hand Toss · Call Odd or Even
                        </div>
                        <div className="w-full grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => handleCallToss('odd')}
                            className="min-h-[54px] rounded-xl bg-[#00D4FF] hover:bg-cyan-300 text-[#07090F] font-black text-lg uppercase tracking-wider shadow-lg"
                            style={{ fontFamily: THEME.displayFont }}
                          >
                            CALL ODD
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCallToss('even')}
                            className="min-h-[54px] rounded-xl bg-[#F5B942] hover:bg-amber-300 text-[#07090F] font-black text-lg uppercase tracking-wider shadow-lg"
                            style={{ fontFamily: THEME.displayFont }}
                          >
                            CALL EVEN
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Phase: Toss Winner Chooses Bat or Bowl */}
                    {match.phase === 'toss_result' && (
                      <div className="w-full max-w-xl mx-auto flex flex-col items-center gap-2">
                        {match.tossWinner === 'player' ? (
                          <>
                            <div
                              className="text-lg font-black uppercase tracking-wider text-[#22C55E]"
                              style={{ fontFamily: THEME.displayFont }}
                            >
                              You Won The Toss! Choose Your Side
                            </div>
                            <div className="w-full grid grid-cols-2 gap-2.5">
                              <button
                                type="button"
                                onClick={() => beginInnings(1, 'bat')}
                                className="min-h-[54px] rounded-xl bg-[#22C55E] hover:bg-emerald-400 text-[#07090F] font-black text-lg uppercase tracking-wider"
                                style={{ fontFamily: THEME.displayFont }}
                              >
                                BAT FIRST
                              </button>
                              <button
                                type="button"
                                onClick={() => beginInnings(1, 'bowl')}
                                className="min-h-[54px] rounded-xl bg-[#00D4FF] hover:bg-cyan-300 text-[#07090F] font-black text-lg uppercase tracking-wider"
                                style={{ fontFamily: THEME.displayFont }}
                              >
                                BOWL FIRST
                              </button>
                            </div>
                          </>
                        ) : (
                          <div className="text-sm font-bold text-[#F5B942] py-3">
                            Setting field for Innings 1...
                          </div>
                        )}
                      </div>
                    )}

                    {/* Phase: Innings Break */}
                    {match.phase === 'innings_break' && match.innings1 && (
                      <div className="w-full max-w-xl mx-auto flex flex-col items-center gap-2 text-center">
                        <div
                          className="text-2xl font-black uppercase tracking-wider text-[#F5B942]"
                          style={{ fontFamily: THEME.displayFont }}
                        >
                          Innings Break · Target {match.target}
                        </div>
                        <p className="text-xs text-slate-300">
                          {match.innings1.battingSide === 'player'
                            ? `You posted ${match.innings1.runs}/${match.innings1.wickets}. Time to defend with the ball!`
                            : `${currentRival.name} posted ${match.innings1.runs}/${match.innings1.wickets}. Chase ${match.target} to win!`}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            beginInnings(
                              2,
                              match.innings1?.battingSide === 'player'
                                ? 'bowl'
                                : 'bat',
                              match.innings1
                            )
                          }
                          className="w-full max-w-xs min-h-[52px] rounded-xl bg-[#22C55E] hover:bg-emerald-400 text-[#07090F] font-black text-lg uppercase tracking-wider"
                          style={{ fontFamily: THEME.displayFont }}
                        >
                          START INNINGS 2 CHASE
                        </button>
                      </div>
                    )}

                    {/* Phase: 1-6 Finger Selector Pads (Toss Pick & Ball Delivery) */}
                    {(match.phase === 'toss_pick' ||
                      match.phase === 'toss_shaking' ||
                      match.phase === 'ball_pick' ||
                      match.phase === 'ball_shaking' ||
                      match.phase === 'ball_reveal') && (
                      <div className="w-full max-w-2xl mx-auto flex flex-col gap-1.5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 px-1">
                          <span>
                            {match.phase === 'toss_pick'
                              ? `Toss (${match.tossCall?.toUpperCase()}) · Pick 1–6 fingers`
                              : currentInnings?.battingSide === 'player'
                                ? 'You are BATTING · Tap 1–6 to score (6 = 👍)'
                                : 'You are BOWLING · Match CPU to take a wicket'}
                          </span>
                          {!isMobile && (
                            <span className="text-[#00D4FF]">Keys 1–6</span>
                          )}
                        </div>
                        <div className="grid grid-cols-6 [@media(max-height:450px)]:grid-cols-3 gap-2">
                          {[1, 2, 3, 4, 5, 6].map((num) => {
                            const disabled = !isPickingFingers;
                            const isSix = num === 6;
                            return (
                              <button
                                key={num}
                                type="button"
                                disabled={disabled}
                                aria-label={
                                  isSix ? '6 fingers thumbs up' : `${num} fingers`
                                }
                                onClick={() => {
                                  if (match.phase === 'toss_pick') {
                                    handleTossFingerPick(num);
                                  } else if (match.phase === 'ball_pick') {
                                    handleBallFingerPick(num);
                                  }
                                }}
                                className={`min-h-[54px] min-w-[48px] rounded-xl border-2 font-black flex flex-col items-center justify-center transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-[#00D4FF] ${
                                  disabled
                                    ? 'bg-slate-900/70 border-slate-800 text-slate-600 cursor-not-allowed'
                                    : isSix
                                      ? 'bg-gradient-to-b from-[#F5B942] to-amber-500 border-amber-200 text-[#07090F] shadow-lg shadow-amber-950/50 hover:brightness-110'
                                      : num === 4
                                        ? 'bg-gradient-to-b from-[#00D4FF] to-sky-500 border-cyan-200 text-[#07090F] shadow-lg shadow-cyan-950/40 hover:brightness-110'
                                        : 'bg-[#0F1624] hover:bg-[#17243B] border-[#00D4FF]/55 text-white shadow-md'
                                }`}
                              >
                                <span
                                  className="text-2xl sm:text-3xl leading-none"
                                  style={{ fontFamily: THEME.displayFont }}
                                >
                                  {num}
                                </span>
                                <span className="text-[9px] font-extrabold uppercase tracking-wider opacity-85">
                                  {isSix ? 'THUMB' : num === 4 ? 'FOUR' : 'RUN'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* VIEW 3: TEAM MANAGER, CREATE TEAM & JOIN TEAM */}
          {activeTab === 'team' && (
            <div className="relative z-10 flex-1 min-h-0 overflow-y-auto touch-auto">
              <TeamManagerView
                activeSubTab={teamSubTab}
                onChangeSubTab={setTeamSubTab}
                account={activeAccount}
                activeTeam={activeTeamRecord}
                allTeams={allTeams}
                onUpdateTeam={handleUpdateActiveTeam}
                onCreateTeam={handleCreateTeam}
                onJoinTeam={handleJoinTeam}
                onLeaveTeam={handleLeaveTeam}
                onNotify={showToast}
              />
            </div>
          )}

          {/* VIEW 4: HAND SKIN SHOP & MY SKINS */}
          {activeTab === 'shop' && (
            <div className="relative z-10 flex-1 min-h-0 overflow-y-auto touch-auto">
              <HandShopView
                activeSubTab={shopSubTab}
                onChangeSubTab={setShopSubTab}
                account={activeAccount}
                initialSkinId={shopHighlightSkinId}
                onConfirmBuySkin={handleConfirmBuySkin}
                onEquipSkin={handleEquipSkin}
                onWatchAd={handleHeaderWatchAd}
                adsLeftToday={adsLeftToday}
                maxDailyAds={maxDailyAds}
              />
            </div>
          )}

          {/* VIEW 5: DEDICATED TOURNAMENTS VIEW */}
          {activeTab === 'tournaments' && (
            <div className="relative z-10 flex-1 min-h-0 overflow-y-auto touch-auto">
              <TournamentsView
                account={activeAccount}
                onPlayRound={handlePlayTournamentRound}
                onStartFreshCup={handleStartFreshCup}
              />
            </div>
          )}

          {/* VIEW 6: DEDICATED RANKINGS VIEW */}
          {activeTab === 'rankings' && (
            <div className="relative z-10 flex-1 min-h-0 overflow-y-auto touch-auto">
              <RankingsView
                account={activeAccount}
                allTeams={allTeams}
                onChallengeRival={handleChallengeRival}
              />
            </div>
          )}

          {/* VIEW 7: PROFILE, MY SKINS & ACCOUNT SETTINGS */}
          {activeTab === 'profile' && (
            <div className="relative z-10 flex-1 min-h-0 overflow-y-auto touch-auto">
              <ProfileView
                activeSubTab={profileSubTab}
                onChangeSubTab={setProfileSubTab}
                account={activeAccount}
                existingAccounts={Object.values(store.accounts)}
                rememberLogin={store.rememberLogin}
                sfxMuted={sfxMuted}
                isMusicMuted={isMusicMuted}
                onToggleSfx={handleToggleSfx}
                onToggleMusic={handleToggleMusic}
                onToggleRememberLogin={handleToggleRememberLogin}
                onUpdateDisplayName={(displayName) => {
                  updateActiveAccount((acc) => ({ ...acc, displayName }));
                  showToast('Display name saved!');
                }}
                onUpgradeGuest={handleUpgradeGuest}
                onChangePasscode={handleChangePasscode}
                onToggleSetting={(key) => {
                  gameAudio.playCrispClick();
                  updateActiveAccount((acc) => ({
                    ...acc,
                    settings: { ...acc.settings, [key]: !acc.settings[key] },
                  }));
                }}
                onEquipSkin={handleEquipSkin}
                onOpenShop={() => {
                  setShopSubTab('store');
                  setActiveTab('shop');
                }}
                onOpenTournaments={() => setActiveTab('tournaments')}
                onOpenRankings={() => setActiveTab('rankings')}
                onSwitchToAuth={() => setAuthModalOpen(true)}
                onLogout={handleLogout}
                onWatchAd={handleHeaderWatchAd}
                adsLeftToday={adsLeftToday}
                maxDailyAds={maxDailyAds}
                onNotify={showToast}
                cloudSyncStatus={cloudSyncStatus}
                cloudPlayerId={cloudPlayerId}
                onSyncCloudNow={() => {
                  const snap = buildCloudProfileSnapshot(
                    activeAccountRef.current
                  );
                  void upsertCloudProfile(snap).then((status) => {
                    setCloudSyncStatus(status);
                    showToast(
                      status === 'CLOUD_SYNCED'
                        ? 'Cloud profile synced with Supabase!'
                        : 'Offline — saved locally to browser storage.'
                    );
                  });
                }}
              />
            </div>
          )}
        </main>

        {/* ================================================================== */}
        {/* MOBILE 5-TAB BOTTOM NAVIGATION BAR (< 768px)                       */}
        {/* ================================================================== */}
        {!isLiveMatch && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden [@media(max-height:450px)]:hidden w-full bg-[#0A0E17]/95 backdrop-blur-xl border-t border-white/[0.08] grid grid-cols-5 gap-1 px-1.5 py-1.5 shrink-0 z-20"
            style={{
              paddingBottom: 'max(6px, env(safe-area-inset-bottom, 6px))',
            }}
          >
            {(
              [
                {
                  id: 'dashboard' as const,
                  label: 'Home',
                  icon: Home,
                  isActive: activeTab === 'dashboard',
                },
                {
                  id: 'play' as const,
                  label: 'Arena',
                  icon: Gamepad,
                  isActive: activeTab === 'play',
                },
                {
                  id: 'shop' as const,
                  label: 'Skins',
                  icon: Package,
                  isActive: activeTab === 'shop',
                },
                {
                  id: 'team' as const,
                  label: 'Team',
                  icon: Shield,
                  isActive: activeTab === 'team',
                },
                {
                  id: 'profile' as const,
                  label: 'Profile',
                  icon: User,
                  isActive:
                    activeTab === 'profile' ||
                    activeTab === 'tournaments' ||
                    activeTab === 'rankings',
                },
              ] as const
            ).map((nav) => {
              const Icon = nav.icon;
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setNotificationsOpen(false);
                    setActiveTab(nav.id);
                  }}
                  className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-extrabold transition-colors ${
                    nav.isActive
                      ? 'bg-[#00D4FF]/15 text-[#00D4FF] border border-[#00D4FF]/50'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  <Icon size={17} />
                  <span>{nav.label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>

      {/* ==================================================================== */}
      {/* START OVERLAY (Dark Esports Glass, Short-landscape safe)             */}
      {/* ==================================================================== */}
      {gameState.status === 'START' && !autoStartPending && assetsReady && (
        <MenuOverlay
          tone="neutral"
          zIndex={40}
          autoFocus={!bootIntroActive}
          backdropClassName="bg-[#07090F]/92 backdrop-blur-md"
        >
          <div className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-[#0F1624]/95 backdrop-blur-xl border border-[#00D4FF]/45 rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-2xl text-center">
            <div className="[@media(max-height:450px)]:hidden flex items-center gap-2 px-3 py-1 rounded-full bg-[#F5B942]/15 border border-[#F5B942]/50 text-[#F5B942] text-xs font-extrabold uppercase tracking-widest">
              <IconGtnMark size={16} />
              Hand Cricket · Floodlight Series
            </div>

            <h1
              className="text-3xl sm:text-4xl [@media(max-height:450px)]:text-2xl font-black uppercase tracking-wider text-[#F5B942] leading-tight"
              style={{ fontFamily: THEME.displayFont }}
            >
              HANDZO
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 line-clamp-2">
              Outsmart international city squads under the floodlights. Call the
              toss, throw 1–6 fingers, win knockout cups, and unlock 11 hand
              skins.
            </p>

            {/* Primary CTA placed strictly ABOVE secondary links */}
            <div className="w-full grid grid-cols-1 [@media(max-height:450px)]:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  gameAudio.playConfirmSelect();
                  initGame();
                }}
                autoFocus
                data-testid="start-button"
                className="w-full min-h-[48px] px-4 py-2.5 [@media(max-height:450px)]:py-2 rounded-xl bg-gradient-to-r from-[#00D4FF] to-[#F5B942] hover:brightness-110 text-[#07090F] font-black text-base sm:text-lg [@media(max-height:450px)]:text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg"
              >
                <Play size={20} />
                PLAY NOW
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setAuthModalOpen(true);
                }}
                className="w-full min-h-[48px] px-4 py-2.5 [@media(max-height:450px)]:py-2 rounded-xl bg-[#07090F] hover:bg-white/[0.08] border border-white/[0.15] text-white font-extrabold text-sm uppercase tracking-wide flex items-center justify-center gap-2"
              >
                <User size={16} />
                LOGIN / REGISTER
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                setIsHowToPlayOpen(true);
              }}
              className="w-full min-h-[48px] px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.10] text-[#00D4FF] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5"
            >
              <HelpCircle size={15} />
              How To Play
            </button>
          </div>
        </MenuOverlay>
      )}

      {/* ==================================================================== */}
      {/* GAME MENU / PAUSE OVERLAY (1 full-width Resume + 2-col grid <= 4 rows) */}
      {/* ==================================================================== */}
      {(isGameMenuOpen || gameState.status === 'PAUSED') && (
        <MenuOverlay
          tone="neutral"
          zIndex={45}
          backdropClassName="bg-black/85 backdrop-blur-sm"
        >
          <div className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-[#0F1624]/95 backdrop-blur-xl border border-white/[0.12] rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-2xl">
            <h2
              className="text-3xl sm:text-4xl [@media(max-height:450px)]:text-2xl font-black uppercase tracking-wider text-[#F5B942] leading-tight"
              style={{ fontFamily: THEME.displayFont }}
            >
              GAME MENU
            </h2>

            {/* ONLY Resume is full-width */}
            <button
              type="button"
              autoFocus
              onClick={() => {
                gameAudio.playCrispClick();
                setIsGameMenuOpen(false);
                if (gameState.status === 'PAUSED') {
                  setGameState((prev) => ({ ...prev, status: 'PLAYING' }));
                }
              }}
              className="w-full min-h-[48px] px-4 py-2.5 [@media(max-height:450px)]:py-2 rounded-xl bg-[#00D4FF] hover:bg-cyan-300 text-[#07090F] font-black text-base sm:text-lg [@media(max-height:450px)]:text-sm uppercase tracking-wider flex items-center justify-center gap-2"
            >
              <Play size={18} />
              RESUME
            </button>

            {/* ALL secondary buttons in a compact 2-col grid (3 rows + 1 Resume = 4 rows) */}
            <div className="w-full grid grid-cols-2 gap-2 [@media(max-height:450px)]:gap-1.5">
              <button
                type="button"
                onClick={() => {
                  gameAudio.playConfirmSelect();
                  setIsGameMenuOpen(false);
                  if (match.phase !== 'setup') {
                    startNewMatch(
                      match.formatId,
                      match.difficultyId,
                      match.rivalId
                    );
                  } else {
                    startRun(
                      gameStateRef.current.level,
                      levelStartScoreRef.current
                    );
                  }
                }}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-[#07090F] hover:bg-white/[0.08] border border-white/[0.12] text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5"
              >
                <RotateCw size={15} />
                Try Level Again
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsHowToPlayOpen(true);
                }}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-[#07090F] hover:bg-white/[0.08] border border-white/[0.12] text-[#00D4FF] font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5"
              >
                <HelpCircle size={15} />
                How to Play
              </button>

              <button
                type="button"
                onClick={handleToggleSfx}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-[#07090F] hover:bg-white/[0.08] border border-white/[0.12] text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5"
              >
                {sfxMuted ? (
                  <VolumeX size={15} className="text-[#EF4444]" />
                ) : (
                  <Volume2 size={15} className="text-[#22C55E]" />
                )}
                SFX: {sfxMuted ? 'Off' : 'On'}
              </button>

              <button
                type="button"
                onClick={handleToggleMusic}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-[#07090F] hover:bg-white/[0.08] border border-white/[0.12] text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5"
              >
                {isMusicMuted ? (
                  <VolumeX size={15} className="text-[#EF4444]" />
                ) : (
                  <Volume2 size={15} className="text-[#22C55E]" />
                )}
                Music: {isMusicMuted ? 'Off' : 'On'}
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setAssistOn((v) => !v);
                }}
                className={`min-h-[48px] px-3 py-2 rounded-xl border font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 ${
                  assistOn
                    ? 'bg-[#22C55E]/20 border-[#22C55E] text-[#22C55E]'
                    : 'bg-[#07090F] hover:bg-white/[0.08] border-white/[0.12] text-slate-200'
                }`}
              >
                <Sparkles size={15} />
                Assist: {assistOn ? 'On' : 'Off'}
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  clearAllMatchTimers();
                  setIsGameMenuOpen(false);
                  setIsHowToPlayOpen(false);
                  resetToMatchSetup();
                  setGameState((prev) => ({ ...prev, status: 'START' }));
                }}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-rose-950/80 hover:bg-rose-900/80 border border-[#EF4444]/60 text-rose-200 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5"
              >
                <X size={15} />
                Quit to Menu
              </button>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* ==================================================================== */}
      {/* HOW TO PLAY OVERLAY (zIndex=55, heavily dimmed above Game Menu)      */}
      {/* ==================================================================== */}
      {isHowToPlayOpen && (
        <MenuOverlay
          tone="neutral"
          zIndex={55}
          backdropClassName="bg-black/90 backdrop-blur-sm"
        >
          <div className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-stretch bg-[#0F1624]/95 backdrop-blur-xl border border-[#00D4FF]/60 rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <h2
                className="text-3xl [@media(max-height:450px)]:text-2xl font-black uppercase tracking-wider text-[#00D4FF] leading-none"
                style={{ fontFamily: THEME.displayFont }}
              >
                HOW TO PLAY
              </h2>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsHowToPlayOpen(false);
                }}
                aria-label="Close How to Play"
                className="min-w-[44px] min-h-[44px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white flex items-center justify-center"
              >
                <X size={18} />
              </button>
            </div>

            <div className="rounded-xl bg-[#07090F] border border-white/[0.08] p-3 flex flex-col gap-2 text-xs sm:text-sm text-slate-200">
              <p>
                <strong className="text-[#F5B942]">1. Odd/Even Toss:</strong>{' '}
                Call Odd or Even, then throw 1–6 fingers. If the combined sum
                matches your call, choose to Bat or Bowl first!
              </p>
              <p>
                <strong className="text-[#22C55E]">2. Batting:</strong> Tap
                1–6 (or press keys 1–6; <strong>6 = Thumbs Up 👍</strong>). If
                your pick differs from the rival bowler, you score those runs.
                If both hands match, you&apos;re{' '}
                <strong className="text-[#EF4444]">OUT!</strong>
              </p>
              <p>
                <strong className="text-[#00D4FF]">3. Bowling &amp; Chase:</strong>{' '}
                Match the rival&apos;s number to claim a{' '}
                <strong className="text-[#22C55E]">WICKET!</strong> After
                Innings 1, sides swap and the chaser pursues Target = Innings 1
                Runs + 1.
              </p>
              <p>
                <strong className="text-[#F5B942]">
                  4. Knockout Cups, Squads &amp; Skins:
                </strong>{' '}
                Earn XP, Gold &amp; Silver Coins every match to level up your
                Rank, win the 3-round Floodlight Cup, and unlock all hand skins!
              </p>
            </div>

            <button
              type="button"
              autoFocus
              onClick={() => {
                gameAudio.playCrispClick();
                setIsHowToPlayOpen(false);
              }}
              className="w-full min-h-[48px] rounded-xl bg-[#00D4FF] hover:bg-cyan-300 text-[#07090F] font-black text-base uppercase tracking-wider"
            >
              CLOSE
            </button>
          </div>
        </MenuOverlay>
      )}

      {/* ==================================================================== */}
      {/* MATCH SUMMARY OVERLAY (VICTORY / GAME_OVER + DOUBLE COINS AD)        */}
      {/* ==================================================================== */}
      {(gameState.status === 'VICTORY' || gameState.status === 'GAME_OVER') && (
        <MenuOverlay
          tone={gameState.status === 'VICTORY' ? 'victory' : 'danger'}
          zIndex={42}
          backdropClassName={
            gameState.status === 'VICTORY'
              ? 'bg-emerald-950/88 backdrop-blur-md'
              : 'bg-black/90 backdrop-blur-md'
          }
        >
          <div className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-[#0F1624]/95 backdrop-blur-xl border-2 border-[#F5B942]/70 rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-2xl text-center">
            <div className="[@media(max-height:450px)]:hidden flex items-center gap-2 text-[#F5B942]">
              <Trophy size={24} />
              <span className="text-xs font-extrabold uppercase tracking-widest">
                {match.isTournamentMatch ? 'Floodlight Cup · ' : ''}
                {currentFormat.name} · {currentDifficulty.name} (
                {currentDifficulty.coinMultiplier}x)
              </span>
            </div>

            <h2
              className={`text-3xl sm:text-4xl [@media(max-height:450px)]:text-2xl font-black uppercase tracking-wider leading-tight ${
                match.result === 'win'
                  ? 'text-[#22C55E]'
                  : match.result === 'tie'
                    ? 'text-[#F5B942]'
                    : 'text-[#EF4444]'
              }`}
              style={{ fontFamily: THEME.displayFont }}
            >
              {match.resultHeadline ||
                (gameState.status === 'VICTORY' ? 'VICTORY!' : 'MATCH OVER')}
            </h2>

            <p className="text-xs sm:text-sm text-slate-200">
              {match.resultDetail || `Total Score: ${gameState.score}`}
            </p>

            {/* Two-Innings Broadcast Recap */}
            {match.innings1 && match.currentInnings && (
              <div className="w-full grid grid-cols-2 gap-2 text-left">
                {[match.innings1, match.currentInnings].map((inn, idx) => {
                  const isPlayer = inn.battingSide === 'player';
                  return (
                    <div
                      key={idx}
                      className="rounded-xl bg-[#07090F] border border-white/[0.08] p-2.5"
                    >
                      <div className="text-[10px] font-bold uppercase text-slate-400">
                        Innings {idx + 1} ·{' '}
                        {isPlayer ? activeAccount.team.tag : currentRival.tag}
                      </div>
                      <div
                        className="text-2xl font-black text-[#F5B942] leading-tight"
                        style={{ fontFamily: THEME.displayFont }}
                      >
                        {inn.runs}/{inn.wickets}{' '}
                        <span className="text-xs text-slate-400 font-bold">
                          ({formatOvers(inn.balls)})
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Coin Reward & Double Coins Watch Ad */}
            <div className="w-full rounded-xl bg-[#F5B942]/15 border border-[#F5B942]/50 p-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="text-left">
                <div className="text-[10px] uppercase tracking-wider text-[#F5B942] font-bold">
                  Match Coin Payout + XP
                </div>
                <div
                  className="text-xl sm:text-2xl font-black text-[#F5B942] leading-none"
                  style={{ fontFamily: THEME.displayFont }}
                >
                  +
                  {match.doubledCoinsClaimed
                    ? match.baseCoinsEarned * 2
                    : match.baseCoinsEarned}{' '}
                  GOLD ·{' '}
                  <span className="text-slate-200">
                    +
                    {match.doubledCoinsClaimed
                      ? match.baseSilverEarned * 2
                      : match.baseSilverEarned}{' '}
                    SILVER
                  </span>
                </div>
              </div>

              {!match.doubledCoinsClaimed && match.baseCoinsEarned > 0 ? (
                <button
                  type="button"
                  onClick={handleDoubleMatchCoins}
                  className="min-h-[48px] px-3.5 rounded-xl bg-[#F5B942] hover:bg-amber-300 text-[#07090F] font-black text-xs uppercase tracking-wide flex items-center gap-1.5"
                >
                  <Sparkles size={15} />
                  Double Coins · Watch Ad
                </button>
              ) : (
                <span className="px-2.5 py-1 rounded-lg bg-[#22C55E]/20 border border-[#22C55E]/60 text-[#22C55E] text-xs font-extrabold">
                  2x DOUBLED!
                </span>
              )}
            </div>

            {/* Primary Actions */}
            <div className="w-full grid grid-cols-1 [@media(max-height:450px)]:grid-cols-2 gap-2">
              <button
                type="button"
                autoFocus
                data-testid="start-button"
                onClick={() => {
                  if (gameState.status === 'VICTORY') {
                    resetGame();
                  } else {
                    initGame();
                  }
                  if (
                    match.isTournamentMatch &&
                    activeAccountRef.current.tournament.status === 'active'
                  ) {
                    handlePlayTournamentRound();
                  } else {
                    startNewMatch(
                      match.formatId,
                      match.difficultyId,
                      match.rivalId,
                      true
                    );
                  }
                }}
                className="w-full min-h-[48px] px-4 py-2 rounded-xl bg-[#00D4FF] hover:bg-cyan-300 text-[#07090F] font-black text-base uppercase tracking-wider flex items-center justify-center gap-2"
              >
                <RotateCw size={18} />
                {match.isTournamentMatch &&
                activeAccount.tournament.status === 'active'
                  ? 'NEXT CUP ROUND'
                  : 'PLAY AGAIN'}
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  resetToMatchSetup();
                  setActiveTab(
                    match.isTournamentMatch ? 'tournaments' : 'dashboard'
                  );
                  setGameState((prev) => ({ ...prev, status: 'PLAYING' }));
                }}
                className="w-full min-h-[48px] px-4 py-2 rounded-xl bg-[#07090F] hover:bg-white/[0.08] border border-white/[0.15] text-white font-extrabold text-sm uppercase tracking-wide"
              >
                {match.isTournamentMatch ? 'VIEW BRACKET' : 'DASHBOARD'}
              </button>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* DASHBOARD BENTO SKIN PURCHASE CONFIRMATION MODAL */}
      {dashboardBuySkin && (
        <SkinPurchaseModal
          skin={dashboardBuySkin}
          account={activeAccount}
          previewPose={6}
          adsLeftToday={adsLeftToday}
          onClose={() => setDashboardBuySkin(null)}
          onConfirmBuySkin={handleConfirmBuySkin}
          onWatchAd={handleHeaderWatchAd}
        />
      )}

      {/* LOCAL AUTH MODAL (Login / Register / Guest) */}
      {authModalOpen && (
        <AuthModal
          existingAccounts={Object.values(store.accounts)}
          defaultRememberLogin={store.rememberLogin}
          onLogin={handleLogin}
          onRegister={handleRegister}
          onGuest={handlePlayAsGuest}
          onClose={() => setAuthModalOpen(false)}
        />
      )}

      {/* REWARDED AD SPONSOR BREAK MODAL */}
      {rewardedAdState?.open && (
        <RewardedAdModal
          reason={rewardedAdState.reason}
          secondsLeft={rewardedAdState.secondsLeft}
          totalSeconds={rewardedAdState.totalSeconds}
          onCancel={() => closeRewardedAd(false)}
          onClaim={() => closeRewardedAd(true)}
        />
      )}

      {/* MANDATORY TWO-STAGE BOOT INTRO OVERLAY (LEVEQ TECHNOLOGY -> VYROX GAMING) */}
      {bootIntroActive && (
        <BootIntro
          soundEnabled={!sfxMuted}
          reducedMotion={activeAccount.settings.reducedMotion}
          onComplete={() => setBootIntroActive(false)}
        />
      )}
    </div>
  );
}
