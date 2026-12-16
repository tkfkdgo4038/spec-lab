import React, { useState } from 'react';
import {
  Check,
  Crown,
  Download,
  Edit3,
  Play,
  Radio,
  RotateCcw,
  Share2,
  Swords,
  Trophy,
} from 'lucide-react';
import type { ChallengePayload, DeviceType, LiveRankSummary, ScoreMap, TestId } from '../types';
import {
  computeOverall,
  formatRawMetric,
  generatePersonaTitle,
  getAgeComparison,
  getTierByScore,
  isBetterRaw,
  scoreToPhysicalAge,
  TEST_LIST,
} from '../utils/scoring';
import { challengeToScoreMap } from '../utils/challenge';
import { downloadResultCardPng } from '../utils/exportCard';
import { trackEvent } from '../utils/analytics';
import { sound } from '../utils/sound';
import { AdBannerSlot } from './AdBannerSlot';
import { ConfettiBurst } from './ConfettiBurst';
import { RadarChart } from './RadarChart';

interface ResultViewProps {
  nickname: string;
  onChangeNickname: (val: string) => void;
  ageInput: string;
  onChangeAgeInput: (val: string) => void;
  age?: number;
  device: DeviceType;
  scores: ScoreMap;
  challenger: ChallengePayload | null;
  liveOverallRank?: LiveRankSummary | null;
  onStartTest: (id: TestId) => void;
  onOpenLeaderboard: () => void;
  onShareAll: () => Promise<boolean>;
  onResetAll: () => void;
  onGoHome: () => void;
}

