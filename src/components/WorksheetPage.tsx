import { memo } from 'react';
import { baselineRatio, dotsFor, FONT_FAMILY, FONT_RATIO, FONT_WEIGHT } from '../lib/dots';
import { MARGIN, PAGE_H, PAGE_W, PT_PER_IN, type Cell, type Page, type SheetSettings } from '../lib/layout';

interface Props {
  page: Page;
  pageIndex: number;
  pageCount: number;
  settings: SheetSettings;
  childName: string;
}

const INK = '#111';
const TRACE = '#6b6b6b';
const GUIDE = '#c9c9c9';
const BOX = '#8a8a8a';

/** 점 간격·크기 (inch). 칸이 클수록 조금 넓게. */
function dotSpec(boxIn: number) {
  return { spacingIn: 0.045 + 0.03 * boxIn, radiusIn: 0.011 + 0.006 * boxIn };
}

function Glyph({ cell, settings }: { cell: Cell; settings: SheetSettings }) {
  const { x, y, size, ch, kind } = cell;
  if (ch === ' ' || kind === 'blank') return null;
  const fontSize = size * FONT_RATIO;
  const tx = x + size / 2;
  const ty = y + size * baselineRatio();
  const textProps = {
    x: tx,
    y: ty,
    fontSize,
    fontFamily: FONT_FAMILY,
    fontWeight: FONT_WEIGHT,
    textAnchor: 'middle' as const,
  };

  if (kind === 'model') return <text {...textProps} fill={INK}>{ch}</text>;

  if (settings.traceStyle === 'gray') return <text {...textProps} fill="#cfcfcf">{ch}</text>;

  if (settings.traceStyle === 'outline') {
    return (
      <text
        {...textProps}
        fontWeight={700}
        fill="none"
        stroke={TRACE}
        strokeWidth={size * 0.012}
        strokeDasharray={`${size * 0.012} ${size * 0.025}`}
        strokeLinecap="round"
      >
        {ch}
      </text>
    );
  }

  const { spacingIn, radiusIn } = dotSpec(settings.boxIn);
  const r = radiusIn * PT_PER_IN;
  const dots = dotsFor(ch, spacingIn / settings.boxIn);
  return (
    <g fill={TRACE}>
      {dots.map((d, i) => (
        <circle key={i} cx={x + d.x * size} cy={y + d.y * size} r={r} />
      ))}
    </g>
  );
}

function Box({ cell, cross }: { cell: Cell; cross: boolean }) {
  const { x, y, size } = cell;
  const dash = `${size * 0.04} ${size * 0.04}`;
  return (
    <g>
      {cross && (
        <g stroke={GUIDE} strokeWidth={0.6} strokeDasharray={dash}>
          <line x1={x + size / 2} y1={y} x2={x + size / 2} y2={y + size} />
          <line x1={x} y1={y + size / 2} x2={x + size} y2={y + size / 2} />
        </g>
      )}
      <rect x={x} y={y} width={size} height={size} fill="none" stroke={BOX} strokeWidth={0.9} />
    </g>
  );
}

function WorksheetPageImpl({ page, pageIndex, pageCount, settings, childName }: Props) {
  const top = MARGIN;
  const right = PAGE_W - MARGIN;
  const bottom = PAGE_H - MARGIN;
  const label = { fontFamily: FONT_FAMILY, fill: '#333' };
  return (
    <svg
      className="sheet"
      viewBox={`0 0 ${PAGE_W} ${PAGE_H}`}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={`${settings.title} ${pageIndex + 1}쪽`}
    >
      <rect width={PAGE_W} height={PAGE_H} fill="#fff" />

      {/* 머리: 제목, 이름, 날짜 */}
      <text x={MARGIN} y={top + 22} fontSize={20} fontWeight={700} {...label}>
        {settings.title || '한글 쓰기'}
      </text>
      <text x={right - 250} y={top + 22} fontSize={12} {...label}>
        이름
      </text>
      <line x1={right - 222} y1={top + 25} x2={right - 120} y2={top + 25} stroke="#999" />
      {childName && (
        <text x={right - 171} y={top + 20} fontSize={12} textAnchor="middle" {...label} fill="#bbb">
          {childName}
        </text>
      )}
      <text x={right - 108} y={top + 22} fontSize={12} {...label}>
        날짜
      </text>
      <line x1={right - 80} y1={top + 25} x2={right} y2={top + 25} stroke="#999" />
      <line x1={MARGIN} y1={top + 38} x2={right} y2={top + 38} stroke="#ddd" />

      {page.cells.map((c, i) => (
        <g key={i}>
          <Box cell={c} cross={settings.cross} />
          <Glyph cell={c} settings={settings} />
        </g>
      ))}

      {/* 꼬리: 쪽 번호, 도장 칸 */}
      <text x={MARGIN} y={bottom - 6} fontSize={10} {...label} fill="#999">
        {pageCount > 1 ? `${pageIndex + 1} / ${pageCount}` : ''}
      </text>
      <circle cx={right - 24} cy={bottom - 26} r={22} fill="none" stroke="#bbb" strokeDasharray="3 3" />
      <text x={right - 24} y={bottom - 22} fontSize={10} textAnchor="middle" {...label} fill="#bbb">
        도장
      </text>
    </svg>
  );
}

export const WorksheetPage = memo(WorksheetPageImpl);
