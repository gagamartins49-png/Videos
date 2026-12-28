# Revisão independente

Li todo o `src/`, a especificação, as referências e os testes, e conferi na documentação oficial (`Roblox/creator-docs`) os pontos
que um "Roblox de mentira" não pega. **O jogo continua sem nunca ter rodado no motor real.** "Corrigido" aqui significa
corrigido no código e, onde há teste, conferido no motor falso.

## Grave

| Achado | Onde | Situação |
|---|---|---|
| **Vazamento de memória no cliente.** A conexão do atributo `Rev` nunca era desligada e segurava o dino inteiro (cerca de 50 peças). Nasce um dino a cada 3 s, ou seja, até uns 1.200 por hora presos na memória. | `src/client/DinoAnimator.luau:315-333` | Corrigido: desconecta ao sair. |
| **Dino refém.** O ladrão podia ficar parado longe com o dino para sempre; o dono ficava sem ele e também sem poder renascer. | `src/server/StealService.luau:165`, `Config.ROUBO.TEMPO_MAX` | Corrigido: 60 s sem entregar e o dino volta. Com teste. |
| **Interface sobreposta no celular.** Em 844×390 com entalhe, anúncio, avisos e dica cobriam o dinheiro e os botões. | `src/client/UI.luau:33-73` | Corrigido: o que é central vai para o vão livre. `tests/tela.teste.luau` confere 6 telas, com e sem o botão SOLTAR. |
| **Celular em pé.** O padrão do Roblox (`Sensor`) permite retrato, onde a interface não cabe. | `default.project.json:64` | Corrigido: `LandscapeSensor`. |

## Médio

| Achado | Onde | Situação |
|---|---|---|
| Esteira vazia no primeiro Play: cerca de 30 s até um dino chegar à base do meio. | `src/server/ConveyorService.luau:51` | Corrigido: começa com 21 dinos comuns e incomuns, metade paga pelo dinheiro inicial. Com teste. |
| Base cheia ao roubar mostrava "Segure o botão até o fim", motivo errado. | `src/server/StealService.luau:102,122` | Corrigido: avisa na hora o motivo verdadeiro. Com teste. |
| O cliente contava com `Rev` ser o último atributo a chegar. A documentação diz que a ordem de replicação não é garantida (só "geralmente" para mudanças do mesmo tipo). | `src/client/DinoAnimator.luau:315` | Corrigido: lê tudo um passo depois, uma vez por leva. |
| Nascimento em `SpawnLocation` sorteado, até em base alheia trancada, antes do teleporte para casa. | `src/server/PlotService.luau:25` | Corrigido: `RespawnLocation`. Com teste. |
| Ao fechar o servidor, a saída roda duas vezes (`PlayerRemoving` e `BindToClose`). Só a ordem de retomada impedia a segunda de soltar a trava antes da gravação final. | `src/server/DataService.luau:166` | Corrigido por prevenção. O teste novo cobre o caminho, mas também passava no código antigo: não reproduzi perda real. |
| Celular desenhava os cerca de 130 dinos do servidor cheio, mesmo do outro lado do mapa. | `src/client/DinoAnimator.luau:374` | Corrigido: até Épico, some além de 140 studs. Lendário para cima continua visível. Com teste. |

## Leve

- Rexito dourado mostrava $1/s rendendo 1,5: `Format.renda` (`src/shared/Format.luau:42`). Corrigido, com teste.
- `string.upper` não conhece acento: aparecia "LENDáRIO", "MíTICO" e "ARCO-íRIS" em avisos e letreiros. `Format.maiusculas` (`src/shared/Format.luau:33`). Corrigido, com teste.
- Botão do controle ficava em Y depois que um dino seu mudava de dono: `src/client/Letreiros.luau:108`. Corrigido.
- Sombra de contato flutuava como um prato na cabeça do ladrão: `src/shared/VfxBuilder.luau:309`. Corrigido.
- Em 1920×1080 os avisos cobriam 6 px da dica. Corrigido junto com a interface.
- A folha de prévia repetia um dino antigo na célula vazia: `tools/previa.html:50`. Corrigido.

