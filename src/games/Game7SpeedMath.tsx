import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Zap, XCircle } from 'lucide-react';
import type { Player, Room, Submission } from '../types/game';
import { normalizeDigits, toPersianDigits } from '../lib/persian';
import { TimerBar } from '../components/TimerBar';

interface Game7SpeedMathProps {
  room: Room;
  myPlayer?: Player;
  mySubmission?: Submission;
  offsetMs: number;
  isDisplayOnly?: boolean;
  onSubmit?: (payload: Record<string, unknown>) => Promise<void>;
}

const OP_LABELS: Record<string, string> = {
  add: 'جمع سریع',
  sub: 'تفریق سریع',
  mul: 'ضرب سریع',
};

export function Game7SpeedMath({
  room,
  myPlayer,
  mySubmission,
  offsetMs,
  isDisplayOnly = false,
  onSubmit,
}: Game7SpeedMathProps) {
  const [value, setValue] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const meta = room.round_meta;
  const durationSec = meta.duration_sec ?? 15;
  const myProblem = myPlayer ? meta.problems?.[myPlayer.id] : undefined;

  useEffect(() => {
    setValue('');
    setLocalError(null);
    if (!isDisplayOnly && room.phase === 'ACTIVE' && !mySubmission) {
      window.setTimeout(() => {
        inputRef.current?.focus();
      }, 80);
    }
  }, [room.round_meta.round_key, room.phase, isDisplayOnly, mySubmission]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDisplayOnly || mySubmission || submitting || !onSubmit) return;
    const normalized = normalizeDigits(value).replace(/,/g, '');
    if (!normalized || !/^-?\d+$/.test(normalized)) {
      setLocalError('لطفاً فقط عدد صحیح وارد کنید');
      return;
    }
    setLocalError(null);
    setSubmitting(true);
    try {
      await onSubmit({ answer: Number(normalized) });
    } finally {
      setSubmitting(false);
    }
  };

  if (room.phase === 'INTRO') {
    return (
      <div className="card-panel text-center space-y-3 animate-pop-in">
        <div className="text-5xl">⚡</div>
        <h2 className="text-2xl font-extrabold text-cyan-300">ریاضی سرعتی (۱۵ ثانیه)</h2>
        <p className="text-slate-300 text-sm leading-7">
          برای هر بازیکن یک مسئله‌ی <strong>متفاوت</strong> (جمع دورقمی، تفریق یا ضرب ساده) میاد!
          <br />
          فقط <span className="font-bold text-amber-300">۱۵ ثانیه</span> فرصت داری! جواب درست ۱۰ امتیاز + تا ۵ امتیاز سرعت!
        </p>
      </div>
    );
  }

  if (room.phase === 'REVEAL') {
    const scorers = meta.speed_math_scorers ?? [];
    const correctCount = meta.correct_count ?? 0;
    const totalSubmitted = meta.total_submitted ?? 0;
    const iGotRight = (mySubmission?.points_awarded ?? 0) > 0;

    return (
      <div className="space-y-4 animate-pop-in">
        {!isDisplayOnly && myProblem && (
          <div
            className={`card-panel text-center space-y-2 border-2 ${
              iGotRight ? 'border-emerald-400/60 bg-emerald-500/15' : 'border-rose-400/50 bg-rose-500/10'
            }`}
          >
            {iGotRight ? (
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
            ) : (
              <XCircle className="w-12 h-12 text-rose-400 mx-auto" />
            )}
            <div dir="ltr" className="text-2xl font-extrabold text-white tabular-nums">
              {toPersianDigits(myProblem.expr)} = {toPersianDigits(myProblem.answer)}
            </div>
            {mySubmission ? (
              <div className="text-sm font-bold text-slate-200">
                جواب شما: <span className="text-amber-300">{toPersianDigits(String(mySubmission.payload.answer))}</span>
                {iGotRight && (
                  <span className="text-emerald-300 mr-2">
                    (+{toPersianDigits(mySubmission.points_awarded)} امتیاز!)
                  </span>
                )}
              </div>
            ) : (
              <div className="text-sm font-bold text-rose-300">پاسخی ثبت نکردی!</div>
            )}
          </div>
        )}

        <div className="card-panel space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-extrabold text-cyan-300">
              <Zap className="w-5 h-5" />
              سریع‌ترین پاسخ‌های درست
            </div>
            <span className="text-xs font-bold text-slate-400">
              {toPersianDigits(correctCount)} از {toPersianDigits(totalSubmitted)} درست
            </span>
          </div>

          {scorers.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-4">این دور کسی جواب درست نداد!</p>
          ) : (
            <div className="space-y-2">
              {scorers.map((entry, idx) => (
                <div
                  key={entry.player_id}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-surface-800 px-4 py-3 border border-white/10"
                >
                  <div className="min-w-0">
                    <div className="font-bold truncate">
                      {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${toPersianDigits(idx + 1)}.`}{' '}
                      {entry.name}
                    </div>
                    <div dir="ltr" className="text-xs text-slate-400 text-right tabular-nums">
                      {toPersianDigits(entry.expr)} = {toPersianDigits(entry.answer)}
                    </div>
                  </div>
                  <div className="font-extrabold text-emerald-300 text-lg shrink-0">
                    +{toPersianDigits(entry.points)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ACTIVE phase
  return (
    <div className="space-y-4 animate-pop-in">
      <div className="card-panel space-y-4 border-2 border-cyan-500/50">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-cyan-500/20 border border-cyan-400/40 px-3 py-1 text-xs font-bold text-cyan-200">
            {myProblem ? OP_LABELS[myProblem.op] ?? 'ریاضی سرعتی' : 'ریاضی سرعتی'}
          </span>
          <span className="text-xs text-amber-300 font-bold">⚡ {toPersianDigits(durationSec)} ثانیه</span>
        </div>

        <TimerBar timerEndsAt={room.timer_ends_at} durationSec={durationSec} offsetMs={offsetMs} size="large" />

        {isDisplayOnly ? (
          <div className="text-center space-y-2 py-6">
            <div className="text-5xl">🧠⚡</div>
            <h3 className="text-2xl md:text-3xl font-extrabold text-white">
              هر نفر در حال حل مسئله‌ی اختصاصی خودش است!
            </h3>
            <p className="text-sm text-cyan-200 font-bold">جمع دورقمی، تفریق یا ضرب ساده — فقط ۱۵ ثانیه!</p>
          </div>
        ) : !myProblem ? (
          <div className="text-center text-slate-300 font-bold py-6">
            در این دور مسئله‌ای برای شما ساخته نشده است.
          </div>
        ) : (
          <div className="rounded-3xl bg-surface-800 border-2 border-cyan-400/40 py-6 px-4 text-center">
            <div dir="ltr" className="text-4xl sm:text-5xl font-extrabold text-white tracking-wider tabular-nums">
              {toPersianDigits(myProblem.expr)} = ?
            </div>
          </div>
        )}
      </div>

      {!isDisplayOnly && myProblem && (
        mySubmission ? (
          <div className="card-panel text-center space-y-2 border-emerald-400/40 bg-emerald-500/10">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
            <div className="text-xl font-extrabold text-emerald-300">
              جواب {toPersianDigits(String(mySubmission.payload.answer))} ثبت شد!
            </div>
            <p className="text-sm text-slate-300">منتظر اعلام نتیجه توسط میزبان باش...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="card-panel space-y-3">
            <input
              ref={inputRef}
              type="text"
              inputMode="numeric"
              dir="ltr"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="جواب؟"
              className="input-touch text-center text-3xl font-extrabold tracking-wider"
              autoComplete="off"
            />
            {localError && <p className="text-sm font-bold text-rose-400 text-center">{localError}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="btn-touch w-full bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xl"
            >
              {submitting ? 'در حال ثبت...' : 'ثبت جواب'}
            </button>
          </form>
        )
      )}
    </div>
  );
}
