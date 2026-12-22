import { SpriteActionConfig } from './SpriteRenderer';
import { SpriteConfig } from './utils/helper';

/**
 * Configuration for HANDZO.
 */
export const CONFIG = {
  // Core game initialization values
  title: {
    value: 'HANDZO',
    type: 'string',
    label: 'Game Title',
    group: 'GAME',
  },
  playerSprite: {
    value: undefined as SpriteConfig | undefined,
    type: 'sprite',
    label: 'Player Sprite',
    group: 'Visuals',
  },
  baseCanvasWidth: {
    value: 1376,
    type: 'number',
    label: 'Base Canvas Width',
    group: 'GAME',
  },
  baseCanvasHeight: {
    value: 768,
    type: 'number',
    label: 'Base Canvas Height',
    group: 'GAME',
  },

  // System Constants for the loop
  targetFPS: {
    value: 60,
    type: 'number',
    label: 'Target FPS',
    group: 'SYSTEM',
  },
  stepMs: {
    value: 1000 / 60,
    type: 'number',
    label: 'Step MS',
    group: 'SYSTEM',
  },
  maxSubSteps: {
    value: 5,
    type: 'number',
    label: 'Max Sub Steps',
    group: 'SYSTEM',
  },

  // Thematic elements enforcing the dark esports floodlight aesthetic
  backgroundColor: {
    value: '#07090F',
    type: 'color',
    label: 'Background Color',
    group: 'THEME',
  },
  primaryColor: {
    value: '#00D4FF',
    type: 'color',
    label: 'Primary Color',
    group: 'THEME',
  },
  fontFamily: {
    value: "'Big Shoulders Display', 'Figtree', sans-serif",
    type: 'string',
    label: 'Font Family',
    group: 'THEME',
  },

  // Standard audio levels
  defaultMusicVolume: {
    value: 0.35,
    type: 'number',
    label: 'Default Music Volume',
    group: 'AUDIO',
  },
  defaultSfxVolume: {
    value: 0.65,
    type: 'number',
    label: 'Default SFX Volume',
    group: 'AUDIO',
  },

  // Rules & Progression (tunable in real time)
  startingCoins: {
    value: 100,
    type: 'number',
    label: 'Starting Gold Coins',
    group: 'Rules',
  },
  startingSilverCoins: {
    value: 150,
    type: 'number',
    label: 'Starting Silver Coins',
    group: 'Rules',
  },
  winCoinReward: {
    value: 60,
    type: 'number',
    label: 'Win Base Gold Coins',
    group: 'Rules',
  },
  winSilverReward: {
    value: 90,
    type: 'number',
    label: 'Win Base Silver Coins',
    group: 'Rules',
  },
  tieCoinReward: {
    value: 30,
    type: 'number',
    label: 'Tie Base Gold Coins',
    group: 'Rules',
  },
  tieSilverReward: {
    value: 45,
    type: 'number',
    label: 'Tie Base Silver Coins',
    group: 'Rules',
  },
  lossCoinReward: {
    value: 15,
    type: 'number',
    label: 'Loss Base Gold Coins',
    group: 'Rules',
  },
  lossSilverReward: {
    value: 25,
    type: 'number',
    label: 'Loss Base Silver Coins',
    group: 'Rules',
  },
  watchAdCoins: {
    value: 40,
    type: 'number',
    label: 'Sponsor Break Gold Coins',
    group: 'Rules',
  },
  watchAdSilverCoins: {
    value: 60,
    type: 'number',
    label: 'Sponsor Break Silver Coins',
    group: 'Rules',
  },
  maxDailyAds: {
    value: 5,
    type: 'number',
    label: 'Daily Sponsor Breaks',
    group: 'Rules',
  },
  shakeDurationMs: {
    value: 900,
    type: 'number',
    label: 'Shake Cadence (ms)',
    group: 'Rules',
  },
  fastShakeDurationMs: {
    value: 330,
    type: 'number',
    label: 'Fast Shake (ms)',
    group: 'Rules',
  },
  adCountdownSeconds: {
    value: 5,
    type: 'number',
    label: 'Sponsor Timer (s)',
    group: 'Rules',
  },
  assistAiMercy: {
    value: 0.25,
    type: 'number',
    label: 'Assist AI Mercy',
    group: 'CONTROLS',
  },
  victoryBonusPoints: {
    value: 25,
    type: 'number',
    label: 'Victory Bonus Score',
    group: 'Rules',
  },

  // Asset dimensions & aspect ratios from read_assets_metadata
  assetStadiumBgAspectRatio: {
    value: 1376 / 768,
    type: 'number',
    label: 'Stadium Pitch Aspect Ratio',
    group: 'ASSETS',
  },
  assetStadiumBgWidth: {
    value: 1376,
    type: 'number',
    label: 'Stadium Pitch Width',
    group: 'ASSETS',
  },
  assetStadiumBgHeight: {
    value: 768,
    type: 'number',
    label: 'Stadium Pitch Height',
    group: 'ASSETS',
  },

  assetGoldCoinAspectRatio: {
    value: 1.017,
    type: 'number',
    label: 'Gold Coin Aspect Ratio',
    group: 'ASSETS',
  },
  assetGoldCoinWidth: {
    value: 86,
    type: 'number',
    label: 'Gold Coin Draw Width',
    group: 'ASSETS',
  },
  assetGoldCoinHeight: {
    value: 85,
    type: 'number',
    label: 'Gold Coin Draw Height',
    group: 'ASSETS',
  },

  assetCricketBallAspectRatio: {
    value: 1.019,
    type: 'number',
    label: 'Cricket Ball Aspect Ratio',
    group: 'ASSETS',
  },
  assetCricketBallWidth: {
    value: 112,
    type: 'number',
    label: 'Cricket Ball Draw Width',
    group: 'ASSETS',
  },
  assetCricketBallHeight: {
    value: 110,
    type: 'number',
    label: 'Cricket Ball Draw Height',
    group: 'ASSETS',
  },

  assetTrophyAspectRatio: {
    value: 1.026,
    type: 'number',
    label: 'Championship Trophy Aspect Ratio',
    group: 'ASSETS',
  },
  assetTrophyWidth: {
    value: 144,
    type: 'number',
    label: 'Championship Trophy Draw Width',
    group: 'ASSETS',
  },
  assetTrophyHeight: {
    value: 140,
    type: 'number',
    label: 'Championship Trophy Draw Height',
    group: 'ASSETS',
  },

  assetStumpBailAspectRatio: {
    value: 0.846,
    type: 'number',
    label: 'Stump Bail Aspect Ratio',
    group: 'ASSETS',
  },
  assetStumpBailWidth: {
    value: 118,
    type: 'number',
    label: 'Stump Bail Draw Width',
    group: 'ASSETS',
  },
  assetStumpBailHeight: {
    value: 140,
    type: 'number',
    label: 'Stump Bail Draw Height',
    group: 'ASSETS',
  },

  assetVyroxLogoAspectRatio: {
    value: 630 / 672,
    type: 'number',
    label: 'Vyrox Logo Aspect Ratio',
    group: 'ASSETS',
  },
  assetVyroxLogoWidth: {
    value: 630,
    type: 'number',
    label: 'Vyrox Logo Source Width',
    group: 'ASSETS',
  },
  assetVyroxLogoHeight: {
    value: 672,
    type: 'number',
    label: 'Vyrox Logo Source Height',
    group: 'ASSETS',
  },

  assetLeveqLogoAspectRatio: {
    value: 504 / 594,
    type: 'number',
    label: 'Leveq Logo Aspect Ratio',
    group: 'ASSETS',
  },
  assetLeveqLogoWidth: {
    value: 504,
    type: 'number',
    label: 'Leveq Logo Source Width',
    group: 'ASSETS',
  },
  assetLeveqLogoHeight: {
    value: 594,
    type: 'number',
    label: 'Leveq Logo Source Height',
    group: 'ASSETS',
  },
};

