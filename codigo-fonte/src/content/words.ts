/** Banco de palavras. Cada linha: sílabas separadas por hífen + figura.
 *  Para acrescentar uma palavra, basta incluir "sí-la-ba emoji" na lista: a letra inicial,
 *  a contagem de sílabas e a complexidade são calculadas automaticamente. */
import { patternsOf, soundClass, type Pattern } from './phonics.ts';

const RAW = `
a-be-lha 🐝|a-bó-bo-ra 🎃|a-ba-ca-te 🥑|a-ba-ca-xi 🍍|a-vi-ão ✈️|á-gua 💧|á-gui-a 🦅|a-nel 💍|ár-vo-re 🌳|a-ra-nha 🕷️|al-fa-ce 🥬|a-zei-to-na 🫒|a-lho 🧄|ar-roz 🍚|a-men-do-im 🥜|ân-co-ra ⚓
ba-la 🍬|ba-na-na 🍌|ba-lão 🎈|bo-la ⚽|bo-lo 🎂|bo-ca 👄|bo-ta 👢|bo-né 🧢|bo-ne-ca 🪆|bar-co ⛵|ba-ta-ta 🥔|ba-lei-a 🐋|be-bê 👶|bo-de 🐐|boi 🐂|bor-bo-le-ta 🦋|bal-de 🪣|ba-tom 💄|bi-ci-cle-ta 🚲|bis-coi-to 🍪|bú-fa-lo 🐃|boi-a 🛟|bús-so-la 🧭
ca-sa 🏠|ca-ma 🛏️|ca-ne-ta 🖊️|ca-me-lo 🐫|ca-va-lo 🐴|ca-fé ☕|ca-de-a-do 🔒|ca-dei-ra 🪑|ca-mi-sa 👕|ca-mi-nhão 🚚|car-ro 🚗|car-ta ✉️|cai-xa 📦|ca-ran-gue-jo 🦀|ca-ra-col 🐌|cas-te-lo 🏰|ca-chor-ro 🐶|cha-ve 🔑|cha-péu 👒|chu-va 🌧️|cho-co-la-te 🍫|co-co 🥥|co-e-lho 🐰|co-gu-me-lo 🍄|co-po 🥤|co-ra-ção ❤️|co-ro-a 👑|co-ru-ja 🦉|co-bra 🐍|ce-bo-la 🧅|ce-nou-ra 🥕|ce-re-ja 🍒|cer-vo 🦌|ca-ma-rão 🦐|can-gu-ru 🦘|cis-ne 🦢|ca-no-a 🛶|ca-sa-co 🧥|cal-ça 👖|câ-me-ra 📷|cor-ne-ta 🎺
da-do 🎲|de-do ☝️|den-te 🦷|di-nos-sau-ro 🦕|di-nhei-ro 💵|dra-gão 🐉
e-le-fan-te 🐘|es-tre-la ⭐|es-ca-da 🪜|es-co-va 🪥|es-pe-lho 🪞|es-qui-lo 🐿️|es-pon-ja 🧽|es-co-la 🏫
fa-da 🧚|fo-ca 🦭|fo-go 🔥|fo-gue-te 🚀|fo-lha 🍃|fi-ta 🎀|flor 🌸|fei-jão 🫘|for-mi-ga 🐜
ga-to 🐱|ga-lo 🐓|ga-li-nha 🐔|gi-ra-fa 🦒|ge-lo 🧊|go-ri-la 🦍|gol-fi-nho 🐬|gui-tar-ra 🎸|gar-fo 🍴|gi-ras-sol 🌻
hi-po-pó-ta-mo 🦛|ho-tel 🏨|ham-búr-guer 🍔|he-li-cóp-te-ro 🚁
i-lha 🏝️|i-gre-ja ⛪|i-o-iô 🪀|í-mã 🧲
ja-ca-ré 🐊|ja-ne-la 🪟|ja-va-li 🐗|jo-a-ni-nha 🐞|jor-nal 📰|jo-go 🎮
ki-wi 🥝|ka-ra-tê 🥋|kart 🏎️
lu-a 🌙|lo-bo 🐺|lei-te 🥛|le-ão 🦁|li-vro 📖|li-mão 🍋|lá-pis ✏️|la-ta 🥫|la-ran-ja 🍊|lu-va 🧤|lâm-pa-da 💡|lu-pa 🔍|le-que 🪭|lha-ma 🦙|lu-la 🦑
ma-la 🧳|ma-ca-co 🐵|ma-çã 🍎|ma-pa 🗺️|mei-a 🧦|mel 🍯|mi-lho 🌽|mo-to 🏍️|mo-ran-go 🍓|me-lan-ci-a 🍉|me-lão 🍈|mão ✋|mi-nho-ca 🪱|mo-e-da 🪙|mon-ta-nha ⛰️|mo-chi-la 🎒|mar-te-lo 🔨|mos-ca 🪰|mos-qui-to 🦟|ma-go 🧙|me-da-lha 🏅|me-ni-no 👦|me-ni-na 👧|mi-cro-fo-ne 🎤
na-vi-o 🚢|nu-vem ☁️|ni-nho 🪺|na-riz 👃|nin-ja 🥷|noi-te 🌃
o-vo 🥚|o-lho 👁️|o-ve-lha 🐑|os-so 🦴|ó-cu-los 👓|on-ça 🐆|o-re-lha 👂|ô-ni-bus 🚌|ou-ri-ço 🦔
pa-to 🦆|pi-pa 🪁|pi-po-ca 🍿|pe-ra 🍐|pé 🦶|pei-xe 🐟|pão 🍞|pa-ne-la 🍲|pi-a-no 🎹|por-co 🐷|por-ta 🚪|pra-to 🍽️|prai-a 🏖️|pin-guim 🐧|pe-ru 🦃|pan-da 🐼|pa-vão 🦚|pa-pa-gai-o 🦜|pol-vo 🐙|pe-pi-no 🥒|pi-lha 🔋|pi-men-ta 🌶️|pin-cel 🖌️|pre-sen-te 🎁|pês-se-go 🍑|pás-sa-ro 🐦|pin-ti-nho 🐤|pon-te 🌉|pe-na 🪶|pi-ru-li-to 🍭|pu-dim 🍮|pen-te 🪮
quei-jo 🧀|qua-dro 🖼️|qua-tro 4️⃣
ra-to 🐭|rá-di-o 📻|ro-da 🛞|ro-bô 🤖|re-ló-gi-o ⌚|ro-sa 🌹|rai-o ⚡|ra-po-sa 🦊|ra-i-nha 👸|ros-qui-nha 🍩
sa-po 🐸|si-no 🔔|so-fá 🛋️|sol ☀️|sor-ve-te 🍦|sa-pa-to 👞|su-co 🧃|sa-bo-ne-te 🧼|se-ta ➡️|se-rei-a 🧜‍♀️|sa-la-da 🥗|san-du-í-che 🥪
te-le-fo-ne ☎️|ti-gre 🐯|to-ma-te 🍅|tu-ba-rão 🦈|tar-ta-ru-ga 🐢|trem 🚆|tê-nis 👟|te-sou-ra ✂️|ta-co 🌮|te-le-vi-são 📺|tam-bor 🥁|tra-tor 🚜|ti-jo-lo 🧱|tu-li-pa 🌷|tei-a 🕸️|to-ma-da 🔌|te-cla-do ⌨️|tro-féu 🏆
u-va 🍇|ur-so 🐻|u-ni-cór-ni-o 🦄
va-ca 🐮|ve-la 🕯️|vi-o-li-no 🎻|vul-cão 🌋|ves-ti-do 👗|vas-sou-ra 🧹|vo-vó 👵|vo-vô 👴
wa-ffle 🧇|wi-fi 📶|Wan-da 👩
xí-ca-ra 🍵|xa-drez ♟️|xam-pu 🧴
ya-ki-so-ba 🍜|yo-ga 🧘|Yas-min 👧🏽
ze-bra 🦓|ze-ro 0️⃣|zan-ga-do 😠`;

