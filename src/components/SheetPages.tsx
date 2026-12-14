import type { SheetMode } from '../data/lessons';
import { layoutPages, type SheetSettings } from '../lib/layout';
import type { ChildId } from '../lib/records';
import { WorksheetPage } from './WorksheetPage';

export function SheetPages({ items, settings, name }: { items: string[]; settings: SheetSettings; name: string }) {
  const pages = layoutPages(items, settings);
  return (
    <>
      {pages.map((p, i) => (
        <div className="page" key={i}>
          <WorksheetPage page={p} pageIndex={i} pageCount={pages.length} settings={settings} childName={name} />
        </div>
      ))}
    </>
  );
}

/** 수업 카드 학습지: 아이의 칸 크기·점선 모양은 그대로, 칸 구성만 수업 종류에 맞춘다. */
export function lessonSheetSettings(base: SheetSettings, mode: SheetMode, child: ChildId, title: string): SheetSettings {
  if (mode === 'dictation') return { ...base, title, showModel: false, traceCount: 0, blankCount: 1 };
  if (mode === 'trace') return { ...base, title, showModel: true, traceCount: child === 'younger' ? 4 : 3, blankCount: 2 };
  // 10살 낱말은 한 줄에 들어가도록 빈칸을 하나로
  return { ...base, title, showModel: true, traceCount: 2, blankCount: child === 'older' ? 1 : 2 };
}

/** {이름} 자리 채우기. 이름이 없으면: 이름만 있는 항목은 빼고, 문장 속이면 ○○로. */
export function fillName(items: string[], name: string): string[] {
  return items.flatMap((it) => {
    if (!it.includes('{이름}')) return [it];
    if (name) return [it.replaceAll('{이름}', name)];
    return it.trim() === '{이름}' || it.trim() === '{이름} 올림' ? [] : [it.replaceAll('{이름}', '○○')];
  });
}
