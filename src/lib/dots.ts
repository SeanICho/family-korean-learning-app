// 글자의 "가운데 선"을 따라 점을 찍어 점선 글자를 만든다.
// 1) 캔버스에 글자를 그림  2) 세선화(Zhang-Suen)로 뼈대 추출  3) 짧은 잔가지 제거
// 4) 뼈대를 따라 걸으며 일정 간격으로 점 배치. 결과 좌표는 칸 기준 0..1.

export const FONT_FAMILY = '"Noto Sans KR"';
export const FONT_WEIGHT = 400;
/** 칸 크기 대비 글자 크기 */
export const FONT_RATIO = 0.74;

const S = 256; // 래스터 해상도

export interface Dot {
  x: number;
  y: number;
}

let ctxCache: CanvasRenderingContext2D | null = null;
function ctx(): CanvasRenderingContext2D {
  if (!ctxCache) {
    const c = document.createElement('canvas');
    c.width = S;
    c.height = S;
    ctxCache = c.getContext('2d', { willReadFrequently: true })!;
  }
  return ctxCache;
}

function fontCss(px: number) {
  return `${FONT_WEIGHT} ${px}px ${FONT_FAMILY}`;
}

/** 글꼴을 미리 불러온다 (한글 글꼴은 글자 묶음별 조각 파일이라 쓸 글자를 알려줘야 함). */
export async function loadFont(text: string): Promise<void> {
  const all = text + '가나다뷁꿻ㅣ';
  await Promise.all([
    document.fonts.load(`${FONT_WEIGHT} 40px ${FONT_FAMILY}`, all),
    document.fonts.load(`700 40px ${FONT_FAMILY}`, all),
  ]);
}

let baselineCache: number | null = null;
/**
 * 칸 위쪽에서 기준선(baseline)까지의 비율.
 * 받침이 있는 글자와 없는 글자가 같은 자리에 오도록, 글자마다가 아니라
 * 위아래로 가장 큰 기준 글자들의 범위를 칸 가운데에 맞춘다.
 */
export function baselineRatio(): number {
  if (baselineCache !== null) return baselineCache;
  const c = ctx();
  c.font = fontCss(FONT_RATIO * S);
  c.textBaseline = 'alphabetic';
  let asc = 0;
  let desc = 0;
  for (const ch of ['뷁', '꿻', '똷', 'ㅣ']) {
    const m = c.measureText(ch);
    asc = Math.max(asc, m.actualBoundingBoxAscent);
    desc = Math.max(desc, m.actualBoundingBoxDescent);
  }
  const r = (S / 2 + (asc - desc) / 2) / S;
  if (asc > 0) baselineCache = r; // 글꼴이 아직 없으면 캐시하지 않음
  return r;
}

export function resetMetrics() {
  baselineCache = null;
  dotCache.clear();
  boxCache.clear();
}

export interface InkBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

const boxCache = new Map<string, InkBox>();

/** 칸 안에서 글자 잉크가 차지하는 영역 (칸 기준 0..1) */
export function inkBox(ch: string): InkBox {
  const hit = boxCache.get(ch);
  if (hit) return hit;
  const c = ctx();
  c.font = fontCss(FONT_RATIO * S);
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  const m = c.measureText(ch);
  const base = baselineRatio() * S;
  const box = {
    left: (S / 2 - m.actualBoundingBoxLeft) / S,
    top: (base - m.actualBoundingBoxAscent) / S,
    width: (m.actualBoundingBoxLeft + m.actualBoundingBoxRight) / S,
    height: (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) / S,
  };
  boxCache.set(ch, box);
  return box;
}

const dotCache = new Map<string, Dot[]>();

/** spacing: 칸 크기 대비 점 사이 간격 */
export function dotsFor(ch: string, spacing: number): Dot[] {
  const key = `${ch}|${spacing.toFixed(4)}`;
  const hit = dotCache.get(key);
  if (hit) return hit;

  const c = ctx();
  c.clearRect(0, 0, S, S);
  c.fillStyle = '#000';
  c.font = fontCss(FONT_RATIO * S);
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.fillText(ch, S / 2, baselineRatio() * S);
  const data = c.getImageData(0, 0, S, S).data;

  const img = new Uint8Array(S * S);
  for (let i = 0; i < S * S; i++) img[i] = data[i * 4 + 3] > 110 ? 1 : 0;

  thin(img);
  prune(img, Math.round(S * 0.045));
  const pts = placeDots(img, spacing * S);
  const dots = pts.map((p) => ({ x: (p.x + 0.5) / S, y: (p.y + 0.5) / S }));
  dotCache.set(key, dots);
  return dots;
}

// ---- 이하 래스터 처리 ----

const NX = [0, 1, 1, 1, 0, -1, -1, -1];
const NY = [-1, -1, 0, 1, 1, 1, 0, -1];

function at(img: Uint8Array, x: number, y: number) {
  return x < 0 || y < 0 || x >= S || y >= S ? 0 : img[y * S + x];
}

