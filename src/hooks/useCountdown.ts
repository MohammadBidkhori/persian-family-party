import { useEffect, useState } from 'react';

interface CountdownResult {
  remainingSec: number;
  remainingMs: number;
  progress: number;
  isExpired: boolean;
}

export function useCountdown(
  timerEndsAt: string | null,
  durationSec: number,
  offsetMs: number
): CountdownResult {
  const [nowMs, setNowMs] = useState(() => Date.now() + offsetMs);

  useEffect(() => {
    if (!timerEndsAt) return;
    setNowMs(Date.now() + offsetMs);
    const id = window.setInterval(() => {
      setNowMs(Date.now() + offsetMs);
    }, 100);
    return () => window.clearInterval(id);
  }, [timerEndsAt, offsetMs]);

  if (!timerEndsAt) {
    return { remainingSec: 0, remainingMs: 0, progress: 0, isExpired: false };
  }

  const endMs = new Date(timerEndsAt).getTime();
  const remainingMs = Math.max(0, endMs - nowMs);
  const totalMs = Math.max(1000, durationSec * 1000);
  const progress = Math.min(1, Math.max(0, remainingMs / totalMs));
  const remainingSec = Math.ceil(remainingMs / 1000);

  return {
    remainingSec,
    remainingMs,
    progress,
    isExpired: remainingMs <= 0,
  };
}
