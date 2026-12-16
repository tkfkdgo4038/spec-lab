import React from 'react';
import type { ScoreMap, TestId } from '../types';
import { TEST_LIST } from '../utils/scoring';

interface RadarChartProps {
  scores: ScoreMap;
  challengerScores?: ScoreMap | null;
  challengerName?: string;
  size?: number;
}

const AXES: TestId[] = ['reaction', 'memory', 'color', 'sense', 'stroop'];

function polarPoint(cx: number, cy: number, radius: number, index: number, total: number): [number, number] {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / total;
  return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
}

function buildPolygon(scores: ScoreMap, cx: number, cy: number, maxR: number): string {
  return AXES.map((id, idx) => {
    const val = scores[id]?.score ?? 0;
    const r = (Math.max(val, 4) / 100) * maxR;
    const [x, y] = polarPoint(cx, cy, r, idx, AXES.length);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
}

export const RadarChart: React.FC<RadarChartProps> = ({
  scores,
  challengerScores,
  challengerName,
  size = 280,
}) => {
  const cx = 160;
  const cy = 152;
  const maxR = 96;
  const rings = [25, 50, 75, 100];

  const userPolygon = buildPolygon(scores, cx, cy, maxR);
  const hasChallenger = challengerScores && Object.keys(challengerScores).length > 0;
  const challengerPolygon = hasChallenger ? buildPolygon(challengerScores, cx, cy, maxR) : '';

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 320 305"
        style={{ width: '100%', maxWidth: `${size}px` }}
        className="overflow-visible select-none"
        aria-label="오각형 피지컬 능력치 차트"
      >
        <defs>
          <linearGradient id="userFillGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#A855F7" stopOpacity="0.3" />
          </linearGradient>
          <filter id="neonGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Concentric Pentagon Rings */}
        {rings.map((pct) => {
          const r = (pct / 100) * maxR;
          const pts = AXES.map((_, idx) => polarPoint(cx, cy, r, idx, AXES.length).join(',')).join(' ');
          return (
            <polygon
              key={pct}
              points={pts}
              fill="none"
              stroke={pct === 100 ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.07)'}
              strokeWidth={pct === 100 ? 1.2 : 1}
            />
          );
        })}

        {/* Axis Lines */}
        {AXES.map((id, idx) => {
          const [x, y] = polarPoint(cx, cy, maxR, idx, AXES.length);
          return (
            <line
              key={id}
              x1={cx}
              y1={cy}
              x2={x}
              y2={y}
              stroke="rgba(255,255,255,0.09)"
              strokeWidth={1}
            />
          );
        })}

        {/* Challenger Overlay */}
        {hasChallenger && (
          <polygon
            points={challengerPolygon}
            fill="rgba(232, 121, 249, 0.14)"
            stroke="#E879F9"
            strokeWidth={2}
            strokeDasharray="5 4"
          />
        )}

        {/* User Stat Polygon */}
        <polygon
          points={userPolygon}
          fill="url(#userFillGrad)"
          stroke="#22D3EE"
          strokeWidth={2.5}
          filter="url(#neonGlow)"
        />

        {/* Vertex Dots */}
        {AXES.map((id, idx) => {
          const val = scores[id]?.score ?? 0;
          const r = (Math.max(val, 4) / 100) * maxR;
          const [x, y] = polarPoint(cx, cy, r, idx, AXES.length);
          const meta = TEST_LIST[idx];
          return (
            <circle
              key={`dot-${id}`}
              cx={x}
              cy={y}
              r={val > 0 ? 4.2 : 2.5}
              fill={val > 0 ? meta.accent : '#475569'}
              stroke="#07090F"
              strokeWidth={1.5}
            />
          );
        })}

        {/* Axis Labels */}
        {AXES.map((id, idx) => {
          const meta = TEST_LIST[idx];
          const [lx, ly] = polarPoint(cx, cy, maxR + 28, idx, AXES.length);
          const val = scores[id]?.score;
          const anchor = idx === 0 ? 'middle' : idx === 1 || idx === 2 ? 'start' : 'end';
          const dx = idx === 1 || idx === 2 ? -10 : idx === 3 || idx === 4 ? 10 : 0;

          return (
            <g key={`label-${id}`}>
              <text
                x={lx + dx}
                y={ly - 4}
                textAnchor={anchor}
                className="fill-slate-200 text-[12px] font-bold"
              >
                {meta.shortName}
              </text>
              <text
                x={lx + dx}
                y={ly + 11}
                textAnchor={anchor}
                className="font-mono-num text-[11px] font-extrabold"
                fill={val !== undefined ? meta.accent : '#64748B'}
              >
                {val !== undefined ? `${val}점` : '미측정'}
              </text>
            </g>
          );
        })}
      </svg>

      {hasChallenger && (
        <div className="mt-1 flex items-center gap-4 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1.5 text-cyan-300">
            <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" /> 내 스펙
          </span>
          <span className="inline-flex items-center gap-1.5 text-fuchsia-300">
            <span className="h-2.5 w-2.5 rounded-full border border-dashed border-fuchsia-400 bg-fuchsia-400/30" />
            {challengerName || '친구'}님
          </span>
        </div>
      )}
    </div>
  );
};
