/* ==========================================================================
   HANDZO — Economy & Mystery Box Atomic Logic (economy.js)
   Consumes: HandzoStorage, HandzoPowersConfig, HandzoEconomyConfig
   Standalone Vanilla JS global: window.HandzoEconomy (no ES modules)
   ========================================================================== */
(function (global) {
  'use strict';

  let boxOpenLock = false;

  function getEcoCfg() {
    return global.HandzoEconomyConfig || {
      WIN_COINS: 20,
      LOSS_COINS: 5,
      TIE_COINS: 10,
      SKIN_PRICE_MULTIPLIER: 5,
      MYSTERY_BOX_COST: 150,
      MYSTERY_BOX_RATES: { 1: 0.70, 2: 0.25, 3: 0.05 },
      MYSTERY_BOX_PITY_THRESHOLD: 30,
    };
  }

  function getPowersCfg() {
    return global.HandzoPowersConfig || {
      TIER_WIN_REQUIREMENTS: { 1: 5, 2: 20, 3: 50 },
      TIER_COLORS: { 1: '#00D4FF', 2: '#A855F7', 3: '#F5B942' },
    };
  }

  function getBasePrice(skin) {
    if (!skin) return 0;
    const raw = skin.originalPrice !== undefined ? Number(skin.originalPrice) : Number(skin.price || 0);
    return Number.isFinite(raw) ? Math.max(0, Math.round(raw)) : 0;
  }

  function getEffectivePrice(skin) {
    const base = getBasePrice(skin);
    if (base <= 0) return 0;
    const mult = Math.max(1, Number(getEcoCfg().SKIN_PRICE_MULTIPLIER || 5));
    return Math.round(base * mult);
  }

  function getSkinWinRequirement(skin) {
    if (!skin) return 5;
    if (Number.isFinite(skin.winRequirement) && skin.winRequirement > 0) {
      return Math.floor(skin.winRequirement);
    }
    const tier = Number(skin.tier || 1);
    const reqs = getPowersCfg().TIER_WIN_REQUIREMENTS || { 1: 5, 2: 20, 3: 50 };
    return reqs[tier] || 5;
  }

  function getProfileWins(profile) {
    const w = profile && profile.stats ? Number(profile.stats.wins) : 0;
    return Number.isFinite(w) ? Math.max(0, Math.floor(w)) : 0;
  }

  function getProfileBalance(profile, currency) {
    if (!profile) return 0;
    const val = currency === 'silver' ? Number(profile.silverCoins) : Number(profile.coins);
    return Number.isFinite(val) ? Math.max(0, Math.floor(val)) : 0;
  }

  function getOwnedList(profile) {
    return profile && Array.isArray(profile.unlockedSkins) ? profile.unlockedSkins : [];
  }

  function canBuySkin(profile, skin) {
    if (!profile || !skin) {
      return { ok: false, reason: 'invalid', owned: false, winMet: false, afford: false, wins: 0, winReq: 5, balance: 0, price: 0, currency: 'gold' };
    }
    const owned = getOwnedList(profile).includes(skin.id);
    const currency = skin.currency === 'silver' ? 'silver' : 'gold';
    const price = getEffectivePrice(skin);
    const balance = getProfileBalance(profile, currency);
    const wins = getProfileWins(profile);
    const winReq = getSkinWinRequirement(skin);
    const winMet = price === 0 || wins >= winReq;
    const afford = balance >= price;

    if (owned) {
      return { ok: false, reason: 'already_owned', owned: true, winMet: winMet, afford: afford, wins: wins, winReq: winReq, balance: balance, price: price, currency: currency };
    }
    if (!winMet) {
      return { ok: false, reason: 'win_locked', owned: false, winMet: false, afford: afford, wins: wins, winReq: winReq, balance: balance, price: price, currency: currency };
    }
    if (!afford) {
      return { ok: false, reason: 'insufficient_funds', owned: false, winMet: true, afford: false, wins: wins, winReq: winReq, balance: balance, price: price, currency: currency };
    }
    return { ok: true, reason: '', owned: false, winMet: true, afford: true, wins: wins, winReq: winReq, balance: balance, price: price, currency: currency };
  }

  function purchaseSkinAtomic(profile, skin, saveFn) {
    const check = canBuySkin(profile, skin);
    if (!check.ok) {
      return { ok: false, reason: check.reason, check: check };
    }

    const prevCoins = profile.coins;
    const prevSilver = profile.silverCoins;
    const prevUnlocked = getOwnedList(profile).slice();

    if (check.currency === 'silver') {
      profile.silverCoins = Math.max(0, getProfileBalance(profile, 'silver') - check.price);
    } else {
      profile.coins = Math.max(0, getProfileBalance(profile, 'gold') - check.price);
    }
    if (!prevUnlocked.includes(skin.id)) {
      profile.unlockedSkins = prevUnlocked.concat([skin.id]);
    }

    let saved = true;
    if (typeof saveFn === 'function') {
      const res = saveFn(profile);
      saved = res !== false;
    }

    if (!saved) {
      // Roll back in-memory mutation if persistence failed
      profile.coins = prevCoins;
      profile.silverCoins = prevSilver;
      profile.unlockedSkins = prevUnlocked;
      return { ok: false, reason: 'storage_error', check: check };
    }

    return {
      ok: true,
      reason: '',
      skin: skin,
      price: check.price,
      currency: check.currency,
      newBalance: check.currency === 'silver' ? profile.silverCoins : profile.coins,
    };
  }

  function getUnownedSkins(profile, skins) {
    const owned = new Set(getOwnedList(profile));
    const list = Array.isArray(skins) ? skins : [];
    return list.filter(function (s) { return s && s.id && !owned.has(s.id); });
  }

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function rollMysteryBox(profile, skins) {
    const cfg = getEcoCfg();
    const rates = cfg.MYSTERY_BOX_RATES || { 1: 0.70, 2: 0.25, 3: 0.05 };
    const threshold = Math.max(1, Math.floor(cfg.MYSTERY_BOX_PITY_THRESHOLD || 30));
    const unowned = getUnownedSkins(profile, skins);
    if (unowned.length === 0) return null;

    const currentPity = Math.max(0, Math.floor((profile && profile.mysteryBoxPity) || 0));
    const pityTriggered = currentPity + 1 >= threshold;

    const byTier = {
      1: unowned.filter(function (s) { return Number(s.tier || 1) === 1; }),
      2: unowned.filter(function (s) { return Number(s.tier || 1) === 2; }),
      3: unowned.filter(function (s) { return Number(s.tier || 1) === 3; }),
    };

    let targetTier = 1;
    if (pityTriggered) {
      targetTier = 3;
    } else {
      const r = Math.random();
      const r1 = Number(rates[1] || 0.70);
      const r2 = Number(rates[2] || 0.25);
      if (r < r1) targetTier = 1;
      else if (r < r1 + r2) targetTier = 2;
      else targetTier = 3;
    }

    let pool = byTier[targetTier];
    if (!pool || pool.length === 0) {
      // Graceful fallback when rolled tier is completely owned
      if (targetTier === 3) pool = byTier[2].length ? byTier[2] : byTier[1];
      else if (targetTier === 2) pool = byTier[3].length ? byTier[3] : byTier[1];
      else pool = byTier[2].length ? byTier[2] : byTier[3];
    }
    if (!pool || pool.length === 0) pool = unowned;

    const chosen = pickRandom(pool);
    const actualTier = Number(chosen.tier || 1);
    const isPity = Boolean(pityTriggered && actualTier === 3);
    const nextPityCount = actualTier === 3 ? 0 : currentPity + 1;

    return {
      skin: chosen,
      isPity: isPity,
      rolledTier: targetTier,
      actualTier: actualTier,
      nextPityCount: nextPityCount,
      remainingAfter: Math.max(0, unowned.length - 1),
    };
  }

  function openMysteryBoxAtomic(profile, skins, saveFn) {
    if (boxOpenLock) {
      return { ok: false, reason: 'busy' };
    }
    boxOpenLock = true;
    try {
      const cfg = getEcoCfg();
      const cost = Math.max(1, Math.floor(cfg.MYSTERY_BOX_COST || 150));
      const unowned = getUnownedSkins(profile, skins);
      if (unowned.length === 0) {
        return { ok: false, reason: 'all_owned', cost: cost };
      }
      const balance = getProfileBalance(profile, 'gold');
      if (balance < cost) {
        return { ok: false, reason: 'insufficient_funds', cost: cost, balance: balance };
      }

      const roll = rollMysteryBox(profile, skins);
      if (!roll || !roll.skin) {
        return { ok: false, reason: 'all_owned', cost: cost };
      }

      const prevCoins = profile.coins;
      const prevUnlocked = getOwnedList(profile).slice();
      const prevPity = Math.max(0, Math.floor(profile.mysteryBoxPity || 0));
      const prevGiftsOpened = Math.max(0, Math.floor(profile.giftsOpened || 0));

      profile.coins = Math.max(0, balance - cost);
      if (!prevUnlocked.includes(roll.skin.id)) {
        profile.unlockedSkins = prevUnlocked.concat([roll.skin.id]);
      }
      profile.mysteryBoxPity = roll.nextPityCount;
      profile.giftsOpened = prevGiftsOpened + 1;

      let saved = true;
      if (typeof saveFn === 'function') {
        const res = saveFn(profile);
        saved = res !== false;
      }

      if (!saved) {
        profile.coins = prevCoins;
        profile.unlockedSkins = prevUnlocked;
        profile.mysteryBoxPity = prevPity;
        profile.giftsOpened = prevGiftsOpened;
        return { ok: false, reason: 'storage_error' };
      }

      return {
        ok: true,
        reason: '',
        skin: roll.skin,
        isPity: roll.isPity,
        actualTier: roll.actualTier,
        nextPityCount: roll.nextPityCount,
        remainingAfter: roll.remainingAfter,
        cost: cost,
        coinsLeft: profile.coins,
      };
    } finally {
      boxOpenLock = false;
    }
  }

  global.HandzoEconomy = Object.freeze({
    getBasePrice: getBasePrice,
    getEffectivePrice: getEffectivePrice,
    getSkinWinRequirement: getSkinWinRequirement,
    getProfileWins: getProfileWins,
    getProfileBalance: getProfileBalance,
    getUnownedSkins: getUnownedSkins,
    canBuySkin: canBuySkin,
    purchaseSkinAtomic: purchaseSkinAtomic,
    rollMysteryBox: rollMysteryBox,
    openMysteryBoxAtomic: openMysteryBoxAtomic,
  });
})(window);
