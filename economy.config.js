/* ==========================================================================
   HANDZO — Economy Single Source of Truth (economy.config.js)
   Standalone Vanilla JS global: window.HandzoEconomyConfig (no ES modules)
   ========================================================================== */
(function (global) {
  'use strict';

  const WIN_COINS = 20;
  const LOSS_COINS = 5;
  const TIE_COINS = 10;

  const SKIN_PRICE_MULTIPLIER = 5;

  const MYSTERY_BOX_COST = 150;
  const MYSTERY_BOX_RATES = Object.freeze({
    1: 0.70,
    2: 0.25,
    3: 0.05,
  });
  const MYSTERY_BOX_PITY_THRESHOLD = 30;

  function getMatchReward(outcome) {
    if (outcome === 'win') {
      return { coins: WIN_COINS, silver: WIN_COINS };
    }
    if (outcome === 'tie') {
      return { coins: TIE_COINS, silver: TIE_COINS };
    }
    return { coins: LOSS_COINS, silver: LOSS_COINS };
  }

  global.HandzoEconomyConfig = Object.freeze({
    WIN_COINS: WIN_COINS,
    LOSS_COINS: LOSS_COINS,
    TIE_COINS: TIE_COINS,
    SKIN_PRICE_MULTIPLIER: SKIN_PRICE_MULTIPLIER,
    MYSTERY_BOX_COST: MYSTERY_BOX_COST,
    MYSTERY_BOX_RATES: MYSTERY_BOX_RATES,
    MYSTERY_BOX_PITY_THRESHOLD: MYSTERY_BOX_PITY_THRESHOLD,
    getMatchReward: getMatchReward,
  });
})(window);
