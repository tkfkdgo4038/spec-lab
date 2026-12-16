import React, { useCallback, useEffect, useState } from 'react';
import {
  Crown,
  Flame,
  Play,
  Radio,
  RefreshCw,
  TimerReset,
  Trophy,
  Users,
} from 'lucide-react';
import type { LiveRankSummary, RankCategory, TestId } from '../types';
import { formatRawMetric, getTierByScore, TEST_LIST } from '../utils/scoring';
import {
  fetchLeaderboard,
  getKstMidnightCountdown,
  getOrCreatePlayerId,
} from '../utils/ranking';
import { sound } from '../utils/sound';

interface LeaderboardViewProps {
  initialCategory?: RankCategory;
  onStartTest: (id: TestId) => void;
  onGoHome: () => void;
}

const TABS: { id: RankCategory; label: string; emoji: string }[] = [
  { id: 'overall', label: '종합', emoji: '🏆' },
  { id: 'reaction', label: '순발력', emoji: '⚡' },
  { id: 'memory', label: '기억력', emoji: '🧠' },
  { id: 'color', label: '눈썰미', emoji: '👁️' },
  { id: 'sense', label: '5.00초', emoji: '⏱️' },
  { id: 'stroop', label: '뇌지컬', emoji: '🎯' },
];

