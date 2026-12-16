import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, Play, Swords, Timer } from 'lucide-react';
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

type Phase = 'intro' | 'playing' | 'reveal' | 'finished';

const GAME_SECONDS = 30;
const PENALTY_SECONDS = 1.5;

interface ColorBoard {
  grid: number;
  baseColor: string;
  oddColor: string;
  oddIndex: number;
  delta: number;
}

function generateBoard(stage: number): ColorBoard {
  const grid =
    stage <= 2 ? 2 : stage <= 5 ? 3 : stage <= 10 ? 4 : stage <= 18 ? 5 : stage <= 27 ? 6 : 7;
  const total = grid * grid;
  const oddIndex = Math.floor(Math.random() * total);

  // Delta narrows smoothly from 24 down to 3.2
  const delta = Math.max(3.2, Number((25 * Math.pow(0.925, stage - 1)).toFixed(1)));

  const h = Math.floor(Math.random() * 360);
  const s = 56 + Math.floor(Math.random() * 26); // 56% - 82%
  const l = 42 + Math.floor(Math.random() * 18); // 42% - 60%

  const dir = l > 52 ? -1 : 1;
  const oddL = Math.max(18, Math.min(86, l + dir * delta));
  const hueNudge = stage <= 8 ? dir * 4 : 0;

  return {
    grid,
    baseColor: `hsl(${h}, ${s}%, ${l}%)`,
    oddColor: `hsl(${(h + hueNudge + 360) % 360}, ${s}%, ${oddL}%)`,
    oddIndex,
    delta,
  };
}

