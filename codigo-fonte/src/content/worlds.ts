import { words, W, rhymes, type Word } from './words.ts';
import { sentences, type Sentence } from './sentences.ts';
import { stories, type Story } from './stories.ts';
import type { Pattern } from './phonics.ts';

/** Tipos de exercício que o motor sabe gerar. */
export type Kind =
  | 'ouvir-figura' | 'rima' | 'som-inicial' | 'bater-silabas' | 'som-final' | 'juntar-sons'
  | 'achar-letra' | 'som-letra' | 'letra-figura' | 'cacar-letra' | 'memoria-letra' | 'bingo' | 'mai-min' | 'vogal'
  | 'silaba-ouvir' | 'silaba-montar' | 'silaba-palavra' | 'memoria-silaba'
  | 'palavra-figura' | 'figura-palavra' | 'montar-silabas' | 'montar-letras' | 'completar' | 'primeira-ultima' | 'memoria-palavra'
  | 'tracar' | 'copiar'
  | 'frase-figura' | 'frase-ordem' | 'pontuacao' | 'frase-pergunta';
export type Phase = {
  id: string; world: number; title: string; goal: string; requires: string[]; teaches: Pattern[];
  kinds: Kind[]; letters?: string[]; syllables?: string[]; trace?: string[]; special?: 'story' | 'maker' | 'draw' | 'certificate'; storyIds?: string[];
  intro: string; lower?: boolean; size: number;
};
export type World = { id: number; title: string; subtitle: string; goal: string; icon: string; sky: string; ground: string; props: string[] };
export const worlds: World[] = [
  { id: 1, title: 'Reino dos Sons', subtitle: 'Os sons que vivem nas palavras', goal: 'Perceber os sons da língua', icon: '🔔', sky: '#CDEBD3', ground: '#80BD91', props: ['🌲', '🍄', '🔔', '🦋', '🌈', '🎶'] },
  { id: 2, title: 'Ilha das Letras', subtitle: 'As letras e seus sons', goal: 'Reconhecer as letras e seus sons', icon: '🏝️', sky: '#CFE8FB', ground: '#F3D38B', props: ['🌴', '🐚', '⛵', '🦀', '🐬', '🏄', '🐠', '⛱️', '🐙', '🌞', '🗿'] },
  { id: 3, title: 'Fábrica das Sílabas', subtitle: 'Junte pedacinhos de som', goal: 'Juntar sons e formar sílabas', icon: '🧩', sky: '#E4DBFA', ground: '#B9A4E8', props: ['⚙️', '🏭', '🧱', '🤖', '🔧', '📦', '🚂', '🪄', '🎛️', '💡', '🧲', '🎪'] },
  { id: 4, title: 'Cidade das Palavras', subtitle: 'Letras viram palavras', goal: 'Começar a ler palavras', icon: '🏡', sky: '#FFE0C7', ground: '#F29A52', props: ['🏠', '🌳', '🚗', '🏫', '🚌', '⛲', '🏪', '🚲', '🏰', '🎡', '🚦', '🎈'] },
  { id: 5, title: 'Escola da Escrita', subtitle: 'Desenhe letras com o dedo', goal: 'Desenvolver a escrita', icon: '✏️', sky: '#FFF0BF', ground: '#FFD36A', props: ['✏️', '🖍️', '📐', '🎨', '📒', '🖌️', '📎', '🏫', '🎒', '🌻', '🪁', '⭐', '🍎'] },
  { id: 6, title: 'Floresta das Frases', subtitle: 'Palavras de mãos dadas', goal: 'Ler e compreender frases', icon: '🌳', sky: '#D5EFC9', ground: '#5FA777', props: ['🌳', '🦉', '🐿️', '🍃', '🦌', '🪵', '🌻'] },
  { id: 7, title: 'Vale das Histórias', subtitle: 'Histórias cheias de surpresas', goal: 'Desenvolver autonomia na leitura', icon: '📚', sky: '#D8D6F7', ground: '#8C86CF', props: ['🌙', '⭐', '🏰', '🐉', '🎠'] },
  { id: 8, title: 'Jornada do Pequeno Leitor', subtitle: 'Mostre tudo o que você sabe', goal: 'Consolidar tudo o que aprendeu', icon: '🏆', sky: '#FFD9D2', ground: '#EE8F7C', props: ['🎈', '🏆', '🎉', '🌟', '🎆', '👑', '🌈'] },
];

