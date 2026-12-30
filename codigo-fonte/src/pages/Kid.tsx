import { useEffect } from 'react';
import { ArrowLeft, ArrowRight, Lock, Volume2 } from 'lucide-react';
import { L } from '../content/lines.ts';
import { missions, trophies } from '../content/rewards.ts';
import { phaseMap, worldPhases, worlds, type Phase } from '../content/worlds.ts';
import { isOpen, isPassed, nextPhase, today, worldDone, worldOpen } from '../engine/mastery.ts';
import { gameReady, games, type Game } from '../engine/generator.ts';
import { stories } from '../content/stories.ts';
import { hush, say } from '../audio/player.ts';
import { fx } from '../audio/sfx.ts';
import { dayOf, update, useStore } from '../storage/store.ts';
import { Dialog, Listen, Luma, Scene, Stars, worldOf } from '../components/ui.tsx';
import { useState } from 'react';
export const starsOf = (best: number) => (best >= .9 ? 3 : best >= .7 ? 2 : 1);
export function Home({ go, parents }: { go: { phase: (p: Phase) => void; learn: () => void; tab: (t: 'worlds' | 'games' | 'books' | 'awards') => void; draw: () => void }; parents: () => void }) {
  const st = useStore(), p = nextPhase(st), w = worldOf(p.world), d = dayOf(st), ms = missions(today()), all = ms.every((m) => m.done(d)), tired = d.seconds > 1500, nm = st.settings.name;
  const again = !!st.phases[p.id], hello = tired ? L.rest : L.hello;
  return <section className="home"><Scene world={w} earned={worldDone(st, w.id)} className="hero">
    <header className="top"><span className="count dark">★ {st.stars}</span><button className="family" onClick={parents}><Lock aria-hidden /> Família</button></header>
    <button className="hero-talk" onClick={() => void say([hello])}><b>{nm ? `Oi, ${nm}!` : 'Oi!'}</b><span>{tired ? 'Que tal descansar os olhos e brincar lá fora?' : 'Vamos para a aventura de hoje?'}</span><Volume2 aria-hidden /></button><Luma friend={st.equipped} /></Scene>
    <div className="home-body"><button className="go" onClick={() => { fx('pop'); go.phase(p); }}><span><small>{w.title}</small><b>{p.title}</b></span><i>{again ? 'Continuar' : 'Começar'} <ArrowRight aria-hidden /></i></button>
      <button className="learn-card" onClick={go.learn}><Luma face /><span><b>Aprender comigo</b><small>Conheça uma letra com a Luma</small></span><em aria-hidden>Aa</em></button>
      <div className="trio-nav"><button className="sky" onClick={() => go.tab('games')}><span aria-hidden>🎲</span><b>Jogar</b></button><button className="yellow" onClick={go.draw}><span aria-hidden>🖍️</span><b>Desenhar</b></button><button className="lilac" onClick={() => go.tab('books')}><span aria-hidden>📚</span><b>Histórias</b></button></div>
      <h2>Missões de hoje</h2><ul className="missions">{ms.map((m) => <li key={m.id} className={m.done(d) ? 'done' : ''}><span aria-hidden>{m.done(d) ? '⭐' : m.icon}</span><b>{m.text}</b>{m.done(d) && <small>Feita!</small>}</li>)}</ul>{all && <p className="cheer">Todas as missões de hoje! Você ganhou 5 estrelas.</p>}</div></section>;
}
export function Worlds({ open }: { open: (id: number) => void }) {
  const st = useStore(), cur = nextPhase(st).world;
  return <section className="map"><h1>Mapa da aventura</h1>{worlds.map((w) => { const o = worldOpen(st, w.id), n = worldDone(st, w.id), t = worldPhases(w.id).length;
    return <button key={w.id} className={`world ${o ? '' : 'closed'}`} onClick={() => { if (o) { fx('pop'); open(w.id); } else { fx('no'); void say([L.locked]); } }} aria-label={`Mundo ${w.id}, ${w.title}. ${o ? `${n} de ${t} fases` : 'Ainda fechado'}`}><Scene world={w} earned={o ? n : 0}>{w.id === cur && <Luma />}<span className="world-tag"><i aria-hidden>{o ? w.icon : '🔒'}</i><span><b>{w.title}</b><small>{o ? `${n} de ${t} fases` : w.subtitle}</small></span></span></Scene></button>; })}</section>;
}
export function WorldPage({ id, back, start }: { id: number; back: () => void; start: (p: Phase) => void }) {
  const st = useStore(), w = worldOf(id), ps = worldPhases(id), next = ps.find((p) => isOpen(st, p) && !isPassed(st, p.id)), [why, setWhy] = useState<Phase | null>(null);
  useEffect(() => { void say([L.world[id]], { auto: true }); return hush; }, [id]);
  return <section className="world-page" style={{ '--ground': w.ground, '--sky': w.sky } as React.CSSProperties}><Scene world={w} earned={worldDone(st, id)} className="banner"><header className="top"><button className="round" onClick={back} aria-label="Voltar ao mapa"><ArrowLeft aria-hidden /></button></header><Luma /><div className="banner-text"><h1>{w.title}</h1><p>{w.goal}</p></div></Scene>
    <ol className="path">{ps.map((p, i) => { const o = isOpen(st, p), ok = isPassed(st, p.id), r = st.phases[p.id]; return <li key={p.id} className={i % 2 ? 'r' : 'l'}><button className={`node ${o ? '' : 'closed'} ${ok ? 'ok' : ''} ${p === next ? 'now' : ''}`} onClick={() => { if (o) start(p); else { fx('no'); void say([L.locked]); setWhy(p); } }} aria-label={`${p.title}. ${ok ? 'Concluída' : o ? 'Aberta' : 'Fechada'}`}><span className="coin" aria-hidden>{!o ? <Lock /> : ok ? w.props[i] ?? '⭐' : i + 1}</span><span><b>{p.title}</b>{r ? <Stars n={starsOf(r.best)} /> : <small>{ok ? 'Já sei!' : o ? p.goal : 'Fechada'}</small>}</span></button></li>; })}</ol>
    {why && <Dialog title="Fase fechada" onClose={() => setWhy(null)}><Luma face mood="think" /><h2>{why.title}</h2><p>Para abrir, termine antes:</p><ul className="needs">{why.requires.filter((r) => !isPassed(st, r)).map((r) => { const q = phaseMap.get(r)!; return <li key={r}><span aria-hidden>{worldOf(q.world).icon}</span><span><b>{q.title}</b><small>{worldOf(q.world).title}</small></span></li>; })}</ul><button className="btn wide" onClick={() => setWhy(null)}>Entendi</button></Dialog>}</section>;
}
export function Games({ play }: { play: (g: Game) => void }) {
  const st = useStore(); useEffect(() => { void say([L.games], { auto: true }); return hush; }, []);
  return <section className="page"><h1>Vamos brincar?</h1><p className="lead">Os jogos usam o que você já aprendeu.</p><div className="games">{games.map((g) => { const r = gameReady(g, st); return <button key={g.id} className={`game ${g.color} ${r ? '' : 'closed'}`} aria-label={`${g.title}. ${r ? g.desc : g.hint}`} onClick={() => { if (r) { fx('pop'); play(g); } else { fx('no'); void say([L.locked]); } }}><span className="emoji" aria-hidden>{r ? g.icon : '🔒'}</span><b>{g.title}</b><small>{r ? g.desc : g.hint}</small></button>; })}</div></section>;
}
export function Awards() {
  const st = useStore(), n = trophies.filter((t) => st.trophies.includes(t.id)).length; useEffect(() => { void say([L.awards], { auto: true }); return hush; }, []);
  return <section className="page"><h1>Meu baú mágico</h1><div className="chest"><Luma friend={st.equipped} mood="happy" /><div><b>{st.stars}</b><span>estrelas</span></div><div><b>{n}</b><span>troféus</span></div><div><b>{st.storiesRead.length}</b><span>histórias</span></div></div>
    <h2>Amigos da Luma</h2><p className="lead">Toque em um amigo para ele acompanhar a Luma.</p><div className="friends">{trophies.map((t) => { const has = st.trophies.includes(t.id); return <button key={t.id} disabled={!has} className={st.equipped === t.friend ? 'on' : ''} aria-pressed={st.equipped === t.friend} aria-label={has ? t.friendName : 'Amigo ainda escondido'} onClick={() => { fx('pop'); update((s) => ({ ...s, equipped: s.equipped === t.friend ? null : t.friend })); }}><span aria-hidden>{has ? t.friend : '?'}</span><small>{has ? t.friendName : '???'}</small></button>; })}</div>
    <h2>Troféus</h2><ul className="trophies">{trophies.map((t) => { const has = st.trophies.includes(t.id); return <li key={t.id} className={has ? 'has' : ''}><span aria-hidden>{has ? t.emoji : '🔒'}</span><span><b>{t.title}</b><small>{t.desc}</small></span></li>; })}</ul>
    <h2>Medalhas dos mundos</h2><div className="medals">{worlds.map((w) => { const a = worldDone(st, w.id), b = worldPhases(w.id).length; return <div key={w.id} className={a >= b ? 'has' : ''}><span className="ring" style={{ '--p': `${(a / b) * 100}%`, '--ground': w.ground } as React.CSSProperties}><i aria-hidden>{w.icon}</i></span><small>{w.title}</small><b>{a} de {b}</b></div>; })}</div>
    {st.storiesRead.length > 0 && <><h2>Certificados de leitura</h2><ul className="certs">{st.storiesRead.map((id) => { const s = stories.find((x) => x.id === id); return s && <li key={id}><span aria-hidden>📜</span> {s.title}</li>; })}</ul></>}</section>;
}
export { Listen };
