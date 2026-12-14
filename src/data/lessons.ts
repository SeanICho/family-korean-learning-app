// 한글학교 개강 전 4주 준비기: 28일 합동 수업 (매일 30분).
// 7살은 교재 1-1권 순서(모음 → 자음 → 글자 만들기)를 미리 맛보기, 10살은 1-1권 복습·확장.
// 말하기 패턴은 1-1권 문법(이에요/예요, 있어요/없어요, 을/를 -아/어요, 에 가요/에서)에서 가져왔다.

import { JAMO_TIPS } from './jamo';

export type SheetMode = 'trace' | 'mixed' | 'dictation';

export interface SheetSpec {
  title: string;
  items: string[];
  mode: SheetMode;
}

export interface ChildPlan {
  focus: string; // 한 줄 요약
  teach: string[]; // 부모 대본·설명
  sheet: SheetSpec;
  check: string[]; // 수업 후 잘함/조금/다시로 기록할 항목
}

export interface Speak {
  pattern: string;
  intro: string;
  props: string; // 오늘 준비할 소품
  ladder: { q: string; a: string }[];
}

export interface Lesson {
  day: number;
  week: number;
  title: string;
  weekend: boolean;
  song: { id: string; vowel?: string; note?: string };
  speak: Speak;
  game: string;
  younger: ChildPlan;
  older: ChildPlan;
  mission: string;
}

// ── 말하기 ──────────────────────────────────────────────

/** 받침 유무에 따라 조사 고르기: josa('사과','을','를') = '사과를' */
export function josa(word: string, withFinal: string, without: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  const has = code >= 0 && code <= 11171 && code % 28 !== 0;
  return word + (has ? withFinal : without);
}

function whatIsIt(things: string[]): Speak {
  const [a, b] = things;
  return {
    pattern: '이거 뭐예요? — ○○예요 / ○○이에요',
    intro:
      '받침 없는 말 뒤엔 "예요"(사과예요), 받침 있는 말 뒤엔 "이에요"(책이에요). 문법은 설명하지 말고 여러 번 들려주세요. 아이가 영어로 말하면 한국어로 다시 말해주고 따라 하게 해요.',
    props: things.join(', '),
    ladder: [
      { q: `(${josa(a, '을', '를')} 들고) 이거 ${josa(a, '이에요', '예요')}?`, a: '네 / 아니요' },
      { q: `이거 ${josa(a, '이에요', '예요')}, ${josa(b, '이에요', '예요')}?`, a: josa(a, '이에요', '예요') },
      { q: '이거 뭐예요?', a: `○○예요 / ○○이에요` },
      { q: '이제 네가 물어봐! (10살 → 7살, 7살 → 부모)', a: '이거 뭐예요?' },
    ],
  };
}

function haveIt(things: string[]): Speak {
  const [a, b] = things;
  return {
    pattern: '○○ 있어요? — 네, 있어요 / 아니요, 없어요',
    intro: '상자(가방)에 물건을 몰래 넣고 시작해요. "있어요/없어요"를 문장 통째로 말하게 해요.',
    props: `상자 하나, ${things.join(', ')}`,
    ladder: [
      { q: `상자에 ${a} 있어요?`, a: '네, 있어요 / 아니요, 없어요' },
      { q: `${a} 있어요, ${b} 있어요?`, a: `${a} 있어요` },
      { q: '상자에 뭐 있어요?', a: '○○ 있어요' },
      { q: '이번엔 네가 숨기고 물어봐!', a: '상자에 ○○ 있어요?' },
    ],
  };
}

function whereIsIt(thing: string, place: string): Speak {
  return {
    pattern: '○○ 어디에 있어요? — ○○ 위/아래/안/옆에 있어요',
    intro: '물건을 집안 곳곳에 숨겨 놓고 시작해요. 위·아래·안·옆을 손짓과 함께 말해요.',
    props: `${thing} (숨길 물건), ${place} 등 집안 가구`,
    ladder: [
      { q: `${josa(thing, '이', '가')} ${place} 위에 있어요?`, a: '네 / 아니요' },
      { q: `${place} 위에 있어요, 아래에 있어요?`, a: '아래에 있어요' },
      { q: `${thing} 어디에 있어요?`, a: `${place} 옆에 있어요` },
      { q: '이번엔 네가 숨기고 물어봐!', a: '○○ 어디에 있어요?' },
    ],
  };
}

function doing(verb: string, objs: string[]): Speak {
  const [a, b] = objs;
  return {
    pattern: '뭐 해요? — ○○을/를 ○○아/어요',
    intro: '부모가 몸짓으로 흉내 내고 아이가 문장으로 맞혀요. 받침 있으면 "을", 없으면 "를".',
    props: `${objs.join(', ')} (진짜 물건이나 그림)`,
    ladder: [
      { q: `(흉내 내며) 엄마/아빠 ${a} ${verb}?`, a: '네 / 아니요' },
      { q: `${a} ${verb}, ${b} ${verb}?`, a: `${b} ${verb}` },
      { q: '(흉내 내며) 뭐 해요?', a: `${josa(a, '을', '를')} ${verb}` },
      { q: '몸짓 퀴즈: 아이가 흉내 내고 다른 사람이 문장으로 맞혀요', a: '○○을/를 ○○요' },
    ],
  };
}

