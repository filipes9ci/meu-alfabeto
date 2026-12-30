import type { Key, Opt, Question } from './types.ts';
import { letterMap, letters as allLetters, lookalikes, vowels } from '../content/letters.ts';
import { confusable, rhymes, W, wordMap, words, type Word } from '../content/words.ts';
import { closure, patternsFor, phaseMap, phases, readable, readableSentences, readableWords, type Kind, type Phase } from '../content/worlds.ts';
import { punctuation, sentences } from '../content/sentences.ts';

export const rand = (n: number) => Math.floor(Math.random() * n);
export const pick = <T,>(a: readonly T[]): T => a[rand(a.length)];
export const shuffle = <T,>(a: readonly T[]): T[] => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = rand(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const uniq = <T,>(a: T[]) => [...new Set(a)];
let seq = 0;
const id = () => `q${++seq}`;

/** Contexto: o que esta criança já pode ver e o que pertence à fase. */
export type Ctx = { known: Set<string>; letters: string[]; syllables: string[]; trace: string[]; fresh?: Set<string>; options: 2 | 3 | 4; oral?: boolean };
export const nameOf = (l: string) => letterMap.get(l)!.name;
export const soundOf = (l: string) => `@ph:${letterMap.get(l)!.sound}`;
export const sayWord = (w: Word) => w.text;
export const saySyl = (s: string) => `@sy:${s}`;
const pic = (w: Word): Opt => ({ id: w.text, emoji: w.emoji, say: [sayWord(w)] });
const picWord = (w: Word): Opt => ({ id: w.text, label: w.text });

/** Escolhe palavras que não se confundem com a resposta nem entre si. */
function others(ans: Word, n: number, pool: Word[], ok: (w: Word) => boolean = () => true): Word[] {
  const out: Word[] = [];
  const src = pool.filter((w) => w.text !== ans.text && ok(w));
  const wide = words.filter((w) => w.text !== ans.text && ok(w) && w.level < 3);
  for (const w of [...shuffle(src), ...shuffle(wide)]) {
    if (out.length >= n) break;
    if ([ans, ...out].some((x) => x.text === w.text || confusable(x.text, w.text))) continue;
    out.push(w);
  }
  return out;
}
const easy = words.filter((w) => w.count <= 3 && !'WKY'.includes(w.initial) && !/^(ovo|noite|quatro|zero|zangado|taco)$/.test(w.text));
/** Palavras cujo som inicial é inequívoco: exclui H mudo, "es-" (soa "is") e vogais nasais. */
const clearStart = easy.filter((w) => !/^(h|es|en|in|an|ân|on|ím|qu|ou|ch|lh)/.test(w.text) && !/^[eo]/.test(w.text) || ['elefante', 'óculos', 'olho', 'ovelha', 'orelha'].includes(w.text));
const wordsOfLetter = (l: string) => { const c = clearStart.filter((w) => w.initial === l && (l !== 'C' || w.sound === 'k') && (l !== 'G' || w.sound === 'g')); return c.length ? c : letterMap.get(l)!.learn.map(W); };

const ok3 = (c: Ctx) => c.options - 1;
type Gen = (c: Ctx, target?: string) => Question | null;
const letterPool = (c: Ctx) => { const k = allLetters.map((l) => l.ch).filter((l) => c.known.has(l) || c.letters.includes(l)); return k.length >= 3 ? k : uniq([...k, 'A', 'I', 'O']); };
function letterOthers(c: Ctx, l: string, n: number, bySound = false) {
  const pool = shuffle(letterPool(c).filter((x) => x !== l && (!bySound || letterMap.get(x)!.sound !== letterMap.get(l)!.sound) && !(bySound && x === 'H')));
  const look = c.options === 4 ? pool.filter((x) => lookalikes[l]?.includes(x)) : pool.filter((x) => !lookalikes[l]?.includes(x));
  return uniq([...look, ...pool]).slice(0, n);
}
const letterOpt = (l: string): Opt => ({ id: l, label: l, say: [nameOf(l)] });
const sylPool = (c: Ctx) => c.syllables.length ? c.syllables : ['ma', 'la', 'pa'];

const gens: Record<Kind, Gen> = {
  'ouvir-figura': (c, t) => {
    const w = t ? W(t) : pick(easy), o = others(w, ok3(c), easy);
    return { id: id(), type: 'choice', kind: 'ouvir-figura', title: 'Onde está?', say: ['Encontre a figura.', sayWord(w)], options: shuffle([w, ...o]).map(pic), answer: w.text, keys: ['P:escuta'], sound: [sayWord(w)] };
  },
  rima: (c) => {
    const g = pick(rhymes), [a, b] = shuffle(g).map(W), o = others(b, ok3(c), easy, (w) => !g.includes(w.text) && !confusable(w.text, a.text) && a.text !== w.text && w.text.slice(-2) !== b.text.slice(-2));
    return { id: id(), type: 'choice', kind: 'rima', title: 'Quem rima?', say: ['O que rima com', sayWord(a)], show: { emoji: a.emoji }, options: shuffle([b, ...o]).map(pic), answer: b.text, keys: ['P:rima'], sound: [sayWord(a)] };
  },
  'som-inicial': (c, t) => {
    const w = t ? pick(wordsOfLetter(t)) : pick(clearStart.filter((x) => 'aiufmsvlnpbtdjgk'.includes(x.sound)));
    const o = others(w, ok3(c), clearStart, (x) => x.sound !== w.sound && !(('eiy'.includes(x.sound) && 'eiy'.includes(w.sound)) || ('ou'.includes(x.sound) && 'ou'.includes(w.sound))));
    const b = shuffle(clearStart.filter((x) => x.sound === w.sound && x.text !== w.text && !confusable(x.text, w.text) && !o.some((y) => confusable(y.text, x.text))))[0];
    if (!b) return null;
    return { id: id(), type: 'choice', kind: 'som-inicial', title: 'Começa igual', say: ['O que começa com o mesmo som de', sayWord(b)], show: { emoji: b.emoji }, options: shuffle([w, ...o]).map(pic), answer: w.text, keys: t ? ['P:inicial', `L:${t}`] : ['P:inicial'], sound: [sayWord(b)] };
  },
  'bater-silabas': () => {
    const w = pick(easy.concat(words.filter((x) => x.count === 4)));
    const base = w.count === 1 ? [1, 2, 3] : w.count === 4 ? [2, 3, 4] : [1, 2, 3];
    return { id: id(), type: 'choice', kind: 'bater-silabas', title: 'Quantas palmas?', say: ['Quantas palmas tem a palavra', sayWord(w)], show: { emoji: w.emoji }, options: base.map((n) => ({ id: String(n), dots: n, label: String(n) })), answer: String(w.count), keys: ['P:silabas'], sound: w.syllables.length > 1 ? [`@split:${w.text}`] : [sayWord(w)] };
  },
  'som-final': (c) => {
    const ends = new Map<string, Word[]>();
    for (const w of easy) if (w.count > 1) { const e = w.syllables[w.count - 1]; ends.set(e, [...(ends.get(e) ?? []), w]); }
    const g = pick([...ends.values()].filter((x) => x.length >= 3)), [a, b] = shuffle(g).filter((x, i, arr) => i === 0 || !confusable(arr[0].text, x.text));
    if (!b) return null;
    const e = a.syllables[a.count - 1];
    const o = others(b, ok3(c), easy, (w) => w.syllables[w.count - 1] !== e && w.text.slice(-1) !== e.slice(-1) && !confusable(w.text, a.text));
    return { id: id(), type: 'choice', kind: 'som-final', title: 'Termina igual', say: ['O que termina com o mesmo som de', sayWord(a)], show: { emoji: a.emoji }, options: shuffle([b, ...o]).map(pic), answer: b.text, keys: ['P:final'], sound: [sayWord(a)] };
  },
  'juntar-sons': (c) => {
    const w = pick(easy.filter((x) => x.count > 1)), o = others(w, ok3(c), easy);
    return { id: id(), type: 'choice', kind: 'juntar-sons', title: 'Que palavra é?', say: ['Junte os pedacinhos. Que palavra é?', `@split:${w.text}`], options: shuffle([w, ...o]).map((x) => ({ ...pic(x), say: undefined })), answer: w.text, keys: ['P:juntar'], sound: [`@split:${w.text}`] };
  },
  'achar-letra': (c, t) => {
    const l = t ?? pick(c.letters);
    return { id: id(), type: 'choice', kind: 'achar-letra', title: 'Ache a letra', say: ['Toque na letra', nameOf(l)], options: shuffle([l, ...letterOthers(c, l, ok3(c))]).map((x) => ({ id: x, label: x })), answer: l, keys: [`L:${l}`], sound: [nameOf(l)] };
  },
  'som-letra': (c, t) => {
    const l = t ?? pick(c.letters); if (l === 'H') return gens['achar-letra'](c, l);
    return { id: id(), type: 'choice', kind: 'som-letra', title: 'Que som é esse?', say: ['Que letra faz este som?', soundOf(l)], options: shuffle([l, ...letterOthers(c, l, ok3(c), true)]).map((x) => ({ id: x, label: x })), answer: l, keys: [`L:${l}`], sound: [soundOf(l)] };
  },
  'letra-figura': (c, t) => {
    const l = t ?? pick(c.letters), w = pick(wordsOfLetter(l));
    const o = others(w, ok3(c), clearStart, (x) => x.initial !== l && x.sound !== w.sound);
    return { id: id(), type: 'choice', kind: 'letra-figura', title: 'Começa com…', say: ['Qual figura começa com a letra', nameOf(l)], show: { text: l, big: true }, options: shuffle([w, ...o]).map(pic), answer: w.text, keys: [`L:${l}`], sound: l === 'H' ? [nameOf(l)] : [nameOf(l), soundOf(l)] };
  },
  'cacar-letra': (c, t) => {
    const l = t ?? pick(c.letters), n = 3 + rand(2), o = letterOthers(c, l, 5);
    return { id: id(), type: 'hunt', kind: 'cacar-letra', title: 'Caça-letras', say: ['Encontre todas as letras', nameOf(l)], target: l, grid: shuffle([...Array(n).fill(l), ...Array.from({ length: 12 - n }, () => pick(o))]), keys: [`L:${l}`] };
  },
  'memoria-letra': (c, t) => {
    const lower = c.known.has('W');
    const ls = uniq([...(t ? [t] : []), ...shuffle(c.letters), ...shuffle(letterPool(c))]).slice(0, 3);
    return { id: id(), type: 'memory', kind: 'memoria-letra', title: 'Jogo da memória', say: [lower ? 'Encontre a letra grande e a letra pequena.' : 'Encontre a letra e a figura que começa com ela.'], keys: ls.map((l) => `L:${l}`), lower,
      cards: shuffle(ls.flatMap((l) => { const w = wordsOfLetter(l)[0]; return [{ id: l + '1', pair: l, label: l, say: [nameOf(l)] }, lower ? { id: l + '2', pair: l, label: l.toLowerCase(), say: [nameOf(l)] } : { id: l + '2', pair: l, emoji: w.emoji, say: [sayWord(w)] }]; })) };
  },
  bingo: (c) => {
    const pool = letterPool(c); if (pool.length < 5) return null;
    const grid = shuffle(uniq([...shuffle(c.letters), ...shuffle(pool)]).slice(0, Math.min(9, pool.length - (pool.length % 3)) >= 6 ? Math.min(9, pool.length - (pool.length % 3)) : 6)).filter(Boolean);
    const calls = uniq([...shuffle(c.letters.filter((l) => grid.includes(l))), ...shuffle(grid)]).slice(0, 4);
    return { id: id(), type: 'bingo', kind: 'bingo', title: 'Bingo das letras', say: ['Bingo! Marque as letras que eu falar.'], grid, calls, keys: [] };
  },
  'mai-min': (c, t) => {
    const l = t ?? pick(c.letters), o = letterOthers({ ...c, options: 3 }, l, ok3(c));
    return { id: id(), type: 'choice', kind: 'mai-min', title: 'Grande e pequena', say: ['Qual é a versão pequena da letra', nameOf(l)], show: { text: l, big: true }, options: shuffle([l, ...o]).map((x) => ({ id: x, label: x.toLowerCase() })), answer: l, keys: [`L:${l}`], sound: [nameOf(l)], lower: true };
  },
  vogal: (c) => {
    const cons = letterPool(c).filter((x) => !vowels.includes(x)), v = pick(vowels), o = shuffle(cons.length >= 2 ? cons : ['M', 'L', 'P', 'S', 'T']).slice(0, ok3(c));
    return { id: id(), type: 'choice', kind: 'vogal', title: 'Cadê a vogal?', say: ['Qual destas letras é uma vogal?'], options: shuffle([v, ...o]).map((x) => ({ id: x, label: x })), answer: v, keys: ['P:vogal', `L:${v}`] };
  },
  'silaba-ouvir': (c, t) => {
    const s = t ?? pick(sylPool(c)), pool = shuffle(uniq([...sylPool(c)]).filter((x) => x !== s && !sameSound(x, s)));
    const near = pool.filter((x) => x[0] === s[0] || x.slice(-1) === s.slice(-1));
    return { id: id(), type: 'choice', kind: 'silaba-ouvir', title: 'Ache a sílaba', say: ['Toque na sílaba', saySyl(s)], options: shuffle([s, ...uniq([...near, ...pool]).slice(0, ok3(c))]).map((x) => ({ id: x, label: x })), answer: s, keys: [`S:${s}`], sound: [saySyl(s)] };
  },
  'silaba-montar': (c, t) => {
    const s = t ?? pick(sylPool(c)), slots = splitGraphemes(s); if (slots.length < 2) return gens['silaba-ouvir'](c, s);
    const extra = shuffle('AEIOUMLPTSVFNBDRCGJXZ'.split('').filter((x) => c.known.has(x) && !slots.includes(x.toLowerCase()))).slice(0, c.options - 2).map((x) => x.toLowerCase());
    return { id: id(), type: 'build', kind: 'silaba-montar', title: 'Fábrica de sílabas', say: ['Monte a sílaba', saySyl(s)], slots, tiles: mix([...slots, ...extra], slots), joiner: 'letra', full: s, sayFull: [saySyl(s)], keys: [`S:${s}`] };
  },
  'silaba-palavra': (c, t) => {
    const rd = readableWords(c.known).filter((w) => w.count > 1);
    const cand = rd.filter((w) => (t ? w.syllables[0] === t : c.syllables.includes(w.syllables[0]))); if (!cand.length) return null;
    const w = pick(cand), s = w.syllables[0], o = shuffle(sylPool(c).filter((x) => x !== s && !sameSound(x, s))).slice(0, ok3(c)); if (!o.length) return null;
    return { id: id(), type: 'choice', kind: 'silaba-palavra', title: 'Começa com qual?', say: ['Com qual sílaba começa a palavra', sayWord(w)], show: { emoji: w.emoji }, options: shuffle([s, ...o]).map((x) => ({ id: x, label: x })), answer: s, keys: [`S:${s}`], sound: [sayWord(w)] };
  },
  'memoria-silaba': (c, t) => {
    const ss = uniq([...(t ? [t] : []), ...shuffle(sylPool(c))]).filter((x, i, a) => !a.slice(0, i).some((y) => sameSound(x, y))).slice(0, 3); if (ss.length < 2) return null;
    return { id: id(), type: 'memory', kind: 'memoria-silaba', title: 'Jogo da memória', say: ['Encontre as sílabas iguais.'], keys: ss.map((s) => `S:${s}`), cards: shuffle(ss.flatMap((s) => [1, 2].map((n) => ({ id: s + n, pair: s, label: s, say: [saySyl(s)] })))) };
  },
  'palavra-figura': (c, t) => {
    const w = target(c, t); if (!w) return null;
    return { id: id(), type: 'choice', kind: 'palavra-figura', title: 'Leia e ache', say: ['Leia a palavra e toque na figura.'], show: { text: w.text }, options: shuffle([w, ...others(w, ok3(c), readableWords(c.known))]).map((x) => ({ ...pic(x), say: undefined })), answer: w.text, keys: [`W:${w.text}`] };
  },
  'figura-palavra': (c, t) => {
    const w = target(c, t); if (!w) return null;
    const pool = readableWords(c.known), near = pool.filter((x) => x.initial === w.initial || x.count === w.count);
    const o = others(w, ok3(c), near.length > 3 ? near : pool, (x) => readable(x.patterns, c.known));
    return { id: id(), type: 'choice', kind: 'figura-palavra', title: 'Qual é a palavra?', say: ['Qual destas palavras é', sayWord(w)], show: { emoji: w.emoji }, options: shuffle([w, ...o]).map(picWord), answer: w.text, keys: [`W:${w.text}`], sound: [sayWord(w)] };
  },
  'montar-silabas': (c, t) => {
    const w = target(c, t, (x) => x.count > 1); if (!w) return null;
    const extra = shuffle(uniq(readableWords(c.known).flatMap((x) => x.syllables)).filter((s) => !w.syllables.includes(s))).slice(0, c.options - 2);
    return { id: id(), type: 'build', kind: 'montar-silabas', title: 'Monte a palavra', say: ['Monte a palavra', sayWord(w)], emoji: w.emoji, slots: w.syllables, tiles: mix([...w.syllables, ...extra], w.syllables), joiner: 'silaba', full: w.text, sayFull: [sayWord(w)], keys: [`W:${w.text}`] };
  },
  'montar-letras': (c, t) => {
    const w = target(c, t, (x) => x.text.length <= 6); if (!w) return null;
    const slots = w.text.split('');
    return { id: id(), type: 'build', kind: 'montar-letras', title: 'Letras embaralhadas', say: ['Coloque as letras em ordem.', sayWord(w)], emoji: w.emoji, slots, tiles: mix(slots, slots), joiner: 'letra', full: w.text, sayFull: [sayWord(w)], keys: [`W:${w.text}`] };
  },
  completar: (c, t) => {
    const w = target(c, t, (x) => x.count > 1); if (!w) return null;
    const i = rand(w.count), s = w.syllables[i];
    const o = shuffle(uniq(readableWords(c.known).flatMap((x) => x.syllables)).filter((x) => x !== s && x.length === s.length && !sameSound(x, s) && !wordMap.has(w.syllables.map((y, j) => (j === i ? x : y)).join('')))).slice(0, ok3(c)); if (!o.length) return null;
    return { id: id(), type: 'build', kind: 'completar', title: 'Complete a palavra', say: ['Qual pedacinho está faltando?', sayWord(w)], emoji: w.emoji, slots: w.syllables, given: w.syllables.map((x, j) => (j === i ? null : x)), tiles: shuffle([s, ...o]), joiner: 'silaba', full: w.text, sayFull: [sayWord(w)], keys: [`W:${w.text}`] };
  },
  'primeira-ultima': (c, t) => {
    const w = target(c, t); if (!w) return null;
    const last = Math.random() < 0.5, raw = last ? w.text.slice(-1) : w.text[0], l = raw.normalize('NFD')[0].toUpperCase();
    const inWord = new Set(w.text.normalize('NFD').toUpperCase()); const o = shuffle(letterPool(c).filter((x) => !inWord.has(x))).slice(0, ok3(c));
    return { id: id(), type: 'choice', kind: 'primeira-ultima', title: last ? 'Última letra' : 'Primeira letra', say: [last ? 'Qual é a última letra da palavra' : 'Qual é a primeira letra da palavra', sayWord(w)], show: { emoji: w.emoji, text: w.text }, options: shuffle([l, ...o]).map(letterOpt).map((x) => ({ ...x, say: undefined })), answer: l, keys: [`W:${w.text}`, `L:${l}`], sound: [sayWord(w)] };
  },
  'memoria-palavra': (c, t) => {
    const pool = shuffle(readableWords(c.known).filter((w) => fresh(c, w))), all = [...(t ? [W(t)] : []), ...pool, ...shuffle(readableWords(c.known))], ws: Word[] = [];
    for (const w of all) if (ws.length < 3 && !ws.some((x) => x.text === w.text || confusable(x.text, w.text))) ws.push(w);
    return { id: id(), type: 'memory', kind: 'memoria-palavra', title: 'Jogo da memória', say: ['Encontre a palavra e a figura dela.'], keys: ws.map((w) => `W:${w.text}`), cards: shuffle(ws.flatMap((w) => [{ id: w.text + 1, pair: w.text, label: w.text, say: [sayWord(w)] }, { id: w.text + 2, pair: w.text, emoji: w.emoji, say: [sayWord(w)] }])) };
  },
  tracar: (c, t) => {
    const g = t ?? pick(c.trace.length ? c.trace : ['I']);
    const after = g.startsWith('~') ? [] : [nameOf(g.toUpperCase())];
    return { id: id(), type: 'trace', kind: 'tracar', title: 'Escreva comigo', say: g.startsWith('~') ? ['Siga o caminho com o dedo.'] : ['Vamos escrever a letra', nameOf(g.toUpperCase())], glyphs: g, copy: false, sayAfter: after, keys: [g.startsWith('~') ? 'T:~' : `T:${g}`] };
  },
  copiar: (c, t) => {
    const g = t ?? pick(c.trace), text = g.replace('~', ' '), low = text.toLowerCase();
    const say = COPY_SAY[text] ?? (wordMap.has(low) ? low : saySyl(low));
    return { id: id(), type: 'trace', kind: 'copiar', title: 'Escreva comigo', say: ['Vamos escrever', say], glyphs: text, copy: true, sayAfter: [say], keys: [`T:${text}`] };
  },
  'frase-figura': (c, t) => {
    const p = shuffle(readableSentences(c.known)), s = t ? sentences.find((x) => x.id === t)! : p[0]; if (!s) return null;
    const o = [...p, ...sentences].filter((x) => x.id !== s.id && x.answer !== s.answer && ![...x.scene].some((e) => e.codePointAt(0)! > 0x2000 && s.scene.includes(e) && e !== '\u200d' && e !== '\ufe0f')).slice(0, Math.min(2, ok3(c)));
    return { id: id(), type: 'choice', kind: 'frase-figura', title: 'Leia a frase', say: ['Leia a frase e toque na cena certa.'], show: { text: s.text }, options: shuffle([s, ...o]).map((x) => ({ id: x.id, emoji: x.scene })), answer: s.id, keys: [`F:${s.id}`] };
  },
  'frase-pergunta': (c, t) => {
    const s = t ? sentences.find((x) => x.id === t)! : pick(readableSentences(c.known)); if (!s) return null;
    return { id: id(), type: 'choice', kind: 'frase-pergunta', title: 'Leia e responda', say: ['Leia a frase.', s.q], show: { text: s.text }, options: shuffle([s.answer, ...s.wrong]).map((x) => ({ id: x, emoji: x })), answer: s.answer, keys: [`F:${s.id}`], sound: [s.q] };
  },
  'frase-ordem': (c, t) => {
    const s = t ? sentences.find((x) => x.id === t)! : pick(readableSentences(c.known)); if (!s) return null;
    const slots = s.text.replace(/[.!?]$/, '').split(' ');
    return { id: id(), type: 'build', kind: 'frase-ordem', title: 'Organize a frase', say: ['Coloque as palavras em ordem.', s.text], emoji: s.scene, slots, tiles: mix(slots, slots), joiner: 'palavra', full: s.text, sayFull: [s.text], keys: [`F:${s.id}`] };
  },
  pontuacao: (_c, t) => {
    const s = t ? punctuation.find((x) => x.id === t)! : pick(punctuation);
    return { id: id(), type: 'choice', kind: 'pontuacao', title: 'Qual é o sinal?', say: ['Escute a frase. Qual sinal combina?', s.text], show: { text: s.text.slice(0, -1) + ' ▢' }, options: [{ id: '.', label: '.' }, { id: '?', label: '?' }, { id: '!', label: '!' }], answer: s.mark, keys: [`Q:${s.id}`], sound: [s.text] };
  },
};
export const COPY_SAY: Record<string, string> = { 'EU LI': 'Eu li.', 'O GATO': 'O gato.', 'A LUA': 'A lua.', 'EU AMO': 'Eu amo.' };
/** ça = sa, ce = se, que = ke… não podem competir quando a pista é só o som. */
export function sameSound(a: string, b: string) {
  const n = (s: string) => s.replace(/ç|ss/g, 's').replace(/c(?=[ei])/g, 's').replace(/g(?=[ei])/g, 'j').replace(/gu(?=[ei])/g, 'g').replace(/qu/g, 'k').replace(/c(?!h)/g, 'k').replace(/ch/g, 'x').replace(/^z/, 'z');
  return n(a) === n(b);
}
export function splitGraphemes(s: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < s.length; i++) { const two = s.slice(i, i + 2); if (/^(ch|lh|nh|qu|gu(?=[ei]))/.test(s.slice(i)) && s.length > 2) { out.push(two); i++; } else out.push(s[i]); }
  return out;
}
const mix = (tiles: string[], slots: string[]) => { let t = shuffle(tiles); for (let i = 0; i < 6 && slots.every((s, j) => t[j] === s); i++) t = shuffle(tiles); return t; };
const fresh = (c: Ctx, w: Word) => !c.fresh || !c.fresh.size || w.patterns.some((p) => c.fresh!.has(p));
function target(c: Ctx, t?: string, f: (w: Word) => boolean = () => true): Word | null {
  if (t && f(W(t))) return W(t);
  const rd = readableWords(c.known).filter(f), fr = rd.filter((w) => fresh(c, w));
  return fr.length >= 3 ? pick(fr) : rd.length ? pick(rd) : null;
}
export const generate = (k: Kind, c: Ctx, t?: string) => gens[k](c, t);

