import { useEffect, useState, type ReactNode } from 'react';
import { GAMES } from '../data/games';
import { LESSONS, WEEK_THEMES, WRITABLE, dayFor, type ChildPlan, type Lesson } from '../data/lessons';
import { SONGS, YOUTUBE_SEARCHES, ganadaLines, youtubeUrl } from '../data/songs';
import { playMelody, stopMelody } from '../lib/audio';
import { dueReviews, ratingOf, setRating, type Rating, type Records } from '../lib/records';
import { TAB_LABEL, type ChildId, type LessonSettings, type SheetStore } from '../lib/store';
import { CardPages, LyricsPage } from './PrintPages';
import { SheetPages, fillName, lessonSheetSettings } from './SheetPages';

interface Props {
  today: string;
  settings: LessonSettings;
  setSettings: (f: (s: LessonSettings) => LessonSettings) => void;
  records: Records;
  setRecords: (f: (r: Records) => Records) => void;
  sheets: SheetStore;
  onPrint: (node: ReactNode) => void;
}

const KIDS: ChildId[] = ['older', 'younger'];
const KID_ICON: Record<ChildId, string> = { older: '👦', younger: '👧' };
const RATING_LABEL: Record<Rating, string> = { good: '잘함', ok: '조금', again: '다시' };
const SPEAK_LABEL: Record<Rating, string> = { good: '혼자 말함', ok: '도와주면', again: '아직' };

