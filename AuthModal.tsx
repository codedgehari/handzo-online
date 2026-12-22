import React, { useMemo, useState } from 'react';
import { Info, Play, RotateCw, Shield, User, X } from 'lucide-react';
import { THEME } from './constants';
import {
  generateUniquePlayerId,
  normalizePlayerId,
  UserAccount,
} from './gameTypes';
import { gameAudio } from './utils/helper';

export interface AuthModalProps {
  existingAccounts: UserAccount[];
  defaultRememberLogin: boolean;
  onLogin: (
    identifier: string,
    passcode: string,
    rememberLogin: boolean
  ) => Promise<string | null>;
  onRegister: (params: {
    username: string;
    playerId: string;
    passcode: string;
    confirmPasscode: string;
    displayName: string;
    rememberLogin: boolean;
  }) => Promise<string | null>;
  onGuest: () => void;
  onClose?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  existingAccounts,
  defaultRememberLogin,
  onLogin,
  onRegister,
  onGuest,
  onClose,
}) => {
  const accountsMap = useMemo(() => {
    const map: Record<string, UserAccount> = {};
    for (const acc of existingAccounts) map[acc.id] = acc;
    return map;
  }, [existingAccounts]);

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [playerId, setPlayerId] = useState(() =>
    generateUniquePlayerId(accountsMap)
  );
  const [displayName, setDisplayName] = useState('');
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [rememberLogin, setRememberLogin] = useState(defaultRememberLogin);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nonGuestAccounts = existingAccounts.filter((a) => !a.isGuest);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        if (!identifier.trim()) {
          setError('Please enter your Username or Player ID.');
          gameAudio.playErrorBuzz();
          return;
        }
        if (!passcode) {
          setError('Please enter your passcode.');
          gameAudio.playErrorBuzz();
          return;
        }
        const err = await onLogin(identifier, passcode, rememberLogin);
        if (err) {
          gameAudio.playErrorBuzz();
          setError(err);
        } else {
          gameAudio.playConfirmSelect();
        }
      } else {
        const cleanUser = username
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9_]/g, '');
        const cleanPid = normalizePlayerId(playerId);

        if (cleanUser.length < 3) {
          setError('Username must be at least 3 letters or numbers.');
          gameAudio.playErrorBuzz();
          return;
        }
        if (cleanPid.length < 4) {
          setError('Unique Player ID must be at least 4 characters (e.g. PLY-4829).');
          gameAudio.playErrorBuzz();
          return;
        }
        if (passcode.length < 4) {
          setError('Passcode must be at least 4 characters.');
          gameAudio.playErrorBuzz();
          return;
        }
        if (passcode !== confirmPasscode) {
          setError('Passcode and Confirm Passcode do not match.');
          gameAudio.playErrorBuzz();
          return;
        }

        const err = await onRegister({
          username: cleanUser,
          playerId: cleanPid,
          passcode,
          confirmPasscode,
          displayName,
          rememberLogin,
        });
        if (err) {
          gameAudio.playErrorBuzz();
          setError(err);
        } else {
          gameAudio.playConfirmSelect();
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="HANDZO Player Sign In"
      data-playground-modal="true"
      className="fixed inset-0 z-[65] bg-slate-950/90 backdrop-blur-sm overflow-y-auto touch-auto"
    >
      <div className="min-h-full flex flex-col items-center p-4">
        <div className="m-auto w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto rounded-2xl bg-[#0F1624]/95 backdrop-blur-xl border border-white/[0.12] p-5 [@media(max-height:450px)]:p-3 shadow-2xl flex flex-col gap-3 [@media(max-height:450px)]:gap-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <Shield size={22} className="text-[#00D4FF] shrink-0" />
              <div className="min-w-0">
                <h2
                  className="text-2xl sm:text-3xl [@media(max-height:450px)]:text-xl font-black uppercase tracking-wider text-white leading-none truncate"
                  style={{ fontFamily: THEME.displayFont }}
                >
                  HANDZO
                </h2>
                <div className="text-[10px] font-bold uppercase tracking-widest text-[#F5B942] truncate mt-0.5">
                  Hand Cricket · Player Locker Room
                </div>
              </div>
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close sign in"
                className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center shrink-0"
              >
                <X size={18} />
              </button>
            )}
          </div>

          {/* Local Demo Account System Notice */}
          <div className="px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-400/40 text-amber-200 text-[11px] leading-snug flex items-start gap-2">
            <Info size={14} className="text-amber-400 shrink-0 mt-0.5" />
            <span>
              <strong>Local Demo Account System:</strong> Accounts &amp; salted
              passcode hashes are saved only in this browser&apos;s{' '}
              <code>localStorage</code> — not production-secure authentication.
            </span>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#07090F] border border-white/[0.08]">
            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                setMode('login');
                setError(null);
              }}
              className={`min-h-[44px] rounded-lg font-extrabold text-xs uppercase tracking-wider transition-colors ${
                mode === 'login'
                  ? 'bg-[#00D4FF] text-[#07090F]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                setMode('register');
                setPlayerId(generateUniquePlayerId(accountsMap));
                setError(null);
              }}
              className={`min-h-[44px] rounded-lg font-extrabold text-xs uppercase tracking-wider transition-colors ${
                mode === 'register'
                  ? 'bg-[#00D4FF] text-[#07090F]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-2.5">
            {mode === 'login' ? (
              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  Username or Player ID
                </span>
                <input
                  type="text"
                  required
                  value={identifier}
                  maxLength={24}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="e.g. striker99 or PLY-7K4M"
                  className="min-h-[46px] px-3 rounded-xl bg-[#0B1220] border border-slate-700 text-white text-sm font-semibold focus:outline-none focus:border-sky-400"
                />
              </label>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                      Username *
                    </span>
                    <input
                      type="text"
                      required
                      value={username}
                      maxLength={18}
                      onChange={(e) =>
                        setUsername(
                          e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '')
                        )
                      }
                      placeholder="striker99"
                      className="min-h-[46px] px-3 rounded-xl bg-[#0B1220] border border-slate-700 text-white text-sm font-semibold focus:outline-none focus:border-sky-400"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                      Unique Player ID *
                    </span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        required
                        value={playerId}
                        maxLength={14}
                        onChange={(e) =>
                          setPlayerId(normalizePlayerId(e.target.value))
                        }
                        placeholder="PLY-4829"
                        className="flex-1 min-w-0 min-h-[46px] px-2.5 rounded-xl bg-[#0B1220] border border-slate-700 text-amber-300 text-xs font-black tracking-wider uppercase focus:outline-none focus:border-sky-400"
                      />
                      <button
                        type="button"
                        title="Generate new Player ID"
                        aria-label="Generate new Player ID"
                        onClick={() => {
                          gameAudio.playCrispClick();
                          setPlayerId(generateUniquePlayerId(accountsMap));
                        }}
                        className="min-w-[44px] min-h-[46px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-sky-300 flex items-center justify-center shrink-0"
                      >
                        <RotateCw size={15} />
                      </button>
                    </div>
                  </label>
                </div>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                    Display Name (Optional)
                  </span>
                  <input
                    type="text"
                    value={displayName}
                    maxLength={22}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Night Striker"
                    className="min-h-[46px] px-3 rounded-xl bg-[#0B1220] border border-slate-700 text-white text-sm font-semibold focus:outline-none focus:border-sky-400"
                  />
                </label>
              </>
            )}

            <div
              className={
                mode === 'register'
                  ? 'grid grid-cols-1 sm:grid-cols-2 gap-2.5'
                  : 'flex flex-col gap-2.5'
              }
            >
              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  Passcode (Min 4 chars) *
                </span>
                <input
                  type="password"
                  required
                  value={passcode}
                  maxLength={24}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="••••"
                  className="min-h-[46px] px-3 rounded-xl bg-[#0B1220] border border-slate-700 text-white text-sm font-semibold focus:outline-none focus:border-sky-400"
                />
              </label>

              {mode === 'register' && (
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                    Confirm Passcode *
                  </span>
                  <input
                    type="password"
                    required
                    value={confirmPasscode}
                    maxLength={24}
                    onChange={(e) => setConfirmPasscode(e.target.value)}
                    placeholder="••••"
                    className="min-h-[46px] px-3 rounded-xl bg-[#0B1220] border border-slate-700 text-white text-sm font-semibold focus:outline-none focus:border-sky-400"
                  />
                </label>
              )}
            </div>

            {/* Remember Login Checkbox */}
            <label className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#0B1220] border border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberLogin}
                onChange={(e) => {
                  gameAudio.playCrispClick();
                  setRememberLogin(e.target.checked);
                }}
                className="w-4 h-4 accent-sky-400 rounded shrink-0"
              />
              <span className="text-xs text-slate-200 font-semibold leading-tight">
                Remember Login on this browser{' '}
                <span className="text-slate-400 font-normal">
                  ({rememberLogin ? 'localStorage' : 'this tab session only'})
                </span>
              </span>
            </label>

            {error && (
              <div
                role="alert"
                className="px-3 py-2 rounded-lg bg-rose-950/85 border border-rose-500/60 text-rose-200 text-xs font-semibold"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] rounded-xl bg-[#00D4FF] hover:bg-cyan-300 disabled:opacity-60 text-[#07090F] font-black text-sm uppercase tracking-wide mt-0.5"
            >
              {submitting
                ? 'SECURING...'
                : mode === 'login'
                  ? 'LOGIN'
                  : 'CREATE ACCOUNT'}
            </button>
          </form>

          {nonGuestAccounts.length > 0 && mode === 'login' && (
            <div className="pt-2 border-t border-slate-800">
              <div className="text-[11px] uppercase tracking-wider text-slate-400 font-bold mb-1.5">
                Saved Browser Profiles (Tap to Fill)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {nonGuestAccounts.map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setIdentifier(acc.username);
                      setError(null);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#0B1220] border border-slate-700 hover:border-sky-400 text-xs font-bold text-slate-200 flex items-center gap-1.5"
                  >
                    <User size={13} className="text-sky-400" />
                    <span>@{acc.username}</span>
                    <span className="text-[10px] text-amber-300 font-mono">
                      {acc.playerId}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => {
                gameAudio.playConfirmSelect();
                onGuest();
              }}
              className="w-full min-h-[48px] rounded-xl bg-[#F5B942] hover:bg-amber-300 text-[#07090F] font-black text-sm uppercase tracking-wide flex items-center justify-center gap-2"
            >
              <Play size={18} />
              PLAY AS GUEST
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