export function phaseCtx(p: Phase, options: 2 | 3 | 4): Ctx {
  const kn = patternsFor(closure(p.id));
  const syls = p.syllables ?? uniq([...closure(p.id)].flatMap((x) => phaseMap.get(x)!.syllables ?? []));
  // palavras "novas" de uma fase de leitura: as que usam o que a fase silábica correspondente ensinou
  let fr: Set<string> | undefined;
  if (p.world === 4) { const n = +p.id.split('-')[1], before = n > 1 ? patternsFor(closure(`4-${n - 1}`)) : new Set<string>(); fr = new Set([...kn].filter((x) => !before.has(x))); }
  return { known: kn, letters: p.letters ?? [...kn].filter((x) => x.length === 1), syllables: syls, trace: p.trace ?? [], options, fresh: fr };
}
const KEY_KINDS: Record<string, Kind[]> = {
  L: ['achar-letra', 'som-letra', 'letra-figura', 'cacar-letra'], S: ['silaba-ouvir', 'silaba-montar', 'silaba-palavra'], W: ['palavra-figura', 'figura-palavra', 'montar-silabas', 'completar', 'montar-letras'],
  F: ['frase-figura', 'frase-pergunta', 'frase-ordem'], Q: ['pontuacao'], T: ['tracar'],
};
const P_KIND: Record<string, Kind> = { escuta: 'ouvir-figura', rima: 'rima', inicial: 'som-inicial', final: 'som-final', silabas: 'bater-silabas', juntar: 'juntar-sons', vogal: 'vogal' };
/** Reapresenta uma habilidade em OUTRO formato: é assim que a revisão fica invisível para a criança. */
export function reviewQuestion(k: Key, c: Ctx, avoid?: Kind): Question | null {
  const v = k.slice(2);
  if (k[0] === 'P') return P_KIND[v] ? gens[P_KIND[v]](c) : null;
  if (k[0] === 'T') { if (v.startsWith('~') || v.length > 1) return null; return gens.tracar(c, v); }
  const ks = KEY_KINDS[k[0]]; if (!ks) return null;
  for (const kind of shuffle(ks.filter((x) => x !== avoid).length ? ks.filter((x) => x !== avoid) : ks)) {
    const q = gens[kind](c, v); if (q && q.keys.includes(k)) return q;
  }
  return null;
}
/** Uma revisão só entra se o conteúdo couber no que a criança já estudou nesta altura da trilha. */
export function reviewAllowed(k: Key, c: Ctx): boolean {
  const v = k.slice(2);
  if (k[0] === 'L') return c.known.has(v); if (k[0] === 'S') return c.syllables.includes(v);
  if (k[0] === 'W') return wordMap.has(v) && readable(W(v).patterns, c.known);
  if (k[0] === 'F') { const s = sentences.find((x) => x.id === v); return !!s && readable(s.patterns, c.known); }
  if (k[0] === 'P') return v in P_KIND; if (k[0] === 'T') return v.length === 1; return k[0] === 'Q';
}