function addDays(iso: string, n: number) {
  const d = new Date(iso + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return d;
}

function fmtDate(d: Date) {
  return d.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' });
}

/** 수업에 쓰는 낱말·글자 (학습지 + 복습 항목), {이름} 채움 */
export function lessonItems(plan: ChildPlan, name: string, review: string[], addReview: boolean) {
  let items = fillName(plan.sheet.items, name);
  if (items.length === 0) items = ['엄마', '아빠'];
  if (addReview && plan.sheet.mode !== 'dictation') {
    for (const r of review.filter((x) => WRITABLE.has(x)).slice(0, 3)) if (!items.includes(r)) items.push(r);
  }
  return items;
}

export function songLines(lesson: Lesson) {
  const song = SONGS[lesson.song.id];
  return lesson.song.id === 'ganada' && lesson.song.vowel ? ganadaLines(lesson.song.vowel) : song.lines;
}

export function LessonPrint({ lesson, sheets, settings, records, today, what }: {
  lesson: Lesson;
  sheets: SheetStore;
  settings: LessonSettings;
  records: Records;
  today: string;
  what: 'sheets' | 'cards' | 'lyrics' | 'all';
}) {
  const sheetNodes = KIDS.map((id) => {
    const plan = lesson[id];
    const review = dueReviews(records, id, today, lesson.day);
    const items = lessonItems(plan, settings.names[id], review, settings.addReview);
    const st = lessonSheetSettings(sheets[id].settings, plan.sheet.mode, id, `${lesson.day}일차 · ${plan.sheet.title}`);
    return <SheetPages key={id} items={items} settings={st} name={sheets[id].name} />;
  });
  const buildCards = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ', 'ㅈ', 'ㅎ', 'ㅏ', 'ㅓ', 'ㅗ', 'ㅜ', 'ㅡ', 'ㅣ', 'ㅏ', 'ㅗ'];
  const wordCards = [
    ...lessonItems(lesson.younger, settings.names.younger, [], false),
    ...lessonItems(lesson.older, settings.names.older, [], false),
  ].filter((v, i, a) => a.indexOf(v) === i);
  const song = SONGS[lesson.song.id];
  const game = GAMES[lesson.game];
  const cardItems = game.id === 'build' ? buildCards : wordCards;
  const cardsTwice = game.id === 'memory' ? [...cardItems, ...cardItems] : cardItems;
  return (
    <>
      {(what === 'sheets' || what === 'all') && sheetNodes}
      {(what === 'cards' || (what === 'all' && game.needsCards)) && (
        <CardPages items={cardsTwice} title={`${lesson.day}일차 ${game.title} 카드`} />
      )}
      {(what === 'lyrics' || what === 'all') && <LyricsPage title={song.title} melody={song.melody} lines={songLines(lesson)} />}
    </>
  );
}

export function LessonView({ today, settings, setSettings, records, setRecords, sheets, onPrint }: Props) {
  const todayDay = dayFor(settings.start, today);
  const [day, setDay] = useState(todayDay);
  const lesson = LESSONS[day - 1];
  const date = addDays(settings.start, day - 1);
  const theme = WEEK_THEMES[lesson.week];
  const song = SONGS[lesson.song.id];
  const game = GAMES[lesson.game];
  const reviews: Record<ChildId, string[]> = {
    older: dueReviews(records, 'older', today, day),
    younger: dueReviews(records, 'younger', today, day),
  };
  const [playing, setPlaying] = useState(false);
  const [slow, setSlow] = useState(true);
  const [showSetup, setShowSetup] = useState(false);

  useEffect(() => () => stopMelody(), []);
  useEffect(() => {
    stopMelody();
    window.scrollTo({ top: 0 });
  }, [day]);

  const play = () => {
    if (playing) {
      stopMelody();
      return;
    }
    setPlaying(true);
    playMelody(song.notes, slow ? 84 : 108, true, () => setPlaying(false));
  };

  const rate = (child: ChildId, item: string, rating: Rating) =>
    setRecords((r) => setRating(r, { date: today, day, child, item, rating }));

  const printWhat = (what: 'sheets' | 'cards' | 'lyrics' | 'all') =>
    onPrint(<LessonPrint lesson={lesson} sheets={sheets} settings={settings} records={records} today={today} what={what} />);

  const done = records.done[day];
  const speakKey = `말하기: ${lesson.speak.pattern}`;
  const needName = KIDS.filter(
    (id) => !settings.names[id] && lesson[id].sheet.items.some((x) => x.includes('{이름}')),
  );

  return (
    <main className="lesson">
      {/* 날짜 이동 */}
      <section className="lesson-head card">
        <div className="day-nav">
          <button onClick={() => setDay((d) => Math.max(1, d - 1))} disabled={day === 1} aria-label="이전 날">
            ◀
          </button>
          <div className="day-title">
            <div className="day-meta">
              {day}일차 / 28 · {lesson.week}주차 · {fmtDate(date)}
              {day === todayDay && <span className="pill">오늘</span>}
              {done && <span className="pill done">완료 ✓</span>}
            </div>
            <h2>{lesson.title}</h2>
          </div>
          <button onClick={() => setDay((d) => Math.min(28, d + 1))} disabled={day === 28} aria-label="다음 날">
            ▶
          </button>
        </div>
        <div className="dots" aria-label="28일 진행">
          {LESSONS.map((l) => (
            <button
              key={l.day}
              className={`dot ${records.done[l.day] ? 'done' : ''} ${l.day === day ? 'cur' : ''} ${l.weekend ? 'wk' : ''}`}
              onClick={() => setDay(l.day)}
              title={`${l.day}일차`}
            >
              {l.day}
            </button>
          ))}
        </div>
        <div className="theme">
          <span>👦 10살: {theme.older}</span>
          <span>👧 7살: {theme.younger}</span>
          <span>🗣 {theme.speak}</span>
        </div>
        {day !== todayDay && (
          <button className="link" onClick={() => setDay(todayDay)}>
            오늘 수업({todayDay}일차)으로
          </button>
        )}
      </section>

      {/* 준비 */}
      <section className="card prep">
        <h3>📋 준비 (수업 전 5분)</h3>
        <ul>
          <li>학습지 2장 이상 (10살, 7살)</li>
          {game.needsCards && <li>글자 카드 — {game.title}에 써요</li>}
          <li>가사지 — {song.title}</li>
          <li>소품: {lesson.speak.props}</li>
          <li>연필, 도장(스티커)</li>
        </ul>
        {needName.length > 0 && (
          <p className="warn">
            오늘 학습지에 이름이 들어가요. 아래 ⚙ 설정에서 {needName.map((id) => TAB_LABEL[id]).join('·')} 이름을 입력해 주세요.
          </p>
        )}
        <div className="btn-row">
          <button className="primary" onClick={() => printWhat('all')}>
            🖨 오늘 출력물 한꺼번에
          </button>
          <button onClick={() => printWhat('sheets')}>학습지만</button>
          {game.needsCards && <button onClick={() => printWhat('cards')}>카드만</button>}
          <button onClick={() => printWhat('lyrics')}>가사지만</button>
        </div>
      </section>

      {/* 1. 노래 */}
      <Step n={1} icon="🎵" title={`노래 — ${song.title}`} min={3}>
        <p className="muted">
          멜로디: {song.melody}. 폰에서 멜로디만 나와요. 가사는 부모가 부르고 아이들은 가사지를 짚으며 따라 불러요.
        </p>
        {lesson.song.note && <p className="note">{lesson.song.note}</p>}
        <div className="btn-row">
          <button className={playing ? 'primary' : ''} onClick={play}>
            {playing ? '■ 멈춤' : '▶ 멜로디 틀기 (반복)'}
          </button>
          <label className="check">
            <input type="checkbox" checked={slow} onChange={(e) => setSlow(e.target.checked)} disabled={playing} /> 천천히
          </label>
        </div>
        <ol className="lyrics">
          {songLines(lesson).map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ol>
        <p className="muted">{song.howTo}</p>
        <p className="muted small">
          유튜브로 함께 보기(선택):{' '}
          {YOUTUBE_SEARCHES.map((y) => (
            <a key={y.q} href={youtubeUrl(y.q)} target="_blank" rel="noreferrer">
              {y.label}
            </a>
          )).reduce<ReactNode[]>((acc, el, i) => (i ? [...acc, ' · ', el] : [el]), [])}
        </p>
      </Step>

      {/* 2. 오늘의 말 */}
      <Step n={2} icon="🗣" title={`오늘의 말 — ${lesson.speak.pattern}`} min={7}>
        <p>{lesson.speak.intro}</p>
        <p className="muted">소품: {lesson.speak.props}</p>
        <ol className="ladder">
          {lesson.speak.ladder.map((s, i) => (
            <li key={i}>
              <span className="lvl">{['예/아니오', '둘 중 고르기', '패턴 말하기', '역할 바꾸기'][i]}</span>
              <span className="q">💬 {s.q}</span>
              <span className="a">→ {s.a}</span>
            </li>
          ))}
        </ol>
        <p className="tip">영어로 대답하면 혼내지 말고 한국어로 다시 들려준 뒤 따라 하게 해요. 틀려도 고치지 말고 바르게 다시 말해 주세요.</p>
      </Step>

      {/* 3. 새 글자 */}
      <Step n={3} icon="✏️" title="새 글자" min={5}>
        <div className="two">
          {KIDS.map((id) => (
            <div key={id} className="kid">
              <h4>
                {KID_ICON[id]} {TAB_LABEL[id]}: {lesson[id].focus.replaceAll('{이름}', settings.names[id] || '이름')}
              </h4>
              <ul>
                {lesson[id].teach.map((t, i) => (
                  <li key={i}>{t.replaceAll('{이름}', settings.names[id] || '○○')}</li>
                ))}
              </ul>
              {reviews[id].length > 0 && (
                <p className="review">
                  🔁 복습할 것: <b>{reviews[id].join(', ')}</b>
                </p>
              )}
            </div>
          ))}
        </div>
      </Step>

      {/* 4. 놀이 */}
      <Step n={4} icon="🎲" title={`놀이 — ${game.title}`} min={5}>
        <ol>
          {game.rules.map((r, i) => (
            <li key={i}>{r}</li>
          ))}
        </ol>
        {game.needsCards && <p className="muted">카드: 오늘 두 아이 글자·낱말로 출력돼요 (위 "카드만" 버튼).</p>}
      </Step>

      {/* 5. 쓰기 */}
      <Step n={5} icon="📄" title="쓰기 — 학습지" min={8}>
        <div className="two">
          {KIDS.map((id) => {
            const plan = lesson[id];
            const items = lessonItems(plan, settings.names[id], reviews[id], settings.addReview);
            return (
              <div key={id} className="kid">
                <h4>
                  {KID_ICON[id]} {TAB_LABEL[id]}: {plan.sheet.title}
                </h4>
                <p className="muted">
                  {plan.sheet.mode === 'dictation' ? '받아쓰기 — 불러줄 목록:' : '본보기 → 점선 → 빈칸'}
                </p>
                <p className="items">{items.join(' · ')}</p>
              </div>
            );
          })}
        </div>
        <p className="tip">한 아이가 쓰는 동안 다른 아이와 1:1로 2분씩 오늘의 말을 해요.</p>
      </Step>

      {/* 6. 마무리 */}
      <Step n={6} icon="⭐" title="마무리" min={2}>
        <p>오늘 배운 말로 한 문장씩 말하고 도장을 찍어요.</p>
        <p className="mission">🎯 {lesson.weekend ? '주말 미션' : '오늘의 미션'}: {lesson.mission}</p>
      </Step>

      {/* 기록 */}
      <section className="card record">
        <h3>📝 수업 후 기록 (1분)</h3>
        <p className="muted">"다시"는 다음 날, "조금"은 3일 뒤, "잘함"은 일주일 뒤 수업 카드에 복습으로 다시 나와요.</p>
        <div className="two">
          {KIDS.map((id) => (
            <div key={id} className="kid">
              <h4>
                {KID_ICON[id]} {TAB_LABEL[id]}
              </h4>
              {[...lesson[id].check.map((c) => c.replaceAll('{이름}', settings.names[id] || '이름')), ...reviews[id]]
                .filter((v, i, a) => a.indexOf(v) === i)
                .map((item) => (
                  <RateRow key={item} item={item} value={ratingOf(records, day, id, item)} labels={RATING_LABEL} onRate={(r) => rate(id, item, r)} />
                ))}
              <RateRow
                item="🗣 오늘의 말"
                value={ratingOf(records, day, id, speakKey)}
                labels={SPEAK_LABEL}
                onRate={(r) => rate(id, speakKey, r)}
              />
            </div>
          ))}
        </div>
        <label className="field">
          <span>메모</span>
          <textarea
            rows={2}
            value={records.notes[day] ?? ''}
            onChange={(e) => setRecords((r) => ({ ...r, notes: { ...r.notes, [day]: e.target.value } }))}
            placeholder="예: 7살이 ㅓ/ㅗ를 헷갈림, 10살이 노래를 좋아함"
          />
        </label>
        <button
          className={done ? '' : 'primary'}
          onClick={() =>
            setRecords((r) => {
              const next = { ...r.done };
              if (next[day]) delete next[day];
              else next[day] = today;
              return { ...r, done: next };
            })
          }
        >
          {done ? `완료 취소 (${done})` : '✓ 오늘 수업 완료 — 도장!'}
        </button>
      </section>

      {/* 설정 */}
      <section className="card setup">
        <button className="link" onClick={() => setShowSetup((v) => !v)}>
          ⚙ 수업 설정 {showSetup ? '닫기' : '열기'}
        </button>
        {showSetup && (
          <div className="setup-body">
            <label className="field">
              <span>1일차 날짜 (이 날부터 매일 하루씩)</span>
              <input type="date" value={settings.start} onChange={(e) => e.target.value && setSettings((s) => ({ ...s, start: e.target.value }))} />
            </label>
            {KIDS.map((id) => (
              <label key={id} className="field">
                <span>{TAB_LABEL[id]} 이름 (이름 쓰기·자기소개 수업에 들어가요. 학습지 이름 칸에는 안 찍혀요)</span>
                <input
                  value={settings.names[id]}
                  onChange={(e) => setSettings((s) => ({ ...s, names: { ...s.names, [id]: e.target.value } }))}
                />
              </label>
            ))}
            <label className="check">
              <input type="checkbox" checked={settings.addReview} onChange={(e) => setSettings((s) => ({ ...s, addReview: e.target.checked }))} />
              복습할 글자·낱말을 학습지에 함께 넣기 (최대 3개)
            </label>
          </div>
        )}
      </section>
    </main>
  );
}

function Step({ n, icon, title, min, children }: { n: number; icon: string; title: string; min: number; children: ReactNode }) {
  return (
    <section className="card step">
      <h3>
        <span className="n">{n}</span> {icon} {title} <span className="min">{min}분</span>
      </h3>
      {children}
    </section>
  );
}

function RateRow({ item, value, labels, onRate }: { item: string; value?: Rating; labels: Record<Rating, string>; onRate: (r: Rating) => void }) {
  return (
    <div className="rate">
      <span className="rate-item">{item}</span>
      <div className="rate-btns">
        {(['good', 'ok', 'again'] as Rating[]).map((r) => (
          <button key={r} className={value === r ? `on ${r}` : ''} onClick={() => onRate(r)}>
            {labels[r]}
          </button>
        ))}
      </div>
    </div>
  );
}
