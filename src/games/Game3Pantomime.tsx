import { useState } from 'react';
import { VolumeX, CheckCircle2, XCircle, Theater } from 'lucide-react';
import type { Difficulty, Family, Player, Room } from '../types/game';
import { DIFFICULTY_LABELS, toPersianDigits } from '../lib/persian';
import { TimerBar } from '../components/TimerBar';
import { FamilyBadge } from '../components/FamilyBadge';

interface Game3PantomimeProps {
  room: Room;
  players: Player[];
  families: Family[];
  myPlayer?: Player;
  offsetMs: number;
  isDisplayOnly?: boolean;
  onAction?: (action: string, payload: Record<string, unknown>) => Promise<void>;
}

export function Game3Pantomime({
  room,
  players,
  families,
  myPlayer,
  offsetMs,
  isDisplayOnly = false,
  onAction,
}: Game3PantomimeProps) {
  const [submitting, setSubmitting] = useState(false);
  const meta = room.round_meta;
  const activePlayer = players.find((p) => p.id === room.active_player_id);
  const activeFamily = families.find((f) => f.id === room.active_family_id);

  const isActor = Boolean(myPlayer && myPlayer.id === room.active_player_id);
  const isActorFamily = Boolean(myPlayer && myPlayer.family_id === room.active_family_id && !isActor);

  const pickDifficulty = async (difficulty: Difficulty) => {
    if (submitting || !onAction) return;
    setSubmitting(true);
    try {
      await onAction('pantomime_pick_difficulty', { difficulty });
    } finally {
      setSubmitting(false);
    }
  };

  if (room.phase === 'INTRO') {
    return (
      <div className="card-panel text-center space-y-3 animate-pop-in">
        <div className="text-5xl">🎭</div>
        <h2 className="text-2xl font-extrabold text-fuchsia-300">پانتومیم هوشمند</h2>
        <p className="text-slate-300 text-sm leading-7">
          بازیگر سطح سختی (۱۰، ۲۰ یا ۳۰ امتیاز) رو انتخاب می‌کنه.
          <br />
          خانواده‌ی بازیگر کلمه رو نمی‌بینند و بقیه‌ی جمع باید ساکت بمونند!
          <br />
          تأیید درست یا غلط بودن حدس فقط با میزبان است (بدون رأی‌گیری).
        </p>
      </div>
    );
  }

  if (room.phase === 'REVEAL') {
    const isSuccess = meta.result === 'success';
    return (
      <div className="card-panel text-center space-y-4 animate-pop-in">
        {isSuccess ? (
          <CheckCircle2 className="w-16 h-16 text-emerald-400 mx-auto" />
        ) : (
          <XCircle className="w-16 h-16 text-rose-400 mx-auto" />
        )}
        <div className="text-sm font-bold text-slate-400">کلمه‌ی پانتومیم</div>
        <div className="text-3xl font-extrabold text-white">{meta.word ?? '—'}</div>
        <div
          className={`rounded-2xl p-4 font-bold ${
            isSuccess
              ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300'
              : 'bg-rose-500/20 border border-rose-400/50 text-rose-300'
          }`}
        >
          {isSuccess
            ? `آفرین! ${activeFamily?.name ?? 'خانواده'} درست حدس زد! (+${toPersianDigits(
                meta.awarded_family_points
              )} به کل خانواده و +${toPersianDigits(meta.awarded_actor_bonus)} جایزه بازیگر)`
            : 'وقت تمام شد یا رد شد! امتیازی ثبت نشد.'}
        </div>
      </div>
    );
  }

  // Step 1: Picking Difficulty
  if (meta.step === 'PICK_DIFFICULTY') {
    if (isActor && !isDisplayOnly) {
      return (
        <div className="space-y-4 animate-pop-in">
          <div className="card-panel text-center space-y-2 border-fuchsia-400/50">
            <Theater className="w-10 h-10 text-fuchsia-300 mx-auto" />
            <h3 className="text-2xl font-extrabold">نوبت اجرای توئه!</h3>
            <p className="text-sm text-slate-300">سختی کلمه‌ای که می‌خوای اجرا کنی رو انتخاب کن:</p>
          </div>
          <div className="space-y-3">
            {(['easy', 'medium', 'hard'] as Difficulty[]).map((diff) => {
              const cfg = DIFFICULTY_LABELS[diff];
              return (
                <button
                  key={diff}
                  type="button"
                  disabled={submitting}
                  onClick={() => pickDifficulty(diff)}
                  className={`btn-touch w-full min-h-[72px] text-xl justify-between text-slate-950 ${cfg.color}`}
                >
                  <span>{cfg.label}</span>
                  <span className="rounded-xl bg-black/20 px-3 py-1 text-white text-base">
                    {toPersianDigits(cfg.points)} امتیاز
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    return (
      <div className="card-panel text-center space-y-3 animate-pop-in">
        <div className="text-5xl">🎭</div>
        <h3 className="text-xl font-extrabold">
          {activePlayer?.name ?? 'بازیکن'} در حال انتخاب سختی کلمه است...
        </h3>
        {activeFamily && (
          <div className="flex justify-center">
            <FamilyBadge name={activeFamily.name} color={activeFamily.color} size="md" />
          </div>
        )}
      </div>
    );
  }

  // Step 2: ACTING (90 seconds countdown)
  const diffCfg = DIFFICULTY_LABELS[meta.difficulty ?? 'easy'];

  return (
    <div className="space-y-4 animate-pop-in">
      <div className="card-panel space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-300">بازیگر:</span>
            <span className="font-extrabold text-white">{activePlayer?.name ?? '—'}</span>
          </div>
          {activeFamily && <FamilyBadge name={activeFamily.name} color={activeFamily.color} size="sm" />}
        </div>
        <TimerBar timerEndsAt={room.timer_ends_at} durationSec={90} offsetMs={offsetMs} size={isDisplayOnly ? 'large' : 'normal'} />
      </div>

      {isDisplayOnly ? (
        <div className="card-panel text-center space-y-3 py-8 border-fuchsia-400/40">
          <div className="text-lg font-bold text-fuchsia-300">
            پانتومیم در حال اجرا ({diffCfg.label} - {toPersianDigits(diffCfg.points)} امتیاز)
          </div>
          <p className="text-2xl font-extrabold text-white">
            {activeFamily?.name ?? 'خانواده'} با صدای بلند حدس بزنید!
          </p>
          <p className="text-sm text-rose-300 font-bold">کلمه فقط روی گوشی بازیگر و خانواده‌های دیگر نمایش داده می‌شود.</p>
        </div>
      ) : isActor ? (
        <div className="card-panel text-center space-y-3 border-2 border-fuchsia-400 bg-fuchsia-500/15 py-8">
          <div className="text-sm font-bold text-fuchsia-200">
            کلمه‌ی تو ({diffCfg.label} - {toPersianDigits(diffCfg.points)} امتیاز):
          </div>
          <div className="text-4xl font-extrabold text-white leading-snug">{meta.word}</div>
          <p className="text-sm text-slate-300">بدون صحبت کردن اجراش کن!</p>
        </div>
      ) : isActorFamily ? (
        <div className="card-panel text-center space-y-3 border-2 border-amber-400 bg-amber-500/15 py-10">
          <div className="text-5xl">🗣️</div>
          <div className="text-2xl font-extrabold text-amber-300">نوبت خانواده‌ی شماست!</div>
          <p className="text-lg font-bold text-white leading-relaxed">
            کلمه برای شما پنهان است. با صدای بلند حدس بزنید!
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="rounded-2xl bg-rose-600 border-2 border-rose-300 p-4 text-center flex items-center justify-center gap-2 font-extrabold text-xl shadow-xl">
            <VolumeX className="w-7 h-7 shrink-0" />
            <span>ساکت! لو ندید 🤫</span>
          </div>
          <div className="card-panel text-center space-y-2 py-8">
            <div className="text-sm font-bold text-slate-400">کلمه‌ی پانتومیم:</div>
            <div className="text-3xl font-extrabold text-white">{meta.word}</div>
            <div className="text-xs text-slate-400">
              سطح {diffCfg.label} ({toPersianDigits(diffCfg.points)} امتیاز)
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
