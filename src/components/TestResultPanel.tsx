import React, { useState } from 'react';
import { ArrowRight, Check, Crown, Flame, Radio, RotateCcw, Share2, Swords, Trophy } from 'lucide-react';
import type { ChallengePayload, DeviceType, LiveRankSummary, TestId } from '../types';
import {
  formatRawMetric,
  getAgeComparison,
  getTierByScore,
  isBetterRaw,
  MOBILE_REACTION_OFFSET_MS,
  rawToScore,
  scoreToPhysicalAge,
  scoreToTopPercent,
  TEST_MAP,
} from '../utils/scoring';
import { sound } from '../utils/sound';
import { ConfettiBurst } from './ConfettiBurst';

interface TestResultPanelProps {
  testId: TestId;
  raw: number;
  isNewBest: boolean;
  previousBest?: number;
  age?: number;
  device: DeviceType;
  details?: { label: string; value: string }[];
  challenger?: ChallengePayload | null;
  liveRank?: LiveRankSummary | null;
  nextTestId: TestId | null;
  onRetry: () => void;
  onNext: () => void;
  onGoHome: () => void;
  onOpenLeaderboard?: () => void;
  onShareSingle: () => Promise<boolean>;
}

export const TestResultPanel: React.FC<TestResultPanelProps> = ({
  testId,
  raw,
  isNewBest,
  previousBest,
  age,
  device,
  details,
  challenger,
  liveRank,
  nextTestId,
  onRetry,
  onNext,
  onGoHome,
  onOpenLeaderboard,
  onShareSingle,
}) => {
  const [copied, setCopied] = useState(false);
  const meta = TEST_MAP[testId];
  const score = rawToScore(testId, raw, device);
  const topPercent = scoreToTopPercent(score);
  const tier = getTierByScore(score);
  const physicalAge = scoreToPhysicalAge(score);
  const ageComp = age !== undefined ? getAgeComparison(age, physicalAge) : null;
  const showConfetti = isNewBest || score >= 88;
  const mobileCompensated = testId === 'reaction' && device === 'mobile';

  const challengerRaw = challenger?.raws[testId];
  const hasBattle = challenger && challengerRaw !== undefined;
  const didBeatChallenger = hasBattle ? isBetterRaw(testId, raw, challengerRaw) : false;
  const isTie = hasBattle ? Math.round(raw) === Math.round(challengerRaw) : false;

  const handleShare = async () => {
    sound.click();
    const ok = await onShareSingle();
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <div className="animate-float-up mx-auto w-full max-w-md space-y-4">
      <ConfettiBurst active={showConfetti} />
      {/* Main Tier Result Card */}
      <div
        className={`glass-panel relative overflow-hidden rounded-3xl p-6 text-center ${tier.border}`}
        style={{ boxShadow: `0 0 42px -12px ${tier.glow}` }}
      >
        <div
          className="pointer-events-none absolute -top-24 left-1/2 h-48 w-64 -translate-x-1/2 rounded-full blur-3xl opacity-30"
          style={{ backgroundColor: tier.color }}
        />

        <div className="relative flex items-center justify-center gap-2">
          <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold tracking-wider text-slate-300">
            {meta.name}
          </span>
          <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-slate-400">
            {device === 'mobile' ? '📱 모바일' : '🖥️ PC'}
          </span>
          {isNewBest && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 border border-amber-400/40 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
              <Flame className="h-3 w-3" /> NEW BEST
            </span>
          )}
        </div>

        {/* Big Raw Value */}
        <div className="relative mt-4">
          <div
            className="font-mono-num text-5xl font-extrabold tracking-tight sm:text-6xl"
            style={{ color: tier.color, textShadow: `0 0 28px ${tier.glow}` }}
          >
            {formatRawMetric(testId, raw)}
          </div>
          {previousBest !== undefined && !isNewBest && (
            <p className="mt-1 text-xs text-slate-400">
              내 최고 기록: <span className="font-mono-num text-slate-200">{formatRawMetric(testId, previousBest)}</span>
            </p>
          )}
          {mobileCompensated && (
            <p className="mt-1 text-[11px] font-medium text-cyan-300/80">
              📱 모바일 터치 지연 보정 (-{MOBILE_REACTION_OFFSET_MS}ms) 티어 반영됨
            </p>
          )}
        </div>

        {/* Tier Badge + Percentile */}
        <div className="relative mt-4 flex flex-col items-center gap-2">
          <div
            className={`inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r ${tier.badgeBg} px-4 py-1.5 text-slate-950 shadow-lg`}
          >
            <Trophy className="h-4 w-4" />
            <span className="font-display text-sm font-black tracking-wider">{tier.label}</span>
            <span className="text-xs font-extrabold opacity-80">({tier.krLabel})</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm">
            <span className="font-bold text-white">
              상위 <span className="font-mono-num text-cyan-300">{topPercent}%</span>
            </span>
            <span className="text-slate-600">|</span>
            <span className="text-slate-300">
              환산 <span className="font-mono-num font-bold text-white">{score}</span>/100점
            </span>
            <span className="text-slate-600">|</span>
            <span className="text-slate-300">
              피지컬 <span className="font-mono-num font-bold text-cyan-300">{physicalAge}세</span>
            </span>
          </div>

          {age !== undefined && ageComp && (
            <div className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-[11px] font-bold">
              <span className="text-slate-300">실제 {age}세</span>
              <span className="text-slate-600">·</span>
              <span
                className={
                  ageComp.tone === 'younger'
                    ? 'text-emerald-300'
                    : ageComp.tone === 'older'
                      ? 'text-rose-300'
                      : 'text-cyan-200'
                }
              >
                {ageComp.label}
              </span>
            </div>
          )}

          <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-300/90">{tier.taunt}</p>

          {/* Real-Time True Percentile & Daily Rank Strip */}
          {liveRank && liveRank.myRank !== null && (
            <button
              type="button"
              onClick={() => {
                sound.click();
                onOpenLeaderboard?.();
              }}
              className="mt-3 flex w-full items-center justify-between gap-2 rounded-2xl border border-amber-400/35 bg-amber-500/10 px-3.5 py-2.5 text-left transition hover:bg-amber-500/15"
            >
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <Radio className="h-3.5 w-3.5 animate-pulse text-emerald-300" />
                <span className="font-bold text-white">
                  실시간 <span className="font-mono-num text-amber-200">{liveRank.totalPlayers.toLocaleString()}명</span> 중{' '}
                  <span className="font-mono-num text-cyan-300">#{liveRank.myRank}위</span>
                </span>
                {liveRank.realTopPercent !== null && (
                  <span className="rounded-full bg-cyan-400/20 px-2 py-0.5 font-mono-num text-[10px] font-extrabold text-cyan-200">
                    진짜 상위 {liveRank.realTopPercent}%
                  </span>
                )}
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-extrabold text-amber-300">
                <Crown className="h-3.5 w-3.5" /> TOP 50 →
              </span>
            </button>
          )}
        </div>

        {/* VS Challenger Banner */}
        {hasBattle && (
          <div
            className={`relative mt-5 rounded-2xl border p-3.5 text-left ${
              didBeatChallenger
                ? 'border-emerald-400/40 bg-emerald-500/10'
                : isTie
                  ? 'border-amber-400/40 bg-amber-500/10'
                  : 'border-rose-400/40 bg-rose-500/10'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Swords
                  className={`h-4 w-4 ${
                    didBeatChallenger ? 'text-emerald-300' : isTie ? 'text-amber-300' : 'text-rose-300'
                  }`}
                />
                <span className="text-xs font-bold text-white">
                  vs {challenger.name} ({formatRawMetric(testId, challengerRaw)})
                </span>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                  didBeatChallenger
                    ? 'bg-emerald-400/20 text-emerald-300'
                    : isTie
                      ? 'bg-amber-400/20 text-amber-300'
                      : 'bg-rose-400/20 text-rose-300'
                }`}
              >
                {didBeatChallenger ? '🏆 승리!' : isTie ? '🤝 무승부' : '😤 패배'}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-300">
              {didBeatChallenger
                ? `${challenger.name}님의 기록을 깨부쉈습니다! 반격 도전장을 보내보세요.`
                : isTie
                  ? `소름 돋는 동점! 한 번만 더 하면 확실히 이깁니다.`
                  : `${challenger.name}님에게 아쉽게 밀렸습니다. 바로 재도전해서 설욕하세요!`}
            </p>
          </div>
        )}

        {/* Round Breakdown */}
        {details && details.length > 0 && (
          <div className="relative mt-5 grid grid-cols-3 gap-2 border-t border-white/10 pt-4 sm:grid-cols-5">
            {details.map((d, idx) => (
              <div key={idx} className="rounded-xl bg-white/[0.04] px-2 py-2">
                <div className="text-[10px] text-slate-400">{d.label}</div>
                <div className="font-mono-num mt-0.5 text-xs font-bold text-slate-100">{d.value}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => {
            sound.click();
            onRetry();
          }}
          className="flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.07] py-3.5 text-sm font-bold text-white transition active:scale-[0.98] hover:bg-white/[0.12]"
        >
          <RotateCcw className="h-4 w-4" />
          바로 재도전
        </button>

        <button
          type="button"
          onClick={handleShare}
          className="flex items-center justify-center gap-2 rounded-2xl border border-cyan-400/35 bg-cyan-500/15 py-3.5 text-sm font-bold text-cyan-200 transition active:scale-[0.98] hover:bg-cyan-500/25"
        >
          {copied ? <Check className="h-4 w-4 text-emerald-300" /> : <Share2 className="h-4 w-4" />}
          {copied ? '도전장 복사됨!' : '도전장 복사'}
        </button>
      </div>

      <button
        type="button"
        onClick={() => {
          sound.click();
          onNext();
        }}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-400 py-4 text-sm font-extrabold text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.35)] transition active:scale-[0.98] hover:brightness-110"
      >
        {nextTestId ? (
          <>
            다음 종목: {TEST_MAP[nextTestId].name}
            <ArrowRight className="h-4 w-4" />
          </>
        ) : (
          <>
            🏆 종합 오각형 티어표 확인하기
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </button>

      <button
        type="button"
        onClick={() => {
          sound.click();
          onGoHome();
        }}
        className="w-full py-2 text-center text-xs font-medium text-slate-400 transition hover:text-slate-200"
      >
        메인 허브로 돌아가기
      </button>
    </div>
  );
};
