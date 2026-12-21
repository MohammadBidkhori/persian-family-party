import { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Crown, Trophy, Users } from 'lucide-react';
import type { Family, Player } from '../types/game';
import { computeFamilyStandings, computePlayerStandings } from '../lib/scoring';
import { toPersianDigits } from '../lib/persian';
import { FamilyBadge } from './FamilyBadge';

interface PodiumViewProps {
  families: Family[];
  players: Player[];
}

export function PodiumView({ families, players }: PodiumViewProps) {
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
        <h2 className="text-3xl font-extrabold text-amber-300">سکوی قهرمانی</h2>
        <p className="text-sm text-slate-300">تبریک به همه‌ی بازیکنان و خانواده‌های دوست‌داشتنی!</p>
      </div>

      {/* Champion Family */}
      {championFamily && (
        <div className="rounded-3xl border-2 border-amber-400/70 bg-gradient-to-br from-amber-500/25 via-surface-800 to-surface-900 p-5 text-center space-y-2 shadow-2xl">
          <div className="inline-flex items-center gap-2 text-amber-300 font-extrabold text-sm">
            <Crown className="w-5 h-5" />
            خانواده‌ی قهرمان امشب
          </div>
          <div className="text-3xl font-extrabold text-white">{championFamily.family.name}</div>
          <div className="text-lg font-bold text-amber-300">
            میانگین امتیاز: {toPersianDigits(championFamily.averageScore.toFixed(1))}
          </div>
          <div className="text-xs text-slate-300">
            ({toPersianDigits(championFamily.memberCount)} نفر عضو | مجموع امتیاز:{' '}
            {toPersianDigits(championFamily.totalScore)})
          </div>
        </div>
      )}

      {/* Top 3 Individual Players */}
      <div className="space-y-3">
        <h3 className="flex items-center gap-2 font-extrabold text-lg text-white">
          <Trophy className="w-5 h-5 text-amber-400" />
          قهرمانان فردی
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
                  {toPersianDigits(entry.player.score)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* All Families Ranked */}
      <div className="space-y-3">
        <h3 className="flex items-center gap-2 font-extrabold text-lg text-white">
          <Users className="w-5 h-5 text-sky-400" />
          رده‌بندی نهایی خانواده‌ها
        </h3>
        <div className="space-y-2">
          {familyStandings.map((item, idx) => (
            <div
              key={item.family.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-surface-800/80 px-4 py-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center font-bold text-xs shrink-0">
                  {toPersianDigits(idx + 1)}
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
                    {toPersianDigits(item.memberCount)} نفر عضو
                  </div>
                </div>
              </div>
              <div className="text-xl font-extrabold text-sky-300 tabular-nums shrink-0">
                {toPersianDigits(item.averageScore.toFixed(1))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
