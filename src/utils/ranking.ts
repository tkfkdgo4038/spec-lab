import type { DeviceType, LiveRankSummary, RankCategory } from '../types';

const PLAYER_ID_KEY = 'spec_lab_pid_v1';

export function getOrCreatePlayerId(): string {
  if (typeof window === 'undefined') return 'server_guest';
  try {
    const existing = localStorage.getItem(PLAYER_ID_KEY);
    if (existing && existing.length >= 8) return existing;
    const created =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `p_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`
        : `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(PLAYER_ID_KEY, created);
    return created;
  } catch {
    return `p_${Date.now().toString(36)}`;
  }
}

export async function fetchLeaderboard(category: RankCategory): Promise<LiveRankSummary | null> {
  try {
    const playerId = getOrCreatePlayerId();
    const res = await fetch(
      `/api/rank?category=${encodeURIComponent(category)}&playerId=${encodeURIComponent(playerId)}`,
      { cache: 'no-store' },
    );
    if (!res.ok) return null;
    return (await res.json()) as LiveRankSummary;
  } catch {
    return null;
  }
}

export async function submitRankScore(params: {
  category: RankCategory;
  raw: number;
  score: number;
  nickname: string;
  age?: number;
  device: DeviceType;
}): Promise<LiveRankSummary | null> {
  try {
    const playerId = getOrCreatePlayerId();
    const res = await fetch('/api/rank', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        playerId,
        category: params.category,
        raw: Math.round(params.raw),
        score: Math.round(params.score),
        nickname: params.nickname.trim() || '익명 피험자',
        age: params.age,
        device: params.device,
      }),
    });
    if (!res.ok) return null;
    return (await res.json()) as LiveRankSummary;
  } catch {
    return null;
  }
}

/** Returns HH:MM:SS remaining until next KST midnight (00:00 Asia/Seoul) */
export function getKstMidnightCountdown(now = new Date()): string {
  const kstMs = now.getTime() + 9 * 60 * 60 * 1000;
  const msInDay = 24 * 60 * 60 * 1000;
  const elapsedToday = ((kstMs % msInDay) + msInDay) % msInDay;
  const remainingSec = Math.max(0, Math.floor((msInDay - elapsedToday) / 1000));
  const h = Math.floor(remainingSec / 3600);
  const m = Math.floor((remainingSec % 3600) / 60);
  const s = remainingSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