/** Monta a sessão: conteúdo da fase + revisões discretas intercaladas. */
export function buildSession(p: Phase, options: 2 | 3 | 4, due: Key[]): Question[] {
  const c = phaseCtx(p, options), out: Question[] = [], size = p.size;
  const same = p.world === 5;
  const rev = same ? [] : due.filter((k) => reviewAllowed(k, c)).slice(0, Math.max(1, Math.round(size * 0.3)));
  if (p.trace) {
    const list = shuffleKeepEasy(p.trace).slice(0, p.size);
    return list.map((g) => gens[p.kinds[0]](c, g)!).filter(Boolean);
  }
  const need = size - rev.length, targets = shuffle(p.letters ?? p.syllables ?? []);
  const kinds: Kind[] = []; while (kinds.length < need * 3) kinds.push(...(kinds.length ? shuffle(p.kinds) : p.kinds));
  let games = 0; const seen = new Set<string>(); let ti = 0, tries = 0;
  for (const k of kinds) {
    if (out.length >= need || ++tries > 80) break;
    const heavy = /memoria|bingo|cacar/.test(k); if (heavy && (games >= 2 || out.length < 2)) continue;
    const q = gens[k](c, targets.length && /letra|silaba|mai/.test(k) && !/^(bater|montar)/.test(k) ? targets[ti % targets.length] : undefined);
    if (!q) continue;
    const sig = signature(q); if (seen.has(sig)) continue;
    seen.add(sig); if (heavy) games++; ti++; out.push(q);
  }
  while (out.length < need && tries++ < 200) { const q = gens[pick(p.kinds.filter((k) => !/memoria|bingo|cacar/.test(k)))](c); if (q && !seen.has(signature(q))) { seen.add(signature(q)); out.push(q); } }
  rev.forEach((k, i) => { const q = reviewQuestion(k, c); if (q) out.splice(Math.min(out.length, 2 + i * 3), 0, q); });
  return out;
}
const shuffleKeepEasy = (a: string[]) => a.slice();
export const signature = (q: Question) => q.kind + '|' + (q.type === 'choice' ? q.answer + (q.sound?.[0] ?? '') : q.type === 'build' ? q.full : q.type === 'hunt' ? q.target : q.type === 'trace' ? q.glyphs : '');

