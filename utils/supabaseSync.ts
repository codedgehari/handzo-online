// Supabase JS v2 CDN cloud sync helper for HANDZO.
// Uses only the frontend publishable anon key and gracefully falls back to localStorage.

export const SUPABASE_CDN_URL =
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
export const SUPABASE_URL = 'https://mmwtwwmxxgdgdpanifrv.supabase.co';
export const SUPABASE_ANON_KEY =
  'sb_publishable_hOUh4sPZP6b6yAnldf1CVQ_YWXAZFyA';
export const PLAYER_ID_STORAGE_KEY = 'handzo_supabase_player_id';

export type CloudSyncStatus = 'CLOUD_SYNCED' | 'LOCAL_SAVE';

export interface PlayerProfileRow {
  id: string;
  coins: number;
  streak_count: number;
  streak_target: number;
  wins: number;
  matches: number;
  updated_at: string;
}

export interface PlayerProfileSnapshot {
  coins: number;
  streak_count: number;
  streak_target: number;
  wins: number;
  matches: number;
}

export interface MatchResultPayload {
  player_id: string;
  rival: string;
  format: string;
  difficulty: string;
  runs: number;
  won: boolean;
  earned_coins: number;
}

interface SupabaseQueryResult<T> {
  data: T | null;
  error: { message?: string; code?: string } | null;
}

interface SupabaseSelectFilterBuilder<T> {
  eq(column: string, value: string): SupabaseSelectFilterBuilder<T>;
  limit(count: number): Promise<SupabaseQueryResult<T[]>>;
}

interface SupabaseTableQuery<T> {
  select(columns: string): SupabaseSelectFilterBuilder<T>;
  insert(
    values: Record<string, unknown> | Record<string, unknown>[]
  ): Promise<SupabaseQueryResult<T[]>>;
  upsert(
    values: Record<string, unknown> | Record<string, unknown>[],
    options?: { onConflict?: string }
  ): Promise<SupabaseQueryResult<T[]>>;
}

interface SupabaseClientLike {
  from<T = Record<string, unknown>>(table: string): SupabaseTableQuery<T>;
}

interface SupabaseGlobalLike {
  createClient: (url: string, key: string) => SupabaseClientLike;
}

interface WindowWithSupabase extends Window {
  supabase?: SupabaseGlobalLike;
}

let cachedPlayerId: string | null = null;
let cachedClient: SupabaseClientLike | null = null;
let scriptLoadPromise: Promise<SupabaseGlobalLike | null> | null = null;

/**
 * Generates an RFC 4122 UUID v4 using crypto.randomUUID with a safe fallback.
 */
export function generateUuidV4(): string {
  try {
    if (
      typeof crypto !== 'undefined' &&
      typeof crypto.randomUUID === 'function'
    ) {
      return crypto.randomUUID();
    }
  } catch {
    // Fall through to pure-JS RFC 4122 v4 generator
  }

  const bytes = new Uint8Array(16);
  try {
    if (
      typeof crypto !== 'undefined' &&
      typeof crypto.getRandomValues === 'function'
    ) {
      crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < 16; i += 1) {
        bytes[i] = Math.floor(Math.random() * 256);
      }
    }
  } catch {
    for (let i = 0; i < 16; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }

  // RFC 4122 section 4.4 version 4 & variant bits
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join(
    ''
  );
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

/**
 * Returns the persistent cloud player_id from localStorage, creating and storing
 * a new RFC 4122 UUID v4 if none exists yet. Never resets other localStorage keys.
 */
export function getOrCreateCloudPlayerId(): string {
  if (cachedPlayerId) return cachedPlayerId;

  if (typeof window !== 'undefined') {
    try {
      const existing = window.localStorage.getItem(PLAYER_ID_STORAGE_KEY);
      if (existing && existing.trim().length > 0) {
        cachedPlayerId = existing.trim();
        return cachedPlayerId;
      }
    } catch {
      // Ignore storage access errors in restricted frames
    }
  }

  const freshId = generateUuidV4();
  cachedPlayerId = freshId;

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PLAYER_ID_STORAGE_KEY, freshId);
    } catch {
      // Ignore storage write errors
    }
  }

  return freshId;
}