function formatCategoryRaw(category: RankCategory, raw: number): string {
  if (category === 'overall') return `${Math.round(raw)}점`;
  return formatRawMetric(category, raw);
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  initialCategory = 'overall',
  onStartTest,
  onGoHome,
}) => {
  const [category, setCategory] = useState<RankCategory>(initialCategory);
  const [data, setData] = useState<LiveRankSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [countdown, setCountdown] = useState(() => getKstMidnightCountdown());
  const myPlayerId = getOrCreatePlayerId();

  const load = useCallback(async (cat: RankCategory) => {
    setLoading(true);
    const res = await fetchLeaderboard(cat);
    setData(res);
    setLoading(false);
  }, []);

  useEffect(() => {
    load(category);
  }, [category, load]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(getKstMidnightCountdown());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const top3 = data?.top50.slice(0, 3) ?? [];
  const rest = data?.top50.slice(3) ?? [];
  const targetTestToPlay: TestId = category === 'overall' ? 'reaction' : category;

  return (
    <div className="animate-float-up mx-auto w-full max-w-xl space-y-4">
      {/* Header Banner */}
      <div className="glass-panel relative overflow-hidden rounded-3xl border-amber-400/30 p-5">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-amber-400/15 blur-3xl" />

        <div className="relative flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-amber-400/40 bg-amber-400/15 text-amber-300">
              <Crown className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-black text-white">일간 TOP 50 랭킹</h1>
                {data && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                      data.mode === 'live'
                        ? 'border border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                        : 'border border-amber-400/35 bg-amber-500/15 text-amber-200'
                    }`}
                  >
                    <Radio className="h-2.5 w-2.5 animate-pulse" />
                    {data.mode === 'live' ? 'LIVE' : 'LOCAL'}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                {data?.dateKst ?? '오늘'} (KST) 실시간 순위 · 매일 자정 초기화
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.click();
              load(category);
            }}
            aria-label="랭킹 새로고침"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.06] px-3 py-1.5 text-xs font-bold text-slate-200 transition hover:bg-white/10"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-cyan-300' : ''}`} />
            새로고침
          </button>
        </div>

        {/* Live Stats Strip */}
        <div className="relative mt-4 grid grid-cols-2 gap-2.5">
          <div className="flex items-center gap-2 rounded-2xl bg-white/[0.04] px-3.5 py-2.5">
            <Users className="h-4 w-4 text-cyan-300" />
            <div>
              <div className="text-[10px] text-slate-400">누적 참여 / 오늘</div>
              <div className="font-mono-num text-xs font-extrabold text-white">
                {data ? `${data.totalPlayers.toLocaleString()}명 / 오늘 ${data.dailyTotal.toLocaleString()}명` : '-'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-2xl bg-white/[0.04] px-3.5 py-2.5">
            <TimerReset className="h-4 w-4 text-amber-300" />
            <div>
              <div className="text-[10px] text-slate-400">일간 리셋까지</div>
              <div className="font-mono-num text-xs font-extrabold text-amber-200">{countdown}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {TABS.map((t) => {
          const active = category === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                sound.click();
                setCategory(t.id);
              }}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-xs font-extrabold transition ${
                active
                  ? 'border-cyan-400/60 bg-cyan-400/20 text-cyan-100 shadow-[0_0_16px_rgba(34,211,238,0.2)]'
                  : 'border-white/10 bg-white/[0.04] text-slate-400 hover:bg-white/[0.08] hover:text-slate-200'
              }`}
            >
              <span>{t.emoji}</span>
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* My Real-Time Standing Bar */}
      {data && (
        <div
          className={`rounded-2xl border p-3.5 ${
            data.myDailyRank !== null
              ? 'border-cyan-400/40 bg-cyan-500/10'
              : 'border-white/10 bg-white/[0.03]'
          }`}
        >
          {data.myDailyRank !== null ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-cyan-300" />
                <span className="text-xs font-extrabold text-white">
                  내 실시간 순위: 오늘{' '}
                  <span className="font-mono-num text-cyan-300">#{data.myDailyRank}위</span>
                </span>
                {data.realTopPercent !== null && (
                  <span className="rounded-full bg-cyan-400/20 px-2 py-0.5 font-mono-num text-[11px] font-extrabold text-cyan-200">
                    진짜 상위 {data.realTopPercent}%
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.click();
                  onStartTest(targetTestToPlay);
                }}
                className="text-xs font-bold text-cyan-300 hover:underline"
              >
                기록 경신하기 →
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-slate-300">
                아직 오늘 <strong className="text-white">{TABS.find((t) => t.id === category)?.label}</strong>{' '}
                랭킹에 등록되지 않았어요!
              </span>
              <button
                type="button"
                onClick={() => {
                  sound.click();
                  onStartTest(targetTestToPlay);
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-cyan-400 px-3 py-1.5 text-xs font-extrabold text-slate-950"
              >
                <Play className="h-3 w-3 fill-current" /> 측정하고 등록
              </button>
            </div>
          )}
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && !data && (
        <div className="glass-panel rounded-3xl p-8 text-center text-xs text-slate-400">
          실시간 랭킹을 불러오는 중...
        </div>
      )}

      {/* Top 3 Podium */}
      {data && top3.length > 0 && (
        <div className="grid grid-cols-3 gap-2.5">
          {top3.map((entry, idx) => {
            const tier = getTierByScore(entry.score);
            const isMe = entry.playerId === myPlayerId;
            const medals = ['🥇', '🥈', '🥉'];
            const borders = [
              'border-amber-300/60 bg-gradient-to-b from-amber-500/15 to-slate-950/90',
              'border-slate-300/45 bg-gradient-to-b from-slate-400/15 to-slate-950/90',
              'border-orange-400/45 bg-gradient-to-b from-orange-500/15 to-slate-950/90',
            ];
            return (
              <div
                key={entry.playerId}
                className={`relative flex flex-col items-center rounded-2xl border p-3 text-center ${borders[idx]} ${
                  isMe ? 'ring-2 ring-cyan-400' : ''
                }`}
              >
                <span className="text-xl">{medals[idx]}</span>
                <div className="mt-1 flex max-w-full items-center gap-1">
                  <span className="truncate text-xs font-extrabold text-white">{entry.nickname}</span>
                  {isMe && (
                    <span className="rounded bg-cyan-400 px-1 text-[9px] font-black text-slate-950">
                      ME
                    </span>
                  )}
                </div>
                <span className="text-[10px] text-slate-400">
                  {entry.age ? `${entry.age}세 · ` : ''}
                  {entry.device === 'mobile' ? '📱' : '🖥️'}
                </span>
                <div
                  className="font-mono-num mt-2 text-base font-black"
                  style={{ color: tier.color }}
                >
                  {formatCategoryRaw(category, entry.raw)}
                </div>
                <span
                  className="mt-1 rounded-md px-1.5 py-0.5 text-[9px] font-extrabold text-slate-950"
                  style={{ backgroundColor: tier.color }}
                >
                  {tier.krLabel}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Ranks #4 ~ #50 */}
      {data && (
        <div className="glass-panel overflow-hidden rounded-3xl">
          <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3 text-[11px] font-bold text-slate-400">
            <span>순위 · 플레이어</span>
            <span>티어 · 기록</span>
          </div>

          {rest.length === 0 && top3.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              오늘의 첫 1등 주인공이 되어보세요!
            </div>
          ) : (
            <div className="max-h-[420px] divide-y divide-white/[0.05] overflow-y-auto">
              {rest.map((entry) => {
                const tier = getTierByScore(entry.score);
                const isMe = entry.playerId === myPlayerId;
                return (
                  <div
                    key={entry.playerId}
                    className={`flex items-center justify-between gap-3 px-4 py-2.5 text-xs ${
                      isMe ? 'bg-cyan-500/15' : 'hover:bg-white/[0.02]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="font-mono-num w-7 text-center font-extrabold text-slate-400">
                        #{entry.rank}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-bold text-white">{entry.nickname}</span>
                          {entry.age && (
                            <span className="text-[11px] text-slate-400">({entry.age}세)</span>
                          )}
                          <span className="text-[11px]">
                            {entry.device === 'mobile' ? '📱' : '🖥️'}
                          </span>
                          {isMe && (
                            <span className="rounded bg-cyan-400 px-1.5 py-0.5 text-[9px] font-black text-slate-950">
                              ME
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className="rounded-md px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950"
                        style={{ backgroundColor: tier.color }}
                      >
                        {tier.krLabel}
                      </span>
                      <span className="font-mono-num w-16 text-right font-extrabold text-white">
                        {formatCategoryRaw(category, entry.raw)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Local Mode Note */}
      {data?.mode === 'local' && (
        <div className="rounded-2xl border border-amber-400/20 bg-amber-500/[0.06] px-4 py-3 text-[11px] leading-relaxed text-amber-200/90">
          <strong className="text-amber-200">💡 로컬 테스트 랭킹 모드:</strong> 현재 로컬 서버 메모리에서
          실시간으로 동작 중입니다. Vercel 배포 후 <strong>Upstash Redis</strong>(무료 티어) 환경변수만 연결하면
          코드 수정 없이 전 세계 유저가 공유하는 <strong>LIVE 일간 TOP 50</strong>으로 자동 전환됩니다.
        </div>
      )}

      {/* Quick Test Shortcuts */}
      <div className="flex items-center justify-between pt-1 text-xs text-slate-400">
        <button type="button" onClick={onGoHome} className="hover:text-white">
          ← 메인 허브로
        </button>
        <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
          <Trophy className="h-3.5 w-3.5" /> {TEST_LIST.length}종목 + 종합 랭킹 지원
        </span>
      </div>
    </div>
  );
};
