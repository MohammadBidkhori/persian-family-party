import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Crown,
  Loader2,
  LogOut,
  Monitor,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  CheckCircle2,
  XCircle,
  Eye,
  Vote,
  AlertTriangle,
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { clearHostSession, loadHostSession, saveHostSession } from '../lib/storage';
import { GAME_CATALOG, GAME_LIST, normalizeDigits, toPersianDigits } from '../lib/persian';
import { playBombBuzzer, playTick } from '../lib/sound';
import { useServerTime } from '../hooks/useServerTime';
import { useRoomRealtime } from '../hooks/useRoomRealtime';
import type { GameNumber, HostSession } from '../types/game';
import { ConnectionPill } from '../components/ConnectionPill';
import { LeaderboardView } from '../components/LeaderboardView';
import { PodiumView } from '../components/PodiumView';
import { Game1Quiz } from '../games/Game1Quiz';
import { Game2ClosestGuess } from '../games/Game2ClosestGuess';
import { Game3Pantomime } from '../games/Game3Pantomime';
import { Game4Bomb } from '../games/Game4Bomb';
import { Game5LuckyJoke } from '../games/Game5LuckyJoke';
import { Game6WhoInRoom } from '../games/Game6WhoInRoom';
import { Game7SpeedMath } from '../games/Game7SpeedMath';

const DEFAULT_FAMILIES = ['خانواده عمو', 'خانواده خاله', 'خانواده دایی', 'خانواده عمه'];

