import { useEffect, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { LessonPrint, LessonView } from './components/LessonView';
import { SheetPages } from './components/SheetPages';
import { WorksheetView } from './components/WorksheetView';
import { LESSONS } from './data/lessons';
import { SONGS } from './data/songs';
import { loadFont, resetMetrics } from './lib/dots';
import { parseItems } from './lib/layout';
import { loadRecords, todayISO, type Records } from './lib/records';
import {
  LESSON_KEY,
  RECORDS_KEY,
  SHEET_KEY,
  loadLessonSettings,
  loadSheets,
  type ChildId,
  type LessonSettings,
  type SheetStore,
} from './lib/store';

type Tab = 'lesson' | 'sheet';

export default function App() {
  const today = todayISO();
  const [tab, setTab] = useState<Tab>(() => (new URLSearchParams(location.search).get('tab') === 'sheet' ? 'sheet' : 'lesson'));
  const [sheets, setSheets] = useState<SheetStore>(loadSheets);
  const [lessonSettings, setLessonSettings] = useState<LessonSettings>(() => loadLessonSettings(today));
  const [records, setRecords] = useState<Records>(() => loadRecords(RECORDS_KEY));
  const [printJob, setPrintJob] = useState<ReactNode>(null);
  const [fontReady, setFontReady] = useState(false);
  const [, setFontTick] = useState(0);

  useEffect(() => localStorage.setItem(SHEET_KEY, JSON.stringify(sheets)), [sheets]);
  useEffect(() => localStorage.setItem(LESSON_KEY, JSON.stringify(lessonSettings)), [lessonSettings]);
  useEffect(() => localStorage.setItem(RECORDS_KEY, JSON.stringify(records)), [records]);

  // 화면·인쇄에 쓰일 글자의 글꼴 조각을 미리 불러오고, 다 불러오면 점선을 다시 계산한다.
  const fontText =
    sheets.younger.text +
    sheets.older.text +
    Object.values(lessonSettings.names).join('') +
    LESSONS.map((l) => [...l.younger.sheet.items, ...l.older.sheet.items, ...l.younger.check, ...l.older.check].join('')).join('') +
    Object.values(SONGS)
      .map((s) => s.lines.join(''))
      .join('') +
    '고노도구누두○✂🎵멜로디점선을따라잘라요카드일차';
  useEffect(() => {
    let cancelled = false;
    loadFont(fontText).then(() => {
      if (cancelled) return;
      resetMetrics();
      setFontReady(true);
      setFontTick((t) => t + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [fontText]);

  const print = (node: ReactNode) => {
    flushSync(() => setPrintJob(node));
    window.print();
  };

  const printSheets = (ids: ChildId[]) =>
    print(
      <>
        {ids.map((id) => (
          <SheetPages key={id} items={parseItems(sheets[id].text)} settings={sheets[id].settings} name={sheets[id].name} />
        ))}
      </>,
    );

  // ?print=younger|older|both (학습지) 또는 ?print=lesson&day=N&what=all (수업 출력물) — PDF 저장·확인용
  const params = new URLSearchParams(location.search);
  const p = params.get('print');
  let paramJob: ReactNode = null;
  if (!printJob && p) {
    if (p === 'lesson') {
      const day = Math.min(Math.max(Number(params.get('day')) || 1, 1), LESSONS.length);
      const what = (params.get('what') as 'sheets' | 'cards' | 'lyrics' | 'all') || 'all';
      paramJob = (
        <LessonPrint lesson={LESSONS[day - 1]} sheets={sheets} settings={lessonSettings} records={records} today={today} what={what} />
      );
    } else {
      const ids: ChildId[] = p === 'both' ? ['younger', 'older'] : p === 'older' ? ['older'] : ['younger'];
      paramJob = ids.map((id) => (
        <SheetPages key={id} items={parseItems(sheets[id].text)} settings={sheets[id].settings} name={sheets[id].name} />
      ));
    }
  }

  return (
    <div className="app">
      <header className="topbar no-print">
        <h1>우리집 한글</h1>
        <nav className="tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'lesson'} className={tab === 'lesson' ? 'tab active' : 'tab'} onClick={() => setTab('lesson')}>
            수업 카드
          </button>
          <button role="tab" aria-selected={tab === 'sheet'} className={tab === 'sheet' ? 'tab active' : 'tab'} onClick={() => setTab('sheet')}>
            학습지
          </button>
        </nav>
      </header>

      <div className="no-print">
        {tab === 'lesson' ? (
          <LessonView
            today={today}
            settings={lessonSettings}
            setSettings={setLessonSettings}
            records={records}
            setRecords={setRecords}
            sheets={sheets}
            onPrint={print}
          />
        ) : (
          <WorksheetView store={sheets} setStore={setSheets} onPrint={printSheets} fontReady={fontReady} />
        )}
      </div>

      <div className="print-area">{printJob ?? paramJob}</div>
    </div>
  );
}
