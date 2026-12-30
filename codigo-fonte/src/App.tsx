import { useEffect, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Gamepad2, House, Map as MapIcon, Trophy } from 'lucide-react';
import { L } from './content/lines.ts';
import { missions, trophies, type Trophy as T } from './content/rewards.ts';
import { phases, type Phase } from './content/worlds.ts';
import { stories, type Story } from './content/stories.ts';
import { buildGame, buildSession, optionCount, type Game } from './engine/generator.ts';
import { dueKeys, isOpen, isPassed, nextPhase, today } from './engine/mastery.ts';
import type { AppState, Question } from './engine/types.ts';
import { hush, preload, say, unlock } from './audio/player.ts';
import { fx } from './audio/sfx.ts';
import { dayOf, get, update, useStore, withDay } from './storage/store.ts';
import { Confetti, Dialog, Luma, Stars, worldOf, useCase } from './components/ui.tsx';
import { PhaseIntro, Session, type Result } from './games/Session.tsx';
import { Awards, Games, Home, starsOf, WorldPage, Worlds } from './pages/Kid.tsx';
import { Learn, LearnLetter } from './pages/Learn.tsx';
import { Library, StoryMaker, StoryReader } from './pages/Stories.tsx';
import { FreeDraw } from './pages/FreeDraw.tsx';
import { Certificate } from './pages/Certificate.tsx';
import { Onboarding, Placement } from './pages/Onboarding.tsx';
import { Gate, Parents } from './pages/Parents.tsx';

type Tab = 'home' | 'worlds' | 'games' | 'books' | 'awards';
type View = { at: 'tabs' } | { at: 'learn' } | { at: 'parents' } | { at: 'placement' } | { at: 'draw'; phase?: Phase } | { at: 'maker'; phase?: Phase } | { at: 'story'; story: Story; phase?: Phase } | { at: 'shelf'; phase: Phase } | { at: 'final'; phase: Phase }
  | { at: 'meet'; phase: Phase; letters: string[] } | { at: 'intro'; phase: Phase } | { at: 'play'; questions: Question[]; phase?: Phase; game?: Game } | { at: 'reward'; r: Result; phase?: Phase; game?: Game; prize?: string; opened: string[] };
const STORY_GOAL = 4;
const pass = (s: AppState, p: Phase, best: number): AppState => { const o = s.phases[p.id]; return withDay({ ...s, phases: { ...s.phases, [p.id]: { plays: (o?.plays ?? 0) + 1, best: Math.max(o?.best ?? 0, best), passed: !!o?.passed || best >= 0.7, date: new Date().toISOString() } } }, (d) => ({ ...d, phases: [...d.phases, p.id] })); };

