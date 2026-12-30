import { patternsOf, type Pattern } from './phonics.ts';
/** Palavrinhas de apoio: muito frequentes, sempre narradas, aceitas antes de o padrão ser ensinado. */
export const SUPPORT = new Set(['um', 'uma', 'com', 'em', 'não', 'é', 'e', 'que', 'está']);
export const textPatterns = (t: string): Pattern[] =>
  [...new Set(t.toLowerCase().split(/[^\p{L}]+/u).filter((w) => w && !SUPPORT.has(w)).flatMap(patternsOf))];
export type Sentence = { id: string; text: string; scene: string; q: string; answer: string; wrong: string[]; patterns: Pattern[] };
const RAW = `
O pato nada.|🦆🌊|Quem nada?|🦆|🐱 🐸
A vaca come.|🐮🌿|Quem come?|🐮|🐵 🐶
O macaco pula.|🐵🌴|Quem pula?|🐵|🐘 🐢
O sapo pula na lama.|🐸💦|Quem pula na lama?|🐸|🐰 🐱
A boneca é da menina.|🪆👧|De quem é a boneca?|👧|👴 🐶
O boi bebe.|🐂💧|Quem bebe?|🐂|🐓 🦋
Vovó toma café.|👵☕|O que a vovó toma?|☕|🥛 🧃
O bebê toma leite.|👶🥛|O que o bebê toma?|🥛|☕ 🍵
A fada voa.|🧚✨|Quem voa?|🧚|🐸 👦
O menino come batata.|👦🥔|O que o menino come?|🥔|🍌 🍰
Papai lava o copo.|👨🥤|O que o papai lava?|🥤|👕 🚗
A foca viu a bola.|🦭⚽|O que a foca viu?|⚽|🎈 🐟
O gato viu o rato.|🐱🐭|Quem o gato viu?|🐭|🐶 🐦
O galo subiu na janela.|🐓🪟|Onde o galo subiu?|🪟|🛏️ 🌳
O mago viu o fogo.|🧙🔥|O que o mago viu?|🔥|💧 🌙
O menino joga bola.|👦⚽|O que o menino joga?|⚽|🎲 🪁
A menina comeu abacaxi.|👧🍍|O que a menina comeu?|🍍|🍉 🍎
O foguete subiu até a lua.|🚀🌙|Até onde o foguete subiu?|🌙|🏠 🌳
O peixe nadou no lago.|🐟🌊|Quem nadou no lago?|🐟|🐱 🐦
Vovó pegou o leque.|👵🪭|O que a vovó pegou?|🪭|🔑 👓
O rato pegou o queijo.|🐭🧀|O que o rato pegou?|🧀|🍞 🍎
O cavalo pulou a caixa.|🐴📦|O que o cavalo pulou?|📦|🪑 🌳
A girafa comeu a folha.|🦒🍃|O que a girafa comeu?|🍃|🍌 🧀
A galinha saiu do ninho.|🐔🪺|De onde a galinha saiu?|🪺|🏰 🛏️
A coruja mora na casa velha.|🦉🏚️|Quem mora na casa velha?|🦉|🐘 🐟
O coelho achou a cenoura.|🐰🥕|O que o coelho achou?|🥕|🍓 ⚽
O cachorro roeu o osso.|🐶🦴|O que o cachorro roeu?|🦴|🥕 👞
A raposa achou a chave.|🦊🔑|O que a raposa achou?|🔑|🎁 🪙
O jacaré fechou a boca.|🐊👄|Quem fechou a boca?|🐊|🐔 🐵
A chuva molhou a rosa.|🌧️🌹|O que a chuva molhou?|🌹|📖 🔥
O carro parou na rua.|🚗🛣️|O que parou na rua?|🚗|🚢 ✈️
A abelha pousou na rosa.|🐝🌹|Onde a abelha pousou?|🌹|🎩 🍕
A ovelha bebe água.|🐑💧|O que a ovelha bebe?|💧|🥛 🧃
A minhoca mora no buraco.|🪱🕳️|Quem mora no buraco?|🪱|🐋 🦅
O leão dormiu no sol.|🦁☀️|Quem dormiu no sol?|🦁|🐧 🐟
O elefante tomou banho de chuva.|🐘🌧️|Quem tomou banho de chuva?|🐘|🐱 🐔
O dragão soltou fogo.|🐉🔥|O que o dragão soltou?|🔥|🫧 🌸
A estrela brilha no céu.|⭐🌌|O que brilha no céu?|⭐|🐟 🌷
O trem passou na ponte.|🚆🌉|Onde o trem passou?|🌉|🏖️ 🌋
A tartaruga leu um livro.|🐢📖|O que a tartaruga leu?|📖|🗺️ ✉️
O pinguim escorregou no gelo.|🐧🧊|Quem escorregou no gelo?|🐧|🦁 🐵
A borboleta pousou na flor.|🦋🌸|Onde a borboleta pousou?|🌸|🚗 🎂
O urso encontrou o mel.|🐻🍯|O que o urso encontrou?|🍯|🍕 🔑
O barco navega no mar.|⛵🌊|O que navega no mar?|⛵|🚲 🚆
O panda comeu bolo de morango.|🐼🍰|De que era o bolo?|🍓|🍌 🥕
A formiga carrega uma folha.|🐜🍃|O que a formiga carrega?|🍃|🧳 📦
A rainha perdeu a coroa.|👸👑|O que a rainha perdeu?|👑|👢 🔑
O robô dança na festa.|🤖🎉|Quem dança na festa?|🤖|🐢 👴`;
export const sentences: Sentence[] = RAW.trim().split('\n').map((l, i) => {
  const [text, scene, q, answer, wrong] = l.split('|');
  return { id: `f${i + 1}`, text, scene, q, answer, wrong: wrong.split(' '), patterns: textPatterns(text) };
});
/** Pontuação: a voz muda conforme o sinal. */
export const punctuation: { id: string; text: string; mark: '.' | '?' | '!' }[] = [
  'Cadê o gato?', 'Que bolo gostoso!', 'A lua é bonita.', 'Você quer suco?', 'Viva, eu consegui!', 'O cachorro dormiu.',
  'Quem comeu a banana?', 'Que susto!', 'A vovó fez um bolo.', 'Vamos brincar?', 'Que flor linda!', 'O pão está na mesa.',
].map((text, i) => ({ id: `pt${i + 1}`, text, mark: text.slice(-1) as '.' }));
/** Mini-frases para copiar com o dedo. */
export const copySentences = ['EU LI', 'O GATO', 'A LUA', 'EU AMO', 'VIVA'];
