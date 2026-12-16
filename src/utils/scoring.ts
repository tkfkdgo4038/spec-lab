import type { DeviceType, ScoreMap, TestId, TestMeta, TierInfo } from '../types';

export const TEST_LIST: TestMeta[] = [
  {
    id: 'reaction',
    name: '반응속도 측정',
    shortName: '순발력',
    category: 'REFLEX',
    subtitle: '초록불이 켜지는 찰나에 터치 (5회 평균)',
    unit: 'ms',
    lowerIsBetter: true,
    accent: '#22D3EE',
    accentGlow: 'rgba(34, 211, 238, 0.35)',
    iconBg: 'from-cyan-500/20 to-sky-500/5 border-cyan-400/30 text-cyan-300',
    durationLabel: '약 20초',
    howTo: '빨간 대기 화면이 초록색으로 바뀌는 순간 최대한 빠르게 터치하세요. 너무 일찍 누르면 부정출발!',
  },
  {
    id: 'memory',
    name: '순간 패턴 기억',
    shortName: '기억력',
    category: 'MEMORY',
    subtitle: '번쩍인 네온 타일 위치를 모두 기억해 터치',
    unit: 'Lv',
    lowerIsBetter: false,
    accent: '#A855F7',
    accentGlow: 'rgba(168, 85, 247, 0.35)',
    iconBg: 'from-purple-500/20 to-fuchsia-500/5 border-purple-400/30 text-purple-300',
    durationLabel: '약 35초',
    howTo: '잠깐 빛나는 타일의 위치를 기억한 뒤 모두 클릭하세요. 단계가 오를수록 타일 수와 격자가 커집니다. (기회 3번)',
  },
  {
    id: 'color',
    name: '미세 색 차이 찾기',
    shortName: '눈썰미',
    category: 'VISION',
    subtitle: '30초 안에 딱 하나 다른 색 블록 찾아내기',
    unit: '점',
    lowerIsBetter: false,
    accent: '#F43F5E',
    accentGlow: 'rgba(244, 63, 94, 0.35)',
    iconBg: 'from-rose-500/20 to-pink-500/5 border-rose-400/30 text-rose-300',
    durationLabel: '30초',
    howTo: '비슷한 색 타일들 사이에서 미세하게 다른 딱 1개의 블록을 찾으세요. 오답을 누르면 제한시간이 1.5초 줄어듭니다.',
  },
  {
    id: 'sense',
    name: '눈감고 5.00초 저격',
    shortName: '시간감각',
    category: 'SENSE',
    subtitle: '2초 뒤 가려지는 시계, 정확히 5.00초에 정지',
    unit: 'ms 오차',
    lowerIsBetter: true,
    accent: '#F59E0B',
    accentGlow: 'rgba(245, 158, 11, 0.35)',
    iconBg: 'from-amber-500/20 to-orange-500/5 border-amber-400/30 text-amber-300',
    durationLabel: '약 20초',
    howTo: '시작 후 2초가 지나면 타이머가 숨겨집니다. 머릿속으로 박자를 세어 정확히 5.00초에 정지하세요! (3회 중 최고 기록)',
  },
  {
    id: 'stroop',
    name: '뇌지컬 스트룹',
    shortName: '뇌지컬',
    category: 'BRAIN',
    subtitle: '글자 뜻에 속지 말고 "글자 색깔"만 빠르게 선택',
    unit: '점',
    lowerIsBetter: false,
    accent: '#10B981',
    accentGlow: 'rgba(16, 185, 129, 0.35)',
    iconBg: 'from-emerald-500/20 to-teal-500/5 border-emerald-400/30 text-emerald-300',
    durationLabel: '25초',
    howTo: '예를 들어 "빨강"이라고 쓰여 있어도 글자가 파란색이면 [파랑]을 눌러야 합니다. 25초간 뇌 정지를 이겨내세요!',
  },
];

export const TEST_MAP: Record<TestId, TestMeta> = TEST_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<TestId, TestMeta>,
);

