import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Clock, EyeOff, Play, Sparkles, Square, Swords } from 'lucide-react';
import type { ChallengePayload, DeviceType, LiveRankSummary, TestId } from '../types';
import { formatRawMetric, TEST_MAP } from '../utils/scoring';
import { sound } from '../utils/sound';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { TestResultPanel } from '../components/TestResultPanel';

interface Props {
  device: DeviceType;
  age?: number;
  previousBest?: number;
  challenger?: ChallengePayload | null;
  liveRank?: LiveRankSummary | null;
  nextTestId: TestId | null;
  onComplete: (raw: number) => boolean;
  onNext: () => void;
  onGoHome: () => void;
  onOpenLeaderboard: () => void;
  onShareSingle: () => Promise<boolean>;
}

type Phase = 'intro' | 'running' | 'round_result' | 'finished';

const TARGET_MS = 5000;
const HIDE_AFTER_MS = 2000;
const TOTAL_ROUNDS = 3;

interface SenseTry {
  elapsedMs: number;
  errorMs: number;
}

export const SenseTest: React.FC<Props> = ({
  device,
  age,
  previousBest,
  challenger,
  liveRank,
  nextTestId,
  onComplete,
  onNext,
  onGoHome,
  onOpenLeaderboard,
  onShareSingle,
}) => {
  const [phase, setPhase] = useState<Phase>('intro');
  const [tries, setTries] = useState<SenseTry[]>([]);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [isHidden, setIsHidden] = useState(false);
  const [lastTry, setLastTry] = useState<SenseTry | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  const startedAtRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);

  const stopLoop = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  useEffect(() => stopLoop, []);

  const startRound = useCallback(() => {
    stopLoop();
    startedAtRef.current = performance.now();
    setElapsedMs(0);
    setIsHidden(false);
    setPhase('running');
    sound.go();

    const tick = () => {
      const nowElapsed = performance.now() - startedAtRef.current;
      if (nowElapsed >= HIDE_AFTER_MS) {
        setIsHidden(true);
      } else {
        setElapsedMs(nowElapsed);
      }
      // Auto-stop if user forgets for > 12s
      if (nowElapsed >= 12000) {
        stopLoop();
        const err = Math.round(Math.abs(nowElapsed - TARGET_MS));
        const res: SenseTry = { elapsedMs: Math.round(nowElapsed), errorMs: err };
        setLastTry(res);
        setTries((prev) => {
          const next = [...prev, res];
          if (next.length >= TOTAL_ROUNDS) {
            const bestErr = Math.min(...next.map((t) => t.errorMs));
            const newBest = onComplete(bestErr);
            setIsNewBest(newBest);
            sound.tierReveal();
            setPhase('finished');
          } else {
            sound.fail();
            setPhase('round_result');
          }
          return next;
        });
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [onComplete]);

  const stopRound = useCallback(() => {
    stopLoop();
    const nowElapsed = Math.round(performance.now() - startedAtRef.current);
    const errorMs = Math.abs(nowElapsed - TARGET_MS);
    const res: SenseTry = { elapsedMs: nowElapsed, errorMs };
    setLastTry(res);
    setElapsedMs(nowElapsed);

    const updated = [...tries, res];
    setTries(updated);

    if (updated.length >= TOTAL_ROUNDS) {
      const bestErr = Math.min(...updated.map((t) => t.errorMs));
      const newBest = onComplete(bestErr);
      setIsNewBest(newBest);
      if (errorMs <= 25) sound.critical();
      else sound.tierReveal();
      setPhase('finished');
    } else {
      if (errorMs <= 25) sound.critical();
      else if (errorMs <= 80) sound.success();
      else sound.hit(2);
      setPhase('round_result');
    }
  }, [onComplete, tries]);

  const handleAction = useCallback(() => {
    if (phase === 'intro') {
      setTries([]);
      startRound();
    } else if (phase === 'running') {
      stopRound();
    } else if (phase === 'round_result') {
      startRound();
    }
  }, [phase, startRound, stopRound]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat && phase !== 'finished') {
        e.preventDefault();
        handleAction();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleAction, phase]);

  const handleRetry = () => {
    stopLoop();
    setTries([]);
    setLastTry(null);
    setPhase('intro');
  };

  if (phase === 'finished') {
    const bestErr = Math.min(...tries.map((t) => t.errorMs));
    return (
      <TestResultPanel
        testId="sense"
        raw={bestErr}
        isNewBest={isNewBest}
        previousBest={previousBest}
        age={age}
        device={device}
        challenger={challenger}
        liveRank={liveRank}
        nextTestId={nextTestId}
        details={tries.map((t, i) => ({
          label: `${i + 1}회 (${(t.elapsedMs / 1000).toFixed(2)}s)`,
          value: `±${t.errorMs}ms`,
        }))}
        onRetry={handleRetry}
        onNext={onNext}
        onGoHome={onGoHome}
        onOpenLeaderboard={onOpenLeaderboard}
        onShareSingle={onShareSingle}
      />
    );
  }

  const challengerRaw = challenger?.raws.sense;
  const currentRound = Math.min(tries.length + (phase === 'round_result' ? 0 : 1), TOTAL_ROUNDS);

  const isCriticalHit = phase === 'round_result' && lastTry !== null && lastTry.errorMs <= 25;

  return (
    <div className="mx-auto w-full max-w-lg space-y-4">
      <ConfettiBurst active={isCriticalHit} colors={['#FACC15', '#22D3EE', '#FB7185', '#FFFFFF']} particleCount={90} />
      {/* HUD */}
      <div className="flex items-center justify-between text-xs">
        <span className="rounded-lg bg-amber-500/15 border border-amber-400/30 px-2.5 py-1 font-bold text-amber-300">
          TRY {currentRound} / {TOTAL_ROUNDS} (최고 기록 반영)
        </span>
        {challenger && challengerRaw !== undefined && (
          <span className="inline-flex items-center gap-1 rounded-lg border border-fuchsia-400/30 bg-fuchsia-500/10 px-2.5 py-1 font-semibold text-fuchsia-200">
            <Swords className="h-3.5 w-3.5" />
            목표 {formatRawMetric('sense', challengerRaw)}
          </span>
        )}
      </div>

      {/* Main Interactive Surface */}
      <div
        role="button"
        tabIndex={0}
        onPointerDown={(e) => {
          e.preventDefault();
          handleAction();
        }}
        className={`glass-panel game-surface relative flex min-h-[360px] cursor-pointer flex-col items-center justify-center rounded-3xl p-6 text-center transition-all sm:min-h-[400px] ${
          phase === 'running'
            ? isHidden
              ? 'border-amber-400/60 bg-gradient-to-b from-amber-950/60 to-slate-950 shadow-[0_0_50px_rgba(245,158,11,0.22)]'
              : 'border-amber-300/40 bg-gradient-to-b from-slate-900/90 to-slate-950'
            : 'border-amber-400/30'
        }`}
      >
        {phase === 'intro' && (
          <div className="space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-400/30 bg-amber-500/15 text-amber-300">
              <Clock className="h-8 w-8" />
            </div>
            <div>
              <h2 className="text-2xl font-extrabold text-white">{TEST_MAP.sense.name}</h2>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-slate-300">
                {TEST_MAP.sense.howTo}
              </p>
            </div>
            <div className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-400 px-6 py-3 text-sm font-extrabold text-slate-950 shadow-[0_0_24px_rgba(245,158,11,0.45)]">
              <Play className="h-4 w-4 fill-current" />
              터치해서 5.00초 타이머 시작 {device === 'pc' && '(Space)'}
            </div>
          </div>
        )}

        {phase === 'running' && (
          <div className="space-y-5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-300">
              {isHidden ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" /> 블라인드 모드 · 마음속으로 세세요!
                </>
              ) : (
                <>🎯 목표: 정확히 5.00초에 정지</>
              )}
            </div>

            <div className="font-mono-num text-6xl font-black tracking-tight sm:text-7xl">
              {isHidden ? (
                <span className="text-amber-300/90 drop-shadow-[0_0_24px_rgba(245,158,11,0.5)]">?.??</span>
              ) : (
                <span className="text-white">{(elapsedMs / 1000).toFixed(2)}</span>
              )}
              <span className="ml-1 text-2xl text-amber-400/80">s</span>
            </div>

            <div className="inline-flex items-center gap-2 rounded-2xl border border-amber-300/40 bg-amber-400/20 px-6 py-3 text-sm font-extrabold text-amber-200">
              <Square className="h-4 w-4 fill-current" />
              5.00초라고 느끼면 STOP!
            </div>
          </div>
        )}

        {phase === 'round_result' && lastTry && (
          <div className="w-full max-w-xs space-y-4">
            {isCriticalHit ? (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/50 bg-cyan-400/20 px-3 py-1 text-xs font-black tracking-wider text-cyan-200 shadow-[0_0_20px_rgba(34,211,238,0.45)]">
                <Sparkles className="h-3.5 w-3.5" /> CRITICAL HIT! 인간 원자시계
              </div>
            ) : (
              <div className="text-xs font-bold tracking-wider text-amber-300 uppercase">
                TRY {tries.length} RESULT
              </div>
            )}
            <div className="font-mono-num text-6xl font-black text-white">
              {(lastTry.elapsedMs / 1000).toFixed(2)}
              <span className="ml-1 text-2xl text-amber-300">s</span>
            </div>

            <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-1.5 text-sm font-bold">
              <span className="text-slate-400">오차</span>
              <span
                className={`font-mono-num ${
                  lastTry.errorMs <= 40
                    ? 'text-cyan-300'
                    : lastTry.errorMs <= 120
                      ? 'text-emerald-300'
                      : 'text-amber-300'
                }`}
              >
                {lastTry.elapsedMs >= TARGET_MS ? '+' : '-'}
                {lastTry.errorMs}ms
              </span>
            </div>

            {/* Visual Accuracy Bar (3.5s ~ 6.5s scale) */}
            <div className="pt-1">
              <div className="relative h-2.5 w-full rounded-full bg-white/10">
                {/* 5.00s Center Marker */}
                <div className="absolute left-1/2 top-1/2 h-4 w-0.5 -translate-x-1/2 -translate-y-1/2 bg-cyan-300" />
                {/* User Landing Dot */}
                <div
                  className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-slate-950 bg-amber-400 shadow-[0_0_10px_#f59e0b]"
                  style={{
                    left: `${Math.max(4, Math.min(96, 50 + ((lastTry.elapsedMs - TARGET_MS) / 1500) * 50))}%`,
                  }}
                />
              </div>
              <div className="font-mono-num mt-1.5 flex justify-between text-[10px] text-slate-500">
                <span>3.5s</span>
                <span className="font-bold text-cyan-300">5.00s</span>
                <span>6.5s</span>
              </div>
            </div>

            <p className="text-xs font-semibold text-amber-200">
              {lastTry.errorMs <= 25
                ? '🤯 소름... 인간 원자시계시네요!!'
                : lastTry.errorMs <= 90
                  ? '🔥 엄청 근접했어요! 0.00초 노려봅시다!'
                  : lastTry.elapsedMs < TARGET_MS
                    ? '⚡ 살짝 빨랐어요! 반 박자만 더 여유롭게!'
                    : '🐢 살짝 늦었어요! 조금만 더 빨리 STOP!'}
            </p>

            <span className="inline-block rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-bold text-white">
              터치해서 다음 시도 ({tries.length + 1}/{TOTAL_ROUNDS})
            </span>
          </div>
        )}
      </div>

      {/* Try History */}
      {tries.length > 0 && (
        <div className="flex justify-center gap-2">
          {tries.map((t, idx) => (
            <span
              key={idx}
              className="font-mono-num rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-semibold text-slate-200"
            >
              #{idx + 1} {(t.elapsedMs / 1000).toFixed(2)}s (±{t.errorMs}ms)
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
