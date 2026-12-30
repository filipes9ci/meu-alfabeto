import type { AppState } from '../engine/types.ts';
import { dueKeys, known, struggling, list } from '../engine/mastery.ts';
import { letterMap } from './letters.ts';
import { readableWords, words } from './worlds-words.ts';
/** Brincadeiras para fazer longe da tela, escolhidas pelo que a criança está praticando agora. */
export type Play = { id: string; icon: string; title: string; time: string; need: string; steps: string[]; why: string; focus: string };
export function plays(st: AppState): Play[] {
  const seen = Object.keys(st.stats), weak = seen.filter((k) => struggling(st.stats[k])), due = dueKeys(st, () => true);
  const order = [...weak, ...due, ...seen.slice().reverse()];
  const letters = [...new Set([...order.filter((k) => k[0] === 'L').map((k) => k.slice(2)), ...st.learnedWith.slice().reverse(), 'A', 'O', 'I'])];
  const syl = [...new Set([...order.filter((k) => k[0] === 'S').map((k) => k.slice(2)), 'ma', 'pa', 'la'])];
  const kn = known(st), rd = readableWords(kn).filter((w) => w.count === 2).slice(0, 4), wl = rd.length >= 3 ? rd : words.filter((w) => ['mala', 'mapa', 'lua'].includes(w.text));
  const l = letters[0], l2 = letters[1], a = letterMap.get(l)!, b = letterMap.get(l2)!;
  const big = words.filter((w) => w.count >= 3 && w.level < 3).slice(0, 3).map((w) => `${w.text} (${w.syllables.join('-')})`);
  return [
    { id: `caca-${l}`, icon: '🔎', title: `Caça ao tesouro da letra ${l}`, time: '10 min', need: 'Só a casa de vocês', focus: `Letra ${l}`, steps: [`Desenhem um ${l} bem grande em um papel e colem na porta.`, `Procurem pela casa objetos que começam com ${l}. Ideias: ${list(a.home)}.`, 'A cada achado, digam o nome do objeto esticando o primeiro som.'], why: 'Liga a letra a coisas reais e reforça o som inicial.' },
    { id: 'silabas-brinquedos', icon: '🧸', title: 'Brinquedos por pedacinhos', time: '10 min', need: 'Alguns brinquedos e 3 caixas ou panos', focus: 'Separar sílabas', steps: ['Numerem as caixas com 1, 2 e 3 ou mais.', `Peguem um brinquedo, digam o nome batendo palmas e contem os pedacinhos. Exemplos: ${list(big)}.`, 'Guardem cada brinquedo na caixa do número certo.'], why: 'Perceber as sílabas de ouvido prepara para ler e escrever.' },
    { id: `papel-${wl[0].text}`, icon: '✂️', title: 'Palavras de papel', time: '15 min', need: 'Papel, caneta e tesoura sem ponta', focus: 'Montar palavras', steps: [`Escrevam as letras de ${list(wl.map((w) => w.text.toUpperCase()))} em quadradinhos.`, 'Misturem os quadradinhos e falem uma palavra devagar.', 'A criança monta a palavra. Depois, troquem uma letra e leiam o que virou, mesmo que seja engraçado!'], why: 'Mexer nas letras com as mãos ajuda a entender como a palavra se forma.' },
    { id: `massinha-${l2}`, icon: '🫳', title: `${l2} de massinha`, time: '10 min', need: 'Massinha, areia ou farinha em uma bandeja', focus: `Letra ${l2}`, steps: [`Façam a letra ${l2} com rolinhos de massinha.`, 'Passem o dedo por cima, na mesma direção em que se escreve.', `Digam o nome da letra e o som. ${b.tip}`], why: 'O corpo ajuda a memória: tocar e traçar fixa a forma da letra.' },
    { id: `pulo-${syl[0]}`, icon: '🦘', title: 'Amarelinha das sílabas', time: '15 min', need: 'Giz ou folhas de papel no chão', focus: `Sílabas ${syl.slice(0, 3).map((x) => x.toUpperCase()).join(', ')}`, steps: [`Escrevam ${list(syl.slice(0, 4).map((x) => x.toUpperCase()))} no chão.`, 'Um adulto fala a sílaba e a criança pula nela.', 'Depois, invertam: ela fala e o adulto pula!'], why: 'Junta movimento e leitura rápida de sílabas.' },
    { id: 'rima-banho', icon: '🛁', title: 'Rimas no banho', time: '5 min', need: 'Nada', focus: 'Rimas', steps: ['Digam uma palavra: gato.', 'Cada um fala outra que termina igual: pato, rato, sapato…', 'Vale inventar palavra maluca!'], why: 'Brincar com o fim das palavras treina o ouvido.' },
    { id: 'lista-mercado', icon: '🛒', title: 'Ajudante do mercado', time: '15 min', need: 'Papel e lápis', focus: 'Escrita com sentido', steps: ['Peçam para a criança escrever ou desenhar três itens da lista, do jeito dela.', 'No mercado, procurem as letras conhecidas nas embalagens.', 'Elogiem a tentativa. Não é preciso corrigir tudo.'], why: 'Mostra para que serve ler e escrever.' },
    { id: 'hora-livro', icon: '📚', title: 'Dez minutos de colo e livro', time: '10 min', need: 'Um livro de que a criança goste', focus: 'Compreensão', steps: ['Leiam passando o dedo embaixo das palavras.', 'Parem no meio e perguntem: o que será que vai acontecer?', 'No fim, a criança conta a história com as próprias palavras.'], why: 'Ouvir histórias amplia o vocabulário e a vontade de ler.' },
  ];
}
