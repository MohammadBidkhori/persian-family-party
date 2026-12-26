import { useState } from 'react';
import { VolumeX, CheckCircle2, XCircle, Theater } from 'lucide-react';
import type { Difficulty, Family, Player, Room } from '../types/game';
import { getDifficultyMeta } from '../lib/persian';
import { useI18n } from '../lib/i18n';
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
  const { lang, t, fmtNum } = useI18n();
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
        <h2 className="text-2xl font-extrabold text-fuchsia-300">{t('پانتومیم هوشمند', 'Smart Charades')}</h2>
        <p className="text-slate-300 text-sm leading-7">
          {t('بازیگر سطح سختی (۱۰، ۲۰ یا ۳۰ امتیاز) رو انتخاب می‌کنه.', 'The actor chooses difficulty (10, 20, or 30 pts).')}
          <br />
          {t(
            'خانواده‌ی بازیگر کلمه رو نمی‌بینند و بقیه‌ی جمع باید ساکت بمونند!',
            "The actor's family cannot see the word, and everyone else stays quiet!"
          )}
          <br />
          {t(
            'تأیید درست یا غلط بودن حدس فقط با میزبان است (بدون رأی‌گیری).',
            'Only the host approves whether the guess was correct (no voting).'
          )}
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
        <div className="text-sm font-bold text-slate-400">{t('کلمه‌ی پانتومیم', 'Charades Word')}</div>
        <div className="text-3xl font-extrabold text-white">{meta.word ?? '—'}</div>
        <div
          className={`rounded-2xl p-4 font-bold ${
            isSuccess
              ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300'
              : 'bg-rose-500/20 border border-rose-400/50 text-rose-300'
          }`}
        >
          {isSuccess
            ? t(
                `آفرین! ${activeFamily?.name ?? 'خانواده'} درست حدس زد! (+${fmtNum(
                  meta.awarded_family_points
                )} به کل خانواده و +${fmtNum(meta.awarded_actor_bonus)} جایزه بازیگر)`,
                `Awesome! ${activeFamily?.name ?? 'Family'} got it! (+${fmtNum(
                  meta.awarded_family_points
                )} to each member & +${fmtNum(meta.awarded_actor_bonus)} actor bonus)`
              )
            : t('وقت تمام شد یا رد شد! امتیازی ثبت نشد.', 'Time ran out or skipped! No points awarded.')}
        </div>
      </div>
    );
  }

  if (meta.step === 'PICK_DIFFICULTY') {
    if (isActor && !isDisplayOnly) {
      return (
        <div className="space-y-4 animate-pop-in">
          <div className="card-panel text-center space-y-2 border-fuchsia-400/50">
            <Theater className="w-10 h-10 text-fuchsia-300 mx-auto" />
            <h3 className="text-2xl font-extrabold">{t('نوبت اجرای توئه!', "It's your turn to act!")}</h3>
            <p className="text-sm text-slate-300">
              {t('سختی کلمه‌ای که می‌خوای اجرا کنی رو انتخاب کن:', 'Pick your difficulty level:')}
            </p>
          </div>
          <div className="space-y-3">
            {(['easy', 'medium', 'hard'] as Difficulty[]).map((diff) => {
              const cfg = getDifficultyMeta(diff, lang);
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
                    {fmtNum(cfg.points)} {t('امتیاز', 'pts')}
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
          {t(
            `${activePlayer?.name ?? 'بازیکن'} در حال انتخاب سختی کلمه است...`,
            `${activePlayer?.name ?? 'Actor'} is picking difficulty...`
          )}
        </h3>
        {activeFamily && (
          <div className="flex justify-center">
            <FamilyBadge name={activeFamily.name} color={activeFamily.color} size="md" />
          </div>
        )}
      </div>
    );
  }

  const diffCfg = getDifficultyMeta(meta.difficulty, lang);

  return (
    <div className="space-y-4 animate-pop-in">
      <div className="card-panel space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-300">{t('بازیگر:', 'Actor:')}</span>
            <span className="font-extrabold text-white">{activePlayer?.name ?? '—'}</span>
          </div>
          {activeFamily && <FamilyBadge name={activeFamily.name} color={activeFamily.color} size="sm" />}
        </div>
        <TimerBar timerEndsAt={room.timer_ends_at} durationSec={90} offsetMs={offsetMs} size={isDisplayOnly ? 'large' : 'normal'} />
      </div>

      {isDisplayOnly ? (
        <div className="card-panel text-center space-y-3 py-8 border-fuchsia-400/40">
          <div className="text-lg font-bold text-fuchsia-300">
            {t(
              `پانتومیم در حال اجرا (${diffCfg.label} - ${fmtNum(diffCfg.points)} امتیاز)`,
              `Charades in progress (${diffCfg.label} - ${fmtNum(diffCfg.points)} pts)`
            )}
          </div>
          <p className="text-2xl font-extrabold text-white">
            {t(
              `${activeFamily?.name ?? 'خانواده'} با صدای بلند حدس بزنید!`,
              `${activeFamily?.name ?? 'Family'}, shout your guesses aloud!`
            )}
          </p>
          <p className="text-sm text-rose-300 font-bold">
            {t(
              'کلمه فقط روی گوشی بازیگر و خانواده‌های دیگر نمایش داده می‌شود.',
              'The word is only shown to the actor and other families.'
            )}
          </p>
        </div>
      ) : isActor ? (
        <div className="card-panel text-center space-y-3 border-2 border-fuchsia-400 bg-fuchsia-500/15 py-8">
          <div className="text-sm font-bold text-fuchsia-200">
            {t(
              `کلمه‌ی تو (${diffCfg.label} - ${fmtNum(diffCfg.points)} امتیاز):`,
              `Your word (${diffCfg.label} - ${fmtNum(diffCfg.points)} pts):`
            )}
          </div>
          <div className="text-4xl font-extrabold text-white leading-snug">{meta.word}</div>
          <p className="text-sm text-slate-300">{t('بدون صحبت کردن اجراش کن!', 'Act it out without talking!')}</p>
        </div>
      ) : isActorFamily ? (
        <div className="card-panel text-center space-y-3 border-2 border-amber-400 bg-amber-500/15 py-10">
          <div className="text-5xl">🗣️</div>
          <div className="text-2xl font-extrabold text-amber-300">
            {t('نوبت خانواده‌ی شماست!', "It's your family's turn!")}
          </div>
          <p className="text-lg font-bold text-white leading-relaxed">
            {t('کلمه برای شما پنهان است. با صدای بلند حدس بزنید!', 'Word is hidden for you. Shout your guesses aloud!')}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="rounded-2xl bg-rose-600 border-2 border-rose-300 p-4 text-center flex items-center justify-center gap-2 font-extrabold text-xl shadow-xl">
            <VolumeX className="w-7 h-7 shrink-0" />
            <span>{t('ساکت! لو ندید 🤫', "Shhh! Don't spoil it 🤫")}</span>
          </div>
          <div className="card-panel text-center space-y-2 py-8">
            <div className="text-sm font-bold text-slate-400">{t('کلمه‌ی پانتومیم:', 'Charades word:')}</div>
            <div className="text-3xl font-extrabold text-white">{meta.word}</div>
            <div className="text-xs text-slate-400">
              {t(`سطح ${diffCfg.label} (${fmtNum(diffCfg.points)} امتیاز)`, `${diffCfg.label} (${fmtNum(diffCfg.points)} pts)`)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
