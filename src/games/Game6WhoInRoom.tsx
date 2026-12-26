import { useMemo, useState } from 'react';
import { CheckCircle2, Search, Crown } from 'lucide-react';
import type { Family, Player, Room, Submission } from '../types/game';
import { useI18n } from '../lib/i18n';
import { TimerBar } from '../components/TimerBar';
import { FamilyBadge } from '../components/FamilyBadge';

interface Game6WhoInRoomProps {
  room: Room;
  players: Player[];
  families: Family[];
  mySubmission?: Submission;
  offsetMs: number;
  isDisplayOnly?: boolean;
  onSubmit?: (payload: Record<string, unknown>) => Promise<void>;
}

export function Game6WhoInRoom({
  room,
  players,
  families,
  mySubmission,
  offsetMs,
  isDisplayOnly = false,
  onSubmit,
}: Game6WhoInRoomProps) {
  const { t, fmtNum } = useI18n();
  const [search, setSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const meta = room.round_meta;
  const durationSec = meta.duration_sec ?? 25;
  const famMap = useMemo(() => new Map(families.map((f) => [f.id, f])), [families]);

  const filteredPlayers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return players;
    return players.filter((p) => p.name.toLowerCase().includes(q));
  }, [players, search]);

  const handleVote = async (targetId: string) => {
    if (isDisplayOnly || mySubmission || submitting || !onSubmit) return;
    setSubmitting(true);
    try {
      await onSubmit({ target_player_id: targetId });
    } finally {
      setSubmitting(false);
    }
  };

  if (room.phase === 'INTRO') {
    return (
      <div className="card-panel text-center space-y-3 animate-pop-in">
        <div className="text-5xl">👀</div>
        <h2 className="text-2xl font-extrabold text-pink-300">{t('کی توی این جمع...؟', 'Who in This Room...?')}</h2>
        <p className="text-slate-300 text-sm leading-7">
          {t('بخش فینال! اسم کسی که بهش فکر می‌کنی رو انتخاب کن.', 'Finale! Tap the guest who fits best.')}
          <br />
          {t(
            'هر کسی که با اکثریت هم‌نظر باشه +۱۵ امتیاز می‌گیره!',
            'Everyone who matches the majority wins +15 points!'
          )}
        </p>
      </div>
    );
  }

  if (room.phase === 'REVEAL') {
    const winners = meta.winners ?? [];
    const myWon = (mySubmission?.points_awarded ?? 0) > 0;
    return (
      <div className="space-y-4 animate-pop-in">
        <div className="card-panel text-center space-y-3 border-pink-400/50 bg-gradient-to-b from-pink-500/20 to-surface-900">
          <Crown className="w-12 h-12 text-amber-300 mx-auto" />
          <p className="text-sm text-slate-300 font-bold">{meta.question}</p>
          <div className="space-y-2 pt-2">
            {winners.length === 0 ? (
              <div className="text-slate-400">{t('رأیی ثبت نشده است.', 'No votes submitted.')}</div>
            ) : (
              winners.map((w) => (
                <div key={w.player_id} className="rounded-2xl bg-surface-800 border border-amber-400/40 p-4">
                  <div className="text-3xl font-extrabold text-amber-300">{w.name}</div>
                  <div className="text-sm text-slate-300 font-bold mt-1">
                    {t(`با ${fmtNum(w.votes)} رأی`, `${fmtNum(w.votes)} votes`)}
                  </div>
                </div>
              ))
            )}
          </div>
          {!isDisplayOnly && mySubmission && (
            <div
              className={`rounded-2xl p-3 font-bold text-sm ${
                myWon
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                  : 'bg-surface-800 text-slate-300'
              }`}
            >
              {myWon
                ? t('هم‌نظر اکثریت بودی! +۱۵ امتیاز گرفتی 🎉', 'Matched the majority! +15 pts 🎉')
                : t('نظرت با اکثریت فرق داشت!', 'Different from the majority!')}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-pop-in">
      <div className="card-panel space-y-4">
        <span className="inline-flex rounded-full bg-pink-500/20 border border-pink-400/40 px-3 py-1 text-xs font-bold text-pink-200">
          {t('فینال دورهمی', 'Party Finale')}
        </span>
        <h3 className={`font-extrabold leading-relaxed ${isDisplayOnly ? 'text-2xl md:text-3xl' : 'text-xl'}`}>
          {meta.question}
        </h3>
        <TimerBar timerEndsAt={room.timer_ends_at} durationSec={durationSec} offsetMs={offsetMs} size={isDisplayOnly ? 'large' : 'normal'} />
      </div>

      {isDisplayOnly ? (
        <div className="card-panel text-center font-bold text-slate-300 py-6">
          {t('همه در حال انتخاب یکی از مهمانان هستند...', 'Everyone is picking a guest...')}
        </div>
      ) : mySubmission ? (
        <div className="card-panel text-center space-y-2 border-emerald-400/40 bg-emerald-500/10">
          <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
          <div className="text-xl font-extrabold text-emerald-300">{t('رأیت ثبت شد!', 'Vote submitted!')}</div>
          <p className="text-sm text-slate-300">{t('منتظر اعلام نتیجه‌ی فینال باش...', 'Waiting for the finale reveal...')}</p>
        </div>
      ) : (
        <div className="card-panel space-y-3">
          {players.length > 8 && (
            <div className="relative">
              <Search className="w-5 h-5 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('جستجوی نام مهمان...', 'Search guest name...')}
                className="input-touch ps-11 text-base"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto px-1">
            {filteredPlayers.map((p) => {
              const fam = famMap.get(p.family_id);
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleVote(p.id)}
                  className="min-h-[64px] rounded-2xl bg-surface-800 hover:bg-pink-500/20 border-2 border-white/10 hover:border-pink-400 p-3 flex flex-col items-center justify-center gap-1 transition-transform active:scale-95"
                >
                  <span className="font-extrabold text-base truncate max-w-full">{p.name}</span>
                  {fam && <FamilyBadge name={fam.name} color={fam.color} size="sm" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
