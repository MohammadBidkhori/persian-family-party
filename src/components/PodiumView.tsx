import { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Crown, Trophy, Users } from 'lucide-react';
import type { Family, Player } from '../types/game';
import { computeFamilyStandings, computePlayerStandings } from '../lib/scoring';
import { useI18n } from '../lib/i18n';
import { FamilyBadge } from './FamilyBadge';

interface PodiumViewProps {
  families: Family[];
  players: Player[];
}

export function PodiumView({ families, players }: PodiumViewProps) {
  const { t, fmtNum } = useI18n();
  const familyStandings = computeFamilyStandings(families, players);
  const playerStandings = computePlayerStandings(players, families);
  const top3Players = playerStandings.slice(0, 3);
  const championFamily = familyStandings[0];

  useEffect(() => {
    const end = Date.now() + 2800;
    const fire = () => {
      confetti({
        particleCount: 45,
        spread: 70,
        origin: { y: 0.6 },
      });
      if (Date.now() < end) {
        window.setTimeout(fire, 700);
      }
    };
    fire();
  }, []);

  return (
    <div className="space-y-6 animate-pop-in">
      <div className="text-center space-y-2">
        <div className="text-5xl">🎉🏆🎉</div>
        <h2 className="text-3xl font-extrabold text-amber-300">{t('سکوی قهرمانی', 'Final Podium')}</h2>
        <p className="text-sm text-slate-300">
          {t('تبریک به همه‌ی بازیکنان و خانواده‌های دوست‌داشتنی!', 'Congratulations to all players and families!')}
        </p>
      </div>

      {championFamily && (
        <div className="rounded-3xl border-2 border-amber-400/70 bg-gradient-to-br from-amber-500/25 via-surface-800 to-surface-900 p-5 text-center space-y-2 shadow-2xl">
          <div className="inline-flex items-center gap-2 text-amber-300 font-extrabold text-sm">
            <Crown className="w-5 h-5" />
            {t('خانواده‌ی قهرمان امشب', 'Champion Family')}
          </div>
          <div className="text-3xl font-extrabold text-white">{championFamily.family.name}</div>
          <div className="text-lg font-bold text-amber-300">
            {t('میانگین امتیاز:', 'Average Score:')} {fmtNum(championFamily.averageScore.toFixed(1))}
          </div>
          <div className="text-xs text-slate-300">
            {t(
              `(${fmtNum(championFamily.memberCount)} نفر عضو | مجموع امتیاز: ${fmtNum(championFamily.totalScore)})`,
              `(${fmtNum(championFamily.memberCount)} members | Total: ${fmtNum(championFamily.totalScore)})`
            )}
          </div>
        </div>
      )}

      <div className="space-y-3">
        <h3 className="flex items-center gap-2 font-extrabold text-lg text-white">
          <Trophy className="w-5 h-5 text-amber-400" />
          {t('قهرمانان فردی', 'Top 3 Players')}
        </h3>
        <div className="grid grid-cols-1 gap-2.5">
          {top3Players.map((entry, idx) => {
            const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉';
            const style =
              idx === 0
                ? 'border-amber-400/70 bg-amber-500/15'
                : idx === 1
                ? 'border-slate-300/50 bg-slate-400/10'
                : 'border-orange-500/50 bg-orange-500/10';
            return (
              <div
                key={entry.player.id}
                className={`flex items-center justify-between gap-3 rounded-2xl border p-4 ${style}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-3xl shrink-0">{medal}</span>
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-extrabold text-lg truncate">{entry.player.name}</div>
                    {entry.family && (
                      <FamilyBadge name={entry.family.name} color={entry.family.color} size="sm" />
                    )}
                  </div>
                </div>
                <div className="text-2xl font-extrabold text-amber-300 tabular-nums shrink-0">
                  {fmtNum(entry.player.score)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="flex items-center gap-2 font-extrabold text-lg text-white">
          <Users className="w-5 h-5 text-sky-400" />
          {t('رده‌بندی نهایی خانواده‌ها', 'Family Rankings')}
        </h3>
        <div className="space-y-2">
          {familyStandings.map((item, idx) => (
            <div
              key={item.family.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-surface-800/80 px-4 py-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center font-bold text-xs shrink-0">
                  {fmtNum(idx + 1)}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: item.family.color }}
                    />
                    <span className="font-bold truncate">{item.family.name}</span>
                  </div>
                  <div className="text-xs text-slate-400">
                    {t(`${fmtNum(item.memberCount)} نفر عضو`, `${fmtNum(item.memberCount)} members`)}
                  </div>
                </div>
              </div>
              <div className="text-xl font-extrabold text-sky-300 tabular-nums shrink-0">
                {fmtNum(item.averageScore.toFixed(1))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
