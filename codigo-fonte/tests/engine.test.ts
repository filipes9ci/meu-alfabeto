import test from 'node:test'; import assert from 'node:assert/strict';
import { phases, closure, patternsFor, readable, phaseMap } from '../src/content/worlds.ts';
import { wordMap, words, rhymes, confusable } from '../src/content/words.ts';
import { letters } from '../src/content/letters.ts';
import { sentences, textPatterns } from '../src/content/sentences.ts';
import { stories } from '../src/content/stories.ts';
import { buildSession, reviewQuestion, phaseCtx, placementQuestions, placementResult, sameSound } from '../src/engine/generator.ts';
import { status, struggling, record } from '../src/engine/mastery.ts';
import { fresh } from '../src/storage/defaults.ts';
import type { Question } from '../src/engine/types.ts';

test('banco mínimo de conteúdo', () => {
  assert.equal(letters.length, 26); assert.ok(words.length >= 200); assert.ok(sentences.length >= 48); assert.equal(stories.length, 20);
  assert.equal(new Set(words.map((w) => w.emoji)).size, words.length, 'figuras repetidas');
  for (const l of letters) for (const w of l.learn) assert.ok(wordMap.has(w), w);
  for (const g of rhymes) for (const w of g) assert.ok(wordMap.has(w), w);
});
test('pré-requisitos existem, sem ciclos', () => { for (const p of phases) { for (const r of p.requires) assert.ok(phaseMap.has(r)); assert.ok(!p.requires.some((r) => closure(r).has(p.id)), p.id); } });
const check = (q: Question, known: Set<string>, where: string) => {
  const rd = (t: string) => assert.ok(readable(textPatterns(t), known), `${where} ${q.kind}: "${t}" usa padrão não ensinado`);
  if (q.type === 'choice') {
    assert.equal(q.options.filter((o) => o.id === q.answer).length, 1, `${where} ${q.kind} resposta única`);
    assert.equal(new Set(q.options.map((o) => o.id)).size, q.options.length, `${q.kind} opções repetidas`);
    assert.ok(q.options.length >= 2, `${where} ${q.kind} poucas opções ${JSON.stringify(q)}`);
    if (/palavra-figura|figura-palavra|frase-figura|frase-pergunta/.test(q.kind)) { if (q.show?.text) rd(q.show.text); q.options.forEach((o) => o.label && rd(o.label)); }
    if (q.options.every((o) => o.emoji && wordMap.has(o.id))) for (const a of q.options) for (const b of q.options) assert.ok(!confusable(a.id, b.id), `${a.id}/${b.id}`);
    if (q.kind === 'silaba-ouvir') for (const o of q.options) assert.ok(o.id === q.answer || !sameSound(o.id, q.answer));
    if (q.kind === 'som-inicial' || q.kind === 'letra-figura') { const s = wordMap.get(q.answer)!.sound; assert.equal(q.options.filter((o) => wordMap.get(o.id)!.sound === s).length, 1); }
  }
  if (q.type === 'build') {
    const t = [...q.tiles]; q.slots.forEach((s, i) => { if (q.given?.[i] != null) return; const j = t.indexOf(s); assert.ok(j >= 0, `${q.kind} peça ausente ${s}`); t.splice(j, 1); });
    if (q.kind !== 'silaba-montar') rd(q.full);
  }
  if (q.type === 'memory') assert.ok(q.cards.length >= 4 && q.cards.length % 2 === 0);
  if (q.type === 'bingo') { assert.ok(q.grid.length >= 6 || q.grid.length === new Set(q.grid).size); q.calls.forEach((c) => assert.ok(q.grid.includes(c))); }
};
test('todas as fases geram sessões válidas e compatíveis com a etapa', () => {
  let n = 0;
  for (const p of phases) { if (p.special) continue; const known = patternsFor(closure(p.id));
    for (let i = 0; i < 60; i++) for (const o of [2, 3, 4] as const) { const s = buildSession(p, o, ['L:A', 'P:rima', 'S:ma', 'W:mala']); assert.ok(s.length >= Math.min(p.size, p.trace?.length ?? 99) - 1, `${p.id} só ${s.length}`); s.forEach((q) => { check(q, known, p.id); n++; }); } }
  assert.ok(n > 50000); console.log('perguntas conferidas:', n);
});
test('revisão muda o formato do exercício', () => { const c = phaseCtx(phaseMap.get('4-5')!, 3); for (let i = 0; i < 50; i++) { const q = reviewQuestion('L:B', c, 'achar-letra')!; assert.notEqual(q.kind, 'achar-letra'); assert.ok(q.keys.includes('L:B')); } });
test('domínio exige evidências variadas; erro isolado não é dificuldade', () => {
  let s = fresh(); s = record(s, ['L:M'], false, 'a'); assert.ok(!struggling(s.stats['L:M'])); s = record(s, ['L:M'], false, 'a'); assert.ok(struggling(s.stats['L:M']));
  let d = fresh(); for (let i = 0; i < 6; i++) d = record(d, ['L:A'], true, 'x'); assert.equal(status(d.stats['L:A']), 'consolidando'); d = record(d, ['L:A'], true, 'y'); assert.equal(status(d.stats['L:A']), 'dominada');
});
test('descoberta inicial', () => { for (let i = 0; i < 100; i++) assert.equal(placementQuestions().filter(Boolean).length, 12); assert.deepEqual(placementResult(Array(12).fill(false)), []); for (const id of placementResult(Array(12).fill(true))) assert.ok(phaseMap.has(id)); });