export function HostPage() {
  const [session, setSession] = useState<HostSession | null>(() => loadHostSession());
  const [familyDrafts, setFamilyDrafts] = useState<string[]>(DEFAULT_FAMILIES);
  const [newFamilyInput, setNewFamilyInput] = useState('');
  const [addRoomFamily, setAddRoomFamily] = useState('');
  const [loginCode, setLoginCode] = useState('');
  const [loginToken, setLoginToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [hostError, setHostError] = useState<string | null>(null);
  const [tvMode, setTvMode] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [selectedTurnPlayerId, setSelectedTurnPlayerId] = useState('');
  const [gameDurations, setGameDurations] = useState<Record<GameNumber, number>>({
    1: 10,
    2: 25,
    3: 90,
    4: 10,
    5: 0,
    6: 25,
    7: 15,
  });

  const { offsetMs } = useServerTime();
  const {
    room,
    families,
    players,
    submissions,
    loading,
    error: roomError,
    connectionStatus,
    refresh,
    broadcastStateChange,
  } = useRoomRealtime(session?.roomId ?? null);

  // Sync selectedTurnPlayerId when players change
  useEffect(() => {
    if (!selectedTurnPlayerId && players.length > 0) {
      setSelectedTurnPlayerId(players[0].id);
    }
  }, [players, selectedTurnPlayerId]);

  // Game 4 Bomb tick-tock Web Audio API sound on Host device
  const lastTickSecRef = useRef<number | null>(null);
  useEffect(() => {
    if (!soundEnabled || !room || room.current_game !== 4 || room.phase !== 'ACTIVE' || !room.timer_ends_at) {
      lastTickSecRef.current = null;
      return;
    }

    const endMs = new Date(room.timer_ends_at).getTime();
    const id = window.setInterval(() => {
      const remainingMs = endMs - (Date.now() + offsetMs);
      const sec = Math.ceil(remainingMs / 1000);
      if (remainingMs <= 0) {
        if (lastTickSecRef.current !== 0) {
          lastTickSecRef.current = 0;
          playBombBuzzer();
        }
        window.clearInterval(id);
      } else if (sec !== lastTickSecRef.current && sec <= 10) {
        lastTickSecRef.current = sec;
        playTick(sec <= 3);
      }
    }, 120);

    return () => window.clearInterval(id);
  }, [soundEnabled, room, offsetMs]);

  const playersByFamily = useMemo(() => {
    return families.map((family) => ({
      family,
      members: players.filter((p) => p.family_id === family.id),
    }));
  }, [families, players]);

  const handleCreateRoom = async () => {
    setBusy(true);
    setHostError(null);
    try {
      const names = familyDrafts.map((f) => f.trim()).filter(Boolean);
      const { data, error } = await supabase.rpc('create_room', {
        p_family_names: names.length > 0 ? names : DEFAULT_FAMILIES,
      });
      if (error || !data) {
        setHostError(error?.message ?? 'خطا در ساخت اتاق');
        return;
      }
      const nextSession: HostSession = {
        roomId: data.room_id,
        roomCode: data.code,
        hostToken: data.host_token,
      };
      saveHostSession(nextSession);
      setSession(nextSession);
    } finally {
      setBusy(false);
    }
  };

  const handleHostLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setHostError(null);
    try {
      const { data, error } = await supabase.rpc('verify_host', {
        p_code: normalizeDigits(loginCode),
        p_host_token: loginToken.trim(),
      });
      if (error || !data || !data.ok) {
        setHostError('کد اتاق یا کلید میزبان اشتباه است.');
        return;
      }
      const nextSession: HostSession = {
        roomId: data.room_id,
        roomCode: data.code,
        hostToken: loginToken.trim(),
      };
      saveHostSession(nextSession);
      setSession(nextSession);
    } finally {
      setBusy(false);
    }
  };

  const hostAdvance = useCallback(
    async (action: string, params: Record<string, unknown> = {}) => {
      if (!session) return;
      setBusy(true);
      setHostError(null);
      try {
        const { error } = await supabase.rpc('host_advance_state', {
          p_room_id: session.roomId,
          p_host_token: session.hostToken,
          p_action: action,
          p_params: params,
        });
        if (error) {
          setHostError(error.message);
          return;
        }
        await refresh();
        await broadcastStateChange(action);
      } finally {
        setBusy(false);
      }
    },
    [session, refresh, broadcastStateChange]
  );

  const finalizeRound = useCallback(
    async (params: Record<string, unknown> = {}) => {
      if (!session) return;
      setBusy(true);
      setHostError(null);
      try {
        const { error } = await supabase.rpc('finalize_round_scores', {
          p_room_id: session.roomId,
          p_host_token: session.hostToken,
          p_params: params,
        });
        if (error) {
          setHostError(error.message);
          return;
        }
        await refresh();
        await broadcastStateChange('reveal');
      } finally {
        setBusy(false);
      }
    },
    [session, refresh, broadcastStateChange]
  );

  const handleManageFamily = async (action: 'add' | 'remove', name?: string, familyId?: string) => {
    if (!session) return;
    setHostError(null);
    const { error } = await supabase.rpc('manage_family', {
      p_room_id: session.roomId,
      p_host_token: session.hostToken,
      p_action: action,
      p_name: name ?? null,
      p_family_id: familyId ?? null,
    });
    if (error) {
      setHostError(error.message);
      return;
    }
    if (action === 'add') setAddRoomFamily('');
    await refresh();
    await broadcastStateChange('families_changed');
  };

  const handleLogout = () => {
    clearHostSession();
    setSession(null);
    setHostError(null);
  };

  const handleRotateNextPlayer = () => {
    if (players.length === 0) return;
    const currentIdx = players.findIndex((p) => p.id === (selectedTurnPlayerId || room?.active_player_id));
    const nextIdx = (currentIdx + 1) % players.length;
    setSelectedTurnPlayerId(players[nextIdx].id);
  };

  if (!isSupabaseConfigured) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="card-panel max-w-md w-full text-center space-y-3">
          <AlertTriangle className="w-12 h-12 text-amber-400 mx-auto" />
          <h1 className="text-xl font-extrabold">تنظیمات Supabase وارد نشده است</h1>
          <p className="text-sm text-slate-300">
            لطفاً فایل <code>.env</code> را تنظیم کرده و صفحه را رفرش کنید.
          </p>
        </div>
      </div>
    );
  }

  // CREATE / RECONNECT HOST SCREEN
  if (!session) {
    return (
      <div className="min-h-screen max-w-lg mx-auto p-4 py-6 space-y-5">
        <div className="text-center space-y-1">
          <div className="text-4xl">🎙️</div>
          <h1 className="text-3xl font-extrabold">پنل میزبان</h1>
          <p className="text-sm text-slate-300">یه اتاق جدید بساز یا به اتاق قبلی وصل شو.</p>
        </div>

        <div className="card-panel space-y-4">
          <h2 className="font-extrabold text-lg text-amber-300">ساخت اتاق جدید</h2>

          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-300">نام خانواده‌ها (قابل ویرایش)</label>
            <div className="flex flex-wrap gap-2">
              {familyDrafts.map((f, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 rounded-full bg-surface-800 border border-white/15 px-3 py-1.5 text-sm font-bold"
                >
                  {f}
                  <button
                    type="button"
                    onClick={() => setFamilyDrafts((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-rose-400 hover:text-rose-300"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newFamilyInput}
                onChange={(e) => setNewFamilyInput(e.target.value)}
                placeholder="نام خانواده‌ی جدید..."
                className="input-touch text-base"
              />
              <button
                type="button"
                onClick={() => {
                  const trimmed = newFamilyInput.trim();
                  if (!trimmed) return;
                  setFamilyDrafts((prev) => [...prev, trimmed]);
                  setNewFamilyInput('');
                }}
                className="btn-touch bg-surface-700 hover:bg-surface-800 px-4 shrink-0"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
          </div>

          {hostError && (
            <div className="rounded-2xl bg-rose-500/20 border border-rose-400/40 p-3 text-sm font-bold text-rose-200 text-center">
              {hostError}
            </div>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={handleCreateRoom}
            className="btn-touch w-full bg-amber-400 hover:bg-amber-300 text-slate-950 text-xl"
          >
            {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5" />}
            ساخت اتاق و دریافت کد ۴ رقمی
          </button>
        </div>

        <form onSubmit={handleHostLogin} className="card-panel space-y-3">
          <h2 className="font-bold text-sm text-slate-300">اتصال مجدد با کد اتاق و کلید میزبان</h2>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              inputMode="numeric"
              dir="ltr"
              maxLength={4}
              value={loginCode}
              onChange={(e) => setLoginCode(e.target.value)}
              placeholder="کد ۴ رقمی"
              className="input-touch text-center text-base"
            />
            <input
              type="text"
              dir="ltr"
              value={loginToken}
              onChange={(e) => setLoginToken(e.target.value)}
              placeholder="کلید میزبان (Host PIN)"
              className="input-touch col-span-2 text-sm"
            />
          </div>
          <button type="submit" disabled={busy} className="btn-touch w-full bg-surface-700 hover:bg-surface-800 text-base">
            ورود به اتاق قبلی
          </button>
        </form>

        <div className="flex items-center justify-center gap-4 text-xs text-slate-400">
          <Link to="/" className="hover:text-white">صفحه بازیکن</Link>
          <span>•</span>
          <Link to="/admin" className="hover:text-white">مدیریت سوالات</Link>
          <span>•</span>
          <Link to="/test-connection" className="hover:text-white">تست اتصال</Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-10 h-10 text-amber-400 animate-spin" />
        <p className="font-bold text-slate-300">در حال بارگذاری داشبورد میزبان...</p>
      </div>
    );
  }

  if (!room || roomError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="card-panel max-w-sm w-full text-center space-y-4">
          <AlertTriangle className="w-12 h-12 text-rose-400 mx-auto" />
          <h2 className="text-xl font-extrabold">{roomError ?? 'اتاق پیدا نشد'}</h2>
          <button type="button" onClick={handleLogout} className="btn-touch w-full bg-amber-400 text-slate-950">
            ساخت اتاق جدید
          </button>
        </div>
      </div>
    );
  }

  const gameMeta = GAME_CATALOG[room.current_game];
  const isTurnGame = gameMeta.turnBased;

  return (
    <div className={`min-h-screen p-4 pb-12 mx-auto space-y-4 ${tvMode ? 'max-w-5xl' : 'max-w-4xl'}`}>
      {/* Top Bar */}
      <header className="card-panel flex flex-wrap items-center justify-between gap-3 py-3">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-amber-400 text-slate-950 px-4 py-1.5 text-center">
            <div className="text-[10px] font-bold">کد اتاق</div>
            <div className="text-2xl font-extrabold tracking-widest tabular-nums">{toPersianDigits(room.code)}</div>
          </div>
          <div>
            <div className="font-extrabold text-sm flex items-center gap-2">
              {gameMeta.emoji} {gameMeta.title}
            </div>
            <div className="text-xs text-slate-400">
              {toPersianDigits(players.length)} بازیکن | وضعیت: {room.status === 'LOBBY' ? 'لابی انتظار' : room.phase}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ConnectionPill status={connectionStatus} />
          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            title="صدای بمب"
            className="w-10 h-10 rounded-xl bg-surface-800 hover:bg-surface-700 flex items-center justify-center"
          >
            {soundEnabled ? <Volume2 className="w-5 h-5 text-emerald-300" /> : <VolumeX className="w-5 h-5 text-slate-400" />}
          </button>
          <button
            type="button"
            onClick={() => setTvMode((v) => !v)}
            className={`h-10 px-3 rounded-xl font-bold text-xs flex items-center gap-1.5 ${
              tvMode ? 'bg-indigo-500 text-white' : 'bg-surface-800 text-slate-200 hover:bg-surface-700'
            }`}
          >
            <Monitor className="w-4 h-4" />
            {tvMode ? 'خروج از حالت تلویزیون' : 'حالت تلویزیون'}
          </button>
          <button
            type="button"
            onClick={handleLogout}
            title="خروج میزبان"
            className="w-10 h-10 rounded-xl bg-surface-800 hover:bg-rose-500/20 flex items-center justify-center text-slate-300 hover:text-rose-300"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {hostError && (
        <div className="rounded-2xl bg-rose-500/20 border border-rose-400/50 p-3 text-sm font-bold text-rose-200 text-center">
          {hostError}
        </div>
      )}

      {/* TV / Live Preview Panel */}
      {room.status !== 'LOBBY' && (
        <div className={tvMode ? 'py-2' : ''}>
          {room.phase === 'PODIUM' ? (
            <PodiumView families={families} players={players} />
          ) : room.phase === 'LEADERBOARD' ? (
            <LeaderboardView families={families} players={players} />
          ) : (
            <div className="space-y-3">
              {room.current_game === 1 && <Game1Quiz room={room} offsetMs={offsetMs} isDisplayOnly />}
              {room.current_game === 2 && <Game2ClosestGuess room={room} offsetMs={offsetMs} isDisplayOnly />}
              {room.current_game === 3 && (
                <Game3Pantomime room={room} players={players} families={families} offsetMs={offsetMs} isDisplayOnly />
              )}
              {room.current_game === 4 && (
                <Game4Bomb room={room} players={players} families={families} offsetMs={offsetMs} isDisplayOnly />
              )}
              {room.current_game === 5 && (
                <Game5LuckyJoke room={room} players={players} families={families} isDisplayOnly />
              )}
              {room.current_game === 6 && (
                <Game6WhoInRoom room={room} players={players} families={families} offsetMs={offsetMs} isDisplayOnly />
              )}
              {room.current_game === 7 && (
                <Game7SpeedMath room={room} offsetMs={offsetMs} isDisplayOnly />
              )}
            </div>
          )}
        </div>
      )}

      {/* Submission Progress Bar */}
      {room.status === 'PLAYING' &&
        (room.phase === 'ACTIVE' || room.phase === 'VOTING') &&
        [1, 2, 5, 6, 7].includes(room.current_game) && (
          <div className="card-panel py-3 flex items-center justify-between gap-4">
            <span className="font-bold text-sm text-slate-300">تعداد پاسخ‌های ثبت‌شده:</span>
            <span className="text-xl font-extrabold text-emerald-300 tabular-nums">
              {toPersianDigits(submissions.length)} از {toPersianDigits(players.length)} نفر
            </span>
          </div>
        )}

      {/* Primary Host Controls */}
      <div className="card-panel space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-extrabold text-base text-amber-300">کنترل جریان بازی</h2>
          <span className="text-xs text-slate-400">کلید میزبان: {session.hostToken.slice(0, 8)}...</span>
        </div>

        {/* Turn Selector for Games 3, 4, 5 */}
        {isTurnGame && (
          <div className="rounded-2xl bg-surface-800 border border-white/10 p-3 flex flex-wrap items-center gap-2">
            <label className="text-xs font-bold text-slate-300 shrink-0">انتخاب نوبت بعدی:</label>
            <select
              value={selectedTurnPlayerId}
              onChange={(e) => setSelectedTurnPlayerId(e.target.value)}
              className="flex-1 min-w-[160px] h-11 rounded-xl bg-surface-900 border border-white/15 px-3 text-sm font-bold text-white"
            >
              {players.length === 0 ? (
                <option value="">هنوز بازیکنی وارد نشده</option>
              ) : (
                players.map((p) => {
                  const fam = families.find((f) => f.id === p.family_id);
                  return (
                    <option key={p.id} value={p.id}>
                      {p.name} ({fam?.name ?? '—'})
                    </option>
                  );
                })
              )}
            </select>
            <button
              type="button"
              onClick={handleRotateNextPlayer}
              className="h-11 px-3 rounded-xl bg-indigo-500/25 hover:bg-indigo-500/40 text-indigo-200 font-bold text-xs flex items-center gap-1.5"
            >
              <RefreshCw className="w-4 h-4" />
              نفر بعدی
            </button>
          </div>
        )}

        {/* Timer Selector for Timed Games (1, 2, 4, 6, 7) */}
        {[1, 2, 4, 6, 7].includes(room.current_game) && (
          <div className="rounded-2xl bg-surface-800 border border-white/10 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-300">زمان این مرحله (ثانیه):</label>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  dir="ltr"
                  min={5}
                  max={180}
                  value={gameDurations[room.current_game]}
                  onChange={(e) => {
                    const val = Math.max(5, Math.min(180, Number(e.target.value) || 5));
                    setGameDurations((prev) => ({ ...prev, [room.current_game]: val }));
                  }}
                  className="w-20 h-9 rounded-xl bg-surface-900 border border-white/15 px-2 text-center text-sm font-extrabold text-amber-300"
                />
                <span className="text-xs text-slate-400">ثانیه</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[7, 10, 15, 20, 25, 30].map((sec) => {
                const active = gameDurations[room.current_game] === sec;
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setGameDurations((prev) => ({ ...prev, [room.current_game]: sec }))}
                    className={`h-9 px-3 rounded-xl text-xs font-bold transition-colors ${
                      active
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-surface-900 text-slate-300 hover:bg-surface-700 border border-white/10'
                    }`}
                  >
                    {toPersianDigits(sec)} ثانیه
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {/* Start Round / Next Question */}
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              hostAdvance('start_round', {
                game: room.current_game,
                active_player_id: isTurnGame ? selectedTurnPlayerId : undefined,
                duration_sec: [1, 2, 4, 6, 7].includes(room.current_game)
                  ? gameDurations[room.current_game]
                  : undefined,
              })
            }
            className="btn-touch bg-emerald-500 hover:bg-emerald-400 text-slate-950"
          >
            <Play className="w-5 h-5" />
            شروع سوال / مرحله بعد
          </button>

          {/* Game 3 Specific: Success / Fail */}
          {room.current_game === 3 && room.phase === 'ACTIVE' && room.round_meta.step === 'ACTING' ? (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => finalizeRound({ result: 'success' })}
                className="btn-touch bg-emerald-600 hover:bg-emerald-500 border-2 border-emerald-300/60"
              >
                <CheckCircle2 className="w-5 h-5" />
                درست گفتند!
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => finalizeRound({ result: 'fail' })}
                className="btn-touch bg-rose-600 hover:bg-rose-500 border-2 border-rose-300/60"
              >
                <XCircle className="w-5 h-5" />
                وقت تمام / رد شد
              </button>
            </>
          ) : room.current_game === 3 && room.phase === 'ACTIVE' && room.round_meta.step === 'PICK_DIFFICULTY' ? (
            <button
              type="button"
              disabled
              className="btn-touch bg-surface-700 text-slate-300 text-sm"
            >
              منتظر انتخاب سختی توسط بازیگر...
            </button>
          ) : room.current_game === 4 && room.phase === 'ACTIVE' ? (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => finalizeRound({ result: 'success' })}
                className="btn-touch bg-emerald-600 hover:bg-emerald-500 border-2 border-emerald-300/60"
              >
                <CheckCircle2 className="w-5 h-5" />
                درست گفت! (+۲۰)
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => finalizeRound({ result: 'fail' })}
                className="btn-touch bg-rose-600 hover:bg-rose-500 border-2 border-rose-300/60"
              >
                <XCircle className="w-5 h-5" />
                نتونست / رد شد
              </button>
            </>
          ) : room.current_game === 5 && room.phase === 'ACTIVE' ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => hostAdvance('start_voting')}
              className="btn-touch bg-orange-500 hover:bg-orange-400 text-slate-950"
            >
              <Vote className="w-5 h-5" />
              شروع رأی‌گیری
            </button>
          ) : (
            <button
              type="button"
              disabled={busy || room.phase === 'REVEAL' || room.status === 'LOBBY'}
              onClick={() => finalizeRound()}
              className="btn-touch bg-sky-500 hover:bg-sky-400 text-slate-950"
            >
              <Eye className="w-5 h-5" />
              نمایش جواب و امتیاز
            </button>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={() => hostAdvance('show_leaderboard')}
            className="btn-touch bg-indigo-600 hover:bg-indigo-500"
          >
            <Trophy className="w-5 h-5" />
            جدول امتیازات
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => hostAdvance('show_podium')}
            className="btn-touch bg-amber-400 hover:bg-amber-300 text-slate-950"
          >
            <Crown className="w-5 h-5" />
            سکوی قهرمانی (پایان)
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => hostAdvance('reset_lobby')}
            className="btn-touch bg-surface-700 hover:bg-surface-800 text-sm"
          >
            <RotateCcw className="w-4 h-4" />
            بازگشت به لابی
          </button>
        </div>
      </div>

      {/* Game Selector */}
      {!tvMode && (
        <div className="card-panel space-y-3">
          <h2 className="font-extrabold text-base text-white">انتخاب بازی (۱ تا ۷)</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {GAME_LIST.map((g) => {
              const active = room.current_game === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  disabled={busy}
                  onClick={() => hostAdvance('select_game', { game: g.id as GameNumber })}
                  className={`min-h-[68px] rounded-2xl p-3 text-right border-2 transition-all ${
                    active
                      ? `bg-gradient-to-br ${g.accent} border-white/60 shadow-xl`
                      : 'bg-surface-800 border-white/10 hover:border-white/30'
                  }`}
                >
                  <div className="text-xl">{g.emoji}</div>
                  <div className="font-extrabold text-sm mt-1">
                    {toPersianDigits(g.order)}. {g.shortTitle}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Connected Players & Family Management */}
      {!tvMode && (
        <div className="card-panel space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-extrabold text-base flex items-center gap-2">
              <Users className="w-5 h-5 text-sky-400" />
              خانواده‌ها و بازیکنان ({toPersianDigits(players.length)} نفر)
            </h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={addRoomFamily}
                onChange={(e) => setAddRoomFamily(e.target.value)}
                placeholder="افزودن خانواده..."
                className="h-10 rounded-xl bg-surface-800 border border-white/15 px-3 text-sm text-white"
              />
              <button
                type="button"
                onClick={() => addRoomFamily.trim() && handleManageFamily('add', addRoomFamily.trim())}
                className="h-10 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-bold text-sm flex items-center gap-1"
              >
                <Plus className="w-4 h-4" />
                افزودن
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {playersByFamily.map(({ family, members }) => (
              <div key={family.id} className="rounded-2xl bg-surface-800/80 border border-white/10 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-extrabold text-sm">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: family.color }} />
                    <span>{family.name}</span>
                    <span className="text-xs text-slate-400">({toPersianDigits(members.length)})</span>
                  </div>
                  {members.length === 0 && (
                    <button
                      type="button"
                      onClick={() => handleManageFamily('remove', undefined, family.id)}
                      className="text-rose-400 hover:text-rose-300"
                      title="حذف خانواده"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                {members.length === 0 ? (
                  <p className="text-xs text-slate-500">هنوز کسی در این خانواده عضو نشده.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {members.map((m) => (
                      <span
                        key={m.id}
                        className="rounded-lg bg-surface-900 border border-white/10 px-2.5 py-1 text-xs font-bold"
                      >
                        {m.name} • {toPersianDigits(m.score)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
