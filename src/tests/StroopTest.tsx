import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Flame, Play, Shuffle, Sparkles, Swords, Timer } from 'lucide-react';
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

type Phase = 'intro' | 'playing' | 'finished';

interface ColorOption {
  id: string;
  label: string;
  hex: string;
  keyHint: string;
  glow: string;
}

const COLORS: ColorOption[] = [
  { id: 'red', label: '빨강', hex: '#FF3B5C', keyHint: '1', glow: 'rgba(255, 59, 92, 0.55)' },
  { id: 'blue', label: '파랑', hex: '#38BDF8', keyHint: '2', glow: 'rgba(56, 189, 248, 0.55)' },
  { id: 'green', label: '초록', hex: '#10B981', keyHint: '3', glow: 'rgba(16, 185, 129, 0.55)' },
  { id: 'yellow', label: '노랑', hex: '#FACC15', keyHint: '4', glow: 'rgba(250, 204, 21, 0.55)' },
];

interface StroopPrompt {
  word: ColorOption;
  ink: ColorOption;
}

const GAME_SECONDS = 25;
const OVERDRIVE_THRESHOLD = 12;

function shuffleColors(list: ColorOption[]): ColorOption[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function nextPrompt(prevInkId?: string): StroopPrompt {
  // Choose ink color (avoid repeating the exact same ink twice in a row too often)
  let ink = COLORS[Math.floor(Math.random() * COLORS.length)];
  if (prevInkId && Math.random() < 0.7) {
    const others = COLORS.filter((c) => c.id !== prevInkId);
    ink = others[Math.floor(Math.random() * others.length)];
  }

  // 85% incongruent for authentic brain-melting Stroop interference
  const incongruent = Math.random() < 0.85;
  const wordPool = incongruent ? COLORS.filter((c) => c.id !== ink.id) : [ink];
  const word = wordPool[Math.floor(Math.random() * wordPool.length)];
  return { word, ink };
}

export const StroopTest: React.FC<Props> = ({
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
  const [prompt, setPrompt] = useState<StroopPrompt>(() => nextPrompt());
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GAME_SECONDS);
  const [buttonOrder, setButtonOrder] = useState<ColorOption[]>(COLORS);
  const [overdriveFlash, setOverdriveFlash] = useState(false);
  const [feedback, setFeedback] = useState<'none' | 'ok' | 'bad'>('none');
  const [isNewBest, setIsNewBest] = useState(false);

  const scoreRef = useRef(0);
  const lastTickSecRef = useRef(6);
  const endAtRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  const stopLoop = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  useEffect(() => stopLoop, []);

  const finishGame = useCallback(() => {
    stopLoop();
    const finalScore = scoreRef.current;
    const newBest = onComplete(finalScore);
    setIsNewBest(newBest);
    sound.tierReveal();
    setPhase('finished');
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
    scoreRef.current = 0;
    lastTickSecRef.current = 6;
    setScore(0);
    setCorrectCount(0);
    setWrongCount(0);
    setCombo(0);
    setMaxCombo(0);
    setTimeLeft(GAME_SECONDS);
    setButtonOrder(COLORS);
    setOverdriveFlash(false);
    setPrompt(nextPrompt());
    setFeedback('none');
    endAtRef.current = performance.now() + GAME_SECONDS * 1000;
    setPhase('playing');
    startLoop();
  };

  const handleAnswer = useCallback(
    (selectedId: string) => {
      if (phase !== 'playing') return;

      if (selectedId === prompt.ink.id) {
        const nextScore = scoreRef.current + 1;
        scoreRef.current = nextScore;
        setScore(nextScore);
        setCorrectCount((c) => c + 1);
        setCombo((prev) => {
          const nc = prev + 1;
          setMaxCombo((m) => Math.max(m, nc));
          return nc;
        });
        setFeedback('ok');
        sound.hit(Math.min(12, nextScore));
        setPrompt((p) => nextPrompt(p.ink.id));

        // Overdrive mode: shuffle button layout every 3 hits once score >= 12
        if (nextScore >= OVERDRIVE_THRESHOLD && (nextScore - OVERDRIVE_THRESHOLD) % 3 === 0) {
          setButtonOrder((prev) => shuffleColors(prev));
          setOverdriveFlash(true);
          window.setTimeout(() => setOverdriveFlash(false), 650);
        }
      } else {
        const nextScore = Math.max(0, scoreRef.current - 1);
        scoreRef.current = nextScore;
        setScore(nextScore);
        setWrongCount((w) => w + 1);
        setCombo(0);
        setFeedback('bad');
        sound.fail();
      }
      window.setTimeout(() => setFeedback('none'), 220);
    },
    [phase, prompt.ink.id],
  );

  // Keyboard 1-4 mapped to current button order for PC
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phase !== 'playing' || e.repeat) return;
      const idx = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
      if (idx !== -1 && buttonOrder[idx]) {
        e.preventDefault();
        handleAnswer(buttonOrder[idx].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [buttonOrder, handleAnswer, phase]);

  if (phase === 'finished') {
    return (
      <TestResultPanel
        testId="stroop"
        raw={score}
        isNewBest={isNewBest}
        previousBest={previousBest}
        age={age}
        device={device}
        challenger={challenger}
        liveRank={liveRank}
        nextTestId={nextTestId}
        details={[
          { label: '정답', value: `${correctCount}개` },
          { label: '오답(-1)', value: `${wrongCount}회` },
          { label: '최대 콤보', value: `${maxCombo}연속` },
        ]}
        onRetry={handleStart}
        onNext={onNext}
        onGoHome={onGoHome}
        onOpenLeaderboard={onOpenLeaderboard}
        onShareSingle={onShareSingle}
      />
    );
  }

  const challengerRaw = challenger?.raws.stroop;

  if (phase === 'intro') {
    return (
      <div className="glass-panel mx-auto flex min-h-[380px] w-full max-w-lg flex-col items-center justify-center rounded-3xl border-emerald-400/30 p-6 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-400/30 bg-emerald-500/15 text-emerald-300">
          <Sparkles className="h-8 w-8" />
        </div>
        <h2 className="mt-4 text-2xl font-extrabold text-white">{TEST_MAP.stroop.name}</h2>
        <p className="mt-2 max-w-xs text-sm leading-relaxed text-slate-300">{TEST_MAP.stroop.howTo}</p>

        {/* Mini Example */}
        <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs text-slate-300">
          예시:{' '}
          <span className="mx-1 text-base font-black" style={{ color: '#38BDF8' }}>
            빨강
          </span>{' '}
          → 정답은 <strong className="text-sky-300">[파랑]</strong>!
        </div>

        {challenger && challengerRaw !== undefined && (
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-fuchsia-400/30 bg-fuchsia-500/10 px-3 py-1 text-xs font-bold text-fuchsia-200">
            <Swords className="h-3.5 w-3.5" />
            {challenger.name}님 기록: {formatRawMetric('stroop', challengerRaw)}
          </div>
        )}

        <button
          type="button"
          onClick={handleStart}
          className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-400 px-7 py-3.5 text-sm font-extrabold text-slate-950 shadow-[0_0_24px_rgba(16,185,129,0.45)] transition active:scale-[0.98]"
        >
          <Play className="h-4 w-4 fill-current" />
          25초 뇌지컬 측정 시작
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
          <span className="font-mono-num rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-sm font-extrabold text-emerald-200">
            SCORE {score}
          </span>
          {combo >= 3 && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-amber-400/15 px-2 py-0.5 text-xs font-extrabold text-amber-300">
              <Flame className="h-3.5 w-3.5" /> {combo} COMBO
            </span>
          )}
          {score >= OVERDRIVE_THRESHOLD && (
            <span
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-extrabold transition-all ${
                overdriveFlash
                  ? 'scale-105 border-fuchsia-300 bg-fuchsia-500/30 text-fuchsia-100'
                  : 'border-fuchsia-400/30 bg-fuchsia-500/15 text-fuchsia-300'
              }`}
            >
              <Shuffle className="h-3 w-3" /> OVERDRIVE
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <Timer className={`h-4 w-4 ${timeLeft <= 5 ? 'text-rose-400 animate-pulse' : 'text-slate-300'}`} />
          <span
            className={`font-mono-num text-lg font-extrabold ${
              timeLeft <= 5 ? 'text-rose-400' : 'text-white'
            }`}
          >
            {timeLeft.toFixed(1)}s
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full rounded-full ${
            timeLeft <= 5 ? 'bg-rose-500' : 'bg-gradient-to-r from-emerald-400 to-teal-300'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Prompt Card */}
      <div
        className={`glass-panel game-surface flex min-h-[210px] flex-col items-center justify-center rounded-3xl p-6 text-center transition-all ${
          feedback === 'bad'
            ? 'animate-shake border-rose-500/70 bg-rose-950/30'
            : feedback === 'ok'
              ? 'border-emerald-400/50'
              : 'border-white/10'
        }`}
      >
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-bold text-slate-300">
          글자 뜻 ✕ → <span className="text-emerald-300">글자의 색깔</span>을 고르세요!
        </span>

        <div
          className="mt-5 text-6xl font-black tracking-wider sm:text-7xl"
          style={{
            color: prompt.ink.hex,
            textShadow: `0 0 32px ${prompt.ink.glow}`,
          }}
        >
          {prompt.word.label}
        </div>
      </div>

      {/* 4 Neutral Answer Buttons (Pure Stroop + Overdrive Shuffle!) */}
      <div className="game-surface grid grid-cols-2 gap-3">
        {buttonOrder.map((opt, idx) => (
          <button
            key={opt.id}
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              handleAnswer(opt.id);
            }}
            className={`flex items-center justify-between rounded-2xl border px-5 py-4 text-lg font-extrabold text-white transition active:scale-95 hover:border-white/25 hover:bg-slate-800/90 ${
              overdriveFlash
                ? 'border-fuchsia-400/50 bg-fuchsia-950/35'
                : 'border-white/12 bg-slate-900/90'
            }`}
          >
            <span>{opt.label}</span>
            {device === 'pc' && (
              <span className="font-mono-num rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] font-semibold text-slate-400">
                {idx + 1}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
};
