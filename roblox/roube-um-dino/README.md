# Roube um Dino 🦕

Jogo de Roblox para até 6 jogadores. Os dinos passam na esteira vermelha; você compra, coloca na sua base e eles rendem
dinheiro. Também dá para invadir a base dos outros e levar o dino embora, se você chegar em casa antes de tomar uma raquetada.

- 24 dinos em 8 raridades (Comum, Incomum, Raro, Épico, Lendário, Mítico, Divino, Secreto) e 3 mutações (Dourado, Diamante, Arco-íris).
- O brilho cresce com a raridade: comum não tem nada; o Secreto tem anéis arco-íris, cristais girando, coluna de luz, contorno e onda no chão.
- Tranca da base, raquete, renascimento, Dinodex, eventos (meteoros, febre dourada, liquidação) e salvamento.

Imagens em `docs/previa/`. Elas foram desenhadas fora do Roblox, com as mesmas peças e cores do jogo: a forma é fiel, mas luz e brilho no Roblox ficam um pouco diferentes.

## Abrir e jogar

1. Instale o **Roblox Studio** (grátis) em <https://create.roblox.com>.
2. Dê dois cliques em `build/RoubeUmDino.rbxlx`, ou use **File > Open from File** no Studio.
3. Aperte **Play** (F5). Não precisa instalar mais nada.

O mapa é montado por código quando o jogo começa, então é normal ver o mundo vazio antes do Play.

| Ação | Como |
|---|---|
| Comprar | Chegue perto de um dino na esteira e segure **E** (ou o botão na tela) |
| Coletar | Pise na placa dourada na frente do dino |
| Trancar a base | Pise no botão vermelho na entrada |
| Roubar | Numa base destrancada, segure **E** perto do dino e leve até a sua base |
| Defender | Pegue a **Raquete** (tecla 1) e clique perto do ladrão |
| Vender | Segure **F** perto de um dino seu |

## Testar o roubo com 2 jogadores

1. Na barra de cima do Studio, abra a lista de modos de teste (ao lado do Play) e escolha **Server & Clients**.
2. Escolha **2** clientes e inicie. Abrem três janelas: o servidor e dois jogadores.
3. Compre um dino em uma janela, espere a tranca inicial (30 s) acabar e roube com a outra.
4. Termine com **End Session**.

Nesse modo nada é salvo, de propósito.

## Publicar e ligar o salvamento

1. **File > Publish to Roblox**, crie uma experiência nova e dê o nome.
2. **File > Experience Settings > Security**: ligue **Enable Studio Access to API Services**. Isso só é necessário para o salvamento funcionar *dentro do Studio*; no jogo publicado ele já funciona.
3. No painel <https://create.roblox.com>, abra a experiência, entre no place e confira **máximo de jogadores = 6** (há 6 bases; um sétimo jogador é recusado com aviso).
4. Teste entrar, comprar, sair e voltar. Só depois deixe a experiência pública. O Roblox pede para responder um questionário de classificação.

Sem acesso à API o jogo funciona, mas avisa que o progresso não será salvo.

## Mudar preços e adicionar dinos

No Studio, os arquivos ficam em **ReplicatedStorage > Shared**. Edite, salve e aperte Play.

- **Preço e renda de cada dino**: `DinoCatalog`, campos `preco` e `renda`.
- **Chance de cada raridade e força dos efeitos**: `Raridades`. Os campos `peso` devem somar 100.
- **Velocidade da esteira, tranca, raquete, eventos, dinheiro inicial, volume**: `Config`.
- **Custo dos renascimentos**: `Economy`, tabela `RENASCIMENTOS`.

Para um dino novo: copie uma linha do `DinoCatalog`, troque o `id` e o `nome`, e crie em `Especies` um desenho com o mesmo `id` (o mais fácil é copiar um dos existentes e mudar cores e enfeites). **Nunca mude o `id` de um dino depois de publicar**: é por ele que o jogo reconhece os dinos salvos.

## O que ainda não foi testado

O jogo foi feito sem acesso ao Roblox Studio. Regras, dinheiro, roubo, salvamento e a execução dos scripts passaram em testes automáticos com um "Roblox de mentira", e o código passou na checagem de tipos. Falta conferir no Studio de verdade:

- [ ] O jogo abre e roda sem linhas vermelhas na janela **Output**.
- [ ] Partículas, anéis, coluna de luz e contornos aparecem e ficam bonitos (força em `Raridades`).
- [ ] Os sons tocam. São sons embutidos do Roblox, não confirmados; se algum faltar, só fica mudo (`Sons`, em StarterPlayerScripts > Cliente).
- [ ] Letreiros e botões ficam legíveis no celular (use o emulador de dispositivos do Studio).
- [ ] O empurrão da raquete, a barreira da base e a velocidade do ladrão estão divertidos.
- [ ] Desempenho em celular fraco com 6 bases cheias. O botão **Efeitos: MÍN** alivia.
- [ ] Salvar e carregar numa experiência publicada.
- [ ] Opcional: em **Lighting**, coloque `LightingStyle` em **Soft**. O jogo tenta fazer isso sozinho, mas o Roblox pode não permitir por script.

Não há nada à venda por Robux: a monetização está desligada e sem nenhum produto configurado.

## Para quem programa

```
src/shared   catálogo, economia, desenho dos dinos, poses, efeitos, geometria do mapa
src/server   regras (Nucleo), salvamento, esteira, roubo, bases, raquete, eventos
src/client   animação, letreiros e prompts, bases, interface
tests/       testes em lune; motor-falso.luau executa servidor e cliente juntos
tools/       checar.sh (compila e testa tudo), exportar*.luau e previa.* (imagens)
```

- Recompilar com Rojo: `rojo build -o build/RoubeUmDino.rbxlx`. Se você editar direto no Studio, salve o arquivo do Studio e não recompile por cima.
- **Animação**: os dinos não usam Motor6D nem Animator. O servidor guarda só o estado de cada dino (atributos em `ReplicatedStorage.Dinos`); cada cliente monta as peças ancoradas e move tudo com `BulkMoveTo` a cada quadro. Assim não há solda nem física para dar errado, e o dino roubado não pesa no personagem.
- **Segurança**: o cliente só pede. Distância, dono, estado, tempo segurado e frequência são conferidos no servidor.
- `tools/previa.mjs` usa o three.js da pasta `vendor/` deste repositório e um Chromium com Playwright.
