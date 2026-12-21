import type { HostSession, PlayerSession } from '../types/game';

const PLAYER_KEY = 'famparty_player_session';
const HOST_KEY = 'famparty_host_session';

export function savePlayerSession(session: PlayerSession): void {
  try {
    localStorage.setItem(PLAYER_KEY, JSON.stringify(session));
  } catch (err) {
    console.warn('Failed to persist player session:', err);
  }
}

export function loadPlayerSession(): PlayerSession | null {
  try {
    const raw = localStorage.getItem(PLAYER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PlayerSession;
    if (!parsed.roomId || !parsed.playerId || !parsed.playerToken) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearPlayerSession(): void {
  try {
    localStorage.removeItem(PLAYER_KEY);
  } catch {
    // ignore
  }
}

export function saveHostSession(session: HostSession): void {
  try {
    localStorage.setItem(HOST_KEY, JSON.stringify(session));
  } catch (err) {
    console.warn('Failed to persist host session:', err);
  }
}

export function loadHostSession(): HostSession | null {
  try {
    const raw = localStorage.getItem(HOST_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as HostSession;
    if (!parsed.roomId || !parsed.hostToken) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearHostSession(): void {
  try {
    localStorage.removeItem(HOST_KEY);
  } catch {
    // ignore
  }
}