export const TIERS: TierInfo[] = [
  {
    id: 'CHALLENGER',
    label: 'CHALLENGER',
    krLabel: '챌린저',
    minScore: 95,
    color: '#22D3EE',
    glow: 'rgba(34, 211, 238, 0.55)',
    badgeBg: 'from-cyan-400 via-sky-300 to-amber-300',
    border: 'border-cyan-300/60',
    taunt: '인간계 졸업 수준. 단톡방에 올리면 조작 의심받습니다.',
  },
  {
    id: 'GRANDMASTER',
    label: 'GRANDMASTER',
    krLabel: '그랜드마스터',
    minScore: 88,
    color: '#FB7185',
    glow: 'rgba(251, 113, 133, 0.5)',
    badgeBg: 'from-rose-400 via-red-400 to-orange-300',
    border: 'border-rose-400/60',
    taunt: '상위 극소수 괴물 피지컬. 프로게이머급 감각입니다.',
  },
  {
    id: 'MASTER',
    label: 'MASTER',
    krLabel: '마스터',
    minScore: 80,
    color: '#C084FC',
    glow: 'rgba(192, 132, 252, 0.45)',
    badgeBg: 'from-purple-400 via-fuchsia-400 to-indigo-300',
    border: 'border-purple-400/60',
    taunt: '친구들 사이에서 무조건 1등 먹을 수준. 도전장 뿌리세요.',
  },
  {
    id: 'DIAMOND',
    label: 'DIAMOND',
    krLabel: '다이아몬드',
    minScore: 70,
    color: '#60A5FA',
    glow: 'rgba(96, 165, 250, 0.4)',
    badgeBg: 'from-blue-400 via-cyan-400 to-indigo-400',
    border: 'border-blue-400/50',
    taunt: '상당히 예리한 피지컬! 조금만 다듬으면 마스터 진입합니다.',
  },
  {
    id: 'PLATINUM',
    label: 'PLATINUM',
    krLabel: '플래티넘',
    minScore: 58,
    color: '#34D399',
    glow: 'rgba(52, 211, 153, 0.35)',
    badgeBg: 'from-emerald-400 via-teal-300 to-cyan-300',
    border: 'border-emerald-400/50',
    taunt: '평균을 확실히 웃도는 감각. 한 판 더 하면 다이아 각!',
  },
  {
    id: 'GOLD',
    label: 'GOLD',
    krLabel: '골드',
    minScore: 45,
    color: '#FBBF24',
    glow: 'rgba(251, 191, 36, 0.32)',
    badgeBg: 'from-amber-400 via-yellow-300 to-orange-300',
    border: 'border-amber-400/50',
    taunt: '딱 건강한 표준 인간! 집중하면 플래티넘은 금방입니다.',
  },
  {
    id: 'SILVER',
    label: 'SILVER',
    krLabel: '실버',
    minScore: 30,
    color: '#CBD5E1',
    glow: 'rgba(203, 213, 225, 0.25)',
    badgeBg: 'from-slate-300 via-slate-200 to-slate-400',
    border: 'border-slate-400/40',
    taunt: '아직 손이 덜 풀렸거나 피곤한 상태시죠? 재도전 추천!',
  },
  {
    id: 'BRONZE',
    label: 'BRONZE',
    krLabel: '브론즈',
    minScore: 18,
    color: '#D97706',
    glow: 'rgba(217, 119, 6, 0.25)',
    badgeBg: 'from-amber-600 via-orange-500 to-amber-700',
    border: 'border-amber-600/40',
    taunt: '잠깐 멍 때리셨나요? 눈 비비고 다시 측정해보세요!',
  },
  {
    id: 'IRON',
    label: 'IRON',
    krLabel: '아이언',
    minScore: 0,
    color: '#94A3B8',
    glow: 'rgba(148, 163, 184, 0.2)',
    badgeBg: 'from-zinc-400 via-slate-500 to-zinc-600',
    border: 'border-zinc-500/40',
    taunt: '심각한 수면 부족이 의심됩니다. 커피 한 잔 후 재도전!',
  },
];

type AnchorPoint = [raw: number, score: number];

/** Piecewise linear interpolation for smooth 0-100 score mapping */
function interpolateScore(raw: number, anchors: AnchorPoint[], lowerIsBetter: boolean): number {
  if (lowerIsBetter) {
    // Anchors sorted ascending by raw (best -> worst)
    if (raw <= anchors[0][0]) return anchors[0][1];
    const last = anchors[anchors.length - 1];
    if (raw >= last[0]) return last[1];
    for (let i = 0; i < anchors.length - 1; i++) {
      const [r1, s1] = anchors[i];
      const [r2, s2] = anchors[i + 1];
      if (raw >= r1 && raw <= r2) {
        const t = (raw - r1) / (r2 - r1);
        return Math.round(s1 + t * (s2 - s1));
      }
    }
  } else {
    // Anchors sorted descending by raw (best -> worst)
    if (raw >= anchors[0][0]) return anchors[0][1];
    const last = anchors[anchors.length - 1];
    if (raw <= last[0]) return last[1];
    for (let i = 0; i < anchors.length - 1; i++) {
      const [r1, s1] = anchors[i];
      const [r2, s2] = anchors[i + 1];
      if (raw <= r1 && raw >= r2) {
        const t = (r1 - raw) / (r1 - r2);
        return Math.round(s1 + t * (s2 - s1));
      }
    }
  }
  return 50;
}

