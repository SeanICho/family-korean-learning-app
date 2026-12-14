import { describe, expect, it } from 'vitest';
import { layoutPages, parseItems, toChars, PAGE_W, MARGIN, type SheetSettings } from './layout';

const base: SheetSettings = {
  title: 't',
  boxIn: 1,
  showModel: true,
  traceCount: 3,
  blankCount: 3,
  cross: true,
  traceStyle: 'dots',
  strokeOrder: true,
};

describe('parseItems / toChars', () => {
  it('drops empty lines and trims', () => {
    expect(parseItems(' ㅏ \n\n  가나 \n')).toEqual(['ㅏ', '가나']);
  });
  it('collapses spaces into one box', () => {
    expect(toChars('물을   마셔요')).toEqual(['물', '을', ' ', '마', '셔', '요']);
  });
});

describe('layoutPages', () => {
  it('single letters: model + trace + blank boxes, wrapping at 7 columns for 1in boxes', () => {
    const [page] = layoutPages(['ㅏ'], base);
    const kinds = page.cells.map((c) => c.kind);
    expect(kinds).toEqual(['model', 'trace', 'trace', 'trace', 'blank', 'blank', 'blank']);
    // 7 boxes fit on one 7.5in row: all on the same y
    expect(new Set(page.cells.map((c) => c.y)).size).toBe(1);
  });

  it('each item starts a new row', () => {
    const [page] = layoutPages(['ㅏ', 'ㅑ'], base);
    const ys = [...new Set(page.cells.map((c) => c.y))];
    expect(ys.length).toBe(2);
    expect(page.cells.filter((c) => c.y === ys[1]).every((c) => c.ch === 'ㅑ')).toBe(true);
  });

  it('keeps every box inside the page margins', () => {
    const pages = layoutPages(parseItems('할아버지\n저는 학생이에요.\n가'), { ...base, boxIn: 0.6 });
    for (const p of pages)
      for (const c of p.cells) {
        expect(c.x).toBeGreaterThanOrEqual(MARGIN - 0.01);
        expect(c.x + c.size).toBeLessThanOrEqual(PAGE_W - MARGIN + 0.01);
      }
  });

  it('does not split a word copy across rows when it fits', () => {
    const pages = layoutPages(['할아버지'], { ...base, boxIn: 0.6 });
    const cells = pages[0].cells;
    // group of 4 consecutive cells shares a row
    for (let i = 0; i < cells.length; i += 4) {
      expect(new Set(cells.slice(i, i + 4).map((c) => c.y)).size).toBe(1);
    }
  });

  it('paginates when rows overflow', () => {
    const items = Array.from({ length: 12 }, () => 'ㅏ');
    const pages = layoutPages(items, base);
    expect(pages.length).toBeGreaterThan(1);
    const total = pages.reduce((n, p) => n + p.cells.length, 0);
    expect(total).toBe(12 * 7);
  });

  it('blank-only and trace-only sheets', () => {
    const [p1] = layoutPages(['가'], { ...base, showModel: false, traceCount: 0, blankCount: 4 });
    expect(p1.cells.every((c) => c.kind === 'blank')).toBe(true);
    const [p2] = layoutPages(['가'], { ...base, showModel: false, traceCount: 5, blankCount: 0 });
    expect(p2.cells.every((c) => c.kind === 'trace')).toBe(true);
  });
});
