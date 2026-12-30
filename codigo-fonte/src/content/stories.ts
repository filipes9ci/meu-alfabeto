import { textPatterns } from './sentences.ts';
import type { Pattern } from './phonics.ts';
export type Page = { text: string; scene: string };
export type Quiz = { q: string; options: { emoji: string; label: string }[] }; // a primeira opção é a correta
export type Story = { id: string; title: string; cover: string; hue: number; level: 1 | 2 | 3; pages: Page[]; quiz: Quiz[]; talk: string; patterns: Pattern[] };
const S = (n: number, level: 1 | 2 | 3, title: string, cover: string, hue: number, pages: string[], quiz: string[], talk: string): Story => {
  const pg = pages.map((p) => { const [text, scene] = p.split('|'); return { text, scene }; });
  return {
    id: `h${n}`, title, cover, hue, level, pages: pg, talk, patterns: textPatterns(pg.map((p) => p.text).join(' ')),
    quiz: quiz.map((x) => { const [q, ...o] = x.split('|'); return { q, options: o.map((y) => { const i = y.indexOf(' '); return { emoji: y.slice(0, i), label: y.slice(i + 1) }; }) }; }),
  };
};
export const stories: Story[] = [
  S(1, 1, 'O sapo e o bolo', '🐸🎂', 130, ['O sapo viu um bolo.|🐸👀🎂', 'O sapo comeu o bolo todo.|🐸😋', 'A vaca viu o sapo.|🐮👀🐸', 'O sapo ficou com a boca suja!|🐸🍫'],
    ['Quem comeu o bolo?|🐸 sapo|🐮 vaca|🐱 gato', 'O que o sapo viu primeiro?|🎂 bolo|⚽ bola|🌙 lua', 'Quem viu o sapo?|🐮 vaca|🐶 cachorro|🦆 pato'], 'O que o sapo podia ter feito com o bolo para a vaca ficar feliz?'),
  S(2, 1, 'A pipa do Beto', '🪁👦', 210, ['A pipa é do Beto.|👦🪁', 'A pipa subiu até a lua.|🪁🌙', 'A pipa caiu na lama.|🪁💦', 'Beto lavou a pipa.|👦🧼🪁'],
    ['De quem é a pipa?|👦 Beto|👵 vovó|🐸 sapo', 'Até onde a pipa subiu?|🌙 lua|🏠 casa|🌳 árvore', 'O que o Beto fez no fim?|🧼 lavou a pipa|😴 dormiu|🍽️ comeu'], 'Vocês já soltaram pipa? Como foi?'),
  S(3, 1, 'O gato no sofá', '🐱🛋️', 25, ['O gato subiu no sofá.|🐱🛋️', 'O menino pediu: — Sai, gato!|👦🗣️🐱', 'O gato deu um pulo.|🐱💨', 'O menino deitou com o gato.|👦🐱💤'],
    ['Onde o gato subiu?|🛋️ sofá|🌳 árvore|🚗 carro', 'Quem pediu para o gato sair?|👦 menino|👵 vovó|🐶 cachorro', 'O que o gato deu?|💨 um pulo|🎁 um presente|🎂 um bolo'], 'Por que será que o menino mudou de ideia?'),
  S(4, 1, 'A foca e a bola', '🦭⚽', 195, ['A foca viu uma bola.|🦭👀⚽', 'A bola caiu no lago.|⚽🌊', 'A foca nadou até a bola.|🦭🌊⚽', 'A foca jogou a bola até a lua!|🦭⚽🌙'],
    ['O que a foca viu?|⚽ bola|🐟 peixe|🎈 balão', 'Onde a bola caiu?|🌊 no lago|🛏️ na cama|🏠 na casa', 'Quem nadou?|🦭 foca|🐱 gato|🐔 galinha'], 'Que outro animal sabe nadar?'),
  S(5, 1, 'O macaco Tito', '🐵🍌', 45, ['O macaco Tito pegou a banana.|🐵🍌', 'Tito deu a banana ao pato.|🐵🤝🦆', 'O pato deu um abacate ao Tito.|🦆🥑🐵', 'Oba! Eu amo abacate!|🐵🥑💛'],
    ['O que o Tito pegou?|🍌 banana|🍎 maçã|🍇 uva', 'Quem ganhou a banana?|🦆 pato|🐸 sapo|🐘 elefante', 'O que o Tito ama?|🥑 abacate|🧀 queijo|🍕 pizza'], 'O que você gosta de dividir com os amigos?'),
  S(6, 2, 'A coruja e o rato', '🦉🐭', 260, ['A coruja mora no galho.|🦉🌳', 'O rato achou uma casa vazia.|🐭🏠', 'Choveu e a coruja ficou molhada.|🌧️🦉', 'Entre, coruja! A casa é sua.|🐭🏠🦉'],
    ['Onde a coruja mora?|🌳 no galho|🌊 no lago|🏰 no castelo', 'Quem achou a casa?|🐭 rato|🦉 coruja|🦊 raposa', 'O que o rato fez?|🏠 convidou a coruja|😡 brigou|😴 dormiu'], 'Como o rato foi um bom amigo?'),
  S(7, 2, 'A galinha Filó', '🐔🥚', 50, ['A galinha Filó fez um ninho.|🐔🪺', 'No ninho havia seis ovos.|🪺🥚', 'Um dia, os ovos racharam.|🥚💥', 'Piu, piu! Olha a família da Filó!|🐔🐤🐤'],
    ['Quem fez o ninho?|🐔 galinha|🐮 vaca|🐱 gato', 'O que havia no ninho?|🥚 ovos|🍎 maçãs|⚽ bolas', 'Quem saiu dos ovos?|🐤 pintinhos|🐸 sapos|🐟 peixes'], 'Que outros animais nascem de ovos?'),
  S(8, 2, 'O coelho e a cenoura', '🐰🥕', 100, ['O coelho achou uma cenoura.|🐰🥕', 'Ele puxou, puxou e ela não saiu.|🐰💪🥕', 'A ovelha e o cachorro ajudaram.|🐑🐶🐰', 'A cenoura saiu! O jogo foi puxar juntos.|🥕🎉'],
    ['O que o coelho achou?|🥕 cenoura|🍓 morango|🦴 osso', 'Quem ajudou o coelho?|🐑 ovelha e cachorro|🦁 leão|🐘 elefante', 'Como a cenoura saiu?|🤝 puxaram juntos|🌧️ choveu|😴 dormiram'], 'Quando você precisou de ajuda para conseguir algo?'),
  S(9, 2, 'A chave da raposa', '🦊🔑', 20, ['A raposa achou uma chave na rua.|🦊🔑', 'A chave não abria a casa dela.|🔑🏠', 'A chave não abria o carro do galo.|🔑🚗', 'A chave abriu uma caixa cheia de livros!|🔑📦📚'],
    ['O que a raposa achou?|🔑 chave|👑 coroa|🎈 balão', 'De quem era o carro?|🐓 do galo|🐸 do sapo|🐭 do rato', 'O que havia na caixa?|📚 livros|🍬 balas|👟 tênis'], 'Se você achasse uma caixa mágica, o que haveria nela?'),
  S(10, 2, 'O cachorro Pipoca', '🐶🍿', 40, ['Pipoca é um cachorro guloso.|🐶👅', 'Ele roeu o sapato do papai.|🐶👞', 'Papai olhou e falou: — Isso não é osso!|👨😮', 'Pipoca pediu carinho e levou um osso.|🐶🦴💛'],
    ['Quem é Pipoca?|🐶 um cachorro|🐱 um gato|🐔 uma galinha', 'O que Pipoca roeu?|👞 sapato|📖 livro|🪑 cadeira', 'O que Pipoca levou no fim?|🦴 um osso|🥕 uma cenoura|⚽ uma bola'], 'O que um cachorro precisa para ficar bem cuidado?'),
  S(11, 3, 'A Lua e a Estrela', '🌙⭐', 235, ['A lua olhou para o céu e viu uma estrelinha.|🌙👀⭐', '— Vamos passear? — perguntou a lua.|🌙💬', 'A estrela sorriu e brilhou mais forte.|⭐✨', 'As duas iluminaram a noite inteira.|🌙⭐🌌'],
    ['Quem convidou para passear?|🌙 a lua|⭐ a estrela|☀️ o sol', 'O que a estrela fez?|✨ brilhou|😢 chorou|😴 dormiu', 'O que elas iluminaram?|🌌 a noite|🌊 o mar|🏠 a casa'], 'O que dá para ver no céu da sua janela à noite?'),
  S(12, 3, 'O leão e o trovão', '🦁⛈️', 35, ['O leão era o mais valente da floresta.|🦁🌳', 'De repente, um trovão fez BUM!|⛈️💥', 'O leão tremeu e correu para a toca.|🦁💨', 'O ratinho segurou a pata dele: — Eu fico com você.|🐭🤝🦁'],
    ['O que assustou o leão?|⛈️ trovão|🐘 elefante|🔥 fogo', 'Para onde o leão correu?|🕳️ toca|🌊 rio|🏖️ praia', 'Quem ficou com o leão?|🐭 ratinho|🦒 girafa|🐢 tartaruga'], 'O que ajuda você quando sente medo?'),
  S(13, 3, 'O trem das frutas', '🚆🍉', 350, ['O trem partiu cheio de frutas.|🚆🍎🍌', 'Na ponte, a melancia rolou.|🌉🍉', 'O elefante segurou a melancia com a tromba.|🐘🍉', 'Todos comeram uma fatia bem doce.|🍉😋'],
    ['O que o trem levava?|🍎 frutas|📚 livros|🧸 brinquedos', 'Qual fruta rolou?|🍉 melancia|🍌 banana|🍇 uva', 'Quem segurou a fruta?|🐘 elefante|🐵 macaco|🐧 pinguim'], 'Qual fruta você colocaria nesse trem?'),
  S(14, 3, 'A tartaruga atrasada', '🐢🎉', 150, ['A tartaruga saiu cedo para a festa.|🐢🎉', 'No caminho, ajudou a formiga e o pássaro.|🐢🐜🐦', 'Quando chegou, a festa tinha acabado.|🐢😮', 'Mas os amigos esperavam com um bolo só para ela.|🎂🐢💛'],
    ['Para onde ia a tartaruga?|🎉 para a festa|🏫 para a escola|🏖️ para a praia', 'Quem ela ajudou?|🐜 a formiga e o pássaro|🦁 o leão|🐟 o peixe', 'O que os amigos guardaram?|🎂 um bolo|🎈 um balão|📖 um livro'], 'Por que os amigos esperaram por ela?'),
  S(15, 3, 'O dragão das bolhas', '🐉🫧', 285, ['O dragão Bento queria soltar fogo.|🐉🔥', 'Ele soprou, mas só saíram bolhas.|🐉🫧', 'As crianças riram e pularam para estourar todas.|👧👦🫧', 'Bento descobriu que ser diferente é divertido.|🐉💛'],
    ['O que saiu da boca do dragão?|🫧 bolhas|🔥 fogo|💧 água', 'O que as crianças fizeram?|🤸 pularam|😢 choraram|😴 dormiram', 'O que Bento descobriu?|💛 ser diferente é divertido|🔑 uma chave|🏰 um castelo'], 'O que você faz de um jeito só seu?'),
  S(16, 3, 'O urso e o mel', '🐻🍯', 42, ['O urso Bruno sentiu cheiro de mel.|🐻👃🍯', 'Subiu na árvore bem devagar.|🐻🌳', '— Por favor, posso provar? — pediu às abelhas.|🐻💬🐝', 'As abelhas gostaram da educação e deram um pote.|🐝🍯🐻'],
    ['Do que o urso sentiu cheiro?|🍯 mel|🌸 flor|🍞 pão', 'Onde ele subiu?|🌳 na árvore|🪜 na escada|⛰️ na montanha', 'Por que ganhou o mel?|🙏 pediu com educação|💨 correu|😡 brigou'], 'Quais são as palavras mágicas da sua família?'),
  S(17, 3, 'A formiga forte', '🐜💪', 10, ['A formiga encontrou uma folha enorme.|🐜🍃', '— É muito grande para você — disse o grilo.|🦗💬', 'Ela chamou dez amigas para ajudar.|🐜🐜🐜', 'Juntas, levaram a folha até o formigueiro.|🐜🍃🏠'],
    ['O que a formiga encontrou?|🍃 folha|🍬 bala|🪙 moeda', 'Quem duvidou da formiga?|🦗 grilo|🐸 sapo|🐶 cachorro', 'Quem ajudou a formiga?|🐜 as amigas|🐘 o elefante|👧 a menina'], 'O que fica mais fácil quando fazemos juntos?'),
  S(18, 3, 'O pinguim voador', '🐧✈️', 200, ['O pinguim Nino sonhava em voar.|🐧💭', 'Bateu as asas, mas não saiu do chão.|🐧❄️', 'Então mergulhou no mar azul.|🐧🌊', 'Embaixo da água, parecia voar entre os peixes!|🐧🐟✨'],
    ['Qual era o sonho de Nino?|✈️ voar|🍽️ comer|🎸 tocar', 'Onde ele mergulhou?|🌊 no mar|🛁 na banheira|☁️ na nuvem', 'Quem estava embaixo da água?|🐟 peixes|🦁 leões|🐔 galinhas'], 'Em que você é muito bom?'),
  S(19, 3, 'A semente da Luma', '🦊🌱', 110, ['Luma plantou uma semente no jardim.|🦊🌱', 'Todo dia ela regava e cantava.|🦊💧🎵', 'O sol brilhou, a chuva caiu e o broto cresceu.|☀️🌧️🌿', 'Um girassol amarelo sorriu para ela.|🌻🦊'],
    ['O que Luma plantou?|🌱 semente|🪙 moeda|🔑 chave', 'O que ela fazia todo dia?|💧 regava|😴 dormia|🏃 corria', 'O que nasceu?|🌻 girassol|🍄 cogumelo|🌵 cacto'], 'O que podemos plantar juntos em um copinho?'),
  S(20, 3, 'O livro mágico', '📖✨', 265, ['Na floresta, Luma achou um livro sem letras.|🦊📖', 'Cada palavra que ela lia aparecia na página.|📖✨', 'Ela escreveu amigo e surgiu um coelho.|🐰💛', 'Agora é a sua vez: que palavra você quer escrever?|✏️👧👦'],
    ['O que Luma achou?|📖 livro|🗺️ mapa|🎁 presente', 'Quem surgiu na história?|🐰 coelho|🐻 urso|🐊 jacaré', 'Qual palavra ela escreveu?|💛 amigo|🍞 pão|🌙 lua'], 'Que palavra você escreveria no livro mágico?'),
];
/** Peças do "Crie a sua história" (produção de pequenas histórias). */
export const maker = {
  who: [['🐱', 'Era uma vez um gato curioso.'], ['👸', 'Era uma vez uma rainha.'], ['🤖', 'Era uma vez um robô engraçado.'], ['🦁', 'Era uma vez um leão.'], ['🧚', 'Era uma vez uma fada.'], ['🐸', 'Era uma vez um sapo.']],
  where: [['🏖️', 'Tudo aconteceu na praia.'], ['🏰', 'Tudo aconteceu em um castelo.'], ['🌳', 'Tudo aconteceu na floresta.'], ['🚀', 'Tudo aconteceu no espaço.'], ['🏫', 'Tudo aconteceu na escola.'], ['🌋', 'Tudo aconteceu perto de um vulcão.']],
  what: [['🎁', 'De repente, apareceu um presente.'], ['🌧️', 'De repente, começou a chover.'], ['🗺️', 'De repente, apareceu um mapa.'], ['🐉', 'De repente, chegou um dragão.'], ['🎂', 'De repente, apareceu um bolo gigante.'], ['🔑', 'De repente, apareceu uma chave dourada.']],
  end: [['💛', 'No fim, todos viraram amigos.'], ['🎉', 'No fim, todos fizeram uma festa.'], ['😴', 'No fim, todos dormiram felizes.'], ['😂', 'No fim, todos deram muita risada.']],
} as Record<'who' | 'where' | 'what' | 'end', [string, string][]>;
