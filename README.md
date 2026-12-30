# Mundo Mágico da Leitura

Aplicativo de alfabetização em português brasileiro, para crianças a partir de 5 anos, feito para o iPhone. A raposinha Luma acompanha a criança dos primeiros sons até as primeiras histórias. Sem cadastro, anúncios, rastreadores ou servidor: tudo fica no aparelho.

## Publicar no GitHub Pages

A raiz deste repositório já é o **app pronto**: não precisa instalar nem compilar nada.

1. Envie **todo** o conteúdo desta pasta para a branch `main` do repositório.
2. Em **Settings → Pages**, deixe *Source* em **Deploy from a branch**, branch `main`, pasta `/ (root)`, e salve.
3. Espere um ou dois minutos e abra `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`.

No plano gratuito, o Pages exige repositório público. O código fica visível, mas nenhum dado da criança passa por ele.

**Se aparecer só a tela de abertura:** a página serve uma versão antiga. Confira se o `index.html` da raiz foi substituído e recarregue.

## Instalar no iPhone

1. Abra o endereço no **Safari**.
2. Toque em **Compartilhar → Adicionar à Tela de Início → Adicionar**.
3. Abra pelo ícone, com internet, e espere cerca de um minuto na primeira vez, enquanto a voz é baixada. Depois, funciona sem internet.
4. Faça o primeiro acesso já pelo ícone. O Safari e o app instalado guardam progressos separados.

Atualizações: o app baixa a versão nova em segundo plano e a usa quando for fechado e aberto de novo, sem perder o progresso.

## O que há no app

| Parte | Conteúdo |
|---|---|
| 8 mundos | 70 fases com objetivo, pré-requisitos e critério de avanço (70% de acertos de primeira) |
| Aprender comigo | 26 letras: nome, som, dica de boca, três palavras, repetição (com gravação opcional) e desafio |
| Jogos | 12 jogos: caça-letras, que som é esse, memória, rimas, descubra a palavra, bingo, monte, complete, embaralhada, quiz, frase e escrita |
| Escrita | 52 letras com traçado guiado por ordem e direção, sílabas, palavras, cópia de frases e escrita livre |
| Biblioteca | 20 histórias ilustradas com 60 perguntas, e "Crie a sua história" |
| Banco | 282 palavras com figura e divisão silábica, 48 frases com pergunta, 12 frases de pontuação |
| Família | Resumo, tempo, acertos por área, habilidades, 8 brincadeiras fora da tela, ajustes, backup |

### Como o app decide o que mostrar

- **Só aparece o que já foi ensinado.** `src/content/phonics.ts` identifica os padrões de cada palavra (QU, NH, SS, R fraco, sons nasais…). Uma palavra só entra para leitura quando todos eles já foram apresentados.
- **Domínio pede evidência variada:** quatro respostas ou mais, 80% de acerto recente e pelo menos dois tipos de exercício.
- **Revisão discreta:** dois erros ou mais nas últimas cinco respostas fazem o conteúdo voltar, em outro formato, em até 30% da sessão e nos jogos livres. Um erro isolado não conta como dificuldade. Na própria sessão, o que foi errado reaparece duas perguntas depois.
- **Sem punição:** estrelas nunca são retiradas, não há cronômetro, ranking nem sequência de dias.

## Desenvolvimento

O código fica em `codigo-fonte/`.

```bash
cd codigo-fonte
npm install
npm run dev      # abre em http://localhost:5173
npm test         # confere conteúdo, etapas e cobertura de voz
npm run publicar # compila e atualiza a raiz do repositório
```

```
src/content   letras, palavras, frases, histórias, mundos, traçados, falas, brincadeiras
src/engine    gerador de exercícios, domínio, revisão e progressão
src/games     mecânicas (escolher, montar, memória, bingo, caça, traçado) e sessão
src/audio     tocador da voz, efeitos sonoros e índice dos áudios
src/storage   IndexedDB, cópia em localStorage, validação de backup
src/pages     telas
tools         geração da voz
```

### Acrescentar conteúdo

- **Palavra:** uma linha `sí-la-ba emoji` em `src/content/words.ts`. O resto é calculado.
- **Frase ou história:** nova linha em `sentences.ts` ou `stories.ts`.
- Depois, rode `npm test`. Ele avisa se faltar áudio. Sem o áudio, o app usa a voz do iPhone para aquela fala.
- Para gerar a voz: `npm run voz -- PASTA_DO_MODELO` (instruções em `tools/gerar-voz.py`). `tools/apurar-voz.py` é opcional: compara versões de cada fala e guarda a mais clara.

## Limites conhecidos

- **A voz é sintetizada**, com um modelo treinado em português do Brasil. Na conferência automática, 648 de 837 falas foram reconhecidas exatamente (lista em `tools/voz-conferida.json`). Os sons isolados das letras (`mmm`, `b`) são a parte mais delicada: ouça-os em *Família → Ajustes* e regrave com a sua voz os que quiser. As gravações não entram na cópia de segurança. No mesmo lugar dá para trocar pela voz brasileira do próprio aparelho.
- O conteúdo segue princípios do método fônico e temas da BNCC, mas **não foi revisado por pedagogo ou fonoaudiólogo**.
- O app foi testado em Chrome com telas de iPhone. O **teste em um iPhone real** (lista abaixo) ainda precisa ser feito.
- A Luma tem uma única ilustração. As reações vêm de movimento e pequenos símbolos, não de poses diferentes.
- O apoio não substitui a escola nem avaliação profissional.

## Conferir no iPhone

- [ ] Abre pelo ícone, em tela cheia, sem nada atrás do relógio ou da barra inferior
- [ ] A Luma fala após o primeiro toque
- [ ] Traçado com o dedo sem a página rolar
- [ ] Arrastar e tocar nas peças
- [ ] Modo avião: fechar, abrir e jogar
- [ ] Guardar e restaurar cópia
- [ ] Guardar certificado em Fotos
- [ ] Gravar a própria voz (permitir o microfone)

## Créditos

Voz: [Dii pt-BR, OpenVoiceOS](https://huggingface.co/OpenVoiceOS/pipertts_pt-BR_dii), [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/): os áudios em `voz/` são gratuitos **só para uso não comercial**. Fontes: Baloo 2, Nunito e ABeeZee, SIL Open Font License. Ícones: Lucide, ISC.
