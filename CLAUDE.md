# Projeto E Se — diretrizes visuais (valem para TODOS os vídeos)

Canal: TikTok @mundo_e_se, Instagram @_projeto_e_se. Vídeos verticais 9:16, 45–80 s, em português.
Precisa ser entendido sem som nos primeiros 3 s.

## Dois pilares e estilo
- **Simulação/física com número concreto** ("e se o oxigênio sumisse por 5 segundos?"): mundo low poly polido
  (formas arredondadas, pastel harmonioso, luz suave, sombras macias, profundidade). Protagonista = **robô-mascote**
  (cinza/azul simpático, "?" no peito) que sofre a simulação no corpo. Humanos só como silhuetas distantes, ícones
  ou diagramas. A consequência escala visualmente (termômetro, contador, gelo cobrindo a rua).
- **Fandom/história** (BTS, Billie Eilish, série "Como eles começaram"): personagens **chibi 3D fofos e polidos** —
  cabeça grande, rosto simples e expressivo (olhos grandes, boca definida), corpo pequeno, acabamento de boneco
  colecionável. Artista identificado por cabelo, roupa e cores, sem imitar rosto real, sem logo/foto/música original.
  Cada membro tem visual próprio e consistente entre episódios; apresentar um por vez em retrato individual antes de
  qualquer cena em grupo.

## Regras anti-estranheza (obrigatórias em toda cena)
1. No máximo 1 ou 2 personagens por cena, e eles **nunca se tocam** (nada de abraço, toca-aqui, multidão encostando,
   dança em grupo, 7 pessoas num dormitório). Grupo = retratos individuais ou fileira espaçada sem contato.
2. Uma ação simples por cena (andar, apontar, apertar botão, olhar o celular, sentar, levantar o braço). Se a narração
   diz "dançava", a imagem dança de verdade — ou muda a narração. Nunca pose congelada contradizendo o texto.
3. Braços afastados do tronco, mãos visíveis tipo luva, pernas proporcionais, pés no chão com sombra de contato.
4. Evitar: espelhos/reflexos, personagem deitado em beliche/cama, microfone/instrumento colado no rosto, objetos finos
   na mão (rédeas, cordas, talheres), animais com muitas patas em movimento (só de longe, em silhueta).
5. Enquadramento seguro: personagem inteiro no quadro com margem; nada importante no topo nem na base (UI do TikTok).
6. Nenhum texto dentro da cena 3D (placas, pôsteres, telas com palavras). Título, legenda e contadores só na camada 2D
   de edição. Telas de celular/computador: só ícones, corações e números grandes.
7. Consistência: mesmo cabelo, roupa e cores do início ao fim e entre episódios.
8. Câmera: movimento sutil (zoom lento, pan curto). Quem se mexe é o personagem e o mundo.

## Estrutura
- 0–3 s: gancho visual + pergunta com número concreto ou fato surpreendente.
- Meio: 4–6 cenas curtas, cada uma com uma informação nova e consequência visual maior que a anterior.
- Final: pergunta específica para comentar e, se for série, chamada da próxima parte.
- Narração curta e direta; legenda grande, fonte forte, alto contraste, longe das bordas.

## Checagem antes de entregar (se algo falhar, refazer a cena)
- Algum braço atravessa corpo ou outro personagem? Mão sumiu? Pé flutua?
- Algum rosto borrado, assimétrico ou sem feição?
- A ação da imagem combina com a narração daquela cena?
- Algum texto dentro da imagem ilegível ou cortado?
- Personagem inteiro no quadro, fora da zona da interface?

Ao receber um pedido de vídeo: confirmar em uma linha o pilar e o estilo (simulação/robô low poly ou fandom/chibi).

## Regras de produção já combinadas
- Voz pt-BR-AntonioNeural natural; nomes difíceis com grafia fonética em "texto", grafia correta em "legenda";
  números por extenso em "texto" e em dígitos na "legenda".
- **Volume: nenhum som (música, aplausos, tambores, multidão, explosão) pode ficar mais alto que a narração**, nem nas
  pausas. Toda trilha mistura com `audio/mix_seguro.py` (`mix_seguro(voice, bed, SR)`): fundo -14 dB durante a fala,
  -8 dB nas pausas, picos limitados; o log mostra "Mix seguro: pior trecho…" e o job falha se passar de -6 dB.
- Sempre conferir no log do job "Narração…" que início + duração final de cada fala < início da próxima; se não,
  cancelar o run, encurtar a fala e reenviar.
- Push em main e no branch de desenvolvimento da sessão; sem PR. Não baixar de YouTube/TikTok.
- Entrega: prévia + link do branch `entrega-*` + legenda sugerida. **Só a versão com narração** (sem a cópia
  "sem narração"), a não ser que o usuário peça as duas.
