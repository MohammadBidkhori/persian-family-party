import { useState } from 'react';
import { CheckCircle2, Ruler } from 'lucide-react';
import type { Room, Submission } from '../types/game';
import { normalizeDigits } from '../lib/persian';
import { useI18n } from '../lib/i18n';
import { TimerBar } from '../components/TimerBar';

interface Game2ClosestGuessProps {
  room: Room;
  mySubmission?: Submission;
  offsetMs: number;
  isDisplayOnly?: boolean;
  onSubmit?: (payload: Record<string, unknown>) => Promise<void>;
}

export function Game2ClosestGuess({
  room,
  mySubmission,
  offsetMs,
  isDisplayOnly = false,
  onSubmit,
}: Game2ClosestGuessProps) {
  const { t, fmtNum } = useI18n();
  const [value, setValue] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const meta = room.round_meta;
  const durationSec = meta.duration_sec ?? 25;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDisplayOnly || mySubmission || submitting || !onSubmit) return;
    const normalized = normalizeDigits(value).replace(/,/g, '');
    if (!normalized || isNaN(Number(normalized))) {
      setLocalError(t('لطفاً یک عدد معتبر وارد کنید', 'Please enter a valid number'));
      return;
    }
    setLocalError(null);
    setSubmitting(true);
    try {
      await onSubmit({ guess: Number(normalized) });
    } finally {
      setSubmitting(false);
    }
  };

  if (room.phase === 'INTRO') {
    return (
      <div className="card-panel text-center space-y-3 animate-pop-in">
        <div className="text-5xl">📏</div>
        <h2 className="text-2xl font-extrabold text-emerald-300">{t('نزدیک‌ترین حدس', 'Closest Guess')}</h2>
        <p className="text-slate-300 text-sm leading-7">
          {t('فقط یه عدد حدس بزن! سه نفری که به جواب واقعی نزدیک‌تر باشند', 'Just enter a number! Top 3 closest players earn')}
          <br />
          <span className="font-bold text-amber-300">
            {t('۲۰، ۱۵ و ۱۰ امتیاز', '20, 15, and 10 points')}
          </span>{' '}
          {t('می‌گیرند!', '')}
        </p>
      </div>
    );
  }

  if (room.phase === 'REVEAL') {
    const topClosest = meta.top_closest ?? [];
    return (
      <div className="space-y-4 animate-pop-in">
        <div className="card-panel text-center space-y-3 border-emerald-400/40">
          <div className="text-sm text-slate-400 font-bold">{t('جواب واقعی', 'Actual Answer')}</div>
          <div className="text-4xl font-extrabold text-emerald-300 tabular-nums">
            {fmtNum(meta.correct_number)} {meta.unit}
          </div>
          <p className="text-sm text-slate-300">{meta.question}</p>
          {!isDisplayOnly && mySubmission && (
            <div className="rounded-2xl bg-surface-800 px-4 py-2 text-sm font-bold">
              {t('حدس شما:', 'Your guess:')}{' '}
              <span className="text-amber-300">{fmtNum(String(mySubmission.payload.guess))}</span>
              {mySubmission.points_awarded > 0 && (
                <span className="text-emerald-300 ms-2">
                  (+{fmtNum(mySubmission.points_awarded)} {t('امتیاز!', 'pts!')})
                </span>
              )}
            </div>
          )}
        </div>

        <div className="card-panel space-y-2.5">
          <div className="flex items-center gap-2 font-bold text-amber-300">
            <Ruler className="w-5 h-5" />
            {t('۳ نفر نزدیک‌ترین حدس', 'Top 3 Closest')}
          </div>
          {topClosest.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-3">{t('هنوز حدسی ثبت نشده بود.', 'No guesses submitted.')}</p>
          ) : (
            <div className="space-y-2">
              {topClosest.map((entry, idx) => (
                <div
                  key={entry.player_id}
                  className="flex items-center justify-between rounded-2xl bg-surface-800 px-4 py-3 border border-white/10"
                >
                  <div>
                    <div className="font-bold">
                      {idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉'} {entry.name}
                    </div>
                    <div className="text-xs text-slate-400">
                      {t('حدس:', 'Guess:')} {fmtNum(entry.guess)} {meta.unit}
                    </div>
                  </div>
                  <div className="font-extrabold text-emerald-300 text-lg">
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
      <div className="card-panel space-y-4">
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-emerald-500/20 border border-emerald-400/40 px-3 py-1 text-xs font-bold text-emerald-200">
            {t('حدس عددی', 'Numeric Guess')}
          </span>
          {meta.unit && <span className="text-xs text-slate-400 font-bold">{t('واحد:', 'Unit:')} {meta.unit}</span>}
        </div>
        <h3 className={`font-extrabold leading-relaxed ${isDisplayOnly ? 'text-2xl md:text-3xl' : 'text-xl'}`}>
          {meta.question}
        </h3>
        <TimerBar timerEndsAt={room.timer_ends_at} durationSec={durationSec} offsetMs={offsetMs} size={isDisplayOnly ? 'large' : 'normal'} />
      </div>

      {isDisplayOnly ? (
        <div className="card-panel text-center text-slate-300 font-bold py-6">
          {t('بازیکنان در حال وارد کردن حدس خود هستند...', 'Players are entering their guesses...')}
        </div>
      ) : mySubmission ? (
        <div className="card-panel text-center space-y-2 border-emerald-400/40 bg-emerald-500/10">
          <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
          <div className="text-xl font-extrabold text-emerald-300">
            {t(
              `حدس ${fmtNum(String(mySubmission.payload.guess))} ${meta.unit ?? ''} ثبت شد!`,
              `Guess ${fmtNum(String(mySubmission.payload.guess))} ${meta.unit ?? ''} locked in!`
            )}
          </div>
          <p className="text-sm text-slate-300">
            {t('منتظر اعلام جواب واقعی توسط میزبان باش...', 'Waiting for the host to reveal...')}
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="card-panel space-y-3">
          <label className="block text-sm font-bold text-slate-300">
            {t('عدد حدسی خود را وارد کنید', 'Enter your guess')} {meta.unit ? `(${meta.unit})` : ''}
          </label>
          <input
            type="text"
            inputMode="numeric"
            dir="ltr"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={t('مثلاً 450', 'e.g. 450')}
            className="input-touch text-center text-3xl font-extrabold tracking-wider"
            autoComplete="off"
          />
          {localError && <p className="text-sm font-bold text-rose-400 text-center">{localError}</p>}
          <button
            type="submit"
            disabled={submitting}
            className="btn-touch w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xl"
          >
            {submitting ? t('در حال ثبت...', 'Submitting...') : t('ثبت حدس', 'Submit Guess')}
          </button>
        </form>
      )}
    </div>
  );
}
