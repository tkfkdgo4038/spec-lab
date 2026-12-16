import React from 'react';
import {
  ArrowRight,
  Brain,
  ChevronRight,
  Clock,
  Crown,
  Eye,
  Flame,
  Info,
  Sparkles,
  Swords,
  Trophy,
  UserRound,
  X,
  Zap,
} from 'lucide-react';
import type { ChallengePayload, DeviceType, ScoreMap, TestId } from '../types';
import {
  computeOverall,
  formatRawMetric,
  getTierByScore,
  isBetterRaw,
  TEST_LIST,
  TIERS,
} from '../utils/scoring';
import { challengeToScoreMap } from '../utils/challenge';
import { sound } from '../utils/sound';
import { AdBannerSlot } from './AdBannerSlot';
import { RadarChart } from './RadarChart';

interface HomeHubProps {
  nickname: string;
  onChangeNickname: (val: string) => void;
  ageInput: string;
  onChangeAgeInput: (val: string) => void;
  device: DeviceType;
  scores: ScoreMap;
  challenger: ChallengePayload | null;
  onDismissChallenge: () => void;
  onStartTest: (id: TestId) => void;
  onOpenResult: () => void;
  onOpenLeaderboard: () => void;
}

const ICONS: Record<TestId, React.ReactNode> = {
  reaction: <Zap className="h-5 w-5" />,
  memory: <Brain className="h-5 w-5" />,
  color: <Eye className="h-5 w-5" />,
  sense: <Clock className="h-5 w-5" />,
  stroop: <Sparkles className="h-5 w-5" />,
};

