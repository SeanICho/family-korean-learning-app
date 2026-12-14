// 앱 상태 저장 (localStorage)
import type { SheetSettings } from './layout';
import type { ChildId } from './records';

export type { ChildId };

export interface ChildSheet {
  name: string; // 학습지 이름 칸에 흐리게 찍을 이름 (비우면 아이가 씀)
  text: string;
  settings: SheetSettings;
}

export type SheetStore = Record<ChildId, ChildSheet>;

export const TAB_LABEL: Record<ChildId, string> = { younger: '7살', older: '10살' };

export const SHEET_KEY = 'hangul-worksheet:v1';
export const RECORDS_KEY = 'hangul-records:v1';
export const LESSON_KEY = 'hangul-lesson:v1';

export const DEFAULT_SHEETS: SheetStore = {
  younger: {
    name: '',
    text: ['ㅏ', 'ㅑ', 'ㅓ', 'ㅕ', 'ㅗ', 'ㅛ', 'ㅜ', 'ㅠ', 'ㅡ', 'ㅣ'].join('\n'),
    settings: {
      title: '모음 따라 쓰기',
      boxIn: 1.0,
      showModel: true,
      traceCount: 3,
      blankCount: 3,
      cross: true,
      traceStyle: 'dots',
      strokeOrder: true,
    },
  },
  older: {
    name: '',
    text: ['개', '게', '얘기', '시계', '의자', '사과', '더워요', '회사', '귀'].join('\n'),
    settings: {
      title: '헷갈리는 모음 낱말',
      boxIn: 0.8,
      showModel: true,
      traceCount: 2,
      blankCount: 2,
      cross: true,
      traceStyle: 'dots',
      strokeOrder: true,
    },
  },
};

export function loadSheets(): SheetStore {
  try {
    const raw = localStorage.getItem(SHEET_KEY);
    if (!raw) return DEFAULT_SHEETS;
    const parsed = JSON.parse(raw) as Partial<SheetStore>;
    const out = { ...DEFAULT_SHEETS };
    for (const id of ['younger', 'older'] as ChildId[]) {
      const c = parsed[id];
      if (!c) continue;
      // 예전 기본값('7살'/'10살')이 이름 칸에 찍히지 않도록 지운다.
      const name = c.name === '7살' || c.name === '10살' ? '' : (c.name ?? '');
      out[id] = { ...DEFAULT_SHEETS[id], ...c, name, settings: { ...DEFAULT_SHEETS[id].settings, ...c.settings } };
    }
    return out;
  } catch {
    return DEFAULT_SHEETS;
  }
}

export interface LessonSettings {
  start: string; // 1일차 날짜 YYYY-MM-DD
  names: Record<ChildId, string>; // 수업 카드·학습지 속 {이름}에 들어갈 이름 (이름 칸에는 안 찍힘)
  addReview: boolean; // 복습 항목을 학습지에 함께 넣기
}

export function loadLessonSettings(today: string): LessonSettings {
  const def: LessonSettings = { start: today, names: { younger: '', older: '' }, addReview: true };
  try {
    const raw = localStorage.getItem(LESSON_KEY);
    if (!raw) return def;
    const p = JSON.parse(raw) as Partial<LessonSettings>;
    return { ...def, ...p, names: { ...def.names, ...p.names } };
  } catch {
    return def;
  }
}
