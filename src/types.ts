export type TestId = 'reaction' | 'memory' | 'color' | 'sense' | 'stroop';

export type RankCategory = 'overall' | TestId;

export type ViewState = 'home' | 'result' | 'leaderboard' | TestId;

export type DeviceType = 'mobile' | 'pc';

export type TierId =
  | 'CHALLENGER'
  | 'GRANDMASTER'
  | 'MASTER'
  | 'DIAMOND'
  | 'PLATINUM'
  | 'GOLD'
  | 'SILVER'
  | 'BRONZE'
  | 'IRON';

export interface TierInfo {
  id: TierId;
  label: string;
  krLabel: string;
  minScore: number;
  color: string;
  glow: string;
  badgeBg: string;
  border: string;
  taunt: string;
}

export interface TestRecord {
  /** Primary raw metric (reaction: ms, memory: level, color: score, sense: errorMs, stroop: score) */
  raw: number;
  /** Normalized 0-100 score */
  score: number;
  /** Top X% (e.g., 1.4 means 상위 1.4%) */
  topPercent: number;
  /** Device used when recorded */
  device: DeviceType;
  /** Timestamp */
  updatedAt: number;
}

export type ScoreMap = Partial<Record<TestId, TestRecord>>;

export interface ChallengePayload {
  name: string;
  age?: number;
  device: DeviceType;
  /** Raw metrics for each completed test */
  raws: Partial<Record<TestId, number>>;
}

export interface TestMeta {
  id: TestId;
  name: string;
  shortName: string;
  category: string;
  subtitle: string;
  unit: string;
  lowerIsBetter: boolean;
  accent: string;
  accentGlow: string;
  iconBg: string;
  durationLabel: string;
  howTo: string;
}

export interface RankEntry {
  rank: number;
  playerId: string;
  nickname: string;
  age?: number;
  device: DeviceType;
  raw: number;
  score: number;
  updatedAt: number;
}

export interface LiveRankSummary {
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
