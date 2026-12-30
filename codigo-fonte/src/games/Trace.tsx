import { useEffect, useMemo, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { glyphs } from '../content/glyphs.ts';
import { say } from '../audio/player.ts';
import { fx } from '../audio/sfx.ts';
import { L } from '../content/lines.ts';
import { get } from '../storage/store.ts';
type Pt = { x: number; y: number };
const probe = () => document.createElementNS('http://www.w3.org/2000/svg', 'path');
/** Transforma cada traço em pontos de controle a cada ~4 unidades. */
function sample(d: string): Pt[] { const p = probe(); p.setAttribute('d', d); const len = p.getTotalLength(), n = Math.max(2, Math.round(len / 4)); return Array.from({ length: n + 1 }, (_, i) => { const q = p.getPointAtLength((len * i) / n); return { x: q.x, y: q.y }; }); }
const line = (a: Pt[]) => a.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
const REACH = 17, START = 24, AWAY = 30;

/** Reconhece se o dedo percorreu o caminho, na ordem e direção. Tocar ou rabiscar fora não conclui a letra. */
export function Trace({ glyph, copy, onDone }: { glyph: string; copy?: boolean; onDone: (clean: boolean) => void }) {
  const strokes = useMemo(() => glyphs[glyph].map(sample), [glyph]);
  const [at, setAt] = useState<[number, number]>([0, 0]); const pos = useRef<[number, number]>([0, 0]);
  const [ink, setInk] = useState<Pt[]>([]); const [off, setOff] = useState(false); const [demo, setDemo] = useState<Pt | null>(null);
  const down = useRef(false), slips = useRef(0), done = useRef(false), svg = useRef<SVGSVGElement>(null), anim = useRef(0);
  const set = (a: [number, number]) => { pos.current = a; setAt(a); };
  const reset = () => { cancelAnimationFrame(anim.current); done.current = false; slips.current = 0; setInk([]); setOff(false); setDemo(null); set([0, 0]); };
  useEffect(() => { reset(); return () => cancelAnimationFrame(anim.current); }, [glyph]); // eslint-disable-line
  const point = (e: React.PointerEvent): Pt => { const m = svg.current!.getScreenCTM()!.inverse(); const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); return { x: p.x, y: p.y }; };
  const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
  const move = (p: Pt) => {
    if (done.current) return; const [s, i] = pos.current, st = strokes[s]; let k = i;
    while (k < st.length - 1 && [1, 2, 3].some((j) => st[k + j] && dist(p, st[k + j]) < REACH)) { k++; if (k - i > 7) break; }
    setInk((v) => [...v.slice(-60), p]);
    if (k !== i) { setOff(false); if (k >= st.length - 1) next(s); else set([s, k]); }
    else if (dist(p, st[i]) > AWAY) { down.current = false; setInk([]); slips.current++; setOff(true); if (slips.current % 2 === 1) void say([L.traceOff], { auto: true }); }
  };
  const next = (s: number) => {
    down.current = false; setInk([]); fx('pop');
    if (s + 1 < strokes.length) set([s + 1, 0]); else { set([s + 1, 0]); done.current = true; fx('yes'); setTimeout(() => onDone(slips.current <= 3), get().settings.calm ? 300 : 750); }
  };
  const show = () => {
    reset(); let s = 0, i = 0; const step = () => { if (s >= strokes.length) { setTimeout(() => { setDemo(null); set([0, 0]); }, 500); return; } setDemo(strokes[s][i]); pos.current = [s, i]; setAt([s, i]); i++; if (i >= strokes[s].length) { s++; i = 0; } anim.current = requestAnimationFrame(() => { anim.current = requestAnimationFrame(step); }); }; step();
  };
  const [s, i] = at, cur = strokes[s], ahead = cur?.[Math.min(i + 5, cur.length - 1)], here = cur?.[i];
  const angle = here && ahead && ahead !== here ? (Math.atan2(ahead.y - here.y, ahead.x - here.x) * 180) / Math.PI : null;
  return <div className="trace">
    <svg ref={svg} viewBox="-6 -4 112 146" className={off ? 'off' : ''} role="img" aria-label={glyph.startsWith('~') ? 'Caminho para seguir com o dedo' : `Letra ${glyph} para traçar com o dedo`}
      onPointerDown={(e) => { if (demo || done.current || !here) return; e.currentTarget.setPointerCapture(e.pointerId); const p = point(e); if (dist(p, here) < START) { down.current = true; setInk([p]); setOff(false); if (cur.length <= 3) next(s); } else { setOff(true); slips.current += 0.5; } }}
      onPointerMove={(e) => { if (!down.current) return; const ev = e.nativeEvent.getCoalescedEvents?.() ?? []; (ev.length ? ev : [e.nativeEvent]).forEach((x) => down.current && move(point(x as unknown as React.PointerEvent))); }}
      onPointerUp={() => { down.current = false; setInk([]); }} onPointerCancel={() => { down.current = false; setInk([]); }}>
      {!glyph.startsWith('~') && <g className="rules"><path d="M-6 10H106M-6 100H106" /><path d="M-6 54H106" className="mid" /></g>}
      {strokes.map((p, n) => <path key={n} d={line(p)} className={`rail ${copy ? 'thin' : ''}`} />)}
      {strokes.map((p, n) => <path key={n} d={line(p)} className="dots" />)}
      {strokes.slice(0, s).map((p, n) => <path key={n} d={line(p)} className="paint" />)}
      {cur && i > 0 && <path d={line(cur.slice(0, i + 1))} className="paint" />}
      {ink.length > 1 && <path d={line(ink)} className="ink" />}
      {here && !demo && <g className="beacon" transform={`translate(${here.x} ${here.y})`}><circle r="8.5" /><g transform={`rotate(${angle ?? 0})`}>{angle !== null && <path d="M-3.4 -3.6 L3.6 0 L-3.4 3.6Z" />}</g></g>}
      {demo && <text x={demo.x} y={demo.y + 6} fontSize="22" textAnchor="middle">🖍️</text>}
    </svg>
    <div className="row"><button className="soft" onClick={show}><Play aria-hidden /> Ver como faz</button><button className="soft" onClick={reset}><RotateCcw aria-hidden /> Apagar</button></div>
  </div>;
}
/** Uma letra ou uma palavra inteira, letra por letra. */
export function TraceText({ text, copy, onDone }: { text: string; copy: boolean; onDone: (clean: boolean) => void }) {
  const list = useMemo(() => (text.startsWith('~') ? [text] : [...text].map((c, i) => [c, i] as const).filter(([c]) => c !== ' ').map(([c]) => c)), [text]);
  const [n, setN] = useState(0), clean = useRef(true); let k = -1;
  return <div className="trace-text">{list.length > 1 && <p className="word-row" aria-hidden>{[...text].map((c, i) => { if (c === ' ') return <span key={i} className="gap" />; k++; return <span key={i} className={k < n ? 'ok' : k === n ? 'now' : ''}>{c}</span>; })}</p>}
    {n < list.length && <Trace key={n} glyph={list[n]} copy={copy} onDone={(c) => { clean.current &&= c; if (n + 1 < list.length) setN(n + 1); else onDone(clean.current); }} />}</div>;
}
