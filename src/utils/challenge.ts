import type { ChallengePayload, DeviceType, ScoreMap, TestId } from '../types';
import {
  computeOverall,
  formatRawMetric,
  rawToScore,
  scoreToPhysicalAge,
  scoreToTopPercent,
  TEST_MAP,
} from './scoring';

const COMPACT_KEYS: Record<TestId, string> = {
  reaction: 'r',
  memory: 'm',
  color: 'c',
  sense: 's',
  stroop: 'b',
};

const REVERSE_KEYS: Record<string, TestId> = {
  r: 'reaction',
  m: 'memory',
  c: 'color',
  s: 'sense',
  b: 'stroop',
};

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64: string): string {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeChallengeUrl(
  name: string,
  device: DeviceType,
  scores: ScoreMap,
  focusTest?: TestId,
  age?: number,
): string {
  const compact: Record<string, unknown> = {
    n: (name.trim() || '도전자').slice(0, 12),
    d: device === 'mobile' ? 'm' : 'p',
  };
  if (typeof age === 'number' && Number.isFinite(age) && age >= 5 && age <= 120) {
    compact.a = Math.round(age);
  }

  const keys = focusTest ? [focusTest] : (Object.keys(scores) as TestId[]);
  for (const id of keys) {
    const rec = scores[id];
    if (rec) {
      compact[COMPACT_KEYS[id]] = Math.round(rec.raw);
    }
  }

  const encoded = toBase64Url(JSON.stringify(compact));
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('c', encoded);
  return url.toString();
}

export function decodeChallengeFromUrl(): ChallengePayload | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('c');
  if (!raw) return null;

  try {
    const parsed = JSON.parse(fromBase64Url(raw)) as Record<string, unknown>;
    const raws: Partial<Record<TestId, number>> = {};

    for (const [k, testId] of Object.entries(REVERSE_KEYS)) {
      const val = parsed[k];
      if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
        raws[testId] = val;
      }
    }

    if (Object.keys(raws).length === 0) return null;

    const parsedAge =
      typeof parsed.a === 'number' && Number.isFinite(parsed.a) && parsed.a >= 5 && parsed.a <= 120
        ? Math.round(parsed.a)
        : undefined;

    return {
      name: typeof parsed.n === 'string' && parsed.n.trim() ? parsed.n.trim().slice(0, 12) : '친구',
      age: parsedAge,
      device: parsed.d === 'm' ? 'mobile' : 'pc',
      raws,
    };
  } catch {
    return null;
  }
}

export function challengeToScoreMap(payload: ChallengePayload): ScoreMap {
  const map: ScoreMap = {};
  for (const [id, raw] of Object.entries(payload.raws) as [TestId, number][]) {
    const score = rawToScore(id, raw, payload.device);
    map[id] = {
      raw,
      score,
      topPercent: scoreToTopPercent(score),
      device: payload.device,
      updatedAt: Date.now(),
    };
  }
  return map;
}

export function buildGroupChatShareText(
  name: string,
  scores: ScoreMap,
  url: string,
  focusTest?: TestId,
  age?: number,
): string {
  const baseName = name.trim() || '나';
  const displayName = age ? `${baseName}(${age}세)` : baseName;

  if (focusTest && scores[focusTest]) {
    const rec = scores[focusTest]!;
    const meta = TEST_MAP[focusTest];
    const physAge = scoreToPhysicalAge(rec.score);
    return [
      `⚡ [SPEC LAB 피지컬 도전장]`,
      `${displayName}의 ${meta.name}: ${formatRawMetric(focusTest, rec.raw)} (상위 ${rec.topPercent}% · 피지컬 ${physAge}세)`,
      `이 기록 깰 수 있는 사람? 👇`,
      url,
    ].join('\n');
  }

  const overall = computeOverall(scores);
  const physAge = scoreToPhysicalAge(overall.avgScore);
  const ageLine = age
    ? `🧬 실제 ${age}세 → 피지컬 나이 ${physAge}세`
    : `🧬 측정 피지컬 나이: ${physAge}세`;
  const lines = (Object.keys(scores) as TestId[])
    .filter((id) => scores[id])
    .map((id) => `• ${TEST_MAP[id].shortName}: ${formatRawMetric(id, scores[id]!.raw)} (상위 ${scores[id]!.topPercent}%)`);

  return [
    `🏆 [SPEC LAB 종합 피지컬 측정 결과]`,
    `${displayName} — ${overall.tier.krLabel} (${overall.avgScore}점 · 상위 ${overall.topPercent}%)`,
    ageLine,
    ...lines,
    ``,
    `단톡방 서열 정리 ㄱㄱ 👇 내 기록 깨봐!`,
    url,
  ].join('\n');
}
