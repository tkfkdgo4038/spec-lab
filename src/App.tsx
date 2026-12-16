import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Crown, Trophy, Volume2, VolumeX, Zap } from 'lucide-react';
import type {
  ChallengePayload,
  LiveRankSummary,
  RankCategory,
  ScoreMap,
  TestId,
  ViewState,
} from './types';
import {
  computeOverall,
  detectDevice,
  isBetterRaw,
  rawToScore,
  scoreToTopPercent,
  TEST_LIST,
} from './utils/scoring';
import {
  buildGroupChatShareText,
  decodeChallengeFromUrl,
  encodeChallengeUrl,
} from './utils/challenge';
import { trackEvent } from './utils/analytics';
import { submitRankScore } from './utils/ranking';
import { sound } from './utils/sound';
import { HomeHub } from './components/HomeHub';
import { ResultView } from './components/ResultView';
import { LeaderboardView } from './components/LeaderboardView';
import { LegalModal, type LegalTab } from './components/LegalModal';
import { ReactionTest } from './tests/ReactionTest';
import { MemoryTest } from './tests/MemoryTest';
import { ColorTest } from './tests/ColorTest';
import { SenseTest } from './tests/SenseTest';
import { StroopTest } from './tests/StroopTest';

const STORAGE_SCORES_KEY = 'spec_lab_scores_v1';
const STORAGE_NAME_KEY = 'spec_lab_nickname_v1';
const STORAGE_AGE_KEY = 'spec_lab_age_v1';
const STORAGE_SOUND_KEY = 'spec_lab_sound_v1';

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function App() {
  const device = useMemo(() => detectDevice(), []);
  const [view, setView] = useState<ViewState>('home');

  const [scores, setScores] = useState<ScoreMap>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_SCORES_KEY);
      return saved ? (JSON.parse(saved) as ScoreMap) : {};
    } catch {
      return {};
    }
  });

  const [nickname, setNickname] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_NAME_KEY) || '';
    } catch {
      return '';
    }
  });

  const [ageInput, setAgeInput] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_AGE_KEY) || '';
    } catch {
      return '';
    }
  });

  const parsedAge = useMemo(() => {
    const n = Number.parseInt(ageInput, 10);
    if (!Number.isFinite(n) || n < 5 || n > 120) return undefined;
    return n;
  }, [ageInput]);

  const [soundOn, setSoundOn] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_SOUND_KEY);
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });

  const [challenger, setChallenger] = useState<ChallengePayload | null>(() =>
    decodeChallengeFromUrl(),
  );
  const [liveRanks, setLiveRanks] = useState<Partial<Record<RankCategory, LiveRankSummary>>>({});
  const [leaderboardCategory, setLeaderboardCategory] = useState<RankCategory>('overall');
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (challenger) {
      trackEvent('challenge_received', { challenger: challenger.name });
    }
  }, [challenger]);

  useEffect(() => {
    sound.enabled = soundOn;
    try {
      localStorage.setItem(STORAGE_SOUND_KEY, soundOn ? '1' : '0');
    } catch {
      // ignore
    }
  }, [soundOn]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SCORES_KEY, JSON.stringify(scores));
    } catch {
      // ignore
    }
  }, [scores]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_NAME_KEY, nickname);
    } catch {
      // ignore
    }
  }, [nickname]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_AGE_KEY, ageInput);
    } catch {
      // ignore
    }
  }, [ageInput]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  const openLeaderboard = useCallback((cat: RankCategory = 'overall') => {
    setLeaderboardCategory(cat);
    setView('leaderboard');
  }, []);

  const recordTestResult = useCallback(
    (testId: TestId, raw: number): boolean => {
      const prev = scores[testId];
      const isNewBest = !prev || isBetterRaw(testId, raw, prev.raw);
      const computedScore = rawToScore(testId, raw, device);

      trackEvent('test_complete', {
        test_id: testId,
        raw: Math.round(raw),
        score: computedScore,
        is_new_best: isNewBest,
        device,
      });

      const nextScores: ScoreMap = isNewBest
        ? {
            ...scores,
            [testId]: {
              raw,
              score: computedScore,
              topPercent: scoreToTopPercent(computedScore),
              device,
              updatedAt: Date.now(),
            },
          }
        : scores;

      if (isNewBest) {
        setScores(nextScores);
      }

      // Non-blocking background sync for real-time percentile & Daily TOP 50
      const bestRaw = nextScores[testId]?.raw ?? raw;
      const bestScore = nextScores[testId]?.score ?? computedScore;
      void submitRankScore({
        category: testId,
        raw: bestRaw,
        score: bestScore,
        nickname,
        age: parsedAge,
        device,
      }).then((res) => {
        if (res) {
          setLiveRanks((curr) => ({ ...curr, [testId]: res }));
        }
      });

      const nextOverall = computeOverall(nextScores);
      if (nextOverall.completedCount > 0) {
        void submitRankScore({
          category: 'overall',
          raw: nextOverall.avgScore,
          score: nextOverall.avgScore,
          nickname,
          age: parsedAge,
          device,
        }).then((res) => {
          if (res) {
            setLiveRanks((curr) => ({ ...curr, overall: res }));
          }
        });
      }

      return isNewBest;
    },
    [device, nickname, parsedAge, scores],
  );

  // Sync overall ranking whenever user opens the Result view (e.g. after editing nickname/age)
  useEffect(() => {
    if (view !== 'result') return;
    const currOverall = computeOverall(scores);
    if (currOverall.completedCount === 0) return;
    let active = true;
    void submitRankScore({
      category: 'overall',
      raw: currOverall.avgScore,
      score: currOverall.avgScore,
      nickname,
      age: parsedAge,
      device,
    }).then((res) => {
      if (active && res) {
        setLiveRanks((curr) => ({ ...curr, overall: res }));
      }
    });
    return () => {
      active = false;
    };
  }, [device, nickname, parsedAge, scores, view]);

  const getNextUnfinishedTest = useCallback(
    (currentId: TestId): TestId | null => {
      const idx = TEST_LIST.findIndex((t) => t.id === currentId);
      // Look forward first for uncompleted tests
      for (let i = 1; i < TEST_LIST.length; i++) {
        const candidate = TEST_LIST[(idx + i) % TEST_LIST.length].id;
        if (!scores[candidate]) return candidate;
      }
      return null;
    },
    [scores],
  );

  const handleShare = useCallback(
    async (focusTest?: TestId): Promise<boolean> => {
      const url = encodeChallengeUrl(nickname, device, scores, focusTest, parsedAge);
      const text = buildGroupChatShareText(nickname, scores, url, focusTest, parsedAge);
      trackEvent('challenge_share', { scope: focusTest ?? 'overall', device });

      // On mobile browsers supporting Web Share API, launch native KakaoTalk/SNS share sheet first
      if (device === 'mobile' && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        try {
          await navigator.share({
            title: 'SPEC LAB — 피지컬 도전장',
            text,
            url,
          });
          showToast('🔥 도전장을 공유했습니다!');
          return true;
        } catch (err) {
          // If user dismissed share sheet, silently fall back to clipboard copy
          if (err instanceof DOMException && err.name === 'AbortError') {
            return false;
          }
        }
      }

      const ok = await copyTextToClipboard(text);
      if (ok) {
        showToast('🔥 단톡방 도전장이 복사되었습니다! 바로 붙여넣기 하세요.');
      } else {
        showToast('복사에 실패했습니다. 브라우저 권한을 확인해주세요.');
      }
      return ok;
    },
    [device, nickname, parsedAge, scores, showToast],
  );

  const handleDismissChallenge = () => {
    setChallenger(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('c');
    window.history.replaceState({}, '', url.toString());
  };

  const handleResetAll = () => {
    setScores({});
    try {
      localStorage.removeItem(STORAGE_SCORES_KEY);
    } catch {
      // ignore
    }
    setView('home');
    showToast('모든 기록이 초기화되었습니다.');
  };

  const overall = computeOverall(scores);
  const isTestView = view !== 'home' && view !== 'result' && view !== 'leaderboard';

  const renderTestView = (testId: TestId) => {
    const nextTestId = getNextUnfinishedTest(testId);
    const commonProps = {
      device,
      age: parsedAge,
      previousBest: scores[testId]?.raw,
      challenger,
      liveRank: liveRanks[testId],
      nextTestId,
      onComplete: (raw: number) => recordTestResult(testId, raw),
      onNext: () => setView(nextTestId ?? 'result'),
      onGoHome: () => setView('home'),
      onOpenLeaderboard: () => openLeaderboard(testId),
      onShareSingle: () => handleShare(testId),
    };

    switch (testId) {
      case 'reaction':
        return <ReactionTest {...commonProps} />;
      case 'memory':
        return <MemoryTest {...commonProps} />;
      case 'color':
        return <ColorTest {...commonProps} />;
      case 'sense':
        return <SenseTest {...commonProps} />;
      case 'stroop':
        return <StroopTest {...commonProps} />;
    }
  };

  return (
    <div className="bg-cyber-grid flex min-h-dvh flex-col text-slate-100">
      {/* Sticky Minimal Header */}
      <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#07090F]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
          <div className="flex items-center gap-2">
            {view !== 'home' && (
              <button
                type="button"
                onClick={() => {
                  sound.click();
                  setView('home');
                }}
                aria-label="홈으로"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                sound.click();
                setView('home');
              }}
              className="flex items-center gap-2 text-left"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-purple-500 text-slate-950 shadow-[0_0_16px_rgba(34,211,238,0.4)]">
                <Zap className="h-4 w-4 fill-current" />
              </div>
              <div className="leading-none">
                <span className="font-display text-sm font-black tracking-wider text-white">
                  SPEC LAB
                </span>
                <span className="block text-[10px] font-medium text-slate-400">
                  인간 피지컬 측정소
                </span>
              </div>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {view !== 'leaderboard' && (
              <button
                type="button"
                onClick={() => {
                  sound.click();
                  openLeaderboard('overall');
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-amber-400/35 bg-amber-400/10 px-2.5 py-1.5 text-xs font-extrabold text-amber-200 transition hover:bg-amber-400/20"
              >
                <Crown className="h-3.5 w-3.5 text-amber-300" />
                <span>TOP 50</span>
              </button>
            )}

            {overall.completedCount > 0 && view !== 'result' && (
              <button
                type="button"
                onClick={() => {
                  sound.click();
                  setView('result');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-1.5 text-xs font-bold text-cyan-200 transition hover:bg-cyan-400/20"
              >
                <Trophy className="h-3.5 w-3.5 text-amber-300" />
                <span className="font-mono-num">{overall.completedCount}/5</span>
                <span className="hidden sm:inline">티어표</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSoundOn((prev) => !prev)}
              aria-label={soundOn ? '효과음 끄기' : '효과음 켜기'}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              {soundOn ? <Volume2 className="h-4 w-4 text-cyan-300" /> : <VolumeX className="h-4 w-4 text-slate-500" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-start px-4 py-6 sm:py-8">
        {view === 'home' && (
          <HomeHub
            nickname={nickname}
            onChangeNickname={setNickname}
            ageInput={ageInput}
            onChangeAgeInput={setAgeInput}
            device={device}
            scores={scores}
            challenger={challenger}
            onDismissChallenge={handleDismissChallenge}
            onStartTest={(id) => setView(id)}
            onOpenResult={() => setView('result')}
            onOpenLeaderboard={() => openLeaderboard('overall')}
          />
        )}

        {isTestView && renderTestView(view)}

        {view === 'result' && (
          <ResultView
            nickname={nickname}
            onChangeNickname={setNickname}
            ageInput={ageInput}
            onChangeAgeInput={setAgeInput}
            age={parsedAge}
            device={device}
            scores={scores}
            challenger={challenger}
            liveOverallRank={liveRanks.overall}
            onStartTest={(id) => setView(id)}
            onOpenLeaderboard={() => openLeaderboard('overall')}
            onShareAll={() => handleShare()}
            onResetAll={handleResetAll}
            onGoHome={() => setView('home')}
          />
        )}

        {view === 'leaderboard' && (
          <LeaderboardView
            initialCategory={leaderboardCategory}
            onStartTest={(id) => setView(id)}
            onGoHome={() => setView('home')}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/[0.06] py-6 text-center text-[11px] text-slate-500">
        <div className="mx-auto flex max-w-2xl flex-col items-center gap-2.5 px-4">
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-medium text-slate-400">
            <button type="button" onClick={() => setLegalTab('about')} className="hover:text-cyan-300">
              서비스 소개
            </button>
            <span className="text-slate-700">·</span>
            <button type="button" onClick={() => setLegalTab('privacy')} className="hover:text-cyan-300">
              개인정보처리방침
            </button>
            <span className="text-slate-700">·</span>
            <button type="button" onClick={() => setLegalTab('terms')} className="hover:text-cyan-300">
              이용약관
            </button>
          </div>
          <p>SPEC LAB · 모든 측정은 브라우저 로컬에서 즉시 실행됩니다.</p>
        </div>
      </footer>

      <LegalModal tab={legalTab} onChangeTab={setLegalTab} onClose={() => setLegalTab(null)} />

      {/* Toast Notification */}
      {toast && (
        <div className="animate-float-up fixed bottom-5 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-2xl border border-cyan-400/40 bg-slate-900/95 px-4 py-3 text-center text-xs font-bold text-cyan-100 shadow-[0_8px_32px_rgba(0,0,0,0.6)] backdrop-blur-xl">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
