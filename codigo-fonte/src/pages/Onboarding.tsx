import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { L } from '../content/lines.ts';
import { placementQuestions, placementResult } from '../engine/generator.ts';
import { record } from '../engine/mastery.ts';
import { phaseMap } from '../content/worlds.ts';
import { hush, say } from '../audio/player.ts';
import { update, useStore } from '../storage/store.ts';
import { Listen, Luma, Scene, worldOf } from '../components/ui.tsx';
import { QuestionView, type Mood } from '../games/Questions.tsx';
/** Descoberta inicial: 12 brincadeiras. Para com carinho após três dificuldades seguidas. */
export function Placement({ onEnd }: { onEnd: () => void }) {
  const qs = useMemo(placementQuestions, []), [i, setI] = useState(0), [mood, setMood] = useState<Mood>(''), ok = useRef<boolean[]>([]), row = useRef(0), q = qs[i];
  useEffect(() => { setMood(''); if (q) void say(q.say, { auto: true }); return hush; }, [i]); // eslint-disable-line
  const end = () => { const r = ok.current.concat(Array(12 - ok.current.length).fill(false)), ids = placementResult(r); update((s) => ({ ...s, placement: [...new Set([...s.placement, ...ids])] })); void say([L.placeEnd], { auto: true }); onEnd(); };
  return <main className="play" style={{ '--tint': '#E3F1FC' } as React.CSSProperties}><header className="play-top"><div className="bar"><i style={{ width: `${(i / qs.length) * 100}%` }} /></div><button className="soft" onClick={end}>Parar</button></header><div className="ask"><Luma face mood={mood} /><div className="bubble"><b>{q.title}</b><Listen parts={q.say} label="Ouvir a instrução" big /></div></div>
    <QuestionView key={q.id} q={q} mood={setMood} onDone={(good) => { ok.current.push(good); row.current = good ? 0 : row.current + 1; update((s) => record(s, q.keys, good, q.kind)); if (row.current >= 3 || i + 1 >= qs.length) end(); else setI(i + 1); }} /></main>;
}
export function Onboarding() {
  const st = useStore(), [step, setStep] = useState(0), nm = st.settings.name; const set = (p: Partial<typeof st.settings>) => update((s) => ({ ...s, settings: { ...s.settings, ...p } }));
  useEffect(() => { if (step === 1) void say([L.welcome, L.welcome2], { auto: true }); if (step === 3) void say([L.place], { auto: true }); if (step !== 4) return hush; }, [step]);
  const finish = () => update((s) => ({ ...s, onboarded: true }));
  if (step === 4) return <Placement onEnd={() => setStep(5)} />;
  const start = phaseMap.get(['4-3', '3-2', '2-5', '2-2', '1-2'].find((x) => st.placement.includes(x)) ?? '1-1')!;
  return <main className="onboard"><Scene world={worldOf(1)} earned={step ? 6 : 3}><Luma mood={step === 5 ? 'happy' : ''} /></Scene><div className="sheet">
    {step === 0 && <><h1>Mundo Mágico da Leitura</h1><p>Toda letra guarda uma descoberta.</p><button className="btn wide" onClick={() => setStep(1)}>Entrar <ArrowRight aria-hidden /></button><small>Ligue o som do iPhone para ouvir a Luma.</small></>}
    {step === 1 && <><h1>Oi! Eu sou a Luma.</h1><p>Sou uma raposinha exploradora e vou com você em cada descoberta.</p><button className="btn wide" onClick={() => setStep(2)}>Oi, Luma! <ArrowRight aria-hidden /></button><Listen parts={[L.welcome, L.welcome2]} label="Ouvir de novo" big /></>}
    {step === 2 && <><h1>Para a família</h1><label htmlFor="nome">Como vamos chamar a criança? Use só um apelido.</label><input id="nome" value={nm} maxLength={14} autoComplete="off" placeholder="Apelido" onChange={(e) => set({ name: e.target.value })} /><div className="seg" role="group" aria-label="Tratamento">{([['a', 'Exploradora'], ['o', 'Explorador']] as const).map(([g, t]) => <button key={g} aria-pressed={st.settings.gender === g} onClick={() => set({ gender: g })}>{t}</button>)}</div><p className="fine">Tudo fica guardado só neste aparelho. Sem cadastro, anúncios ou rastreadores.</p><button className="btn wide" onClick={() => setStep(3)}>Continuar <ArrowRight aria-hidden /></button></>}
    {step === 3 && <><h1>Quer brincar para eu te conhecer?</h1><p>São até 12 brincadeiras curtas que ajudam a achar o melhor ponto de partida. Não é prova, e dá para pular.</p><button className="btn wide" onClick={() => setStep(4)}>Vamos brincar! <ArrowRight aria-hidden /></button><button className="soft wide" onClick={finish}>Começar do início</button></>}
    {step === 5 && <><h1>{nm ? `Que legal, ${nm}!` : 'Que legal!'}</h1><p>Sua aventura continua a partir de <b>{start.title}</b>, em {worldOf(start.world).title}.</p><button className="btn wide" onClick={finish}>Começar a aventura <ArrowRight aria-hidden /></button></>}
  </div></main>;
}