function neighbours(img: Uint8Array, x: number, y: number): number[] {
  const out: number[] = [];
  for (let k = 0; k < 8; k++) out.push(at(img, x + NX[k], y + NY[k]));
  return out;
}

/** Zhang-Suen 세선화 */
function thin(img: Uint8Array) {
  let changed = true;
  const del: number[] = [];
  while (changed) {
    changed = false;
    for (let step = 0; step < 2; step++) {
      del.length = 0;
      for (let y = 1; y < S - 1; y++) {
        for (let x = 1; x < S - 1; x++) {
          if (!img[y * S + x]) continue;
          const p = neighbours(img, x, y); // p2..p9 (N부터 시계방향)
          const b = p.reduce((a, v) => a + v, 0);
          if (b < 2 || b > 6) continue;
          let a = 0;
          for (let k = 0; k < 8; k++) if (!p[k] && p[(k + 1) % 8]) a++;
          if (a !== 1) continue;
          if (step === 0) {
            if (p[0] * p[2] * p[4] || p[2] * p[4] * p[6]) continue;
          } else {
            if (p[0] * p[2] * p[6] || p[0] * p[4] * p[6]) continue;
          }
          del.push(y * S + x);
        }
      }
      if (del.length) {
        changed = true;
        for (const i of del) img[i] = 0;
      }
    }
  }
}

function degree(img: Uint8Array, x: number, y: number) {
  let n = 0;
  for (let k = 0; k < 8; k++) n += at(img, x + NX[k], y + NY[k]);
  return n;
}

/** 끝점에서 갈림길까지의 길이가 짧은 잔가지를 지운다. */
function prune(img: Uint8Array, minLen: number) {
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      if (!img[y * S + x] || degree(img, x, y) !== 1) continue;
      const path: number[] = [y * S + x];
      const seen = new Set(path);
      let cx = x;
      let cy = y;
      let hitJunction = false;
      while (path.length <= minLen) {
        let next = -1;
        for (let k = 0; k < 8; k++) {
          const nx = cx + NX[k];
          const ny = cy + NY[k];
          const i = ny * S + nx;
          if (at(img, nx, ny) && !seen.has(i)) {
            next = i;
            break;
          }
        }
        if (next < 0) break;
        const nx = next % S;
        const ny = (next / S) | 0;
        if (degree(img, nx, ny) >= 3) {
          hitJunction = true;
          break;
        }
        path.push(next);
        seen.add(next);
        cx = nx;
        cy = ny;
      }
      if (hitJunction && path.length < minLen) for (const i of path) img[i] = 0;
    }
  }
}

function placeDots(img: Uint8Array, spacing: number): Dot[] {
  const dots: Dot[] = [];
  const visited = new Uint8Array(S * S);
  const minSep = spacing * 0.7;
  const minSep2 = minSep * minSep;

  const farFromAll = (x: number, y: number, sep2 = minSep2) =>
    dots.every((d) => (d.x - x) ** 2 + (d.y - y) ** 2 >= sep2);

  const walk = (start: number) => {
    let cx = start % S;
    let cy = (start / S) | 0;
    visited[start] = 1;
    let acc = 0;
    if (farFromAll(cx, cy)) dots.push({ x: cx, y: cy });
    else acc = spacing * 0.5;
    for (;;) {
      // 가로·세로 이웃을 먼저, 그다음 대각선
      let best = -1;
      let step = 0;
      for (const k of [0, 2, 4, 6, 1, 3, 5, 7]) {
        const nx = cx + NX[k];
        const ny = cy + NY[k];
        if (at(img, nx, ny) && !visited[ny * S + nx]) {
          best = ny * S + nx;
          step = k % 2 ? Math.SQRT2 : 1;
          break;
        }
      }
      if (best < 0) {
        // 획 끝: 마지막 점에서 충분히 떨어져 있으면 끝에도 점을 찍는다.
        if (acc > spacing * 0.45 && farFromAll(cx, cy, (spacing * 0.45) ** 2)) dots.push({ x: cx, y: cy });
        return;
      }
      visited[best] = 1;
      cx = best % S;
      cy = (best / S) | 0;
      acc += step;
      if (acc >= spacing) {
        if (farFromAll(cx, cy)) dots.push({ x: cx, y: cy });
        acc = 0;
      }
    }
  };

  // 1) 획의 끝점에서 출발
  for (let i = 0; i < S * S; i++) {
    if (img[i] && !visited[i] && degree(img, i % S, (i / S) | 0) === 1) walk(i);
  }
  // 2) 이미 걸은 곳에 붙은 갈래(갈림길)에서 출발, 3) 끝점 없는 고리(ㅇ)
  for (let pass = 0; pass < 2; pass++) {
    let progress = true;
    while (progress) {
      progress = false;
      for (let i = 0; i < S * S; i++) {
        if (!img[i] || visited[i]) continue;
        const x = i % S;
        const y = (i / S) | 0;
        let touches = false;
        for (let k = 0; k < 8; k++) if (visited[(y + NY[k]) * S + x + NX[k]]) touches = true;
        if (pass === 1 || touches) {
          walk(i);
          progress = true;
        }
      }
    }
  }
  return dots;
}
