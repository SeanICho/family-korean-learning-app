// 인쇄용 페이지: 글자 카드, 가사지 (US Letter, SVG)
import { FONT_FAMILY } from '../lib/dots';
import { MARGIN, PAGE_H, PAGE_W, PT_PER_IN } from '../lib/layout';

const font = { fontFamily: FONT_FAMILY };

/** 글자 카드: 2.5인치 카드 3×4장. 점선을 따라 잘라 쓴다. */
export function CardPages({ items, title }: { items: string[]; title: string }) {
  const size = 2.5 * PT_PER_IN;
  const cols = 3;
  const rows = 4;
  const per = cols * rows;
  const left = (PAGE_W - cols * size) / 2;
  const top = (PAGE_H - rows * size) / 2 + 8;
  const pages: string[][] = [];
  for (let i = 0; i < items.length; i += per) pages.push(items.slice(i, i + per));
  return (
    <>
      {pages.map((page, pi) => (
        <div className="page" key={pi}>
          <svg className="sheet" viewBox={`0 0 ${PAGE_W} ${PAGE_H}`} xmlns="http://www.w3.org/2000/svg">
            <rect width={PAGE_W} height={PAGE_H} fill="#fff" />
            <text x={MARGIN} y={MARGIN - 6} fontSize={11} fill="#999" {...font}>
              {title} — 점선을 따라 잘라요 ✂ {pages.length > 1 ? `(${pi + 1}/${pages.length})` : ''}
            </text>
            {page.map((t, i) => {
              const x = left + (i % cols) * size;
              const y = top + Math.floor(i / cols) * size;
              const len = Array.from(t).length;
              const fs = Math.min(size * 0.62, (size * 0.86) / len);
              return (
                <g key={i}>
                  <rect x={x} y={y} width={size} height={size} fill="none" stroke="#aaa" strokeDasharray="6 5" />
                  <text
                    x={x + size / 2}
                    y={y + size / 2 + fs * 0.36}
                    fontSize={fs}
                    textAnchor="middle"
                    fill="#111"
                    {...font}
                  >
                    {t}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      ))}
    </>
  );
}

/** 가사지: 큰 글씨, 음절마다 띄어 손가락으로 짚으며 읽기 좋게 */
export function LyricsPage({ title, melody, lines }: { title: string; melody: string; lines: string[] }) {
  const fs = lines.length > 6 ? 30 : 36;
  const gap = fs * 1.9;
  return (
    <div className="page">
      <svg className="sheet" viewBox={`0 0 ${PAGE_W} ${PAGE_H}`} xmlns="http://www.w3.org/2000/svg">
        <rect width={PAGE_W} height={PAGE_H} fill="#fff" />
        <text x={PAGE_W / 2} y={MARGIN + 40} fontSize={30} fontWeight={700} textAnchor="middle" fill="#222" {...font}>
          🎵 {title}
        </text>
        <text x={PAGE_W / 2} y={MARGIN + 66} fontSize={12} textAnchor="middle" fill="#888" {...font}>
          멜로디: {melody}
        </text>
        {lines.map((l, i) => (
          <text
            key={i}
            x={PAGE_W / 2}
            y={MARGIN + 150 + i * gap}
            fontSize={fs}
            textAnchor="middle"
            fill="#111"
            letterSpacing={fs * 0.15}
            {...font}
          >
            {l}
          </text>
        ))}
      </svg>
    </div>
  );
}