export const ResultView: React.FC<ResultViewProps> = ({
  nickname,
  onChangeNickname,
  ageInput,
  onChangeAgeInput,
  age,
  device,
  scores,
  challenger,
  liveOverallRank,
  onStartTest,
  onOpenLeaderboard,
  onShareAll,
  onResetAll,
  onGoHome,
}) => {
  const [copied, setCopied] = useState(false);
  const [savedPng, setSavedPng] = useState(false);

  const overall = computeOverall(scores);
  const persona = generatePersonaTitle(scores);
  const physicalAge = scoreToPhysicalAge(overall.avgScore);
  const ageComp = age !== undefined ? getAgeComparison(age, physicalAge) : null;
  const challengerScoreMap = challenger ? challengeToScoreMap(challenger) : null;
  const challengerOverall = challengerScoreMap ? computeOverall(challengerScoreMap) : null;

  const handleCopyChallenge = async () => {
    sound.click();
    const ok = await onShareAll();
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleDownloadCard = () => {
    sound.success();
    trackEvent('card_download', { tier: overall.tier.id, score: overall.avgScore });
    downloadResultCardPng(nickname, device, scores, age);
    setSavedPng(true);
    setTimeout(() => setSavedPng(false), 2200);
  };

  return (
    <div className="animate-float-up mx-auto w-full max-w-xl space-y-5">
      <ConfettiBurst active={overall.completedCount >= 3 && overall.avgScore >= 80} />
      {/* Profile Editor Bar (Nickname + Age) */}
      <div className="glass-panel space-y-2.5 rounded-2xl p-3.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
          <Edit3 className="h-3.5 w-3.5 text-cyan-400" />
          <span>도전장·결과 카드에 표시될 닉네임 &amp; 나이</span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_132px]">
          <input
            id="result-nickname"
            name="nickname"
            type="text"
            maxLength={12}
            value={nickname}
            onChange={(e) => onChangeNickname(e.target.value)}
            placeholder="닉네임 입력 (예: 민수)"
            aria-label="닉네임"
            className="w-full rounded-xl border border-white/15 bg-slate-950/80 px-3 py-2 text-sm font-bold text-white placeholder-slate-500 outline-none focus:border-cyan-400"
          />
          <div className="relative flex items-center">
            <input
              id="result-age"
              name="age"
              type="text"
              inputMode="numeric"
              maxLength={3}
              value={ageInput}
              onChange={(e) => onChangeAgeInput(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="나이"
              aria-label="나이"
              className="font-mono-num w-full rounded-xl border border-white/15 bg-slate-950/80 py-2 pl-3 pr-8 text-sm font-bold text-white placeholder-slate-500 outline-none focus:border-cyan-400"
            />
            <span className="pointer-events-none absolute right-3 text-xs font-bold text-slate-400">
              세
            </span>
          </div>
        </div>
      </div>

      {/* Main Comprehensive Tier Card */}
      <div
        className={`glass-panel relative overflow-hidden rounded-3xl p-6 text-center ${overall.tier.border}`}
        style={{ boxShadow: `0 0 54px -14px ${overall.tier.glow}` }}
      >
        <div
          className="pointer-events-none absolute -top-24 left-1/2 h-56 w-80 -translate-x-1/2 rounded-full blur-3xl opacity-30"
          style={{ backgroundColor: overall.tier.color }}
        />

        <div className="relative flex flex-wrap items-center justify-center gap-2 text-xs text-slate-300">
          <span className="font-bold text-white">
            {nickname.trim() || '익명 피험자'}
            {age !== undefined && <span className="ml-1 text-cyan-300">({age}세)</span>}
          </span>
          <span className="text-slate-600">·</span>
          <span>{overall.completedCount}/5 종목 측정 완료</span>
          <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px]">
            {device === 'mobile' ? '📱 모바일' : '🖥️ PC'}
          </span>
        </div>

        {/* Tier Badge */}
        <div className="relative mt-4 flex flex-col items-center">
          <div
            className={`inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r ${overall.tier.badgeBg} px-5 py-2 text-slate-950 shadow-xl`}
          >
            <Trophy className="h-5 w-5" />
            <span className="font-display text-lg font-black tracking-wider">
              {overall.tier.label}
            </span>
            <span className="text-xs font-extrabold opacity-80">({overall.tier.krLabel})</span>
          </div>

          <div className="mt-3 flex items-baseline gap-3">
            <span className="text-sm font-bold text-slate-300">
              상위{' '}
              <span
                className="font-mono-num text-3xl font-black"
                style={{ color: overall.tier.color }}
              >
                {overall.topPercent}%
              </span>
            </span>
            <span className="text-slate-600">|</span>
            <span className="text-sm font-bold text-slate-300">
              종합 <span className="font-mono-num text-2xl font-black text-white">{overall.avgScore}</span>점
            </span>
          </div>

          <h2 className="mt-3 text-lg font-extrabold text-white">“{persona.title}”</h2>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-400">{persona.subtitle}</p>

          {/* Physical Age vs Real Age Highlight */}
          {overall.completedCount > 0 && (
            <div className="mt-4 inline-flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs">
              {age !== undefined ? (
                <>
                  <span className="text-slate-400">
                    실제 <strong className="font-mono-num text-white">{age}세</strong>
                  </span>
                  <span className="text-slate-600">→</span>
                  <span className="text-slate-300">
                    피지컬 나이{' '}
                    <strong className="font-mono-num text-sm text-cyan-300">{physicalAge}세</strong>
                  </span>
                  {ageComp && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                        ageComp.tone === 'younger'
                          ? 'bg-emerald-400/20 text-emerald-300'
                          : ageComp.tone === 'older'
                            ? 'bg-rose-400/20 text-rose-300'
                            : 'bg-cyan-400/20 text-cyan-200'
                      }`}
                    >
                      {ageComp.tone === 'younger' ? '⚡ ' : ageComp.tone === 'older' ? '🐢 ' : '🎯 '}
                      {ageComp.label}
                    </span>
                  )}
                </>
              ) : (
                <span className="text-slate-300">
                  🧬 측정 피지컬 나이:{' '}
                  <strong className="font-mono-num text-sm text-cyan-300">{physicalAge}세</strong>
                  <span className="ml-1.5 text-[11px] text-slate-500">(위에서 나이를 입력하면 비교해드려요)</span>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Overall VS Challenger Banner */}
        {challenger && challengerOverall && overall.completedCount > 0 && (
          <div
            className={`relative mt-5 rounded-2xl border p-3.5 text-left ${
              overall.avgScore > challengerOverall.avgScore
                ? 'border-emerald-400/40 bg-emerald-500/10'
                : overall.avgScore === challengerOverall.avgScore
                  ? 'border-amber-400/40 bg-amber-500/10'
                  : 'border-rose-400/40 bg-rose-500/10'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <Swords className="h-4 w-4 text-fuchsia-300" />
                <span>
                  종합 대결 vs {challenger.name} ({challengerOverall.avgScore}점 · {challengerOverall.tier.krLabel})
                </span>
              </div>
              <span className="font-mono-num text-xs font-extrabold text-white">
                {overall.avgScore > challengerOverall.avgScore
                  ? `🏆 +${overall.avgScore - challengerOverall.avgScore}점 승!`
                  : overall.avgScore === challengerOverall.avgScore
                    ? '🤝 동점'
                    : `😤 ${overall.avgScore - challengerOverall.avgScore}점 패`}
              </span>
            </div>
          </div>
        )}

        {/* Real-Time Overall Rank Strip */}
        {liveOverallRank && liveOverallRank.myRank !== null && (
          <button
            type="button"
            onClick={() => {
              sound.click();
              onOpenLeaderboard();
            }}
            className="relative mt-4 flex w-full items-center justify-between gap-2 rounded-2xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-left transition hover:bg-amber-500/15"
          >
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Radio className="h-3.5 w-3.5 animate-pulse text-emerald-300" />
              <span className="font-bold text-white">
                실시간 전체 <span className="font-mono-num text-amber-200">{liveOverallRank.totalPlayers.toLocaleString()}명</span> 중{' '}
                <span className="font-mono-num text-cyan-300">#{liveOverallRank.myRank}위</span>
              </span>
              {liveOverallRank.realTopPercent !== null && (
                <span className="rounded-full bg-cyan-400/20 px-2 py-0.5 font-mono-num text-[11px] font-extrabold text-cyan-200">
                  진짜 상위 {liveOverallRank.realTopPercent}%
                </span>
              )}
              {liveOverallRank.myDailyRank !== null && (
                <span className="text-[11px] font-semibold text-amber-200/90">
                  (오늘 #{liveOverallRank.myDailyRank}위)
                </span>
              )}
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-extrabold text-amber-300">
              <Crown className="h-3.5 w-3.5" /> TOP 50 →
            </span>
          </button>
        )}

        {/* Pentagon Radar Chart */}
        <div className="relative mt-4">
          <RadarChart
            scores={scores}
            challengerScores={challengerScoreMap}
            challengerName={challenger?.name}
            size={295}
          />
        </div>
      </div>

      {/* Share & Image Export CTA */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={handleCopyChallenge}
          className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-400 py-4 text-sm font-extrabold text-slate-950 shadow-[0_0_26px_rgba(34,211,238,0.35)] transition active:scale-[0.98] hover:brightness-110"
        >
          {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
          {copied ? '단톡방 도전장 복사 완료!' : '단톡방 도전장 링크 복사'}
        </button>

        <button
          type="button"
          onClick={handleDownloadCard}
          className="flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.08] py-4 text-sm font-bold text-white transition active:scale-[0.98] hover:bg-white/[0.14]"
        >
          {savedPng ? <Check className="h-4 w-4 text-emerald-300" /> : <Download className="h-4 w-4" />}
          {savedPng ? 'PNG 이미지 저장됨!' : '결과 카드 이미지 저장'}
        </button>
      </div>

      {/* Per-Test Breakdown & Quick Patch Weak Stat */}
      <div className="glass-panel rounded-3xl p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-white">종목별 상세 기록</h3>
          <span className="text-[11px] text-slate-400">약한 종목을 눌러 티어를 끌어올리세요</span>
        </div>

        <div className="space-y-2.5">
          {TEST_LIST.map((meta) => {
            const rec = scores[meta.id];
            const tier = rec ? getTierByScore(rec.score) : null;
            const cRaw = challenger?.raws[meta.id];
            const beat = rec && cRaw !== undefined ? isBetterRaw(meta.id, rec.raw, cRaw) : null;

            return (
              <div
                key={meta.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold" style={{ color: meta.accent }}>
                      {meta.shortName}
                    </span>
                    <span className="truncate text-xs font-semibold text-slate-200">{meta.name}</span>
                    {tier && (
                      <span
                        className="rounded-md px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950"
                        style={{ backgroundColor: tier.color }}
                      >
                        {tier.krLabel}
                      </span>
                    )}
                  </div>

                  {rec ? (
                    <div className="mt-1.5 flex items-center gap-2.5">
                      <span className="font-mono-num text-sm font-extrabold text-white">
                        {formatRawMetric(meta.id, rec.raw)}
                      </span>
                      <span className="font-mono-num text-xs text-slate-400">
                        상위 {rec.topPercent}% ({rec.score}점)
                      </span>
                      {cRaw !== undefined && beat !== null && (
                        <span
                          className={`text-[11px] font-bold ${
                            beat ? 'text-emerald-300' : 'text-rose-300'
                          }`}
                        >
                          {beat ? 'WIN' : 'LOSE'} vs {formatRawMetric(meta.id, cRaw)}
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="mt-1 text-xs text-slate-500">아직 측정하지 않았습니다</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    sound.click();
                    onStartTest(meta.id);
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-white/12 bg-white/[0.06] px-3 py-2 text-xs font-bold text-white transition active:scale-95 hover:bg-white/[0.12]"
                >
                  {rec ? <RotateCcw className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {rec ? '재도전' : '측정'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* CLS-Safe Banner Ad Slot */}
      <AdBannerSlot slotId="result_bottom" />

      {/* Footer Utility Buttons */}
      <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
        <button type="button" onClick={onGoHome} className="hover:text-slate-300">
          ← 메인 허브로
        </button>
        <button
          type="button"
          onClick={() => {
            if (window.confirm('저장된 모든 최고 기록을 초기화할까요?')) {
              onResetAll();
            }
          }}
          className="hover:text-rose-400"
        >
          기록 전체 초기화
        </button>
      </div>
    </div>
  );
};
