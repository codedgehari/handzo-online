/* ==========================================================================
   HANDZO — Safe LocalStorage Wrapper & Atomic Transaction Helper (storage.js)
   Standalone Vanilla JS global: window.HandzoStorage (no ES modules for file://)
   ========================================================================== */
(function (global) {
  'use strict';

  function hasStorage() {
    try {
      return typeof global.localStorage !== 'undefined' && global.localStorage !== null;
    } catch (_) {
      return false;
    }
  }

  function safeClone(val) {
    if (val === undefined || val === null) return val;
    try {
      return JSON.parse(JSON.stringify(val));
    } catch (_) {
      return val;
    }
  }

  function getJSON(key, fallback) {
    const fb = fallback === undefined ? null : fallback;
    if (!key || !hasStorage()) return safeClone(fb);
    try {
      const raw = global.localStorage.getItem(String(key));
      if (raw === null || raw === undefined || raw === '') return safeClone(fb);
      const parsed = JSON.parse(raw);
      return parsed === undefined ? safeClone(fb) : parsed;
    } catch (_) {
      return safeClone(fb);
    }
  }

  function setJSON(key, value) {
    if (!key || !hasStorage()) return false;
    try {
      global.localStorage.setItem(String(key), JSON.stringify(value));
      return true;
    } catch (_) {
      return false;
    }
  }

  function remove(key) {
    if (!key || !hasStorage()) return false;
    try {
      global.localStorage.removeItem(String(key));
      return true;
    } catch (_) {
      return false;
    }
  }

  /**
   * Single-write read-modify-save transaction.
   * updater(current) may return:
   *   - { abort: true, reason?: string, result?: any } -> skips write
   *   - { commit: true, value: nextVal, result?: any } -> writes nextVal once
   *   - any other value -> treated as nextVal and written once
   */
  function atomicUpdate(key, updater, fallback) {
    if (!key || typeof updater !== 'function') {
      return { ok: false, aborted: true, reason: 'invalid_args', value: null, result: null };
    }
    const current = getJSON(key, fallback === undefined ? null : fallback);
    let outcome;
    try {
      outcome = updater(current);
    } catch (err) {
      return { ok: false, aborted: true, reason: 'updater_error', error: err, value: current, result: null };
    }

    if (outcome && typeof outcome === 'object' && outcome.abort === true) {
      return {
        ok: false,
        aborted: true,
        reason: outcome.reason || 'aborted',
        value: current,
        result: outcome.result === undefined ? null : outcome.result,
      };
    }

    const isEnvelope = outcome && typeof outcome === 'object' && outcome.commit === true && 'value' in outcome;
    const nextValue = isEnvelope ? outcome.value : outcome;
    const result = isEnvelope && outcome.result !== undefined ? outcome.result : null;
    const saved = setJSON(key, nextValue);
    return {
      ok: saved,
      aborted: false,
      reason: saved ? '' : 'storage_write_failed',
      value: nextValue,
      result: result,
    };
  }

  global.HandzoStorage = Object.freeze({
    getJSON: getJSON,
    setJSON: setJSON,
    remove: remove,
    atomicUpdate: atomicUpdate,
  });
})(window);