// Merge customized config values if present (injected by Playground)
const { playgroundConfig } = globalThis as {
  playgroundConfig?: Record<string, unknown>;
};
if (playgroundConfig) {
  for (const [key, value] of Object.entries(playgroundConfig)) {
    if (key in CONFIG) {
      Object.assign(CONFIG[key as keyof typeof CONFIG], { value });
    }
  }
}

export type ConfigKey = keyof typeof CONFIG;

export function getConfig<K extends ConfigKey>(
  key: K
): (typeof CONFIG)[K]['value'] {
  return CONFIG[key].value;
}

export const PRESETS = {};

export const THEME = {
  bgDeep: '#07090F',
  panelGlass: 'rgba(15, 22, 36, 0.72)',
  panelNavy: '#0F1624',
  panelBorder: 'rgba(255, 255, 255, 0.08)',
  gold: '#F5B942',
  amber: '#F5B942',
  amberBright: '#FCD34D',
  electricBlue: '#00D4FF',
  azure: '#00D4FF',
  azureBright: '#67E8F9',
  crimson: '#EF4444',
  emerald: '#22C55E',
  textPrimary: '#F8FAFC',
  textMuted: '#94A3B8',
  displayFont: "'Big Shoulders Display', sans-serif",
  bodyFont: "'Figtree', sans-serif",
} as const;