const V = ['a', 'e', 'i', 'o', 'u'];
const fam = (...on: string[]) => on.flatMap((o) => V.map((v) => o + v));
const P = (id: string, title: string, goal: string, requires: string, kinds: string, intro: string, o: Partial<Phase> = {}): Phase => ({
  id, world: +id[0], title, goal, requires: requires ? requires.split(' ') : [], kinds: kinds.split(' ') as Kind[], intro, teaches: [], size: 8, ...o,
});
const LK = 'achar-letra som-letra letra-figura cacar-letra memoria-letra bingo';
const SK = 'silaba-ouvir silaba-montar silaba-palavra memoria-silaba';
const PK = 'palavra-figura figura-palavra montar-silabas montar-letras completar primeira-ultima memoria-palavra';
const letterPhase = (n: number, ls: string, req: string) => P(`2-${n}`, `Letras ${ls.split('').join(' ')}`, `Reconhecer ${ls.split('').join(', ')} e seus sons`, req, LK, 'Vamos conhecer letras novas!', { letters: ls.split(''), teaches: ls.split('') });
const syl = (n: number, title: string, req: string, list: string[], teaches: string[], intro: string) => P(`3-${n}`, title, `Ler e formar ${title.toLowerCase()}`, req, SK, intro, { syllables: list, teaches });
const pal = (n: number, title: string) => P(`4-${n}`, title, 'Ler e montar palavras', n === 1 ? '3-1' : `3-${n} 4-${n - 1}`, PK, 'Agora você vai ler palavras de verdade!');
const tr = (n: number, title: string, list: string, req: string, copy = false) => P(`5-${n}`, title, 'Traçar no caminho certo', req, copy ? 'copiar' : 'tracar', 'Siga o caminho com o dedo, começando na bolinha verde.', { trace: list.split(' '), size: Math.min(6, list.split(' ').length) });