function going(place: string, other: string, act: string): Speak {
  return {
    pattern: '어디에 가요? — ○○에 가요 / ○○에서 ○○해요',
    intro: '주말 계획이나 오늘 한 일로 이야기해요. 10살은 "왜?"에도 대답하게 해요.',
    props: '장소 그림이나 사진 (학교, 공원, 마트, 할머니 집)',
    ladder: [
      { q: `내일 ${place}에 가요?`, a: '네 / 아니요' },
      { q: `${place}에 가요, ${other}에 가요?`, a: `${other}에 가요` },
      { q: '어디에 가요?', a: '○○에 가요' },
      { q: `${place}에서 뭐 해요?`, a: `${place}에서 ${act}` },
    ],
  };
}

// ── 아이별 계획 도우미 ───────────────────────────────────

function jamoPlan(letters: string[], focus?: string, extra: string[] = []): ChildPlan {
  const teach = letters.map((l) => `${l} (${JAMO_TIPS[l]?.name ?? l}): ${JAMO_TIPS[l]?.tip ?? ''}`);
  return {
    focus: focus ?? letters.join(' '),
    teach: [...teach, ...extra],
    sheet: { title: `${letters.join(' ')} 따라 쓰기`, items: letters, mode: 'trace' },
    check: letters,
  };
}

function wordPlan(focus: string, words: string[], teach: string[], mode: SheetMode = 'mixed', title?: string): ChildPlan {
  return {
    focus,
    teach,
    sheet: { title: title ?? focus, items: words, mode },
    check: words,
  };
}

const DICTATION_NOTE = '받아쓰기: 부모가 한 번 천천히, 한 번 보통 빠르기로 불러줘요. 끝나면 같이 채점하고 틀린 건 바로 고쳐 써요.';

const VOWELS1 = ['ㅏ', 'ㅑ', 'ㅓ', 'ㅕ', 'ㅗ', 'ㅛ', 'ㅜ', 'ㅠ', 'ㅡ', 'ㅣ'];
const CONS1 = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ', 'ㅈ', 'ㅎ'];

function syllables(vowel: string): string[] {
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
  return CONS1.map((c) => String.fromCharCode(0xac00 + (CHO.indexOf(c) * 21 + JUNG.indexOf(vowel)) * 28));
}

const WEEKEND_TEEN = (words: string[]): ChildPlan =>
  wordPlan('이번 주 복습 받아쓰기', words, [DICTATION_NOTE, '틀린 낱말은 "다시"로 기록하면 다음 주 수업에 복습으로 나와요.'], 'dictation', '이번 주 받아쓰기');

const DIAG_ITEMS = ['사과', '학교', '친구', '같이', '읽어요'];

function diagnostic(final: boolean): ChildPlan {
  return {
    focus: final ? '미니 진단 (1주차와 비교)' : '진단 수업 — 어디서 시작할지 알아보기',
    teach: [
      '시험이 아니라 "놀이"라고 말해 주세요. 막히면 바로 다음으로 넘어가요.',
      '① 모음 소리 읽기: ㅏ ㅓ ㅗ ㅜ ㅐ ㅔ ㅢ ㅘ ㅝ',
      '② 자음 소리 읽기: ㄱ ㅋ ㄲ / ㄷ ㅌ ㄸ / ㅂ ㅍ ㅃ / ㅈ ㅊ ㅉ',
      '③ 받침 없는 낱말 읽기: 나무, 바다, 아이, 우유',
      '④ 받침 낱말 읽기: 산, 밥, 꽃, 읽다',
      `⑤ 받아쓰기 5개 (학습지): ${DIAG_ITEMS.join(', ')}`,
      '⑥ 한 문장 쓰기: "저는 ○○이에요." (학습지 뒷면)',
      '각 단계를 아래 기록에서 잘함/조금/다시로 표시하면 그다음 수업에 반영돼요.',
    ],
    sheet: { title: final ? '미니 진단 받아쓰기' : '진단 받아쓰기', items: DIAG_ITEMS, mode: 'dictation' },
    check: ['모음 읽기', '자음 읽기', '받침 없는 낱말', '받침 낱말', '받아쓰기', '문장 쓰기'],
  };
}

// ── 28일 ──────────────────────────────────────────────