export const HomeHub: React.FC<HomeHubProps> = ({
  nickname,
  onChangeNickname,
  ageInput,
  onChangeAgeInput,
  device,
  scores,
  challenger,
  onDismissChallenge,
  onStartTest,
  onOpenResult,
  onOpenLeaderboard,
}) => {
  const overall = computeOverall(scores);
  const challengerMap = challenger ? challengeToScoreMap(challenger) : null;
  const challengerOverall = challengerMap ? computeOverall(challengerMap) : null;

  const firstUnfinished = TEST_LIST.find((t) => !scores[t.id])?.id ?? 'reaction';

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      {/* Incoming Friend Challenge Banner */}
      {challenger && challengerOverall && (
        <div className="animate-float-up relative overflow-hidden rounded-3xl border border-fuchsia-400/45 bg-gradient-to-r from-fuchsia-950/75 via-purple-950/70 to-indigo-950/75 p-4 shadow-[0_0_32px_rgba(217,70,239,0.22)]">
          <button
            type="button"
            onClick={onDismissChallenge}
            aria-label="도전장 닫기"
            className="absolute right-3 top-3 rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-start gap-3 pr-6">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-fuchsia-500/20 border border-fuchsia-400/40 text-fuchsia-300">
              <Swords className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold tracking-wider text-fuchsia-300 uppercase">
                  CHALLENGE RECEIVED
                </span>
                <span className="rounded-full bg-fuchsia-400/20 px-2 py-0.5 text-[10px] font-bold text-fuchsia-200">
                  {challenger.device === 'mobile' ? '📱 모바일 기록' : '🖥️ PC 기록'}
                </span>
              </div>
              <p className="mt-1 text-sm font-extrabold text-white">
                {challenger.name}
                {challenger.age ? `(${challenger.age}세)` : ''}님의 도전장 도착! ({challengerOverall.tier.krLabel} · 상위{' '}
                {challengerOverall.topPercent}%)
              </p>
              <p className="mt-0.5 text-xs text-slate-300">
                아래 종목을 플레이하면 {challenger.name}님의 기록과 실시간 VS 대결이 진행됩니다.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <section className="glass-panel relative overflow-hidden rounded-3xl p-6 sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-cyan-400/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-16 h-48 w-48 rounded-full bg-purple-500/15 blur-3xl" />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-[11px] font-bold text-cyan-300">
              <Flame className="h-3.5 w-3.5" />
              단톡방 피지컬 서열 정리 · 5종 측정
            </div>
            <h1 className="text-2xl font-black leading-tight tracking-tight text-white sm:text-3xl">
              내 순발력·기억력·센스,
              <br />
              <span className="bg-gradient-to-r from-cyan-300 via-sky-300 to-purple-300 bg-clip-text text-transparent">
                상위 몇 % 티어일까?
              </span>
            </h1>
            <p className="max-w-md text-xs leading-relaxed text-slate-300 sm:text-sm">
              종목당 20~30초! 5가지 피지컬 테스트를 깨고 나만의{' '}
              <strong className="text-white">오각형 티어표</strong>와{' '}
              <strong className="text-cyan-300">친구 도전장</strong>을 발급받으세요.
            </p>
          </div>

          {overall.completedCount > 0 && (
            <div className="shrink-0 sm:w-44">
              <RadarChart
                scores={scores}
                challengerScores={challengerMap}
                challengerName={challenger?.name}
                size={185}
              />
            </div>
          )}
        </div>

        {/* Quick Profile Input (Nickname + Age) */}
        <div className="relative mt-5 rounded-2xl border border-white/10 bg-slate-950/60 p-3">
          <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-slate-400">
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <UserRound className="h-3.5 w-3.5 text-cyan-400" />
              내 프로필 입력 <span className="text-slate-500">(선택 · 결과 카드 &amp; 피지컬 나이 비교에 반영)</span>
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_140px]">
            <input
              id="home-nickname"
              name="nickname"
              type="text"
              maxLength={12}
              value={nickname}
              onChange={(e) => onChangeNickname(e.target.value)}
              placeholder="닉네임 (예: 민수)"
              aria-label="닉네임"
              className="w-full rounded-xl border border-white/12 bg-slate-900/90 px-3.5 py-2 text-sm font-bold text-white placeholder-slate-500 outline-none transition focus:border-cyan-400"
            />
            <div className="relative flex items-center">
              <input
                id="home-age"
                name="age"
                type="text"
                inputMode="numeric"
                maxLength={3}
                value={ageInput}
                onChange={(e) => onChangeAgeInput(e.target.value.replace(/[^0-9]/g, ''))}
                placeholder="나이"
                aria-label="나이"
                className="font-mono-num w-full rounded-xl border border-white/12 bg-slate-900/90 py-2 pl-3.5 pr-9 text-sm font-bold text-white placeholder-slate-500 outline-none transition focus:border-cyan-400"
              />
              <span className="pointer-events-none absolute right-3 text-xs font-bold text-slate-400">
                세
              </span>
            </div>
          </div>
        </div>

        {/* Progress & Primary CTA */}
        <div className="relative mt-5 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-300">
              측정 진행률{' '}
              <span className="font-mono-num font-bold text-cyan-300">
                {overall.completedCount} / 5
              </span>
            </span>
            <span className="text-[11px] text-slate-400">
              현재 환경: {device === 'mobile' ? '📱 모바일 터치' : '🖥️ PC 마우스/키보드'}
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-purple-400 to-rose-400 transition-all duration-500"
              style={{ width: `${(overall.completedCount / 5) * 100}%` }}
            />
          </div>

          <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                sound.click();
                if (overall.completedCount === 5) {
                  onOpenResult();
                } else {
                  onStartTest(firstUnfinished);
                }
              }}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-400 py-3.5 text-sm font-extrabold text-slate-950 shadow-[0_0_26px_rgba(34,211,238,0.35)] transition active:scale-[0.98] hover:brightness-110"
            >
              {overall.completedCount === 0 ? (
                <>
                  ⚡ 5종 피지컬 측정 바로 시작
                  <ArrowRight className="h-4 w-4" />
                </>
              ) : overall.completedCount < 5 ? (
                <>
                  🔥 다음 종목 이어하기 ({overall.completedCount + 1}/5)
                  <ArrowRight className="h-4 w-4" />
                </>
              ) : (
                <>
                  <Trophy className="h-4 w-4" />
                  종합 {overall.tier.krLabel} 티어표 & 도전장 보기
                </>
              )}
            </button>

            {overall.completedCount > 0 && overall.completedCount < 5 && (
              <button
                type="button"
                onClick={() => {
                  sound.click();
                  onOpenResult();
                }}
                className="flex items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/[0.06] px-5 py-3.5 text-sm font-bold text-white transition active:scale-[0.98] hover:bg-white/[0.12]"
              >
                <Trophy className="h-4 w-4 text-amber-300" />
                현재 결과표
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Daily TOP 50 Leaderboard Entry Banner */}
      <button
        type="button"
        onClick={() => {
          sound.click();
          onOpenLeaderboard();
        }}
        className="glass-panel group flex w-full items-center justify-between gap-3 rounded-3xl border-amber-400/30 bg-gradient-to-r from-amber-500/[0.08] via-slate-900/80 to-cyan-500/[0.06] px-5 py-4 text-left transition hover:border-amber-300/50 active:scale-[0.99]"
      >
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-amber-400/40 bg-amber-400/15 text-amber-300">
            <Crown className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-extrabold text-white">실시간 일간 TOP 50 랭킹</span>
              <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-extrabold text-emerald-300">
                REAL-TIME
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              전체 유저 대비 나의 진짜 상위 %와 오늘의 1등 기록을 확인하세요
            </p>
          </div>
        </div>
        <ChevronRight className="h-5 w-5 shrink-0 text-amber-300 transition-transform group-hover:translate-x-0.5" />
      </button>

      {/* 5 Core Mini-Tests Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-extrabold tracking-wide text-slate-200">
            핵심 측정 종목 5종
          </h2>
          <span className="text-xs text-slate-400">원하는 종목부터 자유롭게 도전</span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {TEST_LIST.map((meta, idx) => {
            const rec = scores[meta.id];
            const tier = rec ? getTierByScore(rec.score) : null;
            const cRaw = challenger?.raws[meta.id];
            const beat = rec && cRaw !== undefined ? isBetterRaw(meta.id, rec.raw, cRaw) : null;

            return (
              <button
                key={meta.id}
                type="button"
                onClick={() => {
                  sound.click();
                  onStartTest(meta.id);
                }}
                className={`glass-panel group relative flex flex-col justify-between rounded-3xl p-4 text-left transition-all active:scale-[0.99] hover:border-white/20 hover:bg-slate-900/90 ${
                  idx === 4 ? 'sm:col-span-2' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border bg-gradient-to-br ${meta.iconBg}`}
                    >
                      {ICONS[meta.id]}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className="font-mono-num text-[10px] font-extrabold tracking-wider"
                          style={{ color: meta.accent }}
                        >
                          {meta.category}
                        </span>
                        <span className="text-[10px] text-slate-500">· {meta.durationLabel}</span>
                      </div>
                      <h3 className="text-base font-extrabold text-white">{meta.name}</h3>
                    </div>
                  </div>

                  <ChevronRight className="h-5 w-5 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-white" />
                </div>

                <p className="mt-2.5 text-xs leading-relaxed text-slate-400">{meta.subtitle}</p>

                {/* Bottom Metric / Target Row */}
                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
                  {rec && tier ? (
                    <div className="flex items-center gap-2">
                      <span
                        className="rounded-md px-2 py-0.5 text-[10px] font-extrabold text-slate-950"
                        style={{ backgroundColor: tier.color }}
                      >
                        {tier.krLabel}
                      </span>
                      <span className="font-mono-num text-sm font-extrabold text-white">
                        {formatRawMetric(meta.id, rec.raw)}
                      </span>
                      <span className="font-mono-num text-[11px] text-slate-400">
                        상위 {rec.topPercent}%
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs font-semibold text-slate-500">아직 미측정 · 터치해 시작</span>
                  )}

                  {cRaw !== undefined && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        beat === true
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : beat === false
                            ? 'bg-rose-500/15 text-rose-300'
                            : 'bg-fuchsia-500/15 text-fuchsia-200'
                      }`}
                    >
                      <Swords className="h-3 w-3" />
                      {challenger?.name} {formatRawMetric(meta.id, cRaw)}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* CLS-Safe Banner Ad Slot */}
      <AdBannerSlot slotId="home_mid" />

      {/* Tier Cutoff & Science Info Section (Great for UX transparency & SEO/AdSense) */}
      <section className="glass-panel rounded-3xl p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-extrabold text-white">
          <Info className="h-4 w-4 text-cyan-400" />
          티어 기준표 & 인간 평균 과학 가이드
        </div>

        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {TIERS.slice(0, 5).map((t) => (
            <div
              key={t.id}
              className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-2.5 text-center"
            >
              <div className="font-display text-[10px] font-black" style={{ color: t.color }}>
                {t.krLabel}
              </div>
              <div className="font-mono-num mt-0.5 text-xs font-bold text-slate-200">
                {t.minScore}점+
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 text-xs leading-relaxed text-slate-400 sm:grid-cols-2">
          <div className="rounded-2xl bg-white/[0.03] p-3.5">
            <h4 className="font-bold text-slate-200">⚡ 반응속도 평균 & 모바일 보정</h4>
            <p className="mt-1">
              일반 성인의 시각 반응속도 평균은 PC 기준 약 250~290ms, 모바일 터치 기준 270~320ms입니다.
              SPEC LAB은 모바일 터치스크린 하드웨어 지연(-28ms)을 티어 환산에 자동 보정하여 공정하게 비교합니다.
            </p>
          </div>
          <div className="rounded-2xl bg-white/[0.03] p-3.5">
            <h4 className="font-bold text-slate-200">🧠 작업기억 & 스트룹 간섭 효과</h4>
            <p className="mt-1">
              패턴 기억력은 전두엽의 시공간 작업 기억 용량을 측정합니다. 스트룹 테스트는 글자를 읽으려는
              자동화된 본능을 억제하는 인지 유연성을 평가하며, 12점 이후 버튼이 섞이는 오버드라이브 구간이 열립니다.
            </p>
          </div>
          <div className="rounded-2xl bg-white/[0.03] p-3.5">
            <h4 className="font-bold text-slate-200">👁️ 미세 색채 변별력(눈썰미)</h4>
            <p className="mt-1">
              망막의 원추세포가 미세한 명도 차이(Δ%)를 구분하는 능력을 측정합니다. 화면 밝기를 적절히 높이고
              블루라이트 필터(야간 모드)를 끄면 훨씬 정확한 결과를 얻을 수 있습니다.
            </p>
          </div>
          <div className="rounded-2xl bg-white/[0.03] p-3.5">
            <h4 className="font-bold text-slate-200">⏱️ 블라인드 5.00초 시간 지각</h4>
            <p className="mt-1">
              외부 시계 없이 뇌의 내부 시계로 5초를 추정하는 테스트입니다. 집중력·심박 리듬에 따라 오차가
              크게 갈리며, ±25ms 이내 명중 시 크리티컬 판정이 발동합니다.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
