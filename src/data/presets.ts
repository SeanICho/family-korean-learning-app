// 학습지 내용 프리셋.
// 자모 목록은 『재외동포를 위한 한국어 (영어권) 1-1』(국립국제교육원, 2017)의 단원 구성을 따른다.
// 단어·문장 예시는 이 앱에서 직접 만든 것이며 교재 본문이 아니다.

import {
  ALL_CONSONANTS,
  ALL_JAMO,
  ALL_VOWELS,
  BASIC_CONSONANTS,
  BASIC_VOWELS,
  COMPLEX_VOWELS,
  DOUBLE_CONSONANTS,
} from './jamo';

export interface Preset {
  id: string;
  label: string;
  items: string[];
}

export interface PresetGroup {
  label: string;
  presets: Preset[];
}

export const PRESET_GROUPS: PresetGroup[] = [
  {
    label: '자음·모음 전체',
    presets: [
      { id: 'all-jamo', label: '자음 19 + 모음 21 (전체 40자)', items: ALL_JAMO },
      { id: 'all-cons', label: '자음 전체 19자', items: ALL_CONSONANTS },
      { id: 'basic-cons', label: '기본 자음 14자', items: BASIC_CONSONANTS },
      { id: 'double-cons', label: '쌍자음 5자', items: DOUBLE_CONSONANTS },
      { id: 'all-vowels', label: '모음 전체 21자', items: ALL_VOWELS },
      { id: 'basic-vowels', label: '기본 모음 10자', items: BASIC_VOWELS },
      { id: 'complex-vowels', label: '이중 모음 11자', items: COMPLEX_VOWELS },
    ],
  },
  {
    label: '교재 1-1권 자모 (1~6단원)',
    presets: [
      { id: 'u1', label: '1단원 모음 1', items: ['ㅏ', 'ㅑ', 'ㅓ', 'ㅕ', 'ㅗ', 'ㅛ', 'ㅜ', 'ㅠ', 'ㅡ', 'ㅣ'] },
      { id: 'u2', label: '2단원 자음 1', items: ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ', 'ㅈ', 'ㅎ'] },
      { id: 'u3', label: '3단원 자음 2', items: ['ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㄲ', 'ㄸ', 'ㅃ', 'ㅆ', 'ㅉ'] },
      { id: 'u4', label: '4단원 모음 2', items: ['ㅐ', 'ㅒ', 'ㅔ', 'ㅖ', 'ㅢ', 'ㅘ', 'ㅝ', 'ㅟ', 'ㅚ', 'ㅙ', 'ㅞ'] },
      { id: 'u5', label: '5단원 받침 1 (ㄴ ㅁ ㅇ ㄹ)', items: ['산', '눈', '감', '곰', '강', '공', '달', '물'] },
      { id: 'u6', label: '6단원 받침 2', items: ['책', '부엌', '밖', '옷', '낮', '꽃', '밭', '밥', '앞'] },
    ],
  },
  {
    label: '7살 — 친해지기',
    presets: [
      { id: 'k-ga', label: '가나다 (ㅏ 붙이기)', items: ['가', '나', '다', '라', '마', '바', '사', '아', '자', '하'] },
      { id: 'k-go', label: '고노도 (ㅗ 붙이기)', items: ['고', '노', '도', '로', '모', '보', '소', '오', '조', '호'] },
      { id: 'k-easy', label: '받침 없는 쉬운 낱말', items: ['아기', '우유', '나비', '오이', '여우', '기차', '바나나', '모자'] },
      { id: 'k-family', label: '가족 낱말', items: ['엄마', '아빠', '누나', '오빠', '언니', '형', '할머니', '할아버지'] },
    ],
  },
  {
    label: '10살 — 다지기',
    presets: [
      { id: 't-vowel', label: '헷갈리는 모음', items: ['ㅐ', 'ㅔ', 'ㅒ', 'ㅖ', 'ㅢ', 'ㅘ', 'ㅝ', 'ㅚ', 'ㅟ'] },
      { id: 't-vowel-w', label: '헷갈리는 모음 낱말', items: ['개', '게', '얘기', '시계', '의자', '사과', '더워요', '회사', '귀'] },
      { id: 't-tense', label: '예사소리·거센소리·된소리', items: ['가 카 까', '다 타 따', '바 파 빠', '자 차 짜', '사 싸'] },
      { id: 't-final', label: '받침 낱말', items: ['책상', '연필', '선생님', '친구', '학교', '김밥', '숟가락', '젓가락'] },
      { id: 't-sound', label: '소리 ≠ 글자 낱말', items: ['같이', '먹어요', '읽어요', '좋아해요', '앉아요', '많아요', '음악', '맛있어요'] },
      {
        id: 't-sentence',
        label: '짧은 문장 (1-1권 문법)',
        items: ['저는 학생이에요.', '이거 뭐예요?', '책이 있어요.', '물을 마셔요.', '학교에 가요.', '공원에서 놀아요.'],
      },
    ],
  },
];

export function findPreset(id: string): Preset | undefined {
  for (const g of PRESET_GROUPS) for (const p of g.presets) if (p.id === id) return p;
  return undefined;
}
