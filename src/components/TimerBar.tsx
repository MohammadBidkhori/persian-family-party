import { useI18n } from '../lib/i18n';
import { useCountdown } from '../hooks/useCountdown';

interface TimerBarProps {
  timerEndsAt: string | null;
  durationSec: number;
  offsetMs: number;
  size?: 'normal' | 'large';
}

export function TimerBar({ timerEndsAt, durationSec, offsetMs, size = 'normal' }: TimerBarProps) {
  const { t, fmtNum } = useI18n();
  const { remainingSec, progress, isExpired } = useCountdown(timerEndsAt, durationSec, offsetMs);

  if (!timerEndsAt) return null;

  const isUrgent = remainingSec <= 5 && !isExpired;
  const barColor = isExpired
    ? 'bg-rose-600'
    : isUrgent
    ? 'bg-rose-500 animate-pulse'
    : remainingSec <= 10
    ? 'bg-amber-400'
    : 'bg-emerald-400';

  return (
    <div className="w-full space-y-2">
      <div className="flex items-center justify-between text-sm font-bold">
        <span className="text-slate-300">{t('زمان باقی‌مانده', 'Time Remaining')}</span>
        <span
          className={`tabular-nums ${
            size === 'large' ? 'text-3xl' : 'text-xl'
          } ${isUrgent ? 'text-rose-400 animate-pulse' : isExpired ? 'text-rose-500' : 'text-amber-300'}`}
        >
          {isExpired
            ? t('زمان تمام!', "Time's up!")
            : `${fmtNum(remainingSec)} ${t('ثانیه', 's')}`}
        </span>
      </div>
      <div className={`w-full overflow-hidden rounded-full bg-surface-800 ${size === 'large' ? 'h-5' : 'h-3.5'}`}>
        <div
          className={`h-full rounded-full transition-all duration-150 ${barColor}`}
          style={{ width: `${progress * 100}%` }}
        />
      </div>
    </div>
  );
}
