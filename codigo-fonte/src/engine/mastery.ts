import type { AppState, Key, Stat } from './types.ts';
import { closure, patternsFor, phaseMap, phases, readable, stories, worldPhases, type Phase } from '../content/worlds.ts';
import { textPatterns } from '../content/sentences.ts';

export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export type Status = 'nova' | 'desenvolvendo' | 'consolidando' | 'dominada';
export const STATUS_LABEL: Record<Status, string> = { nova: 'Não iniciada', desenvolvendo: 'Em desenvolvimento', consolidando: 'Em consolidação', dominada: 'Dominada' };

/** Só considera dominada com várias evidências, em exercícios diferentes. */
export function status(s?: Stat): Status {
  if (!s || !s.n) return 'nova';
  const r = s.recent.slice(-6), ok = r.filter((x) => x.ok).length / r.length;
  const kinds = new Set(s.recent.filter((x) => x.ok).map((x) => x.kind)).size;
  if (s.n >= 4 && ok >= 0.8 && kinds >= 2) return 'dominada';
  if (s.n >= 3 && ok >= 0.6) return 'consolidando';
  return 'desenvolvendo';
}
/** Dificuldade = padrão de erros (2 ou mais nos últimos 5), nunca um erro isolado. */
export const struggling = (s?: Stat) => { if (!s) return false; const r = s.recent.slice(-5); return r.filter((x) => !x.ok).length >= 2 && !(r.length >= 3 && r.slice(-3).every((x) => x.ok)); };

/** Conteúdos que a revisão sabe trazer de volta (perguntas de histórias e cópia de palavras ficam de fora). */
export const returns = (k: Key) => k[0] !== 'H' && !(k[0] === 'T' && k.length > 3);

/** Quanto maior, mais a habilidade precisa reaparecer. */
export function urgency(s: Stat | undefined, now = Date.now()): number {
  if (!s) return 0;
  const days = (now - new Date(s.last + 'T12:00').getTime()) / 864e5;
  if (struggling(s)) return 3 + s.recent.slice(-5).filter((x) => !x.ok).length;
  const gap = { nova: 0, desenvolvendo: 1, consolidando: 3, dominada: 10 }[status(s)];
  return days >= gap ? 1 + Math.min(1, days / 30) : 0;
}
export function dueKeys(st: AppState, allow: (k: Key) => boolean): Key[] {
  return Object.keys(st.stats).filter(allow).map((k) => [k, urgency(st.stats[k])] as const).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
}
export function record(st: AppState, keys: Key[], ok: boolean, kind: string): AppState {
  const d = today(), stats = { ...st.stats };
  for (const k of keys) {
    const s = stats[k] ?? { n: 0, ok: 0, recent: [], last: d };
    stats[k] = { n: s.n + 1, ok: s.ok + (ok ? 1 : 0), recent: [...s.recent, { ok, kind, d }].slice(-12), last: d };
  }
  return { ...st, stats };
}

export const isPassed = (st: AppState, id: string) => !!st.phases[id]?.passed || st.placement.includes(id);
export const isOpen = (st: AppState, p: Phase) => st.settings.unlockAll || isPassed(st, p.id) || !!st.phases[p.id] || p.requires.every((r) => isPassed(st, r));
export const worldOpen = (st: AppState, w: number) => worldPhases(w).some((p) => isOpen(st, p));
export const worldDone = (st: AppState, w: number) => worldPhases(w).filter((p) => isPassed(st, p.id)).length;
/** Próxima fase recomendada: alterna os mundos conforme os pré-requisitos, priorizando a trilha de leitura. */
export function nextPhase(st: AppState): Phase {
  const open = phases.filter((p) => !isPassed(st, p.id) && (p.requires.every((r) => isPassed(st, r))));
  if (!open.length) return phaseMap.get('8-3')!;
  const recent = Object.entries(st.phases).sort((a, b) => b[1].date.localeCompare(a[1].date))[0]?.[0];
  const lastWorld = recent ? phaseMap.get(recent)?.world : 0;
  const depth = (p: Phase) => closure(p.id).size;
  return [...open].sort((a, b) => depth(a) - depth(b) || Number(a.world === lastWorld) - Number(b.world === lastWorld) || a.world - b.world)[0];
}
/** Padrões que a criança já estudou: usados em TODOS os jogos livres. */
export function known(st: AppState): Set<string> {
  const ids = phases.filter((p) => isPassed(st, p.id)).map((p) => p.id);
  return patternsFor(ids);
}
export const canRead = (st: AppState, text: string) => readable(textPatterns(text), known(st));

