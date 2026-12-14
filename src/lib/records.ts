// 수업 기록과 복습 계산 (순수 함수 + localStorage 저장)

export type ChildId = 'younger' | 'older';
export type Rating = 'good' | 'ok' | 'again';

export interface RatingEntry {
  date: string; // YYYY-MM-DD
  day: number; // 수업 일차
  child: ChildId;
  item: string;
  rating: Rating;
}

export interface Records {
  done: Record<number, string>; // 일차 → 끝낸 날짜
  ratings: RatingEntry[];
  notes: Record<number, string>;
}

export const EMPTY_RECORDS: Records = { done: {}, ratings: [], notes: {} };

/** 다시 보기까지 걸리는 날 (라이트너 3상자) */
export const INTERVAL: Record<Rating, number> = { again: 1, ok: 3, good: 7 };

export function setRating(r: Records, e: RatingEntry): Records {
  const ratings = r.ratings.filter((x) => !(x.day === e.day && x.child === e.child && x.item === e.item));
  return { ...r, ratings: [...ratings, e] };
}

export function ratingOf(r: Records, day: number, child: ChildId, item: string): Rating | undefined {
  return r.ratings.find((x) => x.day === day && x.child === child && x.item === item)?.rating;
}

function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
}

/**
 * 복습할 항목: 항목마다 가장 최근 기록을 보고, 그 기록에서 INTERVAL만큼 지났으면 복습 대상.
 * '잘함'은 7일 뒤 한 번 더 확인. 오늘 수업 항목(excludeDay)의 기록은 빼고 본다.
 */
export function dueReviews(r: Records, child: ChildId, today: string, excludeDay?: number, limit = 6): string[] {
  const latest = new Map<string, RatingEntry>();
  for (const e of r.ratings) {
    if (e.child !== child || e.day === excludeDay) continue;
    const prev = latest.get(e.item);
    if (!prev || e.date > prev.date || (e.date === prev.date && e.day > prev.day)) latest.set(e.item, e);
  }
  const due = [...latest.values()].filter((e) => daysBetween(e.date, today) >= INTERVAL[e.rating]);
  // '다시'가 먼저, 그다음 '조금', 오래된 순
  const order: Record<Rating, number> = { again: 0, ok: 1, good: 2 };
  due.sort((a, b) => order[a.rating] - order[b.rating] || a.date.localeCompare(b.date));
  return due.slice(0, limit).map((e) => e.item);
}

export function loadRecords(key: string): Records {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return EMPTY_RECORDS;
    return { ...EMPTY_RECORDS, ...(JSON.parse(raw) as Partial<Records>) };
  } catch {
    return EMPTY_RECORDS;
  }
}

export function todayISO(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
