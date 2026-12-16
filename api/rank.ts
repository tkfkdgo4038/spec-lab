export type RankCategory = 'overall' | 'reaction' | 'memory' | 'color' | 'sense' | 'stroop';

export interface RankSubmission {
  playerId: string;
  category: RankCategory;
  raw: number;
  score: number;
  nickname: string;
  age?: number;
  device: 'mobile' | 'pc';
}

export interface RankEntry {
  rank: number;
  playerId: string;
  nickname: string;
  age?: number;
  device: 'mobile' | 'pc';
  raw: number;
  score: number;
  updatedAt: number;
}

export interface RankResponse {
  mode: 'live' | 'local';
  dateKst: string;
  category: RankCategory;
  totalPlayers: number;
  dailyTotal: number;
  myRank: number | null;
  myDailyRank: number | null;
  realTopPercent: number | null;
  top50: RankEntry[];
}

const VALID_CATEGORIES = new Set<RankCategory>([
  'overall',
  'reaction',
  'memory',
  'color',
  'sense',
  'stroop',
]);

const LOWER_IS_BETTER: Record<RankCategory, boolean> = {
  overall: false,
  reaction: true,
  memory: false,
  color: false,
  sense: true,
  stroop: false,
};

const RAW_BOUNDS: Record<RankCategory, [min: number, max: number]> = {
  overall: [1, 100],
  reaction: [95, 3000],
  memory: [0, 30],
  color: [0, 70],
  sense: [0, 5000],
  stroop: [0, 90],
};

/** Returns current date string in Asia/Seoul (YYYY-MM-DD) for KST midnight daily reset */
export function getKstDateKey(now = new Date()): string {
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return kst.toISOString().slice(0, 10);
}

/** Converts raw metric into a Redis ZSET sort value (always HIGHER = BETTER in ZSET) */
function toZsetValue(category: RankCategory, raw: number): number {
  return LOWER_IS_BETTER[category] ? -raw : raw;
}

function sanitizeNickname(raw: unknown): string {
  if (typeof raw !== 'string') return '익명 피험자';
  const cleaned = raw.replace(/[<>]/g, '').trim().slice(0, 12);
  return cleaned || '익명 피험자';
}

export function validateSubmission(
  body: unknown,
): { ok: true; data: RankSubmission } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: '잘못된 요청 형식입니다.' };
  }
  const b = body as Record<string, unknown>;
  const category = b.category as RankCategory;
  if (!VALID_CATEGORIES.has(category)) {
    return { ok: false, error: '지원하지 않는 종목입니다.' };
  }

  const playerId =
    typeof b.playerId === 'string'
      ? b.playerId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 36)
      : '';
  if (playerId.length < 6) {
    return { ok: false, error: '유효하지 않은 플레이어 ID입니다.' };
  }

  const raw = typeof b.raw === 'number' ? Math.round(b.raw) : Number.NaN;
  const [minRaw, maxRaw] = RAW_BOUNDS[category];
  if (!Number.isFinite(raw) || raw < minRaw || raw > maxRaw) {
    return { ok: false, error: '비정상적인 측정 기록입니다.' };
  }

  const score = typeof b.score === 'number' ? Math.round(b.score) : Number.NaN;
  if (!Number.isFinite(score) || score < 0 || score > 100) {
    return { ok: false, error: '유효하지 않은 환산 점수입니다.' };
  }

  const age =
    typeof b.age === 'number' && Number.isFinite(b.age) && b.age >= 5 && b.age <= 120
      ? Math.round(b.age)
      : undefined;

  const device = b.device === 'mobile' ? 'mobile' : 'pc';

  return {
    ok: true,
    data: {
      playerId,
      category,
      raw,
      score,
      nickname: sanitizeNickname(b.nickname),
      age,
      device,
    },
  };
}

function calcTopPercent(rank: number | null, total: number): number | null {
  if (rank === null || total <= 0) return null;
  const pct = (rank / total) * 100;
  if (pct < 0.1) return 0.1;
  return Number(pct.toFixed(pct < 10 ? 1 : 0));
}

// ---------------------------------------------------------------------------
// Upstash Redis REST Pipeline Client (zero-dependency, works in Vercel Node)
// ---------------------------------------------------------------------------

function getRedisConfig(): { url: string; token: string } | null {
  const env = (
    globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }
  ).process?.env;
  if (!env) return null;
  const url = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ''), token };
}