export default function App() {
  const st = useStore(), [tab, setTab] = useState<Tab>('home'), [world, setWorld] = useState<number | null>(null), [view, setView] = useState<View>({ at: 'tabs' }), [gate, setGate] = useState(false), [news, setNews] = useState<T[]>([]), key = useRef(0);
  const tabs = () => { hush(); setView({ at: 'tabs' }); };
  useEffect(() => { document.documentElement.classList.toggle('calm', st.settings.calm); }, [st.settings.calm]);
  useEffect(() => { void preload(); addEventListener('pointerup', unlock); addEventListener('keydown', unlock); const t = setInterval(() => { if (!document.hidden && document.hasFocus() && get().onboarded && !document.querySelector('.parents')) update((s) => withDay(s, (d) => ({ ...d, seconds: d.seconds + 10 }))); }, 10000); return () => { clearInterval(t); removeEventListener('pointerup', unlock); removeEventListener('keydown', unlock); }; }, []);
  useEffect(() => { scrollTo(0, 0); }, [view, tab, world]);
  // Troféus e missões: conferidos a cada retorno à navegação, para não interromper uma atividade.
  useEffect(() => {
    if (view.at !== 'tabs' || !st.onboarded) return; const won = trophies.filter((t) => !st.trophies.includes(t.id) && t.test(st)), d = dayOf(st);
    if (won.length) { update((s) => ({ ...s, trophies: [...s.trophies, ...won.map((t) => t.id)], stars: s.stars + 5 * won.length, equipped: s.equipped ?? won[0].friend })); setNews((n) => [...n, ...won]); fx('win'); void say([L.trophy], { auto: true }); }
    if (!d.gift && missions(today()).every((m) => m.done(d))) { update((s) => withDay({ ...s, stars: s.stars + 5 }, (x) => ({ ...x, gift: true }))); if (!won.length) void say([L.missionsDone], { auto: true }); }
  }, [view, st]);

  const play = (p: Phase) => setView({ at: 'play', phase: p, questions: buildSession(p, optionCount(get()), dueKeys(get(), () => true)) });
  const start = (p: Phase) => {
    hush(); if (p.special === 'story') return setView({ at: 'shelf', phase: p }); if (p.special === 'draw') return setView({ at: 'draw', phase: p }); if (p.special === 'maker') return setView({ at: 'maker', phase: p }); if (p.special === 'certificate') return setView({ at: 'final', phase: p });
    if (p.teaches.length && p.letters && !get().phases[p.id]) return setView({ at: 'meet', phase: p, letters: p.letters }); setView({ at: 'intro', phase: p });
  };
  const finish = (r: Result, phase?: Phase, game?: Game) => {
    let prize: string | undefined, opened: string[] = [];
    if (phase) { const b = get(), was = isPassed(b, phase.id), before = new Set(phases.filter((p) => isOpen(b, p)).map((p) => p.id)); update((s) => ({ ...pass(s, phase, r.total ? r.right / r.total : 1), stars: s.stars + 3 })); const a = get(); if (!was && isPassed(a, phase.id)) { const w = worldOf(phase.world); prize = w.props[phases.filter((p) => p.world === phase.world).findIndex((p) => p.id === phase.id)]; } opened = phases.filter((p) => isOpen(a, p) && !before.has(p.id)).map((p) => p.title); }
    else update((s) => withDay({ ...s, stars: s.stars + 2 }, (d) => ({ ...d, games: d.games + 1 })));
    fx('win'); const good = !phase || r.right / r.total >= 0.7; void say([good ? L.done : L.doneMore, ...(prize ? [L.newItem] : []), ...(opened.length ? [L.doneOpen] : [])], { auto: true }); setView({ at: 'reward', r, phase, game, prize, opened });
  };
  const game = (g: Game) => { key.current++; setView({ at: 'play', game: g, questions: buildGame(g, get()) }); };

  if (!st.onboarded) return <Onboarding />;
  switch (view.at) {
    case 'learn': return <Learn onExit={tabs} />;
    case 'parents': return <Parents back={tabs} replace={() => setView({ at: 'placement' })} />;
    case 'placement': return <Placement onEnd={tabs} />;
    case 'draw': return <FreeDraw onExit={tabs} onDone={() => { hush(); if (view.phase) finish({ right: 1, total: 1 }, view.phase); else { update((s) => withDay({ ...s, stars: s.stars + 1 }, (d) => d)); fx('star'); tabs(); } }} />;
    case 'maker': return <StoryMaker onExit={tabs} onDone={() => (view.phase ? finish({ right: 1, total: 1 }, view.phase) : tabs())} />;
    case 'story': return <StoryReader key={view.story.id} story={view.story} onExit={() => (view.phase ? setView({ at: 'shelf', phase: view.phase }) : tabs())} onDone={() => { const p = view.phase; if (!p) return tabs(); const n = p.storyIds!.filter((i) => get().storiesRead.includes(i)).length; if (n >= STORY_GOAL && !get().phases[p.id]?.passed) finish({ right: 1, total: 1 }, p); else setView({ at: 'shelf', phase: p }); }} />;
    case 'shelf': return <Shelf phase={view.phase} back={tabs} open={(s) => setView({ at: 'story', story: s, phase: view.phase })} />;
    case 'final': return <Final phase={view.phase} back={tabs} />;
    case 'meet': return <LearnLetter key={view.letters[0]} letter={view.letters[0]} short label={view.letters.length > 1 ? `Conhecer o ${view.letters[1]}` : 'Começar'} onExit={tabs} onDone={() => { update((s) => withDay({ ...s, learnedWith: [...new Set([...s.learnedWith, view.letters[0]])] }, (d) => ({ ...d, learned: [...new Set([...d.learned, view.letters[0]])] }))); if (view.letters.length > 1) setView({ ...view, letters: view.letters.slice(1) }); else play(view.phase); }} />;
    case 'intro': return <PhaseIntro phase={view.phase} onGo={() => play(view.phase)} onExit={tabs} />;
    case 'play': return <Session key={view.questions[0]?.id ?? key.current} questions={view.questions} phase={view.phase} onExit={tabs} onEnd={(r) => finish(r, view.phase, view.game)} />;
    case 'reward': { const ok = !view.phase || view.r.right / view.r.total >= 0.7, nx = nextPhase(st); return <main className="play reward"><Confetti /><Luma mood="happy" friend={st.equipped} /><h1>{ok ? 'Missão cumprida!' : 'Que brincadeira boa!'}</h1>{view.phase && <Stars n={starsOf(view.r.right / view.r.total)} />}
      {view.prize && <div className="prize"><span aria-hidden>{view.prize}</span><p>Novo no cenário de <b>{worldOf(view.phase!.world).title}</b></p></div>}{view.opened.length > 0 && <p className="lead">Abriu: <b>{view.opened.slice(0, 2).join(' e ')}</b></p>}{!ok && <p className="lead">Mais uma rodada e a próxima porta se abre.</p>}
      {view.phase ? ok ? <button className="btn wide" onClick={() => start(nx)}>Próxima: {nx.title} <ArrowRight aria-hidden /></button> : <button className="btn wide" onClick={() => play(view.phase!)}>Brincar de novo <ArrowRight aria-hidden /></button> : <button className="btn wide" onClick={() => game(view.game!)}>Jogar de novo <ArrowRight aria-hidden /></button>}<button className="soft wide" onClick={tabs}>Voltar</button></main>; }
  }
  const nav = [['home', House, 'Início'], ['worlds', MapIcon, 'Mundos'], ['games', Gamepad2, 'Jogos'], ['books', BookOpen, 'Livros'], ['awards', Trophy, 'Prêmios']] as const;
  return <main className="shell">
    {tab === 'home' && <Home parents={() => setGate(true)} go={{ phase: start, learn: () => setView({ at: 'learn' }), tab: setTab, draw: () => setView({ at: 'draw' }) }} />}
    {tab === 'worlds' && (world ? <WorldPage id={world} back={() => setWorld(null)} start={start} /> : <Worlds open={setWorld} />)}
    {tab === 'games' && <Games play={game} />}{tab === 'books' && <Library open={(s) => setView({ at: 'story', story: s })} make={() => setView({ at: 'maker' })} />}{tab === 'awards' && <Awards />}
    <nav className="nav" aria-label="Principal">{nav.map(([id, I, t]) => <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => { fx('pop'); hush(); setTab(id); setWorld(null); }}><I aria-hidden /><span>{t}</span></button>)}</nav>
    {gate && <Gate onClose={() => setGate(false)} onOk={() => { setGate(false); setView({ at: 'parents' }); }} />}
    {news[0] && !gate && <Dialog title="Novo troféu" onClose={() => setNews(news.slice(1))}><Confetti /><p className="big-emoji" aria-hidden>{news[0].emoji}</p><h2>{news[0].title}</h2><p><span aria-hidden>{news[0].friend}</span> <b>{news[0].friendName}</b> agora acompanha a Luma!</p><button className="btn wide" onClick={() => setNews(news.slice(1))}>Oba!</button></Dialog>}
  </main>;
}
function Shelf({ phase, back, open }: { phase: Phase; back: () => void; open: (s: Story) => void }) {
  const st = useStore(), up = useCase(), list = phase.storyIds!.map((i) => stories.find((s) => s.id === i)!), n = list.filter((s) => st.storiesRead.includes(s.id)).length; useEffect(() => { void say([phase.intro], { auto: true }); return hush; }, []); // eslint-disable-line
  return <main className="page"><button className="back" onClick={back}>← Voltar</button><h1>{phase.title}</h1><p className="lead">{n >= STORY_GOAL ? 'Fase completa! Você pode reler quando quiser.' : `Leia ${STORY_GOAL} histórias para completar. Já foram ${n}.`}</p><div className="shelf">{list.map((s) => <button key={s.id} className="cover" style={{ '--h': s.hue } as React.CSSProperties} onClick={() => open(s)}><span className="emoji" aria-hidden>{s.cover}</span><b>{up(s.title)}</b><small>{st.storiesRead.includes(s.id) ? '★ Lida' : 'Abrir'}</small></button>)}</div></main>;
}
function Final({ phase, back }: { phase: Phase; back: () => void }) {
  useEffect(() => { update((s) => (s.phases[phase.id] ? s : pass(s, phase, 1))); fx('win'); void say([L.final], { auto: true }); return hush; }, []); // eslint-disable-line
  return <main className="play reward"><Confetti /><Certificate title="Jornada do Pequeno Leitor" cover="🏆" date={new Date()} final /><button className="btn wide" onClick={back}>Voltar</button></main>;
}