function getWindowSupabase(): SupabaseGlobalLike | null {
  if (typeof window === 'undefined') return null;
  const supa = (window as WindowWithSupabase).supabase;
  if (supa && typeof supa.createClient === 'function') {
    return supa;
  }
  return null;
}

/**
 * Ensures the official @supabase/supabase-js@2 CDN script is loaded into the page.
 * Resolves to null cleanly on offline/blocked network so gameplay never stalls.
 */
function ensureSupabaseLoaded(): Promise<SupabaseGlobalLike | null> {
  const immediate = getWindowSupabase();
  if (immediate) return Promise.resolve(immediate);

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }

  if (scriptLoadPromise) return scriptLoadPromise;

  scriptLoadPromise = new Promise<SupabaseGlobalLike | null>((resolve) => {
    let settled = false;
    const finish = (val: SupabaseGlobalLike | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      if (!val) {
        // Allow retry on future sync attempts if connection returns
        scriptLoadPromise = null;
      }
      resolve(val);
    };

    const timeoutId = window.setTimeout(() => {
      finish(getWindowSupabase());
    }, 6000);

    try {
      const existingScript = document.querySelector<HTMLScriptElement>(
        `script[src="${SUPABASE_CDN_URL}"]`
      );
      if (existingScript) {
        existingScript.addEventListener('load', () =>
          finish(getWindowSupabase())
        );
        existingScript.addEventListener('error', () => finish(null));
        // Poll once in case the script finished just before listeners attached
        const readyNow = getWindowSupabase();
        if (readyNow) finish(readyNow);
        return;
      }

      const script = document.createElement('script');
      script.src = SUPABASE_CDN_URL;
      script.async = true;
      script.onload = () => finish(getWindowSupabase());
      script.onerror = () => finish(null);
      (document.head || document.documentElement).appendChild(script);
    } catch {
      finish(null);
    }
  });

  return scriptLoadPromise;
}

async function getSupabaseClient(): Promise<SupabaseClientLike | null> {
  if (cachedClient) return cachedClient;
  try {
    const supa = await ensureSupabaseLoaded();
    if (!supa || typeof supa.createClient !== 'function') {
      return null;
    }
    cachedClient = supa.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    return cachedClient;
  } catch {
    return null;
  }
}

function toNonNegInt(val: unknown, fallback: number): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return Math.max(0, Math.floor(fallback));
  return Math.max(0, Math.floor(n));
}

function sanitizeProfileRow(
  raw: Record<string, unknown>,
  playerId: string,
  fallback: PlayerProfileSnapshot
): PlayerProfileRow {
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : playerId,
    coins: toNonNegInt(raw.coins, fallback.coins),
    streak_count: toNonNegInt(raw.streak_count, fallback.streak_count),
    streak_target: Math.max(
      1,
      toNonNegInt(raw.streak_target, fallback.streak_target)
    ),
    wins: toNonNegInt(raw.wins, fallback.wins),
    matches: toNonNegInt(raw.matches, fallback.matches),
    updated_at:
      typeof raw.updated_at === 'string' && raw.updated_at
        ? raw.updated_at
        : new Date().toISOString(),
  };
}

/**
 * On game load: fetches the row from `player_profiles` for the persistent `player_id`,
 * or inserts a new row if none exists yet.
 * Never throws; returns `LOCAL_SAVE` if offline or on any Supabase/CDN error.
 */