async function redisPipeline(
  cfg: { url: string; token: string },
  commands: (string | number)[][],
): Promise<{ result: unknown }[]> {
  const res = await fetch(`${cfg.url}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(commands),
  });
  if (!res.ok) {
    throw new Error(`Upstash Redis error: ${res.status}`);
  }
  return (await res.json()) as { result: unknown }[];
}

async function submitToRedis(
  cfg: { url: string; token: string },
  sub: RankSubmission,
): Promise<RankResponse> {
  const dateKst = getKstDateKey();
  const distKey = `spec:dist:${sub.category}`;
  const dailyKey = `spec:daily:${dateKst}:${sub.category}`;
  const metaKey = `spec:meta:${dateKst}:${sub.category}`;
  const zval = toZsetValue(sub.category, sub.raw);

  const existingRes = await redisPipeline(cfg, [
    ['ZSCORE', dailyKey, sub.playerId],
    ['ZSCORE', distKey, sub.playerId],
  ]);

  const existingDaily = existingRes[0]?.result !== null ? Number(existingRes[0].result) : null;
  const existingDist = existingRes[1]?.result !== null ? Number(existingRes[1].result) : null;

  const metaPayload = JSON.stringify({
    nickname: sub.nickname,
    age: sub.age,
    device: sub.device,
    raw: sub.raw,
    score: sub.score,
    updatedAt: Date.now(),
  });

  const writeCmds: (string | number)[][] = [];
  if (existingDist === null || zval > existingDist) {
    writeCmds.push(['ZADD', distKey, zval, sub.playerId]);
  }
  if (existingDaily === null || zval >= existingDaily) {
    writeCmds.push(['ZADD', dailyKey, zval, sub.playerId]);
    writeCmds.push(['HSET', metaKey, sub.playerId, metaPayload]);
    writeCmds.push(['EXPIRE', dailyKey, 172800]);
    writeCmds.push(['EXPIRE', metaKey, 172800]);
  } else {
    writeCmds.push(['EXPIRE', dailyKey, 172800]);
  }

  if (writeCmds.length > 0) {
    await redisPipeline(cfg, writeCmds);
  }

  return queryFromRedis(cfg, sub.category, sub.playerId);
}

async function queryFromRedis(
  cfg: { url: string; token: string },
  category: RankCategory,
  playerId?: string,
): Promise<RankResponse> {
  const dateKst = getKstDateKey();
  const distKey = `spec:dist:${category}`;
  const dailyKey = `spec:daily:${dateKst}:${category}`;
  const metaKey = `spec:meta:${dateKst}:${category}`;

  const cmds: (string | number)[][] = [
    ['ZCARD', distKey],
    ['ZCARD', dailyKey],
    ['ZREVRANGE', dailyKey, 0, 49, 'WITHSCORES'],
  ];
  if (playerId) {
    cmds.push(['ZREVRANK', distKey, playerId]);
    cmds.push(['ZREVRANK', dailyKey, playerId]);
  }

  const results = await redisPipeline(cfg, cmds);
  const totalPlayers = Number(results[0]?.result ?? 0);
  const dailyTotal = Number(results[1]?.result ?? 0);
  const rawTop = (results[2]?.result as string[] | null) ?? [];

  const myRankRaw = playerId ? results[3]?.result : null;
  const myDailyRankRaw = playerId ? results[4]?.result : null;

  const myRank = myRankRaw !== null && myRankRaw !== undefined ? Number(myRankRaw) + 1 : null;
  const myDailyRank =
    myDailyRankRaw !== null && myDailyRankRaw !== undefined ? Number(myDailyRankRaw) + 1 : null;

  const topIds: string[] = [];
  const topScores: number[] = [];
  for (let i = 0; i < rawTop.length; i += 2) {
    topIds.push(rawTop[i]);
    topScores.push(Number(rawTop[i + 1]));
  }

  let metas: (string | null)[] = [];
  if (topIds.length > 0) {
    const metaRes = await redisPipeline(cfg, [['HMGET', metaKey, ...topIds]]);
    metas = (metaRes[0]?.result as (string | null)[]) ?? [];
  }

  const top50: RankEntry[] = topIds.map((pid, idx) => {
    let parsed: Partial<RankEntry> = {};
    try {
      if (metas[idx]) parsed = JSON.parse(metas[idx]!) as Partial<RankEntry>;
    } catch {
      // ignore malformed
    }
    const zScore = topScores[idx];
    const fallbackRaw = LOWER_IS_BETTER[category] ? Math.abs(zScore) : zScore;
    return {
      rank: idx + 1,
      playerId: pid,
      nickname: parsed.nickname || '익명 피험자',
      age: parsed.age,
      device: parsed.device === 'mobile' ? 'mobile' : 'pc',
      raw: typeof parsed.raw === 'number' ? parsed.raw : fallbackRaw,
      score: typeof parsed.score === 'number' ? parsed.score : 50,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
    };
  });

  return {
    mode: 'live',
    dateKst,
    category,
    totalPlayers,
    dailyTotal,
    myRank,
    myDailyRank,
    realTopPercent: calcTopPercent(myRank, totalPlayers),
    top50,
  };
}

// ---------------------------------------------------------------------------
// Local In-Memory Store (used when Upstash Redis env vars are not linked yet)
// ---------------------------------------------------------------------------

interface StoredItem extends RankSubmission {
  zval: number;
  updatedAt: number;
}

const localStore: Record<string, Map<string, StoredItem>> = {};

function getLocalBucket(dateKst: string, category: RankCategory): Map<string, StoredItem> {
  const key = `${dateKst}:${category}`;
  if (!localStore[key]) {
    localStore[key] = new Map<string, StoredItem>();
  }
  return localStore[key];
}

function buildLocalResponse(
  dateKst: string,
  category: RankCategory,
  playerId?: string,
): RankResponse {
  const bucket = getLocalBucket(dateKst, category);
  const sorted = Array.from(bucket.values()).sort((a, b) => {
    if (b.zval !== a.zval) return b.zval - a.zval;
    return a.updatedAt - b.updatedAt;
  });

  const total = sorted.length;
  const myIdx = playerId ? sorted.findIndex((item) => item.playerId === playerId) : -1;
  const myRank = myIdx >= 0 ? myIdx + 1 : null;

  const top50: RankEntry[] = sorted.slice(0, 50).map((item, idx) => ({
    rank: idx + 1,
    playerId: item.playerId,
    nickname: item.nickname,
    age: item.age,
    device: item.device,
    raw: item.raw,
    score: item.score,
    updatedAt: item.updatedAt,
  }));

  return {
    mode: 'local',
    dateKst,
    category,
    totalPlayers: total,
    dailyTotal: total,
    myRank,
    myDailyRank: myRank,
    realTopPercent: calcTopPercent(myRank, total),
    top50,
  };
}

export async function handleRankGet(
  category: RankCategory,
  playerId?: string,
): Promise<RankResponse> {
  const cfg = getRedisConfig();
  if (cfg) {
    return queryFromRedis(cfg, category, playerId);
  }
  return buildLocalResponse(getKstDateKey(), category, playerId);
}

export async function handleRankPost(sub: RankSubmission): Promise<RankResponse> {
  const cfg = getRedisConfig();
  if (cfg) {
    return submitToRedis(cfg, sub);
  }

  const dateKst = getKstDateKey();
  const bucket = getLocalBucket(dateKst, sub.category);
  const zval = toZsetValue(sub.category, sub.raw);
  const prev = bucket.get(sub.playerId);

  if (!prev || zval >= prev.zval) {
    bucket.set(sub.playerId, {
      ...sub,
      zval,
      updatedAt: Date.now(),
    });
  } else {
    bucket.set(sub.playerId, {
      ...prev,
      nickname: sub.nickname,
      age: sub.age,
    });
  }

  return buildLocalResponse(dateKst, sub.category, sub.playerId);
}

// ---------------------------------------------------------------------------
// Vercel Serverless Web API Route Handlers (GET / POST /api/rank)
// ---------------------------------------------------------------------------

const rateMap = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateMap.set(ip, { count: 1, resetAt: now + 60_000 });
    return false;
  }
  entry.count += 1;
  return entry.count > 30;
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const rawCat = (url.searchParams.get('category') || 'overall') as RankCategory;
    const category: RankCategory = VALID_CATEGORIES.has(rawCat) ? rawCat : 'overall';
    const playerId = url.searchParams.get('playerId') || undefined;

    const result = await handleRankGet(category, playerId);
    return jsonResponse(result, 200);
  } catch (err) {
    console.error('[api/rank GET]', err);
    return jsonResponse({ error: '랭킹 조회 중 오류가 발생했습니다.' }, 500);
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      'unknown';

    if (isRateLimited(ip)) {
      return jsonResponse({ error: '요청이 너무 빠릅니다. 잠시 후 다시 시도하세요.' }, 429);
    }

    const body = await request.json();
    const validated = validateSubmission(body);
    if (!validated.ok) {
      return jsonResponse({ error: validated.error }, 400);
    }

    const result = await handleRankPost(validated.data);
    return jsonResponse(result, 200);
  } catch (err) {
    console.error('[api/rank POST]', err);
    return jsonResponse({ error: '랭킹 등록 중 오류가 발생했습니다.' }, 500);
  }
}
