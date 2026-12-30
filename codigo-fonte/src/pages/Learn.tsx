import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Mic, Square } from 'lucide-react';
import { letterMap, letters } from '../content/letters.ts';
import { W } from '../content/words.ts';
import { phases } from '../content/worlds.ts';
import { L } from '../content/lines.ts';
import { generate, phaseCtx } from '../engine/generator.ts';
import { status, struggling } from '../engine/mastery.ts';
import type { Question } from '../engine/types.ts';
import { hush, say } from '../audio/player.ts';
import { fx } from '../audio/sfx.ts';
import { update, useStore, withDay } from '../storage/store.ts';
import { Confetti, Listen, Luma, useCase } from '../components/ui.tsx';
import { Session } from '../games/Session.tsx';
export const ORDER = phases.filter((p) => p.world === 2 && p.teaches.length).flatMap((p) => p.teaches);
const introOf = (l: string) => { const x = letterMap.get(l)!; return l === 'H' ? [L.thisIs, x.name, L.silent] : [L.thisIs, x.name, '@pausa:250', L.itSounds, `@ph:${x.sound}`, '@pausa:350', `@ph:${x.sound}`]; };

/** Modo Aprender comigo: apresentar → som → três palavras → repetir → desafio. */
export function LearnLetter({ letter, short, onDone, onExit, label }: { letter: string; short?: boolean; onDone: () => void; onExit: () => void; label?: string }) {
  const x = letterMap.get(letter)!, up = useCase(), ws = x.learn.map(W), [step, setStep] = useState(0), [on, setOn] = useState(-1), [quiz, setQuiz] = useState<Question[] | null>(null); const last = short ? 1 : 2;
  useEffect(() => {
    let ok = true; const run = async () => {
      if (step === 0) { setOn(-1); await say([...introOf(letter), '@pausa:250', x.tip], { auto: true }); }
      if (step === 1) await say([L.three, ...ws.map((w) => w.text)], { auto: true, onPart: (i) => ok && setOn(i - 1) });
      if (step === 2) await say([L.repeat, ...ws.flatMap((w) => [w.text, '@pausa:2300'])], { auto: true, onPart: (i) => ok && setOn(i ? Math.floor((i - 1) / 2) + ((i - 1) % 2 ? 10 : 0) : -1) });
      if (ok) setOn(-1);
    }; void run(); return () => { ok = false; hush(); };
  }, [step, letter]); // eslint-disable-line
  const finish = () => { if (short) return onDone(); const p = phases.find((q) => q.teaches.includes(letter) && q.world === 2)!, c = phaseCtx(p, 3); setQuiz([generate('achar-letra', c, letter)!, generate('letra-figura', c, letter)!, generate('tracar', c, letter)!]); };
  if (quiz) return <Session questions={quiz} onExit={onExit} onEnd={onDone} />;
  const cur = on >= 10 ? on - 10 : on;
  return <main className="play learn" style={{ '--tint': '#FFF1DE' } as React.CSSProperties}>
    <header className="play-top"><button className="round" onClick={onExit} aria-label="Voltar"><ArrowLeft aria-hidden /></button><div className="steps" aria-label={`Passo ${step + 1} de ${last + 1}`}>{Array.from({ length: last + 1 }, (_, i) => <i key={i} className={i <= step ? 'on' : ''} />)}</div></header>
    {step === 0 && <><div className="giant" aria-label={`Letra ${letter}`}><b>{letter}</b><span>{letter.toLowerCase()}</span></div>
      <div className="twin"><button onClick={() => void say([x.name])}><small>Nome da letra</small><b>{x.name}</b></button><button disabled={letter === 'H'} onClick={() => void say([`@ph:${x.sound}`])}><small>Som da letra</small><b>{letter === 'H' ? 'quietinha' : `/${soundText[x.sound] ?? x.sound}/`}</b></button></div>
      <div className="ask"><Luma face /><div className="bubble"><p>{x.tip}</p></div></div></>}
    {step > 0 && <><div className="ask"><Luma face mood={step === 2 && on >= 10 ? 'happy' : ''} /><div className="bubble"><b>{step === 1 ? 'Três palavras com ' + letter : on >= 10 ? 'Sua vez! Repita bem alto!' : 'Repita comigo'}</b></div></div>
      <div className="trio">{ws.map((w, i) => <button key={w.text} className={`${cur === i ? 'on' : ''} ${on === i + 10 ? 'your' : ''}`} onClick={() => { setOn(i); void say([w.text]).then(() => setOn(-1)); }}><span className="emoji" aria-hidden>{w.emoji}</span><span className="read"><em>{up(w.text[0])}</em>{up(w.text.slice(1))}</span></button>)}</div>
      {step === 2 && <Echo />}</>}
    <div className="foot"><Listen parts={step === 0 ? [...introOf(letter), x.tip] : ws.map((w) => w.text)} label="Ouvir" big />{step > 0 && <button className="round" onClick={() => setStep(step - 1)} aria-label="Passo anterior"><ArrowLeft aria-hidden /></button>}
      <button className="btn" onClick={() => { fx('pop'); if (step < last) setStep(step + 1); else finish(); }}>{step < last ? 'Continuar' : label ?? 'Desafio'} <ArrowRight aria-hidden /></button></div>
  </main>;
}
const soundText: Record<string, string> = { k: 'k', x: 'ch', r: 'rr', s: 'sss', m: 'mmm', f: 'fff', v: 'vvv', z: 'zzz', j: 'jjj', n: 'nnn', l: 'lll' };
/** A criança grava e escuta a própria voz. Nada é guardado nem enviado. */
function Echo() {
  const [st, setSt] = useState<'idle' | 'rec' | 'no'>('idle'), rec = useRef<MediaRecorder | null>(null), url = useRef(''); useEffect(() => () => { if (rec.current?.state === 'recording') rec.current.stop(); URL.revokeObjectURL(url.current); }, []);
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return null;
  const go = async () => { if (st === 'rec') { rec.current?.stop(); return; } hush();
    try { const s = await navigator.mediaDevices.getUserMedia({ audio: true }), r = new MediaRecorder(s), c: Blob[] = []; rec.current = r; r.ondataavailable = (e) => c.push(e.data); r.onstop = () => { s.getTracks().forEach((t) => t.stop()); setSt('idle'); URL.revokeObjectURL(url.current); url.current = URL.createObjectURL(new Blob(c, { type: r.mimeType })); void new Audio(url.current).play().catch(() => {}); }; r.start(); setSt('rec'); setTimeout(() => r.state === 'recording' && r.stop(), 5000); } catch { setSt('no'); } };
  return <button className={`soft echo ${st}`} onClick={go}>{st === 'rec' ? <><Square aria-hidden /> Parar e ouvir</> : <><Mic aria-hidden /> {st === 'no' ? 'Microfone não liberado' : 'Gravar e ouvir minha voz'}</>}</button>;
}
export function Learn({ onExit }: { onExit: () => void }) {
  const st = useStore(), [pick, setPick] = useState<string | null>(null), [end, setEnd] = useState<string | null>(null); const next = [...st.learnedWith.filter((l) => struggling(st.stats[`L:${l}`])), ...ORDER.filter((l) => !st.learnedWith.includes(l))][0];
  useEffect(() => { if (!pick && !end) void say([L.learnPick], { auto: true }); }, [pick, end]);
  if (pick) return <LearnLetter key={pick} letter={pick} onExit={() => setPick(null)} onDone={() => { update((s) => withDay({ ...s, stars: s.stars + 2, learnedWith: [...new Set([...s.learnedWith, pick])] }, (d) => ({ ...d, learned: [...new Set([...d.learned, pick])] }))); setEnd(pick); setPick(null); fx('win'); void say([L.learnDone], { auto: true }); }} />;
  if (end) return <main className="play reward"><Confetti /><Luma mood="happy" /><div className="giant small"><b>{end}</b><span>{end.toLowerCase()}</span></div><h1>Uma nova amiga letra!</h1>{next && <button className="btn wide" onClick={() => { setPick(next); setEnd(null); }}>Conhecer a letra {next} <ArrowRight aria-hidden /></button>}<button className="soft wide" onClick={() => setEnd(null)}>Escolher outra letra</button><button className="soft wide" onClick={onExit}>Voltar ao início</button></main>;
  return <main className="page"><button className="back" onClick={onExit}><ArrowLeft aria-hidden /> Início</button><div className="ask"><Luma face /><div className="bubble"><b>Aprender comigo</b><Listen parts={[L.learnPick]} label="Ouvir" big /></div></div>
    {next && <button className="btn wide" onClick={() => setPick(next)}>Letra de hoje: {next} <ArrowRight aria-hidden /></button>}
    <div className="alphabet">{letters.map((l) => { const s = status(st.stats[`L:${l.ch}`]); return <button key={l.ch} className={`${l.vowel ? 'vowel' : ''} ${st.learnedWith.includes(l.ch) ? 'met' : ''} ${l.ch === next ? 'next' : ''}`} onClick={() => setPick(l.ch)} aria-label={`Letra ${l.ch}${st.learnedWith.includes(l.ch) ? ', já conhecida' : ''}`}><b>{l.ch}</b>{(s === 'dominada' || st.learnedWith.includes(l.ch)) && <i aria-hidden>★</i>}</button>; })}</div></main>;
}