/** Resumo em linguagem simples para a família; descreve a prática, sem diagnóstico. */
export function report(st: AppState): string[] {
  const nm = st.settings.name || 'A criança';
  const by = (pre: string, s: Status[]) => Object.keys(st.stats).filter((k) => k.startsWith(pre) && s.includes(status(st.stats[k]))).map((k) => k.slice(2));
  const out: string[] = [];
  const total = Object.values(st.stats).reduce((a, s) => a + s.n, 0);
  if (!total) return [`${nm} ainda não fez atividades. Comecem juntos pelo Reino dos Sons: leva uns cinco minutos.`];
  const firm = by('L:', ['dominada', 'consolidando']), dev = by('L:', ['desenvolvendo']);
  const vow = 'AEIOU'.split('').filter((v) => firm.includes(v)), cons = firm.filter((l) => !'AEIOU'.includes(l));
  if (vow.length === 5) out.push(`${nm} já reconhece as cinco vogais.`); else if (vow.length) out.push(`${nm} já reconhece ${list(vow)}.`);
  if (cons.length) out.push(`Está firme nas consoantes ${list(cons)}.`);
  if (dev.length) out.push(`Está desenvolvendo ${dev.length === 1 ? 'a letra' : 'as letras'} ${list(dev.slice(0, 6))}.`);
  const s1 = by('S:', ['dominada', 'consolidando']), s2 = by('S:', ['desenvolvendo']);
  if (s1.length) out.push(`Já lê sílabas como ${list(s1.slice(0, 5).map((x) => x.toUpperCase()))}.`);
  if (s2.length) out.push(`Precisa praticar um pouco mais a junção dos sons em ${list(s2.slice(0, 4).map((x) => x.toUpperCase()))}.`);
  const w1 = by('W:', ['dominada', 'consolidando']);
  if (w1.length) out.push(`Leu com segurança ${w1.length} ${w1.length === 1 ? 'palavra' : 'palavras'}.`);
  const hard = Object.keys(st.stats).filter((k) => returns(k) && struggling(st.stats[k]));
  if (hard.length) out.push(`A Luma já está trazendo de volta, em outras brincadeiras: ${list(hard.slice(0, 5).map(keyLabel))}.`);
  if (!out.length) out.push(`${nm} está começando. Mais algumas brincadeiras e este resumo ficará mais completo.`);
  return out;
}
export const list = (a: string[]) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1]);
const P_LABEL: Record<string, string> = { escuta: 'escutar palavras', rima: 'rimas', inicial: 'som do começo', final: 'som do fim', silabas: 'contar sílabas', juntar: 'juntar sons', vogal: 'vogais e consoantes' };
export function keyLabel(k: Key): string {
  const v = k.slice(2);
  switch (k[0]) {
    case 'L': return `letra ${v}`; case 'S': return `sílaba ${v.toUpperCase()}`; case 'W': return `palavra ${v}`; case 'P': return P_LABEL[v] ?? v;
    case 'T': return v.startsWith('~') ? 'linhas e curvas' : `escrever ${v}`; case 'F': return 'ler frases'; case 'Q': return 'pontuação'; case 'H': return stories.find((s) => s.id === v)?.title ?? 'história'; default: return v;
  }
}
export const AREAS: { id: string; label: string; test: (k: Key) => boolean }[] = [
  { id: 'som', label: 'Consciência dos sons', test: (k) => k[0] === 'P' }, { id: 'letra', label: 'Letras e sons', test: (k) => k[0] === 'L' },
  { id: 'silaba', label: 'Sílabas', test: (k) => k[0] === 'S' }, { id: 'palavra', label: 'Leitura de palavras', test: (k) => k[0] === 'W' },
  { id: 'escrita', label: 'Escrita', test: (k) => k[0] === 'T' }, { id: 'frase', label: 'Frases e compreensão', test: (k) => 'FQH'.includes(k[0]) },
];
export function areaStats(st: AppState, test: (k: Key) => boolean) {
  const ks = Object.keys(st.stats).filter(test); let n = 0, ok = 0;
  const by: Record<Status, number> = { nova: 0, desenvolvendo: 0, consolidando: 0, dominada: 0 };
  for (const k of ks) { n += st.stats[k].n; ok += st.stats[k].ok; by[status(st.stats[k])]++; }
  return { n, ok, pct: n ? Math.round((ok / n) * 100) : 0, by, total: ks.length };
}
