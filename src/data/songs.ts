// 노래: 저작권이 끝난 옛 동요 멜로디 + 이 앱에서 직접 만든 가사.
// 멜로디는 [MIDI 음 번호, 박] 목록이고, 앱에서 소리로 연주한다. 가사는 부모가 부르고 아이는 가사지를 본다.

export type Note = [number, number];

export interface Song {
  id: string;
  title: string;
  melody: string; // 멜로디 이름 (부모 안내용)
  notes: Note[];
  lines: string[];
  howTo: string;
}

const C = 60, D = 62, E = 64, F = 65, G = 67, A = 69;

const TWINKLE: Note[] = [
  [C, 1], [C, 1], [G, 1], [G, 1], [A, 1], [A, 1], [G, 2],
  [F, 1], [F, 1], [E, 1], [E, 1], [D, 1], [D, 1], [C, 2],
  [G, 1], [G, 1], [F, 1], [F, 1], [E, 1], [E, 1], [D, 2],
  [G, 1], [G, 1], [F, 1], [F, 1], [E, 1], [E, 1], [D, 2],
  [C, 1], [C, 1], [G, 1], [G, 1], [A, 1], [A, 1], [G, 2],
  [F, 1], [F, 1], [E, 1], [E, 1], [D, 1], [D, 1], [C, 2],
];

const LONDON: Note[] = [
  [G, 1.5], [A, 0.5], [G, 1], [F, 1], [E, 1], [F, 1], [G, 2],
  [D, 1], [E, 1], [F, 2],
  [E, 1], [F, 1], [G, 2],
  [G, 1.5], [A, 0.5], [G, 1], [F, 1], [E, 1], [F, 1], [G, 2],
  [D, 2], [G, 2], [E, 1], [C, 3],
];

const MARY: Note[] = [
  [E, 1], [D, 1], [C, 1], [D, 1], [E, 1], [E, 1], [E, 2],
  [D, 1], [D, 1], [D, 2],
  [E, 1], [G, 1], [G, 2],
  [E, 1], [D, 1], [C, 1], [D, 1], [E, 1], [E, 1], [E, 1], [E, 1],
  [D, 1], [D, 1], [E, 1], [D, 1], [C, 4],
];

const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';

/** 초성 + 중성(+ 종성 없음)을 한 글자로 합친다. 예: compose('ㄱ','ㅗ') = '고' */
export function compose(cho: string, jung: string): string {
  const c = CHO.indexOf(cho);
  const j = JUNG.indexOf(jung);
  if (c < 0 || j < 0) return cho + jung;
  return String.fromCharCode(0xac00 + (c * 21 + j) * 28);
}

/** 가나다 노래: 모음을 바꿔 부를 수 있다 (ㅏ → 가나다, ㅗ → 고노도) */
export function ganadaLines(vowel: string): string[] {
  const row = (cs: string) => [...cs].map((c) => compose(c, vowel)).join(' ');
  return [row('ㄱㄴㄷㄹㅁㅂㅅ'), row('ㅇㅈㅊ'), row('ㅇㅈㅊ'), row('ㄱㄴㄷㄹㅁㅂㅅ'), row('ㅋㅌㅍㅎ')];
}

export const SONGS: Record<string, Song> = {
  vowels: {
    id: 'vowels',
    title: '모음 노래',
    melody: '반짝반짝 작은별',
    notes: TWINKLE,
    lines: [
      '아 야 어 여 오 요 우',
      '유 으 이 모 음 노 래',
      '아 야 어 여 오 요 우',
      '유 으 이 같 이 해 요',
      '아 야 어 여 오 요 우',
      '유 으 이 모 음 노 래',
    ],
    howTo: '부를 때 손가락으로 공중에 모음을 그려요. 두 번째부터는 아이들이 가사지를 짚으며 불러요.',
  },
  ganada: {
    id: 'ganada',
    title: '가나다 노래',
    melody: '런던 다리 (London Bridge)',
    notes: LONDON,
    lines: ganadaLines('ㅏ'),
    howTo: '한 번은 "가나다", 다음엔 "고노도", "구누두"처럼 모음을 바꿔 불러요. 7살이 모음을 고르게 해요.',
  },
  box: {
    id: 'box',
    title: '상자 노래 (있어요/없어요)',
    melody: '반짝반짝 작은별',
    notes: TWINKLE,
    lines: [
      '상 자 안 에 뭐 있 지',
      '사 과 하 나 있 어 요',
      '상 자 안 에 뭐 있 지',
      '바 나 나 는 없 어 요',
      '상 자 안 에 뭐 있 지',
      '사 과 하 나 있 어 요',
    ],
    howTo: '상자에 진짜 물건을 넣고 불러요. "사과" 자리에 넣은 물건 이름을 바꿔 불러요.',
  },
  please: {
    id: 'please',
    title: '주세요 노래',
    melody: '메리의 어린 양 (Mary Had a Little Lamb)',
    notes: MARY,
    lines: ['엄 마 사 과 주 세 요', '주 세 요', '주 세 요', '엄 마 우 유 주 세 요 자', '여 기 있 어 요'],
    howTo: '아이가 "사과", "우유" 자리에 먹고 싶은 걸 넣어 불러요. 마지막 줄은 부모가 건네주며 불러요.',
  },
};

/** 함께 볼 만한 유튜브 검색 (상업 동요는 앱에 넣지 않고 링크로만) */
export const YOUTUBE_SEARCHES: { label: string; q: string }[] = [
  { label: '가나다라 노래', q: '가나다라 노래 한글' },
  { label: '자음 노래', q: '자음 노래 기역 니은' },
  { label: '모음 노래', q: '모음 노래 아야어여' },
];

export function youtubeUrl(q: string) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
}
