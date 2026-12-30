import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react';
import { maker, stories, type Story } from '../content/stories.ts';
import { L } from '../content/lines.ts';
import { canRead, record } from '../engine/mastery.ts';
import { shuffle } from '../engine/generator.ts';
import { hush, say } from '../audio/player.ts';
import { fx } from '../audio/sfx.ts';
import { update, useStore, withDay } from '../storage/store.ts';
import { Confetti, Listen, Luma, useCase } from '../components/ui.tsx';
import { Certificate } from './Certificate.tsx';
const word = (w: string) => w.replace(/[^\p{L}-]/gu, '').toLowerCase();
/** Texto com destaque da palavra que está sendo lida. */
function ReadAlong({ text, big, hot }: { text: string; big?: boolean; hot: number }) { const up = useCase(); return <p className={`read story-text ${big ? 'xl' : ''}`}>{text.split(' ').map((w, i) => <span key={i}><button className={hot === i ? 'hot' : ''} onClick={() => word(w) && void say([word(w)])}>{up(w)}</button> </span>)}</p>; }
function useReader() {
  const [hot, setHot] = useState(-1);
  const read = async (text: string, auto = true) => {
    const ws = text.split(' '), size = ws.map((w) => w.replace(/[^\p{L}]/gu, '').length + (/[.,!?]$/.test(w) ? 3 : 1)), sum = size.reduce((a, b) => a + b, 0); let timers: number[] = [];
    const done = await say([text], { auto, onPart: (_, ms) => { let t = 60; ws.forEach((_w, i) => { const d = t; timers.push(window.setTimeout(() => setHot(i), d)); t += ((ms - 120) * size[i]) / sum; }); } }); timers.forEach(clearTimeout); timers = []; if (done) setHot(-1); return done;
  };
  return { hot, setHot, read };
}
export function StoryReader({ story, onExit, onDone }: { story: Story; onExit: () => void; onDone: () => void }) {
  const st = useStore(), [n, setN] = useState(-1), { hot, setHot, read } = useReader(), up = useCase(), [q, setQ] = useState(-1), [out, setOut] = useState<string[]>([]), [ok, setOk] = useState(''), [cert, setCert] = useState(false); const p = story.pages[n];
  useEffect(() => { setHot(-1); if (n === -1) void say([story.title], { auto: true }); else if (p) void read(p.text); return hush; }, [n]); // eslint-disable-line
  const quiz = story.quiz[q], opts = useMemo(() => (quiz ? shuffle(quiz.options) : []), [quiz]); const tell = quiz ? [quiz.q, ...opts.map((o) => o.label)] : [];
  useEffect(() => { if (quiz) void say(q === 0 ? [L.storyQuiz, ...tell] : tell, { auto: true }); return hush; }, [q]); // eslint-disable-line
  const answer = (label: string) => {
    if (ok) return; if (label !== quiz.options[0].label) { fx('no'); setOut([...out, label]); void say([L.retry[0]], { auto: true }); return; }
    fx('yes'); setOk(label); const first = !out.length; update((s) => withDay({ ...record(s, [`H:${story.id}`], first, 'historia'), stars: s.stars + 1 }, (d) => ({ ...d, right: d.right + (first ? 1 : 0), total: d.total + 1 })));
    void say([L.yes[1]], { auto: true }); setTimeout(() => { setOk(''); setOut([]); if (q + 1 < story.quiz.length) setQ(q + 1); else { update((s) => withDay({ ...s, stars: s.stars + 3, storiesRead: [...new Set([...s.storiesRead, story.id])] }, (d) => ({ ...d, stories: [...new Set([...d.stories, story.id])] }))); fx('win'); setCert(true); void say([L.storyDone], { auto: true }); } }, 1200);
  };
  if (cert) return <main className="play reward"><Confetti /><Certificate title={story.title} cover={story.cover} date={new Date()} /><div className="parent-tip"><b>Para conversar em família</b><p>{story.talk}</p></div><button className="btn wide" onClick={onDone}>Continuar <ArrowRight aria-hidden /></button></main>;
  if (quiz) return <main className="play" style={{ '--tint': `hsl(${story.hue} 60% 94%)` } as React.CSSProperties}><header className="play-top"><button className="round" onClick={onExit} aria-label="Fechar o livro"><X aria-hidden /></button><div className="steps">{story.quiz.map((_, i) => <i key={i} className={i <= q ? 'on' : ''} />)}</div></header>
    <div className="ask"><Luma face mood={ok ? 'happy' : out.length ? 'think' : ''} /><div className="bubble"><b>{quiz.q}</b><Listen parts={tell} label="Ouvir a pergunta" big /></div></div>
    <div className="list-options">{opts.map((o) => <button key={o.label} disabled={out.includes(o.label)} className={`${ok === o.label ? 'hit' : ''} ${out.includes(o.label) ? 'gone' : ''}`} onClick={() => answer(o.label)}><span className="emoji" aria-hidden>{o.emoji}</span><span className="read">{up(o.label)}</span></button>)}</div></main>;
  return <main className="book" style={{ '--h': story.hue } as React.CSSProperties}><header className="play-top"><button className="round" onClick={onExit} aria-label="Fechar o livro"><X aria-hidden /></button><div className="steps" aria-label={`Página ${n + 1} de ${story.pages.length}`}>{story.pages.map((_, i) => <i key={i} className={i <= n ? 'on' : ''} />)}</div></header>
    <div className="book-art" key={n}><span className="emoji">{p ? p.scene : story.cover}</span></div>
    <div className="book-text">{p ? <ReadAlong text={p.text} hot={hot} /> : <><h1 className="read">{up(story.title)}</h1><p>{canRead(st, story.pages.map((x) => x.text).join(' ')) ? 'Você já consegue ler esta sozinha ou sozinho!' : 'A Luma lê e você acompanha.'}</p></>}
      <div className="foot">{n >= 0 && <button className="round" onClick={() => setN(n - 1)} aria-label="Página anterior"><ArrowLeft aria-hidden /></button>}<button className="soft" onClick={() => void (p ? read(p.text, false) : say([story.title]))}>🔊 Ouvir</button><button className="btn" onClick={() => { fx('flip'); if (n + 1 < story.pages.length) setN(n + 1); else setQ(0); }}>{n < 0 ? 'Abrir o livro' : n + 1 < story.pages.length ? 'Virar' : 'Perguntas'} <ArrowRight aria-hidden /></button></div></div></main>;
}
export function StoryMaker({ onExit, onDone }: { onExit: () => void; onDone: () => void }) {
  const steps = [['who', L.makerWho], ['where', L.makerWhere], ['what', L.makerWhat], ['end', L.makerEnd]] as const, [picks, setPicks] = useState<[string, string][]>([]), up = useCase(), { hot, read } = useReader(), [on, setOn] = useState(-1); const i = picks.length, cur = steps[i];
  useEffect(() => { void say([cur ? cur[1] : L.makerDone], { auto: true }); return hush; }, [i]); // eslint-disable-line
  const tell = async () => { for (let k = 0; k < picks.length; k++) { setOn(k); if (!(await read(picks[k][1], false))) return; } setOn(-1); };
  return <main className="play" style={{ '--tint': '#EFE9FC' } as React.CSSProperties}><header className="play-top"><button className="round" onClick={onExit} aria-label="Sair"><X aria-hidden /></button><div className="steps">{steps.map((_, k) => <i key={k} className={k < i ? 'on' : ''} />)}</div></header>
    <div className="ask"><Luma face mood={cur ? '' : 'happy'} /><div className="bubble"><b>{cur ? cur[1] : 'A sua história'}</b></div></div>
    {cur ? <div className="options n3 maker">{maker[cur[0]].map((o) => <button key={o[1]} className="tile" aria-label={o[1]} onClick={() => { fx('pop'); void say([o[1]], { auto: true }); setTimeout(() => setPicks((v) => (v.length === i ? [...v, o] : v)), 1500); }}><span className="emoji" aria-hidden>{o[0]}</span></button>)}</div>
      : <><div className="made"><p className="emoji" aria-hidden>{picks.map((p) => p[0]).join(' ')}</p>{picks.map((p, k) => <p key={k} className="read story-text">{p[1].split(' ').map((w, j) => <span key={j} className={on === k && hot === j ? 'hot' : ''}>{up(w)} </span>)}</p>)}</div>
        <button className="soft wide" onClick={tell}>🔊 Ouvir a minha história</button><button className="btn wide" onClick={() => { hush(); fx('win'); update((s) => withDay({ ...s, stars: s.stars + 3, myStories: [...s.myStories, { id: String(Date.now()), picks, date: new Date().toISOString() }].slice(-30) }, (d) => ({ ...d, stories: [...d.stories, 'criada'] }))); onDone(); }}>Guardar na biblioteca <Check aria-hidden /></button><button className="soft wide" onClick={() => setPicks([])}>Criar outra</button></>}</main>;
}
export function Library({ open, make }: { open: (s: Story) => void; make: () => void }) {
  const st = useStore(), up = useCase(), [mine, setMine] = useState<string | null>(null); useEffect(() => { void say([L.storyRead], { auto: true }); return hush; }, []);
  const reading = st.myStories.find((m) => m.id === mine);
  return <section className="page"><h1>Biblioteca mágica</h1><p className="lead">{st.storiesRead.length ? `${st.storiesRead.length} de ${stories.length} histórias lidas` : 'Vinte histórias para ouvir, ler e imaginar.'}</p>
    <button className="maker-card" onClick={make}><span aria-hidden>🪄</span><div><b>Crie a sua história</b><small>Escolha quem, onde e o que acontece</small></div><ArrowRight aria-hidden /></button>
    {([1, 2, 3] as const).map((lv) => <div key={lv}><h2>{['Primeiras leituras', 'Leituras de amigos', 'Grandes aventuras'][lv - 1]}</h2><div className="shelf">{stories.filter((s) => s.level === lv).map((s) => { const can = canRead(st, s.pages.map((p) => p.text).join(' ')); return <button key={s.id} className="cover" style={{ '--h': s.hue } as React.CSSProperties} onClick={() => open(s)}><span className="emoji" aria-hidden>{s.cover}</span><b>{up(s.title)}</b><small>{st.storiesRead.includes(s.id) ? '★ Lida' : can ? 'Já consigo ler!' : 'Ler com a Luma'}</small></button>; })}</div></div>)}
    {st.myStories.length > 0 && <><h2>Minhas histórias</h2><div className="shelf">{st.myStories.map((m) => <button key={m.id} className="cover" style={{ '--h': 290 } as React.CSSProperties} onClick={() => { setMine(m.id); void say(m.picks.map((p) => p[1])); }}><span className="emoji" aria-hidden>{m.picks.slice(0, 3).map((p) => p[0]).join('')}</span><b>{up(m.picks[0][1].replace('Era uma vez ', '').replace('.', ''))}</b><small>Criada por mim</small></button>)}</div></>}
    {reading && <div className="veil" onClick={() => { hush(); setMine(null); }}><div className="dialog" role="dialog" aria-label="Minha história"><p className="emoji">{reading.picks.map((p) => p[0]).join(' ')}</p>{reading.picks.map((p) => <p key={p[1]} className="read story-text">{up(p[1])}</p>)}<button className="btn wide" onClick={() => { hush(); setMine(null); }}>Fechar</button></div></div>}</section>;
}