/** Descoberta inicial: 11 brincadeiras que sobem devagar e param quando ficam difíceis demais. */
export function placementQuestions(): Question[] {
  const L3 = (ls: string, kn: string): Ctx => ({ known: new Set(kn.split('')), letters: ls.split(''), syllables: ['ma', 'pa', 'la', 'to', 'so', 'vi'], trace: [], options: 3 });
  const c = L3('AIO', 'AEIOUMLPTSV'), full = patternsFor(closure('4-5'));
  const w = (k: Kind, t: string) => gens[k]({ ...c, known: full }, t)!;
  return [gens.rima(c)!, gens['bater-silabas'](c)!, gens['som-inicial'](c)!, gens['achar-letra'](c, 'A')!, gens['achar-letra'](c, 'E')!, gens['achar-letra'](c, 'M')!, gens['som-letra'](c, 'S')!, gens['silaba-ouvir'](c, 'pa')!, gens['silaba-montar'](c, 'ma')!, w('palavra-figura', 'pato'), w('palavra-figura', 'boneca'), gens['frase-pergunta']({ ...c, known: full }, 'f1')!];
}
/** Converte a descoberta em ponto de partida (apenas libera portas; nada é bloqueado). */
export function placementResult(ok: boolean[]): string[] {
  const [r, s, i, a, e, m, ss, pa, ma, w1, w2, f] = ok; const ids: string[] = [];
  if ([r, s, i].filter(Boolean).length >= 2) ids.push('1-1', '1-2'); else return ids;
  if (a && e) { ids.push('2-1', '2-2', '2-3', '1-3', '1-4'); if (m && ss) { ids.push('2-4', '2-5'); if (pa && ma) { ids.push('3-1', '3-2', '1-5', '1-6'); if (w1 && w2) { ids.push('2-6', '2-7', '3-3', '3-4', '4-1', '4-2', '4-3'); if (f) ids.push('2-8', '4-4'); } } } }
  return ids;
}
export { phases };