export const BACKGROUND_MUSIC_PATH = 'assets/audio/bgm_night_match.mp3';

export const ASSETS_MANIFEST: Record<string, string> = {
  stadium_pitch_bg: 'assets/images/stadium_pitch_bg.png',
  leveq_logo: 'assets/images/leveq_logo.png',
  vyrox_logo: 'assets/images/vyrox_logo.png',
  gold_coin_token_idle: 'assets/images/gold_coin_token_idle.png',
  gold_coin_token_other: 'assets/images/gold_coin_token_other.png',
  cricket_ball_fx_idle: 'assets/images/cricket_ball_fx_idle.png',
  cricket_ball_fx_other: 'assets/images/cricket_ball_fx_other.png',
  championship_trophy_idle: 'assets/images/championship_trophy_idle.png',
  championship_trophy_other: 'assets/images/championship_trophy_other.png',
  stump_bail_fx_idle: 'assets/images/stump_bail_fx_idle.png',
  stump_bail_fx_other: 'assets/images/stump_bail_fx_other.png',
};

export const SPRITE_CONFIGS: {
  coin: Record<string, SpriteActionConfig>;
  ball: Record<string, SpriteActionConfig>;
  trophy: Record<string, SpriteActionConfig>;
  stumps: Record<string, SpriteActionConfig>;
} = {
  coin: {
    idle: {
      imageUrl: 'assets/images/gold_coin_token_idle.png',
      frameWidth: 512,
      frameHeight: 512,
      totalFrames: 16,
      fps: 8,
      loop: true,
      contentBox: { x: 41, y: 45, width: 431, height: 424 },
      anchor: 'center',
    },
    other: {
      imageUrl: 'assets/images/gold_coin_token_other.png',
      frameWidth: 512,
      frameHeight: 512,
      totalFrames: 16,
      fps: 10,
      loop: true,
      contentBox: { x: 41, y: 45, width: 431, height: 424 },
      anchor: 'center',
    },
  },
  ball: {
    idle: {
      imageUrl: 'assets/images/cricket_ball_fx_idle.png',
      frameWidth: 512,
      frameHeight: 512,
      totalFrames: 16,
      fps: 8,
      loop: true,
      contentBox: { x: 42, y: 46, width: 430, height: 422 },
      anchor: 'center',
    },
    other: {
      imageUrl: 'assets/images/cricket_ball_fx_other.png',
      frameWidth: 512,
      frameHeight: 512,
      totalFrames: 16,
      fps: 12,
      loop: true,
      contentBox: { x: 42, y: 46, width: 430, height: 422 },
      anchor: 'center',
    },
  },
  trophy: {
    idle: {
      imageUrl: 'assets/images/championship_trophy_idle.png',
      frameWidth: 512,
      frameHeight: 512,
      totalFrames: 16,
      fps: 8,
      loop: true,
      contentBox: { x: 60, y: 84, width: 398, height: 388 },
      anchor: 'center',
    },
    other: {
      imageUrl: 'assets/images/championship_trophy_other.png',
      frameWidth: 512,
      frameHeight: 512,
      totalFrames: 16,
      fps: 10,
      loop: true,
      contentBox: { x: 60, y: 84, width: 398, height: 388 },
      anchor: 'center',
    },
  },
  stumps: {
    idle: {
      imageUrl: 'assets/images/stump_bail_fx_idle.png',
      frameWidth: 512,
      frameHeight: 512,
      totalFrames: 16,
      fps: 8,
      loop: true,
      contentBox: { x: 75, y: 44, width: 362, height: 428 },
      anchor: 'center',
    },
    other: {
      imageUrl: 'assets/images/stump_bail_fx_other.png',
      frameWidth: 512,
      frameHeight: 512,
      totalFrames: 16,
      fps: 12,
      loop: true,
      contentBox: { x: 75, y: 44, width: 362, height: 428 },
      anchor: 'center',
    },
  },
};

