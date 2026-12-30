import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import type { Question } from '../engine/types.ts';
import { phaseCtx, reviewAllowed, reviewQuestion, saySyl, splitGraphemes, freeCtx, optionCount } from '../engine/generator.ts';
import { record } from '../engine/mastery.ts';
import type { Phase } from '../content/worlds.ts';
import { hush, say } from '../audio/player.ts';
import { fx } from '../audio/sfx.ts';
import { get, update, withDay } from '../storage/store.ts';
import { Dialog, Listen, Luma, useCase } from '../components/ui.tsx';
import { QuestionView, type Mood } from './Questions.tsx';
export type Result = { right: number; total: number };
/** Sessão: registra cada resposta e traz de volta, em outro formato, o que a criança errou. */
export function Session({ questions, phase, onEnd, onExit }: { questions: Question[]; phase?: Phase; onEnd: (r: Result) => void; onExit: () => void }) {
  const [list, setList] = useState(questions), [i, setI] = useState(0), [mood, setMood] = useState<Mood>(''), [leave, setLeave] = useState(false);
  const score = useRef<Result>({ right: 0, total: 0 }), extra = useRef(0), base = useRef(new Set(questions.map((q) => q.id))), ended = useRef(false); const q = list[i];
  useEffect(() => { setMood(''); if (q) void say(q.say, { auto: true }); return hush; }, [q?.id]); // eslint-disable-line
  const done = (ok: boolean, detail?: { key: string; ok: boolean }[]) => {
    if (ended.current) return;
    update((s) => { let n = s; if (detail) detail.forEach((d) => { n = record(n, [d.key], d.ok, q.kind); }); else n = record(n, q.keys, ok, q.kind); return withDay({ ...n, stars: n.stars + 1 }, (d) => ({ ...d, right: d.right + (ok ? 1 : 0), total: d.total + 1 })); });
    if (base.current.has(q.id)) { score.current.total++; if (ok) score.current.right++; }
    let l = list; const missed = detail ? detail.filter((d) => !d.ok).map((d) => d.key) : ok ? [] : q.keys;
    if (missed.length && extra.current < 2 && q.type !== 'trace') {
      const c = phase ? phaseCtx(phase, 2) : { ...freeCtx(get()), options: 2 as const }, k = missed.filter((x) => reviewAllowed(x, c)).pop(), r = k ? reviewQuestion(k, c, q.kind) : null;
      if (r) { extra.current++; l = [...list]; l.splice(Math.min(l.length, i + 3), 0, r); setList(l); }
    }
    fx('star'); if (i + 1 < l.length) setI(i + 1); else { ended.current = true; onEnd(score.current); }
  };
  if (!q) return null;
  return <main className="play" style={{ '--tint': tint[phase?.world ?? 2] } as React.CSSProperties}>
    <header className="play-top"><button className="round" onClick={() => { hush(); setLeave(true); }} aria-label="Sair da atividade"><X aria-hidden /></button><div className="bar" role="progressbar" aria-valuenow={i} aria-valuemax={list.length} aria-label="Progresso da atividade"><i style={{ width: `${(i / list.length) * 100}%` }} /></div><span className="count" aria-label="Estrelas">★ {get().stars}</span></header>
    <div className="ask"><Luma face mood={mood} /><div className="bubble"><b>{q.title}</b><Listen parts={q.say} label="Ouvir a instrução" big /></div></div>
    <QuestionView key={q.id} q={q} onDone={done} mood={setMood} />
    {leave && <Dialog title="Sair da atividade" onClose={() => setLeave(false)}><Luma face /><h2>Quer parar por aqui?</h2><p>Tudo o que você já descobriu fica guardado.</p><button className="btn wide" onClick={() => setLeave(false)}>Continuar brincando</button><button className="soft wide" onClick={onExit}>Sair</button></Dialog>}
  </main>;
}
export const tint: Record<number, string> = { 1: '#E4F4E7', 2: '#E3F1FC', 3: '#EFE9FC', 4: '#FFEEDF', 5: '#FFF6DA', 6: '#E6F5DD', 7: '#E9E7FB', 8: '#FFE9E4' };
/** Apresentação antes da fase: a Luma explica; nas sílabas, mostra os sons se juntando. */
export function PhaseIntro({ phase, onGo, onExit }: { phase: Phase; onGo: () => void; onExit: () => void }) {
  const up = useCase(), demos = useMemo(() => (phase.syllables ?? []).filter((_, i, a) => i % Math.ceil(a.length / 3) === 0).slice(0, 3), [phase]); const [n, setN] = useState(-1);
  useEffect(() => { void say(demos.length ? [phase.intro, '@pausa:200', ...demos.map(saySyl)] : [phase.intro], { auto: true, onPart: (i) => setN(i - 2) }); return hush; }, [phase]); // eslint-disable-line
  return <main className="play intro" style={{ '--tint': tint[phase.world] } as React.CSSProperties}><header className="play-top"><button className="round" onClick={onExit} aria-label="Voltar"><X aria-hidden /></button></header>
    <Luma mood="" /><h1>{phase.title}</h1><p className="lead">{phase.intro}</p>
    {demos.length > 0 && <div className="joins">{demos.map((s, i) => { const g = splitGraphemes(s); return <button key={s} className={n === i ? 'on' : ''} onClick={() => { setN(i); void say([saySyl(s)]); }}>{g.length > 1 && <><span className="read">{up(g[0])}</span><i>+</i><span className="read">{up(g.slice(1).join(''))}</span><i>=</i></>}<b className="read">{up(s)}</b></button>; })}</div>}
    <button className="btn wide" onClick={onGo}>Começar <ArrowRight aria-hidden /></button><Listen parts={[phase.intro]} label="Ouvir de novo" big /></main>;
}
export { optionCount };