import type { AppState } from './types.ts';
import { dueKeys, isPassed, known as knownOf } from './mastery.ts';
/** Nível de apoio: 2, 3 ou 4 opções, conforme o desempenho recente (ou a escolha da família). */
export function optionCount(st: AppState): 2 | 3 | 4 {
  if (st.settings.level === 'facil') return 2; if (st.settings.level === 'desafio') return 4;
  const r = st.days.slice(-3).reduce((a, d) => [a[0] + d.right, a[1] + d.total], [0, 0]);
  if (r[1] < 12) return 3; const p = r[0] / r[1]; return p > 0.9 ? 4 : p < 0.6 ? 2 : 3;
}
export type Game = { id: string; title: string; desc: string; icon: string; kinds: Kind[]; color: string; hint: string };
export const games: Game[] = [
  { id: 'caca', title: 'Caça-letras', desc: 'Ache todas as letras escondidas', icon: '🔎', kinds: ['cacar-letra', 'achar-letra'], color: 'peach', hint: '' },
  { id: 'som', title: 'Que som é esse?', desc: 'Ouça e descubra', icon: '👂', kinds: ['som-letra', 'som-inicial', 'letra-figura'], color: 'sky', hint: '' },
  { id: 'memoria', title: 'Jogo da memória', desc: 'Encontre os pares', icon: '🃏', kinds: ['memoria-letra', 'memoria-silaba', 'memoria-palavra'], color: 'lilac', hint: '' },
  { id: 'rimas', title: 'Rimas malucas', desc: 'Quem termina igual?', icon: '🎵', kinds: ['rima', 'som-final'], color: 'yellow', hint: '' },
  { id: 'descubra', title: 'Descubra a palavra', desc: 'Junte os pedacinhos de som', icon: '🕵️', kinds: ['juntar-sons', 'bater-silabas'], color: 'mint', hint: '' },
  { id: 'bingo', title: 'Bingo das letras', desc: 'Marque as letras que ouvir', icon: '🎱', kinds: ['bingo'], color: 'coral', hint: 'Abre quando você conhecer as vogais' },
  { id: 'monte', title: 'Monte a palavra', desc: 'Junte as sílabas', icon: '🧩', kinds: ['montar-silabas'], color: 'peach', hint: 'Abre na Fábrica das Sílabas' },
  { id: 'complete', title: 'Complete a palavra', desc: 'Que pedacinho falta?', icon: '🪄', kinds: ['completar'], color: 'sky', hint: 'Abre na Fábrica das Sílabas' },
  { id: 'embaralhada', title: 'Palavra embaralhada', desc: 'Coloque as letras em ordem', icon: '🌀', kinds: ['montar-letras'], color: 'lilac', hint: 'Abre na Fábrica das Sílabas' },
  { id: 'quiz', title: 'Quiz ilustrado', desc: 'Leia e toque na figura', icon: '🖼️', kinds: ['palavra-figura', 'figura-palavra'], color: 'yellow', hint: 'Abre na Fábrica das Sílabas' },
  { id: 'frase', title: 'Organize a frase', desc: 'Coloque as palavras em ordem', icon: '🚂', kinds: ['frase-ordem', 'frase-pergunta'], color: 'mint', hint: 'Abre na Floresta das Frases' },
  { id: 'escreva', title: 'Escreva comigo', desc: 'Trace as letras com o dedo', icon: '✏️', kinds: ['tracar'], color: 'coral', hint: '' },
];
export function freeCtx(st: AppState): Ctx {
  const kn = knownOf(st), ls = [...kn].filter((x) => x.length === 1);
  return { known: kn, letters: ls.length >= 3 ? ls : ['A', 'I', 'O'], syllables: uniq(phases.filter((p) => isPassed(st, p.id)).flatMap((p) => p.syllables ?? [])), trace: ls.length >= 3 ? ls : ['A', 'I', 'O'], options: optionCount(st) };
}
const ready = (k: Kind, c: Ctx) => {
  if (/^(memoria-silaba|silaba)/.test(k)) return c.syllables.length >= 5;
  if (/^(montar|completar|palavra|figura|memoria-palavra)/.test(k)) return c.syllables.length >= 5 && readableWords(c.known).length >= 5;
  if (/^frase/.test(k)) return c.syllables.length >= 15 && readableSentences(c.known).length >= 4;
  if (k === 'bingo') return c.letters.length >= 5; return true;
};
export const gameReady = (g: Game, st: AppState) => { const c = freeCtx(st); return g.kinds.some((k) => ready(k, c)); };
/** Jogos livres usam só o que já foi estudado e dão preferência, sem avisar, ao que precisa voltar. */
export function buildGame(g: Game, st: AppState): Question[] {
  const c = freeCtx(st), ks = g.kinds.filter((k) => ready(k, c)), size = /bingo|memoria/.test(g.id) ? 3 : 6;
  const pre = { L: /letra$|^mai|tracar/, S: /^silaba/, W: /^(montar|completar|palavra|figura)/, F: /^frase/ } as Record<string, RegExp>;
  const due = shuffle(dueKeys(st, (k) => reviewAllowed(k, c) && ks.some((x) => pre[k[0]]?.test(x))).slice(0, 5)), out: Question[] = [], seen = new Set<string>();
  for (let i = 0; i < 60 && out.length < size; i++) {
    const k = ks[i % ks.length], d = i < size && i % 2 === 0 ? due.find((x) => pre[x[0]].test(k) && (k !== 'montar-letras' || W(x.slice(2)).text.length <= 6)) : undefined;
    if (d) due.splice(due.indexOf(d), 1);
    const q = gens[k](c, d?.slice(2)); if (!q || (seen.has(signature(q)) && !/bingo|memoria/.test(k))) continue;
    seen.add(signature(q)); out.push(q);
  }
  return out;
}