export type MatchFormatId = 'classic' | 'super_over' | 'blitz_t3';
export type DifficultyId = 'rookie' | 'pro' | 'legend';
export type EmblemId =
  | 'shark'
  | 'lion'
  | 'bolt'
  | 'comet'
  | 'shield'
  | 'wolf'
  | 'crown'
  | 'star';
export type SkinRarity = 'Common' | 'Rare' | 'Epic' | 'Legendary';
export type SkinCurrency = 'gold' | 'silver';

export interface MatchFormatDef {
  id: MatchFormatId;
  name: string;
  shortLabel: string;
  overs: number | null; // null = unlimited
  maxBalls: number | null;
  maxWickets: number;
  description: string;
}

export const MATCH_FORMATS: MatchFormatDef[] = [
  {
    id: 'classic',
    name: 'Classic',
    shortLabel: '1 WKT · ∞ OVR',
    overs: null,
    maxBalls: null,
    maxWickets: 1,
    description: 'Unlimited overs, 1 wicket per side. Pure sudden-death tension.',
  },
  {
    id: 'super_over',
    name: 'Super Over',
    shortLabel: '2 WKT · 1 OVR',
    overs: 1,
    maxBalls: 6,
    maxWickets: 2,
    description: '6 frantic balls, 2 wickets per side. Every delivery counts.',
  },
  {
    id: 'blitz_t3',
    name: 'Blitz T3',
    shortLabel: '3 WKT · 3 OVR',
    overs: 3,
    maxBalls: 18,
    maxWickets: 3,
    description: '18 balls, 3 wickets per side. Full night-match tactical chase.',
  },
];

export interface DifficultyDef {
  id: DifficultyId;
  name: string;
  coinMultiplier: number;
  badgeColor: string;
  description: string;
}

export const DIFFICULTY_TIERS: DifficultyDef[] = [
  {
    id: 'rookie',
    name: 'Rookie',
    coinMultiplier: 1,
    badgeColor: '#22C55E',
    description: 'Uniform random picks. Pure playground hand-cricket instincts.',
  },
  {
    id: 'pro',
    name: 'Pro',
    coinMultiplier: 1.5,
    badgeColor: '#38BDF8',
    description: 'Situational chase awareness with moderate pattern tracking.',
  },
  {
    id: 'legend',
    name: 'Legend',
    coinMultiplier: 2,
    badgeColor: '#F59E0B',
    description:
      'Models your recent & career habits to hunt favorites and evade traps.',
  },
];

export interface RivalTeamDef {
  id: string;
  name: string;
  city: string;
  tag: string;
  color: string;
  accent: string;
  emblem: EmblemId;
  handSkinId: string;
  roster: string[];
}

