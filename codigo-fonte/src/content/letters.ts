export type Letter = { ch: string; name: string; sound: string; tip: string; vowel: boolean; learn: [string, string, string]; home: string[] };
const L = (ch: string, name: string, sound: string, learn: string, tip: string, home: string): Letter =>
  ({ ch, name, sound, tip, vowel: 'AEIOU'.includes(ch), learn: learn.split(' ') as [string, string, string], home: home.split(', ') });
/** name = nome da letra; sound = id do som em áudio (@ph:…); learn = palavras do "Aprender comigo"; home = objetos para procurar em casa. */
export const letters: Letter[] = [
  L('A', 'á', 'a', 'abelha anel avião', 'Abra bem a boca para fazer este som.', 'almofada, água, armário, abajur'),
  L('B', 'bê', 'b', 'bola bolo banana', 'Junte os lábios e solte de uma vez.', 'bola, balde, brinquedo, bolsa'),
  L('C', 'cê', 'k', 'casa copo cama', 'O som sai lá do fundo da garganta.', 'copo, cama, camiseta, caixa'),
  L('D', 'dê', 'd', 'dado dedo dente', 'Encoste a língua atrás dos dentes e solte.', 'dado, dedo, dominó, detergente'),
  L('E', 'é', 'e', 'elefante escada estrela', 'Abra um sorriso para fazer este som.', 'escova, espelho, escada, esponja'),
  L('F', 'éfe', 'f', 'foca fada fogo', 'Encoste os dentes no lábio e sopre.', 'faca de brinquedo, fita, fogão, fronha'),
  L('G', 'gê', 'g', 'gato galo galinha', 'O som sai da garganta, bem forte.', 'garrafa, gaveta, garfo, guardanapo'),
  L('H', 'agá', 'h', 'hipopótamo hotel helicóptero', 'O agá é quietinho: no começo da palavra, ele não faz som.', 'hidratante, hortelã, horta, história em livro'),
  L('I', 'i', 'i', 'ilha igreja ioiô', 'Estique bem os lábios, como num sorriso.', 'ímã, ioiô, imagem, interruptor'),
  L('J', 'jota', 'j', 'jacaré janela jogo', 'Faça um biquinho e deixe a garganta tremer.', 'janela, jarra, jogo, jornal'),
  L('K', 'cá', 'k', 'kiwi karatê kart', 'Tem o mesmo som do cê de casa.', 'ketchup, kiwi, kit de pintura'),
  L('L', 'éle', 'l', 'lua lobo leão', 'Encoste a ponta da língua no céu da boca.', 'lápis, livro, lata, lençol'),
  L('M', 'eme', 'm', 'macaco mala moto', 'Feche os lábios e faça o som pelo nariz.', 'mesa, meia, mochila, maçã'),
  L('N', 'ene', 'n', 'navio nuvem ninho', 'Língua atrás dos dentes e som pelo nariz.', 'nariz, número do relógio, novelo, nécessaire'),
  L('O', 'ó', 'o', 'ovo olho ovelha', 'Faça a boca bem redondinha.', 'ovo, óculos, orelha, óleo'),
  L('P', 'pê', 'p', 'pato pipa pipoca', 'Junte os lábios e solte o ar, sem voz.', 'panela, prato, porta, pente'),
  L('Q', 'quê', 'k', 'queijo quadro quatro', 'O quê anda sempre de mãos dadas com o u.', 'quadro, queijo, quarto, quebra-cabeça'),
  L('R', 'érre', 'r', 'rato robô rosa', 'O som arranha de leve a garganta.', 'relógio, rádio, roupa, rodo'),
  L('S', 'ésse', 's', 'sapo sino sofá', 'Junte os dentes e sopre, como uma cobrinha.', 'sofá, sapato, sabonete, sacola'),
  L('T', 'tê', 't', 'tomate tesoura telefone', 'Língua atrás dos dentes e solte o ar.', 'toalha, tapete, tesoura sem ponta, telefone'),
  L('U', 'u', 'u', 'uva urso unicórnio', 'Faça um biquinho bem pequeno.', 'uva, umbigo, unha, urso de pelúcia'),
  L('V', 'vê', 'v', 'vaca vela violino', 'Dentes no lábio e garganta tremendo.', 'vassoura, vela, vaso, ventilador'),
  L('W', 'dáblio', 'u', 'waffle Wanda wifi', 'Aparece em nomes e em palavras de outros países.', 'wi-fi, nomes como Wanda e Wesley'),
  L('X', 'xis', 'x', 'xícara xadrez xampu', 'Faça biquinho e sopre, pedindo silêncio.', 'xícara, xampu, xale, xarope com um adulto'),
  L('Y', 'ípsilon', 'i', 'yoga yakisoba Yasmin', 'Tem som de i. Aparece em nomes.', 'nomes como Yasmin e Yuri, yakisoba'),
  L('Z', 'zê', 'z', 'zebra zero zangado', 'Som de abelhinha: dentes juntos e garganta tremendo.', 'zíper, zero do telefone, zebra de brinquedo'),
];
export const letterMap = new Map(letters.map((l) => [l.ch, l]));
export const vowels = ['A', 'E', 'I', 'O', 'U'];
/** Pares visualmente parecidos: usados como opção extra só quando a criança já está firme. */
export const lookalikes: Record<string, string> = { B: 'DPR', D: 'BOP', P: 'BRD', Q: 'OG', O: 'QCG', C: 'GO', G: 'CO', M: 'NW', N: 'MHZ', E: 'F', F: 'EP', I: 'LJT', L: 'IE', U: 'VJ', V: 'UA', W: 'MV', R: 'PB', S: 'Z', Z: 'SN', H: 'NA', K: 'XR', X: 'KY', Y: 'VX', T: 'IL', J: 'UI', A: 'VH' };