export const LESSONS: Lesson[] = [
  // 1주차: 모음 / 이거 뭐예요?
  {
    day: 1, week: 1, title: '첫날 — 모음 ㅏ ㅓ, 10살 진단', weekend: false,
    song: { id: 'vowels' },
    speak: whatIsIt(['사과', '바나나', '포도']),
    game: 'body',
    younger: jamoPlan(['ㅏ', 'ㅓ'], 'ㅏ ㅓ — 팔이 어느 쪽?', ['ㅏ/ㅓ는 팔 방향만 달라요. 몸으로 만들어 보고 쓰면 덜 헷갈려요.']),
    older: diagnostic(false),
    mission: '저녁 식탁에서 반찬을 가리키며 "이거 뭐예요?" 서로 묻기',
  },
  {
    day: 2, week: 1, title: '모음 ㅗ ㅜ / ㅐ와 ㅔ', weekend: false,
    song: { id: 'vowels' },
    speak: whatIsIt(['공', '인형', '자동차']),
    game: 'slap',
    younger: jamoPlan(['ㅗ', 'ㅜ'], 'ㅗ ㅜ — 싹과 뿌리'),
    older: wordPlan('ㅐ와 ㅔ — 낱말로 외우기', ['개', '게', '새', '세', '배', '베개', '노래', '가게'], [
      'ㅐ와 ㅔ는 요즘 소리가 거의 같아요. 소리로 구별하기보다 낱말째 외워요.',
      '개(강아지)와 게(꽃게)를 그림으로 그려 보며 글자를 비교해요.',
      '"노래", "가게"처럼 자주 쓰는 낱말을 짝으로 기억해요.',
    ]),
    mission: '집에 있는 물건 하나를 골라 할머니·할아버지께 "이거 ○○예요"라고 사진과 함께 보내기',
  },
  {
    day: 3, week: 1, title: '모음 ㅡ ㅣ / ㅒ ㅖ ㅢ', weekend: false,
    song: { id: 'vowels' },
    speak: whatIsIt(['컵', '숟가락', '접시']),
    game: 'fishing',
    younger: jamoPlan(['ㅡ', 'ㅣ'], 'ㅡ ㅣ — 땅과 사람', ['ㅡ와 ㅣ가 만나면 다른 모음이 된다고 미리 보여 줘요: ㅣ + ㅡ (짧게) = ㅏ']),
    older: wordPlan('ㅒ ㅖ ㅢ', ['얘기', '시계', '예뻐요', '의자', '의사', '희다'], [
      'ㅢ는 "으+이"를 빨리. 하지만 "의사"처럼 첫소리면 "의", 다른 자리에선 "이"처럼 들리기도 해요(희다[히다]).',
      'ㅖ도 "시계[시게]"처럼 "에"로 들릴 때가 많아요. 그래서 낱말로 외워요.',
    ]),
    mission: '숟가락·젓가락을 들고 "이거 뭐예요?" 퀴즈를 저녁에 한 번 더',
  },
  {
    day: 4, week: 1, title: '모음 ㅑ ㅕ / ㅘ ㅝ', weekend: false,
    song: { id: 'vowels' },
    speak: whatIsIt(['양말', '모자', '바지']),
    game: 'teacher',
    younger: jamoPlan(['ㅑ', 'ㅕ'], 'ㅑ ㅕ — 팔이 두 개'),
    older: wordPlan('ㅘ ㅝ', ['사과', '과자', '화가', '뭐', '더워요', '추워요'], [
      'ㅘ = ㅗ + ㅏ: 입을 "오" 했다가 "아"로 빨리. ㅝ = ㅜ + ㅓ.',
      '"더워요/추워요"는 날씨 말하기에 바로 써요: "오늘 추워요?"',
    ]),
    mission: '옷 입을 때 "이거 양말이에요? 모자예요?" 묻고 대답하기',
  },
  {
    day: 5, week: 1, title: '모음 ㅛ ㅠ / ㅚ ㅟ ㅙ ㅞ', weekend: false,
    song: { id: 'vowels' },
    speak: whatIsIt(['연필', '책', '가방']),
    game: 'memory',
    younger: jamoPlan(['ㅛ', 'ㅠ'], 'ㅛ ㅠ — 싹 두 개, 뿌리 두 개'),
    older: wordPlan('ㅚ ㅟ ㅙ ㅞ', ['회사', '외국', '귀', '쉬어요', '돼지', '왜'], [
      'ㅚ, ㅙ, ㅞ는 소리가 거의 같아요("웨"). 역시 낱말로 기억해요.',
      'ㅟ는 "우+이"를 빨리: 귀, 쉬어요.',
      '"왜?"는 말하기에서 바로 써요. 오늘은 부모가 "왜?"를 자주 물어보세요.',
    ]),
    mission: '가방 안 물건을 꺼내며 "이거 뭐예요?" (책이에요, 연필이에요)',
  },
  {
    day: 6, week: 1, title: '모음 복습 / 1주차 받아쓰기', weekend: false,
    song: { id: 'vowels' },
    speak: whatIsIt(['강아지', '고양이', '곰']),
    game: 'bingo',
    younger: { ...jamoPlan(VOWELS1, '모음 10개 복습'), sheet: { title: '모음 복습', items: VOWELS1, mode: 'mixed' } },
    older: wordPlan('1주차 받아쓰기', ['개', '게', '시계', '의자', '사과', '추워요', '귀', '돼지'], [DICTATION_NOTE], 'dictation', '1주차 받아쓰기'),
    mission: '동물 인형을 모아 "이거 강아지예요" 소개하기',
  },
  {
    day: 7, week: 1, title: '주말 — 할머니·할아버지께 영상통화 인사', weekend: true,
    song: { id: 'vowels', note: '이번 주 노래를 처음부터 끝까지 둘이 불러요.' },
    speak: {
      pattern: '영상통화 인사 연습',
      intro: '통화 전에 할 말 세 문장을 연습해요. 통화 중에는 부모가 옆에서 속삭여 도와줘요.',
      props: '전화기, 보여드릴 물건 하나씩',
      ladder: [
        { q: '할머니가 "잘 지냈어?" 하시면?', a: '네, 잘 지냈어요' },
        { q: '보여드릴 물건을 들고', a: '이거 ○○예요' },
        { q: '끝인사', a: '사랑해요. 안녕히 계세요' },
        { q: '(10살) 이번 주에 한 일 한 문장', a: '이번 주에 ○○ 했어요' },
      ],
    },
    game: 'memory',
    younger: { ...jamoPlan(VOWELS1, '모음 10개 — 주말 복습'), sheet: { title: '모음 주말 복습', items: VOWELS1, mode: 'mixed' } },
    older: WEEKEND_TEEN(['노래', '가게', '얘기', '과자', '더워요', '회사', '왜', '예뻐요']),
    mission: '할머니·할아버지와 영상통화로 인사하고 물건 하나씩 "이거 ○○예요" 소개하기 → 도장판 정산',
  },

  // 2주차: 자음 1 / 있어요·없어요, 어디에 있어요?
  {
    day: 8, week: 2, title: '자음 ㄱ ㄴ / 거센소리 ㅋ ㅊ ㅌ ㅍ', weekend: false,
    song: { id: 'ganada', vowel: 'ㅏ' },
    speak: haveIt(['사과', '바나나', '귤']),
    game: 'sound',
    younger: jamoPlan(['ㄱ', 'ㄴ'], 'ㄱ ㄴ — 낫과 의자', ['자음은 혼자 소리가 약해요. "ㄱ+ㅏ=가"처럼 모음과 붙여 소리 내 줘요.']),
    older: wordPlan('거센소리 ㅋ ㅊ ㅌ ㅍ', ['코', '차', '토끼', '포도', '커피', '기차', '카드'], [
      '손바닥을 입 앞에 대고 "가/카", "다/타" 해 보기: 거센소리는 바람이 확 나와요.',
      'ㅋ은 ㄱ에, ㅌ은 ㄷ에 줄이 하나 더 있어요. 바람이 더 세다는 표시예요.',
    ]),
    mission: '냉장고 안을 보며 "우유 있어요? 계란 있어요?" 묻고 대답하기',
  },
  {
    day: 9, week: 2, title: '자음 ㄷ ㄹ / 된소리 ㄲ ㄸ ㅃ ㅆ ㅉ', weekend: false,
    song: { id: 'ganada', vowel: 'ㅏ' },
    speak: haveIt(['공', '인형', '블록']),
    game: 'slap',
    younger: jamoPlan(['ㄷ', 'ㄹ'], 'ㄷ ㄹ — 뚜껑과 뱀'),
    older: wordPlan('된소리 ㄲ ㄸ ㅃ ㅆ ㅉ', ['꿀', '딸기', '빵', '쌀', '짜요', '아빠', '토끼'], [
      '된소리는 목에 힘을 꽉! 바람은 거의 안 나와요. 손바닥에 바람이 안 느껴져야 해요.',
      '같은 자음이 두 개 = 힘을 두 배로.',
    ]),
    mission: '장난감 상자에서 "○○ 있어요?" 하며 찾아 정리하기',
  },
  {
    day: 10, week: 2, title: '자음 ㅁ ㅂ / 예사·거센·된소리 비교', weekend: false,
    song: { id: 'box' },
    speak: haveIt(['연필', '지우개', '가위']),
    game: 'fishing',
    younger: jamoPlan(['ㅁ', 'ㅂ'], 'ㅁ ㅂ — 네모 입과 귀'),
    older: wordPlan('가 카 까 비교', ['자다', '차다', '짜다', '불', '풀', '뿔', '달', '딸'], [
      '세 소리를 한 줄로: 가-카-까, 다-타-따, 바-파-빠, 자-차-짜.',
      '부모가 셋 중 하나를 말하면 10살이 손가락 1·2·3으로 맞히기.',
    ]),
    mission: '필통을 열고 "지우개 있어요? 가위 없어요?" 문장으로 말하기',
  },
  {
    day: 11, week: 2, title: '자음 ㅅ ㅇ / 받침 ㄴ ㅁ', weekend: false,
    song: { id: 'box' },
    speak: whereIsIt('공', '의자'),
    game: 'treasure',
    younger: jamoPlan(['ㅅ', 'ㅇ'], 'ㅅ ㅇ — 이빨과 동그라미', ['ㅇ은 맨 앞에선 소리가 없어서 "아"는 ㅇ+ㅏ로 써요. 빈 자리를 지키는 동그라미!']),
    older: wordPlan('받침 ㄴ ㅁ', ['눈', '손', '산', '사진', '엄마', '감', '곰', '김밥'], [
      '받침 ㄴ: 혀끝이 윗잇몸에 붙은 채로 끝나요("눈"). 받침 ㅁ: 입술을 다문 채로 끝나요("곰").',
      '교재 1-1권 5단원(받침 1) 내용이에요.',
    ]),
    mission: '양말 한 짝을 숨기고 "양말 어디에 있어요?" 찾기 놀이',
  },
  {
    day: 12, week: 2, title: '자음 ㅈ ㅎ / 받침 ㅇ ㄹ', weekend: false,
    song: { id: 'ganada', vowel: 'ㅏ' },
    speak: whereIsIt('인형', '침대'),
    game: 'teacher',
    younger: jamoPlan(['ㅈ', 'ㅎ'], 'ㅈ ㅎ — 뚜껑 쓴 ㅅ, 모자 쓴 ㅇ'),
    older: wordPlan('받침 ㅇ ㄹ', ['강', '공', '방', '사랑', '달', '물', '연필', '일곱'], [
      '받침 ㅇ: "응" 하며 콧소리로 끝나요. 받침 ㄹ: 혀를 윗잇몸에 붙인 채 끝나요("달").',
    ]),
    mission: '할머니·할아버지께 "제 방에 ○○ 있어요" 사진 메시지',
  },
  {
    day: 13, week: 2, title: '자음 복습 / 받침 받아쓰기', weekend: false,
    song: { id: 'ganada', vowel: 'ㅏ' },
    speak: whereIsIt('책', '책상'),
    game: 'bingo',
    younger: { ...jamoPlan(CONS1, '자음 10개 복습'), sheet: { title: '자음 복습', items: CONS1, mode: 'mixed' } },
    older: wordPlan('2주차 받아쓰기', ['포도', '딸기', '빵', '눈', '김밥', '사랑', '연필', '물'], [DICTATION_NOTE], 'dictation', '2주차 받아쓰기'),
    mission: '"○○ 어디에 있어요?"로 가족 물건 찾아주기',
  },
  {
    day: 14, week: 2, title: '주말 — 집안 보물찾기', weekend: true,
    song: { id: 'ganada', vowel: 'ㅏ', note: '가나다 노래 → 상자 노래 이어 부르기' },
    speak: whereIsIt('보물', '소파'),
    game: 'treasure',
    younger: { ...jamoPlan(CONS1, '자음 10개 — 주말 복습'), sheet: { title: '자음 주말 복습', items: CONS1, mode: 'mixed' } },
    older: WEEKEND_TEEN(['토끼', '커피', '쌀', '짜요', '사진', '곰', '강', '일곱']),
    mission: '낱말 카드(냉장고, 문, 의자, 책상, 침대, 창문)를 집에 붙이고 보물찾기 → 도장판 정산',
  },

  // 3주차: 글자 만들기 / 을·를 -아/어요
  {
    day: 15, week: 3, title: '자음 ㅊ ㅋ ㅌ ㅍ 맛보기 / 받침 소리 [ㄱ]', weekend: false,
    song: { id: 'ganada', vowel: 'ㅏ' },
    speak: doing('먹어요', ['사과', '빵', '밥']),
    game: 'slap',
    younger: jamoPlan(['ㅊ', 'ㅋ', 'ㅌ', 'ㅍ'], 'ㅊ ㅋ ㅌ ㅍ — 바람 센 친구들', ['오늘은 쓰기보다 소리 놀이 위주로. 손바닥 바람 실험을 꼭 해요.']),
    older: wordPlan('받침 소리 [ㄱ]: ㄱ ㅋ ㄲ', ['책', '부엌', '밖', '떡', '학교', '수박', '낚시'], [
      '받침 자리에서는 ㄱ, ㅋ, ㄲ이 모두 [ㄱ] 소리로 끝나요. 그래서 소리만 듣고는 어떤 받침인지 몰라요 → 낱말로 외워요.',
      '교재 1-1권 6단원(받침 2) 내용이에요.',
    ]),
    mission: '간식 먹을 때 "○○을/를 먹어요" 문장으로 말하기',
  },
  {
    day: 16, week: 3, title: '가나다 만들기 / 받침 소리 [ㄷ]', weekend: false,
    song: { id: 'ganada', vowel: 'ㅏ' },
    speak: doing('마셔요', ['물', '우유', '주스']),
    game: 'build',
    younger: {
      focus: '가 나 다 … 자음 + ㅏ',
      teach: ['자음 카드 옆에 ㅏ 카드를 붙이면 글자가 돼요: ㄱ+ㅏ=가.', '가나다 노래를 부르며 카드를 하나씩 붙여요.'],
      sheet: { title: '가나다 쓰기', items: syllables('ㅏ'), mode: 'mixed' },
      check: ['ㄱ+ㅏ 조립', ...syllables('ㅏ').slice(0, 5)],
    },
    older: wordPlan('받침 소리 [ㄷ]: ㄷ ㅅ ㅆ ㅈ ㅊ ㅌ ㅎ', ['옷', '낮', '꽃', '밭', '빗', '있다', '듣다'], [
      '이 받침들은 모두 [ㄷ]로 끝나요: 옷[옫], 낮[낟], 꽃[꼳].',
      '그런데 뒤에 모음이 오면 원래 소리가 살아나요: 옷이[오시], 꽃이[꼬치]. (18일차에 더 해요)',
    ]),
    mission: '"물 마셔요? 우유 마셔요?" 저녁에 고르게 하기',
  },
  {
    day: 17, week: 3, title: '고노도 만들기 / 받침 소리 [ㅂ]', weekend: false,
    song: { id: 'ganada', vowel: 'ㅗ', note: '오늘은 "고노도"로 불러요' },
    speak: doing('읽어요', ['책', '편지', '만화책']),
    game: 'build',
    younger: {
      focus: '고 노 도 … 자음 + ㅗ',
      teach: ['ㅗ는 자음 아래에 붙어요! ㅏ는 옆에, ㅗ는 아래에.', '카드를 옆에 붙였다 아래에 붙였다 하며 비교해요.'],
      sheet: { title: '고노도 쓰기', items: syllables('ㅗ'), mode: 'mixed' },
      check: ['ㅗ 아래에 붙이기', ...syllables('ㅗ').slice(0, 5)],
    },
    older: wordPlan('받침 소리 [ㅂ]: ㅂ ㅍ', ['밥', '집', '입', '앞', '숲', '무릎'], ['ㅂ, ㅍ 받침은 [ㅂ]로 끝나요: 앞[압], 숲[숩].', '입술을 닫고 끝내요.']),
    mission: '잠자기 전 책 읽을 때 "○○을/를 읽어요" 말하고 시작하기',
  },
  {
    day: 18, week: 3, title: '구누두 만들기 / 연음 (받침이 넘어가요)', weekend: false,
    song: { id: 'ganada', vowel: 'ㅜ', note: '오늘은 "구누두"로 불러요' },
    speak: doing('봐요', ['텔레비전', '책', '사진']),
    game: 'memory',
    younger: {
      focus: '구 누 두 … 자음 + ㅜ',
      teach: ['ㅜ도 자음 아래! "고"와 "구"를 나란히 놓고 비교해요.'],
      sheet: { title: '구누두 쓰기', items: syllables('ㅜ'), mode: 'mixed' },
      check: syllables('ㅜ').slice(0, 5),
    },
    older: wordPlan('연음: 받침이 다음 칸으로', ['음악', '먹어요', '읽어요', '옷이', '꽃이', '앉아요'], [
      '받침 뒤에 ㅇ으로 시작하는 글자가 오면 받침이 그 자리로 넘어가 소리 나요: 음악[으막], 먹어요[머거요].',
      '쓸 때는 원래대로! 소리 나는 대로 쓰면 틀려요. 그래서 받아쓰기가 중요해요.',
    ]),
    mission: '텔레비전 보기 전에 "○○을/를 봐요" 말해야 켜기',
  },
  {
    day: 19, week: 3, title: '받침 없는 낱말 읽기 / 소리 ≠ 글자', weekend: false,
    song: { id: 'please' },
    speak: doing('그려요', ['강아지', '집', '꽃']),
    game: 'fishing',
    younger: wordPlan('받침 없는 쉬운 낱말', ['아기', '우유', '오이', '나비', '여우', '모자'], [
      '배운 자음+모음으로 낱말을 읽어요. 한 글자씩 손가락으로 짚으며 천천히.',
      '읽으면 그 물건을 가리키거나 그려요.',
    ]),
    older: wordPlan('소리와 글자가 다른 낱말', ['같이', '좋아해요', '많아요', '맛있어요', '국물', '학년'], [
      '같이[가치], 좋아해요[조아해요], 국물[궁물], 학년[항년].',
      '소리 나는 대로 쓰지 않게, "글자 모양"을 사진 찍듯 기억해요.',
    ]),
    mission: '그림 그리며 "○○을/를 그려요" 말하기',
  },
  {
    day: 20, week: 3, title: '낱말 복습 / 문장 받아쓰기', weekend: false,
    song: { id: 'please' },
    speak: doing('타요', ['자전거', '버스', '차']),
    game: 'whisper',
    younger: wordPlan('받침 없는 낱말 복습', ['아기', '우유', '나비', '모자', '고구마', '바나나'], ['어제 낱말 + 새 낱말 두 개. 읽기 먼저, 그다음 쓰기.']),
    older: wordPlan('문장 받아쓰기', ['저는 학생이에요.', '물을 마셔요.', '책이 있어요.', '같이 놀아요.'], [
      DICTATION_NOTE,
      '띄어쓰기도 한 칸! 문장 끝의 마침표도 한 칸에 써요.',
    ], 'dictation', '문장 받아쓰기'),
    mission: '나갈 때 "차를 타요? 버스를 타요?" 대답하기',
  },
  {
    day: 21, week: 3, title: '주말 — 한국 마트에서 글자 찾기', weekend: true,
    song: { id: 'please', note: '주세요 노래 → 가나다 노래(고노도)' },
    speak: {
      pattern: '마트에서 쓰는 말',
      intro: '마트에 가기 전에 연습하고, 마트에서는 아이가 직접 말하게 해요.',
      props: '장보기 목록 (아이가 한글로 쓰기)',
      ladder: [
        { q: '뭐 사고 싶어요?', a: '○○ 사고 싶어요' },
        { q: '(점원 역할) 뭐 찾아요?', a: '○○ 어디에 있어요?' },
        { q: '(계산대) 얼마예요?', a: '이거 얼마예요?' },
        { q: '(10살) 오늘 산 것 말하기', a: '○○을/를 샀어요' },
      ],
    },
    game: 'sound',
    younger: wordPlan('장보기 낱말', ['우유', '두부', '과자', '라면'], ['마트에서 간판이나 포장지에 아는 글자(ㄱ, ㅏ, 우…)가 보이면 손으로 가리키기.']),
    older: WEEKEND_TEEN(['책', '부엌', '꽃', '앞', '음악', '먹어요', '같이', '학년']),
    mission: '한국 마트에서 아는 글자 5개 찾기 + 장보기 목록 한글로 쓰기 → 도장판 정산',
  },

  // 4주차: 이름·가족 / 에 가요·에서 해요
  {
    day: 22, week: 4, title: '내 이름 / 자기소개 문장', weekend: false,
    song: { id: 'please' },
    speak: going('학교', '공원', '놀아요'),
    game: 'teacher',
    younger: wordPlan('내 이름', ['{이름}'], [
      '아이 이름을 한 글자씩 짚으며 읽어요. 이름 속 자음·모음을 찾아봐요.',
      '이름 글자를 자음 카드·모음 카드로 조립해 봐요.',
    ]),
    older: wordPlan('자기소개 문장', ['안녕하세요?', '저는 {이름}이에요.', '열 살이에요.', '만나서 반가워요.'], [
      '교재 1-1권 7단원(안녕하세요?) 내용이에요.',
      '이름에 받침이 있으면 "이에요", 없으면 "예요".',
    ]),
    mission: '할머니·할아버지께 자기소개 한 번 해 보기 (녹음해서 보내도 좋아요)',
  },
  {
    day: 23, week: 4, title: '가족 낱말 / 가족 소개 문장', weekend: false,
    song: { id: 'please' },
    speak: going('마트', '도서관', '책을 읽어요'),
    game: 'memory',
    younger: wordPlan('가족 낱말 1', ['엄마', '아빠', '할머니', '할아버지'], ['가족 사진을 보며 한 명씩 낱말 카드를 붙여요.']),
    older: wordPlan('가족 소개 문장', ['우리 가족이에요.', '우리 엄마예요.', '제 동생이에요.', '아빠는 회사원이에요.'], [
      '교재 1-1권 8단원(우리 동생이에요) 내용이에요.',
      '가족 사진을 보며 실제 가족으로 문장을 바꿔 말해요.',
    ]),
    mission: '가족 사진을 보며 "우리 ○○예요" 소개하기',
  },
  {
    day: 24, week: 4, title: '가족 낱말 2 / 아니에요', weekend: false,
    song: { id: 'please' },
    speak: going('할머니 집', '수영장', '수영해요'),
    game: 'fishing',
    younger: wordPlan('가족 낱말 2', ['형', '누나', '오빠', '언니', '동생', '아기'], ['우리 집에서 쓰는 말만 골라 연습해도 돼요(남자아이: 형/누나, 여자아이: 오빠/언니).']),
    older: wordPlan('○○이/가 아니에요', ['사과가 아니에요.', '저는 선생님이 아니에요.', '이거 책이 아니에요.'], [
      '받침 없으면 "가", 있으면 "이": 사과가 / 책이.',
      '틀린 말 바로잡기 놀이: 부모가 일부러 틀리게 말하면 "아니에요, ○○예요!"',
    ]),
    mission: '부모가 일부러 틀리게 말하면 "아니에요!"로 고쳐주기',
  },
  {
    day: 25, week: 4, title: '받침 없는 낱말 / 편지 문장', weekend: false,
    song: { id: 'vowels' },
    speak: going('공원', '학교', '친구랑 놀아요'),
    game: 'bingo',
    younger: wordPlan('받침 없는 낱말 읽기', ['나비', '다리', '머리', '하마', '오리', '기차'], ['읽고 나서 몸의 어디인지(다리, 머리) 가리키기.']),
    older: wordPlan('편지에 쓰는 말', ['할머니께', '보고 싶어요.', '사랑해요.', '건강하세요.'], [
      '받는 사람 + "께": 할머니께, 할아버지께.',
      '높임말로 끝내요: 건강하세요, 고맙습니다.',
    ]),
    mission: '주말 카드에 쓸 말을 미리 정하기',
  },
  {
    day: 26, week: 4, title: '이름 혼자 쓰기 / 편지 받아쓰기', weekend: false,
    song: { id: 'ganada', vowel: 'ㅏ' },
    speak: going('도서관', '마트', '책을 빌려요'),
    game: 'whisper',
    younger: wordPlan('이름 혼자 쓰기', ['{이름}', '엄마', '아빠'], ['본보기를 보고 쓴 다음, 빈칸에는 혼자 써 봐요.'], 'mixed'),
    older: wordPlan('편지 받아쓰기', ['할머니께', '보고 싶어요.', '사랑해요.', '건강하세요.'], [DICTATION_NOTE], 'dictation', '편지 문장 받아쓰기'),
    mission: '가족에게 쪽지 한 장 (7살: 이름, 10살: 한 문장)',
  },
  {
    day: 27, week: 4, title: '4주 총복습 / 10살 미니 진단', weekend: false,
    song: { id: 'vowels', note: '4주 동안 배운 노래 메들리' },
    speak: going('할머니 집', '공원', '선물을 줘요'),
    game: 'memory',
    younger: { ...jamoPlan([...VOWELS1.slice(0, 5), ...CONS1.slice(0, 5)], '모음·자음 총복습'), sheet: { title: '총복습', items: ['ㅏ', 'ㅓ', 'ㅗ', 'ㅜ', 'ㄱ', 'ㄴ', 'ㅁ', '가', '고', '{이름}'], mode: 'mixed' } },
    older: diagnostic(true),
    mission: '한글학교 첫날에 선생님께 할 자기소개 연습',
  },
  {
    day: 28, week: 4, title: '주말 — 할머니·할아버지께 카드 보내기', weekend: true,
    song: { id: 'please', note: '좋아하는 노래 골라 부르기' },
    speak: {
      pattern: '카드 전하며 하는 말',
      intro: '카드를 쓰고, 영상통화로 읽어 드려요.',
      props: '카드 종이, 색연필',
      ladder: [
        { q: '카드 누구한테 써요?', a: '할머니께 써요' },
        { q: '뭐라고 쓸 거예요?', a: '보고 싶어요 / 사랑해요' },
        { q: '(통화) 카드 읽어 드리기', a: '할머니께, … 사랑해요' },
        { q: '(10살) 한글학교에 가면 뭐 할 거예요?', a: '○○ 할 거예요' },
      ],
    },
    game: 'bingo',
    younger: wordPlan('카드에 쓸 이름', ['{이름}', '할머니', '사랑해요'], ['7살은 카드에 이름 + 그림, 할 수 있으면 "사랑해요" 따라 쓰기.']),
    older: wordPlan('카드 쓰기 연습', ['할머니께', '보고 싶어요.', '사랑해요.', '건강하세요.', '{이름} 올림'], ['10살은 이 문장으로 짧은 편지를 카드에 써요.'], 'mixed'),
    mission: '할머니·할아버지께 카드 보내기 (10살: 편지, 7살: 이름과 그림) → 4주 도장판 축하!',
  },
];

