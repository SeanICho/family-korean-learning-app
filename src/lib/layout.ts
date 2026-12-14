// 학습지 페이지 배치 계산 (순수 함수, 단위: pt = 1/72 inch)

export const PT_PER_IN = 72;
export const PAGE_W = 8.5 * PT_PER_IN; // US Letter
export const PAGE_H = 11 * PT_PER_IN;
export const MARGIN = 0.5 * PT_PER_IN;
export const HEADER_H = 0.95 * PT_PER_IN;
export const FOOTER_H = 0.75 * PT_PER_IN;

export type TraceStyle = 'dots' | 'outline' | 'gray';
export type CellKind = 'model' | 'trace' | 'blank';

export interface SheetSettings {
  title: string;
  boxIn: number; // 칸 한 변 (inch)
  showModel: boolean; // 맨 앞에 진한 본보기 글자
  traceCount: number; // 점선 따라쓰기 칸(묶음) 수
  blankCount: number; // 빈칸(묶음) 수
  cross: boolean; // 십자 보조선
  traceStyle: TraceStyle;
  strokeOrder: boolean; // 본보기 칸에 획순 번호·화살표 (자모만)
}

export interface Cell {
  kind: CellKind;
  ch: string; // 한 칸에 들어갈 글자 (공백이면 빈 칸)
  x: number;
  y: number;
  size: number;
}

export interface Page {
  cells: Cell[];
}

/** 입력 한 줄을 칸 단위 글자로 나눈다. 앞뒤 공백 제거, 연속 공백은 한 칸. */
export function toChars(item: string): string[] {
  return Array.from(item.trim().replace(/\s+/g, ' '));
}

/** 여러 줄 텍스트를 학습 항목으로 나눈다. 빈 줄은 버린다. */
export function parseItems(text: string): string[] {
  return text
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function layoutPages(items: string[], s: SheetSettings): Page[] {
  const box = s.boxIn * PT_PER_IN;
  const contentW = PAGE_W - MARGIN * 2;
  const contentTop = MARGIN + HEADER_H;
  const contentH = PAGE_H - MARGIN * 2 - HEADER_H - FOOTER_H;
  const rowGap = box * 0.28;
  const groupGap = box * 0.35;
  const cols = Math.max(1, Math.floor(contentW / box));
  const rowsPerPage = Math.max(1, Math.floor((contentH + rowGap) / (box + rowGap)));
  // 칸들을 가운데 정렬하기 위한 왼쪽 여백
  const left = MARGIN + (contentW - cols * box) / 2;

  // 1) 항목마다 줄(row) 목록을 만든다. 각 줄은 칸의 (열 위치, 종류, 글자) 목록.
  type RowCell = { col: number; offset: number; kind: CellKind; ch: string };
  const rows: RowCell[][] = [];

  for (const item of items) {
    const chars = toChars(item);
    if (chars.length === 0) continue;
    const kinds: CellKind[] = [
      ...(s.showModel ? (['model'] as const) : []),
      ...Array<CellKind>(s.traceCount).fill('trace'),
      ...Array<CellKind>(s.blankCount).fill('blank'),
    ];
    if (kinds.length === 0) continue;

    // 한 글자 항목은 칸을 붙여서(공책처럼), 여러 글자 항목은 묶음 사이를 띄운다.
    const gap = chars.length > 1 ? groupGap : 0;
    let row: RowCell[] = [];
    let col = 0; // 이번 줄에서 쓴 칸 수
    let offset = 0; // 묶음 간격 누적 (pt)

    const newRow = () => {
      if (row.length) rows.push(row);
      row = [];
      col = 0;
      offset = 0;
    };

    for (const kind of kinds) {
      const len = chars.length;
      const fits = col === 0 || col * box + offset + gap + len * box <= cols * box;
      if (!fits) newRow();
      if (col > 0) offset += gap;
      for (const ch of chars) {
        // 아주 긴 문장은 칸 단위로 줄을 넘긴다.
        if (col * box + offset + box > cols * box + 0.01) newRow();
        row.push({ col, offset, kind, ch });
        col++;
      }
    }
    newRow();
  }

  // 2) 줄을 페이지로 나눈다.
  const pages: Page[] = [];
  for (let i = 0; i < rows.length; i += rowsPerPage) {
    const cells: Cell[] = [];
    rows.slice(i, i + rowsPerPage).forEach((r, ri) => {
      const y = contentTop + ri * (box + rowGap);
      for (const c of r) {
        cells.push({ kind: c.kind, ch: c.ch, x: left + c.col * box + c.offset, y, size: box });
      }
    });
    pages.push({ cells });
  }
  return pages.length ? pages : [{ cells: [] }];
}
