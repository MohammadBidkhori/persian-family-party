import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, Users, Loader2, Sparkles, AlertTriangle } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  clearPlayerSession,
  loadPlayerSession,
  savePlayerSession,
} from '../lib/storage';
import { getGameCatalog, normalizeDigits } from '../lib/persian';
import { useI18n } from '../lib/i18n';
import { useServerTime } from '../hooks/useServerTime';
import { useRoomRealtime } from '../hooks/useRoomRealtime';
import type { Family, PlayerSession } from '../types/game';
import { ConnectionPill } from '../components/ConnectionPill';
import { FamilyBadge } from '../components/FamilyBadge';
import { LanguageToggle } from '../components/LanguageToggle';
import { LeaderboardView } from '../components/LeaderboardView';
import { PodiumView } from '../components/PodiumView';
import { Game1Quiz } from '../games/Game1Quiz';
import { Game2ClosestGuess } from '../games/Game2ClosestGuess';
import { Game3Pantomime } from '../games/Game3Pantomime';
import { Game4Bomb } from '../games/Game4Bomb';
import { Game5LuckyJoke } from '../games/Game5LuckyJoke';
import { Game6WhoInRoom } from '../games/Game6WhoInRoom';
import { Game7SpeedMath } from '../games/Game7SpeedMath';

