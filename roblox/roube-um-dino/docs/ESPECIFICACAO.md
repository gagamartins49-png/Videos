# Roube um Dino — especificação técnica

Jogo original. Tudo em português do Brasil, dinos 100% feitos por código (sem assets externos).
Design, cores, dinos, preços e receitas de VFX: ver `REFERENCIAS.md` (fonte da verdade para valores).

## Loop
1. Dinos andam pela **esteira central**; aparecem por raridade ponderada, com preço em cima. Segurar E compra
   (dinheiro sai na hora) e o dino vai andando até um pedestal livre da base do comprador.
2. Cada dino no pedestal gera $/s, que acumula no pedestal; pisar na placa de coleta recolhe.
3. Outro jogador segura E num dino alheio (base destrancada) e o **carrega na cabeça**, mais lento. Chegando na
   própria base, o dino é dele. Dono é avisado e pode derrubar o ladrão com a **raquete** (tool inicial); o dino
   volta ao dono. Ladrão que morre/sai/é atingido perde o roubo.
4. Botão no chão da base **tranca** por tempo limitado (aumenta com renascimento), com recarga visível.
   A tranca expulsa intrusos e não prende ninguém dentro.
5. Vender dino, **renascer** (custa dinheiro + dinos; dá multiplicador, tranca mais longa, mais pedestais),
   mutações raras (dourado, diamante, arco-íris) que multiplicam renda e VFX, evento global periódico, índice (Dinodex).
6. 6 bases por servidor (MaxPlayers 6; configurar no projeto/README).

## Estrutura (Rojo)
- `default.project.json` → `build/RoubeUmDino.rbxlx` (place completo, abre e joga sem passos extras).
- `src/shared` Config, DinoCatalog, DinoBuilder (monta o Model), VfxBuilder (por raridade), Economy (funções PURAS), Format, Remotes.
- `src/server` serviços: Data, Plot, Conveyor, Steal, Rebirth, Combat, Event. `src/client`: DinoAnimator, Vfx, UI, câmera/feedback.
- Mapa gerado por código no servidor.

## Regras inegociáveis
- Servidor é a autoridade: dinheiro, compra, roubo, coleta. Cliente só pede. Todo remote valida tipo, distância,
  estado, posse e rate limit. NaN/inf rejeitados.
- Dino nunca duplica nem some: um único estado autoritativo por dino (belt / walking / placed / carried) com
  transições atômicas. Duas compras ou dois roubos simultâneos: só um ganha. Dono que sai durante um roubo e ladrão
  que sai carregando têm resultado definido e salvo.
- DataStore com UpdateAsync, trava de sessão, retry, autosave, BindToClose; se o carregamento falhar, NÃO salvar
  por cima. Sem acesso à API no Studio (place não publicado) o jogo funciona em memória, avisando. IDs estáveis.
- Animação e partículas no cliente, com corte por distância; servidor só move raízes. Orçamento móvel da REFERENCIAS.
  Highlight só para os tiers mais altos e dentro do limite.
- Efeitos crescem **estritamente** com a raridade; o comum não tem aura, o topo é espetacular e reconhecível de longe.
- Nenhum asset id inventado. Só texturas/sons `rbxasset://` incluídos no Roblox, ou sem som. Monetização: nenhuma;
  deixar tabela de IDs vazia e desligada.
- `--!strict` onde for prático. UI utilizável em celular (escala, alvos grandes) e botões de toque.

## Dinos: qualidade visual
Fofos, polidos, chibi: cabeça grande, olhos grandes com brilho, bochechas, barriga clara, cores harmoniosas, sombras
suaves. Cada espécie com **silhueta** própria (chifres, placas, pescoço, vela, asas, crista). Nada flutuando,
atravessando ou assimétrico por engano; pés no chão; olhos visíveis de frente e de lado.

## Verificação disponível nesta máquina
Binários em `/tmp/claude-0/s/590666349822/scratchpad/bin`: rojo, lune, luau, luau-lsp (`analyze` com
`globalTypes.d.luau` e sourcemap do rojo), selene.
- Testes de lógica em lune (`tests/`): economia, pesos, máquina de estados do roubo, dados.
- Prévia visual (`tools/`): lune monta cada dino com os módulos reais, exporta as peças em JSON, e uma página three.js
  (`/home/user/Videos/vendor`) renderizada no Chromium/Playwright gera folha de contato. Olhar as imagens e corrigir.
  A prévia aproxima materiais/VFX; não é o motor do Roblox — dizer isso no README.
