import { Bomb } from 'lucide-react';
import type { Family, Player, Room, Submission } from '../types/game';
import { toPersianDigits } from '../lib/persian';
import { TimerBar } from '../components/TimerBar';
import { FamilyBadge } from '../components/FamilyBadge';

interface Game4BombProps {
  room: Room;
  players: Player[];
  families: Family[];
  myPlayer?: Player;
  mySubmission?: Submission;
  offsetMs: number;
  isDisplayOnly?: boolean;
  onSubmit?: (payload: Record<string, unknown>) => Promise<void>;
}

export function Game4Bomb({
  room,
  players,
  families,
  offsetMs,
  isDisplayOnly = false,
}: Game4BombProps) {
  const meta = room.round_meta;
  const activePlayer = players.find((p) => p.id === room.active_player_id);
  const activeFamily = families.find((f) => f.id === room.active_family_id);
  const durationSec = meta.duration_sec ?? 10;

  if (room.phase === 'INTRO') {
    return (
      <div className="card-panel text-center space-y-3 animate-pop-in">
        <div className="text-5xl">💣</div>
        <h2 className="text-2xl font-extrabold text-orange-300">اسم فامیل</h2>
        <p className="text-slate-300 text-sm leading-7">
          توی زمان تعیین‌شده با صدای بلند اسم‌ها رو بگو!
          <br />
          اگر میزبان تأیید کنه درست گفتی <span className="text-amber-300 font-bold">+۲۰ امتیاز</span> می‌گیری (بدون رأی‌گیری).
        </p>
      </div>
    );
  }

  const promptText = `توی ${toPersianDigits(durationSec)} ثانیه ${toPersianDigits(meta.required_count ?? 3)} تا ${
    meta.category ?? ''
  } با حرف «${meta.letter ?? ''}» بگو!`;

  if (room.phase === 'REVEAL') {
    const passed = Boolean(meta.passed);
    return (
      <div className="card-panel text-center space-y-4 animate-pop-in">
        <div className="text-5xl">{passed ? '🎉' : '💥'}</div>
        <h3 className={`text-2xl font-extrabold ${passed ? 'text-emerald-300' : 'text-rose-400'}`}>
          {passed
            ? `قبول شد! +۲۰ امتیاز برای ${activePlayer?.name ?? ''}`
            : 'وقت تمام شد / رد شد! امتیازی ثبت نشد'}
        </h3>
        <p className="text-sm text-slate-300">{promptText}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-pop-in">
      <div className="card-panel text-center space-y-4 border-2 border-orange-500/60 bg-gradient-to-b from-orange-500/20 to-surface-900">
        <div className="flex items-center justify-center gap-2 flex-wrap">
          <span className="font-bold text-slate-300">نوبت:</span>
          <span className="text-xl font-extrabold text-white">{activePlayer?.name ?? '—'}</span>
          {activeFamily && <FamilyBadge name={activeFamily.name} color={activeFamily.color} size="sm" />}
        </div>

        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-orange-500/25 border-2 border-orange-400 animate-bomb-pulse mx-auto">
          <Bomb className="w-10 h-10 text-orange-300" />
        </div>

        <h3 className={`font-extrabold leading-relaxed ${isDisplayOnly ? 'text-3xl' : 'text-2xl'}`}>
          {promptText}
        </h3>

        <div className="inline-flex items-center justify-center px-6 py-2 rounded-2xl bg-surface-800 border border-white/15 text-4xl font-extrabold text-amber-300">
          {meta.letter}
        </div>

        <TimerBar timerEndsAt={room.timer_ends_at} durationSec={durationSec} offsetMs={offsetMs} size="large" />
      </div>
    </div>
  );
}
