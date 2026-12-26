import { useState } from 'react';
import { CheckCircle2, Laugh, Mic } from 'lucide-react';
import type { Family, Player, Room, Submission } from '../types/game';
import { getStickerRatings } from '../lib/persian';
import { useI18n } from '../lib/i18n';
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
  onSubmit,
}: Game5LuckyJokeProps) {
  const { lang, t, fmtNum } = useI18n();
  const [submitting, setSubmitting] = useState(false);
  const meta = room.round_meta;
  const activePlayer = players.find((p) => p.id === room.active_player_id);
  const activeFamily = families.find((f) => f.id === room.active_family_id);
  const stickers = getStickerRatings(lang);

  const isPerformer = Boolean(myPlayer && myPlayer.id === room.active_player_id);
  const isSameFamily = Boolean(myPlayer && myPlayer.family_id === room.active_family_id);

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
        <h2 className="text-2xl font-extrabold text-amber-300">{t('جوک', 'Stand-Up Joke')}</h2>
        <p className="text-slate-300 text-sm leading-7">
          {t('نماینده‌ی هر خانواده یک جوک از خودش برای جمع تعریف می‌کنه!', 'Each representative tells their own joke aloud!')}
          <br />
          {t(
            'اعضای خانواده‌ش نمی‌تونن رأی بدن! بقیه با استیکر از ۱ تا ۵ امتیاز می‌دن.',
            'Your own family cannot vote; everyone else rates with stickers (1–5).'
          )}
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
          <div className="text-sm font-bold text-slate-400">
            {t(`نتیجه جوک ${activePlayer?.name ?? ''}`, `Joke Result for ${activePlayer?.name ?? ''}`)}
          </div>
          <div className="text-5xl font-extrabold text-amber-300 tabular-nums">
            +{fmtNum(meta.awarded_points ?? 0)}
          </div>
          <div className="text-sm text-slate-300">
            {t(
              `میانگین امتیاز: ${fmtNum(Number(meta.avg_rating ?? 0).toFixed(2))} از ۵ (${fmtNum(meta.total_votes ?? 0)} رأی)`,
              `Average rating: ${fmtNum(Number(meta.avg_rating ?? 0).toFixed(2))} / 5 (${fmtNum(meta.total_votes ?? 0)} votes)`
            )}
          </div>
        </div>

        <div className="card-panel space-y-2.5">
          {stickers.map((s, idx) => {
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
                <span className="w-8 text-end font-bold text-sm tabular-nums">{fmtNum(count)}</span>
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
          <h3 className="text-2xl font-extrabold">
            {t(`جوک ${activePlayer?.name ?? ''} چطور بود؟`, `How was ${activePlayer?.name ?? ''}'s joke?`)}
          </h3>
          {activeFamily && (
            <div className="flex justify-center">
              <FamilyBadge name={activeFamily.name} color={activeFamily.color} size="sm" />
            </div>
          )}
        </div>

        {isDisplayOnly ? (
          <div className="card-panel text-center font-bold text-slate-300 py-6">
            {t('بقیه‌ی خانواده‌ها در حال امتیازدهی استیکری هستند...', 'Other families are voting with stickers...')}
          </div>
        ) : isSameFamily ? (
          <div className="card-panel text-center space-y-2 border-amber-400/40 bg-amber-500/15 py-8">
            <div className="text-4xl">😄</div>
            <div className="text-xl font-extrabold text-amber-300">
              {t('خانواده‌ی خودتان نمی‌توانند رأی بدهند 😄', 'Your own family cannot vote 😄')}
            </div>
            <p className="text-sm text-slate-300">
              {t('منتظر امتیاز بقیه‌ی فامیل باش!', 'Wait for the other families to rate!')}
            </p>
          </div>
        ) : mySubmission ? (
          <div className="card-panel text-center space-y-2 border-emerald-400/40 bg-emerald-500/10">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
            <div className="text-xl font-extrabold text-emerald-300">{t('امتیازت ثبت شد!', 'Rating submitted!')}</div>
          </div>
        ) : (
          <div className="grid grid-cols-5 gap-2">
            {stickers.map((s) => (
              <button
                key={s.value}
                type="button"
                disabled={submitting}
                onClick={() => handleRate(s.value)}
                className="min-h-[88px] rounded-2xl bg-surface-800 hover:bg-amber-500/25 border-2 border-white/15 hover:border-amber-400 flex flex-col items-center justify-center gap-1 transition-transform active:scale-95"
              >
                <span className="text-3xl sm:text-4xl">{s.emoji}</span>
                <span className="text-xs font-extrabold text-amber-300">{fmtNum(s.value)}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-pop-in">
      {isPerformer && !isDisplayOnly ? (
        <div className="card-panel text-center space-y-3 border-2 border-amber-400 bg-amber-500/10 py-8">
          <Mic className="w-12 h-12 text-amber-300 mx-auto" />
          <div className="text-2xl font-extrabold text-amber-300">{t('نوبت جوک گفتن توئه!', "It's your turn to tell a joke!")}</div>
          <p className="text-lg font-bold leading-8 text-white">
            {t(
              'یک جوک باحال از خودت با صدای بلند برای جمع تعریف کن!',
              'Tell a funny joke of your own aloud to the room!'
            )}
          </p>
        </div>
      ) : (
        <div className="card-panel text-center space-y-3 py-8">
          <div className="text-5xl">👂</div>
          <h3 className="text-2xl font-extrabold text-white">
            {t(
              `گوش بدید! ${activePlayer?.name ?? 'بازیکن'} داره جوک می‌گه...`,
              `Listen up! ${activePlayer?.name ?? 'Player'} is telling a joke...`
            )}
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
