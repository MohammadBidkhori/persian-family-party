import { useState } from 'react';
import { CheckCircle2, Sparkles } from 'lucide-react';
import type { Room, Submission } from '../types/game';
import { getQuizCategoryLabel } from '../lib/persian';
import { useI18n } from '../lib/i18n';
import { TimerBar } from '../components/TimerBar';

interface Game1QuizProps {
  room: Room;
  mySubmission?: Submission;
  offsetMs: number;
  isDisplayOnly?: boolean;
  onSubmit?: (payload: Record<string, unknown>) => Promise<void>;
}

const OPTION_STYLES = [
  'bg-gradient-to-l from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 border-indigo-400/40 text-white',
  'bg-gradient-to-l from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 border-teal-400/40 text-white',
  'bg-gradient-to-l from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 border-violet-400/40 text-white',
  'bg-gradient-to-l from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 border-orange-400/40 text-white',
];

export function Game1Quiz({ room, mySubmission, offsetMs, isDisplayOnly = false, onSubmit }: Game1QuizProps) {
  const { lang, t, fmtNum } = useI18n();
  const [submitting, setSubmitting] = useState(false);
  const meta = room.round_meta;
  const options = meta.options ?? [];
  const durationSec = meta.duration_sec ?? 10;
  const chosenIdx = mySubmission ? (mySubmission.payload.option_index as number | undefined) : undefined;

  const handleSelect = async (idx: number) => {
    if (isDisplayOnly || mySubmission || submitting || !onSubmit) return;
    setSubmitting(true);
    try {
      await onSubmit({ option_index: idx });
    } finally {
      setSubmitting(false);
    }
  };

  if (room.phase === 'INTRO') {
    return (
      <div className="card-panel text-center space-y-3 animate-pop-in">
        <div className="text-5xl">🎯</div>
        <h2 className="text-2xl font-extrabold text-amber-300">
          {t('مسابقه‌ی چهارگزینه‌ای', 'Multiple Choice Quiz')}
        </h2>
        <p className="text-slate-300 text-sm leading-7">
          {t('ریاضی و هوش، ضرب‌المثل ایموجی و نوستالژی ایرانی!', 'Math & logic, emoji proverbs, and pop culture!')}
          <br />
          {t(
            'فقط ۱۰ ثانیه وقت داری! جواب درست ۱۰ امتیاز + تا ۵ امتیاز سرعت!',
            'Answer fast! Correct = +10 pts + up to +5 speed bonus!'
          )}
        </p>
      </div>
    );
  }

  if (room.phase === 'REVEAL') {
    const correctIdx = meta.correct_index ?? 0;
    const dist = meta.distribution ?? [0, 0, 0, 0];
    const totalVotes = Math.max(1, dist.reduce((a, b) => a + b, 0));
    const iGotItRight = chosenIdx !== undefined && chosenIdx === correctIdx;

    return (
      <div className="space-y-4 animate-pop-in">
        <div className="card-panel space-y-3">
          <div className="text-sm font-bold text-slate-400">
            {getQuizCategoryLabel(meta.category, lang)}
          </div>
          <h3 className="text-xl font-extrabold leading-relaxed">{meta.question}</h3>

          {!isDisplayOnly && mySubmission && (
            <div
              className={`rounded-2xl p-3 font-bold text-center ${
                iGotItRight
                  ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300'
                  : 'bg-rose-500/20 border border-rose-400/50 text-rose-300'
              }`}
            >
              {iGotItRight
                ? t(
                    `آفرین! +${fmtNum(mySubmission.points_awarded)} امتیاز گرفتی 🎉`,
                    `Correct! +${fmtNum(mySubmission.points_awarded)} pts 🎉`
                  )
                : t('این بار نشد! سوال بعدی رو از دست نده 💪', 'Not this time! Get the next one 💪')}
            </div>
          )}

          <div className="space-y-2.5 pt-1">
            {options.map((opt, idx) => {
              const count = dist[idx] ?? 0;
              const pct = Math.round((count / totalVotes) * 100);
              const isCorrect = idx === correctIdx;
              const isMine = idx === chosenIdx;
              return (
                <div
                  key={idx}
                  className={`rounded-2xl p-3 border relative overflow-hidden ${
                    isCorrect
                      ? 'border-emerald-400 bg-emerald-500/15'
                      : 'border-white/10 bg-surface-800/80 opacity-80'
                  }`}
                >
                  <div
                    className={`absolute inset-y-0 start-0 transition-all duration-500 ${
                      isCorrect ? 'bg-emerald-500/25' : 'bg-white/10'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                  <div className="relative flex items-center justify-between gap-2">
                    <span className="font-bold flex items-center gap-2">
                      {isCorrect && <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />}
                      <span>{opt}</span>
                      {isMine && <span className="text-xs text-amber-300">{t('(انتخاب شما)', '(Your pick)')}</span>}
                    </span>
                    <span className="text-sm font-extrabold tabular-nums shrink-0">
                      {fmtNum(count)} {t('رأی', 'votes')}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {(meta.top_scorers?.length ?? 0) > 0 && (
          <div className="card-panel space-y-2.5">
            <div className="flex items-center gap-2 font-bold text-amber-300 text-sm">
              <Sparkles className="w-4 h-4" />
              {t('برترین‌های این سوال', 'Round Top Scorers')}
            </div>
            <div className="space-y-1.5">
              {meta.top_scorers!.map((s, i) => (
                <div key={s.player_id} className="flex items-center justify-between text-sm bg-surface-800 rounded-xl px-3 py-2">
                  <span className="font-bold">
                    {fmtNum(i + 1)}. {s.name}
                  </span>
                  <span className="font-extrabold text-emerald-300">+{fmtNum(s.points)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-pop-in">
      <div className="card-panel space-y-4">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-indigo-500/25 border border-indigo-400/40 px-3 py-1 text-xs font-bold text-indigo-200">
            {getQuizCategoryLabel(meta.category, lang)}
          </span>
          <span className="text-xs text-slate-400 font-bold">{t('بازی ۱', 'Game 1')}</span>
        </div>

        <h3 className={`font-extrabold leading-relaxed ${isDisplayOnly ? 'text-2xl md:text-3xl' : 'text-xl'}`}>
          {meta.question}
        </h3>

        <TimerBar timerEndsAt={room.timer_ends_at} durationSec={durationSec} offsetMs={offsetMs} size={isDisplayOnly ? 'large' : 'normal'} />
      </div>

      {!isDisplayOnly && mySubmission ? (
        <div className="card-panel text-center space-y-2 border-emerald-400/40 bg-emerald-500/10">
          <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
          <div className="text-xl font-extrabold text-emerald-300">{t('پاسخت ثبت شد!', 'Answer locked in!')}</div>
          <p className="text-sm text-slate-300">{t('منتظر اعلام جواب توسط میزبان باش...', 'Waiting for the host to reveal...')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {options.map((opt, idx) => (
            <button
              key={idx}
              type="button"
              disabled={isDisplayOnly || submitting || Boolean(mySubmission)}
              onClick={() => handleSelect(idx)}
              className={`btn-touch min-h-[68px] text-base sm:text-lg justify-start text-start border ${
                OPTION_STYLES[idx % OPTION_STYLES.length]
              } ${isDisplayOnly ? 'cursor-default opacity-95' : ''}`}
            >
              <span className="w-8 h-8 rounded-xl bg-black/25 text-white flex items-center justify-center font-extrabold shrink-0">
                {fmtNum(idx + 1)}
              </span>
              <span className="leading-snug">{opt}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
