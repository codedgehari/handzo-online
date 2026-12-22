/* ==========================================================================
   HANDZO — Powers & Tier Single Source of Truth (powers.config.js)
   Standalone Vanilla JS global: window.HandzoPowersConfig (no ES modules)
   ========================================================================== */
(function (global) {
  'use strict';

  const CHARGE_BALLS_REQUIRED = 6;
  const MAX_USES_PER_MATCH = 1;

  const TIER_WIN_REQUIREMENTS = Object.freeze({
    1: 5,
    2: 20,
    3: 50,
  });

  const TIER_COLORS = Object.freeze({
    1: '#00D4FF',
    2: '#A855F7',
    3: '#F5B942',
  });

  const TIERS = Object.freeze({
    1: Object.freeze({
      tier: 1,
      label: 'TIER 1',
      name: 'Tier 1',
      color: '#00D4FF',
      glow: 'rgba(0, 212, 255, 0.58)',
      glowSoft: 'rgba(0, 212, 255, 0.24)',
      bgSoft: 'rgba(0, 212, 255, 0.14)',
      border: 'rgba(0, 212, 255, 0.55)',
      winRequirement: TIER_WIN_REQUIREMENTS[1],
    }),
    2: Object.freeze({
      tier: 2,
      label: 'TIER 2',
      name: 'Tier 2',
      color: '#A855F7',
      glow: 'rgba(168, 85, 247, 0.58)',
      glowSoft: 'rgba(168, 85, 247, 0.24)',
      bgSoft: 'rgba(168, 85, 247, 0.14)',
      border: 'rgba(168, 85, 247, 0.55)',
      winRequirement: TIER_WIN_REQUIREMENTS[2],
    }),
    3: Object.freeze({
      tier: 3,
      label: 'TIER 3',
      name: 'Tier 3',
      color: '#F5B942',
      glow: 'rgba(245, 185, 66, 0.62)',
      glowSoft: 'rgba(245, 185, 66, 0.26)',
      bgSoft: 'rgba(245, 185, 66, 0.15)',
      border: 'rgba(245, 185, 66, 0.65)',
      winRequirement: TIER_WIN_REQUIREMENTS[3],
    }),
  });

  const POWERS = Object.freeze({
    second_chance: Object.freeze({
      id: 'second_chance',
      tier: 1,
      name: 'Second Chance',
      badge: 'SECOND CHANCE',
      shortLabel: 'SAVE',
      phase: 'batting',
      desc: 'Ignore one OUT while batting (converts OUT to 0 runs, keeps wicket intact).',
      shortDesc: 'Blocks 1 OUT → dot ball (0 runs)',
      usesPerMatch: MAX_USES_PER_MATCH,
    }),
    double_strike: Object.freeze({
      id: 'double_strike',
      tier: 2,
      name: 'Double Strike',
      badge: 'DOUBLE STRIKE',
      shortLabel: '2×',
      phase: 'batting',
      desc: 'Next safe batting scoring ball counts 2× runs.',
      shortDesc: 'Next safe batting ball scores 2×',
      usesPerMatch: MAX_USES_PER_MATCH,
    }),
    peek: Object.freeze({
      id: 'peek',
      tier: 2,
      name: 'Peek',
      badge: 'PEEK',
      shortLabel: 'PEEK',
      phase: 'any',
      desc: "Reveals whether the CPU's next pick is ODD or EVEN.",
      shortDesc: "Shows CPU's next pick: ODD/EVEN",
      usesPerMatch: MAX_USES_PER_MATCH,
    }),
    wicket_lock: Object.freeze({
      id: 'wicket_lock',
      tier: 3,
      name: 'Wicket Lock',
      badge: 'WICKET LOCK',
      shortLabel: 'LOCK',
      phase: 'bowling',
      desc: "While bowling, reveals 3 numbers (1–6) containing the CPU's next pick.",
      shortDesc: 'Bowling: 3 numbers incl. CPU pick',
      usesPerMatch: MAX_USES_PER_MATCH,
    }),
  });

  function getTierMeta(tier) {
    const t = Number(tier);
    if (t === 3) return TIERS[3];
    if (t === 2) return TIERS[2];
    return TIERS[1];
  }

  function getPowerById(powerId) {
    return POWERS[powerId] || POWERS.second_chance;
  }

  /**
   * Classifies all existing skins by their original base price (pre-5x)
   * into 3 equal-sized tiers, breaking ties by current array order:
   *   - Tier 1 (cheapest)       -> second_chance
   *   - Tier 2 (middle)         -> alternate double_strike / peek
   *   - Tier 3 (most expensive) -> wicket_lock
   * Returns a map keyed by skin.id with { tier, tierMeta, power, powerId, winRequirement, originalPrice }.
   */
  function classifySkins(skins) {
    const list = Array.isArray(skins) ? skins : [];
    const total = list.length;
    const sorted = list.map(function (skin, idx) {
      const orig = skin && skin.originalPrice !== undefined ? Number(skin.originalPrice) : Number((skin && skin.price) || 0);
      return {
        skin: skin,
        idx: idx,
        originalPrice: Number.isFinite(orig) ? Math.max(0, orig) : 0,
      };
    });

    sorted.sort(function (a, b) {
      if (a.originalPrice !== b.originalPrice) return a.originalPrice - b.originalPrice;
      return a.idx - b.idx;
    });

    const metaMap = {};
    let tier2Toggle = 0;

    for (let rank = 0; rank < total; rank += 1) {
      const entry = sorted[rank];
      if (!entry.skin || !entry.skin.id) continue;
      // Split evenly into 3 tiers (e.g. 18 -> 6/6/6, 19 -> 7/6/6)
      const tier = total > 0 ? Math.min(3, Math.floor((rank * 3) / total) + 1) : 1;
      let powerId = 'second_chance';
      if (tier === 2) {
        powerId = tier2Toggle % 2 === 0 ? 'double_strike' : 'peek';
        tier2Toggle += 1;
      } else if (tier === 3) {
        powerId = 'wicket_lock';
      }
      const tierMeta = getTierMeta(tier);
      const power = getPowerById(powerId);
      metaMap[entry.skin.id] = {
        tier: tier,
        tierMeta: tierMeta,
        powerId: powerId,
        power: power,
        winRequirement: tierMeta.winRequirement,
        originalPrice: entry.originalPrice,
      };
    }

    return metaMap;
  }

  global.HandzoPowersConfig = Object.freeze({
    CHARGE_BALLS_REQUIRED: CHARGE_BALLS_REQUIRED,
    MAX_USES_PER_MATCH: MAX_USES_PER_MATCH,
    TIER_WIN_REQUIREMENTS: TIER_WIN_REQUIREMENTS,
    TIER_COLORS: TIER_COLORS,
    TIERS: TIERS,
    POWERS: POWERS,
    getTierMeta: getTierMeta,
    getPowerById: getPowerById,
    classifySkins: classifySkins,
  });
})(window);
