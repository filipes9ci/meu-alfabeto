/** Reúne tudo o que o app fala e grava tools/falas.json, usado por gerar-voz.py. */
import { writeFileSync } from 'node:fs';
import { L } from '../src/content/lines.ts'; import { letters } from '../src/content/letters.ts'; import { words } from '../src/content/words.ts';
import { sentences, punctuation } from '../src/content/sentences.ts'; import { stories, maker } from '../src/content/stories.ts'; import { phases } from '../src/content/worlds.ts';
import { COPY_SAY, buildSession } from '../src/engine/generator.ts';
const out: Record<string, Set<string>> = { base: new Set(), palavras: new Set(), frases: new Set(), historias: new Set() };
const flat = (x: unknown): string[] => typeof x === 'string' ? [x] : Object.values(x as object).flatMap(flat);
flat(L).forEach((t) => out.base.add(t));
letters.forEach((l) => { out.base.add(l.name); if (l.sound !== 'h') out.base.add(`@ph:${l.sound}`); out.base.add(l.tip); });
phases.forEach((p) => { out.base.add(p.intro); p.syllables?.forEach((s) => out.base.add(`@sy:${s}`)); p.trace?.forEach((t) => { if (p.kinds[0] === 'copiar' && t.length === 2) out.base.add(`@sy:${t.toLowerCase()}`); }); });
['ma', 'pa', 'la', 'to', 'so', 'vi'].forEach((s) => out.base.add(`@sy:${s}`)); Object.values(COPY_SAY).forEach((t) => out.base.add(t));
words.forEach((w) => { w.syllables.forEach((s) => out.base.add(`@sy:${s.toLowerCase()}`)); out.palavras.add(w.text); if (w.count > 1) out.palavras.add(`@split:${w.text}`); });
sentences.forEach((s) => { out.frases.add(s.text); out.frases.add(s.q); }); punctuation.forEach((s) => out.frases.add(s.text));
stories.forEach((s) => { out.historias.add(s.title); s.pages.forEach((p) => out.historias.add(p.text)); s.quiz.forEach((q) => { out.historias.add(q.q); q.options.forEach((o) => out.historias.add(o.label)); }); }); flat(maker).filter((t) => t.length > 8).forEach((t) => out.historias.add(t));
const has = (t: string) => Object.values(out).some((s) => s.has(t));
// instruções dos exercícios: colhidas das próprias sessões
for (let i = 0; i < 40; i++) for (const p of phases) if (!p.special) for (const q of buildSession(p, 3, [])) [...q.say, ...('sound' in q && q.sound || []), ...('sayFull' in q && q.sayFull || []), ...('options' in q ? q.options.flatMap((o) => o.say ?? []) : [])].forEach((t) => { if (!has(t)) out.base.add(t); });
writeFileSync(new URL('./falas.json', import.meta.url), JSON.stringify(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, [...v]])), null, 1));
console.log(Object.entries(out).map(([k, v]) => `${k}: ${v.size}`).join('  '));