export async function loadOrCreateCloudProfile(
  localSnapshot: PlayerProfileSnapshot
): Promise<{
  status: CloudSyncStatus;
  profile: PlayerProfileRow | null;
  playerId: string;
}> {
  const playerId = getOrCreateCloudPlayerId();

  try {
    const client = await getSupabaseClient();
    if (!client) {
      return { status: 'LOCAL_SAVE', profile: null, playerId };
    }

    const selectRes = await client
      .from<Record<string, unknown>>('player_profiles')
      .select('id, coins, streak_count, streak_target, wins, matches, updated_at')
      .eq('id', playerId)
      .limit(1);

    if (selectRes.error) {
      return { status: 'LOCAL_SAVE', profile: null, playerId };
    }

    if (Array.isArray(selectRes.data) && selectRes.data.length > 0) {
      const profile = sanitizeProfileRow(
        selectRes.data[0],
        playerId,
        localSnapshot
      );
      return { status: 'CLOUD_SYNCED', profile, playerId };
    }

    // Row does not exist yet — insert initial profile snapshot
    const newRow: PlayerProfileRow = {
      id: playerId,
      coins: toNonNegInt(localSnapshot.coins, 0),
      streak_count: toNonNegInt(localSnapshot.streak_count, 0),
      streak_target: Math.max(1, toNonNegInt(localSnapshot.streak_target, 3)),
      wins: toNonNegInt(localSnapshot.wins, 0),
      matches: toNonNegInt(localSnapshot.matches, 0),
      updated_at: new Date().toISOString(),
    };

    const insertRes = await client
      .from<Record<string, unknown>>('player_profiles')
      .insert({ ...newRow });

    if (insertRes.error) {
      return { status: 'LOCAL_SAVE', profile: null, playerId };
    }

    return { status: 'CLOUD_SYNCED', profile: newRow, playerId };
  } catch {
    return { status: 'LOCAL_SAVE', profile: null, playerId };
  }
}

/**
 * Upserts the player's latest coins, streaks, wins, and matches into `player_profiles`.
 */
export async function upsertCloudProfile(
  snapshot: PlayerProfileSnapshot
): Promise<CloudSyncStatus> {
  const playerId = getOrCreateCloudPlayerId();

  try {
    const client = await getSupabaseClient();
    if (!client) return 'LOCAL_SAVE';

    const payload: PlayerProfileRow = {
      id: playerId,
      coins: toNonNegInt(snapshot.coins, 0),
      streak_count: toNonNegInt(snapshot.streak_count, 0),
      streak_target: Math.max(1, toNonNegInt(snapshot.streak_target, 3)),
      wins: toNonNegInt(snapshot.wins, 0),
      matches: toNonNegInt(snapshot.matches, 0),
      updated_at: new Date().toISOString(),
    };

    const res = await client
      .from<Record<string, unknown>>('player_profiles')
      .upsert({ ...payload }, { onConflict: 'id' });

    return res.error ? 'LOCAL_SAVE' : 'CLOUD_SYNCED';
  } catch {
    return 'LOCAL_SAVE';
  }
}

/**
 * End-of-match non-blocking cloud sync:
 * 1. Upserts `player_profiles` with updated coins, streak_count, streak_target, wins, matches, updated_at.
 * 2. Inserts a new match record into `match_results`.
 */
export async function syncMatchEndToCloud(params: {
  profile: PlayerProfileSnapshot;
  match: Omit<MatchResultPayload, 'player_id'>;
}): Promise<CloudSyncStatus> {
  const playerId = getOrCreateCloudPlayerId();

  try {
    const client = await getSupabaseClient();
    if (!client) return 'LOCAL_SAVE';

    const profilePayload: PlayerProfileRow = {
      id: playerId,
      coins: toNonNegInt(params.profile.coins, 0),
      streak_count: toNonNegInt(params.profile.streak_count, 0),
      streak_target: Math.max(
        1,
        toNonNegInt(params.profile.streak_target, 3)
      ),
      wins: toNonNegInt(params.profile.wins, 0),
      matches: toNonNegInt(params.profile.matches, 0),
      updated_at: new Date().toISOString(),
    };

    const matchPayload: MatchResultPayload = {
      player_id: playerId,
      rival: params.match.rival,
      format: params.match.format,
      difficulty: params.match.difficulty,
      runs: toNonNegInt(params.match.runs, 0),
      won: Boolean(params.match.won),
      earned_coins: toNonNegInt(params.match.earned_coins, 0),
    };

    const [profileRes, matchRes] = await Promise.all([
      client
        .from<Record<string, unknown>>('player_profiles')
        .upsert({ ...profilePayload }, { onConflict: 'id' }),
      client
        .from<Record<string, unknown>>('match_results')
        .insert({ ...matchPayload }),
    ]);

    if (profileRes.error || matchRes.error) {
      return 'LOCAL_SAVE';
    }
    return 'CLOUD_SYNCED';
  } catch {
    return 'LOCAL_SAVE';
  }
}
