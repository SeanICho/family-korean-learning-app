// 노래 멜로디를 소리로 연주 (Web Audio). 가사는 부모가 부른다.
import type { Note } from '../data/songs';

let ctx: AudioContext | null = null;
let current: { stop: () => void } | null = null;

const freq = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export function stopMelody() {
  current?.stop();
  current = null;
}

/** 멜로디를 연주하고, 끝나면 onEnd를 부른다. loop면 끝없이 반복. */
export function playMelody(notes: Note[], bpm: number, loop: boolean, onEnd: () => void) {
  stopMelody();
  ctx ??= new AudioContext();
  const ac = ctx;
  void ac.resume();
  const beat = 60 / bpm;
  const total = notes.reduce((s, [, b]) => s + b, 0) * beat;
  const oscs: OscillatorNode[] = [];
  let timer = 0;
  let stopped = false;

  const schedule = (t0: number) => {
    let t = t0;
    for (const [midi, beats] of notes) {
      const dur = beats * beat;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = 'triangle';
      o.frequency.value = freq(midi);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.35, t + 0.02);
      g.gain.setValueAtTime(0.35, t + dur * 0.75);
      g.gain.linearRampToValueAtTime(0, t + dur * 0.95);
      o.connect(g).connect(ac.destination);
      o.start(t);
      o.stop(t + dur);
      oscs.push(o);
      t += dur;
    }
    timer = window.setTimeout(() => {
      if (stopped) return;
      if (loop) schedule(ac.currentTime + beat);
      else {
        current = null;
        onEnd();
      }
    }, (t - ac.currentTime) * 1000);
  };
  schedule(ac.currentTime + 0.1);

  current = {
    stop: () => {
      stopped = true;
      clearTimeout(timer);
      for (const o of oscs) {
        try {
          o.stop();
        } catch {
          /* 이미 멈춤 */
        }
      }
      onEnd();
    },
  };
  return total;
}
