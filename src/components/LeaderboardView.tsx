import { useState } from 'react';
import { Trophy, Users } from 'lucide-react';
import type { Family, Player } from '../types/game';
import { computeFamilyStandings, computePlayerStandings } from '../lib/scoring';
import { useI18n } from '../lib/i18n';
import { FamilyBadge } from './FamilyBadge';

interface LeaderboardViewProps {
  families: Family[];
  players: Player[];
  highlightPlayerId?: string;
  compact?: boolean;
}

export function LeaderboardView({
  families,
  players,
  highlightPlayerId,
  compact = false,
}: LeaderboardViewProps) {
  const { t, fmtNum } = useI18n();
  const [tab, setTab] = useState<'families' | 'players'>('families');
  const familyStandings = computeFamilyStandings(families, players);
  const playerStandings = computePlayerStandings(players, families);

  return (
    <div className="space-y-4 animate-pop-in">
      <div className="text-center space-y-1">
        <div className="inline-flex items-center gap-2 text-amber-300 font-extrabold text-2xl">
          <Trophy className="w-7 h-7" />
          <span>{t('جدول امتیازات', 'Leaderboard')}</span>
        </div>
        <p className="text-xs text-slate-400">
          {t(
            'امتیاز هر خانواده بر اساس میانگین امتیاز اعضا محاسبه می‌شود تا عدالت حفظ شود.',
            'Family score is dynamically averaged across members so every family competes fairly.'
          )}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 bg-surface-800 p-1.5 rounded-2xl">
        <button
          type="button"
          onClick={() => setTab('families')}
          className={`min-h-[48px] rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-colors ${
            tab === 'families' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-white/5'
          }`}
        >
          <Users className="w-4 h-4" />
          {t('امتیاز خانواده‌ها', 'Families')}
        </button>
        <button
          type="button"
          onClick={() => setTab('players')}
          className={`min-h-[48px] rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-colors ${
            tab === 'players' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-white/5'
          }`}
        >
          <Trophy className="w-4 h-4" />
          {t('امتیاز فردی', 'Players')}
        </button>
      </div>

      {tab === 'families' ? (
        <div className="space-y-2.5">
          {familyStandings.map((item, idx) => (
            <div
              key={item.family.id}
              className={`flex items-center justify-between gap-3 rounded-2xl p-4 border ${
                idx === 0
                  ? 'bg-amber-500/15 border-amber-400/50'
                  : 'bg-surface-800/80 border-white/10'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center font-extrabold text-sm shrink-0">
                  {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : fmtNum(idx + 1)}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: item.family.color }}
                    />
                    <span className="font-bold text-base truncate">{item.family.name}</span>
                  </div>
                  <div className="text-xs text-slate-400">
                    {t(
                      `${fmtNum(item.memberCount)} نفر عضو | مجموع: ${fmtNum(item.totalScore)}`,
                      `${fmtNum(item.memberCount)} members | Total: ${fmtNum(item.totalScore)}`
                    )}
                  </div>
                </div>
              </div>
              <div className="text-end shrink-0">
                <div className="text-2xl font-extrabold text-amber-300 tabular-nums">
                  {fmtNum(item.averageScore.toFixed(1))}
                </div>
                <div className="text-[11px] text-slate-400">{t('میانگین', 'Avg')}</div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className={`space-y-2 ${compact ? 'max-h-[340px] overflow-y-auto px-1' : ''}`}>
          {playerStandings.slice(0, compact ? 15 : 50).map((entry) => {
            const isMe = entry.player.id === highlightPlayerId;
            return (
              <div
                key={entry.player.id}
                className={`flex items-center justify-between gap-3 rounded-2xl px-4 py-3 border ${
                  isMe
                    ? 'bg-indigo-500/25 border-indigo-400/60'
                    : 'bg-surface-800/80 border-white/10'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center font-bold text-xs shrink-0">
                    {entry.rank === 1
                      ? '🥇'
                      : entry.rank === 2
                      ? '🥈'
                      : entry.rank === 3
                      ? '🥉'
                      : fmtNum(entry.rank)}
                  </span>
                  <div className="min-w-0 flex flex-col gap-0.5">
                    <span className="font-bold truncate">
                      {entry.player.name} {isMe ? t('(شما)', '(You)') : ''}
                    </span>
                    {entry.family && (
                      <FamilyBadge name={entry.family.name} color={entry.family.color} size="sm" />
                    )}
                  </div>
                </div>
                <div className="text-xl font-extrabold text-emerald-300 tabular-nums shrink-0">
                  {fmtNum(entry.player.score)}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