export function PlayerPage() {
  const { lang, t, fmtNum } = useI18n();
  const [session, setSession] = useState<PlayerSession | null>(() => loadPlayerSession());
  const [codeInput, setCodeInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [selectedFamilyId, setSelectedFamilyId] = useState('');
  const [availableFamilies, setAvailableFamilies] = useState<Family[]>([]);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupDone, setLookupDone] = useState(false);
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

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

  const myPlayer = useMemo(
    () => players.find((p) => p.id === session?.playerId),
    [players, session]
  );

  const myFamily = useMemo(
    () => families.find((f) => f.id === (myPlayer?.family_id ?? session?.familyId)),
    [families, myPlayer, session]
  );

  const mySubmission = useMemo(
    () => submissions.find((s) => s.player_id === session?.playerId),
    [submissions, session]
  );

  useEffect(() => {
    const normalized = normalizeDigits(codeInput);
    if (normalized.length !== 4 || !/^\d{4}$/.test(normalized)) {
      setAvailableFamilies([]);
      setSelectedFamilyId('');
      setLookupDone(false);
      return;
    }

    if (!isSupabaseConfigured) return;

    let cancelled = false;
    setLookupLoading(true);
    setJoinError(null);

    supabase
      .rpc('get_room_by_code', { p_code: normalized })
      .then(({ data, error }) => {
        if (cancelled) return;
        setLookupLoading(false);
        setLookupDone(true);
        if (error || !data || !data.found) {
          setAvailableFamilies([]);
          setSelectedFamilyId('');
          setJoinError(t('اتاقی با این کد پیدا نشد.', 'No room found with this code.'));
          return;
        }
        const fams = (data.families as Family[]) ?? [];
        setAvailableFamilies(fams);
        if (fams.length > 0) {
          setSelectedFamilyId(fams[0].id);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [codeInput, t]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = normalizeDigits(codeInput);
    if (code.length !== 4) {
      setJoinError(t('کد اتاق باید ۴ رقمی باشد.', 'Room code must be 4 digits.'));
      return;
    }
    if (!nameInput.trim()) {
      setJoinError(t('لطفاً نام خود را وارد کنید.', 'Please enter your name.'));
      return;
    }
    if (!selectedFamilyId) {
      setJoinError(t('لطفاً خانواده‌ی خود را انتخاب کنید.', 'Please pick your family.'));
      return;
    }

    setJoining(true);
    setJoinError(null);
    try {
      const { data, error } = await supabase.rpc('join_room', {
        p_code: code,
        p_player_name: nameInput.trim(),
        p_family_id: selectedFamilyId,
      });

      if (error || !data) {
        setJoinError(error?.message ?? t('خطا در ورود به اتاق', 'Failed to join room'));
        return;
      }

      const nextSession: PlayerSession = {
        roomId: data.room_id,
        roomCode: data.room_code,
        playerId: data.player_id,
        playerToken: data.player_token,
        playerName: data.player_name,
        familyId: data.family_id,
        familyName: data.family_name,
      };
      savePlayerSession(nextSession);
      setSession(nextSession);
    } finally {
      setJoining(false);
    }
  };

  const handleLeave = () => {
    clearPlayerSession();
    setSession(null);
    setActionError(null);
  };

  const handlePlayerAction = useCallback(
    async (action: string, payload: Record<string, unknown>) => {
      if (!session) return;
      setActionError(null);
      const { error } = await supabase.rpc('submit_action', {
        p_room_id: session.roomId,
        p_player_id: session.playerId,
        p_player_token: session.playerToken,
        p_action: action,
        p_payload: payload,
      });
      if (error) {
        setActionError(error.message);
        return;
      }
      await refresh();
      if (action === 'pantomime_pick_difficulty' || action === 'joke_select') {
        await broadcastStateChange(action);
      }
    },
    [session, refresh, broadcastStateChange]
  );

  const handleSubmit = useCallback(
    async (payload: Record<string, unknown>) => {
      await handlePlayerAction('submit', payload);
    },
    [handlePlayerAction]
  );

  if (!isSupabaseConfigured) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="card-panel max-w-md w-full space-y-3 text-center">
          <AlertTriangle className="w-12 h-12 text-amber-400 mx-auto" />
          <h1 className="text-xl font-extrabold">
            {t('تنظیمات Supabase وارد نشده است', 'Supabase is not configured')}
          </h1>
          <p className="text-sm text-slate-300 leading-7">
            {t(
              'لطفاً فایل .env را بر اساس .env.example بسازید و مقادیر VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY را قرار دهید.',
              'Create a .env file from .env.example and set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
            )}
          </p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen flex flex-col justify-between p-4 max-w-md mx-auto">
        <div className="pt-4 space-y-5">
          <div className="flex justify-end">
            <LanguageToggle />
          </div>

          <div className="text-center space-y-2">
            <div className="text-5xl">🎉</div>
            <h1 className="text-3xl font-extrabold text-white">{t('دورهمی فامیلی', 'Family Party')}</h1>
            <p className="text-sm text-slate-300">
              {t('کد اتاق ۴ رقمی رو از میزبان بگیر و وارد بازی شو!', 'Get the 4-digit room code from the host to join!')}
            </p>
          </div>

          <form onSubmit={handleJoin} className="card-panel space-y-4">
            <div className="space-y-1.5">
              <label className="block text-sm font-bold text-slate-300">
                {t('کد اتاق (۴ رقمی)', 'Room Code (4 digits)')}
              </label>
              <input
                type="text"
                inputMode="numeric"
                dir="ltr"
                maxLength={4}
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="1234"
                className="input-touch text-center text-3xl font-extrabold tracking-[0.4em]"
                autoComplete="off"
              />
              {lookupLoading && (
                <div className="flex items-center gap-2 text-xs text-amber-300 pt-1">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  {t('در حال بررسی کد اتاق...', 'Checking room code...')}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-bold text-slate-300">{t('نام شما', 'Your Name')}</label>
              <input
                type="text"
                maxLength={24}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder={t('مثلاً علی یا خاله مریم', 'e.g. Alex or Aunt Sara')}
                className="input-touch"
                autoComplete="off"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-bold text-slate-300">{t('انتخاب خانواده', 'Select Family')}</label>
              <select
                value={selectedFamilyId}
                onChange={(e) => setSelectedFamilyId(e.target.value)}
                disabled={availableFamilies.length === 0}
                className="input-touch"
              >
                {availableFamilies.length === 0 ? (
                  <option value="">
                    {lookupDone
                      ? t('اتاقی پیدا نشد', 'No room found')
                      : t('ابتدا کد اتاق ۴ رقمی را وارد کنید', 'Enter a 4-digit room code first')}
                  </option>
                ) : (
                  availableFamilies.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            {joinError && (
              <div className="rounded-2xl bg-rose-500/20 border border-rose-400/40 p-3 text-sm font-bold text-rose-200 text-center">
                {joinError}
              </div>
            )}

            <button
              type="submit"
              disabled={joining || availableFamilies.length === 0}
              className="btn-touch w-full bg-amber-400 hover:bg-amber-300 text-slate-950 text-xl"
            >
              {joining ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  {t('در حال ورود...', 'Joining...')}
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  {t('ورود به بازی', 'Join Game')}
                </>
              )}
            </button>
          </form>
        </div>

        <footer className="py-5 flex items-center justify-center gap-4 text-xs text-slate-400">
          <Link to="/host" className="hover:text-amber-300 transition-colors">
            {t('پنل میزبان', 'Host Panel')}
          </Link>
          <span>•</span>
          <Link to="/test-connection" className="hover:text-amber-300 transition-colors">
            {t('تست اتصال', 'Connection Test')}
          </Link>
          <span>•</span>
          <Link to="/admin" className="hover:text-amber-300 transition-colors">
            {t('مدیریت سوالات', 'Admin')}
          </Link>
        </footer>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 p-4">
        <Loader2 className="w-10 h-10 text-amber-400 animate-spin" />
        <p className="font-bold text-slate-300">{t('در حال اتصال به اتاق بازی...', 'Connecting to game room...')}</p>
      </div>
    );
  }

  if (!room || roomError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="card-panel max-w-sm w-full text-center space-y-4">
          <AlertTriangle className="w-12 h-12 text-rose-400 mx-auto" />
          <h2 className="text-xl font-extrabold">{roomError ?? t('اتاق پیدا نشد', 'Room not found')}</h2>
          <button
            type="button"
            onClick={handleLeave}
            className="btn-touch w-full bg-amber-400 text-slate-950"
          >
            {t('ورود به اتاق جدید', 'Join Another Room')}
          </button>
        </div>
      </div>
    );
  }

  const gameMeta = getGameCatalog(lang)[room.current_game];

  return (
    <div className="min-h-screen max-w-lg mx-auto p-4 pb-10 flex flex-col gap-4">
      <header className="flex items-center justify-between gap-2 bg-surface-900/90 border border-white/10 rounded-2xl px-3 py-2.5">
        <div className="min-w-0 flex flex-col gap-0.5">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-sm truncate">{myPlayer?.name ?? session.playerName}</span>
            <span className="text-xs font-extrabold text-amber-300 bg-amber-400/15 px-2 py-0.5 rounded-full tabular-nums">
              {fmtNum(myPlayer?.score ?? 0)} {t('امتیاز', 'pts')}
            </span>
          </div>
          {myFamily && <FamilyBadge name={myFamily.name} color={myFamily.color} size="sm" />}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <LanguageToggle />
          <ConnectionPill status={connectionStatus} />
          <button
            type="button"
            onClick={handleLeave}
            title={t('خروج از اتاق', 'Leave Room')}
            className="w-9 h-9 rounded-xl bg-surface-800 hover:bg-rose-500/20 flex items-center justify-center text-slate-300 hover:text-rose-300"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {actionError && (
        <div className="rounded-2xl bg-rose-500/20 border border-rose-400/50 p-3 text-sm font-bold text-rose-200 text-center">
          {actionError}
        </div>
      )}

      {room.status === 'LOBBY' ? (
        <div className="space-y-4 animate-pop-in">
          <div className="card-panel text-center space-y-3 py-8">
            <div className="text-5xl">🛋️</div>
            <h2 className="text-2xl font-extrabold text-white">{t('وارد دورهمی شدی!', "You're in!")}</h2>
            <p className="text-sm text-slate-300">
              {t('کد اتاق:', 'Room Code:')}{' '}
              <span className="font-extrabold text-amber-300 tracking-widest">{fmtNum(room.code)}</span>
            </p>
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/20 border border-indigo-400/40 px-4 py-2 font-bold text-indigo-200">
              <Users className="w-4 h-4" />
              <span>
                {t(
                  `${fmtNum(players.length)} نفر تا الان وارد شدند`,
                  `${fmtNum(players.length)} guests joined`
                )}
              </span>
            </div>
            <p className="text-xs text-slate-400 pt-2">
              {t('منتظر بمون تا میزبان بازی رو شروع کنه...', 'Waiting for the host to start the game...')}
            </p>
          </div>

          <div className="card-panel space-y-2.5">
            <div className="font-bold text-sm text-slate-300">{t('مهمانان حاضر در اتاق', 'Players in Room')}</div>
            <div className="flex flex-wrap gap-2">
              {players.map((p) => {
                const fam = families.find((f) => f.id === p.family_id);
                return (
                  <span
                    key={p.id}
                    className="inline-flex items-center gap-1.5 rounded-full bg-surface-800 border border-white/10 px-3 py-1.5 text-sm font-bold"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: fam?.color ?? '#3B82F6' }}
                    />
                    {p.name}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      ) : room.phase === 'PODIUM' ? (
        <PodiumView families={families} players={players} />
      ) : room.phase === 'LEADERBOARD' ? (
        <LeaderboardView families={families} players={players} highlightPlayerId={session.playerId} />
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-slate-400 px-1">
            <span>
              {gameMeta.emoji} {t('بازی', 'Game')} {fmtNum(gameMeta.order)}: {gameMeta.shortTitle}
            </span>
            <span>{t('دور', 'Round')} {fmtNum(room.round_number)}</span>
          </div>

          {room.current_game === 1 && (
            <Game1Quiz room={room} mySubmission={mySubmission} offsetMs={offsetMs} onSubmit={handleSubmit} />
          )}
          {room.current_game === 2 && (
            <Game2ClosestGuess room={room} mySubmission={mySubmission} offsetMs={offsetMs} onSubmit={handleSubmit} />
          )}
          {room.current_game === 3 && (
            <Game3Pantomime
              room={room}
              players={players}
              families={families}
              myPlayer={myPlayer}
              offsetMs={offsetMs}
              onAction={handlePlayerAction}
            />
          )}
          {room.current_game === 4 && (
            <Game4Bomb
              room={room}
              players={players}
              families={families}
              myPlayer={myPlayer}
              mySubmission={mySubmission}
              offsetMs={offsetMs}
              onSubmit={handleSubmit}
            />
          )}
          {room.current_game === 5 && (
            <Game5LuckyJoke
              room={room}
              players={players}
              families={families}
              myPlayer={myPlayer}
              mySubmission={mySubmission}
              onAction={handlePlayerAction}
              onSubmit={handleSubmit}
            />
          )}
          {room.current_game === 6 && (
            <Game6WhoInRoom
              room={room}
              players={players}
              families={families}
              mySubmission={mySubmission}
              offsetMs={offsetMs}
              onSubmit={handleSubmit}
            />
          )}
          {room.current_game === 7 && (
            <Game7SpeedMath
              room={room}
              myPlayer={myPlayer}
              mySubmission={mySubmission}
              offsetMs={offsetMs}
              onSubmit={handleSubmit}
            />
          )}
        </div>
      )}
    </div>
  );
}
