import { get } from '../storage/store.ts';
let ctx: AudioContext | null = null;
export function fx(kind: 'pop' | 'yes' | 'no' | 'star' | 'win' | 'drum' | 'flip') {
  const s = get().settings; if (!s.effects) return;
  try {
    ctx ??= new AudioContext(); if (ctx.state !== 'running') void ctx.resume();
    const notes: Record<string, [number, number, number, OscillatorType][]> = {
      pop: [[520, 0, .07, 'sine']], flip: [[380, 0, .06, 'triangle']], drum: [[130, 0, .16, 'sine']], yes: [[523, 0, .12, 'triangle'], [784, .1, .2, 'triangle']], no: [[300, 0, .14, 'sine'], [260, .12, .18, 'sine']],
      star: [[880, 0, .1, 'triangle'], [1175, .08, .2, 'triangle']], win: [[523, 0, .14, 'triangle'], [659, .12, .14, 'triangle'], [784, .24, .14, 'triangle'], [1047, .36, .4, 'triangle']],
    };
    for (const [f, t, d, type] of notes[kind]) {
      const o = ctx.createOscillator(), g = ctx.createGain(), at = ctx.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, at); if (kind === 'drum') o.frequency.exponentialRampToValueAtTime(60, at + d);
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.16 * s.volume + 0.0002, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at + d); o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + d + .02);
    }
  } catch { /* sem áudio: segue com o retorno visual */ }
}
