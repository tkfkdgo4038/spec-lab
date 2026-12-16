import type { DeviceType, ScoreMap, TestId } from '../types';
import {
  computeOverall,
  formatRawMetric,
  generatePersonaTitle,
  getAgeComparison,
  scoreToPhysicalAge,
  TEST_LIST,
} from './scoring';

const AXES: TestId[] = ['reaction', 'memory', 'color', 'sense', 'stroop'];

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function downloadResultCardPng(
  name: string,
  device: DeviceType,
  scores: ScoreMap,
  age?: number,
): void {
  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const overall = computeOverall(scores);
  const persona = generatePersonaTitle(scores);
  const physAge = scoreToPhysicalAge(overall.avgScore);
  const displayName = name.trim() || '익명 피험자';
  const nameWithAge = age ? `${displayName} (${age}세)` : displayName;

  // Background
  ctx.fillStyle = '#07090F';
  ctx.fillRect(0, 0, width, height);

  // Top radial glow
  const grad = ctx.createRadialGradient(width / 2, 180, 40, width / 2, 220, 620);
  grad.addColorStop(0, `${overall.tier.color}38`);
  grad.addColorStop(1, 'rgba(7, 9, 15, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, 750);

  // Subtle Grid
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Outer Card Frame
  roundRect(ctx, 56, 56, width - 112, height - 112, 44);
  ctx.fillStyle = 'rgba(15, 20, 32, 0.88)';
  ctx.fill();
  ctx.strokeStyle = `${overall.tier.color}70`;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Brand Header
  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 26px Pretendard, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SPEC LAB · 인간 피지컬 측정소', width / 2, 130);

  // User Name + Age + Device
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '800 40px Pretendard, sans-serif';
  ctx.fillText(`${nameWithAge} · ${device === 'mobile' ? '모바일' : 'PC'}`, width / 2, 194);

  // Tier Pill
  roundRect(ctx, width / 2 - 220, 224, 440, 78, 39);
  ctx.fillStyle = overall.tier.color;
  ctx.fill();
  ctx.fillStyle = '#07090F';
  ctx.font = '900 36px Orbitron, Pretendard, sans-serif';
  ctx.fillText(`${overall.tier.label}`, width / 2, 276);

  // Score & Percentile
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 50px JetBrains Mono, Pretendard, sans-serif';
  ctx.fillText(`상위 ${overall.topPercent}%  ·  ${overall.avgScore}점`, width / 2, 368);

  // Physical Age Comparison Line
  const ageSummary = age
    ? `실제 ${age}세 → 피지컬 나이 ${physAge}세 (${getAgeComparison(age, physAge).label})`
    : `측정 피지컬 나이 ${physAge}세`;
  ctx.fillStyle = '#22D3EE';
  ctx.font = '800 28px Pretendard, sans-serif';
  ctx.fillText(ageSummary, width / 2, 418);

  // Persona Title
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '700 28px Pretendard, sans-serif';
  ctx.fillText(`"${persona.title}"`, width / 2, 464);

  // Pentagon Radar Chart
  const cx = width / 2;
  const cy = 675;
  const maxR = 165;

  [0.25, 0.5, 0.75, 1].forEach((ratio) => {
    ctx.beginPath();
    AXES.forEach((_, idx) => {
      const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / AXES.length;
      const x = cx + maxR * ratio * Math.cos(angle);
      const y = cy + maxR * ratio * Math.sin(angle);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.strokeStyle = ratio === 1 ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.09)';
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  // Polygon Fill
  ctx.beginPath();
  AXES.forEach((id, idx) => {
    const val = Math.max(scores[id]?.score ?? 0, 5);
    const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / AXES.length;
    const x = cx + maxR * (val / 100) * Math.cos(angle);
    const y = cy + maxR * (val / 100) * Math.sin(angle);
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = 'rgba(34, 211, 238, 0.28)';
  ctx.fill();
  ctx.strokeStyle = '#22D3EE';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Radar Labels
  AXES.forEach((id, idx) => {
    const meta = TEST_LIST[idx];
    const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / AXES.length;
    const lx = cx + (maxR + 48) * Math.cos(angle);
    const ly = cy + (maxR + 48) * Math.sin(angle);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '700 26px Pretendard, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(meta.shortName, lx, ly + 8);
  });

  // 5 Stat Rows
  const startY = 900;
  TEST_LIST.forEach((meta, idx) => {
    const y = startY + idx * 66;
    const rec = scores[meta.id];
    roundRect(ctx, 110, y, width - 220, 54, 16);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.fillStyle = meta.accent;
    ctx.font = '800 24px Pretendard, sans-serif';
    ctx.fillText(`${meta.shortName} · ${meta.name}`, 142, y + 36);

    ctx.textAlign = 'right';
    ctx.fillStyle = rec ? '#FFFFFF' : '#64748B';
    ctx.font = '800 25px JetBrains Mono, Pretendard, sans-serif';
    ctx.fillText(
      rec ? `${formatRawMetric(meta.id, rec.raw)} (상위 ${rec.topPercent}%)` : '미측정',
      width - 142,
      y + 36,
    );
  });

  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#64748B';
  ctx.font = '600 24px Pretendard, sans-serif';
  ctx.fillText('내 기록 깰 수 있으면 도전해봐 · SPEC LAB', width / 2, height - 86);

  const link = document.createElement('a');
  link.download = `spec-lab-${overall.tier.id.toLowerCase()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
