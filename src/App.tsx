import { useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import { WorksheetPage } from './components/WorksheetPage';
import { PRESET_GROUPS, findPreset } from './data/presets';
import { loadFont, resetMetrics } from './lib/dots';
import { layoutPages, parseItems, type SheetSettings, type TraceStyle } from './lib/layout';

type ChildId = 'older' | 'younger';

interface ChildSheet {
  name: string;
  text: string;
  settings: SheetSettings;
}

type Store = Record<ChildId, ChildSheet>;

const TAB_LABEL: Record<ChildId, string> = { younger: '7살', older: '10살' };

const STORAGE_KEY = 'hangul-worksheet:v1';

const DEFAULTS: Store = {
  younger: {
    name: '',
    text: findPreset('u1')!.items.join('\n'),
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
    text: findPreset('t-vowel-w')!.items.join('\n'),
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

function loadStore(): Store {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<Store>;
    // 예전 기본값('7살'/'10살')이 이름 칸에 찍히지 않도록 지운다.
    for (const id of ['younger', 'older'] as ChildId[]) {
      const c = parsed[id];
      if (c && (c.name === '7살' || c.name === '10살')) c.name = '';
    }
    return {
      younger: { ...DEFAULTS.younger, ...parsed.younger, settings: { ...DEFAULTS.younger.settings, ...parsed.younger?.settings } },
      older: { ...DEFAULTS.older, ...parsed.older, settings: { ...DEFAULTS.older.settings, ...parsed.older?.settings } },
    };
  } catch {
    return DEFAULTS;
  }
}

const TRACE_STYLES: { value: TraceStyle; label: string }[] = [
  { value: 'dots', label: '점선' },
  { value: 'outline', label: '테두리 점선' },
  { value: 'gray', label: '연한 글씨' },
];

export default function App() {
  const [store, setStore] = useState<Store>(loadStore);
  const [active, setActive] = useState<ChildId>('younger');
  // ?print=younger|older|both 로 열면 인쇄 영역을 미리 채운다 (PDF 저장·확인용).
  const [printWhich, setPrintWhich] = useState<ChildId[]>(() => {
    const q = new URLSearchParams(location.search).get('print');
    return q === 'both' ? ['younger', 'older'] : q === 'younger' || q === 'older' ? [q] : [];
  });
  const [fontReady, setFontReady] = useState(false);
  const [fontTick, setFontTick] = useState(0);

  const sheet = store[active];
  const allText = store.younger.text + store.older.text;

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  }, [store]);

  // 쓰는 글자의 글꼴 조각을 불러온 다음에 점선을 계산한다.
  useEffect(() => {
    let cancelled = false;
    loadFont(allText).then(() => {
      if (cancelled) return;
      resetMetrics();
      setFontReady(true);
      setFontTick((t) => t + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [allText]);
  const pagesByChild = useMemo(() => {
    const make = (id: ChildId) => layoutPages(parseItems(store[id].text), store[id].settings);
    return { younger: make('younger'), older: make('older') };
    // fontTick이 바뀌면(글꼴을 새로 불러오면) 점선을 다시 계산한다.
  }, [store, fontTick]);

  const update = (patch: Partial<ChildSheet>) =>
    setStore((s) => ({ ...s, [active]: { ...s[active], ...patch } }));
  const updateSettings = (patch: Partial<SheetSettings>) =>
    setStore((s) => ({ ...s, [active]: { ...s[active], settings: { ...s[active].settings, ...patch } } }));

  const applyPreset = (id: string) => {
    const p = findPreset(id);
    if (!p) return;
    update({ text: p.items.join('\n') });
    updateSettings({ title: p.label.replace(/^\d+단원\s*/, '') + ' 쓰기' });
  };

  const print = (which: ChildId[]) => {
    flushSync(() => setPrintWhich(which));
    window.print();
  };

  const s = sheet.settings;
  const pages = pagesByChild[active];

  return (
    <div className="app">
      <header className="topbar no-print">
        <h1>한글 학습지</h1>
        <nav className="tabs" role="tablist">
          {(['younger', 'older'] as ChildId[]).map((id) => (
            <button
              key={id}
              role="tab"
              aria-selected={active === id}
              className={active === id ? 'tab active' : 'tab'}
              onClick={() => setActive(id)}
            >
              {TAB_LABEL[id]}
            </button>
          ))}
        </nav>
      </header>

      <main className="layout no-print">
        <section className="controls" aria-label="학습지 설정">
          <label className="field">
            <span>불러오기</span>
            <select value="" onChange={(e) => applyPreset(e.target.value)}>
              <option value="">— 글자·낱말 목록 고르기 —</option>
              {PRESET_GROUPS.map((g) => (
                <optgroup key={g.label} label={g.label}>
                  {g.presets.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>

          <label className="field">
            <span>쓸 글자·낱말 (한 줄에 하나)</span>
            <textarea rows={7} value={sheet.text} onChange={(e) => update({ text: e.target.value })} />
          </label>

          <label className="field">
            <span>제목</span>
            <input value={s.title} onChange={(e) => updateSettings({ title: e.target.value })} />
          </label>

          <div className="row3">
            <Stepper label="본보기" value={s.showModel ? 1 : 0} min={0} max={1} onChange={(v) => updateSettings({ showModel: v === 1 })} />
            <Stepper label="점선 칸" value={s.traceCount} min={0} max={10} onChange={(v) => updateSettings({ traceCount: v })} />
            <Stepper label="빈칸" value={s.blankCount} min={0} max={10} onChange={(v) => updateSettings({ blankCount: v })} />
          </div>

          <label className="field">
            <span>
              칸 크기 <b>{s.boxIn.toFixed(2)}인치</b> ({(s.boxIn * 2.54).toFixed(1)}cm)
            </span>
            <input
              type="range"
              min={0.5}
              max={1.3}
              step={0.05}
              value={s.boxIn}
              onChange={(e) => updateSettings({ boxIn: Number(e.target.value) })}
            />
          </label>

          <div className="field">
            <span>따라 쓰기 글씨</span>
            <div className="seg">
              {TRACE_STYLES.map((t) => (
                <button
                  key={t.value}
                  className={s.traceStyle === t.value ? 'on' : ''}
                  onClick={() => updateSettings({ traceStyle: t.value })}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <label className="check">
            <input
              type="checkbox"
              checked={s.strokeOrder}
              onChange={(e) => updateSettings({ strokeOrder: e.target.checked })}
            />
            본보기 칸에 획순 번호·화살표 (자음·모음 한 글자일 때)
          </label>

          <label className="check">
            <input type="checkbox" checked={s.cross} onChange={(e) => updateSettings({ cross: e.target.checked })} />
            칸 안에 십자 보조선
          </label>

          <label className="field">
            <span>이름 (비워두면 아이가 직접 씀)</span>
            <input value={sheet.name} onChange={(e) => update({ name: e.target.value })} />
          </label>

          <div className="actions">
            <button className="primary" onClick={() => print([active])}>
              🖨 {TAB_LABEL[active]} 학습지 인쇄 ({pages.length}장)
            </button>
            <button onClick={() => print(['younger', 'older'])}>
              둘 다 인쇄 ({pagesByChild.younger.length + pagesByChild.older.length}장)
            </button>
          </div>
          <p className="hint">US Letter 용지 · 인쇄 창에서 "여백 없음/기본"과 배율 100%를 고르세요. 폰에서는 인쇄 창에서 PDF로 저장할 수 있어요.</p>
        </section>

        <section className="preview" aria-label="미리보기">
          {!fontReady && <p className="hint">글꼴을 불러오는 중…</p>}
          {pages.map((p, i) => (
            <div className="page" key={i}>
              <WorksheetPage page={p} pageIndex={i} pageCount={pages.length} settings={s} childName={sheet.name} />
            </div>
          ))}
        </section>
      </main>

      <div className="print-area">
        {printWhich.flatMap((id) =>
          pagesByChild[id].map((p, i) => (
            <div className="page" key={`${id}-${i}`}>
              <WorksheetPage
                page={p}
                pageIndex={i}
                pageCount={pagesByChild[id].length}
                settings={store[id].settings}
                childName={store[id].name}
              />
            </div>
          )),
        )}
      </div>
    </div>
  );
}

function Stepper(props: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  const { label, value, min, max, onChange } = props;
  const isToggle = max === 1;
  return (
    <div className="stepper">
      <span>{label}</span>
      {isToggle ? (
        <button className={value ? 'on' : ''} onClick={() => onChange(value ? 0 : 1)}>
          {value ? '있음' : '없음'}
        </button>
      ) : (
        <div className="stepper-ctl">
          <button aria-label={`${label} 줄이기`} onClick={() => onChange(Math.max(min, value - 1))}>
            −
          </button>
          <b>{value}</b>
          <button aria-label={`${label} 늘리기`} onClick={() => onChange(Math.min(max, value + 1))}>
            +
          </button>
        </div>
      )}
    </div>
  );
}