const SCORE_ANCHORS: Record<TestId, AnchorPoint[]> = {
  // ms (lower is better)
  reaction: [
    [155, 100],
    [182, 95],
    [205, 88],
    [228, 80],
    [255, 70],
    [290, 58],
    [340, 45],
    [410, 30],
    [520, 15],
    [700, 5],
  ],
  // cleared level (higher is better)
  memory: [
    [14, 100],
    [12, 95],
    [10, 88],
    [8, 80],
    [7, 72],
    [5, 58],
    [4, 46],
    [3, 34],
    [2, 22],
    [1, 14],
    [0, 5],
  ],
  // stages cleared in 30s (higher is better)
  color: [
    [35, 100],
    [30, 95],
    [26, 88],
    [22, 80],
    [18, 70],
    [14, 58],
    [10, 45],
    [6, 30],
    [3, 18],
    [0, 5],
  ],
  // error in ms from 5000ms (lower is better)
  sense: [
    [8, 100],
    [25, 95],
    [55, 88],
    [95, 80],
    [150, 70],
    [240, 58],
    [360, 45],
    [550, 30],
    [850, 15],
    [1400, 5],
  ],
  // net correct in 25s (higher is better)
  stroop: [
    [36, 100],
    [31, 95],
    [27, 88],
    [23, 80],
    [19, 70],
    [15, 58],
    [11, 45],
    [7, 30],
    [3, 16],
    [0, 5],
  ],
};

export const MOBILE_REACTION_OFFSET_MS = 28;

export function rawToScore(testId: TestId, raw: number, device: DeviceType = 'pc'): number {
  const meta = TEST_MAP[testId];
  // Compensate mobile touchscreen hardware latency (~28ms) for fair tier cutoffs
  const effectiveRaw =
    testId === 'reaction' && device === 'mobile'
      ? Math.max(120, raw - MOBILE_REACTION_OFFSET_MS)
      : raw;
  return Math.max(
    1,
    Math.min(100, interpolateScore(effectiveRaw, SCORE_ANCHORS[testId], meta.lowerIsBetter)),
  );
}

/** Converts 0-100 score to an intuitive "Top X%" percentile */
export function scoreToTopPercent(score: number): number {
  const anchors: AnchorPoint[] = [
    [100, 0.1],
    [97, 0.5],
    [95, 1.2],
    [88, 4.5],
    [80, 11.0],
    [70, 22.0],
    [58, 38.0],
    [45, 56.0],
    [30, 78.0],
    [15, 93.0],
    [0, 99.5],
  ];
  // anchors sorted descending by score
  if (score >= 100) return 0.1;
  if (score <= 0) return 99.5;
  for (let i = 0; i < anchors.length - 1; i++) {
    const [s1, p1] = anchors[i];
    const [s2, p2] = anchors[i + 1];
    if (score <= s1 && score >= s2) {
      const t = (s1 - score) / (s1 - s2);
      const val = p1 + t * (p2 - p1);
      return Number(val.toFixed(val < 10 ? 1 : 0));
    }
  }
  return 50;
}

export function getTierByScore(score: number): TierInfo {
  for (const tier of TIERS) {
    if (score >= tier.minScore) return tier;
  }
  return TIERS[TIERS.length - 1];
}

export function formatRawMetric(testId: TestId, raw: number): string {
  switch (testId) {
    case 'reaction':
      return `${Math.round(raw)}ms`;
    case 'memory':
      return `Lv.${Math.round(raw)}`;
    case 'color':
      return `${Math.round(raw)}점`;
    case 'sense':
      return `±${Math.round(raw)}ms`;
    case 'stroop':
      return `${Math.round(raw)}점`;
  }
}

export function isBetterRaw(testId: TestId, candidate: number, existing: number): boolean {
  return TEST_MAP[testId].lowerIsBetter ? candidate < existing : candidate > existing;
}

