/** Regras do português usadas para saber quais padrões uma palavra exige da criança. */
export type Pattern = string; // 'A'..'Z' ou padrão especial
export const PATTERN_LABEL: Record<string, string> = {
  CE: 'C com som de S (ce, ci, ç)', GE: 'G com som de J (ge, gi)', QU: 'QUE e QUI', GU: 'GUE e GUI', CH: 'CH', LH: 'LH', NH: 'NH',
  RR: 'RR', SS: 'SS', R2: 'R fraquinho (pera)', S2: 'S com som de Z (casa)', NASAL: 'Sons nasais (ã, ão, an, em)', CODA: 'Sílabas terminadas em R, S, L', ENC: 'Encontros (br, tr, pl…)',
};
const V = 'aeiouãõyáàéíóúâêô';
const bare = (c: string) => c.normalize('NFD')[0];
const isV = (c?: string) => !!c && V.includes(c);

export function patternsOf(text: string): Pattern[] {
  const out = new Set<string>();
  const t = text.toLowerCase();
  for (let i = 0; i < t.length; i++) {
    const c = t[i], n = t[i + 1], p = t[i - 1];
    if (!/\p{L}/u.test(c)) continue;
    if (isV(c)) { if ('ãõ'.includes(c)) out.add('NASAL'); out.add(bare(c).toUpperCase()); continue; }
    if (n === 'h' && 'cln'.includes(c)) { out.add((c + 'h').toUpperCase()); i++; continue; }
    if (c === n && 'rs'.includes(c)) { out.add(c === 'r' ? 'RR' : 'SS'); i++; continue; }
    if (c === 'q') { out.add('QU'); i++; continue; }
    if (c === 'g' && n === 'u' && /[eiéêí]/.test(t[i + 2] ?? '')) { out.add('GU'); i++; continue; }
    if (c === 'ç' || (c === 'c' && /[eiéêí]/.test(n ?? ''))) { out.add('CE'); continue; }
    if (c === 'g' && /[eiéêí]/.test(n ?? '')) { out.add('GE'); continue; }
    if (isV(n)) {
      if (c === 's' && isV(p)) out.add('S2'); else if (c === 'r' && isV(p)) out.add('R2'); else out.add(c.toUpperCase());
      continue;
    }
    if ((n === 'r' || n === 'l') && 'bcdfgptv'.includes(c)) { out.add('ENC'); out.add(c.toUpperCase()); continue; }
    if ((c === 'r' || c === 'l') && p && 'bcdfgptv'.includes(p)) continue;
    if (c === 'm' || c === 'n') out.add('NASAL');
    else if ('rlszx'.includes(c)) out.add('CODA');
    else out.add('ENC');
    out.add(c.toUpperCase());
  }
  // r/l depois de consoante de encontro já estão cobertos por ENC, mas a letra também precisa ser conhecida
  if (/[bcdfgptv]r/.test(t)) out.add('R');
  if (/[bcdfgptv]l/.test(t)) out.add('L');
  for (const p of ['S2', 'R2', 'RR', 'SS', 'CE', 'GE']) if (out.has(p)) out.add(p[0]);
  return [...out];
}

/** Classe do som inicial: "cebola" e "sapo" começam com o mesmo som. */
export function soundClass(text: string): string {
  const t = text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  if (/^(ch|x)/.test(t)) return 'x';
  if (/^lh/.test(t)) return 'lh';
  if (/^c[ei]/.test(t)) return 's';
  if (/^g[ei]/.test(t)) return 'j';
  if (/^[ckq]/.test(t)) return 'k';
  if (/^h/.test(t)) return t[1];
  if (/^y/.test(t)) return 'i';
  if (/^w/.test(t)) return 'u';
  return t[0];
}
