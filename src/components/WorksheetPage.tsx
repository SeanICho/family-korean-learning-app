import { memo } from 'react';
import { STROKES, type Stroke } from '../data/strokes';
import { baselineRatio, dotsFor, FONT_FAMILY, FONT_RATIO, FONT_WEIGHT, inkBox } from '../lib/dots';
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

  if (kind === 'model') {
    const strokes = settings.strokeOrder ? STROKES[ch] : undefined;
    if (!strokes) return <text {...textProps} fill={INK}>{ch}</text>;
    return (
      <g>
        <text {...textProps} fill="#b9b9b9">
          {ch}
        </text>
        <StrokeGuide ch={ch} strokes={strokes} x={x} y={y} size={size} />
      </g>
    );
  }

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

const ORDER = '#d62f2f';

/** 획마다 빨간 화살표와 번호. 번호는 획이 시작하는 반대쪽으로 살짝 밀어서 획을 가리지 않게 한다. */
function StrokeGuide({ ch, strokes, x, y, size }: { ch: string; strokes: Stroke[]; x: number; y: number; size: number }) {
  const b = inkBox(ch);
  const map = ([u, v]: [number, number]): [number, number] => [
    x + (b.left + u * b.width) * size,
    y + (b.top + v * b.height) * size,
  ];
  const lw = Math.max(0.8, size * 0.016);
  const head = size * 0.055;
  const badgeR = size * 0.062;
  // 번호 위치: 획 시작점의 바깥쪽 후보 중 이미 놓인 번호·다른 획 시작점과 겹치지 않는 곳
  const placed: [number, number][] = [];
  const badges = strokes.map((st) => {
    const pts = st.map(map);
    const [sx, sy] = pts[0];
    const [nx, ny] = pts[1];
    const d = Math.atan2(ny - sy, nx - sx);
    const k = badgeR * 1.3;
    const cands = [Math.PI, Math.PI * 0.75, -Math.PI * 0.75, Math.PI / 2, -Math.PI / 2].map(
      (a) => [sx + Math.cos(d + a) * k, sy + Math.sin(d + a) * k] as [number, number],
    );
    const clearance = (c: [number, number]) =>
      Math.min(Infinity, ...placed.map(([px, py]) => Math.hypot(c[0] - px, c[1] - py)));
    let best = cands[0];
    if (clearance(best) < badgeR * 2.1) {
      best = cands.reduce((a, c) => (clearance(c) > clearance(a) ? c : a), cands[0]);
      if (clearance(best) < badgeR * 2.1) {
        // 그래도 겹치면 더 멀리
        const far = [sx - Math.cos(d) * k * 2.2, sy - Math.sin(d) * k * 2.2] as [number, number];
        if (clearance(far) > clearance(best)) best = far;
      }
    }
    placed.push(best);
    return best;
  });
  return (
    <g>
      {strokes.map((st, i) => {
        const pts = st.map(map);
        const [ex, ey] = pts[pts.length - 1];
        const [px, py] = pts[pts.length - 2];
        const ang = Math.atan2(ey - py, ex - px);
        const tip = (a: number, r: number) => `${ex + Math.cos(ang + a) * r},${ey + Math.sin(ang + a) * r}`;
        // 끝점 바로 앞에서 선을 멈추고 화살촉을 그린다
        const line = pts.slice(0, -1).concat([[ex - Math.cos(ang) * head * 0.8, ey - Math.sin(ang) * head * 0.8]]);
        const [bx, by] = badges[i];
        return (
          <g key={i}>
            <polyline
              points={line.map((p) => p.join(',')).join(' ')}
              fill="none"
              stroke={ORDER}
              strokeWidth={lw}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <polygon points={`${ex},${ey} ${tip(Math.PI * 0.85, head)} ${tip(-Math.PI * 0.85, head)}`} fill={ORDER} />
            <circle cx={bx} cy={by} r={badgeR} fill="#fff" stroke={ORDER} strokeWidth={lw * 0.7} />
            <text
              x={bx}
              y={by + badgeR * 0.42}
              fontSize={badgeR * 1.25}
              fontWeight={700}
              fontFamily={FONT_FAMILY}
              textAnchor="middle"
              fill={ORDER}
            >
              {i + 1}
            </text>
          </g>
        );
      })}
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

/** 제목이 이름 칸을 침범하지 않게 글자 크기를 줄인다 (제목 영역 약 290pt) */
function titleSize(title: string) {
  const units = Array.from(title).reduce((n, ch) => n + (/[ -~]/.test(ch) ? 0.55 : 1), 0);
  return Math.max(11, Math.min(20, 290 / Math.max(1, units)));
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
      <text x={MARGIN} y={top + 22} fontSize={titleSize(settings.title || '한글 쓰기')} fontWeight={700} {...label}>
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