export const RIVAL_TEAMS: RivalTeamDef[] = [
  {
    id: 'syd',
    name: 'Sydney Sharks',
    city: 'Sydney',
    tag: 'SYD',
    color: '#0EA5E9',
    accent: '#BAE6FD',
    emblem: 'shark',
    handSkinId: 'frostbite',
    roster: [
      'Liam Mercer',
      'Noah Vance',
      'Caleb Brooks',
      'Owen Fraser',
      'Toby Grant',
    ],
  },
  {
    id: 'ldn',
    name: 'London Lions',
    city: 'London',
    tag: 'LDN',
    color: '#EF4444',
    accent: '#FECACA',
    emblem: 'lion',
    handSkinId: 'warm_ivory',
    roster: [
      'Oliver Finch',
      'Arthur Bennett',
      'Callum Ward',
      'George Holloway',
      'Alfie Kent',
    ],
  },
  {
    id: 'chn',
    name: 'Chennai Chargers',
    city: 'Chennai',
    tag: 'CHN',
    color: '#F59E0B',
    accent: '#FDE68A',
    emblem: 'bolt',
    handSkinId: 'golden_tan',
    roster: [
      'Karthik Nair',
      'Vikram Sundar',
      'Rohan Menon',
      'Arjun Krishnan',
      'Siddharth Rao',
    ],
  },
  {
    id: 'cpt',
    name: 'Cape Town Comets',
    city: 'Cape Town',
    tag: 'CPT',
    color: '#8B5CF6',
    accent: '#DDD6FE',
    emblem: 'comet',
    handSkinId: 'neon_pulse',
    roster: [
      'Darius Botha',
      'Kagiso Mokoena',
      'Theo Marais',
      'Sipho Khumalo',
      'Ruan Louw',
    ],
  },
  {
    id: 'kgn',
    name: 'Kingston Knights',
    city: 'Kingston',
    tag: 'KGN',
    color: '#10B981',
    accent: '#A7F3D0',
    emblem: 'shield',
    handSkinId: 'deep_espresso',
    roster: [
      'Devon Gayle',
      'Andre Campbell',
      'Marlon Blake',
      'Kevon Reid',
      'Romario Sterling',
    ],
  },
  {
    id: 'wlg',
    name: 'Wellington Wolves',
    city: 'Wellington',
    tag: 'WLG',
    color: '#EC4899',
    accent: '#FBCFE8',
    emblem: 'wolf',
    handSkinId: 'chrome_bot',
    roster: [
      'Finn Cooper',
      'Hamish Reid',
      'Lachlan Hayes',
      'Mason Kerr',
      'Declan Shaw',
    ],
  },
];

export interface HandSkinDef {
  id: string;
  name: string;
  rarity: SkinRarity;
  price: number;
  currency: SkinCurrency;
  baseColor: string;
  shadeColor: string;
  highlightColor: string;
  outlineColor: string;
  nailColor: string;
  cuffColor: string;
  pattern:
    | 'natural'
    | 'glove'
    | 'floodlight'
    | 'gold'
    | 'neon'
    | 'chrome'
    | 'magma'
    | 'frost'
    | 'obsidian';
  tagline: string;
}

