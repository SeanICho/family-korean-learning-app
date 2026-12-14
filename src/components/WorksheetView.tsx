import { useState } from 'react';
import { PRESET_GROUPS, findPreset } from '../data/presets';
import { ALL_VOWELS, BASIC_CONSONANTS, DOUBLE_CONSONANTS } from '../data/jamo';
import { layoutPages, parseItems, type SheetSettings, type TraceStyle } from '../lib/layout';
import { TAB_LABEL, type ChildId, type ChildSheet, type SheetStore } from '../lib/store';
import { WorksheetPage } from './WorksheetPage';

const TRACE_STYLES: { value: TraceStyle; label: string }[] = [
  { value: 'dots', label: '점선' },
  { value: 'outline', label: '테두리 점선' },
  { value: 'gray', label: '연한 글씨' },
];

const PICKER: { label: string; items: string[] }[] = [
  { label: '자음', items: BASIC_CONSONANTS },
  { label: '쌍자음', items: DOUBLE_CONSONANTS },
  { label: '모음', items: ALL_VOWELS },
];

interface Props {
  store: SheetStore;
  setStore: (f: (s: SheetStore) => SheetStore) => void;
  onPrint: (ids: ChildId[]) => void;
  fontReady: boolean;
}

export function WorksheetView({ store, setStore, onPrint, fontReady }: Props) {
  const [active, setActive] = useState<ChildId>('younger');
  const sheet = store[active];
  const s = sheet.settings;
  const items = parseItems(sheet.text);
  const pages = layoutPages(items, s);
  const count = (id: ChildId) => layoutPages(parseItems(store[id].text), store[id].settings).length;

  const update = (patch: Partial<ChildSheet>) => setStore((st) => ({ ...st, [active]: { ...st[active], ...patch } }));
  const updateSettings = (patch: Partial<SheetSettings>) =>
    setStore((st) => ({ ...st, [active]: { ...st[active], settings: { ...st[active].settings, ...patch } } }));

  const applyPreset = (id: string) => {
    const p = findPreset(id);
    if (!p) return;
    update({ text: p.items.join('\n') });
    updateSettings({ title: p.label.replace(/^\d+단원\s*/, '').replace(/\s*\(.*\)$/, '') + ' 쓰기' });
  };

  const toggleJamo = (ch: string) => {
    const has = items.includes(ch);
    update({ text: (has ? items.filter((x) => x !== ch) : [...items, ch]).join('\n') });
  };

  return (
    <main className="layout">
      <section className="controls" aria-label="학습지 설정">
        <nav className="kid-tabs" role="tablist">
          {(['younger', 'older'] as ChildId[]).map((id) => (
            <button key={id} role="tab" aria-selected={active === id} className={active === id ? 'on' : ''} onClick={() => setActive(id)}>
              {TAB_LABEL[id]} 학습지
            </button>
          ))}
        </nav>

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

        <details className="picker">
          <summary>자음·모음 눌러서 넣기/빼기</summary>
          {PICKER.map((g) => (
            <div key={g.label} className="picker-row">
              <span>{g.label}</span>
              <div className="picker-keys">
                {g.items.map((ch) => (
                  <button key={ch} className={items.includes(ch) ? 'on' : ''} onClick={() => toggleJamo(ch)}>
                    {ch}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <button className="link" onClick={() => update({ text: '' })}>
            목록 비우기
          </button>
        </details>

        <label className="field">
          <span>쓸 글자·낱말 (한 줄에 하나)</span>
          <textarea rows={6} value={sheet.text} onChange={(e) => update({ text: e.target.value })} />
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
          <input type="range" min={0.5} max={1.3} step={0.05} value={s.boxIn} onChange={(e) => updateSettings({ boxIn: Number(e.target.value) })} />
        </label>

        <div className="field">
          <span>따라 쓰기 글씨</span>
          <div className="seg">
            {TRACE_STYLES.map((t) => (
              <button key={t.value} className={s.traceStyle === t.value ? 'on' : ''} onClick={() => updateSettings({ traceStyle: t.value })}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <label className="check">
          <input type="checkbox" checked={s.strokeOrder} onChange={(e) => updateSettings({ strokeOrder: e.target.checked })} />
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
          <button className="primary" onClick={() => onPrint([active])}>
            🖨 {TAB_LABEL[active]} 학습지 인쇄 ({pages.length}장)
          </button>
          <button onClick={() => onPrint(['younger', 'older'])}>둘 다 인쇄 ({count('younger') + count('older')}장)</button>
        </div>
        <p className="hint">
          US Letter 용지 · 인쇄 창에서 배율 100%를 고르세요. 폰에서는 인쇄 창에서 PDF로 저장할 수 있어요. 수업 카드의 학습지도 여기 칸
          크기·점선 모양을 따라요.
        </p>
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
  );
}

function Stepper(props: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  const { label, value, min, max, onChange } = props;
  return (
    <div className="stepper">
      <span>{label}</span>
      {max === 1 ? (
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