export const ColorTest: React.FC<Props> = ({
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
  const [score, setScore] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GAME_SECONDS);
  const [board, setBoard] = useState<ColorBoard>(() => generateBoard(1));
  const [shake, setShake] = useState(false);
  const [penaltyFlash, setPenaltyFlash] = useState(false);
  const [isNewBest, setIsNewBest] = useState(false);

  const endAtRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const revealTimerRef = useRef<number | null>(null);
  const lastTickSecRef = useRef<number>(6);
  const scoreRef = useRef(0);

  const stopLoop = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (revealTimerRef.current !== null) {
      window.clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }
  };

  useEffect(() => stopLoop, []);

  const finishGame = useCallback(() => {
    stopLoop();
    setPhase('reveal');
    sound.fail();
    revealTimerRef.current = window.setTimeout(() => {
      const finalScore = scoreRef.current;
      const newBest = onComplete(finalScore);
      setIsNewBest(newBest);
      sound.tierReveal();
      setPhase('finished');
    }, 1150);
  }, [onComplete]);

  const startLoop = useCallback(() => {
    const tick = () => {
      const remaining = Math.max(0, (endAtRef.current - performance.now()) / 1000);
      setTimeLeft(remaining);
      const sec = Math.ceil(remaining);
      if (sec <= 5 && sec >= 1 && sec < lastTickSecRef.current) {
        lastTickSecRef.current = sec;
        sound.tick();
      }
      if (remaining <= 0) {
        finishGame();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [finishGame]);

  const handleStart = () => {
    sound.click();
    stopLoop();
    scoreRef.current = 0;
    lastTickSecRef.current = 6;
    setScore(0);
    setMistakes(0);
    setTimeLeft(GAME_SECONDS);
    setBoard(generateBoard(1));
    endAtRef.current = performance.now() + GAME_SECONDS * 1000;
    setPhase('playing');
    startLoop();
  };

  const handleTileTap = (idx: number) => {
    if (phase !== 'playing') return;

    if (idx === board.oddIndex) {
      const next = scoreRef.current + 1;
      scoreRef.current = next;
      setScore(next);
      setBoard(generateBoard(next + 1));
      sound.hit(next);
    } else {
      endAtRef.current -= PENALTY_SECONDS * 1000;
      setMistakes((m) => m + 1);
      setShake(true);
      setPenaltyFlash(true);
      sound.fail();
      window.setTimeout(() => setShake(false), 300);
      window.setTimeout(() => setPenaltyFlash(false), 450);
    }
  };

  if (phase === 'finished') {
    return (
      <TestResultPanel
        testId="color"
        raw={score}
        isNewBest={isNewBest}
        previousBest={previousBest}
        age={age}
        device={device}
        challenger={challenger}
        liveRank={liveRank}
        nextTestId={nextTestId}
        details={[
          { label: '맞춘 개수', value: `${score}개` },
          { label: '오답 횟수', value: `${mistakes}회` },
          { label: '최종 색차', value: `Δ${board.delta}%` },
        ]}
        onRetry={handleStart}
        onNext={onNext}
        onGoHome={onGoHome}
        onOpenLeaderboard={onOpenLeaderboard}
        onShareSingle={onShareSingle}
      />
    );
  }

  const challengerRaw = challenger?.raws.color;

  if (phase === 'intro') {
    return (
      <div className="glass-panel mx-auto flex min-h-[380px] w-full max-w-lg flex-col items-center justify-center rounded-3xl border-rose-400/30 p-6 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-rose-400/30 bg-rose-500/15 text-rose-300">
          <Eye className="h-8 w-8" />
        </div>
        <h2 className="mt-4 text-2xl font-extrabold text-white">{TEST_MAP.color.name}</h2>
        <p className="mt-2 max-w-xs text-sm leading-relaxed text-slate-300">{TEST_MAP.color.howTo}</p>
        {challenger && challengerRaw !== undefined && (
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-fuchsia-400/30 bg-fuchsia-500/10 px-3 py-1 text-xs font-bold text-fuchsia-200">
            <Swords className="h-3.5 w-3.5" />
            {challenger.name}님 기록: {formatRawMetric('color', challengerRaw)}
          </div>
        )}
        <button
          type="button"
          onClick={handleStart}
          className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-rose-400 to-pink-400 px-7 py-3.5 text-sm font-extrabold text-slate-950 shadow-[0_0_24px_rgba(244,63,94,0.45)] transition active:scale-[0.98]"
        >
          <Play className="h-4 w-4 fill-current" />
          30초 눈썰미 측정 시작
        </button>
      </div>
    );
  }

  const pct = Math.max(0, Math.min(100, (timeLeft / GAME_SECONDS) * 100));

  return (
    <div className="mx-auto w-full max-w-md space-y-4">
      {/* HUD */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-mono-num rounded-xl border border-rose-400/30 bg-rose-500/15 px-3 py-1 text-sm font-extrabold text-rose-200">
            SCORE {score}
          </span>
          <span className="font-mono-num text-xs text-slate-400">색차 Δ{board.delta}%</span>
        </div>

        <div className="relative flex items-center gap-1.5">
          <Timer className={`h-4 w-4 ${timeLeft <= 6 ? 'text-rose-400 animate-pulse' : 'text-slate-300'}`} />
          <span
            className={`font-mono-num text-lg font-extrabold ${
              timeLeft <= 6 ? 'text-rose-400' : 'text-white'
            }`}
          >
            {timeLeft.toFixed(1)}s
          </span>
          {penaltyFlash && (
            <span className="font-mono-num absolute -bottom-5 right-0 text-xs font-extrabold text-rose-400">
              -1.5s!
            </span>
          )}
        </div>
      </div>

      {/* Timer Bar */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full rounded-full ${
            timeLeft <= 6 ? 'bg-rose-500 shadow-[0_0_12px_#f43f5e]' : 'bg-gradient-to-r from-rose-400 to-pink-400'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Color Grid */}
      <div
        className={`glass-panel game-surface rounded-3xl p-3.5 sm:p-4 ${
          shake ? 'animate-shake border-rose-500/70' : 'border-white/10'
        }`}
      >
        <div
          className="mx-auto grid aspect-square w-full max-w-[350px]"
          style={{
            gridTemplateColumns: `repeat(${board.grid}, minmax(0, 1fr))`,
            gap: board.grid >= 6 ? '5px' : '8px',
          }}
        >
          {Array.from({ length: board.grid * board.grid }).map((_, idx) => {
            const isOdd = idx === board.oddIndex;
            const highlightReveal = phase === 'reveal' && isOdd;
            return (
              <button
                key={`${score}-${idx}`}
                type="button"
                aria-label={`타일 ${idx + 1}`}
                disabled={phase !== 'playing'}
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleTileTap(idx);
                }}
                className={`relative rounded-lg transition-transform active:scale-95 ${
                  highlightReveal
                    ? 'z-10 scale-105 ring-4 ring-white shadow-[0_0_24px_rgba(255,255,255,0.95)]'
                    : phase === 'reveal'
                      ? 'opacity-45'
                      : ''
                }`}
                style={{
                  backgroundColor: isOdd ? board.oddColor : board.baseColor,
                  borderRadius: board.grid >= 6 ? '7px' : '12px',
                }}
              />
            );
          })}
        </div>
      </div>

      <p className="text-center text-xs font-semibold text-slate-400">
        {phase === 'reveal' ? (
          <span className="text-cyan-300">✨ 타임오버! 방금 정답 타일은 흰 테두리 위치였습니다!</span>
        ) : (
          '딱 하나 미세하게 다른 색 블록을 터치하세요! (오답 시 -1.5초)'
        )}
      </p>
    </div>
  );
};