## Visual

Refeitos em `src/shared/Especies.luau`:

- **Pterossauros** (203): de frente a asa parecia um braço fino; agora a membrana aparece.
- **Assombrauro** (682): era o mais sem graça para um Mítico; ganhou cabeça de fantasma enrolada com ponta acesa, manchas e barra na saia.
- **O Primórdio** (799): asas grandes; placas redondas no lugar de quadrados tortos.
- **Joinha** (483): o polegar parecia chifre na mão; agora é da cor da pele, com unha.
- **Cristaltops** (615): os chifres pareciam garfos.
- **Manchas** (249): levantavam na borda como tampas em Joinha e Cogutops.
- **Mutação Arco-íris** (`DinoBuilder.luau:117`): a mais rara (×6) quase não se notava; agora o corpo inteiro é arco-íris.

Opinião: os 24 são fofos, simétricos e fáceis de distinguir. A escada de efeitos cresce de verdade; Divino e Secreto se destacam muito.
Pontos fracos que ficaram: as pontas Neon (Solarex, Auroráctilo, gola do Cristaltops, costas do Magmarex) viram placas finas vistas de lado;
bípedes e quadrúpedes dividem o mesmo corpo; Incomum quase não difere de Comum (só brilhinhos, como pede a especificação).

## Segurança

Todos os remotes conferem tipo, taxa, estado, dono e distância; NaN e textos estranhos são recusados. O cliente nunca envia valor, preço ou alvo de golpe.
**Não corrigido:** o servidor não detecta teleporte nem velocidade alterada em geral. Um trapaceiro pode aparecer ao lado de um dino para comprá-lo
ou começar um roubo. A entrega tem tempo mínimo compatível com a corrida, e a tranca vale no servidor.

## Riscos aceitos

- Queda do servidor entre a gravação de quem perdeu e a de quem ganhou um roubo perde o dino (a ordem evita cópia). Exceção rara: se o ladrão sair e for salvo
  antes do dono, e o servidor cair nesse instante, pode haver cópia.
- Queda sem fechar: o jogador espera até 5 min pela trava antiga.
- Pior caso de peças: cerca de 6.500 só de dinos, com 25 (celular) ou 60 (PC) animados por quadro. É a maior dúvida de desempenho.

## Verificações

- Rojo: compila. Tipos (luau-lsp): 0 erros.
- Selene: 0 erros, 1 aviso inofensivo (`self` sem uso em `Nucleo.slotLivre`). Só rodou com uma definição local da biblioteca do Roblox: o
  `selene src` do `tools/checar.sh` precisa baixar a lista de APIs e falhou nesta rede.
- Testes: arquivo 77/77, dados 26/26, economia 260/260, integração 84/84, núcleo 68/68 (60.000 ações aleatórias), interface 381/381, visual e mapa 54.226/54.226.
- Integração repetida 40 vezes, porque tem sorteio: 40/40.
- Ritmo simulado até o renascimento 1: mediana de 17 min.

## Conferir no Studio (nesta ordem)

1. Play: nenhuma linha vermelha no **Output**; você nasce na sua base, olhando para uma esteira já com dinos.
2. Comprar, coletar, trancar, vender. Depois, 2 jogadores: roubar, raquetada, roubo completo, base cheia.
3. Anéis: aparecem redondos no chão, vistos de cima e de lado? Usam `FaceCamera`, e a documentação não diz como um `Beam` curvo se comporta assim.
4. Neon, vidro, brilho (Bloom), coluna de luz e contorno. As partículas dependem de texturas embutidas não confirmadas.
5. Emulador de celular: textos, botão de pulo, barra de ferramentas e prompts.
6. Acentos nas fontes LuckiestGuy e FredokaOne ("Épico", "Lendário").
7. Força do empurrão, raquete na mão, posição do dino sobre a cabeça.
8. MicroProfiler em celular fraco com 6 bases cheias.
9. Publicado: entrar, comprar, sair, voltar; trocar de servidor rápido.
10. Os sons embutidos (se faltar algum, só fica mudo).