export function computeOverall(scores: ScoreMap): {
  completedCount: number;
  avgScore: number;
  topPercent: number;
  tier: TierInfo;
} {
  const entries = Object.values(scores).filter((v): v is NonNullable<typeof v> => Boolean(v));
  const completedCount = entries.length;
  if (completedCount === 0) {
    return {
      completedCount: 0,
      avgScore: 0,
      topPercent: 99,
      tier: TIERS[TIERS.length - 1],
    };
  }
  const sum = entries.reduce((acc, item) => acc + item.score, 0);
  const avgScore = Math.round(sum / completedCount);
  return {
    completedCount,
    avgScore,
    topPercent: scoreToTopPercent(avgScore),
    tier: getTierByScore(avgScore),
  };
}

/** Fun shareable Korean persona title based on best vs weakest stat */
export function generatePersonaTitle(scores: ScoreMap): {
  title: string;
  subtitle: string;
} {
  const completed = (Object.keys(scores) as TestId[])
    .filter((id) => scores[id] !== undefined)
    .map((id) => ({ id, score: scores[id]!.score }));

  if (completed.length === 0) {
    return {
      title: '미측정 신입 피험자',
      subtitle: '첫 테스트를 완료하고 나의 피지컬 티어를 확인해보세요.',
    };
  }

  completed.sort((a, b) => b.score - a.score);
  const best = completed[0];
  const worst = completed[completed.length - 1];
  const avg = Math.round(completed.reduce((s, x) => s + x.score, 0) / completed.length);

  if (completed.length === 5 && avg >= 90 && worst.score >= 80) {
    return {
      title: '인간계 졸업한 오각형 괴물',
      subtitle: '약점이 없습니다. 단톡방에 올리면 바로 종결됩니다.',
    };
  }

  if (completed.length === 5 && avg >= 75 && best.score - worst.score <= 15) {
    return {
      title: '빈틈없는 밸런스형 엘리트',
      subtitle: '어느 하나 빠지지 않는 고른 상위권 피지컬 보유자!',
    };
  }

  const highLabels: Record<TestId, string> = {
    reaction: '프로게이머급 반사신경',
    memory: '포토그래픽 순간 기억력',
    color: '매의 눈 색채 감별사',
    sense: '심장에 원자시계 달린 메트로놈',
    stroop: '풀악셀 뇌지컬 프로세서',
  };

  const lowLabels: Record<TestId, string> = {
    reaction: '반응은 살짝 나무늘보',
    memory: '기억력은 금붕어 모드',
    color: '색감은 관대한 돌부처',
    sense: '시간감각은 자유로운 영혼',
    stroop: '뇌지컬은 가끔 렉 걸림',
  };

  if (completed.length >= 2 && best.score - worst.score >= 22) {
    return {
      title: `${highLabels[best.id]}, ${lowLabels[worst.id]}`,
      subtitle: `${TEST_MAP[best.id].shortName}은 최강이지만 ${TEST_MAP[worst.id].shortName}에서 반전 매력이 터집니다.`,
    };
  }

  return {
    title: highLabels[best.id],
    subtitle: `${TEST_MAP[best.id].shortName} 분야가 가장 돋보입니다. 나머지 종목도 깨서 오각형을 완성해보세요!`,
  };
}

export function scoreToPhysicalAge(score: number): number {
  const anchors: AnchorPoint[] = [
    [100, 17],
    [95, 19],
    [88, 21],
    [80, 24],
    [70, 27],
    [58, 32],
    [45, 39],
    [30, 48],
    [15, 58],
    [0, 68],
  ];
  if (score >= 100) return 17;
  if (score <= 0) return 68;
  for (let i = 0; i < anchors.length - 1; i++) {
    const [s1, a1] = anchors[i];
    const [s2, a2] = anchors[i + 1];
    if (score <= s1 && score >= s2) {
      const t = (s1 - score) / (s1 - s2);
      return Math.round(a1 + t * (a2 - a1));
    }
  }
  return 30;
}

export function getAgeComparison(
  realAge: number,
  physicalAge: number,
): { diff: number; label: string; tone: 'younger' | 'same' | 'older' } {
  const diff = realAge - physicalAge;
  if (diff >= 2) {
    return { diff, label: `실제보다 ${diff}살 젊음!`, tone: 'younger' };
  }
  if (diff <= -2) {
    return { diff, label: `실제보다 ${Math.abs(diff)}살 늙음...`, tone: 'older' };
  }
  return { diff, label: '실제 나이와 거의 일치!', tone: 'same' };
}

export function detectDevice(): DeviceType {
  if (typeof window === 'undefined') return 'pc';
  const coarse = window.matchMedia?.('(pointer: coarse)').matches;
  const uaMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  return coarse || uaMobile ? 'mobile' : 'pc';
}
