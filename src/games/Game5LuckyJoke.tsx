import { useState } from 'react';
import { CheckCircle2, Laugh, Mic } from 'lucide-react';
import type { Family, Player, Room, Submission } from '../types/game';
import { STICKER_RATINGS, toPersianDigits } from '../lib/persian';
import { FamilyBadge } from '../components/FamilyBadge';

interface Game5LuckyJokeProps {
  room: Room;
  players: Player[];
  families: Family[];
  myPlayer?: Player;
  mySubmission?: Submission;
  isDisplayOnly?: boolean;
  onAction?: (action: string, payload: Record<string, unknown>) => Promise<void>;
  onSubmit?: (payload: Record<string, unknown>) => Promise<void>;
}

export function Game5LuckyJoke({
  room,
  players,
  families,
  myPlayer,
  mySubmission,
  isDisplayOnly = false,
  onAction,
  onSubmit,
}: Game5LuckyJokeProps) {
  const [submitting, setSubmitting] = useState(false);
  const meta = room.round_meta;
  const activePlayer = players.find((p) => p.id === room.active_player_id);
  const activeFamily = families.find((f) => f.id === room.active_family_id);

  const isPerformer = Boolean(myPlayer && myPlayer.id === room.active_player_id);
  const isSameFamily = Boolean(myPlayer && myPlayer.family_id === room.active_family_id);

  const handleSelectJoke = async (jokeText: string, isCustom: boolean) => {
    if (submitting || !onAction) return;
    setSubmitting(true);
    try {
      await onAction('joke_select', { joke_text: jokeText, is_custom: isCustom });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRate = async (rating: number) => {
    if (isDisplayOnly || mySubmission || submitting || !onSubmit || isSameFamily) return;
    setSubmitting(true);
    try {
      await onSubmit({ rating });
    } finally {
      setSubmitting(false);
    }
  };

  if (room.phase === 'INTRO') {
    return (
      <div className="card-panel text-center space-y-3 animate-pop-in">
        <div className="text-5xl">😂</div>
        <h2 className="text-2xl font-extrabold text-amber-300">جوک شانسی با امتیازدهی استیکری</h2>
        <p className="text-slate-300 text-sm leading-7">
          نماینده‌ی هر خانواده یکی از ۳ جوک شانسی (یا جوک خودش!) رو تعریف می‌کنه.
          <br />
          اعضای خانواده‌ش نمی‌تونن رأی بدن! بقیه با استیکر از ۱ تا ۵ امتیاز می‌دن.
        </p>
      </div>
    );
  }

  if (room.phase === 'REVEAL') {
    const dist = meta.distribution ?? [0, 0, 0, 0, 0];
    const maxCount = Math.max(1, ...dist);
    return (
      <div className="space-y-4 animate-pop-in">
        <div className="card-panel text-center space-y-3 border-amber-400/50">
          <div className="text-sm font-bold text-slate-400">نتیجه جوک {activePlayer?.name ?? ''}</div>
          <div className="text-5xl font-extrabold text-amber-300 tabular-nums">
            +{toPersianDigits(meta.awarded_points ?? 0)}
          </div>
          <div className="text-sm text-slate-300">
            میانگین امتیاز: {toPersianDigits(Number(meta.avg_rating ?? 0).toFixed(2))} از ۵ (
            {toPersianDigits(meta.total_votes ?? 0)} رأی)
          </div>
        </div>

        <div className="card-panel space-y-2.5">
          {STICKER_RATINGS.map((s, idx) => {
            const count = dist[idx] ?? 0;
            const pct = Math.round((count / maxCount) * 100);
            return (
              <div key={s.value} className="flex items-center gap-3">
                <span className="text-2xl w-9 text-center shrink-0">{s.emoji}</span>
                <div className="flex-1 h-6 rounded-xl bg-surface-800 overflow-hidden">
                  <div
                    className="h-full bg-amber-400/80 rounded-xl transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-8 text-left font-bold text-sm tabular-nums">{toPersianDigits(count)}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (room.phase === 'VOTING') {
    return (
      <div className="space-y-4 animate-pop-in">
        <div className="card-panel text-center space-y-2">
          <Laugh className="w-10 h-10 text-amber-300 mx-auto" />
          <h3 className="text-2xl font-extrabold">جوک {activePlayer?.name ?? ''} چطور بود؟</h3>
          {activeFamily && (
            <div className="flex justify-center">
              <FamilyBadge name={activeFamily.name} color={activeFamily.color} size="sm" />
            </div>
          )}
        </div>

        {isDisplayOnly ? (
          <div className="card-panel text-center font-bold text-slate-300 py-6">
            بقیه‌ی خانواده‌ها در حال امتیازدهی استیکری هستند...
          </div>
        ) : isSameFamily ? (
          <div className="card-panel text-center space-y-2 border-amber-400/40 bg-amber-500/15 py-8">
            <div className="text-4xl">😄</div>
            <div className="text-xl font-extrabold text-amber-300">
              خانواده‌ی خودتان نمی‌توانند رأی بدهند 😄
            </div>
            <p className="text-sm text-slate-300">منتظر امتیاز بقیه‌ی فامیل باش!</p>
          </div>
        ) : mySubmission ? (
          <div className="card-panel text-center space-y-2 border-emerald-400/40 bg-emerald-500/10">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
            <div className="text-xl font-extrabold text-emerald-300">امتیازت ثبت شد!</div>
          </div>
        ) : (
          <div className="grid grid-cols-5 gap-2">
            {STICKER_RATINGS.map((s) => (
              <button
                key={s.value}
                type="button"
                disabled={submitting}
                onClick={() => handleRate(s.value)}
                className="min-h-[88px] rounded-2xl bg-surface-800 hover:bg-amber-500/25 border-2 border-white/15 hover:border-amber-400 flex flex-col items-center justify-center gap-1 transition-transform active:scale-95"
              >
                <span className="text-3xl sm:text-4xl">{s.emoji}</span>
                <span className="text-xs font-extrabold text-amber-300">{toPersianDigits(s.value)}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Step 1: Picking joke
  if (meta.step === 'PICK_JOKE') {
    if (isPerformer && !isDisplayOnly) {
      const jokes = meta.offered_jokes ?? [];
      return (
        <div className="space-y-3 animate-pop-in">
          <div className="card-panel text-center space-y-1 border-amber-400/50">
            <div className="text-xl font-extrabold text-amber-300">نوبت جوک گفتن توئه!</div>
            <p className="text-sm text-slate-300">یکی از این جوک‌ها رو انتخاب کن و برای جمع بخون:</p>
          </div>
          {jokes.map((j, idx) => (
            <button
              key={j.id}
              type="button"
              disabled={submitting}
              onClick={() => handleSelectJoke(j.joke_text, false)}
              className="w-full text-right rounded-2xl bg-surface-800 hover:bg-surface-700 border-2 border-white/15 hover:border-amber-400 p-4 text-sm leading-7 font-bold transition-colors"
            >
              <span className="text-amber-300 ml-1">جوک {toPersianDigits(idx + 1)}:</span>
              {j.joke_text}
            </button>
          ))}
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleSelectJoke('جوکِ خودم رو تعریف می‌کنم!', true)}
            className="btn-touch w-full bg-indigo-600 hover:bg-indigo-500 border-2 border-indigo-400/50"
          >
            <Mic className="w-5 h-5" />
            جوکِ خودم رو تعریف می‌کنم
          </button>
        </div>
      );
    }

    return (
      <div className="card-panel text-center space-y-3 animate-pop-in">
        <div className="text-5xl">🎤</div>
        <h3 className="text-xl font-extrabold">
          {activePlayer?.name ?? 'بازیکن'} در حال انتخاب جوک است...
        </h3>
        {activeFamily && (
          <div className="flex justify-center">
            <FamilyBadge name={activeFamily.name} color={activeFamily.color} size="md" />
          </div>
        )}
      </div>
    );
  }

  // Step 2: Telling joke aloud
  return (
    <div className="space-y-4 animate-pop-in">
      {isPerformer && !isDisplayOnly ? (
        <div className="card-panel space-y-3 border-2 border-amber-400 bg-amber-500/10">
          <div className="text-sm font-bold text-amber-300">حالا با صدای بلند تعریف کن!</div>
          <p className="text-xl font-extrabold leading-9 text-white">
            {meta.selected_joke_text ?? 'جوک خودم را تعریف می‌کنم!'}
          </p>
        </div>
      ) : (
        <div className="card-panel text-center space-y-3 py-8">
          <div className="text-5xl">👂</div>
          <h3 className="text-2xl font-extrabold text-white">
            گوش بدید! {activePlayer?.name ?? 'بازیکن'} داره جوک می‌گه...
          </h3>
          {activeFamily && (
            <div className="flex justify-center">
              <FamilyBadge name={activeFamily.name} color={activeFamily.color} size="md" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