/** 학습지에 넣을 수 있는 글자·낱말 (복습 항목을 학습지에 덧붙일 때 이것만) */
export const WRITABLE = new Set(LESSONS.flatMap((l) => [...l.younger.sheet.items, ...l.older.sheet.items]));

export const WEEK_THEMES: Record<number, { younger: string; older: string; speak: string }> = {
  1: { younger: '모음 1 (ㅏ~ㅣ)', older: '진단 → 헷갈리는 모음', speak: '이거 뭐예요? / 예요·이에요' },
  2: { younger: '자음 1 (ㄱ~ㅎ)', older: '거센소리·된소리, 받침 ㄴㅁㅇㄹ', speak: '있어요·없어요 / 어디에 있어요?' },
  3: { younger: '글자 만들기 (가나다)', older: '받침 대표 소리, 연음', speak: '을/를 -아/어요' },
  4: { younger: '이름·가족 낱말', older: '자기·가족 소개, 편지', speak: '에 가요 / 에서 해요' },
};

/** 시작일 기준 오늘이 며칠째인지 (1~28, 범위 밖이면 가까운 쪽) */
export function dayFor(startISO: string, todayISO: string): number {
  const ms = Date.parse(todayISO) - Date.parse(startISO);
  const d = Math.floor(ms / 86400000) + 1;
  return Math.min(Math.max(d, 1), LESSONS.length);
}
