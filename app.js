/* ==========================================================================
   HANDZO — Standalone Vanilla JavaScript Application (ES6+, Zero Build)
   Online-only via Supabase (see online.js), WebAudio SFX,
   60 FPS Canvas Pitch & Spritesheets, 19 SVG Hand Skins, & Full Esports Shell
   ========================================================================== */
(() => {
  'use strict';

  // =========================================================================
  // 1. CONFIGURATION, EXTERNAL VANILLA MODULES & GAME CATALOG
  // =========================================================================
  const Online = window.HandzoOnline;
  const PowersCfg = window.HandzoPowersConfig;
  const EcoCfg = window.HandzoEconomyConfig;
  const EcoMod = window.HandzoEconomy;

  const CONFIG = {
    canvasWidth: 1376,
    canvasHeight: 768,
    startingCoins: 100,
    startingSilverCoins: 150,
    winCoinReward: EcoCfg ? EcoCfg.WIN_COINS : 20,
    winSilverReward: EcoCfg ? EcoCfg.WIN_COINS : 20,
    tieCoinReward: EcoCfg ? EcoCfg.TIE_COINS : 10,
    tieSilverReward: EcoCfg ? EcoCfg.TIE_COINS : 10,
    lossCoinReward: EcoCfg ? EcoCfg.LOSS_COINS : 5,
    lossSilverReward: EcoCfg ? EcoCfg.LOSS_COINS : 5,
    watchAdCoins: 40,
    watchAdSilverCoins: 60,
    maxDailyAds: 5,
    shakeDurationMs: 900,
    fastShakeDurationMs: 330,
    adCountdownSeconds: 5,
    assistAiMercy: 0.25,
    victoryBonusPoints: 25,
    defaultMusicVolume: 0.35,
    defaultSfxVolume: 0.65,
    giftCrateCost: EcoCfg ? EcoCfg.MYSTERY_BOX_COST : 150,
    giftCratePityTarget: EcoCfg ? EcoCfg.MYSTERY_BOX_PITY_THRESHOLD : 30,
    mythicPitySkinIds: ['solar_sovereign', 'vyrox_eternal'],
  };

  const HANDZO_RUNTIME_CFG = (typeof window !== 'undefined' && window.HANDZO_CONFIG) || {};
  const SUPABASE_URL = typeof HANDZO_RUNTIME_CFG.SUPABASE_URL === 'string' ? HANDZO_RUNTIME_CFG.SUPABASE_URL.trim() : '';
  const SUPABASE_ANON_KEY = typeof HANDZO_RUNTIME_CFG.SUPABASE_ANON_KEY === 'string' ? HANDZO_RUNTIME_CFG.SUPABASE_ANON_KEY.trim() : '';
  const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  const MATCH_FORMATS = [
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

  const DIFFICULTY_TIERS = [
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
      description: 'Models your recent & career habits to hunt favorites and evade traps.',
    },
  ];

  const RIVAL_TEAMS = [
    {
      id: 'syd',
      name: 'Sydney Sharks',
      city: 'Sydney',
      tag: 'SYD',
      color: '#0EA5E9',
      emblem: 'shark',
      handSkinId: 'frostbite',
      roster: ['Liam Mercer', 'Noah Vance', 'Caleb Brooks', 'Owen Fraser', 'Toby Grant'],
    },
    {
      id: 'ldn',
      name: 'London Lions',
      city: 'London',
      tag: 'LDN',
      color: '#EF4444',
      emblem: 'lion',
      handSkinId: 'warm_ivory',
      roster: ['Oliver Finch', 'Arthur Bennett', 'Callum Ward', 'George Holloway', 'Alfie Kent'],
    },
    {
      id: 'chn',
      name: 'Chennai Chargers',
      city: 'Chennai',
      tag: 'CHN',
      color: '#F59E0B',
      emblem: 'bolt',
      handSkinId: 'golden_tan',
      roster: ['Karthik Nair', 'Vikram Sundar', 'Rohan Menon', 'Arjun Krishnan', 'Siddharth Rao'],
    },
    {
      id: 'cpt',
      name: 'Cape Town Comets',
      city: 'Cape Town',
      tag: 'CPT',
      color: '#8B5CF6',
      emblem: 'comet',
      handSkinId: 'neon_pulse',
      roster: ['Darius Botha', 'Kagiso Mokoena', 'Theo Marais', 'Sipho Khumalo', 'Ruan Louw'],
    },
    {
      id: 'kgn',
      name: 'Kingston Knights',
      city: 'Kingston',
      tag: 'KGN',
      color: '#10B981',
      emblem: 'shield',
      handSkinId: 'deep_espresso',
      roster: ['Devon Gayle', 'Andre Campbell', 'Marlon Blake', 'Kevon Reid', 'Romario Sterling'],
    },
    {
      id: 'wlg',
      name: 'Wellington Wolves',
      city: 'Wellington',
      tag: 'WLG',
      color: '#EC4899',
      emblem: 'wolf',
      handSkinId: 'chrome_bot',
      roster: ['Finn Cooper', 'Hamish Reid', 'Lachlan Hayes', 'Mason Kerr', 'Declan Shaw'],
    },
  ];

  const RIVAL_BASELINES = {
    syd: { matches: 6, wins: 4, losses: 2, runs: 214, nrr: 0.84 },
    ldn: { matches: 6, wins: 4, losses: 2, runs: 198, nrr: 0.42 },
    chn: { matches: 6, wins: 5, losses: 1, runs: 242, nrr: 1.35 },
    cpt: { matches: 6, wins: 3, losses: 3, runs: 186, nrr: 0.08 },
    kgn: { matches: 6, wins: 3, losses: 3, runs: 191, nrr: -0.15 },
    wlg: { matches: 6, wins: 2, losses: 4, runs: 162, nrr: -0.68 },
  };

  const SKIN_POWERS = {
    pure_skill: { id: 'pure_skill', name: 'Pure Skill', type: 'none', badge: 'PURE SKILL', desc: 'No active power — classic hand cricket.', usesPerMatch: 0, coinBonusRate: 0 },
    bonus_coins_10: { id: 'bonus_coins_10', name: 'Coin Boost', type: 'passive', badge: '+10% COINS', desc: '+10% Bonus Coins passive after every match.', usesPerMatch: 0, coinBonusRate: 0.10 },
    double_run: { id: 'double_run', name: 'Double Run', type: 'active', badge: 'DOUBLE RUN', desc: '1x/match: Next safe batting ball scores 2× runs.', usesPerMatch: 1, coinBonusRate: 0 },
    shield: { id: 'shield', name: 'Second Chance Shield', type: 'active', badge: 'SHIELD', desc: '1x/match: Blocks 1 OUT when batting (dot ball).', usesPerMatch: 1, coinBonusRate: 0 },
    power_surge: { id: 'power_surge', name: 'Power Surge', type: 'hybrid', badge: 'POWER SURGE', desc: '1x/match: Blocks 1 OUT (+2 runs) & +25% Bonus Coins.', usesPerMatch: 1, coinBonusRate: 0.25 },
  };

  const HAND_SKINS = [
    { id: 'warm_ivory', name: 'Warm Ivory', rarity: 'Common', price: 0, currency: 'silver', baseColor: '#F4C7A6', shadeColor: '#DDA07B', highlightColor: '#FFE1C8', outlineColor: '#5B3420', nailColor: '#FCE6D8', cuffColor: '#38BDF8', pattern: 'natural', tagline: 'Classic floodlight stadium skin tone.', power: { ...SKIN_POWERS.pure_skill } },
    { id: 'golden_tan', name: 'Golden Tan', rarity: 'Common', price: 0, currency: 'silver', baseColor: '#D69968', shadeColor: '#AE6F42', highlightColor: '#ECB588', outlineColor: '#4A2814', nailColor: '#E9C3A4', cuffColor: '#F59E0B', pattern: 'natural', tagline: 'Sun-warmed match-day grip.', power: { ...SKIN_POWERS.pure_skill } },
    { id: 'deep_espresso', name: 'Deep Espresso', rarity: 'Common', price: 0, currency: 'silver', baseColor: '#7A4930', shadeColor: '#542E1B', highlightColor: '#9C6648', outlineColor: '#2A140A', nailColor: '#B58468', cuffColor: '#22C55E', pattern: 'natural', tagline: 'Rich deep tone with crisp contrast.', power: { ...SKIN_POWERS.pure_skill } },
    { id: 'rubber_glove', name: 'Rubber Glove', rarity: 'Common', price: 120, currency: 'silver', baseColor: '#E2E8F0', shadeColor: '#94A3B8', highlightColor: '#FFFFFF', outlineColor: '#1E293B', nailColor: '#38BDF8', cuffColor: '#0284C7', pattern: 'glove', tagline: 'Padded pro wicket-keeper grip.', power: { ...SKIN_POWERS.pure_skill } },
    { id: 'floodlight', name: 'Floodlight', rarity: 'Rare', price: 220, currency: 'silver', baseColor: '#38BDF8', shadeColor: '#0369A1', highlightColor: '#E0F2FE', outlineColor: '#0C4A6E', nailColor: '#FFFFFF', cuffColor: '#F8FAFC', pattern: 'floodlight', tagline: 'Radiant stadium halogen aura.', power: { ...SKIN_POWERS.bonus_coins_10 } },
    { id: 'golden_glove', name: 'Golden Glove', rarity: 'Rare', price: 180, currency: 'gold', baseColor: '#F59E0B', shadeColor: '#B45309', highlightColor: '#FEF08A', outlineColor: '#451A03', nailColor: '#FFFBEB', cuffColor: '#111C33', pattern: 'gold', tagline: 'Championship bullion batting glove.', power: { ...SKIN_POWERS.bonus_coins_10 } },
    { id: 'neon_pulse', name: 'Neon Pulse', rarity: 'Epic', price: 340, currency: 'silver', baseColor: '#1E1B4B', shadeColor: '#0F172A', highlightColor: '#38BDF8', outlineColor: '#22D3EE', nailColor: '#F472B6', cuffColor: '#A855F7', pattern: 'neon', tagline: 'Electric cyan & magenta night circuits.', power: { ...SKIN_POWERS.double_run } },
    { id: 'chrome_bot', name: 'Chrome Bot', rarity: 'Epic', price: 280, currency: 'gold', baseColor: '#CBD5E1', shadeColor: '#475569', highlightColor: '#F8FAFC', outlineColor: '#0F172A', nailColor: '#38BDF8', cuffColor: '#334155', pattern: 'chrome', tagline: 'Articulated titanium bowling servo.', power: { ...SKIN_POWERS.shield } },
    { id: 'magma', name: 'Magma', rarity: 'Epic', price: 320, currency: 'gold', baseColor: '#292524', shadeColor: '#1C1917', highlightColor: '#FB923C', outlineColor: '#EA580C', nailColor: '#FDE047', cuffColor: '#DC2626', pattern: 'magma', tagline: 'Volcanic crust glowing with six-hit heat.', power: { ...SKIN_POWERS.double_run } },
    { id: 'frostbite', name: 'Frostbite', rarity: 'Legendary', price: 380, currency: 'gold', baseColor: '#7DD3FC', shadeColor: '#0284C7', highlightColor: '#F0F9FF', outlineColor: '#082F49', nailColor: '#E0F2FE', cuffColor: '#1E3A8A', pattern: 'frost', tagline: 'Sub-zero glacial crystal knuckles.', power: { ...SKIN_POWERS.shield } },
    { id: 'royal_obsidian', name: 'Royal Obsidian', rarity: 'Legendary', price: 450, currency: 'gold', baseColor: '#111827', shadeColor: '#030712', highlightColor: '#FBBF24', outlineColor: '#F59E0B', nailColor: '#FDE68A', cuffColor: '#B45309', pattern: 'obsidian', tagline: 'Midnight onyx inlaid with sovereign gold.', power: { ...SKIN_POWERS.shield } },
    // 8 HIGH-TIER ESPORTS HAND SKINS (Level Gates + Tracked Mastery Tasks)
    { id: 'cyber_volt', name: 'Cyber Volt', rarity: 'Rare', price: 650, currency: 'gold', baseColor: '#162235', shadeColor: '#0B1220', highlightColor: '#00D4FF', outlineColor: '#0891B2', nailColor: '#67E8F9', cuffColor: '#0E7490', pattern: 'cyber_volt', tagline: 'Electric-cyan circuit veins over dark slate armor.', unlock: { level: 3, tasks: [] }, power: { ...SKIN_POWERS.bonus_coins_10 } },
    { id: 'carbon_fiber', name: 'Carbon Fiber', rarity: 'Rare', price: 800, currency: 'gold', baseColor: '#262E3D', shadeColor: '#111620', highlightColor: '#94A3B8', outlineColor: '#475569', nailColor: '#67E8F9', cuffColor: '#1E293B', pattern: 'carbon_fiber', tagline: 'Woven diagonal charcoal carbon-fiber with anodized bevels.', unlock: { level: 4, tasks: [] }, power: { ...SKIN_POWERS.bonus_coins_10 } },
    { id: 'emerald_viper', name: 'Emerald Viper', rarity: 'Epic', price: 1200, currency: 'gold', baseColor: '#065F46', shadeColor: '#022C22', highlightColor: '#4ADE80', outlineColor: '#A3E635', nailColor: '#BEF264', cuffColor: '#14532D', pattern: 'emerald_viper', tagline: 'Scaled emerald jade plates with acid-green venom rim glow.', unlock: { level: 5, tasks: [{ key: 'blitzT3Wins', label: 'Blitz T3 Wins', target: 5 }] }, power: { ...SKIN_POWERS.double_run } },
    { id: 'crimson_phoenix', name: 'Crimson Phoenix', rarity: 'Epic', price: 1500, currency: 'gold', baseColor: '#B91C1C', shadeColor: '#450A0A', highlightColor: '#FBBF24', outlineColor: '#F59E0B', nailColor: '#FDE68A', cuffColor: '#7F1D1D', pattern: 'crimson_phoenix', tagline: 'Molten crimson-to-amber feathers with gold-tipped claws.', unlock: { level: 6, tasks: [{ key: 'totalRuns', label: 'Career Runs', target: 500 }] }, power: { ...SKIN_POWERS.double_run } },
    { id: 'titanium_mech', name: 'Titanium Mech', rarity: 'Legendary', price: 2500, currency: 'gold', baseColor: '#94A3B8', shadeColor: '#334155', highlightColor: '#F1F5F9', outlineColor: '#0F172A', nailColor: '#38BDF8', cuffColor: '#1E293B', pattern: 'titanium_mech', tagline: 'Brushed titanium exoskeleton with recessed blue plasma joints.', unlock: { level: 8, tasks: [{ key: 'totalSixes', label: 'SIXes Hit', target: 15 }] }, power: { ...SKIN_POWERS.shield } },
    { id: 'void_phantom', name: 'Void Phantom', rarity: 'Legendary', price: 3200, currency: 'gold', baseColor: '#1E1B4B', shadeColor: '#09071A', highlightColor: '#A78BFA', outlineColor: '#67E8F9', nailColor: '#C4B5FD', cuffColor: '#312E81', pattern: 'void_phantom', tagline: 'Abyssal obsidian-indigo body with ethereal violet-cyan aura.', unlock: { level: 10, tasks: [{ key: 'bestProLegendStreak', label: 'Pro/Legend Streak', target: 3 }] }, power: { ...SKIN_POWERS.shield } },
    { id: 'solar_sovereign', name: 'Solar Sovereign', rarity: 'Mythic', price: 5000, currency: 'gold', baseColor: '#F59E0B', shadeColor: '#92400E', highlightColor: '#FFFBEB', outlineColor: '#FDE047', nailColor: '#FFFFFF', cuffColor: '#78350F', pattern: 'solar_sovereign', tagline: 'Radiant molten-gold coronal armor & sovereign halo cuff.', unlock: { level: 12, tasks: [{ key: 'legendWickets', label: 'Wickets on Legend', target: 10 }] }, giftExclusive: true, pityRequired: 40, power: { ...SKIN_POWERS.power_surge } },
    { id: 'vyrox_eternal', name: 'Vyrox Eternal', rarity: 'Mythic', price: 7500, currency: 'gold', baseColor: '#1B2434', shadeColor: '#090D16', highlightColor: '#FCD34D', outlineColor: '#00D4FF', nailColor: '#FDE68A', cuffColor: '#0F172A', pattern: 'vyrox_eternal', tagline: 'Faceted dark steel with dual polished gold & electric-cyan crest edges.', unlock: { level: 15, tasks: [{ key: 'legendWins', label: 'Legend Wins', target: 5 }, { key: 'auctionDraftsCompleted', label: 'Team Auction Draft', target: 1 }] }, giftExclusive: true, pityRequired: 40, power: { ...SKIN_POWERS.power_surge } },
  ];

  // Dynamically derive Tier 1/2/3, Powers, Win Requirements (5/20/50), and 5x prices
  // using HandzoPowersConfig + HandzoEconomy (never compounds across reloads).
  (function applyDynamicSkinConfig() {
    const metaMap = PowersCfg ? PowersCfg.classifySkins(HAND_SKINS) : {};
    HAND_SKINS.forEach((skin) => {
      skin.originalPrice = skin.price;
      const meta = metaMap[skin.id];
      const tier = meta ? meta.tier : 1;
      const tierMeta = meta ? meta.tierMeta : (PowersCfg ? PowersCfg.getTierMeta(tier) : { tier: 1, label: 'TIER 1', color: '#00D4FF', glow: 'rgba(0,212,255,0.58)', glowSoft: 'rgba(0,212,255,0.24)', winRequirement: 5 });
      const power = meta ? meta.power : { id: 'second_chance', tier: 1, name: 'Second Chance', badge: 'SECOND CHANCE', shortLabel: 'SAVE', phase: 'batting', desc: 'Ignore one OUT while batting (0 runs, wicket stays intact).', shortDesc: 'Blocks 1 OUT → dot ball (0 runs)', usesPerMatch: 1 };
      skin.tier = tier;
      skin.tierMeta = tierMeta;
      skin.powerId = power.id;
      skin.power = power;
      skin.winRequirement = tierMeta.winRequirement;
      skin.price = EcoMod ? EcoMod.getEffectivePrice(skin) : (skin.originalPrice === 0 ? 0 : skin.originalPrice * 5);
    });
  })();

  window.HandzoCatalog = HAND_SKINS; // read by the one-time SQL seed snippet

  const EMBLEM_OPTIONS = [
    { id: 'crown', label: 'Crown' },
    { id: 'bolt', label: 'Bolt' },
    { id: 'shield', label: 'Shield' },
    { id: 'star', label: 'Star' },
    { id: 'shark', label: 'Shark' },
    { id: 'lion', label: 'Lion' },
    { id: 'comet', label: 'Comet' },
    { id: 'wolf', label: 'Wolf' },
  ];

  const JERSEY_COLORS = ['#38BDF8', '#F59E0B', '#22C55E', '#EF4444', '#8B5CF6', '#EC4899', '#14B8A6', '#F97316'];

  // =========================================================================
  // Team Auction Constants (vs AI; purse is separate from wallet coins)
  const AUCTION_STORAGE_KEY = 'handzo_auction_v1';
  const AUCTION_PURSE_START = 1000;
  const AUCTION_MIN_BASE = 50;
  const AUCTION_SQUAD_CAP = 5;
  const AUCTION_TURN_SECONDS = 10;

  const AUCTION_RIVAL_MANAGERS = [
    { id: 'auc_syd', managerName: 'Marcus Reid', teamName: 'Sydney Syndicate', tag: 'SYD', city: 'Sydney', color: '#0EA5E9', emblem: 'shark', handSkinId: 'frostbite' },
    { id: 'auc_ldn', managerName: 'Clara Bennett', teamName: 'London Royals XI', tag: 'LDN', city: 'London', color: '#EF4444', emblem: 'lion', handSkinId: 'warm_ivory' },
    { id: 'auc_chn', managerName: 'Vikram Sundar', teamName: 'Chennai Titans XI', tag: 'CHN', city: 'Chennai', color: '#F5B942', emblem: 'bolt', handSkinId: 'golden_tan' },
    { id: 'auc_cpt', managerName: 'Darius Botha', teamName: 'Cape Comets XI', tag: 'CPT', city: 'Cape Town', color: '#8B5CF6', emblem: 'comet', handSkinId: 'neon_pulse' },
    { id: 'auc_kgn', managerName: 'Andre Campbell', teamName: 'Kingston Aces', tag: 'KGN', city: 'Kingston', color: '#10B981', emblem: 'shield', handSkinId: 'deep_espresso' },
    { id: 'auc_wlg', managerName: 'Hamish Kerr', teamName: 'Wellington Strikers', tag: 'WLG', city: 'Wellington', color: '#EC4899', emblem: 'wolf', handSkinId: 'chrome_bot' },
  ];

  // Original fictional international cricket players (zero real celebrity names)
  const AUCTION_PLAYER_CATALOG = [
    { id: 'ap_bat_1', name: 'Kieran Halstead', role: 'BAT', rating: 92, basePrice: 100, city: 'Bristol', style: 'Power Hitter' },
    { id: 'ap_bat_2', name: 'Vihaan Kulkarni', role: 'BAT', rating: 89, basePrice: 100, city: 'Pune', style: 'Anchor' },
    { id: 'ap_bat_3', name: 'Malik Osei', role: 'BAT', rating: 86, basePrice: 100, city: 'Accra', style: 'Clean Striker' },
    { id: 'ap_bat_4', name: 'Bram Vermeer', role: 'BAT', rating: 83, basePrice: 50, city: 'Utrecht', style: 'Lofted Sixes' },
    { id: 'ap_bat_5', name: 'Nikhil Bhasin', role: 'BAT', rating: 80, basePrice: 50, city: 'Jaipur', style: 'Classic Opener' },
    { id: 'ap_bat_6', name: 'Callum Hargrove', role: 'BAT', rating: 78, basePrice: 50, city: 'Adelaide', style: 'Chase Master' },
    { id: 'ap_bowl_1', name: 'Jaxon Calder', role: 'BOWL', rating: 91, basePrice: 100, city: 'Perth', style: 'Yorker Ace' },
    { id: 'ap_bowl_2', name: 'Tariq Mahmood', role: 'BOWL', rating: 88, basePrice: 100, city: 'Lahore', style: 'Swing Bowler' },
    { id: 'ap_bowl_3', name: 'Toby McAllister', role: 'BOWL', rating: 84, basePrice: 50, city: 'Auckland', style: 'Death Specialist' },
    { id: 'ap_bowl_4', name: 'Kofi Mensah', role: 'BOWL', rating: 82, basePrice: 50, city: 'Kumasi', style: 'Express Pace' },
    { id: 'ap_bowl_5', name: 'Darius Solanki', role: 'BOWL', rating: 85, basePrice: 50, city: 'Ahmedabad', style: 'Wrist Spin' },
    { id: 'ap_bowl_6', name: 'Lucas Andrade', role: 'BOWL', rating: 77, basePrice: 50, city: 'Lisbon', style: 'Sharp Cutters' },
    { id: 'ap_ar_1', name: 'Declan Mercer', role: 'ALL-ROUNDER', rating: 93, basePrice: 100, city: 'Dublin', style: 'Finisher' },
    { id: 'ap_ar_2', name: 'Pranav Iyengar', role: 'ALL-ROUNDER', rating: 89, basePrice: 100, city: 'Bengaluru', style: 'Match Winner' },
    { id: 'ap_ar_3', name: 'Andre Baptiste', role: 'ALL-ROUNDER', rating: 87, basePrice: 100, city: 'Bridgetown', style: 'Big Hitter' },
    { id: 'ap_ar_4', name: 'Renji Takahashi', role: 'ALL-ROUNDER', rating: 83, basePrice: 50, city: 'Osaka', style: 'Utility Pro' },
    { id: 'ap_ar_5', name: 'Owen Gallagher', role: 'ALL-ROUNDER', rating: 81, basePrice: 50, city: 'Cork', style: 'Powerplay Ace' },
    { id: 'ap_ar_6', name: 'Zayn Haddad', role: 'ALL-ROUNDER', rating: 79, basePrice: 50, city: 'Amman', style: 'Clutch Closer' },
  ];

  // 2. UTILITIES, ESCAPING, HASHING & UUID
  // =========================================================================
  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function randomChars(len) {
    let out = '';
    for (let i = 0; i < len; i++) {
      out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
    }
    return out;
  }

  function generateUuidV4() {
    try {
      if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
      }
    } catch (_) {}
    const bytes = new Uint8Array(16);
    try {
      if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
        crypto.getRandomValues(bytes);
      } else {
        for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
      }
    } catch (_) {
      for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
  }

  function generateSalt() {
    try {
      if (window.crypto && window.crypto.getRandomValues) {
        const bytes = new Uint8Array(12);
        window.crypto.getRandomValues(bytes);
        return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
      }
    } catch (_) {}
    return `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 14)}`;
  }

  function fallbackHashHex(input) {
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
    return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0') + ((h1 ^ h2) >>> 0).toString(16).padStart(8, '0');
  }

  async function hashPasscode(passcode, salt) {
    const payload = `fhc_v2:${salt}:${passcode}`;
    try {
      if (window.crypto && window.crypto.subtle && typeof TextEncoder !== 'undefined') {
        const encoded = new TextEncoder().encode(payload);
        const digest = await window.crypto.subtle.digest('SHA-256', encoded);
        const hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
        return `sha256:${hex}`;
      }
    } catch (_) {}
    return `fnv:${fallbackHashHex(payload)}`;
  }

  async function verifyAccountPasscode(account, candidate) {
    if (account.passcodeHash && account.passcodeSalt) {
      if (account.passcodeHash.startsWith('fnv:')) {
        return `fnv:${fallbackHashHex(`fhc_v2:${account.passcodeSalt}:${candidate}`)}` === account.passcodeHash;
      }
      const computed = await hashPasscode(candidate, account.passcodeSalt);
      return computed === account.passcodeHash;
    }
    if (typeof account.passcode === 'string' && account.passcode.length > 0) {
      return account.passcode === candidate;
    }
    return false;
  }

  function normalizePlayerId(raw) {
    return String(raw || '').toUpperCase().trim().replace(/[^A-Z0-9-]/g, '').slice(0, 14);
  }

  function normalizeInviteCode(raw) {
    return String(raw || '').toUpperCase().trim().replace(/[^A-Z0-9-]/g, '');
  }

  function getLocalDateKey() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }

  function formatOvers(balls) {
    return `${Math.floor(balls / 6)}.${balls % 6}`;
  }

  async function copyToClipboard(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {}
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
    } catch (_) {
      return false;
    }
  }

  // =========================================================================
  // 3. SUPABASE JS V2 CDN CLOUD SYNC (Publishable Anon Key Only + Offline Fallback)
  // =========================================================================
  let cloudSyncStatus = 'ONLINE REQUIRED';

  function getSupabaseClient() {
    return Online ? Online.client() : null;
  }

  // =========================================================================
  // 4. WEB AUDIO PROCEDURAL SFX ENGINE + BGM CONTROLLER
  // =========================================================================
  const AudioEngine = (() => {
    let ctx = null;
    let master = null;
    let sfxMaster = null;
    let muted = false;
    let volume = CONFIG.defaultSfxVolume;

    function ensure() {
      if (ctx) return ctx;
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
      master = ctx.createGain();
      sfxMaster = ctx.createGain();
      master.gain.setValueAtTime(volume, ctx.currentTime);
      sfxMaster.gain.setValueAtTime(muted ? 0 : 1, ctx.currentTime);
      sfxMaster.connect(master);
      master.connect(ctx.destination);
      return ctx;
    }

    function unlock() {
      if (muted || document.hidden) return;
      const c = ensure();
      if (c && c.state !== 'running' && c.state !== 'closed') {
        c.resume().catch(() => {});
      }
    }

    ['pointerdown', 'keydown', 'touchstart', 'click'].forEach((ev) => {
      window.addEventListener(ev, unlock, { passive: true });
    });

    function begin() {
      if (muted || document.hidden) return null;
      const c = ensure();
      if (!c || !sfxMaster) return null;
      if (c.state !== 'running' && c.state !== 'closed') {
        c.resume().catch(() => {});
      }
      return { ctx: c, out: sfxMaster, now: c.currentTime };
    }

    function vary(amount = 0.05) {
      return 1 + (Math.random() * 2 - 1) * amount;
    }

    function blip(b, at, o) {
      const osc = b.ctx.createOscillator();
      const g = b.ctx.createGain();
      const startAt = Math.max(0, at);
      const dur = o.dur || 0.12;
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(Math.max(1, o.freq), startAt);
      if (o.freqTo !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.freqTo), startAt + dur);
      }
      g.gain.setValueAtTime(Math.max(0.0001, o.gain || 0.12), startAt);
      g.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
      osc.connect(g);
      g.connect(b.out);
      osc.start(startAt);
      osc.stop(startAt + dur + 0.02);
    }

    function noiseBurst(b, at, o) {
      const dur = o.dur || 0.1;
      const startAt = Math.max(0, at);
      const len = Math.max(1, Math.floor(b.ctx.sampleRate * dur));
      const buf = b.ctx.createBuffer(1, len, b.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = b.ctx.createBufferSource();
      src.buffer = buf;
      const filter = b.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.max(1, o.from || 1000), startAt);
      filter.frequency.exponentialRampToValueAtTime(Math.max(1, o.to || 80), startAt + dur);
      const g = b.ctx.createGain();
      g.gain.setValueAtTime(Math.max(0.0001, o.gain || 0.12), startAt);
      g.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(b.out);
      src.start(startAt);
      src.stop(startAt + dur);
    }

    return {
      setMuted(m) {
        muted = Boolean(m);
        if (sfxMaster && ctx) {
          sfxMaster.gain.setValueAtTime(muted ? 0 : 1, Math.max(0, ctx.currentTime));
        }
      },
      isMuted: () => muted,
      playClick() {
        const b = begin();
        if (!b) return;
        blip(b, b.now, { type: 'sine', freq: 1200 * vary(), dur: 0.016, gain: 0.1 });
      },
      playConfirm() {
        const b = begin();
        if (!b) return;
        const v = vary();
        blip(b, b.now, { type: 'sine', freq: 523.25 * v, dur: 0.1, gain: 0.08 });
        blip(b, b.now + 0.08, { type: 'sine', freq: 783.99 * v, dur: 0.15, gain: 0.1 });
      },
      playError() {
        const b = begin();
        if (!b) return;
        const v = vary();
        blip(b, b.now, { type: 'sawtooth', freq: 150 * v, dur: 0.2, gain: 0.08 });
        blip(b, b.now, { type: 'sawtooth', freq: 159 * v, dur: 0.2, gain: 0.08 });
      },
      playThud() {
        const b = begin();
        if (!b) return;
        const v = vary();
        blip(b, b.now, { type: 'sine', freq: 140 * v, freqTo: 35 * v, dur: 0.16, gain: 0.15 });
        noiseBurst(b, b.now, { dur: 0.12, gain: 0.08, from: 300, to: 60 });
      },
      playBatCrack() {
        const b = begin();
        if (!b) return;
        const v = vary();
        blip(b, b.now, { type: 'triangle', freq: 140 * v, freqTo: 30 * v, dur: 0.15, gain: 0.18 });
        noiseBurst(b, b.now, { dur: 0.08, gain: 0.1, from: 600, to: 80 });
      },
      playStumpClash() {
        const b = begin();
        if (!b) return;
        const v = vary();
        [2800, 3420, 4150, 4980].forEach((f, i) => {
          blip(b, b.now, { type: 'sine', freq: f * v, dur: 0.25 - i * 0.04, gain: 0.05 - i * 0.01 });
        });
        noiseBurst(b, b.now, { dur: 0.08, gain: 0.08, from: 3000, to: 800 });
      },
      playCoin() {
        const b = begin();
        if (!b) return;
        const v = vary();
        blip(b, b.now, { type: 'square', freq: 987.77 * v, dur: 0.1, gain: 0.08 });
        blip(b, b.now + 0.08, { type: 'square', freq: 1318.51 * v, dur: 0.2, gain: 0.08 });
      },
      playPowerup() {
        const b = begin();
        if (!b) return;
        const v = vary();
        [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
          blip(b, b.now + i * 0.06, { type: 'sine', freq: f * v, dur: 0.15, gain: 0.06 });
        });
      },
      playSixStinger() {
        const b = begin();
        if (!b) return;
        const v = vary();
        [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          blip(b, b.now + i * 0.06, { type: 'sine', freq: f * v, dur: 0.22, gain: 0.06 });
        });
      },
      playVictory() {
        const b = begin();
        if (!b) return;
        const v = vary();
        const notes = [261.63, 329.63, 392.0, 523.25];
        notes.forEach((f, i) => {
          blip(b, b.now + i * 0.1, { type: 'sawtooth', freq: f * v, dur: 0.4, gain: 0.05 });
          blip(b, b.now + i * 0.1, { type: 'sine', freq: f * v, dur: 0.4, gain: 0.04 });
        });
        notes.forEach((f) => {
          blip(b, b.now + 0.4, { type: 'triangle', freq: f * v, dur: 0.8, gain: 0.06 });
        });
      },
      playDefeat() {
        const b = begin();
        if (!b) return;
        const v = vary();
        [311.13, 261.63, 246.94, 196.0].forEach((f, i) => {
          blip(b, b.now + i * 0.15, { type: 'sawtooth', freq: f * v, dur: 0.3, gain: 0.07 });
          blip(b, b.now + i * 0.15, { type: 'sine', freq: f * 0.5 * v, dur: 0.35, gain: 0.05 });
        });
      },
      playBidChime() {
        const b = begin();
        if (!b) return;
        const v = vary(0.03);
        blip(b, b.now, { type: 'triangle', freq: 659.25 * v, dur: 0.09, gain: 0.09 });
        blip(b, b.now + 0.06, { type: 'sine', freq: 987.77 * v, dur: 0.14, gain: 0.08 });
      },
      playTick() {
        const b = begin();
        if (!b) return;
        blip(b, b.now, { type: 'sine', freq: 1050, dur: 0.025, gain: 0.04 });
      },
      playGavelSlam() {
        const b = begin();
        if (!b) return;
        const v = vary(0.04);
        blip(b, b.now, { type: 'triangle', freq: 210 * v, freqTo: 48 * v, dur: 0.18, gain: 0.22 });
        noiseBurst(b, b.now, { dur: 0.14, gain: 0.16, from: 1100, to: 140 });
        blip(b, b.now + 0.12, { type: 'sine', freq: 440 * v, dur: 0.16, gain: 0.06 });
      },
      playCrowdCheer() {
        const b = begin();
        if (!b) return;
        noiseBurst(b, b.now, { dur: 0.75, gain: 0.08, from: 1400, to: 650 });
        noiseBurst(b, b.now + 0.18, { dur: 0.9, gain: 0.09, from: 2100, to: 900 });
        [261.63, 329.63, 392.0, 523.25].forEach((f, i) => {
          blip(b, b.now + i * 0.09, { type: 'triangle', freq: f, dur: 0.35, gain: 0.06 });
        });
      },
      playCrateShake() {
        const b = begin();
        if (!b) return;
        [0, 0.14, 0.28, 0.42].forEach((dt, i) => {
          blip(b, b.now + dt, { type: 'triangle', freq: 180 + i * 55, freqTo: 90 + i * 25, dur: 0.09, gain: 0.11 });
          noiseBurst(b, b.now + dt, { dur: 0.06, gain: 0.06, from: 900 + i * 200, to: 260 });
        });
      },
      playCrateReveal(isMythic = false) {
        const b = begin();
        if (!b) return;
        const notes = isMythic
          ? [392.0, 523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98]
          : [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((f, i) => {
          blip(b, b.now + i * 0.065, { type: isMythic ? 'triangle' : 'sine', freq: f, dur: 0.26, gain: isMythic ? 0.09 : 0.075 });
        });
        noiseBurst(b, b.now + notes.length * 0.05, { dur: 0.42, gain: 0.05, from: 2600, to: 5400 });
      },
      playPowerActivate() {
        const b = begin();
        if (!b) return;
        blip(b, b.now, { type: 'sine', freq: 440, freqTo: 880, dur: 0.16, gain: 0.09 });
        blip(b, b.now + 0.08, { type: 'triangle', freq: 659.25, freqTo: 1318.5, dur: 0.20, gain: 0.075 });
      },
      playShieldBlock() {
        const b = begin();
        if (!b) return;
        blip(b, b.now, { type: 'sine', freq: 720, freqTo: 360, dur: 0.22, gain: 0.10 });
        blip(b, b.now + 0.03, { type: 'triangle', freq: 1180, freqTo: 880, dur: 0.25, gain: 0.07 });
        noiseBurst(b, b.now, { dur: 0.12, gain: 0.06, from: 2400, to: 650 });
      },
      playDoubleRun() {
        const b = begin();
        if (!b) return;
        [587.33, 739.99, 880.0, 1174.66].forEach((f, i) => {
          blip(b, b.now + i * 0.055, { type: 'sine', freq: f, dur: 0.20, gain: 0.08 });
        });
      },
      playBootSting(shouldPlay) {
        if (muted || document.hidden) return;
        const c = ensure();
        if (!c || !sfxMaster) return;
        const fire = () => {
          if (muted || document.hidden || c.state !== 'running' || (shouldPlay && !shouldPlay())) return;
          const b = { ctx: c, out: sfxMaster, now: c.currentTime };
          blip(b, b.now, { type: 'sine', freq: 94, freqTo: 40, dur: 0.62, gain: 0.14 });
          noiseBurst(b, b.now, { dur: 0.46, gain: 0.08, from: 260, to: 55 });
          blip(b, b.now + 0.08, { type: 'triangle', freq: 587.33, freqTo: 880, dur: 0.34, gain: 0.065 });
          blip(b, b.now + 0.09, { type: 'sine', freq: 1760, dur: 0.28, gain: 0.038 });
        };
        if (c.state === 'running') {
          fire();
        } else if (c.state !== 'closed') {
          c.resume().then(() => { if (c.state === 'running') fire(); }).catch(() => {});
        }
      },
    };
  })();

  // =========================================================================
  // 5. BESPOKE SVG HAND SKINS (19 SKINS, POSES 0..6) & TEAM EMBLEMS
  // =========================================================================
  let svgUidCounter = 0;

  function getSkinById(skinId) {
    return HAND_SKINS.find((s) => s.id === skinId) || HAND_SKINS[0];
  }

  function renderHandSvg(value, skinId, orientation = 'north', cuffColorOverride = '', size = 140) {
    const uid = `hs_${++svgUidCounter}`;
    const skin = getSkinById(skinId);
    const pat = skin.pattern;
    const isHighTierCustom = ['cyber_volt', 'carbon_fiber', 'emerald_viper', 'crimson_phoenix', 'titanium_mech', 'void_phantom', 'solar_sovereign', 'vyrox_eternal'].includes(pat);
    const cuffFill = (isHighTierCustom && !cuffColorOverride) ? skin.cuffColor : (cuffColorOverride || skin.cuffColor);
    let svgOrientStyle = '';
    let orientWrapClass = '';
    let orientWrapStyle = '';
    let orientDataAttr = '';
    if (orientation === 'south') svgOrientStyle = 'transform:rotate(180deg);transform-origin:center center;';
    else if (orientation === 'east') {
      orientWrapClass = 'hand-orient-layer hand-orient-player';
      orientWrapStyle = 'transform:rotate(90deg);transform-origin:center center;';
      orientDataAttr = 'player-right';
    } else if (orientation === 'west') {
      orientWrapClass = 'hand-orient-layer hand-orient-cpu';
      orientWrapStyle = 'transform:rotate(-90deg) scaleX(-1);transform-origin:center center;';
      orientDataAttr = 'cpu-left';
    }
    const v = Math.max(0, Math.min(6, Math.round(value)));
    const showIndex = v >= 1 && v <= 5;
    const showMiddle = v >= 2 && v <= 5;
    const showRing = v >= 3 && v <= 5;
    const showPinky = v >= 4 && v <= 5;
    const showOpenThumb = v === 5;
    const showThumbsUp = v === 6;
    const isGlowing = ['neon', 'floodlight', 'magma', 'obsidian', 'cyber_volt', 'emerald_viper', 'crimson_phoenix', 'titanium_mech', 'void_phantom', 'solar_sovereign', 'vyrox_eternal'].includes(pat);
    const fillPaint = `url(#grad_${uid})`;
    const bodyFill = pat === 'carbon_fiber' ? `url(#pat_cf_${uid})` : pat === 'emerald_viper' ? `url(#pat_viper_${uid})` : fillPaint;
    const strokeAccent = pat === 'vyrox_eternal' ? `url(#rim_vyrox_${uid})` : skin.outlineColor;

    // Distinct custom SVG gradients & patterns for the 8 new high-tier skins
    let mainGradStops = `
      <stop offset="0%" stop-color="${skin.highlightColor}"/>
      <stop offset="48%" stop-color="${skin.baseColor}"/>
      <stop offset="100%" stop-color="${skin.shadeColor}"/>`;
    let extraDefs = '';

    if (pat === 'cyber_volt') {
      mainGradStops = `
        <stop offset="0%" stop-color="#1E3A5F"/>
        <stop offset="50%" stop-color="#111C2D"/>
        <stop offset="100%" stop-color="#070B14"/>`;
      extraDefs += `
        <linearGradient id="bolt_${uid}" x1="78" y1="112" x2="108" y2="152" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#E0F2FE"/>
          <stop offset="55%" stop-color="#00D4FF"/>
          <stop offset="100%" stop-color="#0284C7"/>
        </linearGradient>`;
    } else if (pat === 'carbon_fiber') {
      extraDefs += `
        <pattern id="pat_cf_${uid}" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="10" height="10" fill="#141923"/>
          <rect x="0" y="0" width="5" height="5" fill="#2A3344"/>
          <rect x="5" y="5" width="5" height="5" fill="#222938"/>
          <line x1="0" y1="0" x2="10" y2="0" stroke="#67E8F9" stroke-opacity="0.16" stroke-width="0.9"/>
          <line x1="0" y1="5" x2="10" y2="5" stroke="#000000" stroke-opacity="0.45" stroke-width="1"/>
        </pattern>`;
    } else if (pat === 'emerald_viper') {
      extraDefs += `
        <pattern id="pat_viper_${uid}" width="14" height="12" patternUnits="userSpaceOnUse">
          <rect width="14" height="12" fill="#033124"/>
          <path d="M0 6 L7 1 L14 6 L7 11 Z" fill="#047857" stroke="#4ADE80" stroke-opacity="0.38" stroke-width="0.9"/>
          <circle cx="7" cy="6" r="1.4" fill="#A3E635" fill-opacity="0.4"/>
        </pattern>`;
    } else if (pat === 'crimson_phoenix') {
      mainGradStops = `
        <stop offset="0%" stop-color="#FDE047"/>
        <stop offset="28%" stop-color="#F97316"/>
        <stop offset="68%" stop-color="#B91C1C"/>
        <stop offset="100%" stop-color="#450A0A"/>`;
    } else if (pat === 'titanium_mech') {
      mainGradStops = `
        <stop offset="0%" stop-color="#F8FAFC"/>
        <stop offset="30%" stop-color="#94A3B8"/>
        <stop offset="68%" stop-color="#475569"/>
        <stop offset="100%" stop-color="#1E293B"/>`;
    } else if (pat === 'void_phantom') {
      mainGradStops = `
        <stop offset="0%" stop-color="#4C1D95"/>
        <stop offset="45%" stop-color="#1E1B4B"/>
        <stop offset="100%" stop-color="#05040D"/>`;
    } else if (pat === 'solar_sovereign') {
      mainGradStops = `
        <stop offset="0%" stop-color="#FFFFFF"/>
        <stop offset="26%" stop-color="#FEF08A"/>
        <stop offset="62%" stop-color="#F59E0B"/>
        <stop offset="100%" stop-color="#78350F"/>`;
    } else if (pat === 'vyrox_eternal') {
      mainGradStops = `
        <stop offset="0%" stop-color="#334155"/>
        <stop offset="38%" stop-color="#141C2B"/>
        <stop offset="76%" stop-color="#0B111E"/>
        <stop offset="100%" stop-color="#06090F"/>`;
      extraDefs += `
        <linearGradient id="rim_vyrox_${uid}" x1="35" y1="15" x2="145" y2="195" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#00D4FF"/>
          <stop offset="48%" stop-color="#FCD34D"/>
          <stop offset="100%" stop-color="#00D4FF"/>
        </linearGradient>
        <linearGradient id="shimmer_vyrox_${uid}" x1="0" y1="0" x2="180" y2="200" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0"/>
          <stop offset="45%" stop-color="#FCD34D" stop-opacity="0.3"/>
          <stop offset="55%" stop-color="#00D4FF" stop-opacity="0.35"/>
          <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
        </linearGradient>`;
    }

    const glowStd = pat === 'solar_sovereign' || pat === 'vyrox_eternal' ? '4.5' : pat === 'void_phantom' || pat === 'cyber_volt' ? '4' : '3.5';
    const glowDef = isGlowing
      ? `<filter id="glow_${uid}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${glowStd}" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`
      : '';

    const nailFill = pat === 'crimson_phoenix' ? '#FDE047' : pat === 'vyrox_eternal' ? '#FCD34D' : skin.nailColor;
    const isArmoredPlate = ['cyber_volt', 'carbon_fiber', 'titanium_mech', 'vyrox_eternal'].includes(pat);

    let handPose = '';
    if (showThumbsUp) {
      handPose = `
        <g>
          <path d="M78 96 L78 30 C78 16 90 10 100 15 C108 19 111 28 109 42 L106 86 Z" fill="${bodyFill}" stroke="${strokeAccent}" stroke-width="4.5" stroke-linejoin="round"/>
          <rect x="85" y="20" width="16" height="18" rx="${isArmoredPlate ? 4 : 7}" fill="${nailFill}" stroke="${strokeAccent}" stroke-width="2" opacity="0.92"/>
          <rect x="46" y="84" width="88" height="76" rx="${isArmoredPlate ? 20 : 28}" fill="${bodyFill}" stroke="${strokeAccent}" stroke-width="4.5"/>
          ${[92, 108, 124, 140].map((cy, i) => `<rect x="${i === 3 ? 88 : 84}" y="${cy - 6}" width="${i === 3 ? 44 : 50}" height="15" rx="${isArmoredPlate ? 5 : 7.5}" fill="${bodyFill}" stroke="${strokeAccent}" stroke-width="3.5"/>`).join('')}
          <circle cx="65" cy="122" r="11" fill="${skin.highlightColor}" fill-opacity="0.28"/>
        </g>`;
    } else {
      handPose = `
        <g>
          ${showOpenThumb ? `<g><path d="M52 126 L22 92 C14 83 18 70 29 68 C37 67 44 72 52 84 L62 104 Z" fill="${bodyFill}" stroke="${strokeAccent}" stroke-width="4.5" stroke-linejoin="round"/><ellipse cx="28" cy="79" rx="6" ry="8" transform="rotate(-35 28 79)" fill="${nailFill}" stroke="${strokeAccent}" stroke-width="1.8" opacity="0.92"/></g>` : ''}
          ${showIndex ? `<g><rect x="50" y="24" width="21" height="78" rx="${isArmoredPlate ? 6 : 10.5}" fill="${bodyFill}" stroke="${strokeAccent}" stroke-width="4.2"/><rect x="55" y="29" width="11" height="14" rx="${isArmoredPlate ? 3 : 5}" fill="${nailFill}" opacity="0.9"/></g>` : ''}
          ${showMiddle ? `<g><rect x="72" y="14" width="22" height="88" rx="${isArmoredPlate ? 6 : 11}" fill="${bodyFill}" stroke="${strokeAccent}" stroke-width="4.2"/><rect x="77.5" y="19" width="11" height="15" rx="${isArmoredPlate ? 3 : 5}" fill="${nailFill}" opacity="0.9"/></g>` : ''}
          ${showRing ? `<g><rect x="95" y="22" width="21" height="80" rx="${isArmoredPlate ? 6 : 10.5}" fill="${bodyFill}" stroke="${strokeAccent}" stroke-width="4.2"/><rect x="100" y="27" width="11" height="14" rx="${isArmoredPlate ? 3 : 5}" fill="${nailFill}" opacity="0.9"/></g>` : ''}
          ${showPinky ? `<g><rect x="117" y="40" width="19" height="64" rx="${isArmoredPlate ? 6 : 9.5}" fill="${bodyFill}" stroke="${strokeAccent}" stroke-width="4.2"/><rect x="121.5" y="45" width="10" height="12" rx="${isArmoredPlate ? 3 : 4.5}" fill="${nailFill}" opacity="0.9"/></g>` : ''}
          <path d="M48 92 C48 80 58 76 70 76 L112 76 C126 76 135 84 135 98 L135 126 C135 148 118 160 92 160 C64 160 48 148 48 126 Z" fill="${bodyFill}" stroke="${strokeAccent}" stroke-width="4.5" stroke-linejoin="round"/>
          ${!showIndex ? `<rect x="50" y="74" width="21" height="28" rx="${isArmoredPlate ? 5 : 9.5}" fill="${bodyFill}" stroke="${strokeAccent}" stroke-width="3.8"/>` : ''}
          ${!showMiddle ? `<rect x="72" y="73" width="22" height="29" rx="${isArmoredPlate ? 5 : 10}" fill="${bodyFill}" stroke="${strokeAccent}" stroke-width="3.8"/>` : ''}
          ${!showRing ? `<rect x="95" y="74" width="21" height="28" rx="${isArmoredPlate ? 5 : 9.5}" fill="${bodyFill}" stroke="${strokeAccent}" stroke-width="3.8"/>` : ''}
          ${!showPinky ? `<rect x="116" y="78" width="19" height="26" rx="${isArmoredPlate ? 5 : 9}" fill="${bodyFill}" stroke="${strokeAccent}" stroke-width="3.8"/>` : ''}
          ${!showOpenThumb ? `<path d="M46 116 C44 102 58 95 75 98 L94 102 C104 104 107 115 98 121 C90 126 72 126 56 124 C49 123 47 120 46 116 Z" fill="${bodyFill}" stroke="${strokeAccent}" stroke-width="4" stroke-linejoin="round"/>` : ''}
        </g>`;
    }

    // Distinct cuff band details for high-tier esports skins
    let cuffMarkup = `
      <path d="M61 154 L119 154 L124 196 C124 198 122 200 119 200 L61 200 C58 200 56 198 56 196 Z" fill="${cuffFill}" stroke="${strokeAccent}" stroke-width="4" stroke-linejoin="round"/>
      <rect x="61" y="162" width="58" height="9" rx="4" fill="${skin.highlightColor}" fill-opacity="0.85"/>
      <rect x="66" y="178" width="48" height="5" rx="2.5" fill="#0B1220" fill-opacity="0.35"/>`;

    if (pat === 'emerald_viper') {
      cuffMarkup += `<path d="M62 174 L76 164 L90 174 L104 164 L118 174" fill="none" stroke="#A3E635" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><path d="M74 188 L90 178 L106 188" fill="none" stroke="#4ADE80" stroke-width="2.4" stroke-linejoin="round"/>`;
    } else if (pat === 'titanium_mech') {
      cuffMarkup += `<rect x="62" y="172" width="56" height="16" rx="3" fill="#0F172A" stroke="#38BDF8" stroke-width="1.8"/><circle cx="72" cy="180" r="3" fill="#38BDF8"/><circle cx="90" cy="180" r="3" fill="#E2E8F0"/><circle cx="108" cy="180" r="3" fill="#38BDF8"/>`;
    } else if (pat === 'solar_sovereign') {
      cuffMarkup += `<ellipse cx="90" cy="176" rx="38" ry="8" fill="none" stroke="#FFFBEB" stroke-width="2.8" opacity="0.9"/><circle cx="90" cy="176" r="6" fill="#FFFFFF" stroke="#F59E0B" stroke-width="2"/>`;
    } else if (pat === 'vyrox_eternal') {
      cuffMarkup += `<path d="M64 160 L116 160 L120 194 L60 194 Z" fill="#0B1220" stroke="#FCD34D" stroke-width="2"/><path d="M90 165 L98 177 L90 189 L82 177 Z" fill="#00D4FF" stroke="#FCD34D" stroke-width="2"/><line x1="65" y1="177" x2="78" y2="177" stroke="#00D4FF" stroke-width="2"/><line x1="102" y1="177" x2="115" y2="177" stroke="#00D4FF" stroke-width="2"/>`;
    }

    let surfaceDetail = '';
    if (pat === 'glove') {
      surfaceDetail = `<g opacity="0.65"><line x1="60" y1="132" x2="122" y2="132" stroke="${skin.outlineColor}" stroke-width="2.5" stroke-linecap="round"/><line x1="64" y1="142" x2="118" y2="142" stroke="${skin.nailColor}" stroke-width="3" stroke-linecap="round"/></g>`;
    } else if (pat === 'gold') {
      surfaceDetail = `<path d="M72 135 L91 124 L110 135 L91 146 Z" fill="#FFFBEB" fill-opacity="0.45" stroke="#78350F" stroke-width="1.5"/>`;
    } else if (pat === 'floodlight') {
      surfaceDetail = `<g opacity="0.8"><circle cx="91" cy="133" r="14" fill="#FFFFFF" fill-opacity="0.35"/><circle cx="91" cy="133" r="7" fill="#FFFFFF" fill-opacity="0.8"/></g>`;
    } else if (pat === 'neon') {
      surfaceDetail = `<g stroke="#22D3EE" stroke-width="2.4" stroke-linecap="round" fill="none"><path d="M64 146 L78 132 L104 132 L118 146"/><circle cx="91" cy="132" r="5" fill="#F472B6" stroke="none"/></g>`;
    } else if (pat === 'chrome') {
      surfaceDetail = `<g><rect x="74" y="127" width="34" height="16" rx="4" fill="#0F172A" fill-opacity="0.4" stroke="#38BDF8" stroke-width="1.8"/><circle cx="84" cy="135" r="3" fill="#38BDF8"/><circle cx="98" cy="135" r="3" fill="#38BDF8"/></g>`;
    } else if (pat === 'magma') {
      surfaceDetail = `<g stroke="#FDE047" stroke-width="2.6" stroke-linecap="round" fill="none"><path d="M64 145 L79 133 L89 141 L104 126 L118 138"/><path d="M84 120 L92 134" stroke="#FB923C"/></g>`;
    } else if (pat === 'frost') {
      surfaceDetail = `<g stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" opacity="0.9"><line x1="91" y1="120" x2="91" y2="148"/><line x1="77" y1="134" x2="105" y2="134"/><line x1="81" y1="124" x2="101" y2="144"/><line x1="101" y1="124" x2="81" y2="144"/></g>`;
    } else if (pat === 'obsidian') {
      surfaceDetail = `<g stroke="#FBBF24" stroke-width="2.2" fill="none"><polygon points="91,119 105,134 91,149 77,134" fill="#F59E0B" fill-opacity="0.22"/><circle cx="91" cy="134" r="4" fill="#FDE68A" stroke="none"/></g>`;
    } else if (pat === 'cyber_volt') {
      surfaceDetail = `<g fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="M58 144 L72 130 L72 114" stroke="#00D4FF" stroke-width="2.2"/>
        <path d="M124 142 L110 130 L110 112" stroke="#00D4FF" stroke-width="2.2"/>
        <path d="M62 110 L76 110 M106 110 L122 110" stroke="#67E8F9" stroke-width="1.6"/>
        <circle cx="72" cy="114" r="3" fill="#E0F2FE" stroke="none"/>
        <circle cx="110" cy="112" r="3" fill="#E0F2FE" stroke="none"/>
        <polygon points="95,112 81,132 90,132 86,150 102,128 93,128" fill="url(#bolt_${uid})" stroke="#E0F2FE" stroke-width="1.2"/>
      </g>`;
    } else if (pat === 'carbon_fiber') {
      surfaceDetail = `<g>
        <path d="M58 104 L124 104 L120 148 L62 148 Z" fill="none" stroke="#67E8F9" stroke-opacity="0.32" stroke-width="1.6" stroke-linejoin="round"/>
        <line x1="62" y1="126" x2="120" y2="126" stroke="#CBD5E1" stroke-opacity="0.45" stroke-width="2"/>
        <polygon points="91,115 103,126 91,137 79,126" fill="#0B1220" fill-opacity="0.65" stroke="#94A3B8" stroke-width="1.6"/>
        <line x1="85" y1="126" x2="97" y2="126" stroke="#00D4FF" stroke-width="2"/>
      </g>`;
    } else if (pat === 'emerald_viper') {
      surfaceDetail = `<g fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="M62 142 L78 122 L91 136 L104 122 L120 142" stroke="#A3E635" stroke-width="2.4"/>
        <polygon points="91,112 100,126 91,148 82,126" fill="#4ADE80" fill-opacity="0.28" stroke="#BEF264" stroke-width="1.6"/>
        <circle cx="91" cy="128" r="3" fill="#ECFCCB" stroke="none"/>
      </g>`;
    } else if (pat === 'crimson_phoenix') {
      surfaceDetail = `<g fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="M60 142 C72 118 82 114 91 130 C100 114 110 118 122 142" stroke="#FDE047" stroke-width="2.4"/>
        <path d="M72 148 Q91 124 110 148" stroke="#FB923C" stroke-width="2.2"/>
        <polygon points="91,112 97,128 91,142 85,128" fill="#FFFBEB" fill-opacity="0.8" stroke="#F59E0B" stroke-width="1.2"/>
        <circle cx="70" cy="122" r="2.2" fill="#FEF08A" stroke="none"/>
        <circle cx="112" cy="120" r="2.2" fill="#FEF08A" stroke="none"/>
      </g>`;
    } else if (pat === 'titanium_mech') {
      surfaceDetail = `<g>
        <path d="M56 106 L126 106" stroke="#0F172A" stroke-width="3"/>
        <path d="M58 142 L124 142" stroke="#0F172A" stroke-width="2.5"/>
        <rect x="70" y="116" width="42" height="22" rx="4" fill="#1E293B" stroke="#67E8F9" stroke-width="2"/>
        <circle cx="91" cy="127" r="6" fill="#00D4FF" stroke="#E0F2FE" stroke-width="1.8"/>
        <circle cx="64" cy="127" r="2.6" fill="#38BDF8"/>
        <circle cx="118" cy="127" r="2.6" fill="#38BDF8"/>
      </g>`;
    } else if (pat === 'void_phantom') {
      surfaceDetail = `<g>
        <path d="M54 142 Q76 112 91 128 T126 116" fill="none" stroke="#67E8F9" stroke-opacity="0.8" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M64 148 Q90 120 118 144" fill="none" stroke="#C4B5FD" stroke-opacity="0.72" stroke-width="2" stroke-linecap="round"/>
        <circle cx="91" cy="128" r="8" fill="#A78BFA" fill-opacity="0.35" stroke="#67E8F9" stroke-width="1.6"/>
        <circle cx="91" cy="128" r="3" fill="#FFFFFF"/>
        <circle cx="68" cy="116" r="2" fill="#E0F2FE"/>
        <circle cx="114" cy="126" r="2" fill="#DDD6FE"/>
        <circle cx="78" cy="144" r="1.5" fill="#67E8F9"/>
      </g>`;
    } else if (pat === 'solar_sovereign') {
      surfaceDetail = `<g>
        <circle cx="91" cy="128" r="18" fill="#FFFBEB" fill-opacity="0.38" stroke="#FDE047" stroke-width="1.8"/>
        ${[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const x1 = 91 + Math.cos(rad) * 11;
          const y1 = 128 + Math.sin(rad) * 11;
          const x2 = 91 + Math.cos(rad) * 21;
          const y2 = 128 + Math.sin(rad) * 21;
          return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>`;
        }).join('')}
        <circle cx="91" cy="128" r="8" fill="#FFFFFF" stroke="#F59E0B" stroke-width="2"/>
      </g>`;
    } else if (pat === 'vyrox_eternal') {
      surfaceDetail = `<g>
        <polygon points="91,100 124,126 91,152 58,126" fill="#0F172A" fill-opacity="0.58" stroke="url(#rim_vyrox_${uid})" stroke-width="2.2"/>
        <polygon points="91,111 108,126 91,141 74,126" fill="#00D4FF" fill-opacity="0.22" stroke="#FCD34D" stroke-width="1.8"/>
        <path d="M91 116 L97 126 L91 136 L85 126 Z" fill="#FDE68A" stroke="#00D4FF" stroke-width="1.2"/>
        <line x1="60" y1="126" x2="72" y2="126" stroke="#00D4FF" stroke-width="2"/>
        <line x1="110" y1="126" x2="122" y2="126" stroke="#00D4FF" stroke-width="2"/>
        <path d="M52 108 L128 144 L120 156 L48 122 Z" fill="url(#shimmer_vyrox_${uid})" opacity="0.55"/>
      </g>`;
    }

    const svgExtraClass = pat === 'vyrox_eternal' ? 'vyrox-shimmer-svg' : '';

    const svgMarkup = `<svg class="${svgExtraClass}" width="${size}" height="${size}" viewBox="0 0 180 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="overflow:visible;transform-origin:center center;${svgOrientStyle}">
      <defs>
        <linearGradient id="grad_${uid}" x1="35" y1="20" x2="145" y2="180" gradientUnits="userSpaceOnUse">
          ${mainGradStops}
        </linearGradient>
        ${extraDefs}
        ${glowDef}
      </defs>
      <g ${isGlowing ? `filter="url(#glow_${uid})"` : ''}>
        ${cuffMarkup}
        ${handPose}
        ${surfaceDetail}
      </g>
    </svg>`;

    if (orientWrapClass) {
      return `<span class="${orientWrapClass}" data-hand-orient="${orientDataAttr}" style="${orientWrapStyle}">${svgMarkup}</span>`;
    }
    return svgMarkup;
  }

  function renderEmblemSvg(emblem, color, size = 20) {
    let shape = '';
    if (emblem === 'shark') shape = `<path d="M5 23 C8 13 15 7 25 6 C21 12 21 17 24 23 L17 20 L13 24 Z" fill="${color}" stroke="#F8FAFC" stroke-width="1.6" stroke-linejoin="round"/>`;
    else if (emblem === 'lion') shape = `<g><polygon points="16,4 21,8 27,8 25,14 28,20 22,23 16,28 10,23 4,20 7,14 5,8 11,8" fill="${color}" stroke="#F8FAFC" stroke-width="1.5" stroke-linejoin="round"/><circle cx="13" cy="15" r="1.6" fill="#0B1220"/><circle cx="19" cy="15" r="1.6" fill="#0B1220"/><polygon points="16,18 14,20.5 18,20.5" fill="#0B1220"/></g>`;
    else if (emblem === 'bolt') shape = `<polygon points="18,3 7,18 15,18 13,29 25,14 17,14" fill="${color}" stroke="#F8FAFC" stroke-width="1.6" stroke-linejoin="round"/>`;
    else if (emblem === 'comet') shape = `<g><path d="M5 26 L16 14 L18 18 L5 26 Z" fill="#F8FAFC" opacity="0.85"/><circle cx="21" cy="11" r="6" fill="${color}" stroke="#F8FAFC" stroke-width="1.6"/></g>`;
    else if (emblem === 'shield') shape = `<path d="M16 4 L26 8 V16 C26 22 21 26 16 28 C11 26 6 22 6 16 V8 Z" fill="${color}" stroke="#F8FAFC" stroke-width="1.6" stroke-linejoin="round"/>`;
    else if (emblem === 'wolf') shape = `<path d="M7 6 L12 12 H20 L25 6 L26 19 L16 27 L6 19 Z" fill="${color}" stroke="#F8FAFC" stroke-width="1.6" stroke-linejoin="round"/>`;
    else if (emblem === 'crown') shape = `<path d="M5 23 L7 10 L13 15 L16 7 L19 15 L25 10 L27 23 Z" fill="${color}" stroke="#F8FAFC" stroke-width="1.6" stroke-linejoin="round"/>`;
    else shape = `<polygon points="16,4 19.6,11.6 28,12.6 21.8,18.4 23.4,26.8 16,22.6 8.6,26.8 10.2,18.4 4,12.6 12.4,11.6" fill="${color}" stroke="#F8FAFC" stroke-width="1.6" stroke-linejoin="round"/>`;
    return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" fill="none" aria-hidden="true">${shape}</svg>`;
  }

  function renderProgressRing(percent, color, topText, bottomText, size = 88) {
    const clamped = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
    const sw = 7;
    const r = Math.max(1, (size - sw) / 2);
    const circ = 2 * Math.PI * r;
    const offset = circ - (clamped / 100) * circ;
    return `<div class="progress-ring-wrap" style="width:${size}px;height:${size}px">
      <svg width="${size}" height="${size}" style="transform:rotate(-90deg)">
        <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="${sw}"/>
        <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}" stroke-linecap="round" style="transition:stroke-dashoffset 0.4s ease;filter:drop-shadow(0 0 6px ${color}66)"/>
      </svg>
      <div class="progress-ring-center">
        <span class="display-font" style="font-size:21px;font-weight:900;color:#fff">${esc(topText)}</span>
        <span style="font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:#94A3B8">${esc(bottomText)}</span>
      </div>
    </div>`;
  }

  // =========================================================================
  // 6. LOCAL STORE, ACCOUNTS, TEAMS, TOURNAMENT & ADAPTIVE AI
  // =========================================================================
  function generateUniquePlayerId(accounts) {
    const used = new Set(Object.values(accounts || {}).map((a) => normalizePlayerId(a.playerId || '')));
    for (let i = 0; i < 80; i++) {
      const c = `PLY-${randomChars(4)}`;
      if (!used.has(c)) return c;
    }
    return `PLY-${Date.now().toString(36).slice(-4).toUpperCase()}`;
  }

  function generateUniqueTeamId(teams) {
    const used = new Set(Object.keys(teams || {}));
    for (let i = 0; i < 80; i++) {
      const c = `TM-${randomChars(6)}`;
      if (!used.has(c)) return c;
    }
    return `TM-${Date.now().toString(36).slice(-6).toUpperCase()}`;
  }

  function generateUniqueInviteCode(teams) {
    const used = new Set(Object.values(teams || {}).map((t) => normalizeInviteCode(t.inviteCode)));
    for (let i = 0; i < 80; i++) {
      const c = `HC-${randomChars(4)}-${randomChars(2)}`;
      if (!used.has(c)) return c;
    }
    return `HC-${randomChars(4)}-${Date.now().toString().slice(-2)}`;
  }

  function createDefaultTeam() {
    return {
      name: 'Metro Strikers',
      tag: 'MTR',
      color: '#38BDF8',
      emblem: 'crown',
      captainId: 'p1',
      players: [
        { id: 'p1', name: 'Alex Mercer', careerRuns: 0, careerWickets: 0, careerMatches: 0 },
        { id: 'p2', name: 'Samir Patel', careerRuns: 0, careerWickets: 0, careerMatches: 0 },
        { id: 'p3', name: 'Jordan Reid', careerRuns: 0, careerWickets: 0, careerMatches: 0 },
        { id: 'p4', name: 'Maya Chen', careerRuns: 0, careerWickets: 0, careerMatches: 0 },
      ],
    };
  }

  function createTeamRecord(team, ownerAccountId, existingTeams, initialStats) {
    const teamId = generateUniqueTeamId(existingTeams);
    const inviteCode = generateUniqueInviteCode(existingTeams);
    return {
      teamId,
      inviteCode,
      name: (team.name || 'Metro Strikers').trim(),
      tag: (team.tag || 'MTR').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'MTR',
      color: team.color || '#38BDF8',
      emblem: team.emblem || 'crown',
      captainId: team.captainId || (team.players[0] && team.players[0].id) || '',
      players: team.players.map((p) => ({ ...p })),
      memberAccountIds: [ownerAccountId],
      stats: {
        matches: (initialStats && initialStats.matches) || 0,
        wins: (initialStats && initialStats.wins) || 0,
        losses: (initialStats && initialStats.losses) || 0,
        ties: (initialStats && initialStats.ties) || 0,
        totalRuns: (initialStats && initialStats.totalRuns) || 0,
        totalWickets: (initialStats && initialStats.totalWickets) || 0,
      },
      matchHistory: [],
      createdAt: new Date().toISOString(),
    };
  }

  function teamRecordToCustom(rec) {
    return {
      name: rec.name,
      tag: rec.tag,
      color: rec.color,
      emblem: rec.emblem,
      captainId: rec.captainId,
      players: rec.players.map((p) => ({ ...p })),
    };
  }

  function getPlayerRankInfo(xp) {
    const safeXp = Math.max(0, Math.floor(Number.isFinite(xp) ? xp : 0));
    const xpPerLevel = 200;
    const level = Math.floor(safeXp / xpPerLevel) + 1;
    const xpInLevel = safeXp % xpPerLevel;
    const progressPct = Math.min(100, Math.round((xpInLevel / xpPerLevel) * 100));
    let rankTitle = 'Rookie';
    let rankColor = '#94A3B8';
    if (level >= 12) { rankTitle = 'Legend'; rankColor = '#F5B942'; }
    else if (level >= 8) { rankTitle = 'All-Rounder'; rankColor = '#A855F7'; }
    else if (level >= 5) { rankTitle = 'Pro'; rankColor = '#00D4FF'; }
    else if (level >= 3) { rankTitle = 'Striker'; rankColor = '#22C55E'; }
    return { level, rankTitle, rankColor, xpInLevel, xpForNext: xpPerLevel, progressPct, totalXp: safeXp };
  }

  function createFloodlightCup(formatId = 'blitz_t3', difficultyId = 'pro', cupsWon = 0) {
    const pool = [...RIVAL_TEAMS];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return {
      id: `cup_${Date.now()}`,
      name: 'Floodlight Knockout Cup',
      status: 'active',
      formatId,
      difficultyId,
      currentRoundIndex: 0,
      rounds: [
        { roundIndex: 0, roundName: 'Quarterfinal', shortLabel: 'QF', rivalId: pool[0].id, status: 'current', rewardGold: 45, rewardSilver: 70 },
        { roundIndex: 1, roundName: 'Semifinal', shortLabel: 'SF', rivalId: pool[1].id, status: 'pending', rewardGold: 75, rewardSilver: 110 },
        { roundIndex: 2, roundName: 'Final', shortLabel: 'FINAL', rivalId: pool[2].id, status: 'pending', rewardGold: 180, rewardSilver: 260 },
      ],
      prizeGold: 300,
      prizeSilver: 440,
      cupsWon,
    };
  }

  function createDefaultNotifications() {
    return [{
      id: 'notif_welcome',
      title: 'Welcome to HANDZO',
      detail: 'Floodlight Cup is live! Win 3 knockout rounds for 300 Gold & 440 Silver.',
      createdAt: new Date().toISOString(),
      tone: 'blue',
      read: false,
    }];
  }

  function hasCompletedSavedAuction() {
    return false;
  }

  function seedStatsFromHistory(rawStats, matchHistory) {
    const s = rawStats || {};
    const hist = Array.isArray(matchHistory) ? matchHistory : [];
    const blitzT3WinsSeed = Number.isFinite(s.blitzT3Wins)
      ? Math.max(0, Math.floor(s.blitzT3Wins))
      : hist.filter((h) => h && h.outcome === 'win' && h.formatId === 'blitz_t3').length;
    const legendWinsSeed = Number.isFinite(s.legendWins)
      ? Math.max(0, Math.floor(s.legendWins))
      : hist.filter((h) => h && h.outcome === 'win' && h.difficultyId === 'legend').length;

    let proLegendStreakSeed = 0;
    let bestProLegendStreakSeed = 0;
    if (Number.isFinite(s.proLegendStreak)) {
      proLegendStreakSeed = Math.max(0, Math.floor(s.proLegendStreak));
    } else {
      for (let i = 0; i < hist.length; i++) {
        const h = hist[i];
        if (!h || (h.difficultyId !== 'pro' && h.difficultyId !== 'legend')) continue;
        if (h.outcome === 'win') proLegendStreakSeed += 1;
        else if (h.outcome === 'loss') break;
      }
    }
    if (Number.isFinite(s.bestProLegendStreak)) {
      bestProLegendStreakSeed = Math.max(proLegendStreakSeed, Math.floor(s.bestProLegendStreak));
    } else {
      let cur = 0;
      let best = proLegendStreakSeed;
      for (let i = hist.length - 1; i >= 0; i--) {
        const h = hist[i];
        if (!h || (h.difficultyId !== 'pro' && h.difficultyId !== 'legend')) continue;
        if (h.outcome === 'win') {
          cur += 1;
          if (cur > best) best = cur;
        } else if (h.outcome === 'loss') {
          cur = 0;
        }
      }
      bestProLegendStreakSeed = best;
    }

    const totalSixesSeed = Number.isFinite(s.totalSixes) ? Math.max(0, Math.floor(s.totalSixes)) : 0;
    const legendWicketsSeed = Number.isFinite(s.legendWickets) ? Math.max(0, Math.floor(s.legendWickets)) : 0;
    const savedAuctionSeed = hasCompletedSavedAuction() ? 1 : 0;
    const auctionDraftsSeed = Number.isFinite(s.auctionDraftsCompleted)
      ? Math.max(savedAuctionSeed, Math.floor(s.auctionDraftsCompleted))
      : savedAuctionSeed;

    return {
      totalSixes: totalSixesSeed,
      blitzT3Wins: blitzT3WinsSeed,
      legendWickets: legendWicketsSeed,
      proLegendStreak: proLegendStreakSeed,
      bestProLegendStreak: bestProLegendStreakSeed,
      legendWins: legendWinsSeed,
      auctionDraftsCompleted: auctionDraftsSeed,
    };
  }

  function createAccount(opts) {
    const freeSkins = HAND_SKINS.filter((s) => s.originalPrice === 0).map((s) => s.id);
    const prefersReduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cleanUser = String(opts.username || 'guest').toLowerCase().trim();
    const id = opts.isGuest ? 'guest_local' : `acc_${cleanUser}`;
    const playerId = opts.playerId ? normalizePlayerId(opts.playerId) : generateUniquePlayerId(opts.existingAccounts || {});
    return {
      id,
      playerId,
      username: cleanUser,
      passcodeHash: opts.passcodeHash || '',
      passcodeSalt: opts.passcodeSalt || '',
      isGuest: Boolean(opts.isGuest),
      displayName: (opts.displayName || 'Night Striker').trim(),
      coins: CONFIG.startingCoins,
      silverCoins: CONFIG.startingSilverCoins,
      unlockedSkins: freeSkins,
      equippedSkin: freeSkins[0] || 'warm_ivory',
      giftsOpened: 0,
      mysteryBoxPity: 0,
      crateTokens: 0,
      dailyAdsDate: getLocalDateKey(),
      dailyAdsUsed: 0,
      activeTeamId: opts.activeTeamId !== undefined ? opts.activeTeamId : null,
      team: opts.team || createDefaultTeam(),
      stats: {
        matches: 0, wins: 0, losses: 0, ties: 0, totalRuns: 0, totalWickets: 0,
        highScore: 0, winStreak: 0, bestStreak: 0, streakTarget: 3,
        totalSixes: 0, blitzT3Wins: 0, legendWickets: 0,
        proLegendStreak: 0, bestProLegendStreak: 0, legendWins: 0,
        auctionDraftsCompleted: hasCompletedSavedAuction() ? 1 : 0,
      },
      matchHistory: [],
      settings: { fastMode: false, haptics: true, reducedMotion: prefersReduced, soundEnabled: true, musicEnabled: true },
      xp: 0,
      tournament: createFloodlightCup(),
      notifications: createDefaultNotifications(),
    };
  }

  function normalizeDailyAds(acc) {
    const today = getLocalDateKey();
    if (acc.dailyAdsDate !== today) {
      acc.dailyAdsDate = today;
      acc.dailyAdsUsed = 0;
    }
    return acc;
  }

  // In-memory only. The server is the source of truth (see online.js).
  function loadLocalStore() {
    return { accounts: {}, teams: {}, activeAccountId: null, rememberLogin: true };
  }

  function saveLocalStore() {
    if (Online) Online.queueSave();
    return true;
  }

  function pickCpuNumber({ difficulty, cpuIsBatting, playerHistory, runsNeeded, ballsLeft, assistOn, playerPicked }) {
    const uniform = () => 1 + Math.floor(Math.random() * 6);
    const counts = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 };
    playerHistory.forEach((n, idx) => {
      if (n >= 1 && n <= 6) counts[n] += idx >= playerHistory.length - 5 ? 2.2 : 1.0;
    });
    const sampleWeighted = (weights) => {
      const total = weights.reduce((a, b) => a + Math.max(0.01, b), 0);
      let r = Math.random() * total;
      for (let i = 0; i < 6; i++) {
        r -= Math.max(0.01, weights[i]);
        if (r <= 0) return i + 1;
      }
      return 6;
    };

    let choice = uniform();
    if (difficulty === 'pro') {
      if (!cpuIsBatting) {
        choice = Math.random() < 0.45 && playerHistory.length >= 2
          ? sampleWeighted([1, 2, 3, 4, 5, 6].map((n) => counts[n]))
          : sampleWeighted([0.9, 1.0, 1.0, 1.25, 1.15, 1.35]);
      } else {
        const lastP = playerHistory[playerHistory.length - 1];
        choice = sampleWeighted([1, 2, 3, 4, 5, 6].map((n) => {
          let w = n >= 4 ? 1.35 : 0.85;
          if (runsNeeded !== null && runsNeeded <= 6) w = n >= runsNeeded ? 1.8 : 0.6;
          else if (ballsLeft !== null && ballsLeft <= 3) w = n >= 4 ? 1.9 : 0.45;
          if (n === lastP) w *= 0.65;
          return w;
        }));
      }
    } else if (difficulty === 'legend') {
      if (!cpuIsBatting) {
        choice = sampleWeighted([1, 2, 3, 4, 5, 6].map((n) => {
          let w = Math.pow(counts[n], 1.45);
          if (runsNeeded !== null && runsNeeded <= 6 && n === runsNeeded) w *= 1.6;
          if (ballsLeft !== null && ballsLeft <= 3 && n >= 5) w *= 1.4;
          return w;
        }));
      } else {
        const maxC = Math.max(...Object.values(counts));
        choice = sampleWeighted([1, 2, 3, 4, 5, 6].map((n) => {
          const threat = counts[n] / Math.max(1, maxC);
          let w = (1.3 - threat * 0.85) * (0.7 + n * 0.16);
          if (runsNeeded !== null && runsNeeded <= 6 && n >= runsNeeded) w *= 1.65;
          else if (ballsLeft !== null && ballsLeft <= 4 && n >= 5) w *= 1.6;
          return Math.max(0.15, w);
        }));
      }
    }

    if (assistOn && !cpuIsBatting && playerPicked !== undefined && choice === playerPicked && Math.random() < CONFIG.assistAiMercy) {
      const others = [1, 2, 3, 4, 5, 6].filter((n) => n !== playerPicked);
      choice = others[Math.floor(Math.random() * others.length)];
    }
    return choice;
  }

  // =========================================================================
  // 7. 60 FPS CANVAS PITCH & 16-FRAME SPRITESHEET FX RENDERER
  // =========================================================================
  const SPRITE_META = {
    ball: { src: './assets/images/cricket_ball_fx_other.png', fw: 512, fh: 512, frames: 16, fps: 12, box: { x: 42, y: 46, w: 430, h: 422 }, drawW: 112, drawH: 110 },
    stumps: { src: './assets/images/stump_bail_fx_other.png', fw: 512, fh: 512, frames: 16, fps: 12, box: { x: 75, y: 44, w: 362, h: 428 }, drawW: 118, drawH: 140 },
    coin: { src: './assets/images/gold_coin_token_other.png', fw: 512, fh: 512, frames: 16, fps: 10, box: { x: 41, y: 45, w: 431, h: 424 }, drawW: 86, drawH: 85 },
    trophy: { src: './assets/images/championship_trophy_other.png', fw: 512, fh: 512, frames: 16, fps: 10, box: { x: 60, y: 84, w: 398, h: 388 }, drawW: 144, drawH: 140 },
  };

  const loadedImgs = {};
  function preloadImage(key, src) {
    const img = new Image();
    img.src = src;
    img.onload = () => { loadedImgs[key] = img; };
    loadedImgs[key] = img;
  }
  preloadImage('bg', './assets/images/stadium_pitch_bg.png');
  Object.entries(SPRITE_META).forEach(([k, m]) => preloadImage(k, m.src));

  const fxState = {
    particles: [],
    shakeTimer: 0,
    shakeIntensity: 0,
    burstKind: 'none',
    burstTimer: 0,
    burstMax: 1.5,
    time: 0,
    urgency: 0,
  };

  function drawSpriteFrame(ctx, key, x, y, w, h, timeSec) {
    const meta = SPRITE_META[key];
    const img = loadedImgs[key];
    if (!meta || !img || !img.complete || img.naturalWidth <= 0) return;
    const frameIdx = Math.floor(timeSec * meta.fps) % meta.frames;
    const perRow = Math.max(1, Math.floor(img.naturalWidth / meta.fw));
    const sx = (frameIdx % perRow) * meta.fw + meta.box.x;
    const sy = Math.floor(frameIdx / perRow) * meta.fh + meta.box.y;
    const scale = Math.min(w / meta.box.w, h / meta.box.h);
    const dw = meta.box.w * scale;
    const dh = meta.box.h * scale;
    ctx.drawImage(img, sx, sy, meta.box.w, meta.box.h, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }

  function triggerCanvasFx(kind, color, shakeAmt = 0) {
    fxState.burstKind = kind;
    fxState.burstMax = kind === 'trophy' ? 3.4 : 1.5;
    fxState.burstTimer = fxState.burstMax;
    const acc = getActiveAccount();
    if (!acc.settings.reducedMotion && shakeAmt > 0) {
      fxState.shakeIntensity = shakeAmt;
      fxState.shakeTimer = 0.36;
    }
    const cx = CONFIG.canvasWidth / 2;
    const cy = CONFIG.canvasHeight / 2;
    const count = kind === 'coins' ? 16 : 24;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const spd = 130 + Math.random() * 270;
      fxState.particles.push({
        x: cx + (Math.random() - 0.5) * 60,
        y: cy + (Math.random() - 0.5) * 40,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (kind === 'coins' ? 120 : 20),
        size: kind === 'coins' ? 38 : 4 + Math.random() * 6,
        color,
        life: 0,
        maxLife: 0.7 + Math.random() * 0.6,
        kind: kind === 'coins' ? 'coin' : 'spark',
      });
    }
  }

  // =========================================================================
  // 8. APPLICATION STATE, ACCOUNT STORE & CLOUD SYNC BOOTSTRAP
  // =========================================================================
  function initStore() {
    const loaded = loadLocalStore();
    if (!loaded.activeAccountId || !loaded.accounts[loaded.activeAccountId]) {
      const nextTeams = { ...loaded.teams };
      let guest = loaded.accounts.guest_local;
      if (!guest) {
        const defTeam = createDefaultTeam();
        const tRec = createTeamRecord(defTeam, 'guest_local', nextTeams);
        nextTeams[tRec.teamId] = tRec;
        guest = createAccount({
          username: 'guest',
          displayName: 'Night Striker',
          isGuest: true,
          existingAccounts: loaded.accounts,
          activeTeamId: tRec.teamId,
          team: teamRecordToCustom(tRec),
        });
      }
      const next = {
        accounts: { ...loaded.accounts, [guest.id]: guest },
        teams: nextTeams,
        activeAccountId: guest.id,
        rememberLogin: loaded.rememberLogin,
      };
      saveLocalStore(next);
      return next;
    }
    saveLocalStore(loaded);
    return loaded;
  }

  let store = initStore();

  // Non-destructively migrate any legacy plain-text passcodes to salted SHA-256
  (async () => {
    let changed = false;
    for (const [id, acc] of Object.entries(store.accounts)) {
      if (Object.prototype.hasOwnProperty.call(acc, 'passcode')) {
        changed = true;
        const plain = typeof acc.passcode === 'string' ? acc.passcode : '';
        if (plain && !acc.passcodeHash) {
          acc.passcodeSalt = acc.passcodeSalt || generateSalt();
          acc.passcodeHash = await hashPasscode(plain, acc.passcodeSalt);
        }
        delete acc.passcode;
        store.accounts[id] = acc;
      }
    }
    if (changed) saveLocalStore(store);
  })();

  function getActiveAccount() {
    const acc = (store.activeAccountId && store.accounts[store.activeAccountId]) || Object.values(store.accounts)[0];
    return normalizeDailyAds(acc);
  }

  function getActiveTeamRecord() {
    const acc = getActiveAccount();
    return acc.activeTeamId && store.teams[acc.activeTeamId] ? store.teams[acc.activeTeamId] : null;
  }

  function createMatchPowerState(skinId) {
    const skin = getSkinById(skinId);
    const tier = Number(skin.tier || 1);
    const tierMeta = skin.tierMeta || (PowersCfg ? PowersCfg.getTierMeta(tier) : { tier: 1, label: 'TIER 1', color: '#00D4FF', glow: 'rgba(0,212,255,0.58)', glowSoft: 'rgba(0,212,255,0.24)' });
    const pwr = skin.power || (PowersCfg ? PowersCfg.getPowerById('second_chance') : { id: 'second_chance', tier: 1, name: 'Second Chance', badge: 'SECOND CHANCE', shortLabel: 'SAVE', phase: 'batting', desc: 'Ignore one OUT while batting.', usesPerMatch: 1 });
    return {
      skinId: skin.id,
      skinName: skin.name,
      rarity: skin.rarity,
      tier: tier,
      tierMeta: tierMeta,
      id: pwr.id,
      name: pwr.name,
      shortLabel: pwr.shortLabel || 'PWR',
      phase: pwr.phase || 'batting',
      badge: pwr.badge || pwr.name.toUpperCase(),
      desc: pwr.desc || '',
      usesLeft: PowersCfg ? PowersCfg.MAX_USES_PER_MATCH : 1,
      armed: false,
      used: false,
      triggeredCount: 0,
    };
  }

  function createEmptyMatch(formatId, difficultyId, rivalId) {
    const equippedId = getActiveAccount().equippedSkin;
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
      skinBonusGold: 0,
      skinBonusSilver: 0,
      skinBonusPct: 0,
      skinBonusName: '',
      crateTokensEarned: 0,
      doubledCoinsClaimed: false,
      matchScoreValue: 0,
      power: createMatchPowerState(equippedId),
      powerCharge: 0,
      powerUsed: false,
      armedPower: null,
      pendingCpuPick: null,
      activeHint: null,
      powerLabelText: '',
      powerPulseActive: false,
      isTournamentMatch: false,
      tournamentRoundIndex: 0,
      isAuctionMatch: false,
      auctionUserTeam: null,
      auctionRivalTeam: null,
    };
  }

  // =========================================================================
  // 8B. OFFLINE TEAM AUCTION ENGINE (LocalStorage Key: handzo_auction_v1)
  // =========================================================================
  function shuffleArr(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function createAuctionPool() {
    const acc = getActiveAccount();
    const userDisplay = (acc.displayName || 'You').trim().slice(0, 22) || 'Night Striker';
    const bats = shuffleArr(AUCTION_PLAYER_CATALOG.filter((p) => p.role === 'BAT')).slice(0, 3);
    const bowls = shuffleArr(AUCTION_PLAYER_CATALOG.filter((p) => p.role === 'BOWL')).slice(0, 3);
    const ars = shuffleArr(AUCTION_PLAYER_CATALOG.filter((p) => p.role === 'ALL-ROUNDER')).slice(0, 3);
    const userCard = {
      id: `ap_you_${Date.now()}`,
      name: userDisplay,
      role: 'ALL-ROUNDER',
      rating: 90,
      basePrice: 100,
      city: acc.team ? acc.team.tag : 'PRO',
      style: 'Captain Material',
      isUser: true,
    };
    const combined = shuffleArr([userCard, ...bats, ...bowls, ...ars]);
    return combined.map((p, idx) => ({ ...p, lotNumber: idx + 1 }));
  }

  function createFreshAuctionState() {
    const rivalMgr = AUCTION_RIVAL_MANAGERS[Math.floor(Math.random() * AUCTION_RIVAL_MANAGERS.length)];
    const pool = createAuctionPool();
    return {
      version: 1,
      status: 'bidding', // 'bidding' | 'complete'
      createdAt: new Date().toISOString(),
      rivalManager: { ...rivalMgr },
      purseStart: AUCTION_PURSE_START,
      userPurse: AUCTION_PURSE_START,
      aiPurse: AUCTION_PURSE_START,
      pool,
      currentIndex: 0,
      currentBid: pool[0].basePrice,
      highestBidder: null, // null | 'user' | 'ai'
      turn: 'user', // 'user' | 'ai'
      userSquad: [],
      aiSquad: [],
      soldLog: [],
      bidHistory: [], // recent bids on current lot
      aiMaxBid: null, // computed per lot
      aiPassedThisLot: false,
    };
  }

  function loadAuctionState() {
    return createFreshAuctionState();
  }

  function saveAuctionState() {}

  function getAuctionMaxBid(purse, squadLen) {
    const slotsLeft = Math.max(0, AUCTION_SQUAD_CAP - squadLen);
    if (slotsLeft <= 0) return 0;
    const reserve = Math.max(0, slotsLeft - 1) * AUCTION_MIN_BASE;
    return Math.max(AUCTION_MIN_BASE, purse - reserve);
  }

  function computeAiMaxBid(player, auc) {
    const maxLegal = getAuctionMaxBid(auc.aiPurse, auc.aiSquad.length);
    if (auc.aiSquad.length >= AUCTION_SQUAD_CAP || maxLegal <= 0) return 0;
    const slotsNeeded = AUCTION_SQUAD_CAP - auc.aiSquad.length;
    const fairShare = auc.aiPurse / Math.max(1, slotsNeeded);
    const ratingFactor = 0.72 + ((player.rating - 75) / 20) * 0.85;
    const hasRoleCount = auc.aiSquad.filter((p) => p.role === player.role).length;
    const roleBonus = hasRoleCount === 0 ? 45 : hasRoleCount === 1 ? 10 : -35;
    const youBonus = player.isUser ? 35 : 0;
    const variance = Math.floor((Math.random() - 0.35) * 90);
    const raw = Math.round((fairShare * ratingFactor + roleBonus + youBonus + variance) / 50) * 50;
    return Math.max(player.basePrice, Math.min(maxLegal, raw));
  }

  function getRoleClass(role) {
    if (role === 'BAT') return 'role-bat';
    if (role === 'BOWL') return 'role-bowl';
    return 'role-ar';
  }

  function renderStarString(rating) {
    const stars = Math.round((rating / 100) * 10) / 2;
    const full = Math.floor(stars);
    const half = stars - full >= 0.5 ? 1 : 0;
    return `${'★'.repeat(Math.min(5, full))}${half ? '½' : ''} ${stars.toFixed(1)}`;
  }

  function getDraftSquadSummary(squad, isUserTeam) {
    const sorted = squad.slice().sort((a, b) => b.rating - a.rating);
    let captain = null;
    if (isUserTeam) {
      captain = squad.find((p) => p.isUser) || sorted[0] || null;
    } else {
      captain = sorted[0] || null;
    }
    const spent = squad.reduce((sum, p) => sum + (p.soldPrice || p.basePrice || 0), 0);
    const avgRating = squad.length > 0 ? Math.round(squad.reduce((sum, p) => sum + p.rating, 0) / squad.length) : 0;
    return { captainId: captain ? captain.id : '', spent, avgRating };
  }

  const appState = {
    gameStatus: 'START', // START | PLAYING | PAUSED | VICTORY | GAME_OVER
    score: 0,
    bootIntroActive: true,
    activeTab: 'dashboard',
    teamSubTab: 'my_team',
    shopSubTab: 'store',
    profileSubTab: 'overview',
    bentoSkinTab: 'shop',
    shopPreviewPose: 6,
    shopSelectedSkinId: getActiveAccount().equippedSkin,
    shopCurrencyFilter: 'all',
    profileSkinPose: 6,
    selectedFormat: 'blitz_t3',
    selectedDifficulty: 'pro',
    selectedRivalId: RIVAL_TEAMS[0].id,
    cupNewFormat: 'blitz_t3',
    cupNewDifficulty: 'pro',
    assistOn: false,
    menuOpen: false,
    helpOpen: false,
    authOpen: false,
    authMode: 'login',
    authError: null,
    authDraft: { identifier: '', username: '', playerId: '', displayName: '', remember: store.rememberLogin },
    supabaseAuthOpen: false,
    supabaseAuthTab: 'signin',
    supabaseAuthBusy: false,
    supabaseAuthStatus: null,
    supabaseAuthDraft: { email: '' },
    supabaseUser: null,
    supabaseAuthListenerBound: false,
    supabaseLastFocusEl: null,
    pendingBuySkinId: null,
    leaveTeamOpen: false,
    searchQuery: '',
    searchOpen: false,
    mobileSearchOpen: false,
    notifOpen: false,
    teamJoinCode: '',
    teamJoinError: null,
    teamInspectedId: null,
    createTeamForm: { name: '', tag: '', color: JERSEY_COLORS[0], emblem: 'crown', captainIdx: 0, players: [getActiveAccount().displayName || 'Captain One', 'Rohan Verma', 'Alex Brooks'], error: null },
    adModal: null,
    adResolver: null,
    adTimerId: null,
    giftCrateModal: null,
    giftCrateTimerId: null,
    giftCrateRafId: null,
    mysteryBoxInFlight: false,
    powerPulseTimerId: null,
    match: createEmptyMatch('blitz_t3', 'pro', RIVAL_TEAMS[0].id),
    matchTimers: [],
    toastTimer: null,
    localMutationVersion: 0,
    auction: loadAuctionState(),
    auctionSideTab: 'queue', // 'queue' | 'sold'
    auctionTimerId: null,
    auctionTurnDeadline: 0,
    auctionLastTickSec: AUCTION_TURN_SECONDS,
    auctionAiTimer: null,
    auctionSoldTimer: null,
    auctionSoldOverlay: null,
    auctionMatchFormat: 'blitz_t3',
    auctionMatchDifficulty: 'pro',
  };

  function announce(text) {
    const el = document.getElementById('live-announcer');
    if (el) el.textContent = text;
  }

  function showToast(msg) {
    const el = document.getElementById('toast-banner');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    if (appState.toastTimer) window.clearTimeout(appState.toastTimer);
    appState.toastTimer = window.setTimeout(() => {
      el.classList.add('hidden');
    }, 2600);
  }

  function triggerHaptic(pattern) {
    if (!getActiveAccount().settings.haptics) return;
    try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (_) {}
  }

  function clearMatchTimers() {
    appState.matchTimers.forEach((id) => window.clearTimeout(id));
    appState.matchTimers = [];
    if (appState.powerPulseTimerId) {
      window.clearTimeout(appState.powerPulseTimerId);
      appState.powerPulseTimerId = null;
    }
  }

  function scheduleMatch(fn, ms) {
    const id = window.setTimeout(() => {
      appState.matchTimers = appState.matchTimers.filter((t) => t !== id);
      fn();
    }, ms);
    appState.matchTimers.push(id);
    return id;
  }

  function syncAudioAndMotionSettings() {
    const acc = getActiveAccount();
    AudioEngine.setMuted(acc.settings.soundEnabled === false);
    document.documentElement.setAttribute('data-reduced-motion', acc.settings.reducedMotion ? 'true' : 'false');
    syncBgmPlayback();
  }

  function syncBgmPlayback() {
    const bgm = document.getElementById('bgm-audio');
    if (!bgm) return;
    const acc = getActiveAccount();
    bgm.volume = CONFIG.defaultMusicVolume;
    const shouldPlay =
      !appState.bootIntroActive &&
      appState.gameStatus === 'PLAYING' &&
      !appState.menuOpen &&
      !appState.adModal &&
      acc.settings.musicEnabled !== false &&
      !document.hidden;
    if (shouldPlay) {
      if (bgm.paused) bgm.play().catch(() => {});
    } else if (!bgm.paused) {
      bgm.pause();
    }
  }

  // Auction turn timer lifecycle helpers (pauses cleanly off-screen/menu/hidden)
  function stopAuctionTimers() {
    if (appState.auctionTimerId) {
      window.clearInterval(appState.auctionTimerId);
      appState.auctionTimerId = null;
    }
    if (appState.auctionAiTimer) {
      window.clearTimeout(appState.auctionAiTimer);
      appState.auctionAiTimer = null;
    }
    if (appState.auctionSoldTimer) {
      window.clearTimeout(appState.auctionSoldTimer);
      appState.auctionSoldTimer = null;
    }
  }

  function isAuctionActivelyRunning() {
    if (Online && Online.inRoom()) return false;
    return (
      !appState.bootIntroActive &&
      appState.gameStatus === 'PLAYING' &&
      appState.activeTab === 'auction' &&
      !appState.menuOpen &&
      !appState.helpOpen &&
      !appState.authOpen &&
      !appState.supabaseAuthOpen &&
      !appState.adModal &&
      !document.hidden &&
      appState.auction.status === 'bidding' &&
      !appState.auctionSoldOverlay
    );
  }

  function updateAuctionTimerDom() {
    const bar = document.getElementById('auction-timer-bar');
    const txt = document.getElementById('auction-timer-text');
    if (!bar && !txt) return;
    const remainingMs = Math.max(0, appState.auctionTurnDeadline - Date.now());
    const secLeft = remainingMs / 1000;
    const pct = Math.max(0, Math.min(100, (remainingMs / (AUCTION_TURN_SECONDS * 1000)) * 100));
    if (bar) {
      bar.style.width = `${pct.toFixed(1)}%`;
      bar.classList.toggle('warn', secLeft <= 5 && secLeft > 2.5);
      bar.classList.toggle('urgent', secLeft <= 2.5);
    }
    if (txt) {
      txt.textContent = `${Math.ceil(secLeft)}s`;
    }
  }

  function startAuctionTurnTimer() {
    if (appState.auctionTimerId) {
      window.clearInterval(appState.auctionTimerId);
      appState.auctionTimerId = null;
    }
    if (!isAuctionActivelyRunning()) return;
    appState.auctionTurnDeadline = Date.now() + AUCTION_TURN_SECONDS * 1000;
    appState.auctionLastTickSec = AUCTION_TURN_SECONDS;
    updateAuctionTimerDom();

    appState.auctionTimerId = window.setInterval(() => {
      if (!isAuctionActivelyRunning()) {
        window.clearInterval(appState.auctionTimerId);
        appState.auctionTimerId = null;
        return;
      }
      const remMs = Math.max(0, appState.auctionTurnDeadline - Date.now());
      const ceilSec = Math.ceil(remMs / 1000);
      if (appState.auction.turn === 'user' && ceilSec <= 3 && ceilSec > 0 && ceilSec < appState.auctionLastTickSec) {
        appState.auctionLastTickSec = ceilSec;
        AudioEngine.playTick();
      }
      updateAuctionTimerDom();
      if (remMs <= 0) {
        window.clearInterval(appState.auctionTimerId);
        appState.auctionTimerId = null;
        if (appState.auction.turn === 'user') {
          showToast('Turn timer expired — auto-passed lot.');
          handleAuctionUserPass(true);
        }
      }
    }, 100);
  }

  function autoAssignIfOneTeamFull() {
    const auc = appState.auction;
    if (auc.status !== 'bidding') return false;
    const lot = auc.pool[auc.currentIndex];
    if (!lot) {
      finishAuction();
      return true;
    }
    if (auc.userSquad.length >= AUCTION_SQUAD_CAP && auc.aiSquad.length < AUCTION_SQUAD_CAP) {
      const price = Math.min(lot.basePrice, Math.max(0, auc.aiPurse));
      awardCurrentLot('ai', price, 'Auto-assigned (Your squad is full 5/5)');
      return true;
    }
    if (auc.aiSquad.length >= AUCTION_SQUAD_CAP && auc.userSquad.length < AUCTION_SQUAD_CAP) {
      const price = Math.min(lot.basePrice, Math.max(0, auc.userPurse));
      awardCurrentLot('user', price, `Auto-assigned (${auc.rivalManager.teamName} full 5/5)`);
      return true;
    }
    return false;
  }

  function finishAuction() {
    stopAuctionTimers();
    const auc = appState.auction;
    auc.status = 'complete';
    auc.turn = 'user';
    appState.auctionSoldOverlay = null;
    saveAuctionState(auc);

    const acc = getActiveAccount();
    const prevUnlockSet = getUnlockReadySkinIds(acc);
    acc.stats.auctionDraftsCompleted = Math.max(0, Math.floor(acc.stats.auctionDraftsCompleted || 0)) + 1;
    saveLocalStore(store);
    notifyNewlyUnlockedSkins(acc, prevUnlockSet);

    AudioEngine.playCrowdCheer();
    triggerHaptic([30, 40, 60]);
    announce(`Team Auction complete! Both 5-player squads are drafted and ready for kickoff against ${auc.rivalManager.teamName}.`);
    if (appState.activeTab === 'auction') renderAuction();
    renderSidebar();
  }

  function advanceToNextAuctionLot() {
    const auc = appState.auction;
    appState.auctionSoldOverlay = null;
    auc.currentIndex += 1;
    if (auc.currentIndex >= auc.pool.length || (auc.userSquad.length >= AUCTION_SQUAD_CAP && auc.aiSquad.length >= AUCTION_SQUAD_CAP)) {
      finishAuction();
      return;
    }
    const nextLot = auc.pool[auc.currentIndex];
    auc.currentBid = nextLot.basePrice;
    auc.highestBidder = null;
    auc.turn = 'user';
    auc.bidHistory = [];
    auc.aiMaxBid = computeAiMaxBid(nextLot, auc);
    auc.aiPassedThisLot = false;
    saveAuctionState(auc);
    announce(`Lot ${nextLot.lotNumber} on the block: ${nextLot.name}, ${nextLot.role}, rating ${nextLot.rating}, base price ${nextLot.basePrice} gold.`);
    if (appState.activeTab === 'auction') renderAuction();
    if (!autoAssignIfOneTeamFull()) {
      startAuctionTurnTimer();
    }
  }

  function awardCurrentLot(winner, price, reasonText) {
    stopAuctionTimers();
    const auc = appState.auction;
    const lot = auc.pool[auc.currentIndex];
    if (!lot) {
      finishAuction();
      return;
    }
    const safePrice = Math.max(0, Math.round(price));
    const soldEntry = { ...lot, soldPrice: safePrice, winner };
    if (winner === 'user') {
      auc.userPurse = Math.max(0, auc.userPurse - safePrice);
      auc.userSquad.push(soldEntry);
    } else {
      auc.aiPurse = Math.max(0, auc.aiPurse - safePrice);
      auc.aiSquad.push(soldEntry);
    }
    auc.soldLog.unshift({
      lotNumber: lot.lotNumber,
      id: lot.id,
      name: lot.name,
      role: lot.role,
      rating: lot.rating,
      isUser: Boolean(lot.isUser),
      winner,
      price: safePrice,
      reason: reasonText || '',
    });
    saveAuctionState(auc);

    appState.auctionSoldOverlay = { player: soldEntry, winner, price: safePrice, reason: reasonText || '' };
    AudioEngine.playGavelSlam();
    triggerHaptic([24, 24, 42]);
    const winnerLabel = winner === 'user' ? 'Your Team' : auc.rivalManager.teamName;
    announce(`SOLD! ${lot.name} goes to ${winnerLabel} for ${safePrice} gold coins.`);
    if (appState.activeTab === 'auction') renderAuction();

    const reduced = getActiveAccount().settings.reducedMotion;
    const isAuto = Boolean(reasonText && reasonText.startsWith('Auto-assigned'));
    const pauseMs = reduced ? 650 : isAuto ? 820 : 1250;
    appState.auctionSoldTimer = window.setTimeout(() => {
      appState.auctionSoldTimer = null;
      advanceToNextAuctionLot();
    }, pauseMs);
  }

  function scheduleAiAuctionDecision() {
    if (appState.auctionAiTimer) window.clearTimeout(appState.auctionAiTimer);
    if (!isAuctionActivelyRunning()) return;
    const auc = appState.auction;
    const lot = auc.pool[auc.currentIndex];
    if (!lot) return;
    auc.turn = 'ai';
    saveAuctionState(auc);
    if (appState.activeTab === 'auction') renderAuction();

    const thinkMs = 700 + Math.floor(Math.random() * 550);
    appState.auctionAiTimer = window.setTimeout(() => {
      appState.auctionAiTimer = null;
      if (!isAuctionActivelyRunning()) return;
      if (auc.aiMaxBid === null || auc.aiMaxBid === undefined) {
        auc.aiMaxBid = computeAiMaxBid(lot, auc);
      }
      const maxLegal = getAuctionMaxBid(auc.aiPurse, auc.aiSquad.length);
      const next50 = auc.highestBidder === null ? lot.basePrice : auc.currentBid + 50;
      const next100 = auc.highestBidder === null ? lot.basePrice + 50 : auc.currentBid + 100;

      const wantsToBid = auc.aiSquad.length < AUCTION_SQUAD_CAP && next50 <= maxLegal && next50 <= auc.aiMaxBid;
      if (!wantsToBid) {
        auc.aiPassedThisLot = true;
        if (auc.highestBidder === 'user') {
          awardCurrentLot('user', auc.currentBid, `${auc.rivalManager.managerName} passed`);
        } else {
          const userNeeds = AUCTION_SQUAD_CAP - auc.userSquad.length;
          const aiNeeds = AUCTION_SQUAD_CAP - auc.aiSquad.length;
          const winner = aiNeeds > userNeeds ? 'ai' : userNeeds > aiNeeds ? 'user' : (auc.aiPurse >= auc.userPurse ? 'ai' : 'user');
          const price = Math.min(lot.basePrice, winner === 'user' ? auc.userPurse : auc.aiPurse);
          awardCurrentLot(winner, price, 'Assigned at base floor (no contest)');
        }
        return;
      }

      const jump100 = next100 <= maxLegal && next100 <= auc.aiMaxBid && (auc.aiMaxBid - next100 >= 100) && Math.random() < 0.34;
      const bidAmt = jump100 ? next100 : next50;
      auc.currentBid = bidAmt;
      auc.highestBidder = 'ai';
      auc.turn = 'user';
      auc.bidHistory.unshift({ bidder: 'ai', amount: bidAmt, label: auc.rivalManager.tag });
      auc.bidHistory = auc.bidHistory.slice(0, 6);
      saveAuctionState(auc);
      AudioEngine.playBidChime();
      triggerHaptic(10);
      announce(`${auc.rivalManager.teamName} bid ${bidAmt} gold for ${lot.name}.`);
      if (appState.activeTab === 'auction') renderAuction();
      startAuctionTurnTimer();
    }, thinkMs);
  }

  function handleAuctionUserBid(step) {
    const auc = appState.auction;
    if (auc.status !== 'bidding' || auc.turn !== 'user' || appState.auctionSoldOverlay) return;
    const lot = auc.pool[auc.currentIndex];
    if (!lot) return;
    if (auc.userSquad.length >= AUCTION_SQUAD_CAP) {
      AudioEngine.playError();
      showToast('Your squad already has 5/5 players!');
      return;
    }
    const maxLegal = getAuctionMaxBid(auc.userPurse, auc.userSquad.length);
    const bidAmt = auc.highestBidder === null
      ? (step === 100 ? lot.basePrice + 50 : lot.basePrice)
      : auc.currentBid + step;

    if (bidAmt > maxLegal || bidAmt > auc.userPurse) {
      AudioEngine.playError();
      showToast(`Exceeds budget cap! Max legal bid is ${maxLegal}G (reserving 50G/slot).`);
      return;
    }

    stopAuctionTimers();
    auc.currentBid = bidAmt;
    auc.highestBidder = 'user';
    auc.bidHistory.unshift({ bidder: 'user', amount: bidAmt, label: 'YOU' });
    auc.bidHistory = auc.bidHistory.slice(0, 6);
    saveAuctionState(auc);
    AudioEngine.playBidChime();
    triggerHaptic(12);
    announce(`You bid ${bidAmt} gold for ${lot.name}.`);

    const aiMaxLegal = getAuctionMaxBid(auc.aiPurse, auc.aiSquad.length);
    if (auc.aiSquad.length >= AUCTION_SQUAD_CAP || auc.currentBid + 50 > aiMaxLegal) {
      awardCurrentLot('user', bidAmt, `${auc.rivalManager.managerName} maxed out`);
      return;
    }
    scheduleAiAuctionDecision();
  }

  function handleAuctionUserPass(fromTimeout = false) {
    const auc = appState.auction;
    if (auc.status !== 'bidding' || auc.turn !== 'user' || appState.auctionSoldOverlay) return;
    const lot = auc.pool[auc.currentIndex];
    if (!lot) return;
    stopAuctionTimers();
    AudioEngine.playClick();

    if (auc.highestBidder === 'ai') {
      awardCurrentLot('ai', auc.currentBid, fromTimeout ? 'Timer expired — passed to AI' : 'You passed');
      return;
    }
    if (auc.highestBidder === 'user') {
      awardCurrentLot('user', auc.currentBid, 'Won on your leading bid');
      return;
    }
    auc.bidHistory.unshift({ bidder: 'pass', amount: 0, label: 'YOU PASSED' });
    auc.bidHistory = auc.bidHistory.slice(0, 6);
    scheduleAiAuctionDecision();
  }

  function resetAuctionSession() {
    stopAuctionTimers();
    appState.auctionSoldOverlay = null;
    appState.auction = createFreshAuctionState();
    saveAuctionState(appState.auction);
    AudioEngine.playConfirm();
    showToast('New 10-player auction pool ready! 1,000G purse reset.');
    announce(`New Team Auction started against ${appState.auction.rivalManager.teamName}.`);
    renderAll();
    if (appState.activeTab === 'auction' && !autoAssignIfOneTeamFull()) {
      startAuctionTurnTimer();
    }
  }

  function syncAuctionLifecycle() {
    if (isAuctionActivelyRunning()) {
      if (appState.auction.aiMaxBid === null && appState.auction.pool[appState.auction.currentIndex]) {
        appState.auction.aiMaxBid = computeAiMaxBid(appState.auction.pool[appState.auction.currentIndex], appState.auction);
      }
      if (!autoAssignIfOneTeamFull()) {
        if (appState.auction.turn === 'ai') {
          if (!appState.auctionAiTimer) scheduleAiAuctionDecision();
        } else if (!appState.auctionTimerId) {
          startAuctionTurnTimer();
        }
      }
    } else {
      stopAuctionTimers();
    }
  }

  function launchAuctionMatch() {
    const auc = appState.auction;
    if (auc.status !== 'complete' || auc.userSquad.length < 5 || auc.aiSquad.length < 5) {
      AudioEngine.playError();
      showToast('Complete the 5v5 draft before launching the match!');
      return;
    }
    const acc = getActiveAccount();
    const userSum = getDraftSquadSummary(auc.userSquad, true);
    const draftedUserTeam = {
      name: `${acc.team.name} (Draft)`,
      tag: acc.team.tag,
      color: acc.team.color,
      emblem: acc.team.emblem,
      captainId: userSum.captainId,
      players: auc.userSquad.map((p) => ({ id: p.id, name: p.name, careerRuns: 0, careerWickets: 0, careerMatches: 0 })),
    };
    const draftedRivalTeam = {
      id: auc.rivalManager.id,
      name: auc.rivalManager.teamName,
      city: auc.rivalManager.city,
      tag: auc.rivalManager.tag,
      color: auc.rivalManager.color,
      emblem: auc.rivalManager.emblem,
      handSkinId: auc.rivalManager.handSkinId,
      roster: auc.aiSquad.map((p) => p.name),
    };
    startNewMatch(appState.auctionMatchFormat, appState.auctionMatchDifficulty, RIVAL_TEAMS[0].id, {
      isAuctionMatch: true,
      auctionUserTeam: draftedUserTeam,
      auctionRivalTeam: draftedRivalTeam,
    });
  }

  function saveDraftAsMyTeam() {
    const auc = appState.auction;
    if (auc.status !== 'complete' || auc.userSquad.length < 5) return;
    const acc = getActiveAccount();
    const userSum = getDraftSquadSummary(auc.userSquad, true);
    const newPlayers = auc.userSquad.map((p, idx) => ({
      id: `dp_${Date.now()}_${idx}`,
      name: p.name.slice(0, 22),
      careerRuns: 0,
      careerWickets: 0,
      careerMatches: 0,
    }));
    const capIdx = Math.max(0, auc.userSquad.findIndex((p) => p.id === userSum.captainId));
    const capId = newPlayers[capIdx] ? newPlayers[capIdx].id : newPlayers[0].id;
    const tRec = getActiveTeamRecord();
    if (tRec) {
      tRec.players = newPlayers;
      tRec.captainId = capId;
      const snap = teamRecordToCustom(tRec);
      Object.values(store.accounts).forEach((m) => { if (m.activeTeamId === tRec.teamId) m.team = snap; });
    } else {
      acc.team = { ...acc.team, players: newPlayers, captainId: capId };
    }
    saveLocalStore(store);
    AudioEngine.playPowerup();
    showToast('Drafted 5-player squad saved to My Team!');
    renderAll();
  }

  function getMatchTeams(m, acc) {
    if (m && m.isAuctionMatch && m.auctionUserTeam && m.auctionRivalTeam) {
      return { pTeam: m.auctionUserTeam, rTeam: m.auctionRivalTeam };
    }
    const rDef = RIVAL_TEAMS.find((r) => r.id === (m ? m.rivalId : appState.selectedRivalId)) || RIVAL_TEAMS[0];
    return { pTeam: acc.team, rTeam: rDef };
  }

  document.addEventListener('visibilitychange', () => {
    syncBgmPlayback();
    syncAuctionLifecycle();
  });
  window.addEventListener('beforeunload', () => {
    stopAuctionTimers();
    stopGiftCrateEffects();
  });

  function getSupabaseSessionInfo() {
    const user = appState.supabaseUser;
    if (user) {
      const meta = user.app_metadata || {};
      const provider = user.is_anonymous ? 'anonymous' : String(meta.provider || 'email').toLowerCase();
      if (provider === 'anonymous' || user.is_anonymous) {
        return { isSignedIn: true, isGuest: true, isRemote: true, label: 'Guest (Anonymous)', badge: 'GUEST', pillTone: 'pill-gold' };
      }
      if (provider === 'google') {
        const label = user.email || (user.user_metadata && (user.user_metadata.full_name || user.user_metadata.name)) || 'Google Player';
        return { isSignedIn: true, isGuest: false, isRemote: true, label, badge: 'GOOGLE', pillTone: 'pill-cyan' };
      }
      return { isSignedIn: true, isGuest: false, isRemote: true, label: user.email || 'Cloud Player', badge: 'EMAIL', pillTone: 'pill-emerald' };
    }
    return null;
  }

  function setSupabaseAuthStatus(tone, text) {
    appState.supabaseAuthStatus = text ? { tone, text } : null;
    const el = document.getElementById('sb-auth-status');
    if (el) {
      el.innerHTML = text ? `<div class="notice-bar notice-${tone}">${esc(text)}</div>` : '';
    }
  }

  function updateCloudStatusPill(status) {
    cloudSyncStatus = status;
    const pill = document.getElementById('cloud-sync-pill');
    const lbl = document.getElementById('cloud-sync-label');
    if (!pill || !lbl) return;
    pill.className = `sync-pill ${status === 'CLOUD SYNCED' ? 'sync-cloud' : 'sync-local'} sync-pill-btn`;
    pill.title = status;
    lbl.textContent = status;
  }

  function requireOnline() {
    if (Online && Online.ready()) return true;
    openSupabaseAuthModal();
    return false;
  }

  // Copy server-owned values over the in-memory account.
  function applyServerState(state) {
    const acc = getActiveAccount();
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
    const free = HAND_SKINS.filter((s) => s.originalPrice === 0).map((s) => s.id);
    acc.coins = state.coins;
    acc.silverCoins = state.silver;
    acc.tickets = state.tickets;
    acc.crateTokens = state.crate_tokens;
    acc.unlockedSkins = Array.from(new Set([...free, ...state.unlocked_skins]));
    acc.giftsOpened = state.gifts_opened;
    acc.mysteryBoxPity = state.pity;
    acc.dailyAdsDate = getLocalDateKey();
    acc.dailyAdsUsed = state.ads_date === today ? state.ads_used : 0;
    acc.stats.wins = state.wins;
    acc.stats.matches = state.matches;
    if (!acc.unlockedSkins.includes(acc.equippedSkin)) acc.equippedSkin = free[0];
  }

  const PROFILE_KEYS = ['displayName', 'equippedSkin', 'xp', 'stats', 'settings', 'tournament', 'matchHistory', 'notifications', 'team', 'activeTeamId'];

  const onlineHooks = {
    status: updateCloudStatusPill,
    toast: (msg) => showToast(msg),
    render: () => renderAll(),
    open: () => { appState.gameStatus = 'PLAYING'; appState.activeTab = 'auction'; renderAll(); },
    name: () => getActiveAccount().displayName,
    tickets: () => getActiveAccount().tickets || 0,
    money: applyServerState,
    user: (user) => {
      appState.supabaseUser = user;
      if (appState.supabaseAuthOpen) renderSupabaseAuthModal();
    },
    load: (state) => {
      const acc = getActiveAccount();
      const doc = state.doc || {};
      PROFILE_KEYS.forEach((k) => { if (doc[k] !== undefined) acc[k] = doc[k]; });
      if (doc.teams) store.teams = doc.teams;
      applyServerState(state);
      appState.shopSelectedSkinId = acc.equippedSkin;
      appState.supabaseAuthOpen = false;
      renderSupabaseAuthModal();
    },
    snapshot: () => {
      const acc = getActiveAccount();
      const doc = { teams: store.teams };
      PROFILE_KEYS.forEach((k) => { doc[k] = acc[k]; });
      return doc;
    },
    play: (members, myTeam, room) => {
      const side = (t) => {
        const captain = t === 'A' ? room.captain_a : room.captain_b;
        const list = members.filter((m) => m.team === t)
          .sort((a, b) => Number(b.user_id === captain) - Number(a.user_id === captain))
          .map((m) => ({ id: m.user_id, name: m.name, careerRuns: 0, careerWickets: 0, careerMatches: 0 }));
        while (list.length < 5) list.push({ id: `cpu_${t}${list.length}`, name: `CPU ${list.length + 1}`, careerRuns: 0, careerWickets: 0, careerMatches: 0 });
        return { name: `Team ${t}`, tag: `T${t}`, color: t === 'A' ? '#F5B942' : '#00D4FF', players: list };
      };
      const mine = side(myTeam);
      const theirs = side(myTeam === 'A' ? 'B' : 'A');
      startNewMatch(appState.auctionMatchFormat, appState.auctionMatchDifficulty, RIVAL_TEAMS[0].id, {
        isAuctionMatch: true,
        auctionUserTeam: { ...mine, emblem: 'bolt', captainId: mine.players[0].id },
        auctionRivalTeam: { ...theirs, id: 'friends', city: 'Friends', emblem: 'shield', handSkinId: 'warm_ivory', roster: theirs.players.map((p) => p.name) },
      });
    },
  };

  function openSupabaseAuthModal() {
    if (!appState.supabaseAuthOpen) {
      appState.supabaseLastFocusEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    appState.supabaseAuthOpen = true;
    appState.supabaseAuthBusy = false;
    appState.supabaseAuthStatus = null;
    renderSupabaseAuthModal();
    window.setTimeout(() => {
      const emailEl = document.getElementById('sb-auth-email');
      const closeEl = document.querySelector('#supabase-auth-card [data-action="close-supabase-auth"]');
      if (emailEl) emailEl.focus();
      else if (closeEl) closeEl.focus();
    }, 30);
  }

  function closeSupabaseAuthModal() {
    appState.supabaseAuthOpen = false;
    appState.supabaseAuthBusy = false;
    renderSupabaseAuthModal();
    const prev = appState.supabaseLastFocusEl;
    appState.supabaseLastFocusEl = null;
    if (prev && prev.isConnected && typeof prev.focus === 'function') {
      try { prev.focus(); } catch (_) {}
    }
  }

  async function handleSupabaseEmailAuth(mode, rawEmail, rawPassword) {
    const email = String(rawEmail || '').trim();
    const password = String(rawPassword || '');
    appState.supabaseAuthDraft.email = email;

    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!emailOk) {
      AudioEngine.playError();
      setSupabaseAuthStatus('crimson', 'Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      AudioEngine.playError();
      setSupabaseAuthStatus('crimson', 'Password must be at least 6 characters.');
      return;
    }

    const client = getSupabaseClient();
    if (!client || !client.auth) {
      AudioEngine.playError();
      setSupabaseAuthStatus('gold', 'ONLINE REQUIRED. Check your connection.');
      return;
    }

    appState.supabaseAuthBusy = true;
    renderSupabaseAuthModal();
    setSupabaseAuthStatus('cyan', mode === 'signup' ? 'Creating cloud account...' : 'Signing in...');

    try {
      const res = mode === 'signup'
        ? await client.auth.signUp({ email, password })
        : await client.auth.signInWithPassword({ email, password });

      appState.supabaseAuthBusy = false;
      if (res && res.error) {
        AudioEngine.playError();
        setSupabaseAuthStatus('crimson', res.error.message || 'Authentication failed. Please try again.');
        renderSupabaseAuthModal();
        return;
      }

      const sessionUser = res && res.data && res.data.session ? res.data.session.user : null;
      const createdUser = res && res.data ? res.data.user : null;

      if (mode === 'signup' && createdUser && !sessionUser) {
        AudioEngine.playConfirm();
        appState.supabaseAuthTab = 'signin';
        appState.supabaseAuthStatus = { tone: 'emerald', text: 'Account created! Check your email to confirm, then sign in.' };
        renderSupabaseAuthModal();
        return;
      }

      if (sessionUser) {
        appState.supabaseUser = sessionUser;
        AudioEngine.playConfirm();
        appState.supabaseAuthStatus = { tone: 'emerald', text: `Signed in as ${sessionUser.email || 'Cloud Player'}.` };
        showToast(`Cloud account signed in: ${sessionUser.email || 'Ready'}`);
        renderSupabaseAuthModal();
        if (appState.activeTab === 'profile') renderProfile();
        return;
      }

      appState.supabaseAuthStatus = { tone: 'cyan', text: 'Request received. Please verify your email or try signing in.' };
      renderSupabaseAuthModal();
    } catch (err) {
      appState.supabaseAuthBusy = false;
      AudioEngine.playError();
      setSupabaseAuthStatus('crimson', (err && err.message) || 'Network error. Check your connection.');
      renderSupabaseAuthModal();
    }
  }

  async function handleSupabaseGoogleAuth() {
    const client = getSupabaseClient();
    if (!client || !client.auth) {
      AudioEngine.playError();
      setSupabaseAuthStatus('gold', 'ONLINE REQUIRED. Check your connection.');
      return;
    }

    appState.supabaseAuthBusy = true;
    renderSupabaseAuthModal();
    setSupabaseAuthStatus('cyan', 'Opening Google sign-in...');

    try {
      const hasHttpOrigin = window.location.origin && window.location.origin !== 'null';
      const redirectTo = hasHttpOrigin
        ? window.location.origin + window.location.pathname + window.location.search
        : window.location.href;
      const res = await client.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo },
      });
      if (res && res.error) {
        appState.supabaseAuthBusy = false;
        AudioEngine.playError();
        setSupabaseAuthStatus('gold', res.error.message || 'Google sign-in is not enabled on this Supabase project yet. Use Email or Guest.');
        renderSupabaseAuthModal();
      }
    } catch (err) {
      appState.supabaseAuthBusy = false;
      AudioEngine.playError();
      setSupabaseAuthStatus('gold', (err && err.message) || 'Google sign-in could not start. Use Email or Play as Guest.');
      renderSupabaseAuthModal();
    }
  }

  async function handleSupabaseGuestAuth() {
    const client = getSupabaseClient();
    if (!client) { setSupabaseAuthStatus('gold', 'ONLINE REQUIRED. Check your connection.'); return; }
    appState.supabaseAuthBusy = true;
    renderSupabaseAuthModal();
    setSupabaseAuthStatus('cyan', 'Starting Guest session...');
    const res = await client.auth.signInAnonymously().catch((error) => ({ error }));
    appState.supabaseAuthBusy = false;
    if (res.error) appState.supabaseAuthStatus = { tone: 'crimson', text: res.error.message || 'Guest sign-in failed.' };
    renderSupabaseAuthModal();
  }

  async function handleSupabaseLogout() {
    const client = getSupabaseClient();
    if (!client) return;
    await Online.flush();
    await client.auth.signOut();
  }

  // =========================================================================
  // 9. MATCH ENGINE (TOSS, 3-SHAKE CADENCE, TWO INNINGS, TOURNAMENT, REWARDS)
  // =========================================================================
  function buildInitialInnings(battingSide, playerTeam, rival) {
    const batterStats = {};
    const bowlerStats = {};
    const batters = battingSide === 'player'
      ? playerTeam.players.map((p) => ({ id: p.id, name: p.name }))
      : rival.roster.map((name, i) => ({ id: `${rival.id}_b_${i}`, name }));
    const bowlers = battingSide === 'player'
      ? rival.roster.map((name, i) => ({ id: `${rival.id}_b_${i}`, name }))
      : playerTeam.players.map((p) => ({ id: p.id, name: p.name }));
    batters.forEach((b) => {
      batterStats[b.id] = { id: b.id, name: b.name, runs: 0, ballsFaced: 0, fours: 0, sixes: 0, isOut: false, ballsBowled: 0, runsConceded: 0, wickets: 0 };
    });
    bowlers.forEach((bw) => {
      bowlerStats[bw.id] = { id: bw.id, name: bw.name, runs: 0, ballsFaced: 0, fours: 0, sixes: 0, isOut: false, ballsBowled: 0, runsConceded: 0, wickets: 0 };
    });
    return { battingSide, runs: 0, wickets: 0, balls: 0, recentBalls: [], batterStats, bowlerStats };
  }

  function startNewMatch(fmtId, diffId, rivalId, meta) {
    if (!requireOnline()) return;
    clearMatchTimers();
    stopAuctionTimers();
    AudioEngine.playConfirm();
    triggerHaptic(15);
    const m = createEmptyMatch(fmtId || appState.selectedFormat, diffId || appState.selectedDifficulty, rivalId || appState.selectedRivalId);
    m.phase = 'toss_call';
    if (meta && meta.isTournament) {
      m.isTournamentMatch = true;
      m.tournamentRoundIndex = meta.roundIndex;
    }
    if (meta && meta.isAuctionMatch && meta.auctionUserTeam && meta.auctionRivalTeam) {
      m.isAuctionMatch = true;
      m.auctionUserTeam = meta.auctionUserTeam;
      m.auctionRivalTeam = meta.auctionRivalTeam;
    }
    m.serverMatch = Online.call('start_match', { p_cup: Boolean(meta && meta.isTournament) })
      .catch((e) => { showToast(`Match will not be rewarded: ${Online.message(e)}`); return null; });
    appState.match = m;
    appState.activeTab = 'play';
    appState.gameStatus = 'PLAYING';
    appState.menuOpen = false;
    document.getElementById('overlay-start').classList.add('hidden');
    document.getElementById('overlay-summary').classList.add('hidden');
    if (window.PlaygroundSDK && typeof window.PlaygroundSDK.startGame === 'function') {
      try { window.PlaygroundSDK.startGame(); } catch (_) {}
    }
    const { rTeam } = getMatchTeams(m, getActiveAccount());
    announce(`Match started against ${rTeam.name}. Call Odd or Even for the toss.`);
    syncBgmPlayback();
    renderAll();
  }

  function runShakeCadence(onReveal) {
    const acc = getActiveAccount();
    if (acc.settings.reducedMotion) {
      appState.match.shakeStep = 0;
      renderPlay();
      scheduleMatch(onReveal, 140);
      return;
    }
    const totalMs = acc.settings.fastMode ? CONFIG.fastShakeDurationMs : CONFIG.shakeDurationMs;
    const stepMs = Math.max(85, Math.floor(totalMs / 3));

    appState.match.shakeStep = 1;
    AudioEngine.playThud();
    triggerHaptic(10);
    renderPlay();

    scheduleMatch(() => {
      appState.match.shakeStep = 2;
      AudioEngine.playThud();
      triggerHaptic(10);
      renderPlay();
    }, stepMs);

    scheduleMatch(() => {
      appState.match.shakeStep = 3;
      AudioEngine.playThud();
      triggerHaptic(14);
      renderPlay();
    }, stepMs * 2);

    scheduleMatch(() => {
      appState.match.shakeStep = 0;
      onReveal();
    }, stepMs * 3);
  }

  function handleCallToss(call) {
    if (appState.match.phase !== 'toss_call') return;
    AudioEngine.playConfirm();
    triggerHaptic(12);
    appState.match.tossCall = call;
    appState.match.phase = 'toss_pick';
    appState.match.playerHandValue = 0;
    appState.match.cpuHandValue = 0;
    announce(`You called ${call.toUpperCase()}. Pick 1 to 6 fingers for the toss.`);
    renderPlay();
  }

  function beginInnings(inningsNumber, playerRole, prevInnings1) {
    const m = appState.match;
    const { pTeam, rTeam } = getMatchTeams(m, getActiveAccount());
    const battingSide = playerRole === 'bat' ? 'player' : 'cpu';
    const inn = buildInitialInnings(battingSide, pTeam, rTeam);
    const target = inningsNumber === 2 && prevInnings1 ? prevInnings1.runs + 1 : null;

    AudioEngine.playConfirm();
    m.inningsNumber = inningsNumber;
    m.innings1 = inningsNumber === 2 ? (prevInnings1 || m.innings1) : null;
    m.currentInnings = inn;
    m.target = target;
    m.phase = 'ball_pick';
    m.playerHandValue = 0;
    m.cpuHandValue = 0;
    m.pendingCpuPick = null;
    m.activeHint = null;
    if (!m.armedPower) m.powerLabelText = '';
    m.lastCallout = {
      text: inningsNumber === 1 ? (playerRole === 'bat' ? 'YOU BAT FIRST!' : 'YOU BOWL FIRST!') : `TARGET: ${target}`,
      subtext: playerRole === 'bat' ? 'Pick 1-6 to score — avoid matching the bowler!' : 'Match the batter’s finger pick to take a WICKET!',
      tone: 'azure',
    };
    triggerCanvasFx('ball', '#00D4FF', 0);
    announce(inningsNumber === 1 ? `Innings 1 underway. You are ${playerRole === 'bat' ? 'batting' : 'bowling'}.` : `Innings 2 chase! Target is ${target} runs.`);
    renderHud();
    renderPlay();
  }

  function handleTossFingerPick(playerNum) {
    const m = appState.match;
    if (m.phase !== 'toss_pick' || !m.tossCall) return;
    const cpuNum = 1 + Math.floor(Math.random() * 6);
    const sum = playerNum + cpuNum;
    const isOdd = sum % 2 === 1;
    const playerWonToss = (m.tossCall === 'odd' && isOdd) || (m.tossCall === 'even' && !isOdd);

    AudioEngine.playClick();
    m.phase = 'toss_shaking';
    m.tossPlayerPick = playerNum;
    m.tossCpuPick = cpuNum;
    m.playerHandValue = 0;
    m.cpuHandValue = 0;
    m.lastCallout = null;
    renderPlay();

    runShakeCadence(() => {
      const cpuChoice = Math.random() < 0.52 ? 'bat' : 'bowl';
      if (playerWonToss) {
        AudioEngine.playPowerup();
        triggerCanvasFx('ball', '#22C55E', 0);
      } else {
        AudioEngine.playClick();
        triggerCanvasFx('ball', '#F5B942', 0);
      }
      const { rTeam: rival } = getMatchTeams(m, getActiveAccount());
      m.phase = 'toss_result';
      m.tossWinner = playerWonToss ? 'player' : 'cpu';
      m.playerHandValue = playerNum;
      m.cpuHandValue = cpuNum;
      m.lastCallout = {
        text: playerWonToss ? 'YOU WON THE TOSS!' : `${rival.tag} WON TOSS`,
        subtext: `${playerNum} + ${cpuNum} = ${sum} (${isOdd ? 'ODD' : 'EVEN'})${playerWonToss ? ' · Choose Bat or Bowl' : ` · ${rival.name} chose to ${cpuChoice.toUpperCase()} first`}`,
        tone: playerWonToss ? 'emerald' : 'amber',
      };
      announce(m.lastCallout.text + '. ' + m.lastCallout.subtext);
      renderPlay();

      if (!playerWonToss) {
        const playerRole = cpuChoice === 'bat' ? 'bowl' : 'bat';
        scheduleMatch(() => {
          if (appState.match.phase === 'toss_result') beginInnings(1, playerRole);
        }, 1850);
      }
    });
  }

  function triggerPowerPulse(labelText) {
    const m = appState.match;
    if (appState.powerPulseTimerId) {
      window.clearTimeout(appState.powerPulseTimerId);
      appState.powerPulseTimerId = null;
    }
    m.powerPulseActive = true;
    if (labelText !== undefined) m.powerLabelText = labelText;
    appState.powerPulseTimerId = window.setTimeout(() => {
      appState.powerPulseTimerId = null;
      appState.match.powerPulseActive = false;
      if (!appState.match.armedPower && !appState.match.activeHint) {
        appState.match.powerLabelText = '';
      }
      if (appState.activeTab === 'play' && appState.match.phase !== 'setup') {
        renderPlay();
      }
    }, 950);
  }

  function handleBallFingerPick(playerNum) {
    const m = appState.match;
    if (m.phase !== 'ball_pick' || !m.currentInnings) return;
    const fmt = MATCH_FORMATS.find((f) => f.id === m.formatId) || MATCH_FORMATS[2];
    const inn = m.currentInnings;
    const cpuIsBatting = inn.battingSide === 'cpu';
    const runsNeeded = m.inningsNumber === 2 && m.target !== null ? Math.max(0, m.target - inn.runs) : null;
    const ballsLeft = fmt.maxBalls !== null ? Math.max(0, fmt.maxBalls - inn.balls) : null;

    // Honor pre-committed CPU pick whenever Peek or Wicket Lock was triggered!
    const cpuNum = Number.isInteger(m.pendingCpuPick) && m.pendingCpuPick >= 1 && m.pendingCpuPick <= 6
      ? m.pendingCpuPick
      : pickCpuNumber({
          difficulty: m.difficultyId,
          cpuIsBatting,
          playerHistory: m.playerPickHistory,
          runsNeeded,
          ballsLeft,
          assistOn: appState.assistOn,
          playerPicked: playerNum,
        });

    m.pendingCpuPick = null;
    m.activeHint = null;
    if (!m.armedPower && !m.powerPulseActive) m.powerLabelText = '';

    AudioEngine.playClick();
    m.phase = 'ball_shaking';
    m.playerHandValue = 0;
    m.cpuHandValue = 0;
    m.lastCallout = null;
    renderPlay();

    runShakeCadence(() => {
      const activeInn = appState.match.currentInnings;
      if (!activeInn) return;
      const battingSide = activeInn.battingSide;
      const isMatch = playerNum === cpuNum;
      const batterList = Object.values(activeInn.batterStats);
      const bowlerList = Object.values(activeInn.bowlerStats);
      const currentBatter = batterList[activeInn.wickets % Math.max(1, batterList.length)];
      const currentBowler = bowlerList[Math.floor(activeInn.balls / 6) % Math.max(1, bowlerList.length)];

      activeInn.balls += 1;
      let runsAwarded = 0;
      let callout;

      let ballIsWicket = isMatch;
      let ballLabel = isMatch ? 'W' : '';
      let powerTag = '';
      const pwr = m.power;

      // Advance power charge ring (0 -> CHARGE_BALLS_REQUIRED) on every legal ball
      const chargeReq = PowersCfg ? PowersCfg.CHARGE_BALLS_REQUIRED : 6;
      if (!m.powerUsed && !m.armedPower) {
        m.powerCharge = Math.min(chargeReq, (m.powerCharge || 0) + 1);
      }

      if (isMatch) {
        if (battingSide === 'player' && !m.powerUsed && m.armedPower === 'second_chance') {
          // Second Chance: convert OUT to dot ball (0 runs), keep wicket intact!
          ballIsWicket = false;
          m.armedPower = null;
          m.powerUsed = true;
          if (pwr) { pwr.armed = false; pwr.used = true; pwr.usesLeft = 0; pwr.triggeredCount += 1; }
          if (currentBatter) { currentBatter.ballsFaced += 1; }
          if (currentBowler) { currentBowler.ballsBowled += 1; }
          runsAwarded = 0;
          powerTag = 'SAVE';
          ballLabel = '0';
          triggerPowerPulse('OUT SAVED!');
          AudioEngine.playShieldBlock();
          triggerCanvasFx('ball', '#00D4FF', 6);
          triggerHaptic([20, 20, 30]);
          callout = { text: 'SECOND CHANCE!', subtext: `OUT blocked on ${playerNum}! Converted to dot ball (0 runs).`, tone: 'azure' };
        } else {
          activeInn.wickets += 1;
          if (currentBatter) { currentBatter.ballsFaced += 1; currentBatter.isOut = true; }
          if (currentBowler) { currentBowler.ballsBowled += 1; currentBowler.wickets += 1; }
          if (battingSide === 'player') {
            AudioEngine.playStumpClash();
            AudioEngine.playError();
            triggerCanvasFx('stumps', '#EF4444', 12);
            triggerHaptic([35, 30, 55]);
            callout = { text: 'OUT!', subtext: `Bowled on ${playerNum}! ${currentBatter ? currentBatter.name : 'Batter'} departs for ${currentBatter ? currentBatter.runs : 0}`, tone: 'crimson' };
          } else {
            if (m.difficultyId === 'legend') {
              const acc = getActiveAccount();
              acc.stats.legendWickets = Math.max(0, Math.floor(acc.stats.legendWickets || 0)) + 1;
              saveLocalStore(store);
            }
            AudioEngine.playStumpClash();
            AudioEngine.playPowerup();
            triggerCanvasFx('stumps', '#22C55E', 10);
            triggerHaptic([25, 25, 45]);
            callout = { text: 'WICKET!', subtext: `Clean bowled on ${cpuNum}! ${currentBowler ? currentBowler.name : 'Bowler'} strikes!`, tone: 'emerald' };
          }
        }
      } else {
        let doubleRunTriggered = false;
        if (battingSide === 'player' && !m.powerUsed && m.armedPower === 'double_strike') {
          doubleRunTriggered = true;
          m.armedPower = null;
          m.powerUsed = true;
          if (pwr) { pwr.armed = false; pwr.used = true; pwr.usesLeft = 0; pwr.triggeredCount += 1; }
          runsAwarded = playerNum * 2;
          powerTag = '2X';
          ballLabel = `${runsAwarded}*`;
          triggerPowerPulse(`2× +${runsAwarded}!`);
        } else {
          runsAwarded = battingSide === 'player' ? playerNum : cpuNum;
          ballLabel = String(runsAwarded);
        }

        activeInn.runs += runsAwarded;
        if (currentBatter) {
          currentBatter.runs += runsAwarded;
          currentBatter.ballsFaced += 1;
          if (!doubleRunTriggered && runsAwarded === 4) currentBatter.fours += 1;
          if (runsAwarded >= 6) currentBatter.sixes += 1;
        }
        if (currentBowler) {
          currentBowler.ballsBowled += 1;
          currentBowler.runsConceded += runsAwarded;
        }

        if (battingSide === 'player' && playerNum === 6) {
          const acc = getActiveAccount();
          acc.stats.totalSixes = Math.max(0, Math.floor(acc.stats.totalSixes || 0)) + 1;
          saveLocalStore(store);
        }

        if (doubleRunTriggered) {
          AudioEngine.playBatCrack();
          AudioEngine.playDoubleRun();
          triggerCanvasFx('ball', '#A855F7', 10);
          triggerHaptic([20, 18, 36]);
          callout = { text: `DOUBLE STRIKE! +${runsAwarded}`, subtext: `${playerNum} × 2 runs scored by ${currentBatter ? currentBatter.name : 'Batter'}!`, tone: 'amber' };
        } else if (runsAwarded === 6) {
          AudioEngine.playBatCrack();
          AudioEngine.playSixStinger();
          triggerCanvasFx('ball', battingSide === 'player' ? '#F5B942' : '#EF4444', 9);
          triggerHaptic([20, 20, 35]);
          callout = { text: 'SIX!', subtext: battingSide === 'player' ? `Massive thumbs-up maximum by ${currentBatter ? currentBatter.name : 'Batter'}!` : `Rival smashes 6! (${cpuNum} vs ${playerNum})`, tone: battingSide === 'player' ? 'amber' : 'crimson' };
        } else if (runsAwarded === 4) {
          AudioEngine.playBatCrack();
          AudioEngine.playPowerup();
          triggerCanvasFx('ball', battingSide === 'player' ? '#22C55E' : '#F5B942', 5);
          triggerHaptic(22);
          callout = { text: 'FOUR!', subtext: battingSide === 'player' ? 'Cracking boundary to the rope!' : 'Rival finds the gap for 4!', tone: battingSide === 'player' ? 'emerald' : 'amber' };
        } else {
          AudioEngine.playBatCrack();
          triggerHaptic(10);
          callout = { text: `+${runsAwarded} ${runsAwarded === 1 ? 'RUN' : 'RUNS'}`, subtext: battingSide === 'player' ? `${currentBatter ? currentBatter.name : 'Batter'} rotates the strike` : `Rival adds ${runsAwarded} (${cpuNum} vs your ${playerNum})`, tone: 'azure' };
        }
      }

      activeInn.recentBalls.push({
        ballNumber: activeInn.balls,
        playerPick: playerNum,
        cpuPick: cpuNum,
        runsAwarded,
        isWicket: ballIsWicket,
        label: ballLabel || (ballIsWicket ? 'W' : String(runsAwarded)),
        powerTag,
        battingSide,
      });
      if (activeInn.recentBalls.length > 6) activeInn.recentBalls.shift();

      m.playerPickHistory.push(playerNum);
      if (m.playerPickHistory.length > 24) m.playerPickHistory.shift();

      if (battingSide === 'player' && runsAwarded > 0) appState.score += runsAwarded;
      else if (battingSide === 'cpu' && ballIsWicket) appState.score += 5;

      const outOfWickets = activeInn.wickets >= fmt.maxWickets;
      const outOfBalls = fmt.maxBalls !== null && activeInn.balls >= fmt.maxBalls;
      const chaseDone = m.inningsNumber === 2 && m.target !== null && activeInn.runs >= m.target;
      const inningsEnded = outOfWickets || outOfBalls || chaseDone;

      m.phase = 'ball_reveal';
      m.playerHandValue = playerNum;
      m.cpuHandValue = cpuNum;
      m.lastCallout = callout;

      announce(`${callout.text} ${callout.subtext}. Score ${activeInn.runs} for ${activeInn.wickets} in ${formatOvers(activeInn.balls)} overs.`);
      renderHud();
      renderPlay();

      const delay = getActiveAccount().settings.fastMode ? 650 : 1050;
      scheduleMatch(() => {
        if (appState.match.phase !== 'ball_reveal') return;
        if (!inningsEnded) {
          appState.match.phase = 'ball_pick';
          renderPlay();
          return;
        }
        if (m.inningsNumber === 1) {
          m.phase = 'innings_break';
          m.innings1 = activeInn;
          m.target = activeInn.runs + 1;
          m.armedPower = null;
          if (m.power) m.power.armed = false;
          m.pendingCpuPick = null;
          m.activeHint = null;
          announce(`Innings 1 complete! Total ${activeInn.runs} for ${activeInn.wickets}. Target is ${m.target}.`);
          renderPlay();
        } else {
          const inn1 = m.innings1 || activeInn;
          const target = m.target || inn1.runs + 1;
          const { pTeam: myTeam, rTeam: rival } = getMatchTeams(m, getActiveAccount());
          const playerChasing = activeInn.battingSide === 'player';
          let outcome, headline, detail;
          if (activeInn.runs >= target) {
            const wktsRem = Math.max(1, fmt.maxWickets - activeInn.wickets);
            if (playerChasing) {
              outcome = 'win';
              headline = 'VICTORY! CHASE COMPLETE';
              detail = `${myTeam.name} won by ${wktsRem} ${wktsRem === 1 ? 'wicket' : 'wickets'}!`;
            } else {
              outcome = 'loss';
              headline = 'DEFEAT UNDER THE LIGHTS';
              detail = `${rival.name} chased the target with ${wktsRem} ${wktsRem === 1 ? 'wicket' : 'wickets'} in hand.`;
            }
          } else if (activeInn.runs === target - 1) {
            outcome = 'tie';
            headline = 'THRILLING MATCH TIE!';
            detail = `Both teams finished dead level on ${activeInn.runs} runs!`;
          } else {
            const margin = target - 1 - activeInn.runs;
            if (!playerChasing) {
              outcome = 'win';
              headline = 'VICTORY! TOTAL DEFENDED';
              detail = `${myTeam.name} defended cleanly by ${margin} ${margin === 1 ? 'run' : 'runs'}!`;
            } else {
              outcome = 'loss';
              headline = 'FELL SHORT IN THE CHASE';
              detail = `${rival.name} won by ${margin} ${margin === 1 ? 'run' : 'runs'}.`;
            }
          }
          finalizeMatch(inn1, activeInn, outcome, headline, detail);
        }
      }, delay);
    });
  }

  function finalizeMatch(inn1, inn2, outcome, headline, detail) {
    const m = appState.match;
    const fmt = MATCH_FORMATS.find((f) => f.id === m.formatId) || MATCH_FORMATS[2];
    const diff = DIFFICULTY_TIERS.find((d) => d.id === m.difficultyId) || DIFFICULTY_TIERS[1];
    const acc = getActiveAccount();
    const { pTeam: matchPlayerTeam, rTeam: rival } = getMatchTeams(m, acc);

    // Tough Economy payouts from HandzoEconomyConfig (win = 20, tie = 10, loss = 5)
    const ecoReward = EcoCfg ? EcoCfg.getMatchReward(outcome) : { coins: outcome === 'win' ? 20 : outcome === 'tie' ? 10 : 5, silver: outcome === 'win' ? 20 : outcome === 'tie' ? 10 : 5 };
    const earnedCoins = ecoReward.coins;
    const earnedSilver = ecoReward.silver;
    const matchPower = m.power || createMatchPowerState(acc.equippedSkin);
    const bonusRate = 0;
    const skinBonusGold = 0;
    const skinBonusSilver = 0;
    const crateTokensEarned = 0;

    const pBat = inn1.battingSide === 'player' ? inn1 : inn2;
    const pBowl = inn1.battingSide === 'cpu' ? inn1 : inn2;
    const pRuns = pBat.runs;
    const pWkts = pBowl.wickets;
    const bonusPts = outcome === 'win' ? CONFIG.victoryBonusPoints : 0;
    const matchPoints = pRuns + pWkts * 5 + bonusPts;

    const rec = {
      id: `m_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      playedAt: new Date().toISOString(),
      rivalId: rival.id,
      rivalName: rival.name,
      rivalTag: rival.tag,
      formatId: m.formatId,
      difficultyId: m.difficultyId,
      playerRuns: pBat.runs,
      playerWickets: pBat.wickets,
      playerOvers: formatOvers(pBat.balls),
      rivalRuns: pBowl.runs,
      rivalWickets: pBowl.wickets,
      rivalOvers: formatOvers(pBowl.balls),
      outcome,
      playedByName: acc.displayName,
      teamName: matchPlayerTeam.name,
      teamTag: matchPlayerTeam.tag,
    };

    const applyRosterStats = (players) => players.map((p) => {
      const bs = pBat.batterStats[p.id];
      const bws = pBowl.bowlerStats[p.id];
      return {
        ...p,
        careerRuns: p.careerRuns + (bs ? bs.runs : 0),
        careerWickets: p.careerWickets + (bws ? bws.wickets : 0),
        careerMatches: p.careerMatches + 1,
      };
    });

    if (!m.isAuctionMatch) {
      acc.team.players = applyRosterStats(acc.team.players);
    }

    const prevStreak = acc.stats.winStreak || 0;
    const prevTarget = Math.max(1, acc.stats.streakTarget || 3);
    const nextStreak = outcome === 'win' ? prevStreak + 1 : outcome === 'loss' ? 0 : prevStreak;
    const nextTarget = Math.max(prevTarget, nextStreak >= prevTarget ? prevTarget + 2 : prevTarget);

    let bonusXp = (outcome === 'win' ? 120 : outcome === 'tie' ? 65 : 35) + Math.floor(pRuns / 2);
    let cupGoldBonus = 0;
    let cupSilverBonus = 0;

    acc.notifications.unshift({
      id: `n_m_${Date.now()}`,
      title: outcome === 'win' ? `Victory vs ${rival.name}` : outcome === 'tie' ? `Match Tied vs ${rival.name}` : `Defeat vs ${rival.name}`,
      detail: `${acc.team.tag} ${pBat.runs}/${pBat.wickets} vs ${rival.tag} ${pBowl.runs}/${pBowl.wickets} · +${earnedCoins}G +${earnedSilver}S${crateTokensEarned > 0 ? ` +${crateTokensEarned} Crate Token${crateTokensEarned > 1 ? 's' : ''}` : ''}`,
      createdAt: new Date().toISOString(),
      tone: outcome === 'win' ? 'emerald' : outcome === 'tie' ? 'gold' : 'crimson',
      read: false,
    });

    // Advance 3-round Floodlight Knockout Cup
    if (m.isTournamentMatch && acc.tournament && acc.tournament.status === 'active') {
      const rIdx = m.tournamentRoundIndex !== undefined ? m.tournamentRoundIndex : acc.tournament.currentRoundIndex;
      const rd = acc.tournament.rounds[rIdx];
      if (rd) {
        rd.playerScore = `${pBat.runs}/${pBat.wickets}`;
        rd.rivalScore = `${pBowl.runs}/${pBowl.wickets}`;
        if (outcome === 'win') {
          rd.status = 'won';
          cupGoldBonus += rd.rewardGold;
          cupSilverBonus += rd.rewardSilver;
          bonusXp += 80;
          if (rIdx + 1 < acc.tournament.rounds.length) {
            acc.tournament.rounds[rIdx + 1].status = 'current';
            acc.tournament.currentRoundIndex = rIdx + 1;
            acc.notifications.unshift({
              id: `n_cup_${Date.now()}`,
              title: 'Cup Round Won!',
              detail: `Advanced to ${acc.tournament.rounds[rIdx + 1].roundName}! Bonus +${rd.rewardGold}G / +${rd.rewardSilver}S.`,
              createdAt: new Date().toISOString(),
              tone: 'gold',
              read: false,
            });
          } else {
            bonusXp += 200;
            acc.tournament.status = 'won';
            acc.tournament.cupsWon = (acc.tournament.cupsWon || 0) + 1;
            acc.notifications.unshift({
              id: `n_cupw_${Date.now()}`,
              title: 'FLOODLIGHT CUP CHAMPIONS!',
              detail: `Swept the Finals! Trophy #${acc.tournament.cupsWon} +${rd.rewardGold}G / +${rd.rewardSilver}S!`,
              createdAt: new Date().toISOString(),
              tone: 'gold',
              read: false,
            });
          }
        } else if (outcome === 'loss') {
          rd.status = 'lost';
          acc.tournament.status = 'eliminated';
          acc.notifications.unshift({
            id: `n_cupl_${Date.now()}`,
            title: `Eliminated in ${rd.roundName}`,
            detail: 'Start a fresh Floodlight Cup bracket anytime.',
            createdAt: new Date().toISOString(),
            tone: 'crimson',
            read: false,
          });
        }
      }
    }

    const prevUnlockSet = getUnlockReadySkinIds(acc);
    acc.coins += earnedCoins + cupGoldBonus;
    acc.silverCoins += earnedSilver + cupSilverBonus;
    acc.crateTokens = Math.max(0, Math.floor(acc.crateTokens || 0)) + crateTokensEarned;
    acc.xp = (acc.xp || 0) + bonusXp;
    acc.matchHistory = [rec, ...(acc.matchHistory || [])].slice(0, 25);
    acc.stats.matches += 1;
    if (outcome === 'win') acc.stats.wins += 1;
    else if (outcome === 'loss') acc.stats.losses += 1;
    else acc.stats.ties += 1;
    acc.stats.totalRuns += pRuns;
    acc.stats.totalWickets += pWkts;
    acc.stats.highScore = Math.max(acc.stats.highScore || 0, pRuns);
    acc.stats.winStreak = nextStreak;
    acc.stats.bestStreak = Math.max(acc.stats.bestStreak || 0, nextStreak);
    acc.stats.streakTarget = nextTarget;
    if (outcome === 'win' && m.formatId === 'blitz_t3') {
      acc.stats.blitzT3Wins = Math.max(0, Math.floor(acc.stats.blitzT3Wins || 0)) + 1;
    }
    if (outcome === 'win' && m.difficultyId === 'legend') {
      acc.stats.legendWins = Math.max(0, Math.floor(acc.stats.legendWins || 0)) + 1;
    }
    if (m.difficultyId === 'pro' || m.difficultyId === 'legend') {
      const curPL = Math.max(0, Math.floor(acc.stats.proLegendStreak || 0));
      if (outcome === 'win') {
        const nextPL = curPL + 1;
        acc.stats.proLegendStreak = nextPL;
        acc.stats.bestProLegendStreak = Math.max(Math.floor(acc.stats.bestProLegendStreak || 0), nextPL);
      } else if (outcome === 'loss') {
        acc.stats.proLegendStreak = 0;
      }
    }
    notifyNewlyUnlockedSkins(acc, prevUnlockSet);
    acc.notifications = acc.notifications.slice(0, 15);

    if (acc.activeTeamId && store.teams[acc.activeTeamId]) {
      const tRec = store.teams[acc.activeTeamId];
      tRec.players = applyRosterStats(tRec.players);
      tRec.stats.matches += 1;
      if (outcome === 'win') tRec.stats.wins += 1;
      else if (outcome === 'loss') tRec.stats.losses += 1;
      else tRec.stats.ties += 1;
      tRec.stats.totalRuns += pRuns;
      tRec.stats.totalWickets += pWkts;
      tRec.matchHistory = [rec, ...(tRec.matchHistory || [])].slice(0, 25);
      const snap = teamRecordToCustom(tRec);
      Object.values(store.accounts).forEach((member) => {
        if (member.activeTeamId === acc.activeTeamId) member.team = snap;
      });
    }

    appState.localMutationVersion += 1;
    saveLocalStore(store);

    // The server grants the real reward and overwrites the optimistic totals above.
    m.serverMatch.then(async (id) => {
      if (!id) return;
      m.serverMatchId = id;
      applyServerState(await Online.call('finish_match', { p_match: id, p_outcome: outcome }));
      renderAll();
    }).catch((e) => showToast(`Reward not saved: ${Online.message(e)}`));

    if (outcome === 'win') {
      AudioEngine.playVictory();
      triggerCanvasFx('trophy', '#F5B942', 0);
      triggerHaptic([30, 40, 60]);
    } else {
      AudioEngine.playDefeat();
      triggerCanvasFx('coins', '#00D4FF', 0);
      triggerHaptic([40, 30, 40]);
    }

    m.phase = 'summary';
    m.innings1 = inn1;
    m.currentInnings = inn2;
    m.result = outcome;
    m.resultHeadline = headline;
    m.resultDetail = detail;
    m.baseCoinsEarned = earnedCoins;
    m.baseSilverEarned = earnedSilver;
    m.skinBonusGold = skinBonusGold;
    m.skinBonusSilver = skinBonusSilver;
    m.skinBonusPct = Math.round(bonusRate * 100);
    m.skinBonusName = matchPower.skinName || '';
    m.crateTokensEarned = crateTokensEarned;
    m.doubledCoinsClaimed = false;
    m.matchScoreValue = matchPoints;

    appState.score += matchPoints;
    appState.gameStatus = outcome === 'win' ? 'VICTORY' : 'GAME_OVER';
    announce(`${headline}. ${detail}. Earned ${earnedCoins} gold coins and ${earnedSilver} silver coins${crateTokensEarned > 0 ? ` plus ${crateTokensEarned} free Crate Token${crateTokensEarned > 1 ? 's' : ''}` : ''}.`);
    syncBgmPlayback();
    renderAll();
    renderSummaryModal();
  }

  // =========================================================================
  // 10. REWARDED AD SYSTEM (showRewardedAd(reason) — 5s Countdown)
  // =========================================================================
  function showRewardedAd(reason) {
    return new Promise((resolve) => {
      if (appState.adResolver) appState.adResolver(false);
      appState.adResolver = resolve;
      appState.adModal = { reason, secondsLeft: CONFIG.adCountdownSeconds, totalSeconds: CONFIG.adCountdownSeconds };
      syncBgmPlayback();
      renderAdModal();
      tickAdCountdown();
    });
  }

  function tickAdCountdown() {
    if (appState.adTimerId) window.clearTimeout(appState.adTimerId);
    if (!appState.adModal || appState.adModal.secondsLeft <= 0) return;
    appState.adTimerId = window.setTimeout(() => {
      if (!appState.adModal) return;
      appState.adModal.secondsLeft = Math.max(0, appState.adModal.secondsLeft - 1);
      renderAdModal();
      if (appState.adModal.secondsLeft > 0) tickAdCountdown();
    }, 1000);
  }

  function closeRewardedAd(completed) {
    if (appState.adTimerId) window.clearTimeout(appState.adTimerId);
    appState.adTimerId = null;
    appState.adModal = null;
    document.getElementById('overlay-ad').classList.add('hidden');
    const resolver = appState.adResolver;
    appState.adResolver = null;
    syncBgmPlayback();
    if (resolver) resolver(completed);
  }

  async function handleHeaderWatchAd() {
    if (!requireOnline()) return;
    const acc = getActiveAccount();
    const adsLeft = Math.max(0, CONFIG.maxDailyAds - acc.dailyAdsUsed);
    if (adsLeft <= 0) {
      AudioEngine.playError();
      showToast('Daily Sponsor Break limit reached (0 left today).');
      return;
    }
    AudioEngine.playClick();
    const ok = await showRewardedAd('header_coins');
    if (ok) {
      const a = getActiveAccount();
      try { applyServerState(await Online.call('claim_ad')); } catch (e) { showToast(Online.message(e)); return; }
      a.notifications.unshift({
        id: `n_ad_${Date.now()}`,
        title: 'Sponsor Break Bonus',
        detail: `Earned +${CONFIG.watchAdCoins} Gold, +${CONFIG.watchAdSilverCoins} Silver & +1 Free Crate Token!`,
        createdAt: new Date().toISOString(),
        tone: 'gold',
        read: false,
      });
      a.notifications = a.notifications.slice(0, 15);
      saveLocalStore(store);
      AudioEngine.playCoin();
      AudioEngine.playPowerup();
      triggerCanvasFx('coins', '#F5B942', 0);
      showToast(`+${CONFIG.watchAdCoins}G, +${CONFIG.watchAdSilverCoins}S & +1 Crate Token!`);
      renderAll();
    }
  }

  async function handleDoubleMatchCoins() {
    const m = appState.match;
    if (m.doubledCoinsClaimed || m.baseCoinsEarned <= 0) return;
    AudioEngine.playClick();
    const ok = await showRewardedAd('double_coins');
    if (ok) {
      try { applyServerState(await Online.call('double_match', { p_match: m.serverMatchId })); } catch (e) { showToast(Online.message(e)); return; }
      m.doubledCoinsClaimed = true;
      AudioEngine.playCoin();
      AudioEngine.playSixStinger();
      triggerCanvasFx('coins', '#F5B942', 0);
      showToast(`Doubled! +${m.baseCoinsEarned} Gold & +${m.baseSilverEarned} Silver awarded!`);
      renderAll();
      renderSummaryModal();
    }
  }

  // =========================================================================
  // 11. 2-STAGE BOOT INTRO CONTROLLER (LEVEQ LOGO -> VYROX LOGO)
  // =========================================================================
  function initBootIntro() {
    const overlay = document.getElementById('boot-intro-overlay');
    const st1 = document.getElementById('boot-stage-1');
    const st2 = document.getElementById('boot-stage-2');
    const zoomWrap = document.getElementById('boot-stage-2-zoom');
    const skipBtn = document.getElementById('boot-skip-btn');
    const leveqImg = document.getElementById('boot-leveq-img');
    const vyroxImg = document.getElementById('boot-vyrox-img');

    if (leveqImg) {
      leveqImg.onerror = () => {
        leveqImg.parentElement.classList.add('hidden');
        document.getElementById('boot-leveq-fallback').classList.remove('hidden');
      };
    }
    if (vyroxImg) {
      vyroxImg.onerror = () => {
        vyroxImg.parentElement.classList.add('hidden');
        document.getElementById('boot-vyrox-fallback').classList.remove('hidden');
      };
    }

    const timers = [];
    let finished = false;
    const schedule = (fn, ms) => {
      const id = window.setTimeout(() => { if (!finished) fn(); }, ms);
      timers.push(id);
    };

    function finishBoot() {
      if (finished) return;
      finished = true;
      timers.forEach((id) => window.clearTimeout(id));
      appState.bootIntroActive = false;
      overlay.classList.add('hidden');
      syncBgmPlayback();
      const startBtn = document.getElementById('btn-start-play');
      if (appState.gameStatus === 'START' && startBtn) startBtn.focus();
    }

    skipBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      finishBoot();
    });

    // Capture-phase keyboard blocking while Boot Intro is active
    window.addEventListener('keydown', (e) => {
      if (!appState.bootIntroActive) return;
      if (e.key === ' ' || e.code === 'Space' || e.key === 'Enter' || e.code === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        finishBoot();
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        e.stopPropagation();
        skipBtn.focus();
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
    }, true);

    requestAnimationFrame(() => {
      if (finished) return;
      // Stage 1: fade-in ~0.6s, hold ~1.4s, fade-out ~0.45s
      st1.classList.add('visible');
      schedule(() => {
        st1.classList.remove('visible');
        st1.classList.add('exiting');
      }, 2000);

      schedule(() => {
        st1.classList.add('hidden');
        overlay.classList.add('is-stage-2');
        st2.classList.remove('hidden');
        if (getActiveAccount().settings.soundEnabled !== false) {
          AudioEngine.playBootSting(() => appState.bootIntroActive);
        }
        requestAnimationFrame(() => {
          if (finished) return;
          st2.classList.add('visible');
          schedule(() => {
            zoomWrap.classList.add('zooming');
          }, 500);
        });
      }, 2450);

      // Hold ~1.6s then cross-fade out into lobby
      schedule(() => {
        overlay.classList.add('fading-out');
      }, 4550);

      schedule(() => {
        finishBoot();
      }, 5050);
    });
  }

  // =========================================================================
  // 12. 60 FPS CANVAS RENDER LOOP
  // =========================================================================
  function startCanvasLoop() {
    const canvas = document.getElementById('pitch-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let lastTs = 0;

    function frame(ts) {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;

      if (!document.hidden && !appState.menuOpen && appState.gameStatus !== 'PAUSED') {
        fxState.time += dt;
        if (fxState.shakeTimer > 0) fxState.shakeTimer = Math.max(0, fxState.shakeTimer - dt);
        if (fxState.burstTimer > 0) {
          fxState.burstTimer = Math.max(0, fxState.burstTimer - dt);
          if (fxState.burstTimer === 0) fxState.burstKind = 'none';
        }
        for (let i = fxState.particles.length - 1; i >= 0; i--) {
          const p = fxState.particles[i];
          p.life += dt;
          if (p.life >= p.maxLife) {
            fxState.particles.splice(i, 1);
            continue;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += p.kind === 'coin' ? 420 * dt : 90 * dt;
          p.vx *= Math.pow(0.96, dt * 60);
        }

        // Update urgency
        const m = appState.match;
        const fmt = MATCH_FORMATS.find((f) => f.id === m.formatId) || MATCH_FORMATS[2];
        if (m.phase !== 'setup' && m.phase !== 'summary' && m.currentInnings && m.inningsNumber === 2) {
          const bLeft = fmt.maxBalls !== null ? Math.max(0, fmt.maxBalls - m.currentInnings.balls) : 99;
          const wLeft = Math.max(0, fmt.maxWickets - m.currentInnings.wickets);
          fxState.urgency = bLeft <= 6 || wLeft <= 1 ? 1 : 0.35;
        } else {
          fxState.urgency = 0;
        }
      }

      if (ctx) drawPitchCanvas(ctx);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function drawPitchCanvas(ctx) {
    const W = CONFIG.canvasWidth;
    const H = CONFIG.canvasHeight;
    ctx.clearRect(0, 0, W, H);
    ctx.save();

    const reduced = getActiveAccount().settings.reducedMotion;
    if (fxState.shakeTimer > 0 && !reduced) {
      const mag = fxState.shakeIntensity * (fxState.shakeTimer / 0.36);
      ctx.translate((Math.random() - 0.5) * 2 * mag, (Math.random() - 0.5) * 2 * mag);
    }

    const bg = loadedImgs.bg;
    if (bg && bg.complete && bg.naturalWidth > 0) {
      ctx.drawImage(bg, 0, 0, W, H);
    } else {
      ctx.fillStyle = '#07090F';
      ctx.fillRect(0, 0, W, H);
    }

    const pulse = fxState.urgency > 0 ? 0.14 + Math.sin(fxState.time * 5.2) * 0.06 * fxState.urgency : 0.08;
    const corners = [[0, 0], [W, 0], [0, H], [W, H]];
    for (let i = 0; i < corners.length; i++) {
      const [cx, cy] = corners[i];
      const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(1, W * 0.42));
      g.addColorStop(0, fxState.urgency >= 0.9 ? `rgba(245,185,66,${pulse.toFixed(3)})` : `rgba(0,212,255,${pulse.toFixed(3)})`);
      g.addColorStop(1, 'rgba(7,9,15,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    if (appState.match.phase !== 'setup' && fxState.burstKind === 'none') {
      const bobY = Math.sin(fxState.time * 3.2) * 5;
      const bw = SPRITE_META.ball.drawW * 0.62;
      const bh = SPRITE_META.ball.drawH * 0.62;
      ctx.save();
      ctx.globalAlpha = 0.56;
      drawSpriteFrame(ctx, 'ball', W / 2 - bw / 2, H / 2 - bh / 2 - 4 + bobY, bw, bh, fxState.time);
      ctx.restore();
    }

    if (fxState.burstTimer > 0 && fxState.burstKind !== 'none') {
      const progress = 1 - fxState.burstTimer / Math.max(0.01, fxState.burstMax);
      const alpha = progress < 0.75 ? 1 : Math.max(0, (1 - progress) / 0.25);
      const pop = progress < 0.18 ? 0.65 + (progress / 0.18) * 0.45 : 1.1 - Math.min(0.1, (progress - 0.18) * 0.2);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(W / 2, H / 2);
      ctx.scale(pop, pop);
      if (fxState.burstKind === 'ball') drawSpriteFrame(ctx, 'ball', -78, -77, 156, 154, fxState.time);
      else if (fxState.burstKind === 'stumps') drawSpriteFrame(ctx, 'stumps', -85, -101, 170, 202, fxState.time);
      else if (fxState.burstKind === 'trophy') drawSpriteFrame(ctx, 'trophy', -108, -105, 216, 210, fxState.time);
      ctx.restore();
    }

    for (let i = 0; i < fxState.particles.length; i++) {
      const p = fxState.particles[i];
      const alpha = Math.max(0, 1 - p.life / Math.max(0.01, p.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.kind === 'coin') {
        drawSpriteFrame(ctx, 'coin', p.x - 28, p.y - 28, 56, 56, fxState.time);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0, p.size * alpha), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // =========================================================================
  // 13. SHARED HTML HELPERS & SHELL RENDERERS (SIDEBAR, TOP HUD, POPOVERS)
  // =========================================================================
  function rarityPillClass(r) {
    if (r === 'Mythic') return 'pill-mythic';
    if (r === 'Rare') return 'pill-cyan';
    if (r === 'Epic') return 'pill-purple';
    if (r === 'Legendary') return 'pill-gold';
    return '';
  }

  function rarityCardClass(r) {
    if (r === 'Mythic') return 'rarity-mythic';
    if (r === 'Legendary') return 'rarity-legendary';
    if (r === 'Epic') return 'rarity-epic';
    if (r === 'Rare') return 'rarity-rare';
    return '';
  }

  function renderLockIconSvg(size = 11) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`;
  }

  function renderUnlockIconSvg(size = 11) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.6-1.7"/></svg>`;
  }

  function getSkinStatValue(key, acc) {
    const s = (acc && acc.stats) || {};
    if (key === 'auctionDraftsCompleted') {
      return Math.max(Math.floor(s.auctionDraftsCompleted || 0), hasCompletedSavedAuction() ? 1 : 0);
    }
    if (key === 'bestProLegendStreak') {
      return Math.max(Math.floor(s.bestProLegendStreak || 0), Math.floor(s.proLegendStreak || 0));
    }
    return Math.max(0, Math.floor(s[key] || 0));
  }

  function getSkinPower(skin) {
    if (skin && skin.power) return skin.power;
    return PowersCfg ? PowersCfg.getPowerById('second_chance') : SKIN_POWERS.pure_skill;
  }

  function getSkinTierMeta(skin) {
    if (skin && skin.tierMeta) return skin.tierMeta;
    const t = (skin && skin.tier) || 1;
    return PowersCfg ? PowersCfg.getTierMeta(t) : { tier: 1, label: 'TIER 1', color: '#00D4FF', glow: 'rgba(0,212,255,0.58)', glowSoft: 'rgba(0,212,255,0.24)', winRequirement: 5 };
  }

  function renderTierBadgeHtml(skin) {
    const tm = getSkinTierMeta(skin);
    return `<span class="tier-badge tier-${tm.tier}">${esc(tm.label)}</span>`;
  }

  function powerTierClass(skin) {
    const t = (skin && skin.tier) || 1;
    if (t === 3) return 'pwr-legendary';
    if (t === 2) return 'pwr-epic';
    return 'pwr-rare';
  }

  function renderPowerIconSvg(type, id, size = 11) {
    if (id === 'second_chance' || id === 'shield') {
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`;
    }
    if (id === 'double_strike' || id === 'double_run') {
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`;
    }
    if (id === 'peek') {
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>`;
    }
    if (id === 'wicket_lock') {
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/></svg>`;
    }
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>`;
  }

  function renderGiftCrateIconSvg(size = 38) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="crateGoldGrad" x1="6" y1="14" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FEF08A"/>
          <stop offset="45%" stop-color="#F5B942"/>
          <stop offset="100%" stop-color="#B45309"/>
        </linearGradient>
        <linearGradient id="crateLidGrad" x1="6" y1="8" x2="42" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#67E8F9"/>
          <stop offset="50%" stop-color="#00D4FF"/>
          <stop offset="100%" stop-color="#0284C7"/>
        </linearGradient>
      </defs>
      <rect x="8" y="19" width="32" height="22" rx="4" fill="#0F1624" stroke="url(#crateGoldGrad)" stroke-width="2.8"/>
      <rect x="5" y="12" width="38" height="8" rx="3" fill="#0F1624" stroke="url(#crateLidGrad)" stroke-width="2.6"/>
      <rect x="21" y="12" width="6" height="29" fill="#F5B942"/>
      <path d="M24 12 C18 4 10 6 12 12 Z" fill="#FCD34D" stroke="#B45309" stroke-width="1.5"/>
      <path d="M24 12 C30 4 38 6 36 12 Z" fill="#67E8F9" stroke="#0284C7" stroke-width="1.5"/>
      <circle cx="24" cy="28" r="4" fill="#FEF08A" stroke="#07090F" stroke-width="1.5"/>
    </svg>`;
  }

  function renderPowerBadgeHtml(skin, compact = false) {
    const pwr = getSkinPower(skin);
    const tm = getSkinTierMeta(skin);
    const cls = powerTierClass(skin);
    return `<div class="power-badge-box ${cls} ${compact ? 'compact' : ''}" style="border-color:${tm.color}55">
      <span class="power-badge-chip ${cls}" style="color:${tm.color}">${renderPowerIconSvg(pwr.phase, pwr.id, compact ? 10 : 11)} ${esc(pwr.name)}</span>
      <span class="power-badge-desc">${esc(compact ? (pwr.shortDesc || pwr.desc) : pwr.desc)}</span>
    </div>`;
  }

  function formatWinHint(skin) {
    const req = EcoMod ? EcoMod.getSkinWinRequirement(skin) : (skin.winRequirement || 5);
    return `${req} wins`;
  }

  function getSkinUnlockStatus(skin, acc) {
    const owned = acc.unlockedSkins.includes(skin.id);
    const wins = EcoMod ? EcoMod.getProfileWins(acc) : Math.max(0, Math.floor((acc.stats && acc.stats.wins) || 0));
    const winReq = EcoMod ? EcoMod.getSkinWinRequirement(skin) : (skin.winRequirement || 5);
    const isFree = (skin.originalPrice === 0 || skin.price === 0);
    const winMet = isFree || wins >= winReq;
    const pct = winReq > 0 ? Math.min(100, Math.round((Math.min(wins, winReq) / winReq) * 100)) : 100;

    return {
      hasRequirements: !isFree,
      giftExclusive: false,
      pityRequired: 0,
      giftsOpened: Math.max(0, Math.floor(acc.giftsOpened || 0)),
      pityMet: true,
      pityPct: 100,
      levelRequired: 1,
      currentLevel: getPlayerRankInfo(acc.xp).level,
      levelMet: true,
      wins,
      winReq,
      winMet,
      winPct: pct,
      tasks: isFree ? [] : [{ key: 'wins', label: 'Wins', current: wins, target: winReq, pct, met: winMet }],
      allTasksMet: winMet,
      isRequirementsMet: winMet,
      isUnlocked: owned || winMet,
      owned,
      unmetSummary: winMet ? '' : `Wins: ${wins} / ${winReq}`,
    };
  }

  function renderGiftPityBarHtml(acc, compact = false) {
    const pity = Math.max(0, Math.floor(acc.mysteryBoxPity || 0));
    const target = EcoCfg ? EcoCfg.MYSTERY_BOX_PITY_THRESHOLD : 30;
    const capped = Math.min(pity, target);
    const pct = Math.min(100, Math.round((capped / target) * 100));
    const nextIsPity = pity + 1 >= target;
    return `<div class="crate-pity-wrap">
      <div class="crate-pity-head" style="${compact ? 'font-size:9px;' : ''}">
        <span class="${nextIsPity ? 'text-emerald' : 'text-gold'}">${nextIsPity ? '★ NEXT BOX GUARANTEES TIER 3!' : 'Tier 3 Pity Counter'}</span>
        <span><strong>Tier 3 Pity: ${pity} / ${target}</strong></span>
      </div>
      <div class="crate-pity-track" style="${compact ? 'height:6px;' : ''}">
        <div class="crate-pity-fill ${nextIsPity ? 'complete' : ''}" style="width:${pct}%"></div>
      </div>
    </div>`;
  }

  function renderGiftCrateSection(acc, mode = 'shop') {
    const cost = EcoCfg ? EcoCfg.MYSTERY_BOX_COST : 150;
    const pity = Math.max(0, Math.floor(acc.mysteryBoxPity || 0));
    const target = EcoCfg ? EcoCfg.MYSTERY_BOX_PITY_THRESHOLD : 30;
    const pct = Math.min(100, Math.round((Math.min(pity, target) / target) * 100));
    const nextIsPity = pity + 1 >= target;
    const unowned = EcoMod ? EcoMod.getUnownedSkins(acc, HAND_SKINS) : HAND_SKINS.filter((s) => !acc.unlockedSkins.includes(s.id));
    const allOwned = unowned.length === 0;
    const canAfford = acc.coins >= cost;
    const adsLeft = Math.max(0, CONFIG.maxDailyAds - acc.dailyAdsUsed);

    const ratesHtml = `<div class="mbox-rates-row" aria-label="Mystery Box drop rates">
      <span><i class="mbox-rate-dot" style="background:#00D4FF"></i>Tier 1: 70%</span>
      <span>&bull;</span>
      <span><i class="mbox-rate-dot" style="background:#A855F7"></i>Tier 2: 25%</span>
      <span>&bull;</span>
      <span><i class="mbox-rate-dot" style="background:#F5B942"></i>Tier 3: 5%</span>
    </div>`;

    if (mode === 'dashboard') {
      return `<section class="glass-card crate-dashboard-banner" aria-label="Mystery Box quick banner">
        <div class="crate-banner-row">
          <div class="crate-banner-left">
            <div class="crate-emblem-box" style="width:52px;height:52px;border-radius:13px">${renderGiftCrateIconSvg(32)}</div>
            <div style="min-width:0;flex:1">
              <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:3px">
                <strong class="display-font text-gold" style="font-size:21px;line-height:1;letter-spacing:0.05em">MYSTERY BOX</strong>
                <span class="crate-token-pill">${allOwned ? 'ALL OWNED' : `${unowned.length} LEFT`}</span>
              </div>
              <div class="crate-pity-head" style="font-size:10px;margin-bottom:4px">
                <span>Tier 3 Pity: <strong class="text-gold">${pity} / ${target}</strong></span>
                <span style="color:#94A3B8">70% T1 · 25% T2 · 5% T3</span>
              </div>
              <div class="crate-pity-track" style="height:7px"><div class="crate-pity-fill ${nextIsPity ? 'complete' : ''}" style="width:${pct}%"></div></div>
            </div>
          </div>
          <div class="crate-banner-actions">
            <button type="button" class="btn btn-sm ${allOwned ? 'btn-equipped' : canAfford ? 'btn-gold' : 'btn-dark'}" ${allOwned ? 'disabled' : ''} style="min-height:44px;white-space:nowrap" data-action="open-gift-crate">
              ${allOwned ? 'ALL SKINS OWNED' : `OPEN · ${cost}G`}
            </button>
            <button type="button" class="btn btn-sm btn-ghost-cyan" style="min-height:44px;white-space:nowrap" data-nav="skin_shop">Shop</button>
          </div>
        </div>
      </section>`;
    }

    return `<section class="glass-card crate-shop-card" aria-label="Mystery Box Shop Section">
      <div class="crate-shop-grid">
        <div class="crate-shop-left">
          <div class="crate-emblem-box">${renderGiftCrateIconSvg(38)}</div>
          <div style="min-width:0;flex:1;display:flex;flex-direction:column;gap:5px">
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px">
              <span class="crate-excl-badge ${nextIsPity ? 'ready' : ''}">${nextIsPity ? '★ GUARANTEED TIER 3 NEXT' : `${target}-BOX TIER 3 PITY`}</span>
              <span class="crate-token-pill">${allOwned ? '0 Left' : `${unowned.length} skins left to discover`}</span>
            </div>
            <h2 class="display-font" style="margin:0;font-size:28px;text-transform:uppercase;line-height:1">Mystery Box</h2>
            ${ratesHtml}
            <div style="font-size:11px;color:#CBD5E1;line-height:1.35">
              Unlocks a random <strong class="text-gold">unowned hand skin</strong> — skips win requirements &amp; never drops duplicates!
            </div>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;min-width:170px">
          <button type="button" class="btn ${allOwned ? 'btn-equipped' : canAfford ? 'btn-gold' : 'btn-locked'}" ${allOwned ? 'disabled' : ''} data-action="open-gift-crate">
            ${allOwned ? 'ALL SKINS OWNED' : `OPEN · ${cost} COINS`}
          </button>
          ${!allOwned && !canAfford && adsLeft > 0
            ? `<button type="button" class="btn btn-sm btn-ghost-cyan" data-action="watch-ad">Watch Ad (+${CONFIG.watchAdCoins} Gold)</button>`
            : `<div style="font-size:10px;color:#94A3B8;text-align:center;font-weight:700">${allOwned ? 'Collection complete!' : `Wallet: ${acc.coins}G · Cost: ${cost}G`}</div>`}
        </div>
      </div>
      ${renderGiftPityBarHtml(acc, false)}
    </section>`;
  }

  function stopGiftCrateEffects() {
    if (appState.giftCrateTimerId) {
      window.clearTimeout(appState.giftCrateTimerId);
      appState.giftCrateTimerId = null;
    }
    if (appState.giftCrateRafId) {
      cancelAnimationFrame(appState.giftCrateRafId);
      appState.giftCrateRafId = null;
    }
  }

  function startGiftCrateSpriteLoop() {}

  function prefersReducedMotionNow() {
    const acc = getActiveAccount();
    if (acc && acc.settings && acc.settings.reducedMotion) return true;
    try {
      return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (_) {
      return false;
    }
  }

  async function openMysteryGiftCrate() {
    if (appState.mysteryBoxInFlight) return;
    const acc = getActiveAccount();
    const cost = EcoCfg ? EcoCfg.MYSTERY_BOX_COST : 150;
    const unowned = EcoMod ? EcoMod.getUnownedSkins(acc, HAND_SKINS) : HAND_SKINS.filter((s) => !acc.unlockedSkins.includes(s.id));

    if (unowned.length === 0) {
      AudioEngine.playError();
      showToast('All skins owned!');
      return;
    }
    if (acc.coins < cost) {
      AudioEngine.playError();
      showToast(`Need ${cost} Gold Coins to open a Mystery Box!`);
      appState.giftCrateModal = { stage: 'insufficient', skin: null, isPity: false, coinsLeft: acc.coins };
      renderGiftCrateModal();
      return;
    }

    appState.mysteryBoxInFlight = true;
    stopGiftCrateEffects();

    // The server rolls, charges and grants in one transaction BEFORE the animation.
    let tx;
    try {
      const res = await Online.call('open_box');
      applyServerState(res.state);
      tx = { skin: getSkinById(res.skin_id), isPity: res.is_pity, nextPityCount: res.state.pity, coinsLeft: res.state.coins };
    } catch (e) {
      appState.mysteryBoxInFlight = false;
      AudioEngine.playError();
      showToast(Online.message(e));
      renderAll();
      return;
    }

    const rolledSkin = tx.skin;
    const tm = getSkinTierMeta(rolledSkin);

    acc.notifications.unshift({
      id: `n_mbox_${Date.now()}`,
      title: tx.isPity ? `PITY DROP: ${rolledSkin.name}!` : `Mystery Box: ${rolledSkin.name}`,
      detail: `${tm.label} · ${rolledSkin.power ? rolledSkin.power.name : 'Power'} unlocked & added to My Skins.`,
      createdAt: new Date().toISOString(),
      tone: rolledSkin.tier === 3 ? 'gold' : rolledSkin.tier === 2 ? 'blue' : 'emerald',
      read: false,
    });
    acc.notifications = acc.notifications.slice(0, 15);
    saveLocalStore(store);

    const reduced = prefersReducedMotionNow();
    appState.giftCrateModal = {
      stage: reduced ? 'revealed' : 'drop',
      skin: rolledSkin,
      isPity: Boolean(tx.isPity),
      nextPityCount: tx.nextPityCount,
      coinsLeft: tx.coinsLeft,
      flipped: reduced,
    };

    renderAll();
    renderGiftCrateModal();

    if (reduced) {
      appState.mysteryBoxInFlight = false;
      AudioEngine.playCrateReveal(rolledSkin.tier === 3);
      announce(`${rolledSkin.name} revealed from Mystery Box! ${tm.label}, ${rolledSkin.power ? rolledSkin.power.name : ''}.${tx.isPity ? ' Pity drop!' : ''}`);
      return;
    }

    AudioEngine.playThud();
    appState.giftCrateTimerId = window.setTimeout(() => {
      appState.giftCrateTimerId = null;
      if (!appState.giftCrateModal || appState.giftCrateModal.stage !== 'drop') return;
      appState.giftCrateModal.stage = 'tap_ready';
      appState.mysteryBoxInFlight = false;
      renderGiftCrateModal();
    }, 580);
  }

  function advanceMysteryBoxTap() {
    const m = appState.giftCrateModal;
    if (!m || m.stage !== 'tap_ready' || !m.skin) return;
    stopGiftCrateEffects();
    m.stage = 'shake';
    AudioEngine.playCrateShake();
    triggerHaptic([16, 18, 20]);
    renderGiftCrateModal();

    appState.giftCrateTimerId = window.setTimeout(() => {
      appState.giftCrateTimerId = null;
      if (!appState.giftCrateModal || appState.giftCrateModal.stage !== 'shake') return;
      appState.giftCrateModal.stage = 'pop';
      const tm = getSkinTierMeta(appState.giftCrateModal.skin);
      AudioEngine.playCrateReveal(appState.giftCrateModal.skin.tier === 3);
      triggerCanvasFx(appState.giftCrateModal.skin.tier === 3 ? 'trophy' : 'coins', tm.color, appState.giftCrateModal.skin.tier === 3 ? 7 : 3);
      renderGiftCrateModal();

      appState.giftCrateTimerId = window.setTimeout(() => {
        appState.giftCrateTimerId = null;
        if (!appState.giftCrateModal || appState.giftCrateModal.stage !== 'pop') return;
        appState.giftCrateModal.stage = 'revealed';
        appState.giftCrateModal.flipped = false;
        renderGiftCrateModal();
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            if (appState.giftCrateModal && appState.giftCrateModal.stage === 'revealed') {
              appState.giftCrateModal.flipped = true;
              const flipCard = document.getElementById('mbox-flip-card');
              if (flipCard) flipCard.classList.add('is-flipped');
              announce(`${m.skin.name} revealed! ${tm.label}, ${m.skin.power ? m.skin.power.name : ''}.${m.isPity ? ' Pity drop!' : ''}`);
            }
          });
        });
      }, 460);
    }, 580);
  }

  function skipMysteryBoxAnimation() {
    const m = appState.giftCrateModal;
    if (!m || !m.skin) return;
    stopGiftCrateEffects();
    appState.mysteryBoxInFlight = false;
    m.stage = 'revealed';
    m.flipped = true;
    const tm = getSkinTierMeta(m.skin);
    renderGiftCrateModal();
    announce(`${m.skin.name} revealed! ${tm.label}, ${m.skin.power ? m.skin.power.name : ''}.${m.isPity ? ' Pity drop!' : ''}`);
  }

  function claimMythicPitySkin() {}

  function handleActivatePower() {
    const m = appState.match;
    const pwr = m && m.power;
    const chargeReq = PowersCfg ? PowersCfg.CHARGE_BALLS_REQUIRED : 6;
    if (!pwr) return;
    if (m.powerUsed || pwr.used || pwr.usesLeft <= 0) {
      AudioEngine.playError();
      showToast('Power already used this match (1× per match).');
      return;
    }
    if (m.armedPower || m.activeHint) return;
    if ((m.powerCharge || 0) < chargeReq) {
      AudioEngine.playError();
      showToast(`Charging: ${m.powerCharge || 0}/${chargeReq} balls played.`);
      return;
    }
    const inn = m.currentInnings;
    if (m.phase !== 'ball_pick' || !inn) {
      AudioEngine.playError();
      showToast('Wait for your delivery pick to activate your power!');
      return;
    }

    const isBattingNow = inn.battingSide === 'player';
    if (pwr.phase === 'batting' && !isBattingNow) {
      AudioEngine.playError();
      showToast(`${pwr.name} can only be activated while BATTING!`);
      return;
    }
    if (pwr.phase === 'bowling' && isBattingNow) {
      AudioEngine.playError();
      showToast(`${pwr.name} can only be activated while BOWLING!`);
      return;
    }

    const fmt = MATCH_FORMATS.find((f) => f.id === m.formatId) || MATCH_FORMATS[2];
    const runsNeeded = m.inningsNumber === 2 && m.target !== null ? Math.max(0, m.target - inn.runs) : null;
    const ballsLeft = fmt.maxBalls !== null ? Math.max(0, fmt.maxBalls - inn.balls) : null;

    if (pwr.id === 'peek' || pwr.id === 'wicket_lock') {
      // Pre-commit CPU pick for this exact delivery so hint is ALWAYS 100% truthful!
      if (!Number.isInteger(m.pendingCpuPick)) {
        m.pendingCpuPick = pickCpuNumber({
          difficulty: m.difficultyId,
          cpuIsBatting: !isBattingNow,
          playerHistory: m.playerPickHistory,
          runsNeeded,
          ballsLeft,
          assistOn: appState.assistOn,
        });
      }
      const committed = m.pendingCpuPick;
      if (pwr.id === 'peek') {
        const parity = committed % 2 === 1 ? 'ODD' : 'EVEN';
        m.activeHint = { kind: 'peek', text: `PEEK: ${parity}`, parity };
        triggerPowerPulse(`PEEK: ${parity}`);
        announce(`Peek activated! CPU's next pick is ${parity}.`);
      } else {
        const pool = [1, 2, 3, 4, 5, 6].filter((n) => n !== committed);
        for (let i = pool.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        const lockNums = [committed, pool[0], pool[1]].sort((a, b) => a - b);
        const lockText = `LOCK: ${lockNums.join('·')}`;
        m.activeHint = { kind: 'wicket_lock', text: lockText, numbers: lockNums };
        triggerPowerPulse(lockText);
        announce(`Wicket Lock activated! CPU's next pick is one of ${lockNums.join(', ')}.`);
      }
      m.powerUsed = true;
      pwr.used = true;
      pwr.usesLeft = 0;
      pwr.triggeredCount += 1;
    } else {
      m.armedPower = pwr.id;
      pwr.armed = true;
      const lbl = pwr.id === 'second_chance' ? 'SAVE ARMED' : '2× ARMED';
      triggerPowerPulse(lbl);
      announce(`${pwr.name} armed! ${pwr.desc}`);
    }

    AudioEngine.playPowerActivate();
    triggerHaptic([16, 12, 24]);
    renderPlay();
  }

  function getUnlockReadySkinIds(acc) {
    const set = new Set();
    HAND_SKINS.forEach((s) => {
      if (getSkinUnlockStatus(s, acc).isRequirementsMet) set.add(s.id);
    });
    return set;
  }

  function notifyNewlyUnlockedSkins(acc, prevReadySet) {
    if (!prevReadySet) return;
    HAND_SKINS.forEach((s) => {
      if (s.originalPrice === 0) return;
      if (!acc.unlockedSkins.includes(s.id) && !prevReadySet.has(s.id) && getSkinUnlockStatus(s, acc).winMet) {
        acc.notifications.unshift({
          id: `n_unlk_${s.id}_${Date.now()}`,
          title: `Skin Unlocked: ${s.name}!`,
          detail: `Win goal met! Visit the Skin Shop to buy it for ${s.price.toLocaleString()} ${s.currency === 'gold' ? 'Gold' : 'Silver'}.`,
          createdAt: new Date().toISOString(),
          tone: 'gold',
          read: false,
        });
        showToast(`${s.name} unlocked in Skin Shop!`);
      }
    });
    acc.notifications = acc.notifications.slice(0, 15);
  }

  function renderUnlockRequirementsHtml(status, compact = false) {
    if (!status.hasRequirements) return '';
    const wins = Math.max(0, Math.floor(status.wins || 0));
    const req = Math.max(1, Math.floor(status.winReq || 5));
    const pct = Math.min(100, Math.round((Math.min(wins, req) / req) * 100));
    return `<div class="unlock-req-list ${compact ? 'compact' : ''}">
      <div class="unlock-req-item">
        <div class="unlock-req-head ${status.winMet ? 'met' : ''}">
          <span>Wins: ${Math.min(wins, req)} / ${req}</span>
          <span class="unlock-req-val">${status.winMet ? 'UNLOCKED ✓' : `${req - wins} left`}</span>
        </div>
        <div class="unlock-req-track">
          <div class="unlock-req-fill ${status.winMet ? 'met' : 'unmet'}" style="width:${pct}%"></div>
        </div>
      </div>
    </div>`;
  }

  function renderCurrencyChip(currency, amount, compact = false) {
    const isGold = currency === 'gold';
    return `<span class="coin-chip ${isGold ? 'coin-gold' : 'coin-silver'}" style="${compact ? 'font-size:10px;padding:2px 5px;' : ''}">
      <span class="coin-dot ${isGold ? 'gold-dot' : 'silver-dot'}"></span>
      <span>${amount}</span>
      ${compact ? '' : `<span>${isGold ? 'Gold' : 'Silver'}</span>`}
    </span>`;
  }

  function renderMatchHistoryList(records, emptyMsg) {
    if (!records || !records.length) {
      return `<div class="inner-box" style="text-align:center;font-size:12px;color:#94A3B8">${esc(emptyMsg)}</div>`;
    }
    return `<div style="display:flex;flex-direction:column;gap:8px">${records.map((rec) => {
      const fmt = (MATCH_FORMATS.find((f) => f.id === rec.formatId) || {}).name || rec.formatId;
      const pillCls = rec.outcome === 'win' ? 'pill-emerald' : rec.outcome === 'tie' ? 'pill-gold' : 'pill-crimson';
      const dt = (() => { try { return new Date(rec.playedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); } catch (_) { return ''; } })();
      return `<div class="inner-box" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px">
        <div style="min-width:0;flex:1">
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px">
            <strong style="font-size:12px">${esc(rec.teamTag)} vs ${esc(rec.rivalName)} (${esc(rec.rivalTag)})</strong>
            <span class="pill" style="font-size:9px;padding:2px 6px">${esc(fmt)} &middot; ${esc(rec.difficultyId)}</span>
          </div>
          <div style="font-size:12px;margin-top:4px;font-weight:700">
            <span class="text-gold">${esc(rec.teamTag)} ${rec.playerRuns}/${rec.playerWickets} (${esc(rec.playerOvers)})</span>
            <span class="text-muted"> vs </span>
            <span>${esc(rec.rivalTag)} ${rec.rivalRuns}/${rec.rivalWickets} (${esc(rec.rivalOvers)})</span>
          </div>
          <div style="font-size:10px;color:#64748B;margin-top:2px">Player: ${esc(rec.playedByName)}${dt ? ` &middot; ${esc(dt)}` : ''}</div>
        </div>
        <span class="pill ${pillCls}">${rec.outcome.toUpperCase()}</span>
      </div>`;
    }).join('')}</div>`;
  }

  function renderSidebar() {
    const acc = getActiveAccount();
    const rank = getPlayerRankInfo(acc.xp);
    const rankCard = document.getElementById('sidebar-rank-card');
    if (rankCard) {
      rankCard.innerHTML = `
        <div class="rank-badge-box" style="background:${rank.rankColor}22;border-color:${rank.rankColor}88;color:${rank.rankColor}">L${rank.level}</div>
        <div class="rank-meta">
          <div class="rank-top-row">
            <span class="rank-title-text" style="color:${rank.rankColor}">${esc(rank.rankTitle)}</span>
            <span class="rank-lvl-pill">LVL ${rank.level}</span>
          </div>
          <div class="rank-name">${esc(acc.displayName)}</div>
        </div>`;
    }

    const cup = acc.tournament;
    const isLive = appState.match.phase !== 'setup' && appState.match.phase !== 'summary';
    const items = [
      { id: 'dashboard', label: 'Dashboard', active: appState.activeTab === 'dashboard', nav: 'dashboard' },
      { id: 'play', label: 'Play Arena', active: appState.activeTab === 'play', nav: 'play', badge: isLive ? 'LIVE' : '' },
      { id: 'my_skins', label: 'My Skins', active: appState.activeTab === 'shop' && appState.shopSubTab === 'my_skins', nav: 'my_skins', badge: `${acc.unlockedSkins.length}/${HAND_SKINS.length}` },
      { id: 'skin_shop', label: 'Skin Shop', active: appState.activeTab === 'shop' && appState.shopSubTab === 'store', nav: 'skin_shop' },
      { id: 'my_team', label: 'My Team', active: appState.activeTab === 'team' && appState.teamSubTab === 'my_team', nav: 'my_team' },
      { id: 'create_team', label: 'Create Team', active: appState.activeTab === 'team' && appState.teamSubTab === 'create_team', nav: 'create_team' },
      { id: 'join_team', label: 'Join Team', active: appState.activeTab === 'team' && appState.teamSubTab === 'join_team', nav: 'join_team' },
      { id: 'auction', label: 'Team Auction', active: appState.activeTab === 'auction', nav: 'auction', badge: appState.auction.status === 'complete' ? '5v5' : 'LIVE' },
      { id: 'tournaments', label: 'Tournaments', active: appState.activeTab === 'tournaments', nav: 'tournaments', badge: cup.status === 'active' && cup.rounds[cup.currentRoundIndex] ? cup.rounds[cup.currentRoundIndex].shortLabel : '' },
      { id: 'rankings', label: 'Rankings', active: appState.activeTab === 'rankings', nav: 'rankings' },
      { id: 'player_profile', label: 'Player Profile', active: appState.activeTab === 'profile' && appState.profileSubTab !== 'settings', nav: 'player_profile' },
      { id: 'account_settings', label: 'Account Settings', active: appState.activeTab === 'profile' && appState.profileSubTab === 'settings', nav: 'account_settings' },
    ];

    const navEl = document.getElementById('sidebar-nav');
    if (navEl) {
      navEl.innerHTML = items.map((it) => `
        <button type="button" class="snav-item ${it.active ? 'active' : ''}" data-nav="${it.nav}">
          <span class="snav-left"><span class="snav-label">${esc(it.label)}</span></span>
          ${it.badge ? `<span class="snav-badge ${it.badge === 'LIVE' ? 'live' : ''}">${esc(it.badge)}</span>` : ''}
        </button>`).join('');
    }

    const aboutBtn = document.getElementById('sidebar-about-btn');
    if (aboutBtn) {
      const isAbout = appState.activeTab === 'about';
      aboutBtn.classList.toggle('active', isAbout);
      if (isAbout) aboutBtn.setAttribute('aria-current', 'page');
      else aboutBtn.removeAttribute('aria-current');
    }

    const xpEl = document.getElementById('sidebar-xp-card');
    if (xpEl) {
      xpEl.innerHTML = `
        <div class="xp-row"><span style="color:#CBD5E1">Level ${rank.level} XP</span><span class="text-gold">${rank.xpInLevel}/${rank.xpForNext}</span></div>
        <div class="xp-track"><div class="xp-fill" style="width:${Math.max(4, rank.progressPct)}%"></div></div>
        <div class="xp-row" style="color:#94A3B8;font-weight:600"><span>Total ${rank.totalXp} XP</span><span>${rank.progressPct}%</span></div>`;
    }
  }

  function renderHud() {
    const acc = getActiveAccount();
    const adsLeft = Math.max(0, CONFIG.maxDailyAds - acc.dailyAdsUsed);
    const unread = (acc.notifications || []).filter((n) => !n.read).length;

    const gVal = document.getElementById('hud-gold-val');
    const sVal = document.getElementById('hud-silver-val');
    const adLim = document.getElementById('hud-ad-limit');
    const nCnt = document.getElementById('hud-notif-count');
    const livePill = document.getElementById('hud-live-score');
    const shell = document.getElementById('app-shell');

    if (gVal) gVal.textContent = String(acc.coins);
    if (sVal) sVal.textContent = String(acc.silverCoins);
    if (adLim) adLim.textContent = `${adsLeft}/${CONFIG.maxDailyAds}`;
    if (nCnt) {
      nCnt.textContent = unread > 9 ? '9+' : String(unread);
      nCnt.classList.toggle('hidden', unread === 0);
    }

    const isLiveMatch = appState.activeTab === 'play' && appState.match.phase !== 'setup';
    if (shell) shell.classList.toggle('live-match-active', isLiveMatch);

    if (livePill) {
      if (isLiveMatch && appState.match.currentInnings) {
        const inn = appState.match.currentInnings;
        livePill.textContent = `${inn.runs}/${inn.wickets} (${formatOvers(inn.balls)})`;
        livePill.classList.remove('hidden');
      } else {
        livePill.classList.add('hidden');
      }
    }

    // Mobile 5-tab active indicator
    document.querySelectorAll('.mnav-btn').forEach((btn) => {
      const t = btn.getAttribute('data-mnav');
      const isActive =
        (t === 'team' && ['team', 'auction'].includes(appState.activeTab)) ||
        (t === 'profile' && ['profile', 'tournaments', 'rankings', 'about'].includes(appState.activeTab)) ||
        t === appState.activeTab;
      btn.classList.toggle('active', isActive);
    });

    // Game menu toggle labels
    const sfxBtn = document.getElementById('btn-menu-sfx');
    const bgmBtn = document.getElementById('btn-menu-bgm');
    const assistBtn = document.getElementById('btn-menu-assist');
    if (sfxBtn) sfxBtn.textContent = `SFX: ${acc.settings.soundEnabled === false ? 'Off' : 'On'}`;
    if (bgmBtn) bgmBtn.textContent = `Music: ${acc.settings.musicEnabled === false ? 'Off' : 'On'}`;
    if (assistBtn) {
      assistBtn.textContent = `Assist: ${appState.assistOn ? 'On' : 'Off'}`;
      assistBtn.style.borderColor = appState.assistOn ? '#22C55E' : '';
      assistBtn.style.color = appState.assistOn ? '#22C55E' : '';
    }
  }

  function renderPopovers() {
    const notifEl = document.getElementById('notif-popover');
    const acc = getActiveAccount();
    if (notifEl) {
      notifEl.classList.toggle('hidden', !appState.notifOpen);
      if (appState.notifOpen) {
        const list = acc.notifications || [];
        notifEl.innerHTML = `
          <div class="popover-header">
            <span class="text-gold">Local Activity Feed</span>
            <button type="button" data-action="close-notifs" style="color:#94A3B8;font-size:16px">&times;</button>
          </div>
          <div class="popover-list">
            ${list.length === 0 ? '<div style="text-align:center;padding:16px;font-size:12px;color:#94A3B8">No recent events yet.</div>' : list.map((n) => {
              const col = n.tone === 'gold' ? '#F5B942' : n.tone === 'emerald' ? '#22C55E' : n.tone === 'crimson' ? '#EF4444' : '#00D4FF';
              return `<div class="notif-item"><span class="notif-dot" style="background:${col}"></span><div><div style="font-size:12px;font-weight:800">${esc(n.title)}</div><div style="font-size:11px;color:#94A3B8;margin-top:2px">${esc(n.detail)}</div></div></div>`;
            }).join('')}
          </div>`;
      }
    }

    const searchPop = document.getElementById('search-popover');
    if (searchPop) {
      const q = appState.searchQuery.trim().toLowerCase();
      const show = appState.searchOpen && q.length > 0;
      searchPop.classList.toggle('hidden', !show);
      if (show) {
        const results = [];
        HAND_SKINS.forEach((s) => {
          if (s.name.toLowerCase().includes(q) || s.rarity.toLowerCase().includes(q)) {
            results.push({ kind: 'Skin', label: s.name, sub: `${s.rarity} · ${s.price === 0 ? 'Free' : `${s.price} ${s.currency}`}`, action: 'search-skin', val: s.id });
          }
        });
        RIVAL_TEAMS.forEach((r) => {
          if (r.name.toLowerCase().includes(q) || r.city.toLowerCase().includes(q) || r.tag.toLowerCase().includes(q)) {
            results.push({ kind: 'Rival', label: `${r.name} (${r.tag})`, sub: `${r.city} · Select rival`, action: 'search-rival', val: r.id });
          }
        });
        [
          ['Dashboard', 'dashboard', 'home lobby main'],
          ['Play Arena', 'play', 'match pitch cricket'],
          ['My Skins', 'my_skins', 'owned hands'],
          ['Skin Shop', 'skin_shop', 'buy store gift crate mystery pity'],
          ['My Team', 'my_team', 'squad roster'],
          ['Create Team', 'create_team', 'new squad'],
          ['Join Team', 'join_team', 'code invite'],
          ['Team Auction', 'auction', 'draft bid 5v5'],
          ['Tournaments', 'tournaments', 'cup bracket'],
          ['Rankings', 'rankings', 'standings league'],
          ['Player Profile', 'player_profile', 'career stats'],
          ['Account Settings', 'account_settings', 'audio passcode'],
          ['About HANDZO', 'about', 'about leveq vyrox credits studio founder developer version'],
        ].forEach(([lbl, nav, kw]) => {
          if (lbl.toLowerCase().includes(q) || kw.includes(q)) {
            results.push({
              kind: 'View',
              label: lbl,
              sub: nav === 'about' ? 'Studios, version & credits' : 'Open screen',
              action: 'search-nav',
              val: nav,
            });
          }
        });
        const top = results.slice(0, 8);
        searchPop.innerHTML = `
          <div class="popover-header">
            <span>Search Results (${top.length})</span>
            <button type="button" data-action="close-search" style="color:#94A3B8;font-size:12px">Close</button>
          </div>
          <div class="popover-list">
            ${top.length === 0 ? `<div style="padding:14px;text-align:center;font-size:12px;color:#94A3B8">No matches for "${esc(appState.searchQuery)}".</div>` : top.map((r) => `
              <button type="button" class="search-result-item" data-action="${r.action}" data-val="${esc(r.val)}">
                <div style="min-width:0"><div style="font-size:12px;font-weight:800">${esc(r.label)}</div><div style="font-size:10px;color:#94A3B8">${esc(r.sub)}</div></div>
                <span class="pill pill-cyan" style="font-size:9px;padding:2px 6px">${r.kind}</span>
              </button>`).join('')}
          </div>`;
      }
    }
  }

  // =========================================================================
  // 14. VIEW 1: LOBBY / BENTO DASHBOARD
  // =========================================================================
  function renderDashboard() {
    const el = document.getElementById('view-dashboard');
    if (!el) return;
    const acc = getActiveAccount();
    const activeTeam = getActiveTeamRecord();
    const m = appState.match;
    const isLive = m.phase !== 'setup' && m.phase !== 'summary';
    const rival = RIVAL_TEAMS.find((r) => r.id === (isLive ? m.rivalId : appState.selectedRivalId)) || RIVAL_TEAMS[0];
    const fmt = MATCH_FORMATS.find((f) => f.id === (isLive ? m.formatId : appState.selectedFormat)) || MATCH_FORMATS[2];
    const diff = DIFFICULTY_TIERS.find((d) => d.id === (isLive ? m.difficultyId : appState.selectedDifficulty)) || DIFFICULTY_TIERS[1];
    const rank = getPlayerRankInfo(acc.xp);
    const adsLeft = Math.max(0, CONFIG.maxDailyAds - acc.dailyAdsUsed);
    const winRate = acc.stats.matches > 0 ? Math.round((acc.stats.wins / acc.stats.matches) * 100) : 0;

    let badgeText = 'TOSS READY';
    if (isLive) {
      if (['toss_call', 'toss_pick', 'toss_shaking', 'toss_result'].includes(m.phase)) badgeText = 'TOSS LIVE';
      else if (m.phase === 'innings_break') badgeText = 'INNINGS BREAK';
      else badgeText = m.inningsNumber === 2 ? 'CHASE LIVE' : 'INNINGS 1 LIVE';
    }

    let ringPct = Math.round((adsLeft / Math.max(1, CONFIG.maxDailyAds)) * 100);
    let ringColor = '#F5B942';
    let ringTop = `${adsLeft}/${CONFIG.maxDailyAds}`;
    let ringBot = 'AD LIMIT';
    let ringCap = `${winRate}% Win Rate · ${acc.stats.wins}W-${acc.stats.losses}L`;
    if (isLive && m.currentInnings) {
      const inn = m.currentInnings;
      ringColor = '#00D4FF';
      ringCap = 'Live Match Progress';
      if (m.inningsNumber === 2 && m.target) {
        ringPct = Math.min(100, Math.round((inn.runs / Math.max(1, m.target)) * 100));
        ringTop = `${ringPct}%`;
        ringBot = `OF ${m.target}`;
      } else if (fmt.maxBalls) {
        ringPct = Math.min(100, Math.round((inn.balls / fmt.maxBalls) * 100));
        ringTop = `${inn.balls}/${fmt.maxBalls}`;
        ringBot = 'BALLS';
      } else {
        ringPct = 35;
        ringTop = `${inn.runs}/${inn.wickets}`;
        ringBot = `OVR ${formatOvers(inn.balls)}`;
      }
    }

    const displayedSkins = appState.bentoSkinTab === 'owned'
      ? HAND_SKINS.filter((s) => acc.unlockedSkins.includes(s.id))
      : HAND_SKINS;
    const cup = acc.tournament;
    const activeRd = cup.rounds[cup.currentRoundIndex] || cup.rounds[0];
    const cupRival = RIVAL_TEAMS.find((r) => r.id === activeRd.rivalId) || RIVAL_TEAMS[0];
    const captainName = (acc.team.players.find((p) => p.id === acc.team.captainId) || acc.team.players[0] || {}).name || 'Captain';

    el.innerHTML = `<div class="page-wrap">
      <!-- HERO MATCH CARD -->
      <section class="glass-card hero-card">
        <div class="hero-glow-tl"></div>
        <div class="hero-glow-br"></div>
        <div class="hero-top-row" style="position:relative;z-index:2">
          <div class="hero-pills">
            <span class="pill ${isLive ? 'pill-emerald' : 'pill-cyan'}">${badgeText}</span>
            <span class="pill">${esc(fmt.name)} &middot; ${esc(fmt.shortLabel)}</span>
            <span class="pill pill-gold">${esc(diff.name)} &middot; ${diff.coinMultiplier}x Coins</span>
          </div>
          <button type="button" class="pill" data-nav="rankings" style="cursor:pointer">City League Standings &rarr;</button>
        </div>

        <div class="hero-grid" style="position:relative;z-index:2">
          <div style="display:flex;flex-direction:column;gap:12px">
            <div>
              <div style="font-size:11px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#94A3B8">${isLive ? 'Live Floodlight Broadcast' : 'Featured Night Fixture'}</div>
              <h1 class="hero-title"><span style="color:${esc(acc.team.color)}">${esc(acc.team.name)}</span> <span style="color:#64748B;font-size:22px">VS</span> <span style="color:${esc(rival.color)}">${esc(rival.name)}</span></h1>
            </div>
            ${isLive && m.currentInnings ? `
              <div class="inner-box" style="display:flex;align-items:center;justify-content:space-between;gap:10px">
                <div>
                  <div style="font-size:10px;font-weight:800;color:#94A3B8">${m.currentInnings.battingSide === 'player' ? esc(acc.team.tag) : esc(rival.tag)} BATTING</div>
                  <div class="display-font text-gold" style="font-size:32px;font-weight:900;line-height:1">${m.currentInnings.runs}/${m.currentInnings.wickets} <span style="font-size:14px;color:#CBD5E1;font-family:var(--font-body)">(${formatOvers(m.currentInnings.balls)} OVR)</span></div>
                </div>
                ${m.target ? `<div class="pill pill-emerald" style="flex-direction:column;padding:6px 10px"><span style="font-size:9px">TARGET</span><strong class="display-font" style="font-size:22px;color:#fff;line-height:1">${m.target}</strong></div>` : ''}
              </div>` : `
              <p style="margin:0;font-size:13px;color:#CBD5E1;line-height:1.45">
                Call <strong class="text-cyan">Odd / Even</strong> at the toss, outread <strong>${esc(rival.city)}</strong> with 1&ndash;6 fingers, and earn <strong class="text-gold">Gold &amp; Silver Coins</strong> + XP toward your next Rank!
              </p>`}
            <div style="display:flex;flex-wrap:wrap;gap:8px">
              <button type="button" class="btn btn-gradient btn-lg" style="flex:1;min-width:180px" data-action="${isLive ? 'resume-match' : 'launch-match'}">
                &#9654; ${isLive ? 'RESUME LIVE MATCH' : 'LAUNCH MATCH'}
              </button>
              <button type="button" class="btn btn-dark btn-lg" style="border-color:rgba(245,185,66,0.58);color:#FCD34D" data-nav="auction">
                &#128296; TEAM AUCTION
              </button>
              ${isLive ? `<button type="button" class="btn btn-dark" data-action="launch-match">New Match</button>` : ''}
            </div>
          </div>

          <!-- Top-Down Horizontal Pitch Hand Preview -->
          <div class="pitch-preview-box">
            <div class="pitch-hand-col">
              <span class="pitch-tag-pill">${renderEmblemSvg(acc.team.emblem, acc.team.color, 13)} ${esc(acc.team.tag)}</span>
              <div class="pitch-preview-hand">
                <div class="hand-shake-wrap hand-player">${renderHandSvg(isLive && m.playerHandValue > 0 ? m.playerHandValue : 6, acc.equippedSkin, 'east', acc.team.color, 96)}</div>
              </div>
              <span class="pill pill-cyan" style="font-size:9px;padding:2px 7px">Your Hand</span>
            </div>
            <div class="pitch-hand-col">
              <div class="vs-crest">VS</div>
              <span class="pill" style="font-size:9px;padding:2px 7px;background:rgba(7,9,15,0.86)">Pitch Duel</span>
            </div>
            <div class="pitch-hand-col">
              <span class="pitch-tag-pill" style="border-color:rgba(245,185,66,0.35)">${renderEmblemSvg(rival.emblem, rival.color, 13)} ${esc(rival.tag)}</span>
              <div class="pitch-preview-hand">
                <div class="hand-shake-wrap hand-cpu">${renderHandSvg(isLive && m.cpuHandValue > 0 ? m.cpuHandValue : 4, rival.handSkinId, 'west', rival.color, 96)}</div>
              </div>
              <span class="pill" style="font-size:9px;padding:2px 7px;background:rgba(7,9,15,0.86)">${esc(rival.city)}</span>
            </div>
          </div>

          <!-- Progress / Ad Limit Ring -->
          <div class="ring-panel">
            ${renderProgressRing(ringPct, ringColor, ringTop, ringBot, 88)}
            <div style="display:flex;flex-direction:column;gap:6px;align-items:center">
              <div style="font-size:11px;font-weight:800">${esc(ringCap)}</div>
              ${!isLive ? `<button type="button" class="btn btn-sm" style="background:rgba(245,185,66,0.16);border:1px solid rgba(245,185,66,0.5);color:#F5B942" ${adsLeft <= 0 ? 'disabled' : ''} data-action="watch-ad">${adsLeft > 0 ? 'Watch Ad +Coins' : '0 Ads Left'}</button>` : ''}
            </div>
          </div>
        </div>

        <!-- Quick-Select Horizontal Scrollable Pills -->
        <div class="quick-setup-grid" style="position:relative;z-index:2">
          <div style="min-width:0">
            <div style="font-size:10px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#94A3B8;margin-bottom:5px">Match Format</div>
            <div class="h-scroll-row">
              ${MATCH_FORMATS.map((f) => `<button type="button" class="choice-pill ${appState.selectedFormat === f.id ? 'active-cyan' : ''}" data-action="sel-format" data-val="${f.id}"><span>${esc(f.name)}</span><span style="font-size:10px;opacity:0.75">${esc(f.shortLabel)}</span></button>`).join('')}
            </div>
          </div>
          <div style="min-width:0">
            <div style="font-size:10px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#94A3B8;margin-bottom:5px">AI Difficulty &amp; Coin Multiplier</div>
            <div class="h-scroll-row">
              ${DIFFICULTY_TIERS.map((d) => `<button type="button" class="choice-pill ${appState.selectedDifficulty === d.id ? 'active-gold' : ''}" data-action="sel-diff" data-val="${d.id}"><span>${esc(d.name)}</span><span style="padding:1px 6px;border-radius:5px;background:rgba(0,0,0,0.35);font-size:10px">${d.coinMultiplier}x</span></button>`).join('')}
            </div>
          </div>
        </div>
        <div style="position:relative;z-index:2;min-width:0">
          <div style="font-size:10px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#94A3B8;margin-bottom:5px">Quick Select City Rival</div>
          <div class="h-scroll-row">
            ${RIVAL_TEAMS.map((r) => `<button type="button" class="choice-pill ${appState.selectedRivalId === r.id ? 'active-rival' : ''}" data-action="sel-rival" data-val="${r.id}">${renderEmblemSvg(r.emblem, r.color, 15)}<span style="color:${appState.selectedRivalId === r.id ? r.color : ''}">${esc(r.tag)}</span><span style="font-size:11px;font-weight:600">${esc(r.name)}</span></button>`).join('')}
          </div>
        </div>
      </section>

      <!-- MYSTERY GIFT CRATE QUICK-ACTION BANNER -->
      ${renderGiftCrateSection(acc, 'dashboard')}

      <!-- LOWER 3-CARD BENTO GRID -->
      <div class="bento-grid-3">
        <!-- BENTO 1: HAND SKINS -->
        <section class="glass-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <div>
              <h2 class="display-font" style="margin:0;font-size:26px;text-transform:uppercase;line-height:1">Hand Skins</h2>
              <div style="font-size:11px;color:#94A3B8">${acc.unlockedSkins.length}/${HAND_SKINS.length} Unlocked</div>
            </div>
            <button type="button" class="text-cyan" style="font-size:12px;font-weight:800" data-nav="${appState.bentoSkinTab === 'owned' ? 'my_skins' : 'skin_shop'}">Full Shop &rarr;</button>
          </div>
          <div class="sub-tab-bar cols-2">
            <button type="button" class="sub-tab-btn ${appState.bentoSkinTab === 'shop' ? 'active' : ''}" data-action="bento-skin-tab" data-val="shop">Shop (${HAND_SKINS.length})</button>
            <button type="button" class="sub-tab-btn ${appState.bentoSkinTab === 'owned' ? 'active-emerald' : ''}" data-action="bento-skin-tab" data-val="owned">Owned (${acc.unlockedSkins.length})</button>
          </div>
          <div class="bento-skins-grid">
            ${displayedSkins.map((s) => {
              const owned = acc.unlockedSkins.includes(s.id);
              const eq = acc.equippedSkin === s.id;
              const bal = s.currency === 'gold' ? acc.coins : acc.silverCoins;
              const afford = bal >= s.price;
              const unlock = getSkinUnlockStatus(s, acc);
              const locked = !owned && !unlock.winMet;
              return `<div class="skin-mini-card ${rarityCardClass(s.rarity)} ${eq ? 'equipped' : ''} ${locked ? 'is-locked' : ''}">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:4px">
                  ${renderTierBadgeHtml(s)}
                  ${owned ? '<span style="font-size:9px;font-weight:900;color:#22C55E">OWNED</span>' : s.price === 0 ? '<span style="font-size:9px;font-weight:900;color:#22C55E">FREE</span>' : renderCurrencyChip(s.currency, s.price.toLocaleString(), true)}
                </div>
                <div class="skin-thumb ${locked ? 'is-locked' : ''}">
                  ${renderHandSvg(6, s.id, 'north', '', 54)}
                  ${locked ? `<span class="skin-lock-overlay" title="Locked">${renderLockIconSvg(11)}</span>` : ''}
                </div>
                <div class="display-font" style="font-size:18px;font-weight:900;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1">${esc(s.name)}</div>
                ${renderPowerBadgeHtml(s, true)}
                ${locked ? renderUnlockRequirementsHtml(unlock, true) : ''}
                ${eq
                  ? '<button type="button" disabled class="btn btn-sm btn-equipped full-width">EQUIPPED</button>'
                  : owned
                    ? `<button type="button" class="btn btn-sm btn-cyan full-width" data-action="equip-skin" data-val="${s.id}">EQUIP</button>`
                    : locked
                      ? `<button type="button" disabled class="btn btn-sm btn-task-locked full-width" style="min-height:36px">${renderLockIconSvg(11)} ${unlock.wins}/${unlock.winReq} WINS</button>`
                      : `<button type="button" class="btn btn-sm ${afford ? (s.currency === 'gold' ? 'btn-gold' : 'btn-silver') : 'btn-locked'} full-width" data-action="open-buy-skin" data-val="${s.id}">BUY</button>`}
              </div>`;
            }).join('')}
          </div>
        </section>

        <!-- BENTO 2: TEAM HUB -->
        <section class="glass-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <div>
              <h2 class="display-font" style="margin:0;font-size:26px;text-transform:uppercase;line-height:1">Team Hub</h2>
              <div style="font-size:11px;color:#94A3B8">${activeTeam ? 'Active Local Squad' : 'Free Agent Status'}</div>
            </div>
            <span class="pill pill-cyan" style="font-size:9px">Same browser only</span>
          </div>
          <div class="inner-box" style="display:flex;flex-direction:column;gap:10px">
            <div style="display:flex;align-items:center;gap:10px">
              <div style="width:48px;height:48px;border-radius:12px;border:2px solid ${esc(acc.team.color)};background:${esc(acc.team.color)}22;display:flex;align-items:center;justify-content:center;flex-shrink:0">
                ${renderEmblemSvg(acc.team.emblem, acc.team.color, 26)}
              </div>
              <div style="min-width:0">
                <div style="display:flex;align-items:center;gap:6px">
                  <span class="team-tag-chip" style="background:${esc(acc.team.color)}">${esc(acc.team.tag)}</span>
                  <span class="display-font" style="font-size:22px;font-weight:900;text-transform:uppercase">${esc(acc.team.name)}</span>
                </div>
                <div style="font-size:11px;color:#94A3B8;margin-top:2px">CPT: <strong style="color:#E2E8F0">${esc(captainName)}</strong></div>
              </div>
            </div>
            ${activeTeam ? `
              <div style="padding:9px 10px;border-radius:10px;background:#0F1624;border:1px solid rgba(245,185,66,0.38);display:flex;align-items:center;justify-content:space-between;gap:8px">
                <div>
                  <div style="font-size:10px;font-weight:800;color:#F5B942;text-transform:uppercase">Local Invite Code</div>
                  <div class="mono" style="font-size:15px;font-weight:900;letter-spacing:0.1em">${esc(activeTeam.inviteCode)}</div>
                </div>
                <button type="button" class="btn btn-sm btn-gold" data-action="copy-text" data-val="${esc(activeTeam.inviteCode)}" data-label="Invite Code">Copy</button>
              </div>` : `<div style="font-size:12px;color:#94A3B8">Create a squad to generate a local invite code or join an existing team on this browser.</div>`}
            <div>
              <div style="font-size:10px;font-weight:800;text-transform:uppercase;color:#94A3B8;margin-bottom:6px">Active Squad (${acc.team.players.length}/5)</div>
              <div style="display:flex;flex-wrap:wrap;gap:5px">
                ${acc.team.players.map((p, i) => `<span class="pill ${p.id === acc.team.captainId ? 'pill-gold' : ''}" style="font-size:10px">#${i + 1} ${esc(p.name)}${p.id === acc.team.captainId ? ' ★' : ''}</span>`).join('')}
              </div>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">
            <button type="button" class="btn btn-sm" style="background:rgba(0,212,255,0.14);border:1px solid rgba(0,212,255,0.48);color:#00D4FF;min-height:48px" data-nav="my_team">My Team</button>
            <button type="button" class="btn btn-sm" style="background:rgba(34,197,94,0.14);border:1px solid rgba(34,197,94,0.48);color:#22C55E;min-height:48px" data-nav="create_team">Create</button>
            <button type="button" class="btn btn-sm" style="background:rgba(245,185,66,0.14);border:1px solid rgba(245,185,66,0.48);color:#F5B942;min-height:48px" data-nav="join_team">Join Code</button>
          </div>
          <button type="button" class="btn btn-sm full-width" style="min-height:48px;background:linear-gradient(90deg,rgba(245,185,66,0.18),rgba(0,212,255,0.16));border:1px solid rgba(245,185,66,0.52);color:#FCD34D;justify-content:space-between;padding:0 14px" data-nav="auction">
            <span>&#128296; Team Auction &middot; Draft 5v5 vs AI</span>
            <span class="pill pill-gold" style="font-size:9px;padding:2px 7px">${appState.auction.status === 'complete' ? 'RESULTS READY' : `LOT ${appState.auction.currentIndex + 1}/10`}</span>
          </button>
        </section>

        <!-- BENTO 3: PROFILE, RECENT RESULTS & FLOODLIGHT CUP -->
        <section class="glass-card">
          <div class="inner-box" style="display:flex;flex-direction:column;gap:8px">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
              <div style="min-width:0">
                <div style="display:flex;align-items:center;gap:6px">
                  <strong style="font-size:14px">${esc(acc.displayName)}</strong>
                  <span class="pill" style="background:${rank.rankColor};color:#07090F;font-size:9px;padding:2px 6px;border:none">${esc(rank.rankTitle)} · Lv ${rank.level}</span>
                </div>
                <div class="mono" style="font-size:11px;color:#94A3B8;margin-top:2px">${acc.isGuest ? 'Guest' : `@${esc(acc.username)}`} · <span class="text-gold">${esc(acc.playerId)}</span></div>
              </div>
              <button type="button" class="btn btn-sm btn-dark" data-action="open-auth">${acc.isGuest ? 'Login' : 'Switch'}</button>
            </div>
            <div class="notice-bar notice-gold" style="padding:6px 9px;font-size:10px;align-items:center;justify-content:space-between">
              <span>Cloud Account · Saved online</span>
              <button type="button" style="text-decoration:underline;font-weight:800;color:#F5B942" data-nav="account_settings">Settings</button>
            </div>
          </div>

          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
              <span style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:0.08em;color:#94A3B8">Recent Match Results</span>
              <button type="button" class="text-cyan" style="font-size:11px;font-weight:800" data-nav="player_profile">Career Stats &rarr;</button>
            </div>
            ${acc.matchHistory.length === 0 ? '<div class="inner-box" style="font-size:11px;color:#94A3B8">No fixtures completed yet — launch a match to build your W/L streak!</div>' : `
              <div style="display:flex;flex-wrap:wrap;gap:6px">
                ${acc.matchHistory.slice(0, 6).map((rec) => {
                  const cls = rec.outcome === 'win' ? 'pill-emerald' : rec.outcome === 'tie' ? 'pill-gold' : 'pill-crimson';
                  const ltr = rec.outcome === 'win' ? 'W' : rec.outcome === 'tie' ? 'T' : 'L';
                  return `<span class="pill ${cls}" style="font-size:10px"><strong>${ltr}</strong> ${rec.playerRuns}/${rec.playerWickets} vs ${esc(rec.rivalTag)}</span>`;
                }).join('')}
              </div>`}
          </div>

          <!-- Active Floodlight Cup Card -->
          <div class="inner-box" style="background:linear-gradient(135deg,rgba(245,185,66,0.14),rgba(7,9,15,0.92),rgba(0,212,255,0.10));border-color:rgba(245,185,66,0.42);display:flex;flex-direction:column;gap:10px">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
              <div style="display:flex;align-items:center;gap:8px">
                <img src="./assets/images/championship_trophy.png" alt="Trophy" width="38" height="38" style="object-fit:contain" onerror="this.style.display='none'" />
                <div>
                  <div style="font-size:10px;font-weight:900;color:#F5B942;text-transform:uppercase">Active Tournament ${cup.cupsWon > 0 ? `· ${cup.cupsWon}x Champ` : ''}</div>
                  <div class="display-font" style="font-size:22px;font-weight:900;text-transform:uppercase;line-height:1">${esc(cup.name)}</div>
                </div>
              </div>
              <button type="button" class="text-cyan" style="font-size:11px;font-weight:800" data-nav="tournaments">Bracket &rarr;</button>
            </div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">
              ${cup.rounds.map((rd) => {
                const rv = RIVAL_TEAMS.find((r) => r.id === rd.rivalId) || RIVAL_TEAMS[0];
                const cls = rd.status === 'won' ? 'pill-emerald' : rd.status === 'current' ? 'pill-cyan' : rd.status === 'lost' ? 'pill-crimson' : '';
                return `<div class="pill ${cls}" style="flex-direction:column;padding:6px 4px;border-radius:9px"><span style="font-size:9px">${rd.shortLabel}</span><span style="font-size:11px">${rd.status === 'won' ? 'WON ✓' : rd.status === 'lost' ? 'OUT' : `vs ${rv.tag}`}</span></div>`;
              }).join('')}
            </div>
            <div style="display:flex;justify-content:space-between;font-size:11px;color:#CBD5E1">
              <span>Prize Pool (Free Virtual):</span>
              <strong class="text-gold">+${cup.prizeGold}G &middot; +${cup.prizeSilver}S</strong>
            </div>
            <button type="button" class="btn btn-gold full-width" data-action="${cup.status === 'active' ? 'play-cup-round' : 'open-tournaments'}">
              ${cup.status === 'active' ? `Play ${activeRd.roundName} vs ${cupRival.tag}` : cup.status === 'won' ? 'Cup Won! Start Next Season' : 'Restart Knockout Cup'}
            </button>
          </div>
        </section>
      </div>
    </div>`;
  }

  // =========================================================================
  // 15. VIEW 2: PLAY ARENA (SETUP LAUNCHER + LIVE MATCH HAND DUEL)
  // =========================================================================
  function renderPlay() {
    const el = document.getElementById('view-play');
    if (!el) return;
    const acc = getActiveAccount();
    const m = appState.match;

    if (m.phase === 'setup') {
      const setupRival = RIVAL_TEAMS.find((r) => r.id === appState.selectedRivalId) || RIVAL_TEAMS[0];
      el.innerHTML = `<div style="flex:1;min-height:0;overflow-y:auto;touch-action:pan-y">
        <div class="page-wrap narrow">
          <div class="glass-card" style="flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:space-between">
            <div>
              <button type="button" class="text-cyan" style="font-size:12px;font-weight:800;margin-bottom:6px" data-nav="dashboard">&larr; Back to Dashboard</button>
              <h1 class="display-font" style="margin:0;font-size:36px;text-transform:uppercase;line-height:1">${esc(acc.team.name)} vs <span style="color:${esc(setupRival.color)}">${esc(setupRival.name)}</span></h1>
              <p style="margin:6px 0 0;font-size:13px;color:#CBD5E1">Select your format, AI difficulty, and city rival, then step onto the floodlit pitch!</p>
            </div>
            <button type="button" class="btn btn-gradient btn-lg" data-action="launch-match">&#9654; LAUNCH MATCH</button>
          </div>
          <div class="grid-2">
            <div class="glass-card">
              <h2 class="display-font text-gold" style="margin:0;font-size:24px;text-transform:uppercase">1. Select Match Format</h2>
              ${MATCH_FORMATS.map((f) => `<button type="button" class="toggle-row" style="${appState.selectedFormat === f.id ? 'border-color:#00D4FF;background:rgba(0,212,255,0.14)' : ''}" data-action="sel-format" data-val="${f.id}">
                <div><div style="font-size:14px;font-weight:800">${esc(f.name)}</div><div style="font-size:11px;color:#94A3B8">${esc(f.description)}</div></div>
                <span class="pill pill-gold" style="font-size:10px">${esc(f.shortLabel)}</span>
              </button>`).join('')}
            </div>
            <div class="glass-card">
              <h2 class="display-font text-gold" style="margin:0;font-size:24px;text-transform:uppercase">2. Select AI Difficulty</h2>
              ${DIFFICULTY_TIERS.map((d) => `<button type="button" class="toggle-row" style="${appState.selectedDifficulty === d.id ? 'border-color:#00D4FF;background:rgba(0,212,255,0.14)' : ''}" data-action="sel-diff" data-val="${d.id}">
                <div><div style="font-size:14px;font-weight:800">${esc(d.name)}</div><div style="font-size:11px;color:#94A3B8">${esc(d.description)}</div></div>
                <span class="pill" style="background:${d.badgeColor};color:#07090F;border:none;font-size:10px">${d.coinMultiplier}x COINS</span>
              </button>`).join('')}
            </div>
          </div>
          <div class="glass-card">
            <h2 class="display-font text-gold" style="margin:0;font-size:24px;text-transform:uppercase">3. Choose International City Rival</h2>
            <div class="grid-3">
              ${RIVAL_TEAMS.map((r) => `<button type="button" class="toggle-row" style="${appState.selectedRivalId === r.id ? 'border-color:#00D4FF;background:rgba(0,212,255,0.14)' : ''}" data-action="sel-rival" data-val="${r.id}">
                <div style="display:flex;align-items:center;gap:10px;min-width:0">
                  <div style="width:42px;height:42px;border-radius:10px;border:1px solid ${r.color};background:${r.color}22;display:flex;align-items:center;justify-content:center;flex-shrink:0">${renderEmblemSvg(r.emblem, r.color, 22)}</div>
                  <div style="min-width:0">
                    <div style="display:flex;align-items:center;gap:6px"><span class="team-tag-chip" style="background:${r.color}">${r.tag}</span><strong style="font-size:13px">${esc(r.name)}</strong></div>
                    <div style="font-size:10px;color:#94A3B8;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">XI: ${esc(r.roster.slice(0, 3).join(', '))}</div>
                  </div>
                </div>
              </button>`).join('')}
            </div>
          </div>
        </div>
      </div>`;
      return;
    }

    // LIVE MATCH ARENA
    const fmt = MATCH_FORMATS.find((f) => f.id === m.formatId) || MATCH_FORMATS[2];
    const diff = DIFFICULTY_TIERS.find((d) => d.id === m.difficultyId) || DIFFICULTY_TIERS[1];
    const { pTeam: myTeam, rTeam: rival } = getMatchTeams(m, acc);
    const inn = m.currentInnings;
    const batter = inn ? Object.values(inn.batterStats)[inn.wickets % Math.max(1, Object.values(inn.batterStats).length)] : null;
    const bowler = inn ? Object.values(inn.bowlerStats)[Math.floor(inn.balls / 6) % Math.max(1, Object.values(inn.bowlerStats).length)] : null;

    let chaseText = '';
    if (m.inningsNumber === 2 && m.target !== null && inn) {
      const need = Math.max(0, m.target - inn.runs);
      if (fmt.maxBalls === null) {
        const wLeft = Math.max(0, fmt.maxWickets - inn.wickets);
        chaseText = `Target ${m.target} · Need ${need} ${need === 1 ? 'run' : 'runs'} · ${wLeft} wkt left`;
      } else {
        const bLeft = Math.max(0, fmt.maxBalls - inn.balls);
        chaseText = `Target ${m.target} · Need ${need} ${need === 1 ? 'run' : 'runs'} from ${bLeft} ${bLeft === 1 ? 'ball' : 'balls'}`;
      }
    }

    const isShaking = m.shakeStep > 0;
    const isRevealing = m.phase === 'ball_reveal' || m.phase === 'toss_result';
    const handMotionCls = isShaking
      ? `is-shaking shake-step-${m.shakeStep}${acc.settings.fastMode ? ' is-fast' : ''}`
      : isRevealing
        ? 'is-revealing'
        : '';
    const isPicking = m.phase === 'toss_pick' || m.phase === 'ball_pick';

    let dockHtml = '';
    if (m.phase === 'toss_call') {
      dockHtml = `<div style="width:100%;max-width:520px;margin:0 auto;display:flex;flex-direction:column;align-items:center;gap:8px">
        <div class="display-font text-gold" style="font-size:22px;font-weight:900;letter-spacing:0.06em">COIN-FREE HAND TOSS &middot; CALL ODD OR EVEN</div>
        <div style="width:100%;display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <button type="button" class="btn btn-cyan btn-lg display-font" style="font-size:22px" data-action="call-toss" data-val="odd">CALL ODD</button>
          <button type="button" class="btn btn-gold btn-lg display-font" style="font-size:22px" data-action="call-toss" data-val="even">CALL EVEN</button>
        </div>
      </div>`;
    } else if (m.phase === 'toss_result') {
      dockHtml = m.tossWinner === 'player'
        ? `<div style="width:100%;max-width:520px;margin:0 auto;display:flex;flex-direction:column;align-items:center;gap:8px">
            <div class="display-font text-emerald" style="font-size:22px;font-weight:900">YOU WON THE TOSS! CHOOSE YOUR SIDE</div>
            <div style="width:100%;display:grid;grid-template-columns:1fr 1fr;gap:10px">
              <button type="button" class="btn btn-emerald btn-lg display-font" style="font-size:22px" data-action="choose-side" data-val="bat">BAT FIRST</button>
              <button type="button" class="btn btn-cyan btn-lg display-font" style="font-size:22px" data-action="choose-side" data-val="bowl">BOWL FIRST</button>
            </div>
          </div>`
        : `<div style="text-align:center;font-size:14px;font-weight:800;color:#F5B942;padding:12px">Setting field for Innings 1...</div>`;
    } else if (m.phase === 'innings_break' && m.innings1) {
      dockHtml = `<div style="width:100%;max-width:520px;margin:0 auto;display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center">
        <div class="display-font text-gold" style="font-size:26px;font-weight:900">INNINGS BREAK &middot; TARGET ${m.target}</div>
        <div style="font-size:12px;color:#CBD5E1">${m.innings1.battingSide === 'player' ? `You posted ${m.innings1.runs}/${m.innings1.wickets}. Time to defend with the ball!` : `${esc(rival.name)} posted ${m.innings1.runs}/${m.innings1.wickets}. Chase ${m.target} to win!`}</div>
        <button type="button" class="btn btn-emerald btn-lg display-font" style="min-width:240px;font-size:22px" data-action="start-innings-2">START INNINGS 2 CHASE</button>
      </div>`;
    } else {
      const isBattingNow = Boolean(inn && inn.battingSide === 'player');
      const prompt = m.phase === 'toss_pick'
        ? `Toss (${(m.tossCall || '').toUpperCase()}) · Pick 1–6 fingers`
        : isBattingNow
          ? 'You are BATTING · Tap 1–6 to score (6 = 👍)'
          : 'You are BOWLING · Match CPU to take a wicket';
      dockHtml = `<div style="width:100%;max-width:660px;margin:0 auto;display:flex;flex-direction:column;gap:6px">
        <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:#94A3B8;padding:0 4px">
          <span>${prompt}</span><span class="text-cyan desktop-only">Keys 1–6</span>
        </div>
        <div class="finger-grid">
          ${[1, 2, 3, 4, 5, 6].map((n) => `
            <button type="button" class="finger-pad ${n === 6 ? 'pad-six' : n === 4 ? 'pad-four' : ''}" ${!isPicking ? 'disabled' : ''} data-action="pick-finger" data-val="${n}" aria-label="${n === 6 ? '6 fingers thumbs up' : `${n} fingers`}">
              <span class="finger-num">${n}</span>
              <span class="finger-lbl">${n === 6 ? 'THUMB' : n === 4 ? 'FOUR' : 'RUN'}</span>
            </button>`).join('')}
        </div>
      </div>`;
    }

    // Build compact circular SVG charge-ring power button placed NEXT TO player's hand
    const equippedSkin = getSkinById(acc.equippedSkin);
    const tierMeta = getSkinTierMeta(equippedSkin);
    const pwrObj = m.power || createMatchPowerState(acc.equippedSkin);
    const chargeReq = PowersCfg ? PowersCfg.CHARGE_BALLS_REQUIRED : 6;
    const chargeVal = Math.max(0, Math.min(chargeReq, Math.floor(m.powerCharge || 0)));
    const isBattingNowForRing = Boolean(inn && inn.battingSide === 'player');
    const phaseAllowed = Boolean(
      inn &&
      m.phase === 'ball_pick' &&
      (pwrObj.phase === 'any' || (pwrObj.phase === 'batting' && isBattingNowForRing) || (pwrObj.phase === 'bowling' && !isBattingNowForRing))
    );
    const isUsed = Boolean(m.powerUsed || pwrObj.used);
    const isArmed = Boolean(m.armedPower || m.activeHint);
    const isCharged = chargeVal >= chargeReq && !isUsed;
    const canActivateRing = isCharged && !isArmed && phaseAllowed;

    const ringRadius = 25;
    const ringCirc = 2 * Math.PI * ringRadius;
    const ringPct = isUsed ? 0 : isArmed ? 1 : (chargeVal / Math.max(1, chargeReq));
    const ringOffset = ringCirc * (1 - Math.max(0, Math.min(1, ringPct)));
    const ringStateClass = isUsed
      ? 'is-used'
      : isArmed
        ? 'is-armed'
        : canActivateRing
          ? 'is-ready'
          : isCharged
            ? 'is-phase-locked'
            : 'is-charging';
    const ringMainText = isUsed
      ? 'USED'
      : m.activeHint
        ? (m.activeHint.kind === 'peek' ? m.activeHint.parity : 'LOCK')
        : m.armedPower
          ? 'ARMED'
          : canActivateRing
            ? 'READY'
            : isCharged
              ? (pwrObj.phase === 'batting' ? 'BAT' : 'BOWL')
              : `${chargeVal}/${chargeReq}`;
    const ringSubText = isUsed
      ? '1/1'
      : isArmed
        ? (pwrObj.shortLabel || 'ON')
        : canActivateRing
          ? (pwrObj.shortLabel || 'USE')
          : isCharged
            ? (pwrObj.shortLabel || 'WAIT')
            : (pwrObj.shortLabel || 'PWR');
    const ringAriaLabel = isUsed
      ? `${pwrObj.name} already used this match`
      : m.activeHint
        ? `${pwrObj.name} active: ${m.activeHint.text}`
        : m.armedPower
          ? `${pwrObj.name} armed`
          : canActivateRing
            ? `Activate ${pwrObj.name}: ${pwrObj.desc}`
            : `${pwrObj.name}, charged ${chargeVal} of ${chargeReq} balls`;

    const powerStatusLabel = m.activeHint
      ? m.activeHint.text
      : m.powerPulseActive && m.powerLabelText
        ? m.powerLabelText
        : m.armedPower
          ? (m.armedPower === 'second_chance' ? 'SAVE ARMED' : '2× ARMED')
          : '';

    const calloutText = m.lastCallout && m.lastCallout.text ? String(m.lastCallout.text) : '';
    const isInningsStartBanner = Boolean(
      !isShaking &&
      m.lastCallout &&
      /^(YOU BAT FIRST|YOU BOWL FIRST|TARGET:\s*\d+)/i.test(calloutText)
    );
    const isTopPitchBanner = Boolean(
      !isShaking &&
      m.lastCallout &&
      (isInningsStartBanner || /^(YOU WON THE TOSS)/i.test(calloutText) || /WON TOSS$/i.test(calloutText))
    );
    const showSubStrip = Boolean(
      !isShaking &&
      m.lastCallout &&
      m.lastCallout.subtext &&
      !isInningsStartBanner
    );

    const playerPowerRingHtml = `<button
      type="button"
      class="hand-power-btn ${ringStateClass}"
      style="--tier-color:${tierMeta.color};--tier-glow:${tierMeta.glow};--tier-glow-soft:${tierMeta.glowSoft}"
      ${canActivateRing ? '' : 'disabled'}
      data-action="activate-power"
      aria-label="${esc(ringAriaLabel)}"
      title="${esc(pwrObj.name + ' — ' + pwrObj.desc)}">
      <svg class="hand-power-ring-svg" viewBox="0 0 60 60" aria-hidden="true">
        <circle cx="30" cy="30" r="${ringRadius}" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="4.5" />
        <circle class="hand-power-ring-progress" cx="30" cy="30" r="${ringRadius}" fill="none" stroke="${isArmed ? '#22C55E' : isUsed ? '#64748B' : tierMeta.color}" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="${ringCirc.toFixed(1)}" stroke-dashoffset="${ringOffset.toFixed(1)}" />
      </svg>
      <span class="hand-power-inner">
        <span class="hand-power-main">${esc(ringMainText)}</span>
        <span class="hand-power-sub">${esc(ringSubText)}</span>
      </span>
    </button>`;

    el.innerHTML = `<div class="arena-live-shell">
      <div class="arena-main">
        <!-- Broadcast Scoreboard -->
        <div class="broadcast-ribbon">
          <div class="broadcast-top">
            <div class="broadcast-score-group">
              <span class="team-tag-chip" style="background:${inn && inn.battingSide === 'cpu' ? rival.color : myTeam.color}">${esc(inn && inn.battingSide === 'cpu' ? rival.tag : myTeam.tag)}</span>
              <span class="broadcast-score-num">${inn ? `${inn.runs}/${inn.wickets}` : 'TOSS'}</span>
              ${inn ? `<span style="font-size:12px;font-weight:700;color:#CBD5E1">OVR ${formatOvers(inn.balls)}${fmt.overs !== null ? `/${fmt.overs}` : ''}</span>` : ''}
              <span class="pill pill-cyan" style="font-size:10px;padding:2px 7px">${inn ? (inn.battingSide === 'player' ? 'BATTING' : 'BOWLING') : m.isAuctionMatch ? 'AUCTION 5V5' : m.isTournamentMatch ? 'CUP FIXTURE' : `${fmt.name} · ${diff.name}`}</span>
            </div>
            <div style="display:flex;align-items:center;gap:8px">
              ${inn ? `<div class="balls-tracker" aria-label="Last 6 balls">
                ${[0, 1, 2, 3, 4, 5].map((i) => {
                  const b = inn.recentBalls[i];
                  const cls = !b ? '' : b.powerTag === 'SURGE' ? 'surged' : b.powerTag === 'SHIELD' ? 'shielded' : b.isWicket ? 'wicket' : (b.runsAwarded >= 4) ? 'boundary' : 'run';
                  return `<span class="ball-dot ${cls}" title="${b && b.powerTag ? esc(b.powerTag) : ''}">${b ? esc(b.label) : '&middot;'}</span>`;
                }).join('')}
              </div>` : ''}
              <button type="button" class="pill ${acc.settings.fastMode ? 'pill-gold' : ''}" style="cursor:pointer;font-size:10px;padding:4px 8px" data-action="toggle-setting" data-val="fastMode">&#9889; Fast</button>
            </div>
          </div>
          ${inn ? `<div class="broadcast-stats-row">
            <div>
              ${batter ? `<strong>BAT:</strong> ${esc(batter.name)} <span class="text-gold">${batter.runs}(${batter.ballsFaced})</span>` : ''}
              <span style="color:#475569;margin:0 6px">|</span>
              ${bowler ? `<strong>BOWL:</strong> ${esc(bowler.name)} <span class="text-cyan">${bowler.wickets}-${bowler.runsConceded}</span>` : ''}
            </div>
            ${chaseText ? `<span class="chase-pill">${esc(chaseText)}</span>` : ''}
          </div>` : ''}
        </div>

        <!-- Horizontal Face-Off Hand Showdown (Player LEFT -> <- CPU RIGHT) -->
        <div class="duel-stage">
          ${isTopPitchBanner
            ? `<div class="pitch-top-badge tone-${m.lastCallout.tone}" role="status">${esc(m.lastCallout.text)}</div>`
            : ''}
          <div class="duel-faceoff-row">
            <!-- LEFT END: Player Equipped Hand facing RIGHT + Circular SVG Power Ring -->
            <div class="duel-end duel-player" style="--tier-color:${tierMeta.color};--tier-glow:${tierMeta.glow};--tier-glow-soft:${tierMeta.glowSoft}">
              ${powerStatusLabel ? `<div class="hand-power-status-chip ${m.activeHint ? 'is-hint' : ''}" aria-live="polite">${esc(powerStatusLabel)}</div>` : ''}
              <div class="duel-nameplate player" style="border-color:${tierMeta.color}AA">
                ${renderEmblemSvg(myTeam.emblem, myTeam.color, 14)}
                <span class="duel-name-full">${esc(myTeam.name)}</span>
                <span class="duel-name-tag">${esc(myTeam.tag)}</span>
              </div>
              <div class="player-hand-row">
                ${playerPowerRingHtml}
                <div class="hand-stage-slot has-tier-glow ${m.powerPulseActive ? 'is-power-pulsing' : ''}">
                  <div class="hand-tier-halo" aria-hidden="true"></div>
                  <div class="hand-shake-wrap hand-player ${handMotionCls}">${renderHandSvg(m.playerHandValue, acc.equippedSkin, 'east', myTeam.color, 160)}</div>
                </div>
              </div>
              <div class="duel-value-badge player ${m.playerHandValue > 0 ? 'revealed' : ''}" aria-label="Your pick">
                ${m.playerHandValue > 0
                  ? `<span class="duel-val-num">${m.playerHandValue}</span><span class="duel-val-sub">${m.playerHandValue === 6 ? 'THUMB' : 'PICK'}</span>`
                  : `<span class="duel-val-sub">${isShaking ? 'SHAKE' : 'YOU'}</span>`}
              </div>
            </div>

            <!-- CENTER CLASH GAP: VS Crest, 3-Shake Beat, or Ball Reveal Callout -->
            <div class="callout-zone">
              ${isShaking
                ? `<div class="shake-pill">${m.shakeStep === 1 ? 'READY...' : m.shakeStep === 2 ? 'SET...' : 'SHOW!'}</div>`
                : m.lastCallout && !isTopPitchBanner
                  ? `<div class="callout-banner tone-${m.lastCallout.tone}"><div class="callout-headline">${esc(m.lastCallout.text)}</div></div>`
                  : `<div class="duel-vs-crest" aria-hidden="true">VS</div>`}
            </div>

            <!-- RIGHT END: CPU Rival Hand facing LEFT -->
            <div class="duel-end duel-cpu">
              <div class="duel-nameplate cpu">
                ${renderEmblemSvg(rival.emblem, rival.color, 14)}
                <span class="duel-name-full">${esc(rival.name)}</span>
                <span class="duel-name-tag">${esc(rival.tag)}</span>
              </div>
              <div class="hand-stage-slot">
                <div class="hand-shake-wrap hand-cpu ${handMotionCls}">${renderHandSvg(m.cpuHandValue, rival.handSkinId, 'west', rival.color, 160)}</div>
              </div>
              <div class="duel-value-badge cpu ${m.cpuHandValue > 0 ? 'revealed' : ''}" aria-label="Rival pick">
                ${m.cpuHandValue > 0
                  ? `<span class="duel-val-num">${m.cpuHandValue}</span><span class="duel-val-sub">${m.cpuHandValue === 6 ? 'THUMB' : 'PICK'}</span>`
                  : `<span class="duel-val-sub">${isShaking ? 'SHAKE' : 'CPU'}</span>`}
              </div>
            </div>
          </div>

          ${showSubStrip
            ? `<div class="callout-sub-strip tone-${m.lastCallout.tone}">${esc(m.lastCallout.subtext)}</div>`
            : ''}
        </div>
      </div>

      <div class="action-dock">${dockHtml}</div>
    </div>`;
  }

  // =========================================================================
  // 16. VIEW 3: SKIN SHOP & MY SKINS
  // =========================================================================
  function renderShop() {
    const el = document.getElementById('view-shop');
    if (!el) return;
    const acc = getActiveAccount();
    const adsLeft = Math.max(0, CONFIG.maxDailyAds - acc.dailyAdsUsed);
    const ownedSkins = HAND_SKINS.filter((s) => acc.unlockedSkins.includes(s.id));
    const preview = getSkinById(appState.shopSelectedSkinId);

    const previewUnlock = getSkinUnlockStatus(preview, acc);
    const previewOwned = acc.unlockedSkins.includes(preview.id);
    const previewEq = acc.equippedSkin === preview.id;
    const previewLocked = !previewOwned && !previewUnlock.winMet;
    const previewBal = preview.currency === 'gold' ? acc.coins : acc.silverCoins;
    const previewAfford = previewBal >= preview.price;

    const unlockedCount = HAND_SKINS.filter((s) => getSkinUnlockStatus(s, acc).isUnlocked).length;
    const lockedCount = HAND_SKINS.length - unlockedCount;
    const tier1Count = HAND_SKINS.filter((s) => s.tier === 1).length;
    const tier2Count = HAND_SKINS.filter((s) => s.tier === 2).length;
    const tier3Count = HAND_SKINS.filter((s) => s.tier === 3).length;

    let list = HAND_SKINS;
    if (appState.shopSubTab === 'my_skins') list = ownedSkins;
    else if (appState.shopCurrencyFilter === 'unlocked') list = HAND_SKINS.filter((s) => getSkinUnlockStatus(s, acc).isUnlocked);
    else if (appState.shopCurrencyFilter === 'locked') list = HAND_SKINS.filter((s) => !getSkinUnlockStatus(s, acc).isUnlocked);
    else if (appState.shopCurrencyFilter === 'tier1') list = HAND_SKINS.filter((s) => s.tier === 1);
    else if (appState.shopCurrencyFilter === 'tier2') list = HAND_SKINS.filter((s) => s.tier === 2);
    else if (appState.shopCurrencyFilter === 'tier3') list = HAND_SKINS.filter((s) => s.tier === 3);
    else if (appState.shopCurrencyFilter === 'free') list = HAND_SKINS.filter((s) => s.price === 0);

    const previewTier = getSkinTierMeta(preview);

    el.innerHTML = `<div class="page-wrap narrow">
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px">
        <div class="sub-tab-bar cols-2" style="flex:1;min-width:240px">
          <button type="button" class="sub-tab-btn ${appState.shopSubTab === 'store' ? 'active' : ''}" data-action="shop-sub" data-val="store">Skin Shop (${HAND_SKINS.length})</button>
          <button type="button" class="sub-tab-btn ${appState.shopSubTab === 'my_skins' ? 'active-emerald' : ''}" data-action="shop-sub" data-val="my_skins">My Skins (${ownedSkins.length}/${HAND_SKINS.length})</button>
        </div>
        <div class="glass-card" style="flex-direction:row;flex-wrap:wrap;align-items:center;padding:8px 12px;gap:8px">
          ${renderCurrencyChip('gold', acc.coins)}
          ${renderCurrencyChip('silver', acc.silverCoins)}
          <button type="button" class="btn btn-sm btn-gold" ${adsLeft <= 0 ? 'disabled' : ''} data-action="watch-ad">+Coins (${adsLeft}/${CONFIG.maxDailyAds})</button>
        </div>
      </div>

      <!-- Mystery Box (150 Gold Coins · 70/25/5 Rates · 30-Box Tier 3 Pity) -->
      ${renderGiftCrateSection(acc, 'shop')}

      <!-- Interactive 1-6 Pose Showcase -->
      <div class="glass-card ${rarityCardClass(preview.rarity)}" style="flex-direction:row;flex-wrap:wrap;align-items:center;gap:16px;border-color:${previewTier.color}66">
        <div class="inner-box" style="position:relative;width:154px;height:154px;display:flex;align-items:center;justify-content:center;flex-shrink:0;margin:0 auto;box-shadow:0 0 22px ${previewTier.glowSoft}">
          ${renderHandSvg(appState.shopPreviewPose, preview.id, 'north', '', 134)}
          ${previewLocked ? `<span class="skin-lock-overlay" style="top:8px;right:8px;width:26px;height:26px" title="Locked">${renderLockIconSvg(13)}</span>` : ''}
        </div>
        <div style="flex:1;min-width:220px;display:flex;flex-direction:column;gap:8px">
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:7px">
            ${renderTierBadgeHtml(preview)}
            ${!previewOwned && previewUnlock.hasRequirements
              ? `<span class="lock-status-pill ${previewLocked ? 'is-locked' : 'is-unlocked'}">${previewLocked ? `${renderLockIconSvg(9)} LOCKED` : `${renderUnlockIconSvg(9)} UNLOCKED`}</span>`
              : ''}
            ${previewOwned ? '<span class="pill pill-emerald" style="font-size:10px;padding:2px 8px">OWNED</span>' : preview.price === 0 ? '<span class="pill pill-emerald">FREE</span>' : renderCurrencyChip(preview.currency, preview.price.toLocaleString())}
          </div>
          <h2 class="display-font" style="margin:0;font-size:32px;text-transform:uppercase;line-height:1">${esc(preview.name)}</h2>
          <p style="margin:0;font-size:13px;color:#CBD5E1">${esc(preview.tagline)}</p>
          ${renderPowerBadgeHtml(preview, false)}
          ${!previewOwned && previewUnlock.hasRequirements ? renderUnlockRequirementsHtml(previewUnlock, false) : ''}
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px">
            <span style="font-size:11px;font-weight:800;color:#94A3B8;text-transform:uppercase">Test 1–6 Fingers:</span>
            ${[1, 2, 3, 4, 5, 6].map((n) => `<button type="button" class="btn btn-sm ${appState.shopPreviewPose === n ? 'btn-cyan' : 'btn-dark'}" style="min-width:42px;padding:0 10px" data-action="shop-pose" data-val="${n}">${n === 6 ? '6 👍' : n}</button>`).join('')}
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
            ${previewEq
              ? '<button type="button" disabled class="btn btn-sm btn-equipped">✓ EQUIPPED</button>'
              : previewOwned
                ? `<button type="button" class="btn btn-sm btn-cyan" data-action="equip-skin" data-val="${preview.id}">EQUIP SKIN</button>`
                : previewLocked
                  ? `<button type="button" disabled class="btn btn-sm btn-task-locked">${renderLockIconSvg(12)} LOCKED · Wins: ${previewUnlock.wins}/${previewUnlock.winReq}</button>`
                  : `<button type="button" class="btn btn-sm ${previewAfford ? (preview.currency === 'gold' ? 'btn-gold' : 'btn-silver') : 'btn-locked'}" data-action="open-buy-skin" data-val="${preview.id}">BUY · ${preview.price.toLocaleString()} ${preview.currency === 'gold' ? 'GOLD' : 'SILVER'}</button>`}
          </div>
        </div>
      </div>

      ${appState.shopSubTab === 'store' ? `<div class="shop-filter-row" role="tablist" aria-label="Filter hand skins">
        ${[
          ['all', `All (${HAND_SKINS.length})`],
          ['unlocked', `Unlocked (${unlockedCount})`],
          ['locked', `Locked (${lockedCount})`],
          ['tier1', `Tier 1 (${tier1Count})`],
          ['tier2', `Tier 2 (${tier2Count})`],
          ['tier3', `Tier 3 (${tier3Count})`],
          ['free', 'Free'],
        ].map(([id, lbl]) => {
          const active = appState.shopCurrencyFilter === id;
          const activeCls = active ? (id === 'tier3' ? 'active-gold' : 'active-cyan') : '';
          return `<button type="button" class="choice-pill ${activeCls}" data-action="shop-filter" data-val="${id}">${lbl}</button>`;
        }).join('')}
      </div>` : ''}

      <div class="shop-grid">
        ${list.length === 0 ? `<div class="glass-card" style="grid-column:1 / -1;text-align:center;padding:28px;color:#94A3B8;font-size:13px">No hand skins match this filter yet.</div>` : list.map((s) => {
          const owned = acc.unlockedSkins.includes(s.id);
          const eq = acc.equippedSkin === s.id;
          const bal = s.currency === 'gold' ? acc.coins : acc.silverCoins;
          const afford = bal >= s.price;
          const sel = appState.shopSelectedSkinId === s.id;
          const unlock = getSkinUnlockStatus(s, acc);
          const locked = !owned && !unlock.winMet;
          const tm = getSkinTierMeta(s);
          return `<div class="glass-card skin-shop-card ${rarityCardClass(s.rarity)} ${eq ? 'is-equipped' : ''} ${sel && !eq ? 'is-selected' : ''}" style="${!eq && !sel ? `border-color:${tm.color}44` : ''}" data-action="shop-preview" data-val="${s.id}">
            <div style="display:flex;align-items:center;gap:10px">
              <div class="skin-shop-thumb" style="box-shadow:0 0 12px ${tm.glowSoft}">
                ${renderHandSvg(appState.shopPreviewPose, s.id, 'north', '', 62)}
                ${locked ? `<span class="skin-lock-overlay" title="Locked">${renderLockIconSvg(11)}</span>` : ''}
              </div>
              <div style="min-width:0;flex:1">
                <div class="skin-status-row" style="margin-bottom:4px">
                  ${renderTierBadgeHtml(s)}
                  ${owned ? '<span style="font-size:10px;font-weight:900;color:#22C55E">OWNED</span>' : s.price === 0 ? '<span style="font-size:10px;font-weight:900;color:#22C55E">FREE</span>' : renderCurrencyChip(s.currency, s.price.toLocaleString(), true)}
                </div>
                <div class="display-font" style="font-size:22px;font-weight:900;text-transform:uppercase;line-height:1">${esc(s.name)}</div>
                <div style="font-size:11px;color:#94A3B8;margin-top:2px;line-height:1.3">${esc(s.tagline)}</div>
              </div>
            </div>
            ${renderPowerBadgeHtml(s, false)}
            ${!owned && unlock.hasRequirements ? renderUnlockRequirementsHtml(unlock, false) : ''}
            ${!owned && !locked && !afford ? `<div style="font-size:11px;font-weight:700;color:#FCA5A5;text-align:center">Need ${(s.price - bal).toLocaleString()} more ${s.currency === 'gold' ? 'Gold' : 'Silver'}</div>` : ''}
            ${eq
              ? '<button type="button" disabled class="btn btn-equipped full-width">✓ EQUIPPED</button>'
              : owned
                ? `<button type="button" class="btn btn-cyan full-width" data-action="equip-skin" data-val="${s.id}">EQUIP</button>`
                : locked
                  ? `<button type="button" disabled class="btn btn-task-locked full-width">${renderLockIconSvg(12)} LOCKED · ${unlock.wins}/${unlock.winReq} WINS</button>`
                  : `<button type="button" class="btn ${afford ? (s.currency === 'gold' ? 'btn-gold' : 'btn-silver') : 'btn-locked'} full-width" data-action="open-buy-skin" data-val="${s.id}">BUY · ${s.price.toLocaleString()} ${s.currency === 'gold' ? 'GOLD' : 'SILVER'}</button>`}
          </div>`;
        }).join('')}
      </div>
    </div>`;
  }

  // =========================================================================
  // 17. VIEW 4: TEAM HUB (MY TEAM / CREATE TEAM / JOIN TEAM)
  // =========================================================================
  function renderTeam() {
    const el = document.getElementById('view-team');
    if (!el) return;
    const acc = getActiveAccount();
    const activeTeam = getActiveTeamRecord();
    const allTeams = Object.values(store.teams);
    let bodyHtml = '';

    if (appState.teamSubTab === 'my_team') {
      if (!activeTeam) {
        bodyHtml = `<div class="glass-card" style="align-items:center;text-align:center;padding:28px">
          <h2 class="display-font" style="margin:0;font-size:32px;text-transform:uppercase">Free Agent Status</h2>
          <p style="margin:0;font-size:13px;color:#CBD5E1;max-width:420px">You are not currently linked to a registered squad. Create a new team with a unique local invite code or join an existing browser team!</p>
          <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:8px">
            <button type="button" class="btn btn-cyan" data-action="team-sub" data-val="create_team">Create Team</button>
            <button type="button" class="btn btn-gold" data-action="team-sub" data-val="join_team">Join by Code</button>
          </div>
        </div>`;
      } else {
        bodyHtml = `
          <div class="glass-card">
            <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px">
              <div style="display:flex;align-items:center;gap:12px">
                <div style="width:54px;height:54px;border-radius:14px;border:2px solid ${esc(activeTeam.color)};background:${esc(activeTeam.color)}22;display:flex;align-items:center;justify-content:center">${renderEmblemSvg(activeTeam.emblem, activeTeam.color, 32)}</div>
                <div>
                  <h2 class="display-font" style="margin:0;font-size:30px;text-transform:uppercase;line-height:1">${esc(activeTeam.name)}</h2>
                  <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:5px">
                    <span class="team-tag-chip" style="background:${esc(activeTeam.color)}">${esc(activeTeam.tag)}</span>
                    <span class="pill mono" style="font-size:10px">ID: ${esc(activeTeam.teamId)}</span>
                    <span class="pill" style="font-size:10px">${activeTeam.players.length}/5 Squad</span>
                  </div>
                </div>
              </div>
              <button type="button" class="btn btn-sm btn-danger-soft" data-action="open-leave-team">Leave Team</button>
            </div>

            <div class="inner-box" style="border-color:rgba(245,185,66,0.42);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px">
              <div>
                <div style="font-size:10px;font-weight:900;color:#F5B942;text-transform:uppercase">Local Invitation Code (Same Browser Only)</div>
                <div class="display-font mono" style="font-size:28px;font-weight:900;letter-spacing:0.12em">${esc(activeTeam.inviteCode)}</div>
              </div>
              <div style="display:flex;gap:8px">
                <button type="button" class="btn btn-sm btn-gold" data-action="copy-text" data-val="${esc(activeTeam.inviteCode)}" data-label="Invite Code">Copy Code</button>
                <button type="button" class="btn btn-sm btn-dark" data-action="copy-text" data-val="${esc(activeTeam.teamId)}" data-label="Team ID">Copy ID</button>
              </div>
            </div>

            <div class="stats-grid-6">
              ${[['Matches', activeTeam.stats.matches, '#fff'], ['Wins', activeTeam.stats.wins, '#22C55E'], ['Losses', activeTeam.stats.losses, '#EF4444'], ['Ties', activeTeam.stats.ties, '#F5B942'], ['Runs', activeTeam.stats.totalRuns, '#F5B942'], ['Wickets', activeTeam.stats.totalWickets, '#00D4FF']].map(([l, v, c]) => `
                <div class="inner-box" style="text-align:center;padding:8px">
                  <div style="font-size:10px;font-weight:800;color:#94A3B8;text-transform:uppercase">${l}</div>
                  <div class="display-font" style="font-size:24px;font-weight:900;color:${c}">${v}</div>
                </div>`).join('')}
            </div>

            <div class="grid-2">
              <label class="field-label"><span>Team Name</span><input class="input-field" type="text" maxlength="24" value="${esc(activeTeam.name)}" data-input="team-name" /></label>
              <label class="field-label"><span>Short Tag (2-4 Letters)</span><input class="input-field" style="color:#F5B942;font-weight:900;text-transform:uppercase;letter-spacing:0.1em" type="text" maxlength="4" value="${esc(activeTeam.tag)}" data-input="team-tag" /></label>
            </div>

            <div class="grid-2">
              <div>
                <div style="font-size:11px;font-weight:800;text-transform:uppercase;color:#CBD5E1;margin-bottom:8px">Team Colour</div>
                <div class="swatch-row">${JERSEY_COLORS.map((hex) => `<button type="button" class="color-swatch ${activeTeam.color === hex ? 'active' : ''}" style="background:${hex}" data-action="team-color" data-val="${hex}">${activeTeam.color === hex ? '✓' : ''}</button>`).join('')}</div>
              </div>
              <div>
                <div style="font-size:11px;font-weight:800;text-transform:uppercase;color:#CBD5E1;margin-bottom:8px">Team Emblem</div>
                <div class="swatch-row">${EMBLEM_OPTIONS.map((o) => `<button type="button" class="emblem-swatch ${activeTeam.emblem === o.id ? 'active' : ''}" data-action="team-emblem" data-val="${o.id}">${renderEmblemSvg(o.id, activeTeam.color, 22)}</button>`).join('')}</div>
              </div>
            </div>
          </div>

          <div class="glass-card">
            <h3 class="display-font" style="margin:0;font-size:24px;text-transform:uppercase">Batting Order &amp; Squad Roster (3–5 Players)</h3>
            ${activeTeam.players.map((p, i) => {
              const isCap = p.id === activeTeam.captainId;
              return `<div class="roster-row">
                <span class="pill pill-gold" style="padding:4px 8px">#${i + 1}</span>
                <input class="input-field" style="flex:1;min-width:130px;min-height:44px" type="text" maxlength="22" value="${esc(p.name)}" data-input="player-name" data-pid="${esc(p.id)}" />
                <span style="font-size:11px;font-weight:800"><span class="text-gold">${p.careerRuns}R</span> &middot; <span class="text-crimson">${p.careerWickets}W</span></span>
                <div style="display:flex;gap:5px;margin-left:auto">
                  <button type="button" class="btn btn-sm ${isCap ? 'btn-gold' : 'btn-dark'}" style="min-width:44px;min-height:44px" data-action="team-captain" data-val="${esc(p.id)}">${isCap ? '★ CPT' : 'C'}</button>
                  <button type="button" class="btn btn-sm btn-dark" style="min-width:44px;min-height:44px" ${i === 0 ? 'disabled' : ''} data-action="team-move" data-idx="${i}" data-dir="-1">&#9650;</button>
                  <button type="button" class="btn btn-sm btn-dark" style="min-width:44px;min-height:44px" ${i === activeTeam.players.length - 1 ? 'disabled' : ''} data-action="team-move" data-idx="${i}" data-dir="1">&#9660;</button>
                  <button type="button" class="btn btn-sm btn-danger-soft" style="min-width:44px;min-height:44px" ${activeTeam.players.length <= 3 ? 'disabled' : ''} data-action="team-remove-player" data-val="${esc(p.id)}">&times;</button>
                </div>
              </div>`;
            }).join('')}
            ${activeTeam.players.length < 5 ? `<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:4px">
              <input id="new-squad-player-input" class="input-field" style="flex:1;min-width:160px" type="text" maxlength="22" placeholder="New squad player name..." />
              <button type="button" class="btn btn-cyan" data-action="team-add-player">+ ADD PLAYER</button>
            </div>` : ''}
          </div>

          <div class="glass-card">
            <h3 class="display-font" style="margin:0;font-size:24px;text-transform:uppercase">Team Match History (${activeTeam.matchHistory.length})</h3>
            ${renderMatchHistoryList(activeTeam.matchHistory, "No matches recorded for this team yet. Play a match to log your team's history!")}
          </div>`;
      }
    } else if (appState.teamSubTab === 'create_team') {
      const f = appState.createTeamForm;
      bodyHtml = `<form id="create-team-form" class="glass-card">
        <div style="display:flex;align-items:center;gap:12px">
          <div style="width:48px;height:48px;border-radius:12px;border:2px solid ${f.color};background:${f.color}22;display:flex;align-items:center;justify-content:center">${renderEmblemSvg(f.emblem, f.color, 26)}</div>
          <div>
            <h2 class="display-font" style="margin:0;font-size:28px;text-transform:uppercase;line-height:1">Create New Local Team</h2>
            <div style="font-size:12px;color:#94A3B8">Generates a unique Team ID and Local Invitation Code saved in this browser.</div>
          </div>
        </div>
        <div class="grid-2">
          <label class="field-label"><span>Team Name *</span><input class="input-field" name="name" required maxlength="24" value="${esc(f.name)}" placeholder="e.g. Floodlight Falcons" /></label>
          <label class="field-label"><span>Short Tag (2-4 Letters) *</span><input class="input-field" name="tag" required maxlength="4" value="${esc(f.tag)}" placeholder="FLF" style="color:#F5B942;text-transform:uppercase;font-weight:900" /></label>
        </div>
        <div class="grid-2">
          <div>
            <div style="font-size:11px;font-weight:800;text-transform:uppercase;color:#CBD5E1;margin-bottom:6px">Team Colour</div>
            <div class="swatch-row">${JERSEY_COLORS.map((hex) => `<button type="button" class="color-swatch ${f.color === hex ? 'active' : ''}" style="background:${hex}" data-action="ct-color" data-val="${hex}">${f.color === hex ? '✓' : ''}</button>`).join('')}</div>
          </div>
          <div>
            <div style="font-size:11px;font-weight:800;text-transform:uppercase;color:#CBD5E1;margin-bottom:6px">Team Emblem</div>
            <div class="swatch-row">${EMBLEM_OPTIONS.map((o) => `<button type="button" class="emblem-swatch ${f.emblem === o.id ? 'active' : ''}" data-action="ct-emblem" data-val="${o.id}">${renderEmblemSvg(o.id, f.color, 22)}</button>`).join('')}</div>
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span style="font-size:11px;font-weight:800;text-transform:uppercase;color:#CBD5E1">Squad Players (${f.players.length}/5 · Min 3) &amp; Captain</span>
          ${f.players.length < 5 ? '<button type="button" class="btn btn-sm btn-dark" data-action="ct-add-player">+ Add Player</button>' : ''}
        </div>
        ${f.players.map((nm, idx) => `<div class="roster-row">
          <span class="pill pill-gold">#${idx + 1}</span>
          <input class="input-field" style="flex:1;min-width:120px;min-height:44px" type="text" maxlength="22" value="${esc(nm)}" data-ct-player="${idx}" />
          <button type="button" class="btn btn-sm ${f.captainIdx === idx ? 'btn-gold' : 'btn-dark'}" style="min-height:44px" data-action="ct-captain" data-val="${idx}">${f.captainIdx === idx ? '★ CPT' : 'C'}</button>
          <button type="button" class="btn btn-sm btn-danger-soft" style="min-height:44px;min-width:44px" ${f.players.length <= 3 ? 'disabled' : ''} data-action="ct-del-player" data-val="${idx}">&times;</button>
        </div>`).join('')}
        ${f.error ? `<div class="notice-bar notice-crimson">${esc(f.error)}</div>` : ''}
        <button type="submit" class="btn btn-emerald btn-lg full-width">CREATE TEAM &amp; GENERATE CODE</button>
      </form>`;
    } else {
      const inspected = allTeams.find((t) => t.teamId === appState.teamInspectedId) || null;
      bodyHtml = `<div class="glass-card">
        <h2 class="display-font" style="margin:0;font-size:28px;text-transform:uppercase;line-height:1">Join Team by Local Code</h2>
        <div style="font-size:12px;color:#94A3B8">Enter a Team Invitation Code (e.g. <span class="mono text-gold">HC-7K2M-94</span>) or Team ID to preview and join.</div>
        <div style="display:flex;flex-wrap:wrap;gap:8px">
          <input id="join-code-input" class="input-field mono" style="flex:1;min-width:180px;color:#F5B942;text-transform:uppercase;letter-spacing:0.1em;font-weight:900" maxlength="16" value="${esc(appState.teamJoinCode)}" placeholder="HC-XXXX-XX" />
          <button type="button" class="btn btn-cyan" data-action="lookup-team-code">VALIDATE / LOOKUP</button>
        </div>
        ${appState.teamJoinError ? `<div class="notice-bar notice-crimson">${esc(appState.teamJoinError)}</div>` : ''}
        ${inspected ? `<div class="inner-box" style="border:2px solid rgba(0,212,255,0.65);display:flex;flex-direction:column;gap:10px">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px">
            <div style="display:flex;align-items:center;gap:10px">
              <div style="width:46px;height:46px;border-radius:11px;border:2px solid ${inspected.color};background:${inspected.color}22;display:flex;align-items:center;justify-content:center">${renderEmblemSvg(inspected.emblem, inspected.color, 26)}</div>
              <div>
                <div style="display:flex;align-items:center;gap:6px"><span class="team-tag-chip" style="background:${inspected.color}">${esc(inspected.tag)}</span><strong class="display-font" style="font-size:24px;text-transform:uppercase">${esc(inspected.name)}</strong></div>
                <div class="mono" style="font-size:11px;color:#94A3B8">ID: ${esc(inspected.teamId)} &middot; Code: <span class="text-gold">${esc(inspected.inviteCode)}</span></div>
              </div>
            </div>
            ${acc.activeTeamId === inspected.teamId
              ? '<span class="pill pill-emerald">Already Your Active Team</span>'
              : `<button type="button" class="btn btn-emerald" data-action="join-team-id" data-val="${esc(inspected.teamId)}">JOIN TEAM</button>`}
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px">${inspected.players.map((p, i) => `<span class="pill ${p.id === inspected.captainId ? 'pill-gold' : ''}">#${i + 1} ${esc(p.name)}${p.id === inspected.captainId ? ' ★' : ''}</span>`).join('')}</div>
        </div>` : ''}
      </div>
      <div class="glass-card">
        <h3 class="display-font" style="margin:0;font-size:22px;text-transform:uppercase">Teams Saved on This Browser (${allTeams.length})</h3>
        <div class="grid-2">
          ${allTeams.map((t) => `<div class="inner-box" style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <div style="display:flex;align-items:center;gap:8px;min-width:0">
              ${renderEmblemSvg(t.emblem, t.color, 22)}
              <div style="min-width:0"><div style="font-size:13px;font-weight:800">${esc(t.name)} (${esc(t.tag)})</div><div class="mono text-gold" style="font-size:11px">${esc(t.inviteCode)} ${t.teamId === acc.activeTeamId ? '<span class="text-emerald">· Active</span>' : ''}</div></div>
            </div>
            <button type="button" class="btn btn-sm btn-dark" data-action="inspect-team-code" data-val="${esc(t.inviteCode)}">Inspect</button>
          </div>`).join('')}
        </div>
      </div>`;
    }

    el.innerHTML = `<div class="page-wrap narrow">
      <div class="sub-tab-bar cols-3">
        <button type="button" class="sub-tab-btn ${appState.teamSubTab === 'my_team' ? 'active' : ''}" data-action="team-sub" data-val="my_team">My Team</button>
        <button type="button" class="sub-tab-btn ${appState.teamSubTab === 'create_team' ? 'active' : ''}" data-action="team-sub" data-val="create_team">Create Team</button>
        <button type="button" class="sub-tab-btn ${appState.teamSubTab === 'join_team' ? 'active' : ''}" data-action="team-sub" data-val="join_team">Join Team</button>
      </div>
      <button type="button" class="btn full-width" style="background:linear-gradient(90deg,rgba(245,185,66,0.20),rgba(0,212,255,0.16));border:1px solid rgba(245,185,66,0.58);color:#FCD34D;justify-content:space-between;padding:0 16px" data-nav="auction">
        <span>&#128296; Open Team Auction (Offline Draft vs AI)</span>
        <span class="pill pill-gold" style="font-size:10px">${appState.auction.status === 'complete' ? '5v5 READY' : `LOT ${appState.auction.currentIndex + 1}/10`}</span>
      </button>
      <div class="notice-bar notice-cyan">
        <span><strong>Online:</strong> Your team is saved to your account. To play with friends, use a Friends Auction room.</span>
      </div>
      ${bodyHtml}
    </div>`;
  }

  // =========================================================================
  // 17B. VIEW 4B: TEAM AUCTION (Offline 10-Player Draft vs AI Manager)
  // =========================================================================
  function renderAuction() {
    const view = document.getElementById('view-auction');
    if (Online && Online.inRoom()) view.innerHTML = '';
    else renderAiAuction();
    if (Online) Online.mountRooms(view);
  }

  function renderAiAuction() {
    const el = document.getElementById('view-auction');
    if (!el) return;
    const acc = getActiveAccount();
    const auc = appState.auction;
    const syncName = (acc.displayName || 'You').trim().slice(0, 22);
    if (syncName) {
      auc.pool.forEach((p) => { if (p.isUser) p.name = syncName; });
      auc.userSquad.forEach((p) => { if (p.isUser) p.name = syncName; });
      auc.aiSquad.forEach((p) => { if (p.isUser) p.name = syncName; });
      auc.soldLog.forEach((s) => { if (s.isUser) s.name = syncName; });
    }
    const rival = auc.rivalManager;
    const userPursePct = Math.max(0, Math.min(100, Math.round((auc.userPurse / Math.max(1, auc.purseStart)) * 100)));
    const aiPursePct = Math.max(0, Math.min(100, Math.round((auc.aiPurse / Math.max(1, auc.purseStart)) * 100)));
    const lot = auc.pool[auc.currentIndex] || null;

    const headerHtml = `
      <div class="glass-card auction-header-card">
        <div style="display:flex;align-items:center;gap:12px;min-width:0;flex:1">
          <div class="inner-box" style="width:54px;height:54px;padding:6px;display:flex;align-items:center;justify-content:center;border-color:rgba(245,185,66,0.5);flex-shrink:0">
            <img src="./assets/images/gold_coin_token.png" alt="Gold Coin" width="40" height="40" style="object-fit:contain" onerror="this.style.display='none'" />
          </div>
          <div style="min-width:0">
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:4px">
              <span class="pill pill-gold" style="font-size:10px">Offline Draft vs AI Manager &bull; Local Save</span>
              <span class="pill pill-cyan" style="font-size:10px">${auc.status === 'complete' ? '5v5 Complete' : `Lot ${Math.min(10, auc.currentIndex + 1)} / 10`}</span>
            </div>
            <h1 class="display-font" style="margin:0;font-size:34px;text-transform:uppercase;line-height:1">Team Auction</h1>
            <div style="font-size:11px;color:#94A3B8;margin-top:3px">Virtual Draft Purse &mdash; <strong class="text-gold">Shop Coins untouched</strong> (Wallet: ${acc.coins}G / ${acc.silverCoins}S)</div>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px">
          <button type="button" class="btn btn-sm btn-dark" style="min-height:48px" data-action="auction-reset">&#8635; Reset / New Auction</button>
          <button type="button" class="btn btn-sm btn-ghost-cyan" style="min-height:48px" data-nav="dashboard">&larr; Lobby</button>
        </div>
      </div>`;

    const purseHtml = `
      <div class="auction-purse-grid">
        <div class="purse-card ${auc.status === 'bidding' && auc.highestBidder === 'user' ? 'leading-you' : ''}">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <div style="display:flex;align-items:center;gap:8px;min-width:0">
              ${renderEmblemSvg(acc.team.emblem, acc.team.color, 22)}
              <div style="min-width:0">
                <div style="font-size:10px;font-weight:900;color:#F5B942;text-transform:uppercase;letter-spacing:0.06em">User Manager (You)</div>
                <div class="display-font" style="font-size:22px;font-weight:900;text-transform:uppercase;line-height:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(acc.team.name)}</div>
              </div>
            </div>
            <div style="text-align:right;flex-shrink:0">
              <div class="display-font text-gold" style="font-size:28px;font-weight:900;line-height:1">${auc.userPurse} <span style="font-size:13px">G</span></div>
              <div style="font-size:10px;color:#94A3B8;font-weight:700">of ${auc.purseStart}G Purse</div>
            </div>
          </div>
          <div class="purse-bar-track"><div class="purse-bar-fill" style="width:${userPursePct}%;background:linear-gradient(90deg,#F5B942,#FCD34D)"></div></div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <div class="purse-slots-row">${[0, 1, 2, 3, 4].map((i) => `<span class="slot-pip ${i < auc.userSquad.length ? 'filled-gold' : ''}"></span>`).join('')}</div>
            <span style="font-size:11px;font-weight:800;color:#CBD5E1">Squad Slots: <strong class="text-gold">${auc.userSquad.length} / ${AUCTION_SQUAD_CAP}</strong></span>
          </div>
        </div>

        <div class="purse-card ${auc.status === 'bidding' && auc.highestBidder === 'ai' ? 'leading-ai' : ''}">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <div style="display:flex;align-items:center;gap:8px;min-width:0">
              ${renderEmblemSvg(rival.emblem, rival.color, 22)}
              <div style="min-width:0">
                <div style="font-size:10px;font-weight:900;color:#00D4FF;text-transform:uppercase;letter-spacing:0.06em">AI Rival Manager &middot; ${esc(rival.managerName)}</div>
                <div class="display-font" style="font-size:22px;font-weight:900;text-transform:uppercase;line-height:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(rival.teamName)}</div>
              </div>
            </div>
            <div style="text-align:right;flex-shrink:0">
              <div class="display-font text-cyan" style="font-size:28px;font-weight:900;line-height:1">${auc.aiPurse} <span style="font-size:13px">G</span></div>
              <div style="font-size:10px;color:#94A3B8;font-weight:700">of ${auc.purseStart}G Purse</div>
            </div>
          </div>
          <div class="purse-bar-track"><div class="purse-bar-fill" style="width:${aiPursePct}%;background:linear-gradient(90deg,#00D4FF,#38BDF8)"></div></div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <div class="purse-slots-row">${[0, 1, 2, 3, 4].map((i) => `<span class="slot-pip ${i < auc.aiSquad.length ? 'filled-cyan' : ''}"></span>`).join('')}</div>
            <span style="font-size:11px;font-weight:800;color:#CBD5E1">Squad Slots: <strong class="text-cyan">${auc.aiSquad.length} / ${AUCTION_SQUAD_CAP}</strong></span>
          </div>
        </div>
      </div>`;

    if (auc.status === 'complete' || !lot) {
      const userSum = getDraftSquadSummary(auc.userSquad, true);
      const aiSum = getDraftSquadSummary(auc.aiSquad, false);
      const userDraftedOnAi = auc.aiSquad.some((p) => p.isUser);

      const renderDraftCard = (title, teamTag, color, emblem, squad, summary, purseLeft, subLabel) => `
        <div class="glass-card" style="border-color:${color}88;box-shadow:0 12px 34px ${color}1A">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px">
            <div style="display:flex;align-items:center;gap:10px">
              <div style="width:48px;height:48px;border-radius:13px;border:2px solid ${color};background:${color}22;display:flex;align-items:center;justify-content:center;flex-shrink:0">${renderEmblemSvg(emblem, color, 26)}</div>
              <div>
                <div style="font-size:10px;font-weight:900;text-transform:uppercase;color:${color}">${esc(subLabel)}</div>
                <h2 class="display-font" style="margin:0;font-size:28px;text-transform:uppercase;line-height:1">${esc(title)} <span class="team-tag-chip" style="background:${color};font-size:10px;vertical-align:middle">${esc(teamTag)}</span></h2>
              </div>
            </div>
            <div style="text-align:right">
              <div class="pill pill-gold" style="font-size:10px">AVG ${summary.avgRating} OVR</div>
              <div style="font-size:10px;color:#94A3B8;margin-top:3px">Spent ${summary.spent}G &middot; Left ${purseLeft}G</div>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:7px">
            ${squad.map((p) => {
              const isCap = p.id === summary.captainId;
              return `<div class="draft-player-row ${isCap ? 'is-captain' : ''} ${p.isUser ? 'is-user-card' : ''}">
                <div style="min-width:0;flex:1">
                  <div style="display:flex;flex-wrap:wrap;align-items:center;gap:5px">
                    <strong style="font-size:13px">${esc(p.name)}</strong>
                    ${p.isUser ? '<span class="pill pill-emerald" style="font-size:9px;padding:1px 6px">YOU</span>' : ''}
                    ${isCap ? '<span class="pill pill-gold" style="font-size:9px;padding:1px 6px">&#9733; CPT</span>' : ''}
                    <span class="role-chip ${getRoleClass(p.role)}">${esc(p.role)}</span>
                  </div>
                  <div style="font-size:10px;color:#94A3B8;margin-top:2px">${esc(p.style)} &middot; <span class="star-rating">${renderStarString(p.rating)} (${p.rating})</span></div>
                </div>
                <span class="coin-chip coin-gold" style="font-size:10px;padding:3px 7px"><span class="coin-dot gold-dot"></span>${p.soldPrice || p.basePrice}G</span>
              </div>`;
            }).join('')}
          </div>
        </div>`;

      el.innerHTML = `<div class="page-wrap">
        ${headerHtml}
        ${purseHtml}
        <div class="glass-card" style="border-color:rgba(34,197,94,0.55);background:linear-gradient(135deg,rgba(34,197,94,0.12),rgba(15,22,36,0.92),rgba(245,185,66,0.10))">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px">
            <div style="display:flex;align-items:center;gap:12px">
              <img src="./assets/images/championship_trophy.png" alt="Draft Complete Trophy" width="48" height="48" style="object-fit:contain" onerror="this.style.display='none'" />
              <div>
                <div class="pill pill-emerald" style="font-size:10px;margin-bottom:4px">Draft Complete &bull; 5 vs 5 Locked</div>
                <h2 class="display-font" style="margin:0;font-size:32px;text-transform:uppercase;line-height:1">Squads Ready for Floodlight Showdown!</h2>
                <div style="font-size:12px;color:#CBD5E1;margin-top:3px">Launch a live Hand Cricket match using these exact drafted 5-player squads. Your permanent My Team roster stays untouched unless you choose to save it.</div>
              </div>
            </div>
          </div>
          ${userDraftedOnAi ? `<div class="notice-bar notice-cyan"><span><strong>Rival Signed Your Card!</strong> ${esc(rival.teamName)} outbid you for your own avatar card, so you'll still captain and control <strong>${esc(acc.team.name)}</strong> in the match!</span></div>` : ''}
          <div class="quick-setup-grid" style="border-top:1px solid rgba(255,255,255,0.08)">
            <div style="min-width:0">
              <div style="font-size:10px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#94A3B8;margin-bottom:5px">Match Format</div>
              <div class="h-scroll-row">
                ${MATCH_FORMATS.map((f) => `<button type="button" class="choice-pill ${appState.auctionMatchFormat === f.id ? 'active-cyan' : ''}" data-action="auc-fmt" data-val="${f.id}">${esc(f.name)} <span style="font-size:10px;opacity:0.75">${esc(f.shortLabel)}</span></button>`).join('')}
              </div>
            </div>
            <div style="min-width:0">
              <div style="font-size:10px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#94A3B8;margin-bottom:5px">AI Difficulty</div>
              <div class="h-scroll-row">
                ${DIFFICULTY_TIERS.map((d) => `<button type="button" class="choice-pill ${appState.auctionMatchDifficulty === d.id ? 'active-gold' : ''}" data-action="auc-diff" data-val="${d.id}">${esc(d.name)} <span style="font-size:10px;opacity:0.78">${d.coinMultiplier}x</span></button>`).join('')}
              </div>
            </div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:10px">
            <button type="button" class="btn btn-gradient btn-lg" style="flex:1;min-width:240px" data-action="auction-launch-match">&#9654; Launch Match with Drafted Squad</button>
            <button type="button" class="btn btn-dark" style="min-height:52px" data-action="auction-save-my-team">Save Draft as My Team</button>
            <button type="button" class="btn btn-ghost-cyan" style="min-height:52px" data-action="auction-reset">&#8635; New Auction</button>
          </div>
        </div>
        <div class="draft-squad-grid">
          ${renderDraftCard(acc.team.name, acc.team.tag, acc.team.color, acc.team.emblem, auc.userSquad, userSum, auc.userPurse, 'User Team (You Control)')}
          ${renderDraftCard(rival.teamName, rival.tag, rival.color, rival.emblem, auc.aiSquad, aiSum, auc.aiPurse, `AI Rival Team · Mgr: ${rival.managerName}`)}
        </div>
      </div>`;
      return;
    }

    const maxLegalUser = getAuctionMaxBid(auc.userPurse, auc.userSquad.length);
    const bid50Amt = auc.highestBidder === null ? lot.basePrice : auc.currentBid + 50;
    const bid100Amt = auc.highestBidder === null ? lot.basePrice + 50 : auc.currentBid + 100;
    const isUserTurn = auc.turn === 'user' && !appState.auctionSoldOverlay;
    const can50 = isUserTurn && auc.userSquad.length < AUCTION_SQUAD_CAP && bid50Amt <= maxLegalUser && bid50Amt <= auc.userPurse;
    const can100 = isUserTurn && auc.userSquad.length < AUCTION_SQUAD_CAP && bid100Amt <= maxLegalUser && bid100Amt <= auc.userPurse;
    const canPass = isUserTurn;
    const leadingText = auc.highestBidder === 'user'
      ? 'YOU LEAD'
      : auc.highestBidder === 'ai'
        ? `${rival.tag} LEADS`
        : 'OPENING PRICE';
    const leadingCls = auc.highestBidder === 'user' ? 'text-gold' : auc.highestBidder === 'ai' ? 'text-cyan' : 'text-muted';
    const roleCls = getRoleClass(lot.role);
    const overlay = appState.auctionSoldOverlay;

    const queueLots = auc.pool.slice(auc.currentIndex);
    const gavelSvg = `<svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#F5B942" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14 13-7.5 7.5c-.83.83-2.17.83-3 0 0 0 0 0 0 0a2.12 2.12 0 0 1 0-3L11 10"/><path d="m16 16 6-6"/><path d="m8 8 6-6"/><path d="m9 7 8 8"/><path d="m21 11-8-8"/></svg>`;

    el.innerHTML = `<div class="page-wrap">
      ${headerHtml}
      ${purseHtml}
      <div class="auction-main-grid">
        <section class="glass-card lot-stage-card ${auc.highestBidder === 'user' ? 'is-you-leading' : auc.highestBidder === 'ai' ? 'is-ai-leading' : ''} ${overlay ? 'sold-flash' : ''}">
          ${overlay ? `<div class="sold-overlay-stamp" role="status">
            <span class="gavel-anim-icon">${gavelSvg}</span>
            <div class="sold-stamp-badge ${overlay.winner === 'ai' ? 'to-ai' : ''}">SOLD!</div>
            <div class="display-font" style="font-size:28px;font-weight:900;text-transform:uppercase">${esc(overlay.player.name)}</div>
            <div style="font-size:13px;font-weight:800;color:${overlay.winner === 'user' ? '#FCD34D' : '#67E8F9'}">${overlay.winner === 'user' ? `Drafted by ${esc(acc.team.name)}` : `Drafted by ${esc(rival.teamName)}`} &middot; ${overlay.price}G</div>
            ${overlay.reason ? `<div style="font-size:11px;color:#CBD5E1">${esc(overlay.reason)}</div>` : ''}
          </div>` : ''}

          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px">
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px">
              <span class="pill pill-gold" style="font-size:10px">Lot #${lot.lotNumber} of 10</span>
              <span class="role-chip ${roleCls}">${esc(lot.role)}</span>
              ${lot.isUser ? '<span class="pill pill-emerald" style="font-size:10px">YOU</span>' : ''}
            </div>
            ${auc.turn === 'ai' && !overlay
              ? `<span class="ai-thinking-pill"><span class="ai-thinking-dot"></span>${esc(rival.managerName)} thinking...</span>`
              : `<span class="pill" style="font-size:10px">Max Legal Bid: <strong class="text-gold">${maxLegalUser}G</strong></span>`}
          </div>

          <div class="lot-player-banner">
            <div class="lot-avatar-ring ${roleCls} ${lot.isUser ? 'is-user' : ''}">
              <span class="display-font" style="font-size:28px;font-weight:900;line-height:1">${lot.rating}</span>
              <span style="font-size:9px;font-weight:900;letter-spacing:0.08em;color:#94A3B8">OVR</span>
            </div>
            <div style="min-width:0;flex:1">
              <h2 class="display-font" style="margin:0;font-size:38px;font-weight:900;text-transform:uppercase;line-height:1">${esc(lot.name)}</h2>
              <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:6px">
                <span class="star-rating" style="font-size:13px">${renderStarString(lot.rating)}</span>
                <span class="pill" style="font-size:10px;padding:2px 8px">${esc(lot.style)}</span>
                <span style="font-size:11px;color:#94A3B8">${esc(lot.city)}</span>
              </div>
            </div>
          </div>

          <div class="lot-bid-spotlight">
            <div class="inner-box" style="text-align:center;padding:10px">
              <div style="font-size:10px;font-weight:800;color:#94A3B8;text-transform:uppercase">Base Price</div>
              <div class="display-font" style="font-size:26px;font-weight:900">${lot.basePrice}G</div>
            </div>
            <div class="inner-box" style="text-align:center;padding:10px;border-color:${auc.highestBidder === 'user' ? 'rgba(245,185,66,0.6)' : auc.highestBidder === 'ai' ? 'rgba(0,212,255,0.6)' : 'rgba(255,255,255,0.1)'}">
              <div style="font-size:10px;font-weight:800;color:#94A3B8;text-transform:uppercase">Current Bid</div>
              <div class="display-font text-gold" style="font-size:30px;font-weight:900;line-height:1">${auc.currentBid}G</div>
            </div>
            <div class="inner-box lot-status-box" style="text-align:center;padding:10px">
              <div style="font-size:10px;font-weight:800;color:#94A3B8;text-transform:uppercase">Status</div>
              <div class="display-font ${leadingCls}" style="font-size:24px;font-weight:900;line-height:1.1">${esc(leadingText)}</div>
            </div>
          </div>

          <div class="auction-timer-wrap">
            <div style="display:flex;align-items:center;justify-content:space-between;font-size:11px;font-weight:800">
              <span style="color:${auc.turn === 'user' ? '#E2E8F0' : '#67E8F9'}">${auc.turn === 'user' ? 'Your Turn to Bid or Pass' : `${esc(rival.teamName)} Counter-Bid Turn`}</span>
              <span id="auction-timer-text" class="mono text-gold">${AUCTION_TURN_SECONDS}s</span>
            </div>
            <div class="auction-timer-track">
              <div id="auction-timer-bar" class="auction-timer-fill"></div>
            </div>
          </div>

          <div class="auction-bid-controls">
            <button type="button" class="auction-bid-btn btn-bid-gold" ${!can50 ? 'disabled' : ''} data-action="auction-bid" data-val="50" aria-label="Bid plus 50 gold coins">
              <span class="bid-main">${auc.highestBidder === null ? `BID ${bid50Amt}G` : '+50 BID'}</span>
              <span class="bid-sub">${auc.highestBidder === null ? 'Opening Floor' : `Raise to ${bid50Amt}G`}</span>
            </button>
            <button type="button" class="auction-bid-btn btn-bid-blue" ${!can100 ? 'disabled' : ''} data-action="auction-bid" data-val="100" aria-label="Bid plus 100 gold coins">
              <span class="bid-main">${auc.highestBidder === null ? `BID ${bid100Amt}G` : '+100 BID'}</span>
              <span class="bid-sub">${auc.highestBidder === null ? 'Jump +50G' : `Raise to ${bid100Amt}G`}</span>
            </button>
            <button type="button" class="auction-bid-btn btn-bid-pass auction-bid-pass" ${!canPass ? 'disabled' : ''} data-action="auction-pass" aria-label="Pass on current player">
              <span class="bid-main">PASS</span>
              <span class="bid-sub">${auc.highestBidder === 'ai' ? 'Let AI Win' : 'Skip Turn'}</span>
            </button>
          </div>

          ${auc.bidHistory.length > 0 ? `<div class="auction-bid-feed">
            ${auc.bidHistory.map((b) => `<span class="pill ${b.bidder === 'user' ? 'pill-gold' : b.bidder === 'ai' ? 'pill-cyan' : ''}" style="font-size:10px">${esc(b.label)}${b.amount > 0 ? `: ${b.amount}G` : ''}</span>`).join('')}
          </div>` : `<div style="font-size:11px;color:#94A3B8;text-align:center">50G reserved per unfilled squad slot so both teams finish cleanly at <strong>5 vs 5</strong>.</div>`}
        </section>

        <aside class="glass-card">
          <div class="sub-tab-bar cols-2">
            <button type="button" class="sub-tab-btn ${appState.auctionSideTab === 'queue' ? 'active' : ''}" data-action="auc-side-tab" data-val="queue">Pool Queue (${queueLots.length})</button>
            <button type="button" class="sub-tab-btn ${appState.auctionSideTab === 'sold' ? 'active-emerald' : ''}" data-action="auc-side-tab" data-val="sold">Sold Log (${auc.soldLog.length})</button>
          </div>
          ${appState.auctionSideTab === 'queue' ? `
            <div class="auction-log-list">
              ${queueLots.map((p, i) => `
                <div class="auction-queue-row ${i === 0 ? 'current-lot' : ''}">
                  <div style="min-width:0;flex:1">
                    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:5px">
                      <span class="mono" style="font-size:10px;color:#94A3B8">#${p.lotNumber}</span>
                      <strong style="font-size:12px">${esc(p.name)}</strong>
                      ${p.isUser ? '<span class="pill pill-emerald" style="font-size:8px;padding:1px 5px">YOU</span>' : ''}
                    </div>
                    <div style="display:flex;align-items:center;gap:5px;margin-top:3px">
                      <span class="role-chip ${getRoleClass(p.role)}" style="font-size:8px">${esc(p.role)}</span>
                      <span style="font-size:10px;color:#94A3B8">${esc(p.style)} &middot; ${p.rating} OVR</span>
                    </div>
                  </div>
                  <span class="pill ${i === 0 ? 'pill-gold' : ''}" style="font-size:10px;padding:2px 7px">${i === 0 ? 'LIVE' : `${p.basePrice}G`}</span>
                </div>`).join('')}
            </div>` : `
            <div class="auction-log-list">
              ${auc.soldLog.length === 0 ? '<div class="inner-box" style="text-align:center;font-size:12px;color:#94A3B8">No players sold yet. Place your opening bid!</div>' : auc.soldLog.map((s) => `
                <div class="auction-queue-row">
                  <div style="min-width:0;flex:1">
                    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:5px">
                      <strong style="font-size:12px">${esc(s.name)}</strong>
                      ${s.isUser ? '<span class="pill pill-emerald" style="font-size:8px;padding:1px 5px">YOU</span>' : ''}
                      <span class="role-chip ${getRoleClass(s.role)}" style="font-size:8px">${esc(s.role)}</span>
                    </div>
                    <div style="font-size:10px;color:${s.winner === 'user' ? '#FCD34D' : '#67E8F9'};font-weight:700;margin-top:2px">Won by ${s.winner === 'user' ? esc(acc.team.tag) : esc(rival.tag)}${s.reason ? ` &middot; ${esc(s.reason)}` : ''}</div>
                  </div>
                  <span class="coin-chip ${s.winner === 'user' ? 'coin-gold' : 'coin-silver'}" style="font-size:10px;padding:2px 6px">${s.price}G</span>
                </div>`).join('')}
            </div>`}
        </aside>
      </div>
    </div>`;
    if (appState.auctionTurnDeadline > 0) updateAuctionTimerDom();
  }

  // =========================================================================
  // 18. VIEW 5: TOURNAMENTS (3-ROUND FLOODLIGHT KNOCKOUT CUP)
  // =========================================================================
  function renderTournaments() {
    const el = document.getElementById('view-tournaments');
    if (!el) return;
    const acc = getActiveAccount();
    const cup = acc.tournament;
    const curRd = cup.rounds[cup.currentRoundIndex] || cup.rounds[0];
    const cupFmt = MATCH_FORMATS.find((f) => f.id === cup.formatId) || MATCH_FORMATS[2];
    const cupDiff = DIFFICULTY_TIERS.find((d) => d.id === cup.difficultyId) || DIFFICULTY_TIERS[1];

    el.innerHTML = `<div class="page-wrap narrow">
      <div class="glass-card" style="flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:space-between;border-color:rgba(245,185,66,0.4)">
        <div style="display:flex;align-items:center;gap:14px;flex:1;min-width:240px">
          <div class="inner-box" style="width:68px;height:68px;padding:6px;display:flex;align-items:center;justify-content:center;border-color:rgba(245,185,66,0.45);flex-shrink:0">
            <img src="./assets/images/championship_trophy.png" alt="Trophy" width="52" height="52" style="object-fit:contain" onerror="this.style.display='none'" />
          </div>
          <div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:5px">
              <span class="pill pill-gold" style="font-size:10px">Single-Player Knockout</span>
              <span class="pill" style="font-size:10px">${esc(cupFmt.name)} &middot; ${esc(cupDiff.name)}</span>
              <span class="pill pill-emerald" style="font-size:10px">Trophies Won: ${cup.cupsWon || 0}</span>
            </div>
            <h1 class="display-font" style="margin:0;font-size:34px;text-transform:uppercase;line-height:1">${esc(cup.name)}</h1>
            <p style="margin:5px 0 0;font-size:12px;color:#CBD5E1">Defeat 3 international city rivals in a row to claim <strong class="text-gold">+${cup.prizeGold} Gold &amp; +${cup.prizeSilver} Silver Coins</strong> plus bonus XP!</p>
          </div>
        </div>
        ${cup.status === 'active'
          ? `<button type="button" class="btn btn-gradient btn-lg" data-action="play-cup-round">&#9654; Play ${esc(curRd.roundName)}</button>`
          : `<button type="button" class="btn btn-emerald btn-lg" data-action="start-fresh-cup">Start New Cup</button>`}
      </div>

      ${cup.status === 'won' ? `<div class="notice-bar notice-emerald"><strong class="display-font" style="font-size:22px">CHAMPIONS OF THE FLOODLIGHT CUP!</strong> ${esc(acc.team.name)} swept all 3 knockout rounds!</div>` : ''}
      ${cup.status === 'eliminated' ? `<div class="notice-bar notice-crimson"><strong class="display-font" style="font-size:22px">KNOCKED OUT IN THE ${esc(curRd.roundName).toUpperCase()}</strong> — Launch a fresh 3-round bracket below (zero entry fee).</div>` : ''}

      <div class="grid-3">
        ${cup.rounds.map((rd) => {
          const rv = RIVAL_TEAMS.find((r) => r.id === rd.rivalId) || RIVAL_TEAMS[0];
          const isCur = cup.status === 'active' && rd.status === 'current';
          const border = rd.status === 'won' ? '#22C55E' : isCur ? '#00D4FF' : rd.status === 'lost' ? '#EF4444' : 'rgba(255,255,255,0.08)';
          const statusLbl = rd.status === 'won' ? 'ADVANCED' : isCur ? 'UP NEXT' : rd.status === 'lost' ? 'ELIMINATED' : 'LOCKED';
          const statusCls = rd.status === 'won' ? 'pill-emerald' : isCur ? 'pill-cyan' : rd.status === 'lost' ? 'pill-crimson' : '';
          return `<div class="glass-card" style="border-color:${border}">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <span class="display-font" style="font-size:22px;font-weight:900;text-transform:uppercase">Rd ${rd.roundIndex + 1} · ${esc(rd.roundName)}</span>
              <span class="pill ${statusCls}" style="font-size:9px">${statusLbl}</span>
            </div>
            <div class="inner-box" style="display:flex;flex-direction:column;gap:8px">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <span style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:800">${renderEmblemSvg(acc.team.emblem, acc.team.color, 18)} ${esc(acc.team.name)}</span>
                <strong class="text-gold" style="font-size:12px">${esc(rd.playerScore || '—')}</strong>
              </div>
              <div style="border-top:1px solid rgba(255,255,255,0.06)"></div>
              <div style="display:flex;justify-content:space-between;align-items:center">
                <span style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:800">${renderEmblemSvg(rv.emblem, rv.color, 18)} ${esc(rv.name)}</span>
                <strong style="font-size:12px;color:#CBD5E1">${esc(rd.rivalScore || '—')}</strong>
              </div>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:11px"><span class="text-muted">Round Bonus</span><strong class="text-gold">+${rd.rewardGold}G &middot; +${rd.rewardSilver}S</strong></div>
            ${isCur ? `<button type="button" class="btn btn-cyan full-width" data-action="play-cup-round">&#9654; Play vs ${esc(rv.tag)}</button>` : ''}
          </div>`;
        }).join('')}
      </div>

      <div class="glass-card">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px">
          <div>
            <h2 class="display-font" style="margin:0;font-size:24px;text-transform:uppercase">Configure New Cup Run</h2>
            <div style="font-size:12px;color:#94A3B8">Free single-player tournament entry. Pick format &amp; difficulty to draw a fresh 3-rival bracket.</div>
          </div>
          <button type="button" class="btn btn-gold" data-action="start-fresh-cup">Start Fresh Bracket</button>
        </div>
        <div class="grid-2">
          <div style="display:flex;flex-wrap:wrap;gap:6px">${MATCH_FORMATS.map((f) => `<button type="button" class="choice-pill ${appState.cupNewFormat === f.id ? 'active-cyan' : ''}" data-action="cup-fmt" data-val="${f.id}">${esc(f.name)}</button>`).join('')}</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px">${DIFFICULTY_TIERS.map((d) => `<button type="button" class="choice-pill ${appState.cupNewDifficulty === d.id ? 'active-gold' : ''}" data-action="cup-diff" data-val="${d.id}">${esc(d.name)} (${d.coinMultiplier}x)</button>`).join('')}</div>
        </div>
      </div>
    </div>`;
  }

  // =========================================================================
  // 19. VIEW 6: INTERNATIONAL CITY LEAGUE RANKINGS
  // =========================================================================
  function renderRankings() {
    const el = document.getElementById('view-rankings');
    if (!el) return;
    const acc = getActiveAccount();
    const allTeams = Object.values(store.teams);
    const rows = [];

    allTeams.forEach((t) => {
      const isMine = t.teamId === acc.activeTeamId;
      const m = t.stats.matches, w = t.stats.wins, l = t.stats.losses, ti = t.stats.ties;
      const avg = m > 0 ? t.stats.totalRuns / m : 0;
      const nrr = m > 0 ? Number(((w - l) * 0.45 + (avg - 25) * 0.03).toFixed(2)) : 0;
      rows.push({ id: t.teamId, name: t.name, tag: t.tag, city: isMine ? 'Your Active Squad' : 'Local Browser Team', color: t.color, emblem: t.emblem, isMine, matches: m, wins: w, losses: l, runs: t.stats.totalRuns, nrr, points: w * 2 + ti });
    });

    if (!acc.activeTeamId) {
      const s = acc.stats;
      const nrr = s.matches > 0 ? Number(((s.wins - s.losses) * 0.45 + (s.totalRuns / s.matches - 25) * 0.03).toFixed(2)) : 0;
      rows.push({ id: 'free_agent', name: acc.team.name, tag: acc.team.tag, city: 'Your Active Squad', color: acc.team.color, emblem: acc.team.emblem, isMine: true, matches: s.matches, wins: s.wins, losses: s.losses, runs: s.totalRuns, nrr, points: s.wins * 2 + s.ties });
    }

    RIVAL_TEAMS.forEach((r) => {
      const b = RIVAL_BASELINES[r.id] || { matches: 6, wins: 3, losses: 3, runs: 180, nrr: 0 };
      const vs = acc.matchHistory.filter((h) => h.rivalId === r.id);
      const ew = vs.filter((h) => h.outcome === 'loss').length;
      const eloss = vs.filter((h) => h.outcome === 'win').length;
      const et = vs.filter((h) => h.outcome === 'tie').length;
      const er = vs.reduce((sum, h) => sum + h.rivalRuns, 0);
      const wins = b.wins + ew;
      const losses = b.losses + eloss;
      rows.push({
        id: `rival_${r.id}`, rivalId: r.id, name: r.name, tag: r.tag, city: r.city, color: r.color, emblem: r.emblem, isMine: false,
        matches: b.matches + vs.length, wins, losses, runs: b.runs + er,
        nrr: Number((b.nrr + (ew - eloss) * 0.18).toFixed(2)),
        points: wins * 2 + et,
      });
    });

    rows.sort((a, b) => (b.points - a.points) || (b.nrr - a.nrr) || (b.runs - a.runs));
    const myPos = rows.findIndex((r) => r.isMine) + 1;

    el.innerHTML = `<div class="page-wrap narrow">
      <div class="glass-card" style="flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:space-between">
        <div>
          <span class="pill pill-cyan" style="font-size:10px;margin-bottom:6px">Single-Player City League</span>
          <h1 class="display-font" style="margin:0;font-size:34px;text-transform:uppercase;line-height:1">International City Rankings</h1>
          <p style="margin:5px 0 0;font-size:12px;color:#CBD5E1">Live table comparing your squad against all 6 International City Rivals. Win = 2 pts, Tie = 1 pt.</p>
        </div>
        <div class="inner-box" style="text-align:center;border-color:rgba(245,185,66,0.45);padding:10px 18px">
          <div style="font-size:10px;font-weight:800;text-transform:uppercase;color:#94A3B8">Your Position</div>
          <div class="display-font text-gold" style="font-size:32px;font-weight:900;line-height:1">#${myPos || '—'} <span style="font-size:13px;color:#94A3B8">/ ${rows.length}</span></div>
        </div>
      </div>

      <div class="glass-card" style="padding:0;overflow:hidden">
        <div class="rankings-table-wrap">
          <table class="rankings-table">
            <thead>
              <tr><th>#</th><th>Squad</th><th style="text-align:center">M</th><th style="text-align:center">W</th><th style="text-align:center">L</th><th style="text-align:center">RUNS</th><th style="text-align:center">NRR</th><th style="text-align:center">PTS</th><th style="text-align:right">Action</th></tr>
            </thead>
            <tbody>
              ${rows.map((r, i) => `<tr class="${r.isMine ? 'row-player' : ''}">
                <td><span class="rank-pos-badge ${i === 0 ? 'p1' : i === 1 ? 'p2' : i === 2 ? 'p3' : ''}">${i + 1}</span></td>
                <td><div style="display:flex;align-items:center;gap:8px">
                  <div style="width:34px;height:34px;border-radius:8px;border:1px solid ${r.color};background:${r.color}22;display:flex;align-items:center;justify-content:center;flex-shrink:0">${renderEmblemSvg(r.emblem, r.color, 18)}</div>
                  <div><div><strong>${esc(r.name)}</strong> <span class="team-tag-chip" style="background:${r.color};font-size:9px;padding:1px 5px">${esc(r.tag)}</span></div><div style="font-size:10px;color:#94A3B8">${esc(r.city)}</div></div>
                </div></td>
                <td style="text-align:center">${r.matches}</td>
                <td style="text-align:center;font-weight:800;color:#22C55E">${r.wins}</td>
                <td style="text-align:center;font-weight:800;color:#EF4444">${r.losses}</td>
                <td style="text-align:center;font-weight:800;color:#F5B942">${r.runs}</td>
                <td class="mono" style="text-align:center">${r.nrr >= 0 ? `+${r.nrr.toFixed(2)}` : r.nrr.toFixed(2)}</td>
                <td class="display-font" style="text-align:center;font-size:22px;font-weight:900">${r.points}</td>
                <td style="text-align:right">${r.rivalId ? `<button type="button" class="btn btn-sm btn-ghost-cyan" style="min-height:36px" data-action="challenge-rival" data-val="${r.rivalId}">Challenge</button>` : `<span class="pill" style="font-size:9px">${r.isMine ? 'You' : 'Local'}</span>`}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>`;
  }

  // =========================================================================
  // 20. VIEW 7: PLAYER PROFILE, MY SKINS & ACCOUNT SETTINGS
  // =========================================================================
  function renderProfile() {
    const el = document.getElementById('view-profile');
    if (!el) return;
    const acc = getActiveAccount();
    const ownedSkins = HAND_SKINS.filter((s) => acc.unlockedSkins.includes(s.id));
    const adsLeft = Math.max(0, CONFIG.maxDailyAds - acc.dailyAdsUsed);
    const winRate = acc.stats.matches > 0 ? Math.round((acc.stats.wins / acc.stats.matches) * 100) : 0;
    const cloudPid = Online ? Online.userId() : '';

    let bodyHtml = '';
    if (appState.profileSubTab === 'overview') {
      bodyHtml = `
        <div class="glass-card">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px">
            <div>
              <h2 class="display-font" style="margin:0;font-size:32px;text-transform:uppercase;line-height:1">${esc(acc.displayName)}</h2>
              <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:6px">
                <span style="font-size:12px;color:#94A3B8">${acc.isGuest ? 'Local Guest Profile' : `@${esc(acc.username)}`}</span>
                <button type="button" class="pill pill-gold mono" style="cursor:pointer;font-size:10px" data-action="copy-text" data-val="${esc(acc.playerId)}" data-label="Player ID">ID: ${esc(acc.playerId)} (Copy)</button>
              </div>
            </div>
            <div style="display:flex;gap:8px">${renderCurrencyChip('gold', acc.coins)}${renderCurrencyChip('silver', acc.silverCoins)}</div>
          </div>
          ${acc.isGuest ? `<div class="notice-bar notice-gold" style="align-items:center;justify-content:space-between;flex-wrap:wrap">
            <span><strong>Playing as Guest:</strong> Upgrade to a Local Account to lock in your coins, skins, team, and career stats with a passcode!</span>
            <button type="button" class="btn btn-sm btn-gold" data-action="profile-sub" data-val="settings">Upgrade Guest</button>
          </div>` : ''}
        </div>

        <div class="glass-card">
          <h3 class="display-font" style="margin:0;font-size:24px;text-transform:uppercase">Career Broadcast Record</h3>
          <div class="stats-grid-4">
            ${[
              ['Matches', acc.stats.matches, '#fff'],
              ['Wins / Win %', `${acc.stats.wins} (${winRate}%)`, '#22C55E'],
              ['Career Runs', acc.stats.totalRuns, '#F5B942'],
              ['Career Wickets', acc.stats.totalWickets, '#EF4444'],
              ['High Score', acc.stats.highScore, '#00D4FF'],
              ['Streak / Target', `${acc.stats.winStreak} / ${acc.stats.streakTarget || 3}`, '#FCD34D'],
              ['Ties / Losses', `${acc.stats.ties} / ${acc.stats.losses}`, '#CBD5E1'],
              ['Skins Owned', `${ownedSkins.length}/${HAND_SKINS.length}`, '#D8B4FE'],
            ].map(([l, v, c]) => `<div class="inner-box"><div style="font-size:10px;font-weight:800;color:#94A3B8;text-transform:uppercase">${l}</div><div class="display-font" style="font-size:26px;font-weight:900;color:${c}">${v}</div></div>`).join('')}
          </div>
          <div style="border-top:1px solid rgba(255,255,255,0.08);padding-top:10px">
            <div style="font-size:10px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#94A3B8;margin-bottom:8px">Skin Mastery Progress</div>
            <div class="stats-grid-6">
              ${[
                ['SIXes Hit', getSkinStatValue('totalSixes', acc), '#FCD34D'],
                ['Blitz T3 Wins', getSkinStatValue('blitzT3Wins', acc), '#4ADE80'],
                ['Pro/Leg Streak', getSkinStatValue('bestProLegendStreak', acc), '#A78BFA'],
                ['Legend Wkts', getSkinStatValue('legendWickets', acc), '#00D4FF'],
                ['Legend Wins', getSkinStatValue('legendWins', acc), '#F5B942'],
                ['Auction Drafts', getSkinStatValue('auctionDraftsCompleted', acc), '#67E8F9'],
              ].map(([l, v, c]) => `<div class="inner-box" style="text-align:center;padding:8px"><div style="font-size:9px;font-weight:800;color:#94A3B8;text-transform:uppercase">${l}</div><div class="display-font" style="font-size:24px;font-weight:900;color:${c}">${v}</div></div>`).join('')}
            </div>
          </div>
        </div>

        <div class="glass-card" style="flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:space-between;border-color:rgba(245,185,66,0.42)">
          <div>
            <div style="font-size:11px;font-weight:900;color:#F5B942;text-transform:uppercase">Stadium Sponsor Break (${adsLeft}/${CONFIG.maxDailyAds} left today)</div>
            <div class="display-font" style="font-size:26px;font-weight:900;text-transform:uppercase">Earn +${CONFIG.watchAdCoins} Gold &amp; +${CONFIG.watchAdSilverCoins} Silver Coins</div>
          </div>
          <button type="button" class="btn btn-gold" ${adsLeft <= 0 ? 'disabled' : ''} data-action="watch-ad">${adsLeft > 0 ? 'WATCH AD' : 'LIMIT REACHED'}</button>
        </div>

        <div class="glass-card">
          <h3 class="display-font" style="margin:0;font-size:24px;text-transform:uppercase">Player Match History</h3>
          ${renderMatchHistoryList(acc.matchHistory, "You haven't completed a match yet. Jump into Play Arena to start your career!")}
        </div>`;
    } else if (appState.profileSubTab === 'my_skins') {
      bodyHtml = `<div class="glass-card">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px">
          <div>
            <h2 class="display-font" style="margin:0;font-size:28px;text-transform:uppercase">My Skins Collection (${ownedSkins.length}/${HAND_SKINS.length})</h2>
            <div style="font-size:12px;color:#94A3B8">One-tap equip any unlocked hand skin to wear live in tosses and matches.</div>
          </div>
          <button type="button" class="btn btn-sm btn-gold" data-nav="skin_shop">Open Skin Shop</button>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
          <span style="font-size:11px;font-weight:800;color:#94A3B8;text-transform:uppercase">Preview Pose:</span>
          ${[1, 2, 3, 4, 5, 6].map((n) => `<button type="button" class="btn btn-sm ${appState.profileSkinPose === n ? 'btn-cyan' : 'btn-dark'}" style="min-width:42px" data-action="profile-pose" data-val="${n}">${n === 6 ? '6 👍' : n}</button>`).join('')}
        </div>
        <div class="shop-grid">
          ${ownedSkins.map((s) => {
            const eq = acc.equippedSkin === s.id;
            return `<div class="inner-box" style="display:flex;flex-direction:column;gap:8px;border-color:${eq ? '#22C55E' : ''}">
              <div style="display:flex;align-items:center;gap:10px">
                <div style="width:66px;height:66px;border-radius:10px;background:#0F1624;display:flex;align-items:center;justify-content:center;flex-shrink:0">${renderHandSvg(appState.profileSkinPose, s.id, 'north', acc.team.color, 58)}</div>
                <div style="min-width:0">${renderTierBadgeHtml(s)}<div class="display-font" style="font-size:22px;font-weight:900;text-transform:uppercase;margin-top:3px">${esc(s.name)}</div></div>
              </div>
              ${renderPowerBadgeHtml(s, false)}
              ${eq ? '<button type="button" disabled class="btn btn-sm btn-equipped full-width">✓ EQUIPPED</button>' : `<button type="button" class="btn btn-sm btn-cyan full-width" data-action="equip-skin" data-val="${s.id}">EQUIP</button>`}
            </div>`;
          }).join('')}
        </div>
      </div>`;
    } else {
      const sfxOn = acc.settings.soundEnabled !== false;
      const bgmOn = acc.settings.musicEnabled !== false;
      const sbSession = getSupabaseSessionInfo();
      bodyHtml = `
        <div class="glass-card">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px">
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px">
              <span class="pill ${cloudSyncStatus === 'CLOUD SYNCED' ? 'pill-emerald' : 'pill-gold'}">${cloudSyncStatus}</span>
              <span style="font-size:12px;color:#CBD5E1">${cloudSyncStatus === 'CLOUD SYNCED' ? 'Profile & match results synced with Supabase' : 'Sign in to play'}</span>
            </div>
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px">
              <button type="button" class="btn btn-sm btn-dark" style="min-height:44px" data-action="open-supabase-auth">${sbSession ? 'Cloud Account' : 'Sign In'}</button>
              <button type="button" class="btn btn-sm btn-ghost-cyan" style="min-height:44px" data-action="sync-cloud-now">Sync Now</button>
            </div>
          </div>
          ${sbSession ? `<div class="inner-box" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px">
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;min-width:0">
              <span class="pill ${sbSession.pillTone}" style="font-size:9px;padding:2px 7px">${esc(sbSession.badge)}</span>
              <span style="font-size:12px;font-weight:700;color:#E2E8F0;overflow-wrap:anywhere">${esc(sbSession.label)}</span>
            </div>
            <button type="button" class="btn btn-sm btn-danger-soft" style="min-height:44px" data-action="sb-logout">Logout</button>
          </div>` : ''}
          <div class="inner-box" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px">
            <div style="min-width:0;flex:1">
              <div style="font-size:10px;font-weight:800;color:#94A3B8;text-transform:uppercase">Cloud Sync Player ID (Persistent UUID)</div>
              <div class="mono text-cyan" style="font-size:12px;font-weight:700;word-break:break-all">${esc(cloudPid)}</div>
            </div>
            <button type="button" class="btn btn-sm btn-dark" data-action="copy-text" data-val="${esc(cloudPid)}" data-label="Cloud Player ID">Copy UUID</button>
          </div>
        </div>

        <div class="glass-card">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px">
            <h2 class="display-font" style="margin:0;font-size:26px;text-transform:uppercase">Profile Identity &amp; Session</h2>
            <div style="display:flex;gap:8px">
              <button type="button" class="btn btn-sm btn-ghost-cyan" data-action="open-auth">Switch Account</button>
              <button type="button" class="btn btn-sm btn-danger-soft" data-action="logout">Logout</button>
            </div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end">
            <label class="field-label" style="flex:1;min-width:180px"><span>Player Display Name</span><input id="profile-display-name-input" class="input-field" type="text" maxlength="22" value="${esc(acc.displayName)}" /></label>
            <button type="button" class="btn btn-gold" data-action="save-display-name">SAVE NAME</button>
          </div>
        </div>

        <div class="glass-card">
          <h3 class="display-font" style="margin:0;font-size:24px;text-transform:uppercase">Audio, BGM &amp; Match Preferences</h3>
          <div class="grid-2">
            <button type="button" class="toggle-row" data-action="toggle-sfx"><div><div style="font-size:13px;font-weight:800">Sound Effects (SFX)</div><div style="font-size:11px;color:#94A3B8">Bat cracks, stumps, chimes.</div></div><span class="pill ${sfxOn ? 'pill-emerald' : ''}">${sfxOn ? 'ON' : 'OFF'}</span></button>
            <button type="button" class="toggle-row" data-action="toggle-bgm"><div><div style="font-size:13px;font-weight:800">Stadium Music (BGM)</div><div style="font-size:11px;color:#94A3B8">Night-match soundtrack loop.</div></div><span class="pill ${bgmOn ? 'pill-emerald' : ''}">${bgmOn ? 'ON' : 'OFF'}</span></button>
          </div>
          ${[['fastMode', 'Fast Mode', 'Compresses 3-shake countdown for rapid-fire deliveries.'], ['haptics', 'Vibration Haptics', 'Tactile pulse on shakes, boundaries, and wickets.'], ['reducedMotion', 'Reduced Motion', 'Replaces hand shakes and pitch micro-shake with crisp fades.']].map(([k, t, d]) => `
            <button type="button" class="toggle-row" data-action="toggle-setting" data-val="${k}">
              <div><div style="font-size:13px;font-weight:800">${t}</div><div style="font-size:11px;color:#94A3B8">${d}</div></div>
              <span class="pill ${acc.settings[k] ? 'pill-emerald' : ''}">${acc.settings[k] ? 'ON' : 'OFF'}</span>
            </button>`).join('')}
        </div>`;
    }

    el.innerHTML = `<div class="page-wrap narrow">
      <div class="mobile-only" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%">
        <button type="button" class="btn btn-sm" style="background:rgba(15,22,36,0.9);border:1px solid rgba(245,185,66,0.5);color:#F5B942;min-height:48px" data-nav="tournaments">Tournaments</button>
        <button type="button" class="btn btn-sm" style="background:rgba(15,22,36,0.9);border:1px solid rgba(0,212,255,0.5);color:#00D4FF;min-height:48px" data-nav="rankings">Rankings</button>
      </div>
      <button type="button" class="about-profile-btn" data-nav="about" aria-label="About HANDZO">
        <span class="about-profile-btn-left">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#00D4FF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
          <span>About HANDZO</span>
        </span>
        <span class="about-profile-btn-arrow" aria-hidden="true">&rarr;</span>
      </button>
      <div class="sub-tab-bar cols-3">
        <button type="button" class="sub-tab-btn ${appState.profileSubTab === 'overview' ? 'active' : ''}" data-action="profile-sub" data-val="overview">Profile</button>
        <button type="button" class="sub-tab-btn ${appState.profileSubTab === 'my_skins' ? 'active' : ''}" data-action="profile-sub" data-val="my_skins">My Skins (${ownedSkins.length}/${HAND_SKINS.length})</button>
        <button type="button" class="sub-tab-btn ${appState.profileSubTab === 'settings' ? 'active' : ''}" data-action="profile-sub" data-val="settings">Settings</button>
      </div>
      ${bodyHtml}
    </div>`;
  }

  // =========================================================================
  // 20B. VIEW 8: ABOUT HANDZO (Dark Esports Bento Layout & Studio Credits)
  // =========================================================================
  function renderAbout() {
    const el = document.getElementById('view-about');
    if (!el) return;

    el.innerHTML = `<div class="page-wrap narrow">
      <!-- HERO CARD -->
      <section class="glass-card about-hero-card" aria-labelledby="about-hero-title">
        <div class="hero-glow-tl" aria-hidden="true"></div>
        <div class="hero-glow-br" aria-hidden="true"></div>
        <div class="about-hero-inner">
          <div class="about-hero-copy">
            <div class="about-hero-badges">
              <span class="pill pill-cyan">v1.0 &bull; Night Match Edition</span>
            </div>
            <h1 id="about-hero-title" class="about-hero-title">HANDZO</h1>
            <p class="about-hero-tagline">A fast-paced, esports-style Hand Cricket web game crafted for your browser.</p>
          </div>
          <div class="about-hero-actions">
            <button type="button" class="btn btn-dark" data-nav="dashboard">&larr; Back to Dashboard</button>
            <button type="button" class="btn btn-gradient" data-nav="play">&#9654; Play Arena</button>
          </div>
        </div>
      </section>

      <!-- PARENT COMPANY & GAMING STUDIO 2-COLUMN BENTO ROW -->
      <div class="about-studios-grid">
        <!-- Parent Company Card -->
        <article class="glass-card about-entity-card card-parent">
          <div class="about-logo-frame">
            <img
              src="./assets/images/leveq_logo.png"
              alt="LeveQ Technology Logo"
              class="about-logo-img logo-leveq"
              draggable="false"
              onerror="this.classList.add('hidden');this.nextElementSibling.classList.remove('hidden');"
            />
            <span class="about-logo-fallback text-cyan hidden">LeveQ Technology</span>
          </div>
          <div class="about-entity-meta">
            <div><span class="pill pill-cyan" style="font-size:10px;padding:3px 9px">Parent Company</span></div>
            <h2 class="about-entity-title">LeveQ Technology</h2>
            <p class="about-entity-sub">LeveQ Technology Private Limited &mdash; Salem, Tamil Nadu, India</p>
          </div>
        </article>

        <!-- Gaming Studio Card -->
        <article class="glass-card about-entity-card card-studio">
          <div class="about-logo-frame">
            <img
              src="./assets/images/vyrox_logo.png"
              alt="VYROX GAMING Studio Logo"
              class="about-logo-img logo-vyrox"
              draggable="false"
              onerror="this.classList.add('hidden');this.nextElementSibling.classList.remove('hidden');"
            />
            <span class="about-logo-fallback text-gold hidden">VYROX GAMING</span>
          </div>
          <div class="about-entity-meta">
            <div><span class="pill pill-gold" style="font-size:10px;padding:3px 9px">Gaming Studio</span></div>
            <h2 class="about-entity-title">VYROX GAMING</h2>
            <p class="about-entity-sub">Night-match browser esports craft &amp; interactive sports engineering.</p>
          </div>
        </article>
      </div>

      <!-- FOUNDER & DEVELOPER CARD (Prominent #F5B942 Gold Border & Soft Glow) -->
      <article class="glass-card about-founder-card" aria-label="Founder and Developer Credits">
        <div class="about-founder-row">
          <div class="about-founder-crest" aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
          </div>
          <div class="about-founder-copy">
            <div><span class="pill pill-gold" style="font-size:10px;padding:3px 9px">Founder &amp; Developer</span></div>
            <p class="about-founder-credit">Studio Founder &mdash; Founder &amp; CEO, LeveQ Technology | Lead Developer of HANDZO</p>
          </div>
        </div>
      </article>

      <!-- FOOTER -->
      <footer class="about-footer">
        &copy; 2026 LeveQ Technology Private Limited. All rights reserved.
      </footer>
    </div>`;
  }

  // =========================================================================
  // 21. MODALS (AUTH, SKIN BUY CONFIRMATION, REWARDED AD, SUMMARY, LEAVE TEAM)
  // =========================================================================
  function renderAuthModal() {
    const wrap = document.getElementById('overlay-auth');
    const card = document.getElementById('auth-card-content');
    if (!wrap || !card) return;
    wrap.classList.toggle('hidden', !appState.authOpen);
    if (!appState.authOpen) return;

    const nonGuests = Object.values(store.accounts).filter((a) => !a.isGuest);
    if (!appState.authDraft.playerId) appState.authDraft.playerId = generateUniquePlayerId(store.accounts);
    const isReg = appState.authMode === 'register';

    card.innerHTML = `
      <div class="modal-head-row">
        <div>
          <h2 class="display-font" style="margin:0;font-size:30px;text-transform:uppercase;line-height:1">HANDZO</h2>
          <div style="font-size:10px;font-weight:800;letter-spacing:0.12em;color:#F5B942;text-transform:uppercase">Player Locker Room</div>
        </div>
        <button type="button" class="modal-close-btn" data-action="close-auth" aria-label="Close">&times;</button>
      </div>
      <div class="sub-tab-bar cols-2">
        <button type="button" class="sub-tab-btn ${!isReg ? 'active' : ''}" data-action="auth-mode" data-val="login">Login</button>
        <button type="button" class="sub-tab-btn ${isReg ? 'active' : ''}" data-action="auth-mode" data-val="register">Register</button>
      </div>
      <form id="auth-form" style="display:flex;flex-direction:column;gap:10px">
        ${!isReg ? `
          <label class="field-label"><span>Username or Player ID</span><input class="input-field" name="identifier" required maxlength="24" value="${esc(appState.authDraft.identifier)}" placeholder="e.g. striker99 or PLY-7K4M" /></label>
          <label class="field-label"><span>Passcode</span><input class="input-field" type="password" name="passcode" required maxlength="24" placeholder="••••" /></label>
        ` : `
          <div class="grid-2">
            <label class="field-label"><span>Username *</span><input class="input-field" name="username" required maxlength="18" value="${esc(appState.authDraft.username)}" placeholder="striker99" /></label>
            <label class="field-label"><span>Unique Player ID *</span><input class="input-field mono text-gold" name="playerId" required maxlength="14" value="${esc(appState.authDraft.playerId)}" /></label>
          </div>
          <label class="field-label"><span>Display Name (Optional)</span><input class="input-field" name="displayName" maxlength="22" value="${esc(appState.authDraft.displayName)}" placeholder="Night Striker" /></label>
          <div class="grid-2">
            <label class="field-label"><span>Passcode (4+) *</span><input class="input-field" type="password" name="passcode" required maxlength="24" placeholder="••••" /></label>
            <label class="field-label"><span>Confirm Passcode *</span><input class="input-field" type="password" name="confirmPasscode" required maxlength="24" placeholder="••••" /></label>
          </div>
        `}
        <label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;background:#0B1220;border:1px solid #1E293B;font-size:12px;cursor:pointer">
          <input type="checkbox" name="remember" ${appState.authDraft.remember ? 'checked' : ''} />
          <span>Remember Login on this browser</span>
        </label>
        ${appState.authError ? `<div class="notice-bar notice-crimson">${esc(appState.authError)}</div>` : ''}
        <button type="submit" class="btn btn-cyan full-width">${isReg ? 'CREATE ACCOUNT' : 'LOGIN'}</button>
      </form>
      ${!isReg && nonGuests.length > 0 ? `<div style="border-top:1px solid rgba(255,255,255,0.08);padding-top:8px">
        <div style="font-size:10px;font-weight:800;color:#94A3B8;text-transform:uppercase;margin-bottom:6px">Saved Browser Profiles (Tap to Fill)</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px">${nonGuests.map((a) => `<button type="button" class="pill" style="cursor:pointer" data-action="fill-auth-user" data-val="${esc(a.username)}">@${esc(a.username)} · <span class="text-gold mono">${esc(a.playerId)}</span></button>`).join('')}</div>
      </div>` : ''}
      <div style="border-top:1px solid rgba(255,255,255,0.08);padding-top:10px">
        <button type="button" class="btn btn-gold full-width" data-action="play-guest">&#9654; PLAY AS GUEST</button>
      </div>`;
  }

  function renderSupabaseAuthModal() {
    const wrap = document.getElementById('supabase-auth-modal');
    const card = document.getElementById('supabase-auth-card');
    if (!wrap || !card) return;
    wrap.classList.toggle('hidden', !appState.supabaseAuthOpen);
    if (!appState.supabaseAuthOpen) return;

    const sessionInfo = getSupabaseSessionInfo();
    const isSignup = appState.supabaseAuthTab === 'signup';
    const busy = Boolean(appState.supabaseAuthBusy);
    const statusHtml = appState.supabaseAuthStatus
      ? `<div class="notice-bar notice-${esc(appState.supabaseAuthStatus.tone)}">${esc(appState.supabaseAuthStatus.text)}</div>`
      : '';
    const googleIconSvg = `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>`;

    if (sessionInfo) {
      card.innerHTML = `
        <div class="modal-head-row">
          <div>
            <h2 id="sb-auth-title" class="display-font" style="margin:0;font-size:28px;text-transform:uppercase;line-height:1">Cloud Account</h2>
            <div style="font-size:10px;font-weight:800;letter-spacing:0.12em;color:#00D4FF;text-transform:uppercase">Active Session</div>
          </div>
          <button type="button" class="modal-close-btn" data-action="close-supabase-auth" aria-label="Close Cloud Account">&times;</button>
        </div>
        <div class="sb-session-panel">
          <div class="sb-session-row">
            <div class="sb-session-user">
              <div style="font-size:10px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#94A3B8;margin-bottom:3px">Signed In As</div>
              <div class="sb-session-email">${esc(sessionInfo.label)}</div>
            </div>
            <span class="pill ${esc(sessionInfo.pillTone)}">${esc(sessionInfo.badge)}</span>
          </div>
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px">
            <span class="pill ${cloudSyncStatus === 'CLOUD SYNCED' ? 'pill-emerald' : 'pill-gold'}" style="font-size:10px">${cloudSyncStatus}</span>
            <span style="font-size:11px;color:#CBD5E1">Progress is saved to your account.</span>
          </div>
        </div>
        <div id="sb-auth-status" class="sb-auth-status" aria-live="polite" aria-atomic="true">${statusHtml}</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <button type="button" class="btn btn-dark" data-action="close-supabase-auth">Done</button>
          <button type="button" class="btn btn-danger-soft" ${busy ? 'disabled' : ''} data-action="sb-logout">${busy ? 'Signing out...' : 'Logout'}</button>
        </div>`;
      return;
    }

    card.innerHTML = `
      <div class="modal-head-row">
        <div>
          <h2 id="sb-auth-title" class="display-font" style="margin:0;font-size:28px;text-transform:uppercase;line-height:1">Cloud Account</h2>
          <div style="font-size:10px;font-weight:800;letter-spacing:0.12em;color:#F5B942;text-transform:uppercase">Sign-in required</div>
        </div>
        <button type="button" class="modal-close-btn" data-action="close-supabase-auth" aria-label="Close Cloud Account">&times;</button>
      </div>
      <div class="sub-tab-bar cols-2">
        <button type="button" class="sub-tab-btn ${!isSignup ? 'active' : ''}" data-action="sb-auth-tab" data-val="signin">Sign In</button>
        <button type="button" class="sub-tab-btn ${isSignup ? 'active' : ''}" data-action="sb-auth-tab" data-val="signup">Create Account</button>
      </div>
      <form id="supabase-auth-form" class="sb-auth-form" novalidate>
        <label class="field-label" for="sb-auth-email">
          <span>Email</span>
          <input id="sb-auth-email" class="input-field" type="email" name="email" autocomplete="email" required value="${esc(appState.supabaseAuthDraft.email)}" placeholder="player@example.com" />
        </label>
        <label class="field-label" for="sb-auth-password">
          <span>Password (min 6 chars)</span>
          <input id="sb-auth-password" class="input-field" type="password" name="password" autocomplete="${isSignup ? 'new-password' : 'current-password'}" minlength="6" required placeholder="••••••" />
        </label>
        <button type="submit" class="btn btn-cyan full-width" ${busy ? 'disabled' : ''}>
          ${busy ? 'Please wait...' : (isSignup ? 'Create Account' : 'Sign In')}
        </button>
      </form>
      <div class="sb-auth-divider"><span>OR</span></div>
      <button type="button" class="btn sb-btn-google full-width" ${busy ? 'disabled' : ''} data-action="sb-google-auth">
        ${googleIconSvg}
        <span>Continue with Google</span>
      </button>
      <button type="button" class="btn btn-gold full-width" ${busy ? 'disabled' : ''} data-action="sb-guest-auth">
        Play as Guest
      </button>
      <div id="sb-auth-status" class="sb-auth-status" aria-live="polite" aria-atomic="true">${statusHtml}</div>`;
  }

  function renderSkinBuyModal() {
    const wrap = document.getElementById('overlay-skin-buy');
    const card = document.getElementById('skin-buy-card-content');
    if (!wrap || !card) return;
    if (!appState.pendingBuySkinId) { wrap.classList.add('hidden'); return; }
    wrap.classList.remove('hidden');

    const acc = getActiveAccount();
    const skin = getSkinById(appState.pendingBuySkinId);
    const owned = acc.unlockedSkins.includes(skin.id);
    const unlock = getSkinUnlockStatus(skin, acc);
    const tm = getSkinTierMeta(skin);
    const locked = !owned && !unlock.winMet;
    const bal = skin.currency === 'gold' ? acc.coins : acc.silverCoins;
    const afford = bal >= skin.price;
    const short = Math.max(0, skin.price - bal);
    const lbl = skin.currency === 'gold' ? 'Gold Coins' : 'Silver Coins';
    const adsLeft = Math.max(0, CONFIG.maxDailyAds - acc.dailyAdsUsed);

    card.innerHTML = `
      <div class="modal-head-row">
        <h3 class="display-font text-gold" style="margin:0;font-size:28px;text-transform:uppercase">Confirm Skin Purchase</h3>
        <button type="button" class="modal-close-btn" data-action="close-buy-skin">&times;</button>
      </div>
      <div class="inner-box" style="display:flex;align-items:center;gap:12px;border-color:${tm.color}66">
        <div style="width:88px;height:88px;border-radius:12px;background:#0F1624;border:1px solid ${tm.color}55;box-shadow:0 0 18px ${tm.glowSoft};display:flex;align-items:center;justify-content:center;flex-shrink:0">${renderHandSvg(appState.shopPreviewPose, skin.id, 'north', '', 80)}</div>
        <div style="min-width:0;flex:1">
          <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:3px">
            ${renderTierBadgeHtml(skin)}
          </div>
          <div class="display-font" style="font-size:26px;font-weight:900;text-transform:uppercase;margin-top:2px">${esc(skin.name)}</div>
          <div style="font-size:12px;color:#94A3B8">${esc(skin.tagline)}</div>
        </div>
      </div>
      ${renderPowerBadgeHtml(skin, false)}
      <div class="inner-box" style="display:flex;flex-direction:column;gap:8px;font-size:12px">
        <div style="display:flex;justify-content:space-between;align-items:center"><span class="text-muted">Exact Price</span>${skin.price === 0 ? '<span class="pill pill-emerald">FREE</span>' : renderCurrencyChip(skin.currency, skin.price.toLocaleString())}</div>
        <div style="display:flex;justify-content:space-between;align-items:center"><span class="text-muted">Your Current ${lbl}</span>${renderCurrencyChip(skin.currency, bal.toLocaleString())}</div>
        <div style="border-top:1px solid rgba(255,255,255,0.08);padding-top:8px;display:flex;justify-content:space-between;align-items:center">
          <strong>Balance After Purchase</strong>
          <strong class="${afford ? 'text-emerald' : 'text-crimson'}">${afford ? `${(bal - skin.price).toLocaleString()} ${lbl}` : `Short by ${short.toLocaleString()} ${lbl}`}</strong>
        </div>
      </div>
      ${owned ? '<div class="notice-bar notice-emerald">You already own this skin! Duplicate purchases are blocked.</div>' : ''}
      ${!owned && locked ? `<div class="notice-bar notice-crimson" style="flex-direction:column">
        <span><strong>Locked!</strong> Reach <strong>${unlock.winReq} match wins</strong> before buying ${esc(skin.name)}.</span>
        ${renderUnlockRequirementsHtml(unlock, false)}
      </div>` : ''}
      ${!owned && !locked && !afford ? `<div class="notice-bar notice-crimson" style="flex-direction:column">
        <span>Insufficient Balance! You need <strong>${short.toLocaleString()} more ${lbl}</strong> to buy ${esc(skin.name)}.</span>
        ${adsLeft > 0 ? `<button type="button" class="btn btn-sm btn-gold full-width" data-action="buy-modal-watch-ad">Watch Ad (+${CONFIG.watchAdCoins}G)</button>` : ''}
      </div>` : ''}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
        <button type="button" class="btn btn-dark" data-action="close-buy-skin">Cancel</button>
        <button type="button" class="btn btn-emerald" ${owned || locked || !afford ? 'disabled' : ''} data-action="confirm-buy-skin" data-val="${skin.id}">Confirm Buy</button>
      </div>`;
  }

  function renderGiftCrateModal() {
    const wrap = document.getElementById('overlay-gift-crate');
    const card = document.getElementById('gift-crate-card-content');
    if (!wrap || !card) return;
    const m = appState.giftCrateModal;
    if (!m) { wrap.classList.add('hidden'); return; }
    wrap.classList.remove('hidden');

    const acc = getActiveAccount();
    const cost = EcoCfg ? EcoCfg.MYSTERY_BOX_COST : 150;
    const adsLeft = Math.max(0, CONFIG.maxDailyAds - acc.dailyAdsUsed);
    const unowned = EcoMod ? EcoMod.getUnownedSkins(acc, HAND_SKINS) : [];
    const canOpenAgain = unowned.length > 0 && acc.coins >= cost;

    if (m.stage === 'insufficient') {
      card.innerHTML = `
        <div class="modal-head-row">
          <h3 class="display-font text-gold" style="margin:0;font-size:28px;text-transform:uppercase">Mystery Box</h3>
          <button type="button" class="modal-close-btn" data-action="close-gift-crate" aria-label="Close">&times;</button>
        </div>
        <div class="mbox-stage">
          <div class="crate-visual-wrap">${renderGiftCrateIconSvg(72)}</div>
          <div style="font-size:13px;font-weight:800;color:#FCA5A5;margin-top:8px">Need ${cost} Gold Coins</div>
          <div style="font-size:12px;color:#CBD5E1;margin-top:4px">Your Wallet: <strong class="text-gold">${acc.coins}G</strong> &middot; Drop Rates: 70% T1 · 25% T2 · 5% T3</div>
        </div>
        ${renderGiftPityBarHtml(acc, false)}
        <div class="modal-cta-grid" style="grid-template-columns:${adsLeft > 0 ? '1fr 1fr' : '1fr'}">
          ${adsLeft > 0 ? `<button type="button" class="btn btn-gold" data-action="crate-watch-ad">Watch Ad (+${CONFIG.watchAdCoins}G)</button>` : ''}
          <button type="button" class="btn btn-dark" data-action="close-gift-crate">Close</button>
        </div>`;
      return;
    }

    const skin = m.skin;
    const tm = getSkinTierMeta(skin);
    const pwr = getSkinPower(skin);
    const isEquipped = acc.equippedSkin === skin.id;

    if (m.stage !== 'revealed') {
      const boxPhaseCls = m.stage === 'drop' ? 'phase-drop' : m.stage === 'shake' ? 'phase-shake' : m.stage === 'pop' ? 'phase-pop' : '';
      const promptMsg = m.stage === 'tap_ready'
        ? 'Tap Box to Open!'
        : m.stage === 'shake'
          ? 'Cracking open...'
          : m.stage === 'pop'
            ? `${tm.label} REVEAL!`
            : 'Mystery Box Incoming...';
      card.innerHTML = `
        <div class="modal-head-row">
          <span class="pill pill-gold">Mystery Box · ${cost}G Spent</span>
          <button type="button" class="btn btn-sm btn-dark" style="min-height:48px;min-width:72px" data-action="skip-mystery-box">Skip</button>
        </div>
        <div class="mbox-stage" style="--reveal-color:${tm.color};--reveal-color-soft:${tm.glowSoft}">
          <div class="mbox-burst-rays ${m.stage === 'pop' ? 'active' : ''}"></div>
          <div class="mbox-burst-glow ${m.stage === 'pop' ? 'active' : ''}"></div>
          <button type="button" class="mbox-tap-btn" data-action="tap-mystery-box" aria-label="${esc(promptMsg)}">
            <div class="mbox-box-assembly ${boxPhaseCls}">
              <div class="mbox-lid"><div class="mbox-lid-ribbon"></div></div>
              <div class="mbox-body">
                <div class="mbox-body-ribbon"></div>
                <div class="mbox-emblem">?</div>
              </div>
            </div>
          </button>
          <div class="display-font" style="position:relative;z-index:4;font-size:24px;letter-spacing:0.1em;margin-top:10px;color:${m.stage === 'pop' ? tm.color : '#FCD34D'}">${esc(promptMsg)}</div>
        </div>
        ${renderGiftPityBarHtml(acc, false)}`;
      return;
    }

    card.innerHTML = `
      <div class="modal-head-row">
        <span class="pill pill-gold" style="border-color:${tm.color};color:${tm.color}">${m.isPity ? '★ PITY DROP!' : 'SKIN UNLOCKED!'}</span>
        <button type="button" class="modal-close-btn" data-action="close-gift-crate" aria-label="Close">&times;</button>
      </div>
      <div class="mbox-stage" style="--reveal-color:${tm.color};--reveal-color-soft:${tm.glowSoft}">
        <div class="mbox-burst-rays active"></div>
        <div class="mbox-burst-glow active"></div>
        <div class="mbox-flip-scene">
          <div id="mbox-flip-card" class="mbox-flip-card ${m.flipped ? 'is-flipped' : ''}">
            <div class="mbox-face mbox-face-back">
              ${renderGiftCrateIconSvg(56)}
              <span class="display-font text-gold" style="font-size:22px;letter-spacing:0.1em">HANDZO</span>
            </div>
            <div class="mbox-face mbox-face-front">
              ${m.isPity ? '<span class="mbox-pity-tag">PITY DROP!</span>' : ''}
              ${renderTierBadgeHtml(skin)}
              <div style="filter:drop-shadow(0 0 12px ${tm.glow})">${renderHandSvg(6, skin.id, 'north', '', 74)}</div>
              <div class="display-font" style="font-size:26px;font-weight:900;text-transform:uppercase;line-height:1">${esc(skin.name)}</div>
              <div style="font-size:11px;font-weight:800;color:${tm.color}">${esc(pwr.name)}</div>
              <div style="font-size:10px;color:#CBD5E1;line-height:1.25">${esc(pwr.shortDesc || pwr.desc)}</div>
            </div>
          </div>
        </div>
      </div>
      ${renderGiftPityBarHtml(acc, false)}
      <div style="width:100%;display:grid;grid-template-columns:1fr 1fr;gap:8px">
        ${isEquipped
          ? '<button type="button" disabled class="btn btn-equipped">✓ EQUIPPED</button>'
          : `<button type="button" class="btn btn-emerald" data-action="equip-revealed-skin" data-val="${esc(skin.id)}">EQUIP NOW</button>`}
        ${canOpenAgain
          ? `<button type="button" class="btn btn-gold" data-action="open-gift-crate">OPEN · ${cost}G</button>`
          : `<button type="button" class="btn btn-cyan" data-action="close-gift-crate">DONE</button>`}
      </div>
      ${canOpenAgain ? '<button type="button" class="btn btn-sm btn-dark full-width" data-action="close-gift-crate">Close &amp; View Shop</button>' : ''}`;
  }

  function renderAdModal() {
    const wrap = document.getElementById('overlay-ad');
    const card = document.getElementById('ad-card-content');
    if (!wrap || !card) return;
    if (!appState.adModal) { wrap.classList.add('hidden'); return; }
    wrap.classList.remove('hidden');
    const ad = appState.adModal;
    const ready = ad.secondsLeft <= 0;
    const pct = Math.min(100, Math.max(0, ((ad.totalSeconds - ad.secondsLeft) / Math.max(1, ad.totalSeconds)) * 100));
    const rewardText = ad.reason === 'double_coins' ? '2x Match Gold & Silver Bonus' : `+${CONFIG.watchAdCoins}G, +${CONFIG.watchAdSilverCoins}S & +1 Crate Token`;
    card.innerHTML = `
      <div class="modal-head-row">
        <span class="pill pill-gold">Stadium Sponsor Break</span>
        <button type="button" class="modal-close-btn" data-action="ad-cancel">&times;</button>
      </div>
      <div class="inner-box full-width" style="padding:18px;text-align:center">
        <div class="display-font" style="font-size:28px;font-weight:900;text-transform:uppercase">Floodlight Broadcast Partner</div>
        <div style="font-size:12px;color:#CBD5E1;margin-top:4px">Simulated 5-second sponsor spot · Reward: <strong class="text-gold">${rewardText}</strong></div>
      </div>
      <div class="xp-track" style="height:12px"><div class="xp-fill" style="width:${pct}%"></div></div>
      ${ready
        ? `<button type="button" class="btn btn-emerald btn-lg full-width" data-action="ad-claim">CLAIM ${rewardText}</button>`
        : `<div class="text-gold" style="font-size:14px;font-weight:800">Reward unlocks in ${ad.secondsLeft}s...</div>`}`;
  }

  function renderSummaryModal() {
    const wrap = document.getElementById('overlay-summary');
    const card = document.getElementById('summary-card-content');
    if (!wrap || !card) return;
    const show = appState.gameStatus === 'VICTORY' || appState.gameStatus === 'GAME_OVER';
    wrap.classList.toggle('hidden', !show);
    if (!show) return;

    const acc = getActiveAccount();
    const m = appState.match;
    const fmt = MATCH_FORMATS.find((f) => f.id === m.formatId) || MATCH_FORMATS[2];
    const diff = DIFFICULTY_TIERS.find((d) => d.id === m.difficultyId) || DIFFICULTY_TIERS[1];
    const { pTeam: myTeam, rTeam: rival } = getMatchTeams(m, acc);
    const toneCls = m.result === 'win' ? 'text-emerald' : m.result === 'tie' ? 'text-gold' : 'text-crimson';
    const gEarned = m.doubledCoinsClaimed ? m.baseCoinsEarned * 2 : m.baseCoinsEarned;
    const sEarned = m.doubledCoinsClaimed ? m.baseSilverEarned * 2 : m.baseSilverEarned;

    card.innerHTML = `
      <div class="hide-short pill pill-gold">${m.isAuctionMatch ? 'Team Auction 5v5 · ' : m.isTournamentMatch ? 'Floodlight Cup · ' : ''}${esc(fmt.name)} &middot; ${esc(diff.name)} (${diff.coinMultiplier}x)</div>
      <h2 class="modal-title display-font ${toneCls}">${esc(m.resultHeadline || 'MATCH COMPLETE')}</h2>
      <p class="modal-desc">${esc(m.resultDetail)}</p>
      ${m.innings1 && m.currentInnings ? `<div style="width:100%;display:grid;grid-template-columns:1fr 1fr;gap:8px;text-align:left">
        ${[m.innings1, m.currentInnings].map((inn, idx) => `<div class="inner-box">
          <div style="font-size:10px;font-weight:800;color:#94A3B8;text-transform:uppercase">Innings ${idx + 1} · ${inn.battingSide === 'player' ? esc(myTeam.tag) : esc(rival.tag)}</div>
          <div class="display-font text-gold" style="font-size:26px;font-weight:900">${inn.runs}/${inn.wickets} <span style="font-size:12px;color:#94A3B8;font-family:var(--font-body)">(${formatOvers(inn.balls)})</span></div>
        </div>`).join('')}
      </div>` : ''}
      <div class="inner-box full-width" style="background:rgba(245,185,66,0.14);border-color:rgba(245,185,66,0.5);display:flex;flex-direction:column;gap:8px;text-align:left">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px">
          <div>
            <div style="font-size:10px;font-weight:800;color:#F5B942;text-transform:uppercase">Match Payout + XP</div>
            <div class="display-font text-gold" style="font-size:24px;font-weight:900">+${gEarned} GOLD &middot; <span style="color:#E2E8F0">+${sEarned} SILVER</span></div>
          </div>
          ${!m.doubledCoinsClaimed && m.baseCoinsEarned > 0
            ? '<button type="button" class="btn btn-sm btn-gold" data-action="double-coins">Double Coins · Watch Ad</button>'
            : '<span class="pill pill-emerald">2x DOUBLED!</span>'}
        </div>
        ${(m.skinBonusPct > 0 || m.crateTokensEarned > 0) ? `<div style="display:flex;flex-wrap:wrap;gap:6px;border-top:1px solid rgba(255,255,255,0.08);padding-top:6px">
          ${m.skinBonusPct > 0 ? `<span class="pill pill-cyan" style="font-size:10px;padding:2px 8px">🪙 ${esc(m.skinBonusName)} +${m.skinBonusPct}%: +${m.skinBonusGold}G / +${m.skinBonusSilver}S</span>` : ''}
          ${m.crateTokensEarned > 0 ? `<span class="crate-token-pill">🎁 +${m.crateTokensEarned} Free Crate Token${m.crateTokensEarned > 1 ? 's' : ''}</span>` : ''}
        </div>` : ''}
      </div>
      <div class="modal-cta-grid">
        <button type="button" class="btn btn-cyan btn-lg" data-action="summary-replay">${m.isAuctionMatch ? 'REMATCH DRAFT 5V5' : m.isTournamentMatch && acc.tournament.status === 'active' ? 'NEXT CUP ROUND' : 'PLAY AGAIN'}</button>
        <button type="button" class="btn btn-dark btn-lg" data-action="summary-lobby">${m.isAuctionMatch ? 'AUCTION SQUADS' : m.isTournamentMatch ? 'VIEW BRACKET' : 'DASHBOARD'}</button>
      </div>`;
  }

  function renderLeaveTeamModal() {
    const wrap = document.getElementById('overlay-leave-team');
    const card = document.getElementById('leave-team-card-content');
    const t = getActiveTeamRecord();
    if (!wrap || !card) return;
    if (!appState.leaveTeamOpen || !t) { wrap.classList.add('hidden'); return; }
    wrap.classList.remove('hidden');
    card.innerHTML = `
      <h3 class="display-font text-crimson" style="margin:0;font-size:28px;text-transform:uppercase;text-align:center">Leave ${esc(t.name)}?</h3>
      <p class="modal-desc" style="text-align:center">You will become a Free Agent. The team stays saved in this browser so you can rejoin anytime with code <strong class="mono text-gold">${esc(t.inviteCode)}</strong>.</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
        <button type="button" class="btn btn-dark" data-action="close-leave-team">Cancel</button>
        <button type="button" class="btn btn-danger" data-action="confirm-leave-team">Confirm Leave</button>
      </div>`;
  }

  // =========================================================================
  // 22. MASTER RENDER & NAVIGATION
  // =========================================================================
  function navigateTo(navKey) {
    AudioEngine.playClick();
    appState.notifOpen = false;
    appState.searchOpen = false;
    appState.mobileSearchOpen = false;
    if (navKey === 'dashboard') appState.activeTab = 'dashboard';
    else if (navKey === 'play') appState.activeTab = 'play';
    else if (navKey === 'my_skins') { appState.shopSubTab = 'my_skins'; appState.activeTab = 'shop'; }
    else if (navKey === 'skin_shop' || navKey === 'shop') { appState.shopSubTab = 'store'; appState.activeTab = 'shop'; }
    else if (navKey === 'my_team' || navKey === 'team') { appState.teamSubTab = 'my_team'; appState.activeTab = 'team'; }
    else if (navKey === 'create_team') { appState.teamSubTab = 'create_team'; appState.activeTab = 'team'; }
    else if (navKey === 'join_team') { appState.teamSubTab = 'join_team'; appState.activeTab = 'team'; }
    else if (navKey === 'auction') { appState.activeTab = 'auction'; }
    else if (navKey === 'tournaments') appState.activeTab = 'tournaments';
    else if (navKey === 'rankings') appState.activeTab = 'rankings';
    else if (navKey === 'player_profile' || navKey === 'profile') { appState.profileSubTab = 'overview'; appState.activeTab = 'profile'; }
    else if (navKey === 'account_settings') { appState.profileSubTab = 'settings'; appState.activeTab = 'profile'; }
    else if (navKey === 'about') { appState.activeTab = 'about'; }
    renderAll();
  }

  function renderAll() {
    syncAudioAndMotionSettings();
    renderSidebar();
    renderHud();
    renderPopovers();

    const panes = ['dashboard', 'play', 'shop', 'team', 'auction', 'tournaments', 'rankings', 'profile', 'about'];
    panes.forEach((p) => {
      const node = document.getElementById(`view-${p}`);
      if (node) node.classList.toggle('hidden', appState.activeTab !== p);
    });

    if (appState.activeTab === 'dashboard') renderDashboard();
    else if (appState.activeTab === 'play') renderPlay();
    else if (appState.activeTab === 'shop') renderShop();
    else if (appState.activeTab === 'team') renderTeam();
    else if (appState.activeTab === 'auction') renderAuction();
    else if (appState.activeTab === 'tournaments') renderTournaments();
    else if (appState.activeTab === 'rankings') renderRankings();
    else if (appState.activeTab === 'profile') renderProfile();
    else if (appState.activeTab === 'about') renderAbout();

    document.getElementById('overlay-start').classList.toggle('hidden', appState.gameStatus !== 'START');
    document.getElementById('overlay-menu').classList.toggle('hidden', !appState.menuOpen);
    document.getElementById('overlay-help').classList.toggle('hidden', !appState.helpOpen);
    document.getElementById('mobile-search-bar').classList.toggle('hidden', !appState.mobileSearchOpen);
    renderAuthModal();
    renderSupabaseAuthModal();
    renderSkinBuyModal();
    renderLeaveTeamModal();
    syncAuctionLifecycle();
  }

  // =========================================================================
  // 23. UNIFIED EVENT DELEGATION, FORMS & KEYBOARD SHORTCUTS
  // =========================================================================
  function bindEvents() {
    // Top bar & static modal controls
    document.getElementById('btn-start-play').addEventListener('click', () => {
      AudioEngine.playConfirm();
      if (!requireOnline()) return;
      appState.gameStatus = 'PLAYING';
      appState.activeTab = 'dashboard';
      if (window.PlaygroundSDK && typeof window.PlaygroundSDK.startGame === 'function') {
        try { window.PlaygroundSDK.startGame(); } catch (_) {}
      }
      renderAll();
    });
    document.getElementById('btn-start-auth').addEventListener('click', () => {
      AudioEngine.playClick();
      openSupabaseAuthModal();
    });
    document.getElementById('btn-start-help').addEventListener('click', () => {
      AudioEngine.playClick();
      appState.helpOpen = true;
      renderAll();
    });

    document.getElementById('hud-menu-btn').addEventListener('click', () => {
      AudioEngine.playClick();
      appState.notifOpen = false;
      appState.menuOpen = true;
      renderAll();
    });
    document.getElementById('btn-menu-resume').addEventListener('click', () => {
      AudioEngine.playClick();
      appState.menuOpen = false;
      if (appState.gameStatus === 'PAUSED') appState.gameStatus = 'PLAYING';
      renderAll();
    });
    document.getElementById('btn-menu-retry').addEventListener('click', () => {
      AudioEngine.playConfirm();
      appState.menuOpen = false;
      if (appState.match.phase !== 'setup') {
        if (appState.match.isAuctionMatch && appState.match.auctionUserTeam && appState.match.auctionRivalTeam) {
          startNewMatch(appState.match.formatId, appState.match.difficultyId, appState.match.rivalId, {
            isAuctionMatch: true,
            auctionUserTeam: appState.match.auctionUserTeam,
            auctionRivalTeam: appState.match.auctionRivalTeam,
          });
        } else {
          startNewMatch(appState.match.formatId, appState.match.difficultyId, appState.match.rivalId);
        }
      } else {
        appState.gameStatus = 'PLAYING';
        appState.activeTab = 'dashboard';
        renderAll();
      }
    });
    document.getElementById('btn-menu-help').addEventListener('click', () => {
      AudioEngine.playClick();
      appState.helpOpen = true;
      renderAll();
    });
    document.getElementById('btn-menu-sfx').addEventListener('click', () => {
      const acc = getActiveAccount();
      acc.settings.soundEnabled = acc.settings.soundEnabled === false;
      saveLocalStore(store);
      syncAudioAndMotionSettings();
      AudioEngine.playClick();
      renderAll();
    });
    document.getElementById('btn-menu-bgm').addEventListener('click', () => {
      AudioEngine.playClick();
      const acc = getActiveAccount();
      acc.settings.musicEnabled = acc.settings.musicEnabled === false;
      saveLocalStore(store);
      renderAll();
    });
    document.getElementById('btn-menu-assist').addEventListener('click', () => {
      AudioEngine.playClick();
      appState.assistOn = !appState.assistOn;
      renderHud();
    });
    document.getElementById('btn-menu-quit').addEventListener('click', () => {
      AudioEngine.playClick();
      clearMatchTimers();
      appState.menuOpen = false;
      appState.helpOpen = false;
      appState.match = createEmptyMatch(appState.selectedFormat, appState.selectedDifficulty, appState.selectedRivalId);
      appState.gameStatus = 'START';
      renderAll();
    });

    const closeHelp = () => { AudioEngine.playClick(); appState.helpOpen = false; renderAll(); };
    document.getElementById('btn-help-x').addEventListener('click', closeHelp);
    document.getElementById('btn-help-close').addEventListener('click', closeHelp);

    document.getElementById('hud-watch-ad-btn').addEventListener('click', handleHeaderWatchAd);
    document.getElementById('hud-notif-btn').addEventListener('click', () => {
      AudioEngine.playClick();
      appState.notifOpen = !appState.notifOpen;
      appState.searchOpen = false;
      if (appState.notifOpen) {
        const acc = getActiveAccount();
        acc.notifications.forEach((n) => { n.read = true; });
        saveLocalStore(store);
      }
      renderHud();
      renderPopovers();
    });

    // Search Inputs
    const dInput = document.getElementById('desktop-search-input');
    const dClear = document.getElementById('desktop-search-clear');
    const mInput = document.getElementById('mobile-search-input');
    const updateSearch = (val) => {
      appState.searchQuery = val;
      appState.searchOpen = val.trim().length > 0;
      if (dInput && dInput.value !== val) dInput.value = val;
      if (mInput && mInput.value !== val) mInput.value = val;
      if (dClear) dClear.classList.toggle('hidden', !val);
      renderPopovers();
    };
    if (dInput) {
      dInput.addEventListener('input', (e) => updateSearch(e.target.value));
      dInput.addEventListener('focus', () => { if (appState.searchQuery.trim()) { appState.searchOpen = true; renderPopovers(); } });
    }
    if (dClear) dClear.addEventListener('click', () => updateSearch(''));
    document.getElementById('mobile-search-toggle').addEventListener('click', () => {
      AudioEngine.playClick();
      appState.mobileSearchOpen = !appState.mobileSearchOpen;
      appState.notifOpen = false;
      renderAll();
      if (appState.mobileSearchOpen && mInput) mInput.focus();
    });
    if (mInput) mInput.addEventListener('input', (e) => updateSearch(e.target.value));
    document.getElementById('mobile-search-close').addEventListener('click', () => {
      appState.mobileSearchOpen = false;
      updateSearch('');
      renderAll();
    });

    // Dismiss Supabase Auth modal cleanly when tapping the dimmed backdrop
    const sbModalBackdrop = document.getElementById('supabase-auth-modal');
    if (sbModalBackdrop) {
      sbModalBackdrop.addEventListener('click', (e) => {
        if (appState.supabaseAuthOpen && (e.target === sbModalBackdrop || (e.target && e.target.classList && e.target.classList.contains('modal-scroll-wrap')))) {
          AudioEngine.playClick();
          closeSupabaseAuthModal();
        }
      });
    }

    // Global delegated clicks
    document.addEventListener('click', async (e) => {
      const target = e.target.closest('[data-nav], [data-mnav], [data-action]');
      if (!target) return;

      const safe = /^(open-supabase-auth|close-|sb-|ad-cancel|copy-text)/.test(target.getAttribute('data-action') || '');
      if (!safe && !requireOnline()) return;

      const nav = target.getAttribute('data-nav');
      if (nav) { navigateTo(nav); return; }

      const mnav = target.getAttribute('data-mnav');
      if (mnav) { navigateTo(mnav); return; }

      const action = target.getAttribute('data-action');
      const val = target.getAttribute('data-val');
      const acc = getActiveAccount();

      if (action === 'launch-match') startNewMatch();
      else if (action === 'resume-match') { AudioEngine.playConfirm(); appState.activeTab = 'play'; renderAll(); }
      else if (action === 'sel-format') { AudioEngine.playClick(); appState.selectedFormat = val; renderAll(); }
      else if (action === 'sel-diff') { AudioEngine.playClick(); appState.selectedDifficulty = val; renderAll(); }
      else if (action === 'sel-rival') { AudioEngine.playClick(); appState.selectedRivalId = val; renderAll(); }
      else if (action === 'call-toss') handleCallToss(val);
      else if (action === 'choose-side') beginInnings(1, val);
      else if (action === 'start-innings-2') {
        const m = appState.match;
        if (m.innings1) beginInnings(2, m.innings1.battingSide === 'player' ? 'bowl' : 'bat', m.innings1);
      }
      else if (action === 'pick-finger') {
        const num = Number(val);
        if (appState.match.phase === 'toss_pick') handleTossFingerPick(num);
        else if (appState.match.phase === 'ball_pick') handleBallFingerPick(num);
      }
      else if (action === 'activate-power') handleActivatePower();
      else if (action === 'open-gift-crate') openMysteryGiftCrate();
      else if (action === 'tap-mystery-box') advanceMysteryBoxTap();
      else if (action === 'skip-mystery-box') skipMysteryBoxAnimation();
      else if (action === 'equip-revealed-skin') {
        if (acc.unlockedSkins.includes(val)) {
          acc.equippedSkin = val;
          saveLocalStore(store);
          AudioEngine.playConfirm();
          showToast(`${getSkinById(val).name} equipped!`);
        }
        stopGiftCrateEffects();
        appState.giftCrateModal = null;
        renderAll();
        renderGiftCrateModal();
      }
      else if (action === 'close-gift-crate') {
        AudioEngine.playClick();
        stopGiftCrateEffects();
        appState.mysteryBoxInFlight = false;
        appState.giftCrateModal = null;
        renderGiftCrateModal();
        renderAll();
      }
      else if (action === 'crate-watch-ad') {
        stopGiftCrateEffects();
        appState.mysteryBoxInFlight = false;
        appState.giftCrateModal = null;
        renderGiftCrateModal();
        handleHeaderWatchAd();
      }
      else if (action === 'claim-mythic-pity') claimMythicPitySkin(val);
      else if (action === 'watch-ad') handleHeaderWatchAd();
      else if (action === 'double-coins') handleDoubleMatchCoins();
      else if (action === 'ad-cancel') closeRewardedAd(false);
      else if (action === 'ad-claim') closeRewardedAd(true);
      else if (action === 'bento-skin-tab') { AudioEngine.playClick(); appState.bentoSkinTab = val; renderDashboard(); }
      else if (action === 'shop-sub') { AudioEngine.playClick(); appState.shopSubTab = val; renderAll(); }
      else if (action === 'shop-pose') { AudioEngine.playClick(); appState.shopPreviewPose = Number(val); renderShop(); }
      else if (action === 'shop-filter') { AudioEngine.playClick(); appState.shopCurrencyFilter = val; renderShop(); }
      else if (action === 'shop-preview') { appState.shopSelectedSkinId = val; renderShop(); }
      else if (action === 'profile-sub') { AudioEngine.playClick(); appState.profileSubTab = val; renderAll(); }
      else if (action === 'profile-pose') { AudioEngine.playClick(); appState.profileSkinPose = Number(val); renderProfile(); }
      else if (action === 'equip-skin') {
        if (!acc.unlockedSkins.includes(val)) { AudioEngine.playError(); return; }
        acc.equippedSkin = val;
        saveLocalStore(store);
        AudioEngine.playConfirm();
        showToast(`${getSkinById(val).name} equipped!`);
        renderAll();
      }
      else if (action === 'open-buy-skin') {
        const skin = getSkinById(val);
        const unlock = getSkinUnlockStatus(skin, acc);
        if (!acc.unlockedSkins.includes(skin.id) && !unlock.winMet) {
          AudioEngine.playError();
          showToast(`Locked! Reach ${unlock.winReq} wins (${unlock.wins}/${unlock.winReq}).`);
          return;
        }
        AudioEngine.playClick();
        appState.pendingBuySkinId = val;
        renderSkinBuyModal();
      }
      else if (action === 'close-buy-skin') {
        AudioEngine.playClick();
        appState.pendingBuySkinId = null;
        renderSkinBuyModal();
      }
      else if (action === 'buy-modal-watch-ad') {
        appState.pendingBuySkinId = null;
        renderSkinBuyModal();
        handleHeaderWatchAd();
      }
      else if (action === 'confirm-buy-skin') {
        const skin = getSkinById(val);
        appState.pendingBuySkinId = null;
        renderSkinBuyModal();
        try {
          applyServerState(await Online.call('buy_skin', { p_skin: skin.id }));
        } catch (e) {
          AudioEngine.playError();
          showToast(Online.message(e));
          return;
        }
        const tm = getSkinTierMeta(skin);
        acc.notifications.unshift({ id: `n_sk_${Date.now()}`, title: `Unlocked ${skin.name}`, detail: `${tm.label} · ${skin.power ? skin.power.name : ''} added to My Skins.`, createdAt: new Date().toISOString(), tone: 'gold', read: false });
        acc.notifications = acc.notifications.slice(0, 15);
        saveLocalStore(store);
        AudioEngine.playCoin();
        AudioEngine.playPowerup();
        triggerCanvasFx('coins', tm.color, 0);
        showToast(`${skin.name} purchased! Tap EQUIP to wear it.`);
        renderAll();
      }
      else if (action === 'play-cup-round') {
        const cup = acc.tournament;
        if (cup && cup.status === 'active') {
          const rd = cup.rounds[cup.currentRoundIndex] || cup.rounds[0];
          appState.selectedFormat = cup.formatId;
          appState.selectedDifficulty = cup.difficultyId;
          appState.selectedRivalId = rd.rivalId;
          startNewMatch(cup.formatId, cup.difficultyId, rd.rivalId, { isTournament: true, roundIndex: rd.roundIndex });
        } else {
          navigateTo('tournaments');
        }
      }
      else if (action === 'open-tournaments') navigateTo('tournaments');
      else if (action === 'cup-fmt') { AudioEngine.playClick(); appState.cupNewFormat = val; renderTournaments(); }
      else if (action === 'cup-diff') { AudioEngine.playClick(); appState.cupNewDifficulty = val; renderTournaments(); }
      else if (action === 'start-fresh-cup') {
        AudioEngine.playConfirm();
        acc.tournament = createFloodlightCup(appState.cupNewFormat, appState.cupNewDifficulty, acc.tournament.cupsWon || 0);
        saveLocalStore(store);
        Online.call('reset_cup').catch((e) => showToast(Online.message(e)));
        showToast('Fresh 3-round Floodlight Knockout Cup drawn!');
        renderAll();
      }
      else if (action === 'challenge-rival') {
        appState.selectedRivalId = val;
        startNewMatch(appState.selectedFormat, appState.selectedDifficulty, val);
      }
      else if (action === 'summary-replay') {
        document.getElementById('overlay-summary').classList.add('hidden');
        if (appState.match.isAuctionMatch && appState.match.auctionUserTeam && appState.match.auctionRivalTeam) {
          startNewMatch(appState.match.formatId, appState.match.difficultyId, appState.match.rivalId, {
            isAuctionMatch: true,
            auctionUserTeam: appState.match.auctionUserTeam,
            auctionRivalTeam: appState.match.auctionRivalTeam,
          });
        } else if (appState.match.isTournamentMatch && acc.tournament.status === 'active') {
          const rd = acc.tournament.rounds[acc.tournament.currentRoundIndex] || acc.tournament.rounds[0];
          startNewMatch(acc.tournament.formatId, acc.tournament.difficultyId, rd.rivalId, { isTournament: true, roundIndex: rd.roundIndex });
        } else {
          startNewMatch(appState.match.formatId, appState.match.difficultyId, appState.match.rivalId);
        }
      }
      else if (action === 'summary-lobby') {
        AudioEngine.playClick();
        const wasCup = appState.match.isTournamentMatch;
        const wasAuction = appState.match.isAuctionMatch;
        appState.match = createEmptyMatch(appState.selectedFormat, appState.selectedDifficulty, appState.selectedRivalId);
        appState.gameStatus = 'PLAYING';
        appState.activeTab = wasAuction ? 'auction' : wasCup ? 'tournaments' : 'dashboard';
        document.getElementById('overlay-summary').classList.add('hidden');
        renderAll();
      }
      else if (action === 'auction-bid') handleAuctionUserBid(Number(val));
      else if (action === 'auction-pass') handleAuctionUserPass(false);
      else if (action === 'auction-reset') resetAuctionSession();
      else if (action === 'auc-side-tab') { AudioEngine.playClick(); appState.auctionSideTab = val; renderAuction(); }
      else if (action === 'auc-fmt') { AudioEngine.playClick(); appState.auctionMatchFormat = val; renderAuction(); }
      else if (action === 'auc-diff') { AudioEngine.playClick(); appState.auctionMatchDifficulty = val; renderAuction(); }
      else if (action === 'auction-launch-match') launchAuctionMatch();
      else if (action === 'auction-save-my-team') saveDraftAsMyTeam();
      else if (action === 'copy-text') {
        AudioEngine.playClick();
        const lbl = target.getAttribute('data-label') || 'Text';
        const ok = await copyToClipboard(val);
        showToast(ok ? `${lbl} copied: ${val}` : `${lbl}: ${val}`);
      }
      else if (action === 'close-notifs') { appState.notifOpen = false; renderPopovers(); }
      else if (action === 'close-search') { appState.searchOpen = false; renderPopovers(); }
      else if (action === 'search-skin') { appState.shopSelectedSkinId = val; appState.shopSubTab = 'store'; appState.activeTab = 'shop'; updateSearch(''); renderAll(); }
      else if (action === 'search-rival') { appState.selectedRivalId = val; appState.activeTab = 'dashboard'; updateSearch(''); renderAll(); }
      else if (action === 'search-nav') { updateSearch(''); navigateTo(val); }
      else if (action === 'toggle-setting') {
        AudioEngine.playClick();
        acc.settings[val] = !acc.settings[val];
        saveLocalStore(store);
        renderAll();
      }
      else if (action === 'toggle-sfx') {
        acc.settings.soundEnabled = acc.settings.soundEnabled === false;
        saveLocalStore(store);
        syncAudioAndMotionSettings();
        AudioEngine.playClick();
        renderAll();
      }
      else if (action === 'toggle-bgm') {
        AudioEngine.playClick();
        acc.settings.musicEnabled = acc.settings.musicEnabled === false;
        saveLocalStore(store);
        renderAll();
      }
      else if (action === 'toggle-remember') {
        AudioEngine.playClick();
        store.rememberLogin = !store.rememberLogin;
        saveLocalStore(store);
        renderProfile();
      }
      else if (action === 'save-display-name') {
        const inp = document.getElementById('profile-display-name-input');
        if (inp) {
          AudioEngine.playConfirm();
          acc.displayName = inp.value.trim().slice(0, 22) || acc.displayName;
          saveLocalStore(store);
          showToast('Display name saved!');
          renderAll();
        }
      }
      else if (action === 'sync-cloud-now') {
        AudioEngine.playClick();
        Online.flush().then(() => renderProfile());
      }
      else if (action === 'open-supabase-auth') { AudioEngine.playClick(); openSupabaseAuthModal(); }
      else if (action === 'close-supabase-auth') { AudioEngine.playClick(); closeSupabaseAuthModal(); }
      else if (action === 'sb-auth-tab') {
        AudioEngine.playClick();
        const emailInp = document.getElementById('sb-auth-email');
        if (emailInp) appState.supabaseAuthDraft.email = emailInp.value;
        appState.supabaseAuthTab = val === 'signup' ? 'signup' : 'signin';
        appState.supabaseAuthStatus = null;
        renderSupabaseAuthModal();
      }
      else if (action === 'sb-google-auth') { AudioEngine.playClick(); void handleSupabaseGoogleAuth(); }
      else if (action === 'sb-guest-auth') { AudioEngine.playClick(); void handleSupabaseGuestAuth(); }
      else if (action === 'sb-logout') { AudioEngine.playClick(); void handleSupabaseLogout(); }
      else if (action === 'open-auth') { AudioEngine.playClick(); openSupabaseAuthModal(); }
      else if (action === 'close-auth') { AudioEngine.playClick(); appState.authOpen = false; renderAuthModal(); }
      else if (action === 'auth-mode') { AudioEngine.playClick(); appState.authMode = val; appState.authError = null; renderAuthModal(); }
      else if (action === 'fill-auth-user') { AudioEngine.playClick(); appState.authDraft.identifier = val; appState.authError = null; renderAuthModal(); }
      else if (action === 'play-guest') void handleSupabaseGuestAuth();
      else if (action === 'logout') void handleSupabaseLogout();
      // Team Hub Actions
      else if (action === 'team-sub') { AudioEngine.playClick(); appState.teamSubTab = val; renderAll(); }
      else if (action === 'team-color' || action === 'team-emblem' || action === 'team-captain' || action === 'team-move' || action === 'team-remove-player' || action === 'team-add-player') {
        const t = getActiveTeamRecord();
        if (!t) return;
        if (action === 'team-color') { AudioEngine.playClick(); t.color = val; }
        else if (action === 'team-emblem') { AudioEngine.playClick(); t.emblem = val; }
        else if (action === 'team-captain') { AudioEngine.playConfirm(); t.captainId = val; }
        else if (action === 'team-move') {
          const idx = Number(target.getAttribute('data-idx'));
          const dir = Number(target.getAttribute('data-dir'));
          const nxt = idx + dir;
          if (nxt >= 0 && nxt < t.players.length) {
            [t.players[idx], t.players[nxt]] = [t.players[nxt], t.players[idx]];
            AudioEngine.playClick();
          }
        }
        else if (action === 'team-remove-player') {
          if (t.players.length > 3) {
            t.players = t.players.filter((p) => p.id !== val);
            if (t.captainId === val && t.players[0]) t.captainId = t.players[0].id;
            AudioEngine.playClick();
          }
        }
        else if (action === 'team-add-player') {
          if (t.players.length < 5) {
            const inp = document.getElementById('new-squad-player-input');
            const nm = (inp && inp.value.trim()) || `Player ${t.players.length + 1}`;
            t.players.push({ id: `p_${Date.now()}`, name: nm.slice(0, 22), careerRuns: 0, careerWickets: 0, careerMatches: 0 });
            AudioEngine.playConfirm();
          }
        }
        const snap = teamRecordToCustom(t);
        Object.values(store.accounts).forEach((m) => { if (m.activeTeamId === t.teamId) m.team = snap; });
        saveLocalStore(store);
        renderAll();
      }
      else if (action === 'open-leave-team') { AudioEngine.playClick(); appState.leaveTeamOpen = true; renderLeaveTeamModal(); }
      else if (action === 'close-leave-team') { AudioEngine.playClick(); appState.leaveTeamOpen = false; renderLeaveTeamModal(); }
      else if (action === 'confirm-leave-team') {
        AudioEngine.playConfirm();
        if (acc.activeTeamId && store.teams[acc.activeTeamId]) {
          store.teams[acc.activeTeamId].memberAccountIds = store.teams[acc.activeTeamId].memberAccountIds.filter((id) => id !== acc.id);
        }
        acc.activeTeamId = null;
        acc.team = { ...createDefaultTeam(), name: `${acc.displayName} XI`, tag: 'FA' };
        saveLocalStore(store);
        appState.leaveTeamOpen = false;
        showToast('Left team safely. Rejoin with invite code anytime.');
        renderAll();
      }
      else if (action === 'ct-color') { AudioEngine.playClick(); appState.createTeamForm.color = val; renderTeam(); }
      else if (action === 'ct-emblem') { AudioEngine.playClick(); appState.createTeamForm.emblem = val; renderTeam(); }
      else if (action === 'ct-captain') { AudioEngine.playClick(); appState.createTeamForm.captainIdx = Number(val); renderTeam(); }
      else if (action === 'ct-add-player') { if (appState.createTeamForm.players.length < 5) { AudioEngine.playClick(); appState.createTeamForm.players.push(`Squad Player ${appState.createTeamForm.players.length + 1}`); renderTeam(); } }
      else if (action === 'ct-del-player') {
        if (appState.createTeamForm.players.length > 3) {
          AudioEngine.playClick();
          appState.createTeamForm.players.splice(Number(val), 1);
          if (appState.createTeamForm.captainIdx >= appState.createTeamForm.players.length) appState.createTeamForm.captainIdx = 0;
          renderTeam();
        }
      }
      else if (action === 'lookup-team-code' || action === 'inspect-team-code') {
        const inp = document.getElementById('join-code-input');
        const raw = action === 'inspect-team-code' ? val : (inp ? inp.value : appState.teamJoinCode);
        appState.teamJoinCode = raw;
        const norm = normalizeInviteCode(raw);
        appState.teamJoinError = null;
        if (!norm) {
          appState.teamInspectedId = null;
          appState.teamJoinError = 'Please enter a Team Invitation Code (e.g. HC-7K2M-94).';
          AudioEngine.playError();
        } else {
          const found = Object.values(store.teams).find((t) => normalizeInviteCode(t.inviteCode) === norm || normalizeInviteCode(t.teamId) === norm);
          if (!found) {
            appState.teamInspectedId = null;
            appState.teamJoinError = `No local team found with code "${norm}" in this browser.`;
            AudioEngine.playError();
          } else {
            appState.teamInspectedId = found.teamId;
            AudioEngine.playConfirm();
          }
        }
        renderTeam();
      }
      else if (action === 'join-team-id') {
        const targetTeam = store.teams[val];
        if (!targetTeam) return;
        if (acc.activeTeamId && acc.activeTeamId !== val && store.teams[acc.activeTeamId]) {
          store.teams[acc.activeTeamId].memberAccountIds = store.teams[acc.activeTeamId].memberAccountIds.filter((id) => id !== acc.id);
        }
        targetTeam.memberAccountIds = Array.from(new Set([...targetTeam.memberAccountIds, acc.id]));
        acc.activeTeamId = targetTeam.teamId;
        acc.team = teamRecordToCustom(targetTeam);
        saveLocalStore(store);
        AudioEngine.playPowerup();
        appState.teamSubTab = 'my_team';
        showToast(`Joined ${targetTeam.name}!`);
        renderAll();
      }
    });

    // Live inline inputs for Team editing & Create Team
    document.addEventListener('input', (e) => {
      const t = e.target;
      if (t.matches('[data-input="team-name"]')) {
        const rec = getActiveTeamRecord();
        if (rec) {
          rec.name = t.value.slice(0, 24);
          Object.values(store.accounts).forEach((m) => { if (m.activeTeamId === rec.teamId) m.team = teamRecordToCustom(rec); });
          saveLocalStore(store);
        }
      } else if (t.matches('[data-input="team-tag"]')) {
        const rec = getActiveTeamRecord();
        if (rec) {
          rec.tag = t.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
          t.value = rec.tag;
          Object.values(store.accounts).forEach((m) => { if (m.activeTeamId === rec.teamId) m.team = teamRecordToCustom(rec); });
          saveLocalStore(store);
        }
      } else if (t.matches('[data-input="player-name"]')) {
        const rec = getActiveTeamRecord();
        const pid = t.getAttribute('data-pid');
        if (rec && pid) {
          const pl = rec.players.find((p) => p.id === pid);
          if (pl) pl.name = t.value.slice(0, 22);
          Object.values(store.accounts).forEach((m) => { if (m.activeTeamId === rec.teamId) m.team = teamRecordToCustom(rec); });
          saveLocalStore(store);
        }
      } else if (t.matches('[data-ct-player]')) {
        const idx = Number(t.getAttribute('data-ct-player'));
        appState.createTeamForm.players[idx] = t.value.slice(0, 22);
      } else if (t.form && t.form.id === 'create-team-form') {
        if (t.name === 'name') appState.createTeamForm.name = t.value;
        if (t.name === 'tag') appState.createTeamForm.tag = t.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
      }
    });

    // Form Submissions (Auth, Create Team, Upgrade Guest, Change Passcode)
    document.addEventListener('submit', async (e) => {
      const form = e.target;
      if (!form || !form.id) return;
      e.preventDefault();
      const fd = new FormData(form);

      if (form.id === 'supabase-auth-form') {
        const email = String(fd.get('email') || '').trim();
        const password = String(fd.get('password') || '');
        void handleSupabaseEmailAuth(appState.supabaseAuthTab === 'signup' ? 'signup' : 'signin', email, password);
        return;
      }

      // Local accounts no longer exist; only team creation stays.
      if (form.id !== 'create-team-form') { openSupabaseAuthModal(); return; }
      if (!requireOnline()) return;

      if (form.id === 'auth-form') {
        const remember = form.querySelector('[name="remember"]').checked;
        appState.authDraft.remember = remember;
        if (appState.authMode === 'login') {
          const ident = String(fd.get('identifier') || '').trim();
          const pass = String(fd.get('passcode') || '');
          appState.authDraft.identifier = ident;
          const lower = ident.toLowerCase();
          const upperPid = normalizePlayerId(ident);
          const found = Object.values(store.accounts).find((a) => !a.isGuest && (a.username.toLowerCase() === lower || normalizePlayerId(a.playerId) === upperPid));
          if (!found) { AudioEngine.playError(); appState.authError = 'Account not found on this browser.'; renderAuthModal(); return; }
          const ok = await verifyAccountPasscode(found, pass);
          if (!ok) { AudioEngine.playError(); appState.authError = 'Incorrect passcode for this local account.'; renderAuthModal(); return; }
          store.activeAccountId = found.id;
          store.rememberLogin = remember;
          saveLocalStore(store);
          appState.authOpen = false;
          appState.authError = null;
          AudioEngine.playConfirm();
          showToast(`Welcome back, ${found.displayName}!`);
          renderAll();
        } else {
          const cleanUser = String(fd.get('username') || '').toLowerCase().trim().replace(/[^a-z0-9_]/g, '');
          const cleanPid = normalizePlayerId(fd.get('playerId') || '');
          const dName = String(fd.get('displayName') || '').trim();
          const pass = String(fd.get('passcode') || '');
          const confirm = String(fd.get('confirmPasscode') || '');
          appState.authDraft.username = cleanUser;
          appState.authDraft.playerId = cleanPid;
          appState.authDraft.displayName = dName;

          if (cleanUser.length < 3) { AudioEngine.playError(); appState.authError = 'Username must be at least 3 characters.'; renderAuthModal(); return; }
          if (cleanPid.length < 4) { AudioEngine.playError(); appState.authError = 'Player ID must be at least 4 characters.'; renderAuthModal(); return; }
          if (pass.length < 4) { AudioEngine.playError(); appState.authError = 'Passcode must be at least 4 characters.'; renderAuthModal(); return; }
          if (pass !== confirm) { AudioEngine.playError(); appState.authError = 'Passcode and Confirm Passcode must match.'; renderAuthModal(); return; }
          const id = `acc_${cleanUser}`;
          if (store.accounts[id]) { AudioEngine.playError(); appState.authError = 'That username is already registered in this browser.'; renderAuthModal(); return; }
          if (Object.values(store.accounts).some((a) => normalizePlayerId(a.playerId) === cleanPid)) { AudioEngine.playError(); appState.authError = `Player ID ${cleanPid} is already taken.`; renderAuthModal(); return; }

          const salt = generateSalt();
          const hash = await hashPasscode(pass, salt);
          const tRec = createTeamRecord(createDefaultTeam(), id, store.teams);
          store.teams[tRec.teamId] = tRec;
          const newAcc = createAccount({ username: cleanUser, playerId: cleanPid, passcodeHash: hash, passcodeSalt: salt, displayName: dName || cleanUser, isGuest: false, existingAccounts: store.accounts, activeTeamId: tRec.teamId, team: teamRecordToCustom(tRec) });
          store.accounts[id] = newAcc;
          store.activeAccountId = id;
          store.rememberLogin = remember;
          saveLocalStore(store);
          appState.authOpen = false;
          appState.authError = null;
          AudioEngine.playConfirm();
          showToast(`Account @${cleanUser} (${cleanPid}) created!`);
          renderAll();
        }
      } else if (form.id === 'create-team-form') {
        const f = appState.createTeamForm;
        const cleanName = String(fd.get('name') || f.name).trim();
        const cleanTag = String(fd.get('tag') || f.tag).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
        const players = f.players.map((n, i) => ({ id: `p_${Date.now()}_${i}`, name: (n || '').trim().slice(0, 22) || `Squad Player ${i + 1}`, careerRuns: 0, careerWickets: 0, careerMatches: 0 }));
        if (cleanName.length < 2) { f.error = 'Team Name must be at least 2 characters.'; AudioEngine.playError(); renderTeam(); return; }
        if (cleanTag.length < 2) { f.error = 'Short Tag must be 2 to 4 letters/numbers.'; AudioEngine.playError(); renderTeam(); return; }
        const acc = getActiveAccount();
        if (acc.activeTeamId && store.teams[acc.activeTeamId]) {
          store.teams[acc.activeTeamId].memberAccountIds = store.teams[acc.activeTeamId].memberAccountIds.filter((id) => id !== acc.id);
        }
        const custom = { name: cleanName, tag: cleanTag, color: f.color, emblem: f.emblem, captainId: players[Math.min(f.captainIdx, players.length - 1)].id, players };
        const rec = createTeamRecord(custom, acc.id, store.teams);
        store.teams[rec.teamId] = rec;
        acc.activeTeamId = rec.teamId;
        acc.team = teamRecordToCustom(rec);
        saveLocalStore(store);
        AudioEngine.playPowerup();
        appState.createTeamForm = { name: '', tag: '', color: JERSEY_COLORS[0], emblem: 'crown', captainIdx: 0, players: [acc.displayName || 'Captain One', 'Rohan Verma', 'Alex Brooks'], error: null };
        appState.teamSubTab = 'my_team';
        showToast(`Team "${rec.name}" created! Code: ${rec.inviteCode}`);
        renderAll();
      } else if (form.id === 'upgrade-guest-form') {
        const msgEl = document.getElementById('upgrade-guest-msg');
        const acc = getActiveAccount();
        const cleanUser = String(fd.get('username') || '').toLowerCase().trim().replace(/[^a-z0-9_]/g, '');
        const cleanPid = normalizePlayerId(fd.get('playerId') || '');
        const dName = String(fd.get('displayName') || '').trim();
        const pass = String(fd.get('passcode') || '');
        const confirm = String(fd.get('confirmPasscode') || '');
        const fail = (txt) => { AudioEngine.playError(); if (msgEl) msgEl.innerHTML = `<div class="notice-bar notice-crimson">${esc(txt)}</div>`; };
        if (cleanUser.length < 3) return fail('Username must be at least 3 characters.');
        if (cleanPid.length < 4) return fail('Player ID must be at least 4 characters.');
        if (pass.length < 4) return fail('Passcode must be at least 4 characters.');
        if (pass !== confirm) return fail('Passcodes do not match.');
        const newId = `acc_${cleanUser}`;
        if (store.accounts[newId]) return fail('Username already registered.');
        const salt = generateSalt();
        const hash = await hashPasscode(pass, salt);
        const upgraded = { ...acc, id: newId, username: cleanUser, playerId: cleanPid, displayName: dName || acc.displayName, passcodeHash: hash, passcodeSalt: salt, isGuest: false };
        delete upgraded.passcode;
        store.accounts[newId] = upgraded;
        store.activeAccountId = newId;
        saveLocalStore(store);
        AudioEngine.playPowerup();
        showToast(`Guest upgraded to @${cleanUser}! All progress preserved.`);
        renderAll();
      } else if (form.id === 'change-passcode-form') {
        const msgEl = document.getElementById('change-pass-msg');
        const acc = getActiveAccount();
        const oldP = String(fd.get('oldPass') || '');
        const newP = String(fd.get('newPass') || '');
        const conf = String(fd.get('confirmNew') || '');
        const fail = (txt) => { AudioEngine.playError(); if (msgEl) msgEl.innerHTML = `<div class="notice-bar notice-crimson">${esc(txt)}</div>`; };
        if (!(await verifyAccountPasscode(acc, oldP))) return fail('Current passcode is incorrect.');
        if (newP.length < 4) return fail('New passcode must be at least 4 characters.');
        if (newP !== conf) return fail('New passcodes do not match.');
        const salt = generateSalt();
        acc.passcodeSalt = salt;
        acc.passcodeHash = await hashPasscode(newP, salt);
        delete acc.passcode;
        saveLocalStore(store);
        AudioEngine.playConfirm();
        form.reset();
        if (msgEl) msgEl.innerHTML = '<div class="notice-bar notice-emerald">Passcode updated.</div>';
        showToast('Local passcode updated!');
      }
    });

    // Global Keyboard Shortcuts (1-6 during toss/deliveries, Escape for modals/menu)
    window.addEventListener('keydown', (e) => {
      if (appState.bootIntroActive) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      const editing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);

      if (e.key === 'Escape') {
        if (appState.adModal) { closeRewardedAd(false); return; }
        if (appState.giftCrateModal) {
          if (appState.giftCrateModal.stage === 'revealed' || appState.giftCrateModal.stage === 'insufficient') {
            stopGiftCrateEffects();
            appState.mysteryBoxInFlight = false;
            appState.giftCrateModal = null;
            renderGiftCrateModal();
            renderAll();
          } else {
            skipMysteryBoxAnimation();
          }
          return;
        }
        if (appState.pendingBuySkinId) { appState.pendingBuySkinId = null; renderSkinBuyModal(); return; }
        if (appState.supabaseAuthOpen) { closeSupabaseAuthModal(); return; }
        if (appState.authOpen) { appState.authOpen = false; renderAuthModal(); return; }
        if (appState.helpOpen) { appState.helpOpen = false; renderAll(); return; }
        if (appState.gameStatus === 'PLAYING') { appState.menuOpen = !appState.menuOpen; renderAll(); return; }
        return;
      }

      if (editing || appState.menuOpen || appState.helpOpen || appState.authOpen || appState.supabaseAuthOpen || appState.adModal || appState.giftCrateModal || appState.gameStatus !== 'PLAYING') return;
      if (e.key >= '1' && e.key <= '6') {
        const num = Number(e.key);
        if (appState.match.phase === 'toss_pick') { e.preventDefault(); handleTossFingerPick(num); }
        else if (appState.match.phase === 'ball_pick') { e.preventDefault(); handleBallFingerPick(num); }
      }
    });
  }

  // =========================================================================
  // 24. INITIALIZE HANDZO STANDALONE WEB APP
  // =========================================================================
  function boot() {
    bindEvents();
    syncAudioAndMotionSettings();
    renderAll();
    startCanvasLoop();
    initBootIntro();
    if (Online) Online.init(onlineHooks);
    else updateCloudStatusPill('ONLINE REQUIRED');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
