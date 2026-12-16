import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Play, Swords, Zap } from 'lucide-react';
import type { ChallengePayload, DeviceType, LiveRankSummary, TestId } from '../types';
import { formatRawMetric, TEST_MAP } from '../utils/scoring';
import { sound } from '../utils/sound';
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

type Phase = 'intro' | 'waiting' | 'ready' | 'too_early' | 'round_result' | 'finished';

const TOTAL_ROUNDS = 5;

export const ReactionTest: React.FC<Props> = ({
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
  const [times, setTimes] = useState<number[]>([]);
  const [lastMs, setLastMs] = useState<number>(0);
  const [isNewBest, setIsNewBest] = useState(false);

  const timerRef = useRef<number | null>(null);
  const readyAtRef = useRef<number>(0);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => clearTimer, []);

  const startWaiting = useCallback(() => {
    clearTimer();
    setPhase('waiting');
    const delay = 1400 + Math.random() * 2700;
    timerRef.current = window.setTimeout(() => {
      readyAtRef.current = performance.now();
      setPhase('ready');
      sound.go();
    }, delay);
  }, []);

  const handleAction = useCallback(() => {
    if (phase === 'intro') {
      sound.click();
      setTimes([]);
      startWaiting();
      return;
    }

    if (phase === 'waiting') {
      clearTimer();
      sound.fail();
      setPhase('too_early');
      return;
    }

    if (phase === 'too_early') {
      sound.click();
      startWaiting();
      return;
    }

    if (phase === 'ready') {
      const elapsed = Math.max(80, Math.round(performance.now() - readyAtRef.current));
      setLastMs(elapsed);
      const updated = [...times, elapsed];
      setTimes(updated);

      if (updated.length >= TOTAL_ROUNDS) {
        const avg = Math.round(updated.reduce((a, b) => a + b, 0) / updated.length);
        const newBest = onComplete(avg);
        setIsNewBest(newBest);
        sound.tierReveal();
        setPhase('finished');
      } else {
        sound.hit(updated.length);
        setPhase('round_result');
      }
      return;
    }

    if (phase === 'round_result') {
      sound.click();
      startWaiting();
    }
  }, [onComplete, phase, startWaiting, times]);

  // Keyboard support (Space) for PC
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
    clearTimer();
    setTimes([]);
    setLastMs(0);
    setPhase('intro');
  };

  if (phase === 'finished') {
    const avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
    return (
      <TestResultPanel
        testId="reaction"
        raw={avg}
        isNewBest={isNewBest}
        previousBest={previousBest}
        age={age}
        device={device}
        challenger={challenger}
        liveRank={liveRank}
        nextTestId={nextTestId}
        details={times.map((ms, i) => ({ label: `${i + 1}회`, value: `${ms}ms` }))}
        onRetry={handleRetry}
        onNext={onNext}
        onGoHome={onGoHome}
        onOpenLeaderboard={onOpenLeaderboard}
        onShareSingle={onShareSingle}
      />
    );
  }

  const challengerRaw = challenger?.raws.reaction;
  const currentRound = Math.min(times.length + (phase === 'round_result' ? 0 : 1), TOTAL_ROUNDS);

  const surfaceStyles: Record<Exclude<Phase, 'finished'>, string> = {
    intro: 'border-cyan-400/30 bg-gradient-to-b from-slate-900/90 to-slate-950/90',
    waiting: 'border-rose-500/50 bg-gradient-to-b from-rose-950/90 via-rose-900/75 to-slate-950 shadow-[0_0_50px_rgba(244,63,94,0.28)]',
    ready: 'border-emerald-300 bg-gradient-to-b from-emerald-400 via-emerald-500 to-teal-500 text-slate-950 shadow-[0_0_70px_rgba(16,185,129,0.65)]',
    too_early: 'border-amber-400/60 bg-gradient-to-b from-amber-950/90 to-slate-950 animate-shake',
    round_result: 'border-cyan-400/40 bg-gradient-to-b from-cyan-950/70 to-slate-950',
  };

  return (
    <div className="mx-auto w-full max-w-lg space-y-4">
      {/* Top Status Strip */}
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-cyan-500/15 px-2.5 py-1 font-bold text-cyan-300">
            ROUND {currentRound} / {TOTAL_ROUNDS}
          </span>
          {times.length > 0 && (
            <span className="font-mono-num text-slate-400">
              현재 평균 {Math.round(times.reduce((a, b) => a + b, 0) / times.length)}ms
            </span>
          )}
        </div>
        {challenger && challengerRaw !== undefined && (
          <span className="inline-flex items-center gap-1 rounded-lg border border-fuchsia-400/30 bg-fuchsia-500/10 px-2.5 py-1 font-semibold text-fuchsia-200">
            <Swords className="h-3.5 w-3.5" />
            목표 {formatRawMetric('reaction', challengerRaw)}
          </span>
        )}
      </div>

      {/* Round Progress Dots */}
      <div className="grid grid-cols-5 gap-2">
        {Array.from({ length: TOTAL_ROUNDS }).map((_, i) => (
          <div
            key={i}
            className={`h-1.5 rounded-full transition-all ${
              i < times.length
                ? 'bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.6)]'
                : i === times.length && phase !== 'intro'
                  ? 'bg-white/40'
                  : 'bg-white/10'
            }`}
          />
        ))}
      </div>

      {/* Main Touch Surface (onPointerDown for zero-latency ms capture) */}
      <div
        role="button"
        tabIndex={0}
        onPointerDown={(e) => {
          e.preventDefault();
          handleAction();
        }}
        className={`game-surface relative flex min-h-[360px] cursor-pointer flex-col items-center justify-center rounded-3xl border p-6 text-center transition-colors duration-75 sm:min-h-[400px] ${surfaceStyles[phase]}`}
      >
        {phase === 'intro' && (
          <div className="space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-400/10 text-cyan-300">
              <Zap className="h-8 w-8" />
            </div>
            <div>
              <h2 className="text-2xl font-extrabold text-white">{TEST_MAP.reaction.name}</h2>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-slate-300">
                {TEST_MAP.reaction.howTo}
              </p>
            </div>
            <div className="inline-flex items-center gap-2 rounded-2xl bg-cyan-400 px-6 py-3 text-sm font-extrabold text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.45)]">
              <Play className="h-4 w-4 fill-current" />
              화면 터치로 시작 {device === 'pc' && '(또는 Space)'}
            </div>
          </div>
        )}

        {phase === 'waiting' && (
          <div className="space-y-3">
            <div className="relative mx-auto flex h-16 w-16 items-center justify-center">
              <span className="animate-pulse-ring absolute inset-0 rounded-full border-2 border-rose-400" />
              <span className="h-4 w-4 rounded-full bg-rose-400 shadow-[0_0_20px_#fb7185]" />
            </div>
            <p className="text-3xl font-black tracking-tight text-white">기다리세요...</p>
            <p className="text-sm text-rose-200/80">초록불이 켜지면 즉시 터치!</p>
          </div>
        )}

        {phase === 'ready' && (
          <div className="space-y-2">
            <Zap className="mx-auto h-14 w-14 fill-slate-950 text-slate-950" />
            <p className="text-4xl font-black tracking-tight text-slate-950 sm:text-5xl">지금 터치!!</p>
          </div>
        )}

        {phase === 'too_early' && (
          <div className="space-y-3">
            <AlertTriangle className="mx-auto h-12 w-12 text-amber-400" />
            <p className="text-2xl font-black text-amber-300">부정출발!</p>
            <p className="text-sm text-slate-300">초록불이 켜지기 전에 누르셨어요.</p>
            <span className="mt-2 inline-block rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-2 text-xs font-bold text-amber-200">
              터치해서 이 라운드 다시 시작
            </span>
          </div>
        )}

        {phase === 'round_result' && (
          <div className="space-y-3">
            <span className="text-xs font-bold tracking-widest text-cyan-300 uppercase">
              ROUND {times.length} RESULT
            </span>
            <div className="font-mono-num text-6xl font-black text-white">
              {lastMs}
              <span className="ml-1 text-2xl text-cyan-300">ms</span>
            </div>
            <p className="text-sm font-semibold text-cyan-200">
              {lastMs <= 185
                ? '⚡ 미친 반응속도! 프로게이머급!'
                : lastMs <= 230
                  ? '🔥 아주 빠릅니다! 집중력 유지!'
                  : lastMs <= 290
                    ? '👍 깔끔해요! 다음엔 더 빠르게!'
                    : '👀 살짝 늦었어요! 다음 라운드에 만회!'}
            </p>
            <span className="mt-2 inline-block rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-bold text-white">
              터치해서 다음 라운드 ({times.length + 1}/{TOTAL_ROUNDS})
            </span>
          </div>
        )}
      </div>

      {/* Recorded Rounds Chips */}
      {times.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2">
          {times.map((ms, idx) => (
            <span
              key={idx}
              className="font-mono-num rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-semibold text-slate-200"
            >
              #{idx + 1} {ms}ms
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