export const HAND_SKINS: HandSkinDef[] = [
  {
    id: 'warm_ivory',
    name: 'Warm Ivory',
    rarity: 'Common',
    price: 0,
    currency: 'silver',
    baseColor: '#F4C7A6',
    shadeColor: '#DDA07B',
    highlightColor: '#FFE1C8',
    outlineColor: '#5B3420',
    nailColor: '#FCE6D8',
    cuffColor: '#38BDF8',
    pattern: 'natural',
    tagline: 'Classic floodlight stadium skin tone.',
  },
  {
    id: 'golden_tan',
    name: 'Golden Tan',
    rarity: 'Common',
    price: 0,
    currency: 'silver',
    baseColor: '#D69968',
    shadeColor: '#AE6F42',
    highlightColor: '#ECB588',
    outlineColor: '#4A2814',
    nailColor: '#E9C3A4',
    cuffColor: '#F59E0B',
    pattern: 'natural',
    tagline: 'Sun-warmed match-day grip.',
  },
  {
    id: 'deep_espresso',
    name: 'Deep Espresso',
    rarity: 'Common',
    price: 0,
    currency: 'silver',
    baseColor: '#7A4930',
    shadeColor: '#542E1B',
    highlightColor: '#9C6648',
    outlineColor: '#2A140A',
    nailColor: '#B58468',
    cuffColor: '#22C55E',
    pattern: 'natural',
    tagline: 'Rich deep tone with crisp contrast.',
  },
  {
    id: 'rubber_glove',
    name: 'Rubber Glove',
    rarity: 'Common',
    price: 120,
    currency: 'silver',
    baseColor: '#E2E8F0',
    shadeColor: '#94A3B8',
    highlightColor: '#FFFFFF',
    outlineColor: '#1E293B',
    nailColor: '#38BDF8',
    cuffColor: '#0284C7',
    pattern: 'glove',
    tagline: 'Padded pro wicket-keeper grip.',
  },
  {
    id: 'floodlight',
    name: 'Floodlight',
    rarity: 'Rare',
    price: 220,
    currency: 'silver',
    baseColor: '#38BDF8',
    shadeColor: '#0369A1',
    highlightColor: '#E0F2FE',
    outlineColor: '#0C4A6E',
    nailColor: '#FFFFFF',
    cuffColor: '#F8FAFC',
    pattern: 'floodlight',
    tagline: 'Radiant stadium halogen aura.',
  },
  {
    id: 'golden_glove',
    name: 'Golden Glove',
    rarity: 'Rare',
    price: 180,
    currency: 'gold',
    baseColor: '#F59E0B',
    shadeColor: '#B45309',
    highlightColor: '#FEF08A',
    outlineColor: '#451A03',
    nailColor: '#FFFBEB',
    cuffColor: '#111C33',
    pattern: 'gold',
    tagline: 'Championship bullion batting glove.',
  },
  {
    id: 'neon_pulse',
    name: 'Neon Pulse',
    rarity: 'Epic',
    price: 340,
    currency: 'silver',
    baseColor: '#1E1B4B',
    shadeColor: '#0F172A',
    highlightColor: '#38BDF8',
    outlineColor: '#22D3EE',
    nailColor: '#F472B6',
    cuffColor: '#A855F7',
    pattern: 'neon',
    tagline: 'Electric cyan & magenta night circuits.',
  },
  {
    id: 'chrome_bot',
    name: 'Chrome Bot',
    rarity: 'Epic',
    price: 280,
    currency: 'gold',
    baseColor: '#CBD5E1',
    shadeColor: '#475569',
    highlightColor: '#F8FAFC',
    outlineColor: '#0F172A',
    nailColor: '#38BDF8',
    cuffColor: '#334155',
    pattern: 'chrome',
    tagline: 'Articulated titanium bowling servo.',
  },
  {
    id: 'magma',
    name: 'Magma',
    rarity: 'Epic',
    price: 320,
    currency: 'gold',
    baseColor: '#292524',
    shadeColor: '#1C1917',
    highlightColor: '#FB923C',
    outlineColor: '#EA580C',
    nailColor: '#FDE047',
    cuffColor: '#DC2626',
    pattern: 'magma',
    tagline: 'Volcanic crust glowing with six-hit heat.',
  },
  {
    id: 'frostbite',
    name: 'Frostbite',
    rarity: 'Legendary',
    price: 380,
    currency: 'gold',
    baseColor: '#7DD3FC',
    shadeColor: '#0284C7',
    highlightColor: '#F0F9FF',
    outlineColor: '#082F49',
    nailColor: '#E0F2FE',
    cuffColor: '#1E3A8A',
    pattern: 'frost',
    tagline: 'Sub-zero glacial crystal knuckles.',
  },
  {
    id: 'royal_obsidian',
    name: 'Royal Obsidian',
    rarity: 'Legendary',
    price: 450,
    currency: 'gold',
    baseColor: '#111827',
    shadeColor: '#030712',
    highlightColor: '#FBBF24',
    outlineColor: '#F59E0B',
    nailColor: '#FDE68A',
    cuffColor: '#B45309',
    pattern: 'obsidian',
    tagline: 'Midnight onyx inlaid with sovereign gold.',
  },
];

export const EMBLEM_OPTIONS: { id: EmblemId; label: string }[] = [
  { id: 'crown', label: 'Crown' },
  { id: 'bolt', label: 'Bolt' },
  { id: 'shield', label: 'Shield' },
  { id: 'star', label: 'Star' },
  { id: 'shark', label: 'Shark' },
  { id: 'lion', label: 'Lion' },
  { id: 'comet', label: 'Comet' },
  { id: 'wolf', label: 'Wolf' },
];

export const JERSEY_COLORS: string[] = [
  '#38BDF8',
  '#F59E0B',
  '#22C55E',
  '#EF4444',
  '#8B5CF6',
  '#EC4899',
  '#14B8A6',
  '#F97316',
];
