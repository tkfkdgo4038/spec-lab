import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Brain, Heart, Play, Swords } from 'lucide-react';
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

type Phase = 'intro' | 'memorize' | 'recall' | 'level_clear' | 'finished';

const MAX_LIVES = 3;

function getLevelConfig(level: number): { grid: number; count: number; flashMs: number } {
  if (level === 1) return { grid: 3, count: 3, flashMs: 950 };
  if (level === 2) return { grid: 3, count: 4, flashMs: 950 };
  if (level === 3) return { grid: 3, count: 5, flashMs: 1000 };
  if (level === 4) return { grid: 4, count: 5, flashMs: 1050 };
  if (level === 5) return { grid: 4, count: 6, flashMs: 1100 };
  if (level === 6) return { grid: 4, count: 7, flashMs: 1150 };
  if (level === 7) return { grid: 4, count: 8, flashMs: 1200 };
  if (level === 8) return { grid: 4, count: 9, flashMs: 1250 };
  return {
    grid: 5,
    count: Math.min(18, level),
    flashMs: Math.min(1700, 1250 + (level - 8) * 70),
  };
}

function generatePattern(grid: number, count: number): number[] {
  const total = grid * grid;
  const indices = Array.from({ length: total }, (_, i) => i);
  for (let i = total - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices.slice(0, count);
}

export const MemoryTest: React.FC<Props> = ({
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
  const [level, setLevel] = useState(1);
  const [clearedLevel, setClearedLevel] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  const [pattern, setPattern] = useState<number[]>([]);
  const [found, setFound] = useState<number[]>([]);
  const [wrongTiles, setWrongTiles] = useState<number[]>([]);
  const [shakeBoard, setShakeBoard] = useState(false);
  const [isNewBest, setIsNewBest] = useState(false);

  const timerRef = useRef<number | null>(null);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => clearTimer, []);

  const launchLevel = useCallback((lvl: number) => {
    clearTimer();
    const cfg = getLevelConfig(lvl);
    const nextPattern = generatePattern(cfg.grid, cfg.count);
    setLevel(lvl);
    setPattern(nextPattern);
    setFound([]);
    setWrongTiles([]);
    setPhase('memorize');
    sound.click();

    timerRef.current = window.setTimeout(() => {
      setPhase('recall');
    }, cfg.flashMs);
  }, []);

  const handleStart = () => {
    setClearedLevel(0);
    setLives(MAX_LIVES);
    launchLevel(1);
  };

  const handleTilePress = (idx: number) => {
    if (phase !== 'recall') return;
    if (found.includes(idx) || wrongTiles.includes(idx)) return;

    if (pattern.includes(idx)) {
      const nextFound = [...found, idx];
      setFound(nextFound);
      sound.hit(nextFound.length);

      if (nextFound.length === pattern.length) {
        const nextCleared = level;
        setClearedLevel(nextCleared);
        setPhase('level_clear');
        sound.success();
        timerRef.current = window.setTimeout(() => {
          launchLevel(level + 1);
        }, 620);
      }
    } else {
      const nextWrong = [...wrongTiles, idx];
      const nextLives = lives - 1;
      setWrongTiles(nextWrong);
      setLives(nextLives);
      setShakeBoard(true);
      sound.fail();
      window.setTimeout(() => setShakeBoard(false), 320);

      if (nextLives <= 0) {
        clearTimer();
        // Briefly show missed tiles then finish
        timerRef.current = window.setTimeout(() => {
          const newBest = onComplete(clearedLevel);
          setIsNewBest(newBest);
          sound.tierReveal();
          setPhase('finished');
        }, 550);
      }
    }
  };

  if (phase === 'finished') {
    const finalCfg = getLevelConfig(Math.max(1, clearedLevel));
    return (
      <TestResultPanel
        testId="memory"
        raw={clearedLevel}
        isNewBest={isNewBest}
        previousBest={previousBest}
        age={age}
        device={device}
        challenger={challenger}
        liveRank={liveRank}
        nextTestId={nextTestId}
        details={[
          { label: '클리어', value: `Lv.${clearedLevel}` },
          { label: '최대 타일', value: `${clearedLevel > 0 ? finalCfg.count : 0}칸` },
          { label: '격자 크기', value: `${finalCfg.grid}×${finalCfg.grid}` },
        ]}
        onRetry={handleStart}
        onNext={onNext}
        onGoHome={onGoHome}
        onOpenLeaderboard={onOpenLeaderboard}
        onShareSingle={onShareSingle}
      />
    );
  }

  const cfg = getLevelConfig(level);
  const challengerRaw = challenger?.raws.memory;

  if (phase === 'intro') {
    return (
      <div className="glass-panel mx-auto flex min-h-[380px] w-full max-w-lg flex-col items-center justify-center rounded-3xl border-purple-400/30 p-6 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-purple-400/30 bg-purple-500/15 text-purple-300">
          <Brain className="h-8 w-8" />
        </div>
        <h2 className="mt-4 text-2xl font-extrabold text-white">{TEST_MAP.memory.name}</h2>
        <p className="mt-2 max-w-xs text-sm leading-relaxed text-slate-300">{TEST_MAP.memory.howTo}</p>
        {challenger && challengerRaw !== undefined && (
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-fuchsia-400/30 bg-fuchsia-500/10 px-3 py-1 text-xs font-bold text-fuchsia-200">
            <Swords className="h-3.5 w-3.5" />
            {challenger.name}님 기록: {formatRawMetric('memory', challengerRaw)}
          </div>
        )}
        <button
          type="button"
          onClick={handleStart}
          className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-purple-400 to-fuchsia-400 px-7 py-3.5 text-sm font-extrabold text-slate-950 shadow-[0_0_24px_rgba(168,85,247,0.45)] transition active:scale-[0.98]"
        >
          <Play className="h-4 w-4 fill-current" />
          기억력 측정 시작
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-4">
      {/* HUD */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-mono-num rounded-xl bg-purple-500/20 border border-purple-400/30 px-3 py-1 text-sm font-extrabold text-purple-200">
            Lv.{level}
          </span>
          <span className="text-xs font-semibold text-slate-300">
            {phase === 'memorize'
              ? '👀 패턴을 외우세요!'
              : phase === 'level_clear'
                ? '✨ 클리어!'
                : `남은 타일 ${pattern.length - found.length}개`}
          </span>
        </div>

        {/* Hearts */}
        <div className="flex items-center gap-1">
          {Array.from({ length: MAX_LIVES }).map((_, i) => (
            <Heart
              key={i}
              className={`h-5 w-5 transition-all ${
                i < lives
                  ? 'fill-rose-500 text-rose-400 drop-shadow-[0_0_8px_rgba(244,63,94,0.6)]'
                  : 'text-slate-700'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Board */}
      <div
        className={`glass-panel game-surface rounded-3xl p-4 sm:p-5 transition-all ${
          shakeBoard ? 'animate-shake border-rose-500/60' : 'border-purple-400/25'
        }`}
      >
        <div
          className="mx-auto grid aspect-square w-full max-w-[340px] gap-2.5"
          style={{ gridTemplateColumns: `repeat(${cfg.grid}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: cfg.grid * cfg.grid }).map((_, idx) => {
            const isTarget = pattern.includes(idx);
            const isFound = found.includes(idx);
            const isWrong = wrongTiles.includes(idx);
            const revealMissed = lives <= 0 && isTarget && !isFound;
            const lit = (phase === 'memorize' && isTarget) || isFound || phase === 'level_clear' && isTarget;

            return (
              <button
                key={idx}
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleTilePress(idx);
                }}
                disabled={phase !== 'recall'}
                className={`relative rounded-xl border transition-all duration-150 ${
                  lit
                    ? 'scale-[0.98] border-purple-300 bg-gradient-to-br from-purple-400 to-fuchsia-500 shadow-[0_0_22px_rgba(168,85,247,0.65)]'
                    : isWrong
                      ? 'border-rose-400 bg-rose-500/75 shadow-[0_0_16px_rgba(244,63,94,0.6)]'
                      : revealMissed
                        ? 'border-amber-300/80 bg-amber-400/35'
                        : 'border-white/10 bg-slate-800/70 hover:bg-slate-700/70 active:scale-95'
                }`}
              />
            );
          })}
        </div>
      </div>

      <p className="text-center text-xs text-slate-400">
        순서 상관없이 반짝였던 칸 <span className="font-mono-num font-bold text-purple-300">{cfg.count}개</span>를 모두 터치하세요.
      </p>
    </div>
  );
};
