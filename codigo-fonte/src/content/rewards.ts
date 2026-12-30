import type { AppState, Day } from '../engine/types.ts';
import { worldDone } from '../engine/mastery.ts';
import { worldPhases } from './worlds.ts';
export type Trophy = { id: string; emoji: string; title: string; desc: string; friend: string; friendName: string; test: (s: AppState) => boolean };
const world = (w: number) => (s: AppState) => worldDone(s, w) >= worldPhases(w).length;
const n = (s: AppState) => Object.values(s.stats).reduce((a, x) => a + x.n, 0);
/** Cada troféu traz um amigo que passa a acompanhar a Luma. Nada é retirado depois de conquistado. */
export const trophies: Trophy[] = [
  { id: 'inicio', emoji: '🌟', title: 'Primeira descoberta', desc: 'Termine sua primeira fase', friend: '🐞', friendName: 'Jojo', test: (s) => Object.keys(s.phases).length >= 1 },
  { id: 'luma', emoji: '🦊', title: 'Aluna da Luma', desc: 'Aprenda uma letra com a Luma', friend: '🦋', friendName: 'Lili', test: (s) => s.learnedWith.length >= 1 },
  { id: 'vogais', emoji: '🔤', title: 'As cinco vogais', desc: 'Conheça A, E, I, O e U com a Luma', friend: '🐤', friendName: 'Piu', test: (s) => 'AEIOU'.split('').every((v) => s.learnedWith.includes(v)) },
  { id: 'livro', emoji: '📖', title: 'Primeira história', desc: 'Leia uma história até o fim', friend: '🐿️', friendName: 'Noz', test: (s) => s.storiesRead.length >= 1 },
  { id: 'cem', emoji: '💯', title: 'Cem desafios', desc: 'Responda a 100 desafios', friend: '🐢', friendName: 'Tuca', test: (s) => n(s) >= 100 },
  { id: 'sons', emoji: '🔔', title: 'Reino dos Sons', desc: 'Complete o mundo 1', friend: '🦜', friendName: 'Lóri', test: world(1) },
  { id: 'letras', emoji: '🏝️', title: 'Ilha das Letras', desc: 'Complete o mundo 2', friend: '🐬', friendName: 'Zig', test: world(2) },
  { id: 'silabas', emoji: '🧩', title: 'Fábrica das Sílabas', desc: 'Complete o mundo 3', friend: '🤖', friendName: 'Bip', test: world(3) },
  { id: 'palavras', emoji: '🏡', title: 'Cidade das Palavras', desc: 'Complete o mundo 4', friend: '🐱', friendName: 'Mimi', test: world(4) },
  { id: 'escrita', emoji: '✏️', title: 'Escola da Escrita', desc: 'Complete o mundo 5', friend: '🐼', friendName: 'Bambu', test: world(5) },
  { id: 'frases', emoji: '🌳', title: 'Floresta das Frases', desc: 'Complete o mundo 6', friend: '🦉', friendName: 'Sábia', test: world(6) },
  { id: 'historias', emoji: '📚', title: 'Dez histórias', desc: 'Leia 10 histórias', friend: '🐉', friendName: 'Bento', test: (s) => s.storiesRead.length >= 10 },
  { id: 'autora', emoji: '🪄', title: 'Criar uma história', desc: 'Invente a sua própria história', friend: '🧚', friendName: 'Flor', test: (s) => s.myStories.length >= 1 },
  { id: 'jornada', emoji: '🏆', title: 'Pequeno Leitor', desc: 'Complete a jornada', friend: '🦄', friendName: 'Íris', test: world(8) },
];
export type Mission = { id: string; icon: string; text: string; done: (d: Day) => boolean };
export function missions(date: string): Mission[] {
  const k = [...date].reduce((a, c) => a + c.charCodeAt(0), 0) % 2;
  return [
    { id: 'phase', icon: '🗺️', text: 'Fazer uma fase', done: (d) => d.phases.length > 0 },
    { id: 'learn', icon: '🦊', text: 'Aprender com a Luma', done: (d) => d.learned.length > 0 },
    k ? { id: 'story', icon: '📖', text: 'Ouvir uma história', done: (d) => d.stories.length > 0 } : { id: 'game', icon: '🎲', text: 'Brincar de um jogo', done: (d) => d.games > 0 },
  ];
}