export type Word = {
  text: string; emoji: string; syllables: string[]; initial: string; count: number;
  patterns: Pattern[]; sound: string; level: 1 | 2 | 3;
};
export const words: Word[] = RAW.trim().split(/[|\n]/).map((line) => {
  const [syl, emoji] = line.trim().split(' ');
  const syllables = syl.split('-');
  const text = syllables.join('');
  const patterns = patternsOf(text);
  const special = patterns.filter((p) => p.length > 1).length;
  return {
    text, emoji, syllables, count: syllables.length, patterns,
    initial: text[0].normalize('NFD')[0].toUpperCase(), sound: soundClass(text),
    level: special === 0 && syllables.length <= 2 ? 1 : special <= 1 && syllables.length <= 3 ? 2 : 3,
  };
});
export const wordMap = new Map(words.map((w) => [w.text, w]));
export const W = (t: string) => { const w = wordMap.get(t); if (!w) throw new Error(`Palavra ausente: ${t}`); return w; };
/** Figuras que uma criança pode confundir: nunca aparecem juntas na mesma pergunta. */
const CONFUSE = [['fogo', 'raio'], ['menina', 'Yasmin', 'Wanda', 'vovó', 'boneca'], ['menino', 'bebê'], ['leite', 'copo', 'suco'], ['cachorro', 'lobo', 'raposa'], ['bala', 'pirulito'], ['corneta', 'violino', 'guitarra'], ['flor', 'rosa', 'tulipa', 'girassol'], ['casaco', 'camisa', 'vestido'], ['sapato', 'tênis', 'bota'], ['noite', 'ponte', 'lua'], ['escova', 'pente'], ['rainha', 'coroa'], ['café', 'xícara'], ['arroz', 'yakisoba'], ['navio', 'barco', 'canoa'], ['bode', 'boi', 'búfalo', 'vaca', 'ovelha'], ['balde', 'copo'], ['galo', 'galinha', 'peru', 'pintinho', 'pássaro'], ['águia', 'pássaro'], ['carro', 'kart'], ['medalha', 'troféu'], ['panela', 'prato'], ['caneta', 'lápis', 'pincel'], ['laranja', 'limão'], ['hotel', 'escola', 'casa', 'igreja', 'castelo'], ['praia', 'ilha'], ['mosca', 'mosquito', 'abelha', 'formiga'], ['pera', 'maçã', 'pêssego', 'cereja'], ['aranha', 'teia'], ['montanha', 'vulcão'], ['garfo', 'prato'], ['alface', 'salada'], ['água', 'chuva', 'nuvem'], ['foca', 'baleia', 'golfinho', 'tubarão', 'peixe'], ['lula', 'polvo'], ['amendoim', 'feijão']];
const confuseMap = new Map<string, Set<string>>();
for (const g of CONFUSE) for (const a of g) for (const b of g) if (a !== b) { if (!confuseMap.has(a)) confuseMap.set(a, new Set()); confuseMap.get(a)!.add(b); }
export const confusable = (a: string, b: string) => !!confuseMap.get(a)?.has(b);

/** Grupos de rima conferidos pelo som (vogal aberta/fechada), não só pela escrita. */
export const rhymes: string[][] = [
  ['gato', 'pato', 'rato', 'sapato', 'prato'], ['leão', 'limão', 'balão', 'pão', 'mão', 'avião', 'melão', 'dragão', 'coração', 'camarão', 'tubarão'],
  ['vela', 'janela', 'panela'], ['galinha', 'rainha', 'joaninha', 'rosquinha'], ['ilha', 'pilha'], ['abelha', 'ovelha', 'orelha'],
  ['caneta', 'borboleta', 'corneta'], ['seta', 'bicicleta'], ['uva', 'luva', 'chuva'], ['fada', 'escada', 'salada', 'tomada'], ['dente', 'presente', 'pente'],
  ['anel', 'mel', 'pincel', 'hotel'], ['castelo', 'martelo', 'cogumelo'], ['sol', 'caracol', 'girassol'], ['baleia', 'sereia', 'meia', 'teia'],
  ['golfinho', 'pintinho', 'ninho'], ['foca', 'pipoca', 'minhoca'], ['dado', 'cadeado', 'teclado'], ['lata', 'batata'], ['mala', 'bala'], ['cama', 'lhama'],
];
