import { useEffect, useMemo, useRef, useState } from 'react';
import { Volume2 } from 'lucide-react';
import type { Question } from '../engine/types.ts';
import { say } from '../audio/player.ts';
import { fx } from '../audio/sfx.ts';
import { L } from '../content/lines.ts';
import { nameOf } from '../engine/generator.ts';
import { pickLine, useCase } from '../components/ui.tsx';
import { TraceText } from './Trace.tsx';
export type Mood = '' | 'happy' | 'think' | 'hug';
/** onDone(certoDePrimeira, chaves extras) — toda mecânica termina com a criança acertando. */
export type Props<T extends Question['type']> = { q: Extract<Question, { type: T }>; onDone: (ok: boolean, keys?: { key: string; ok: boolean }[]) => void; mood: (m: Mood) => void };

function useFlow(q: Question, mood: (m: Mood) => void, onDone: (ok: boolean) => void) {
  const miss = useRef(0), over = useRef(false);
  const good = async (extra: string[] = []) => { if (over.current) return; over.current = true; fx('yes'); mood('happy'); const t = Date.now(); await say([...extra, pickLine(L.yes)], { auto: true }); await new Promise((r) => setTimeout(r, Math.max(0, 1100 - (Date.now() - t)))); onDone(miss.current === 0); };
  const bad = (hint: string[] = []) => { miss.current++; fx('no'); mood(miss.current > 1 ? 'hug' : 'think'); void say([miss.current > 1 ? L.help : pickLine(L.retry), ...hint], { auto: true }); return miss.current; };
  useEffect(() => { miss.current = 0; over.current = false; }, [q.id]);
  return { good, bad, miss, over };
}
export function Choice({ q, onDone, mood }: Props<'choice'>) {
  const up = useCase(q.lower), [out, setOut] = useState<string[]>([]), [hit, setHit] = useState(''), [taps, setTaps] = useState(0); const { good, bad, miss, over } = useFlow(q, mood, onDone);
  const reading = /palavra-figura|frase-figura/.test(q.kind), words = q.options.some((o) => (o.label?.length ?? 0) > 3), scenes = q.kind === 'frase-figura';
  const tap = (o: (typeof q.options)[number]) => {
    if (over.current) return;
    if (o.id === q.answer) { setHit(o.id); void good(q.kind === 'juntar-sons' || reading ? (q.kind === 'frase-figura' ? [q.show!.text!] : [o.id]) : q.kind === 'pontuacao' ? [] : o.say ?? []); }
    else { setOut((v) => [...v, o.id]); bad(miss.current ? [] : q.sound ?? []); }
  };
  return <div className="q choice">
    {!q.show && q.sound && <button className="speaker" onClick={() => void say(q.sound!)} aria-label="Ouvir"><Volume2 aria-hidden /></button>}
    {q.show && <div className={`show ${q.show.big ? 'big' : ''} ${q.show.text && q.show.text.length > 12 ? 'long' : ''}`}>{q.show.emoji && <span className="emoji">{q.show.emoji}</span>}{q.show.text && <span className="read">{q.show.big ? q.show.text : up(q.show.text)}</span>}</div>}
    {q.kind === 'bater-silabas' && <button className="drum" onClick={() => { fx('drum'); setTaps((t) => (t % 6) + 1); }} aria-label={`Tambor, ${taps} toques`}><span aria-hidden>🥁</span><i>{Array.from({ length: taps }, (_, i) => <b key={i} />)}</i></button>}
    <div className={`options n${q.options.length} ${words ? 'words' : ''} ${scenes ? 'scenes' : ''}`}>{q.options.map((o) => {
      const gone = out.includes(o.id), glow = miss.current > 1 && o.id === q.answer;
      return <button key={o.id} disabled={gone} className={`tile ${gone ? 'gone' : ''} ${hit === o.id ? 'hit' : ''} ${glow ? 'glow' : ''}`} onClick={() => tap(o)} aria-label={o.dots ? `${o.dots} palmas` : o.label ? o.label : q.kind === 'frase-figura' ? 'Cena' : o.id}>
        {o.emoji && <span className="emoji" aria-hidden>{o.emoji}</span>}{o.dots ? <span className="claps" aria-hidden>{'👏'.repeat(o.dots)}</span> : o.label && <span className="read">{q.kind === 'mai-min' ? o.label : up(o.label)}</span>}{hit === o.id && <i className="mark" aria-hidden>✓</i>}</button>;
    })}</div></div>;
}
type T = { t: string; id: number };
/** Montar: toque na peça (vai para o próximo espaço) ou arraste até o lugar. */
export function Build({ q, onDone, mood }: Props<'build'>) {
  const up = useCase(), tiles = useMemo<T[]>(() => q.tiles.map((t, id) => ({ t, id })), [q.id]); const { good, bad, miss, over } = useFlow(q, mood, onDone);
  const [put, setPut] = useState<(T | null)[]>(() => q.slots.map(() => null)), [shake, setShake] = useState(false), [help, setHelp] = useState(false);
  const [drag, setDrag] = useState<{ id: number; x: number; y: number } | null>(null), start = useRef({ x: 0, y: 0 }), slots = useRef<(HTMLElement | null)[]>([]);
  const fixed = (i: number) => q.given?.[i] ?? null, used = new Set(put.filter(Boolean).map((x) => x!.id));
  const place = (tile: T, where?: number) => {
    if (over.current) return; const p = [...put]; const i = where ?? p.findIndex((x, j) => !x && fixed(j) === null); if (i < 0 || fixed(i) !== null) return;
    p[i] = tile; fx('pop'); setPut(p); if (q.joiner !== 'palavra') void say([q.joiner === 'silaba' ? `@sy:${tile.t.toLowerCase()}` : letterSay(tile.t)].filter((x) => x), { auto: true });
    if (p.every((x, j) => x || fixed(j) !== null)) setTimeout(() => check(p), 350);
  };
  const check = (p: (T | null)[]) => {
    const okAt = q.slots.map((s, j) => fixed(j) !== null || p[j]?.t === s);
    if (okAt.every(Boolean)) { void good(q.sayFull); return; }
    const n = bad(n2()); setShake(true); setTimeout(() => setShake(false), 450);
    if (n > 1) setHelp(true); setTimeout(() => setPut(p.map((x, j) => (okAt[j] ? x : null))), 480); // o que já está certo fica no lugar
  };
  const n2 = () => (miss.current ? [] : q.sayFull);
  const target = put.findIndex((x, j) => !x && fixed(j) === null), hint = help && target >= 0 ? q.slots[target] : null;
  return <div className={`q build ${q.joiner}`}>
    {q.emoji && <div className="show"><span className="emoji">{q.emoji}</span></div>}
    <div className={`slots ${shake ? 'shake' : ''}`}>{q.slots.map((s, i) => { const g = fixed(i), t = put[i];
      return <button key={i} ref={(e) => { slots.current[i] = e; }} className={`slot ${g !== null ? 'fixed' : t ? 'full' : ''} ${i === target ? 'next' : ''}`} style={{ minWidth: q.joiner === 'letra' ? undefined : `${Math.max(2.2, s.length * .82)}em` }} disabled={g !== null} onClick={() => { if (t && !over.current) { fx('flip'); setPut(put.map((x, j) => (j === i ? null : x))); } }} aria-label={g ?? t?.t ?? 'Espaço vazio'}><span className="read">{g !== null ? up(g) : t ? up(t.t) : ''}</span></button>; })}</div>
    <div className="tray">{tiles.map((t) => { const on = used.has(t.id), d = drag?.id === t.id ? drag : null;
      return <button key={t.id} className={`tile ${on ? 'used' : ''} ${d ? 'drag' : ''} ${hint === t.t && !on ? 'glow' : ''}`} disabled={on} style={d ? { transform: `translate(${d.x}px,${d.y}px) scale(1.08)` } : undefined}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); start.current = { x: e.clientX, y: e.clientY }; setDrag({ id: t.id, x: 0, y: 0 }); }}
        onPointerMove={(e) => { if (drag?.id === t.id) setDrag({ id: t.id, x: e.clientX - start.current.x, y: e.clientY - start.current.y }); }}
        onPointerCancel={() => setDrag(null)}
        onPointerUp={(e) => { if (drag?.id !== t.id) return; setDrag(null); if (Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) < 12) { place(t); return; }
          const i = slots.current.findIndex((s) => { const r = s?.getBoundingClientRect(); return !!r && e.clientX > r.left - 14 && e.clientX < r.right + 14 && e.clientY > r.top - 26 && e.clientY < r.bottom + 26; }); if (i >= 0) place(t, i); }}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); place(t); } }} onClick={(e) => { if (e.detail === 0) place(t); }}><span className="read">{up(t.t)}</span></button>; })}</div></div>;
}
const letterSay = (t: string) => { const c = t.normalize('NFD')[0].toUpperCase(); return t.length === 1 && c >= 'A' && c <= 'Z' ? nameOf(c) : ''; };
export function Hunt({ q, onDone, mood }: Props<'hunt'>) {
  const up = useCase(q.lower), [hit, setHit] = useState<number[]>([]), [no, setNo] = useState(-1); const { good, bad } = useFlow(q, mood, onDone); const total = q.grid.filter((x) => x === q.target).length;
  const tap = (i: number) => { if (hit.includes(i)) return; if (q.grid[i] === q.target) { fx('pop'); const h = [...hit, i]; setHit(h); if (h.length === total) void good(); } else { setNo(i); setTimeout(() => setNo(-1), 420); bad([nameOf(q.target)]); } };
  return <div className="q"><p className="found" aria-label={`${hit.length} de ${total} encontradas`}>{Array.from({ length: total }, (_, i) => <span key={i} className={i < hit.length ? 'on' : ''}>{i < hit.length ? q.target : ''}</span>)}</p>
    <div className="hunt">{q.grid.map((l, i) => <button key={i} className={`tile ${hit.includes(i) ? 'hit' : ''} ${no === i ? 'no' : ''}`} onClick={() => tap(i)}><span className="read">{up(l)}</span></button>)}</div></div>;
}
export function Memory({ q, onDone, mood }: Props<'memory'>) {
  const up = useCase(true), up2 = useCase(), [open, setOpen] = useState<string[]>([]), [pairs, setPairs] = useState<string[]>([]), lock = useRef(false), tries = useRef(0), seen = useRef(new Set<string>()); const { good } = useFlow(q, mood, () => onDone(tries.current <= q.cards.length / 2 + 4));
  const tap = (c: (typeof q.cards)[number]) => {
    if (lock.current || open.includes(c.id) || pairs.includes(c.pair)) return; fx('flip'); void say(c.say, { auto: true }); const o = [...open, c.id]; setOpen(o); seen.current.add(c.id); if (o.length < 2) return;
    tries.current++; lock.current = true; const a = q.cards.find((x) => x.id === o[0])!;
    if (a.pair === c.pair) { const p = [...pairs, c.pair]; setTimeout(() => { fx('star'); setPairs(p); setOpen([]); lock.current = false; if (p.length === q.cards.length / 2) void good(); }, 650); }
    else setTimeout(() => { setOpen([]); lock.current = false; }, 1500);
  };
  return <div className="q memory" style={{ gridTemplateColumns: `repeat(${q.cards.length === 4 ? 2 : 3},1fr)` }}>{q.cards.map((c, i) => { const on = open.includes(c.id) || pairs.includes(c.pair);
    return <button key={c.id} className={`card ${on ? 'on' : ''} ${pairs.includes(c.pair) ? 'pair' : ''}`} onClick={() => tap(c)} aria-label={on ? c.label ?? c.pair : `Carta ${i + 1}`}><span className="back" aria-hidden>🐾</span><span className="front">{c.emoji ? <span className="emoji">{c.emoji}</span> : <span className={`read ${c.label!.length > 5 ? 'sm' : ''}`}>{q.kind === 'memoria-letra' ? up(c.label!) : up2(c.label!)}</span>}</span></button>; })}</div>;
}
export function Bingo({ q, onDone, mood }: Props<'bingo'>) {
  const [n, setN] = useState(0), [no, setNo] = useState(-1), res = useRef<Record<string, boolean>>({}), end = useRef(false), wait = useRef(false);
  const call = q.calls[n]; useEffect(() => { if (n && call) void say([nameOf(call)], { auto: true }); }, [n]); // eslint-disable-line
  const tap = (l: string, i: number) => {
    if (end.current || wait.current || q.calls.slice(0, n).includes(l)) return;
    if (l !== call) { res.current[call] = false; setNo(i); fx('no'); mood('think'); setTimeout(() => setNo(-1), 420); void say([pickLine(L.retry), nameOf(call)], { auto: true }); return; }
    res.current[call] ??= true; fx('star'); mood('happy');
    if (n + 1 < q.calls.length) { wait.current = true; setTimeout(() => { wait.current = false; setN(n + 1); }, 450); } else { end.current = true; setN(n + 1); const ks = Object.entries(res.current).map(([l2, ok]) => ({ key: `L:${l2}`, ok })); void say([L.bingo], { auto: true }).then(() => setTimeout(() => onDone(ks.every((x) => x.ok), ks), 500)); }
  };
  return <div className="q"><button className="bingo-call" onClick={() => call && void say([nameOf(call)])}>🔊 {n < q.calls.length ? `Letra ${n + 1} de ${q.calls.length}` : 'Bingo!'}</button>
    <div className="bingo">{q.grid.map((l, i) => { const on = q.calls.slice(0, n).includes(l); return <button key={l} className={`tile ${on ? 'hit' : ''} ${no === i ? 'no' : ''}`} onClick={() => tap(l, i)}><span className="read">{l}</span>{on && <i className="stamp" aria-hidden>⭐</i>}</button>; })}</div></div>;
}
export function TraceQ({ q, onDone, mood }: Props<'trace'>) {
  const { good, miss } = useFlow(q, mood, onDone);
  return <div className="q"><TraceText text={q.glyphs} copy={q.copy} onDone={(clean) => { if (!clean) miss.current = 1; void good(q.sayAfter); }} /></div>;
}
export function QuestionView(p: { q: Question; onDone: Props<'choice'>['onDone']; mood: (m: Mood) => void }) {
  const { q } = p;
  switch (q.type) { case 'choice': return <Choice {...p} q={q} />; case 'build': return <Build {...p} q={q} />; case 'hunt': return <Hunt {...p} q={q} />; case 'memory': return <Memory {...p} q={q} />; case 'bingo': return <Bingo {...p} q={q} />; case 'trace': return <TraceQ {...p} q={q} />; }
}
