import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, statSync } from 'node:fs';
import { phases } from '../src/content/worlds.ts'; import { buildSession, buildGame, games, placementQuestions } from '../src/engine/generator.ts'; import { L } from '../src/content/lines.ts'; import { stories } from '../src/content/stories.ts'; import { letters } from '../src/content/letters.ts'; import { fresh } from '../src/storage/defaults.ts';
const idx = JSON.parse(readFileSync(new URL('../src/audio/indice.json', import.meta.url), 'utf8')) as Record<string, [string, number, number]>;
const miss = new Set<string>(); const need = (t?: string) => { if (t && !t.startsWith('@pausa') && !(t in idx)) miss.add(t); };
test('toda fala tem áudio incluído no app', () => {
  const flat = (x: unknown): string[] => typeof x === 'string' ? [x] : Object.values(x as object).flatMap(flat); flat(L).forEach(need); letters.forEach((l) => { need(l.name); need(l.tip); l.learn.forEach(need); if (l.sound !== 'h') need(`@ph:${l.sound}`); });
  stories.forEach((s) => { need(s.title); s.pages.forEach((p) => need(p.text)); s.quiz.forEach((q) => { need(q.q); q.options.forEach((o) => need(o.label)); }); });
  const all = fresh(); all.placement = phases.map((p) => p.id);
  const qs = [...Array(40)].flatMap(() => [...phases.filter((p) => !p.special).flatMap((p) => buildSession(p, 4, [])), ...games.flatMap((g) => buildGame(g, all)), ...placementQuestions()]);
  for (const q of qs) { q.say.forEach(need); if ('sound' in q) q.sound?.forEach(need); if (q.type === 'choice') q.options.forEach((o) => o.say?.forEach(need)); if (q.type === 'build') { q.sayFull.forEach(need); if (q.joiner === 'silaba') q.tiles.forEach((t) => need(`@sy:${t.toLowerCase()}`)); } if (q.type === 'memory') q.cards.forEach((c) => c.say.forEach(need)); if (q.type === 'trace') q.sayAfter.forEach(need); }
  assert.deepEqual([...miss], []);
});
test('índice aponta para dentro dos pacotes', () => { for (const [g, p, n] of Object.values(idx)) { assert.ok(n > 200); assert.ok(p + n <= statSync(new URL(`../public/voz/${g}.mp3`, import.meta.url)).size); } });
