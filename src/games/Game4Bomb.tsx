import { useState } from 'react';
import { Bomb, CheckCircle2 } from 'lucide-react';
import type { Family, Player, Room, Submission } from '../types/game';
import { toPersianDigits } from '../lib/persian';
import { TimerBar } from '../components/TimerBar';
import { FamilyBadge } from '../components/FamilyBadge';

interface Game4BombProps {
  room: Room;
  players: Player[];
  families: Family[];
  myPlayer?: Player;
  mySubmission?: Submission;
  offsetMs: number;
  isDisplayOnly?: boolean;
  onSubmit?: (payload: Record<string, unknown>) => Promise<void>;
}

export function Game4Bomb({
  room,
  players,
  families,
  myPlayer,
  mySubmission,
  offsetMs,
  isDisplayOnly = false,
  onSubmit,
}: Game4BombProps) {
  const [submitting, setSubmitting] = useState(false);
  const meta = room.round_meta;
  const activePlayer = players.find((p) => p.id === room.active_player_id);
  const activeFamily = families.find((f) => f.id === room.active_family_id);
  const isActivePlayer = Boolean(myPlayer && myPlayer.id === room.active_player_id);

  const handleVote = async (vote: 'yes' | 'no') => {
    if (isDisplayOnly || mySubmission || submitting || !onSubmit || isActivePlayer) return;
    setSubmitting(true);
    try {
      await onSubmit({ vote });
    } finally {
      setSubmitting(false);
    }
  };

  if (room.phase === 'INTRO') {
    return (
      <div className="card-panel text-center space-y-3 animate-pop-in">
        <div className="text-5xl">💣</div>
        <h2 className="text-2xl font-extrabold text-orange-300">اسم فامیل</h2>
        <p className="text-slate-300 text-sm leading-7">
          فقط ۱۰ ثانیه فرصت داری با صدای بلند اسم‌ها رو بگی!
          <br />
          اگر بیش از ۵۰٪ جمع تأیید کنند <span className="text-amber-300 font-bold">+۲۰ امتیاز</span> می‌گیری.
        </p>
      </div>
    );
  }

  if (room.phase === 'REVEAL') {
    const total = meta.total_votes ?? 0;
    const yes = meta.yes_votes ?? 0;
    const no = meta.no_votes ?? 0;
    const yesPct = total > 0 ? Math.round((yes / total) * 100) : 0;
    const noPct = total > 0 ? 100 - yesPct : 0;
    const passed = Boolean(meta.passed);

    return (
      <div className="card-panel text-center space-y-4 animate-pop-in">
        <div className="text-5xl">{passed ? '🎉' : '💥'}</div>
        <h3 className={`text-2xl font-extrabold ${passed ? 'text-emerald-300' : 'text-rose-400'}`}>
          {passed
            ? `قبول شد! +۲۰ امتیاز برای ${activePlayer?.name ?? ''}`
            : `بمب ترکید! امتیازی ثبت نشد`}
        </h3>
        <div className="space-y-2 text-sm font-bold">
          <div className="flex justify-between">
            <span className="text-emerald-300">✅ قبول بود ({toPersianDigits(yes)} رأی)</span>
            <span className="text-emerald-300">{toPersianDigits(yesPct)}٪</span>
          </div>
          <div className="w-full h-4 rounded-full bg-surface-800 overflow-hidden flex">
            <div className="bg-emerald-500 h-full transition-all duration-500" style={{ width: `${yesPct}%` }} />
            <div className="bg-rose-500 h-full transition-all duration-500" style={{ width: `${noPct}%` }} />
          </div>
          <div className="flex justify-between">
            <span className="text-rose-300">❌ نتونست ({toPersianDigits(no)} رأی)</span>
            <span className="text-rose-300">{toPersianDigits(noPct)}٪</span>
          </div>
        </div>
      </div>
    );
  }

  const durationSec = meta.duration_sec ?? 10;
  const promptText = `توی ${toPersianDigits(durationSec)} ثانیه ${toPersianDigits(meta.required_count ?? 3)} تا ${meta.category ?? ''} با حرف «${
    meta.letter ?? ''
  }» بگو!`;

  if (room.phase === 'VOTING') {
    return (
      <div className="space-y-4 animate-pop-in">
        <div className="card-panel text-center space-y-2">
          <div className="text-sm text-amber-300 font-bold">زمان رأی‌گیری</div>
          <h3 className="text-xl font-extrabold">{promptText}</h3>
          <p className="text-sm text-slate-300">آیا {activePlayer?.name ?? 'بازیکن'} تونست درست بگه؟</p>
        </div>

        {isDisplayOnly ? (
          <div className="card-panel text-center font-bold text-slate-300 py-6">
            مهمانان در حال رأی دادن هستند...
          </div>
        ) : isActivePlayer ? (
          <div className="card-panel text-center space-y-2 py-8">
            <div className="text-4xl">🤞</div>
            <div className="text-xl font-extrabold">جمع در حال رأی‌گیری برای عملکرد توئه!</div>
          </div>
        ) : mySubmission ? (
          <div className="card-panel text-center space-y-2 border-emerald-400/40 bg-emerald-500/10">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
            <div className="text-xl font-extrabold text-emerald-300">رأیت ثبت شد!</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleVote('yes')}
              className="btn-touch min-h-[78px] text-2xl bg-emerald-600 hover:bg-emerald-500 border-2 border-emerald-300/60"
            >
              ✅ قبول بود
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleVote('no')}
              className="btn-touch min-h-[78px] text-2xl bg-rose-600 hover:bg-rose-500 border-2 border-rose-300/60"
            >
              ❌ نتونست / تقلب کرد
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-pop-in">
      <div className="card-panel text-center space-y-4 border-2 border-orange-500/60 bg-gradient-to-b from-orange-500/20 to-surface-900">
        <div className="flex items-center justify-center gap-2 flex-wrap">
          <span className="font-bold text-slate-300">نوبت:</span>
          <span className="text-xl font-extrabold text-white">{activePlayer?.name ?? '—'}</span>
          {activeFamily && <FamilyBadge name={activeFamily.name} color={activeFamily.color} size="sm" />}
        </div>

        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-orange-500/25 border-2 border-orange-400 animate-bomb-pulse mx-auto">
          <Bomb className="w-10 h-10 text-orange-300" />
        </div>

        <h3 className={`font-extrabold leading-relaxed ${isDisplayOnly ? 'text-3xl' : 'text-2xl'}`}>
          {promptText}
        </h3>

        <div className="inline-flex items-center justify-center px-6 py-2 rounded-2xl bg-surface-800 border border-white/15 text-4xl font-extrabold text-amber-300">
          {meta.letter}
        </div>

        <TimerBar timerEndsAt={room.timer_ends_at} durationSec={durationSec} offsetMs={offsetMs} size="large" />
      </div>
    </div>
  );
}
