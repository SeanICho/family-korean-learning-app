import { describe, expect, it } from 'vitest';
import { dueReviews, EMPTY_RECORDS, ratingOf, setRating, type Records } from './records';
import { dayFor, josa, LESSONS } from '../data/lessons';

const add = (r: Records, date: string, day: number, item: string, rating: 'good' | 'ok' | 'again') =>
  setRating(r, { date, day, child: 'younger', item, rating });

describe('records', () => {
  it('replaces a rating for the same day/child/item', () => {
    let r = add(EMPTY_RECORDS, '2026-12-14', 1, 'ㅏ', 'again');
    r = add(r, '2026-12-14', 1, 'ㅏ', 'good');
    expect(r.ratings).toHaveLength(1);
    expect(ratingOf(r, 1, 'younger', 'ㅏ')).toBe('good');
  });

  it('again → due next day, ok → after 3 days, good → after 7 days', () => {
    let r = add(EMPTY_RECORDS, '2026-12-14', 1, 'ㅏ', 'again');
    r = add(r, '2026-12-14', 1, 'ㅓ', 'ok');
    r = add(r, '2026-12-14', 1, 'ㅗ', 'good');
    expect(dueReviews(r, 'younger', '2026-12-14')).toEqual([]);
    expect(dueReviews(r, 'younger', '2026-12-15')).toEqual(['ㅏ']);
    expect(dueReviews(r, 'younger', '2026-12-17')).toEqual(['ㅏ', 'ㅓ']);
    expect(dueReviews(r, 'younger', '2026-12-21')).toEqual(['ㅏ', 'ㅓ', 'ㅗ']);
  });

  it('uses the latest rating of an item', () => {
    let r = add(EMPTY_RECORDS, '2026-12-14', 1, 'ㅏ', 'again');
    r = add(r, '2026-12-15', 2, 'ㅏ', 'good');
    expect(dueReviews(r, 'younger', '2026-12-16')).toEqual([]);
  });

  it('ignores the other child and the excluded day', () => {
    let r = add(EMPTY_RECORDS, '2026-12-14', 1, 'ㅏ', 'again');
    r = setRating(r, { date: '2026-12-14', day: 1, child: 'older', item: '개', rating: 'again' });
    expect(dueReviews(r, 'older', '2026-12-15')).toEqual(['개']);
    expect(dueReviews(r, 'younger', '2026-12-15', 1)).toEqual([]);
  });
});

describe('lessons', () => {
  it('has 28 consecutive days, weekends every 7th day', () => {
    expect(LESSONS.map((l) => l.day)).toEqual(Array.from({ length: 28 }, (_, i) => i + 1));
    expect(LESSONS.filter((l) => l.weekend).map((l) => l.day)).toEqual([7, 14, 21, 28]);
  });
  it('every lesson has worksheet items and check items for both children', () => {
    for (const l of LESSONS) {
      for (const c of [l.younger, l.older]) {
        expect(c.sheet.items.length).toBeGreaterThan(0);
        expect(c.check.length).toBeGreaterThan(0);
      }
      expect(l.speak.ladder).toHaveLength(4);
    }
  });
  it('dayFor clamps to 1..28', () => {
    expect(dayFor('2026-12-14', '2026-12-14')).toBe(1);
    expect(dayFor('2026-12-14', '2026-12-20')).toBe(7);
    expect(dayFor('2026-12-14', '2026-12-01')).toBe(1);
    expect(dayFor('2026-12-14', '2027-03-01')).toBe(28);
  });
});

describe('josa', () => {
  it('picks particle by final consonant', () => {
    expect(josa('사과', '을', '를')).toBe('사과를');
    expect(josa('책', '을', '를')).toBe('책을');
    expect(josa('공', '이', '가')).toBe('공이');
    expect(josa('인형', '이에요', '예요')).toBe('인형이에요');
  });
});
