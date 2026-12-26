import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Zap, XCircle } from 'lucide-react';
import type { Player, Room, Submission } from '../types/game';
import { normalizeDigits } from '../lib/persian';
import { useI18n } from '../lib/i18n';
import { TimerBar } from '../components/TimerBar';

interface Game7SpeedMathProps {
  room: Room;
  myPlayer?: Player;
  mySubmission?: Submission;
  offsetMs: number;
  isDisplayOnly?: boolean;
  onSubmit?: (payload: Record<string, unknown>) => Promise<void>;
}

export function Game7SpeedMath({
  room,
  myPlayer,
  mySubmission,
  offsetMs,
  isDisplayOnly = false,
  onSubmit,
}: Game7SpeedMathProps) {
  const { t, fmtNum } = useI18n();
  const [value, setValue] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const meta = room.round_meta;
  const durationSec = meta.duration_sec ?? 15;
  const myProblem = myPlayer ? meta.problems?.[myPlayer.id] : undefined;

  const opLabels: Record<string, string> = {
    add: t('جمع سریع', 'Quick Add'),
    sub: t('تفریق سریع', 'Quick Subtract'),
    mul: t('ضرب سریع', 'Quick Multiply'),
  };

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
      setLocalError(t('لطفاً فقط عدد صحیح وارد کنید', 'Please enter a whole number'));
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
        <h2 className="text-2xl font-extrabold text-cyan-300">{t('ریاضی سرعتی (۱۵ ثانیه)', 'Speed Math (15s)')}</h2>
        <p className="text-slate-300 text-sm leading-7">
          {t(
            'برای هر بازیکن یک مسئله‌ی متفاوت (جمع دورقمی، تفریق یا ضرب ساده) میاد!',
            'Every player gets a unique mental math problem (add, subtract, or multiply)!'
          )}
          <br />
          {t(
            'جواب درست ۱۰ امتیاز + تا ۵ امتیاز سرعت!',
            'Correct = +10 pts + up to +5 speed bonus!'
          )}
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
              {fmtNum(myProblem.expr)} = {fmtNum(myProblem.answer)}
            </div>
            {mySubmission ? (
              <div className="text-sm font-bold text-slate-200">
                {t('جواب شما:', 'Your answer:')}{' '}
                <span className="text-amber-300">{fmtNum(String(mySubmission.payload.answer))}</span>
                {iGotRight && (
                  <span className="text-emerald-300 ms-2">
                    (+{fmtNum(mySubmission.points_awarded)} {t('امتیاز!', 'pts!')})
                  </span>
                )}
              </div>
            ) : (
              <div className="text-sm font-bold text-rose-300">{t('پاسخی ثبت نکردی!', 'No answer submitted!')}</div>
            )}
          </div>
        )}

        <div className="card-panel space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-extrabold text-cyan-300">
              <Zap className="w-5 h-5" />
              {t('سریع‌ترین پاسخ‌های درست', 'Fastest Correct Answers')}
            </div>
            <span className="text-xs font-bold text-slate-400">
              {t(
                `${fmtNum(correctCount)} از ${fmtNum(totalSubmitted)} درست`,
                `${fmtNum(correctCount)} / ${fmtNum(totalSubmitted)} correct`
              )}
            </span>
          </div>

          {scorers.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-4">
              {t('این دور کسی جواب درست نداد!', 'No correct answers this round!')}
            </p>
          ) : (
            <div className="space-y-2">
              {scorers.map((entry, idx) => (
                <div
                  key={entry.player_id}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-surface-800 px-4 py-3 border border-white/10"
                >
                  <div className="min-w-0">
                    <div className="font-bold truncate">
                      {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${fmtNum(idx + 1)}.`}{' '}
                      {entry.name}
                    </div>
                    <div dir="ltr" className="text-xs text-slate-400 text-start tabular-nums">
                      {fmtNum(entry.expr)} = {fmtNum(entry.answer)}
                    </div>
                  </div>
                  <div className="font-extrabold text-emerald-300 text-lg shrink-0">
                    +{fmtNum(entry.points)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-pop-in">
      <div className="card-panel space-y-4 border-2 border-cyan-500/50">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-cyan-500/20 border border-cyan-400/40 px-3 py-1 text-xs font-bold text-cyan-200">
            {myProblem ? opLabels[myProblem.op] ?? t('ریاضی سرعتی', 'Speed Math') : t('ریاضی سرعتی', 'Speed Math')}
          </span>
          <span className="text-xs text-amber-300 font-bold">
            ⚡ {fmtNum(durationSec)} {t('ثانیه', 's')}
          </span>
        </div>

        <TimerBar timerEndsAt={room.timer_ends_at} durationSec={durationSec} offsetMs={offsetMs} size="large" />

        {isDisplayOnly ? (
          <div className="text-center space-y-2 py-6">
            <div className="text-5xl">🧠⚡</div>
            <h3 className="text-2xl md:text-3xl font-extrabold text-white">
              {t('هر نفر در حال حل مسئله‌ی اختصاصی خودش است!', 'Each player is solving their own unique problem!')}
            </h3>
            <p className="text-sm text-cyan-200 font-bold">
              {t(
                `جمع دورقمی، تفریق یا ضرب ساده — فقط ${fmtNum(durationSec)} ثانیه!`,
                `Add, subtract, or multiply — only ${fmtNum(durationSec)} seconds!`
              )}
            </p>
          </div>
        ) : !myProblem ? (
          <div className="text-center text-slate-300 font-bold py-6">
            {t('در این دور مسئله‌ای برای شما ساخته نشده است.', 'No problem was generated for you this round.')}
          </div>
        ) : (
          <div className="rounded-3xl bg-surface-800 border-2 border-cyan-400/40 py-6 px-4 text-center">
            <div dir="ltr" className="text-4xl sm:text-5xl font-extrabold text-white tracking-wider tabular-nums">
              {fmtNum(myProblem.expr)} = ?
            </div>
          </div>
        )}
      </div>

      {!isDisplayOnly && myProblem && (
        mySubmission ? (
          <div className="card-panel text-center space-y-2 border-emerald-400/40 bg-emerald-500/10">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
            <div className="text-xl font-extrabold text-emerald-300">
              {t(
                `جواب ${fmtNum(String(mySubmission.payload.answer))} ثبت شد!`,
                `Answer ${fmtNum(String(mySubmission.payload.answer))} locked in!`
              )}
            </div>
            <p className="text-sm text-slate-300">
              {t('منتظر اعلام نتیجه توسط میزبان باش...', 'Waiting for the host to reveal...')}
            </p>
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
              placeholder={t('جواب؟', 'Answer?')}
              className="input-touch text-center text-3xl font-extrabold tracking-wider"
              autoComplete="off"
            />
            {localError && <p className="text-sm font-bold text-rose-400 text-center">{localError}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="btn-touch w-full bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xl"
            >
              {submitting ? t('در حال ثبت...', 'Submitting...') : t('ثبت جواب', 'Submit Answer')}
            </button>
          </form>
        )
      )}
    </div>
  );
}