export const phases: Phase[] = [
  P('1-1', 'Escutar e achar', 'Ouvir uma palavra e reconhecer a figura', '', 'ouvir-figura', 'Abra bem os ouvidos! Eu falo e você encontra a figura.'),
  P('1-2', 'Palavras que rimam', 'Perceber rimas', '1-1', 'rima', 'Rimar é terminar com o mesmo som. Gato rima com pato!'),
  P('1-3', 'Som do começo', 'Perceber o som inicial', '1-2', 'som-inicial', 'Toda palavra começa com um som. Vamos descobrir qual?'),
  P('1-4', 'Bater palmas', 'Contar os pedacinhos das palavras', '1-3', 'bater-silabas', 'Vamos bater uma palma para cada pedacinho da palavra!'),
  P('1-5', 'Som do fim', 'Perceber o final das palavras', '1-4', 'som-final', 'Agora preste atenção no finalzinho da palavra.'),
  P('1-6', 'Juntar os sons', 'Unir pedacinhos para descobrir a palavra', '1-5', 'juntar-sons som-inicial rima', 'Eu falo os pedacinhos e você descobre a palavra!'),
  letterPhase(1, 'AIO', '1-1'), letterPhase(2, 'EU', '2-1'),
  P('2-3', 'Vogal ou não?', 'Reconhecer as vogais', '2-2', 'vogal achar-letra bingo', 'A, é, i, ó, u. Essas são as vogais!', { letters: ['A', 'E', 'I', 'O', 'U'] }),
  letterPhase(4, 'MLP', '2-3'), letterPhase(5, 'TSV', '2-4'), letterPhase(6, 'FNB', '2-5'), letterPhase(7, 'DRC', '2-6'), letterPhase(8, 'GJ', '2-7'),
  letterPhase(9, 'XZQH', '2-8'), letterPhase(10, 'KWY', '2-9'),
  P('2-11', 'Grandes e pequenas', 'Ligar maiúsculas e minúsculas', '2-10', 'mai-min memoria-letra', 'Toda letra tem uma versão grande e uma pequena.', { letters: 'ABDEFGHILMNQRT'.split(''), lower: true }),
  syl(1, 'Sílabas com M, L e P', '2-4', fam('m', 'l', 'p'), [], 'Quando duas letras se juntam, nasce uma sílaba!'),
  syl(2, 'Sílabas com T, S e V', '2-5 3-1', fam('t', 's', 'v'), [], 'Vamos ligar as máquinas e formar mais sílabas!'),
  syl(3, 'Sílabas com F, N e B', '2-6 3-2', fam('f', 'n', 'b'), [], 'Vamos ligar as máquinas e formar mais sílabas!'),
  syl(4, 'Sílabas com D, R e C', '2-7 3-3', [...fam('d', 'r'), 'ca', 'co', 'cu'], [], 'Vamos ligar as máquinas e formar mais sílabas!'),
  syl(5, 'Sílabas com G e J', '2-8 3-4', ['ga', 'go', 'gu', ...fam('j')], [], 'Vamos ligar as máquinas e formar mais sílabas!'),
  syl(6, 'X, Z, QUE e GUE', '2-9 3-5', [...fam('x', 'z'), 'que', 'qui', 'gue', 'gui'], ['QU', 'GU'], 'Em que, qui, gue e gui, o u fica quietinho.'),
  syl(7, 'CE, CI, GE e GI', '3-6', ['ce', 'ci', 'ça', 'ço', 'çu', 'ge', 'gi'], ['CE', 'GE'], 'O cê e o gê mudam de som perto do e e do i.'),
  syl(8, 'CH, LH e NH', '3-7', fam('ch', 'lh', 'nh'), ['CH', 'LH', 'NH'], 'Às vezes, duas letras se juntam para fazer um som só.'),
  syl(9, 'RR, SS e sons do meio', '3-8', ['ra', 'ro', 'ri', 'sa', 'so', 'se', 'za', 'xa'], ['RR', 'SS', 'R2', 'S2'], 'O érre e o ésse mudam de som no meio da palavra. Compare carro e pera, osso e casa.'),
  syl(10, 'Sons pelo nariz', '3-9', ['ão', 'mão', 'pão', 'lã', 'an', 'en', 'in', 'on', 'un', 'tão', 'pan', 'den'], ['NASAL'], 'Alguns sons saem pelo nariz, como em pão e maçã.'),
  syl(11, 'Sílabas que terminam com R, S e L', '3-10', ['ar', 'er', 'or', 'as', 'es', 'os', 'al', 'el', 'ol', 'por', 'bar', 'mel', 'sol', 'mos', 'cas'], ['CODA'], 'Algumas sílabas ganham uma letrinha no final.'),
  syl(12, 'Encontros: BRA, TRE, PLA…', '3-11', ['bra', 'bre', 'bro', 'tra', 'tre', 'tri', 'pra', 'pre', 'dra', 'gra', 'fla', 'flo', 'pla', 'cla', 'glo'], ['ENC'], 'Agora duas consoantes andam grudadinhas.'),
  pal(1, 'Primeiras palavras'), pal(2, 'Palavras com T, S e V'), pal(3, 'Palavras com F, N e B'), pal(4, 'Palavras com D, R e C'), pal(5, 'Palavras com G e J'), pal(6, 'Palavras com X, Z, QUE e GUE'),
  pal(7, 'Palavras com CE e GE'), pal(8, 'Palavras com CH, LH e NH'), pal(9, 'Palavras com RR e SS'), pal(10, 'Palavras com som no nariz'), pal(11, 'Palavras com R, S e L no fim'), pal(12, 'Palavras com encontros'),
  tr(1, 'Linhas e curvas', '~1 ~2 ~3 ~4 ~5 ~6', '1-1'), tr(2, 'Vogais grandes', 'I O A E U', '5-1 2-2'), tr(3, 'M, L, P, T, V e S', 'L T V M P S', '5-2 2-5'), tr(4, 'F, N, B, D, R e C', 'F N D B R C', '5-3 2-7'),
  tr(5, 'G, J, X, Z, Q e H', 'H Z X J G Q', '5-4 2-9'), tr(6, 'K, W e Y', 'K W Y', '5-5 2-10'), tr(7, 'Vogais pequenas', 'i o a e u', '5-6 2-11'),
  tr(8, 'Pequenas: l, t, v, m, n, p', 'l t v n m p', '5-7'), tr(9, 'Pequenas: b, d, c, s, r, f', 'c r s d b f', '5-8'), tr(10, 'Pequenas: g, j, h, z, x, q, k, w, y', 'h g j z x q k w y', '5-9'),
  tr(11, 'Escrever sílabas', 'MA PE LI TO SU VA', '5-4 3-2', true), tr(12, 'Escrever palavras', 'LUA MALA PATO UVA BOLA GATO', '5-11 4-5', true), tr(13, 'Copiar frases', 'EU~LI O~GATO A~LUA EU~AMO', '5-12 6-1', true),
  P('6-1', 'Primeiras frases', 'Ler frases curtas', '4-4', 'frase-figura frase-pergunta', 'Quando as palavras dão as mãos, nasce uma frase!', { size: 6 }),
  P('6-2', 'Organizar palavras', 'Colocar as palavras em ordem', '6-1 4-6', 'frase-ordem frase-figura', 'As palavras se misturaram! Vamos arrumar a frase?', { size: 6 }),
  P('6-3', 'Ponto, pergunta e surpresa', 'Reconhecer a pontuação', '6-2', 'pontuacao', 'O ponto de interrogação pergunta. O de exclamação se admira. O ponto final termina a frase.', { size: 6 }),
  P('6-4', 'Ler e entender', 'Interpretar frases', '6-3 4-9', 'frase-pergunta frase-figura frase-ordem', 'Leia com calma e responda à pergunta.', { size: 6 }),
  P('6-5', 'Frases de gente grande', 'Ler frases maiores', '6-4 4-12', 'frase-ordem frase-pergunta frase-figura', 'Agora as frases ficaram maiores. Você consegue!', { size: 7 }),
  ...[['7-1', 'Histórias curtinhas', '6-2 4-6', 'h1 h2 h3 h4 h5'], ['7-2', 'Histórias de amigos', '7-1 4-12', 'h6 h7 h8 h9 h10'], ['7-3', 'Histórias da noite', '7-2', 'h11 h12 h13 h14 h15'], ['7-4', 'Histórias de coragem', '7-3', 'h16 h17 h18 h19 h20']].map(([id, t, r, s]) =>
    P(id, t, 'Ler, imaginar e responder', r, 'frase-pergunta', 'Vamos abrir um livro juntos?', { special: 'story', storyIds: s.split(' ') })),
  P('8-1', 'Festa das letras', 'Rever as letras', '2-10', LK + ' vogal', 'Vamos lembrar das letras que já são suas amigas!', { size: 10 }),
  P('8-2', 'Festa das sílabas', 'Rever as sílabas', '8-1 3-12', SK, 'Vamos lembrar das sílabas!', { size: 10 }),
  P('8-3', 'Festa das palavras', 'Rever as palavras', '8-2 4-12', PK, 'Vamos lembrar das palavras!', { size: 10 }),
  P('8-4', 'Grande desafio', 'Misturar tudo o que aprendeu', '8-3 6-5', `${PK} ${SK} frase-ordem frase-pergunta pontuacao`, 'Agora vale tudo! Mostre o que você sabe.', { size: 12 }),
  P('8-5', 'Escrita livre', 'Escrever e desenhar do seu jeito', '8-3', 'tracar', 'Escreva ou desenhe o que quiser. Depois, mostre para alguém especial.', { special: 'draw' }),
  P('8-6', 'Crie a sua história', 'Produzir uma pequena história', '8-3 7-2', 'tracar', 'Você escolhe as peças e a história acontece!', { special: 'maker' }),
  P('8-7', 'Certificado de leitura', 'Celebrar a conquista', '8-4 8-5 8-6 7-4', 'tracar', 'Você conseguiu! Que orgulho!', { special: 'certificate' }),
];
export const phaseMap = new Map(phases.map((p) => [p.id, p]));
export const worldPhases = (w: number) => phases.filter((p) => p.world === w);

/** Tudo o que já foi ensinado ao chegar nesta fase (fecho dos pré-requisitos). */
export function closure(id: string, seen = new Set<string>()): Set<string> {
  if (seen.has(id)) return seen;
  seen.add(id); phaseMap.get(id)!.requires.forEach((r) => closure(r, seen));
  return seen;
}
export const patternsFor = (ids: Iterable<string>) => { const s = new Set<Pattern>(); for (const i of ids) phaseMap.get(i)?.teaches.forEach((t) => s.add(t)); return s; };
export const readable = (patterns: Pattern[], known: Set<Pattern>) => patterns.every((p) => known.has(p));
export const readableWords = (known: Set<Pattern>): Word[] => words.filter((w) => readable(w.patterns, known));
export const readableSentences = (known: Set<Pattern>): Sentence[] => sentences.filter((s) => readable(s.patterns, known));
export const readableStory = (s: Story, known: Set<Pattern>) => readable(s.patterns, known);
export { W, rhymes, stories };
