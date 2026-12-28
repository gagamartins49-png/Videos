# Roube um Dino — bíblia de design e VFX

Marcas de confiança usadas em todo o documento:
- **[V]** verificado: li o texto oficial (repositório público `Roblox/creator-docs`, fonte do create.roblox.com).
- **[B]** visto só em resumo de busca; a página não abriu nesta rede. Tratar como indício, não como fato.
- **[P]** proposta nossa. Coerente no papel, **não testada no motor do Roblox**. Ajustar no Studio.

Tudo que não tiver marca é [P]. Unidades: studs, segundos, RGB 0–255. Frente do dino = **−Z**, chão = y 0.

## (a) Fontes e o que saiu de cada uma

Base dos docs: `https://github.com/Roblox/creator-docs/blob/main/content/en-us/` (abreviada `…/`).

| Fonte | O que tiramos |
|---|---|
| `…/reference/engine/classes/Highlight.yaml` | [V] Máx. **255** Highlights simultâneos por cliente; excedentes são ignorados em silêncio; `Enabled=false` ainda ocupa vaga, então **destruir** em vez de desligar. (O antigo "31" que circula em fóruns está desatualizado.) |
| `…/effects/particle-emitters.md` | [V] Até 400 partículas/s por emissor, **100/s no celular**; Lifetime máx. 20 s; custo vem de overdraw; formas Box/Sphere/Cylinder/Disc. |
| `…/reference/engine/classes/ParticleEmitter.yaml` | [V] LightEmission 0 = normal, 1 = aditivo; não ilumina o cenário (usar PointLight); Flipbook até 30 fps; Squash, ZOffset, LockedToPart, TimeScale existem. |
| `…/effects/beams.md` e `classes/Beam.yaml` | [V] Bézier cúbica: P1 = Att0 + CurveSize0 no **+X** de Att0; P2 = Att1 + CurveSize1 no **−X** de Att1. Sem textura = faixa sólida. Segments ≥ nº de keypoints − 1. |
| `…/reference/engine/enums/Material.yaml` | [V] **ForceField exige MeshPart com UV e textura**. Glass não refrata no celular. |
| `…/reference/engine/classes/SpecialMesh.yaml` | [V] `MeshType.Sphere` pode ser esticada em todos os eixos; colisão continua a da peça; o doc avisa que Material **não aparece corretamente** em SpecialMesh. |
| `…/reference/engine/classes/Motor6D.yaml` | [V] Usar **`Transform`**, não C0/C1, para animação própria; aplicado em lote após `PreSimulation`, mais eficiente. |
| `…/reference/engine/classes/WorldRoot.yaml` | [V] `BulkMoveTo` com `Enum.BulkMoveMode.FireCFrameChanged`; só usar se mover peças for gargalo comprovado. |
| `…/reference/engine/classes/RunService.yaml` | [V] `PreRender` (sucessor de RenderStepped) só no cliente e bloqueia o quadro; `PreSimulation` sucede Stepped. |
| `…/performance-optimization/improve.md` e `design.md` | [V] Exemplo de orçamento: < 1.000 draw calls e < 1.000.000 triângulos; partículas/decals não agrupam bem; **mudar propriedades de ParticleEmitter em tempo real pesa**; NPC não precisa de Humanoid; desligar CastShadow em peças pequenas/móveis; evitar transparência parcial em camadas. |
| `…/reference/engine/classes/Lighting.yaml`, `enums/LightingStyle.yaml` | [V] `Technology` está obsoleto e não é scriptável; usar `LightingStyle` (Soft/Realistic) + `PrioritizeLightingQuality`. |
| `…/environment/atmosphere.md`, `post-processing-effects.md` | [V] Glare só aparece com Haze > 0; Offset baixo pode mostrar o céu através de objetos. |
| `…/reference/engine/enums/Font.yaml`, `classes/UIStroke.yaml` | [V] FredokaOne e LuckiestGuy existem; animar `Thickness` de UIStroke em texto gera glifos a cada quadro (lento). |
| robloxapi.github.io/ref/class/ParticleEmitter.html | [B] `rbxasset://textures/particles/sparkles_main.dds` é a textura **padrão** do ParticleEmitter. |
| devforum 2885322 (recriar Fire) | [B] Existem `…/fire_main.dds` e `…/smoke_main.dds`. |
| devforum 45917 (textura de fumaça sumiu) | [B] Caminhos `rbxasset://` podem mudar sem aviso: o visual não pode depender só deles. |
| devforum 235916, 2315182 | [B] Transform em vez de C0; caminhada por seno sobre a pose original. |
| devforum sobre Neon/Bloom (2497344, 3276740) | [B] Neon multiplica a cor: cor escura quase não brilha; Threshold do Bloom útil entre 0,8 e 4, pouco acima de 1 evita céu estourado. O doc oficial só descreve 0–1. |
| devforum 333686, 2167959, 204507 | [B] Cartoon: pouca bloom, cor das peças importa mais que a luz, saturação levemente alta. |
| allthings.how, beebom, findingdulcinea, digitalcitizen, sportskeeda, techwiser (guias do jogo de maior sucesso do gênero) | [B] Números da seção seguinte. As fontes divergem entre si e o jogo muda sempre. |
| amnh.org (guia de ornitísquios), activewild.com | [B] Silhuetas: placas + cauda espinhosa, gola + 3 chifres, clava na cauda, crista tubular, vela dorsal. Dilofossauro e paquicefalossauro: conhecimento geral. |
| en.wikipedia.org/wiki/Chibi_(style), pmc.ncbi.nlm.nih.gov/articles/PMC3260535 | [B] Chibi: 2–3 cabeças de altura (cabeça = 1/3 a 1/2). Fofura: cabeça e olhos grandes, testa alta, bochechas, membros curtos e grossos. |
| cseweb.ucsd.edu CSE169_13 (locomoção) | [B] Caminhada com fases 0/.25/.5/.75; trote com pares diagonais em oposição. |

### O que faz o gênero funcionar (números de referência, todos [B])
- Renda inicial imediata e payback que cresce por tier: ~25 custa / 1 por s (25 s), ~2.000/15 (133 s), ~35.000/200 (175 s),
  ~80 M/325 mil (246 s). Copiamos a **forma** da curva, não a tabela.
- Tranca de 60 s, +10 s por renascimento (30 s ao entrar), segundo um único guia.
- Carregar deixa lento, desativa itens e **alerta o dono**; um golpe devolve o bicho.
- Garantia de lendário a cada 5 min e mítico a cada 15 min na esteira pública.
- Mutações: ouro ×1,25, diamante ×1,5, arco-íris ×10. Chances publicadas divergem; ignorar.
- Raridade se lê por: cor do nome no letreiro, preço/renda visíveis, brilho no corpo, anúncio global nos tiers altos.
- Motor emocional: todos veem o mesmo bicho raro passar, um compra, os outros planejam o roubo.

## (b) Raridades e receita de VFX (escala estrita)

| # | Tier | Cor principal | Cor secundária | Peso na esteira | Nome no letreiro |
|---|---|---|---|---|---|
| 1 | Comum | 168,178,186 | 214,220,226 | 50,0 | cor lisa |
| 2 | Incomum | 96,205,112 | 178,240,170 | 25,0 | cor lisa |
| 3 | Raro | 72,156,255 | 160,214,255 | 13,0 | cor lisa |
| 4 | Épico | 176,96,255 | 224,176,255 | 7,0 | gradiente parado |
| 5 | Lendário | 255,184,40 | 255,232,140 | 3,2 | gradiente parado |
| 6 | Mítico | 255,72,104 | 255,160,96 | 1,3 | gradiente deslizando |
| 7 | Divino | 92,240,232 | 255,246,196 | 0,4 | gradiente deslizando |
| 8 | Secreto | arco-íris (HSV) | 255,255,255 | 0,1 | arco-íris girando |

Pesos somam 100. Um dino a cada **3 s**, esteira a **4 studs/s**. Média: Divino a cada ~12,5 min, Secreto a cada ~50 min.
Garantia: se passarem 15 min sem tier ≥ 6, o próximo é Mítico.

### Orçamento por tier (cada coluna cresce ou empata; o conjunto cresce sempre)

| Tier | Partículas/s | Vivas (≈) | Anéis (2 Beams cada) | Orbitais | PointLight Brightness/Range | Highlight | Neon no corpo | Extra |
|---|---|---|---|---|---|---|---|---|
| Comum | 0 | 0 | 0 | 0 | – | não | 0 | só sombra de contato |
| Incomum | 2 | 2 | 0 | 0 | – | não | 0 | brilhinho raro |
| Raro | 5 | 6 | 1 | 0 | 0,6 / 7 | não | 0 | anel no chão |
| Épico | 10 | 14 | 1 | 0 | 0,9 / 9 | não | 1–2 peças | + partículas subindo |
| Lendário | 16 | 23 | 1 | 3 | 1,3 / 11 | não | 2–4 | + cristais em órbita |
| Mítico | 22 | 32 | 2 | 4 | 1,7 / 13 | contorno | 3–5 | + Trail nos orbitais, luz pulsante |
| Divino | 29 | 42 | 2 | 5 | 2,2 / 16 | contorno + fill 0,88 | 4–6 | + coluna de luz, auréola |
| Secreto | 36 | 52 | 3 | 6 | 2,8 / 20 | contorno + fill 0,80 | 5–8 | + matiz cíclico, onda de choque a cada 4 s |

### Receitas exatas

**Regras comuns.** Emissores ficam numa peça invisível `VfxCore` (Size = caixa do dino, CanCollide/CanQuery/CanTouch/CastShadow
false, Transparency 1). `S` = escala do dino. Tudo é criado no cliente. Luzes com `Shadows=false`.

**E1 "Brilho"** (tier 2+): `Texture rbxasset://textures/particles/sparkles_main.dds`; Shape Sphere; ShapeStyle Surface; ShapeInOut
Outward; Speed 0.2–0.6; Lifetime 0.9–1.4; Rotation 0–360; RotSpeed −40–40; LightEmission 0.6 (tier 2–4), 0.8 (5–6), 0.9 (7–8);
LightInfluence 0; LockedToPart true; ZOffset 0.4; Color = sequência secundária→principal.
Size: 0→0, 0.35→pico, 1→0. Transparency: 0→1, 0.2→0.1, 0.8→0.3, 1→1.

| Tier | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|
| Rate | 2 | 5 | 6 | 8 | 10 | 13 | 16 |
| Size pico (×S) | 0.35 | 0.42 | 0.48 | 0.55 | 0.62 | 0.70 | 0.80 |

**E2 "Subida"** (tier 4+; a energia sobe do chão): mesma textura; Shape Disc na base (Size.Y da peça-fonte 0.2); EmissionDirection Top;
Speed 1.5–2.6; Lifetime 1.4–2.0; Drag 0.6; Acceleration 0,0.8,0; SpreadAngle 8,8; LightEmission 0.8; LightInfluence 0;
Size 0→0.22·S, 1→0. Transparency 0→1, 0.15→0.15, 1→1. Rate: 4 / 8 / 12 / 16 / 20 nos tiers 4–8.

Tema por dino: trocar só a **cor** e a textura de E2: lava usa `fire_main.dds` (Size 0.5·S, LightEmission 0.9); gelo/fantasma/nuvem usa
`smoke_main.dds` (Size 0.7→1.3·S, Transparency mín. 0.75, Rate pela metade para compensar overdraw). [B: texturas]
A quantidade nunca passa da tabela do tier.

**Anel no chão** (tier 3+). Duas attachments opostas, raio `r`, sob o dino a y = 0.08; curva `h = 4r/3` faz um semicírculo quase perfeito
(ponto médio da Bézier = 0,75·h = r). As mesmas duas attachments servem às duas metades:
```lua
a0.CFrame = CFrame.fromMatrix(Vector3.new( r,0,0), Vector3.new(0,0, 1), Vector3.yAxis) -- +X local = +Z
a1.CFrame = CFrame.fromMatrix(Vector3.new(-r,0,0), Vector3.new(0,0,-1), Vector3.yAxis) -- +X local = -Z
-- beam1: Attachment0=a0, Attachment1=a1   beam2: Attachment0=a1, Attachment1=a0
-- ambos: CurveSize0=CurveSize1=4*r/3; Segments=20; FaceCamera=false; LightEmission=1; LightInfluence=0
```
A doc não diz em qual eixo a largura se estende com FaceCamera=false; **conferir no Studio** que a faixa fica deitada. Se ficar em pé, girar
as attachments 90° em torno do próprio X. Alternativa segura: FaceCamera=true com largura ≤ 0.2.

| Tier | Raio (×S) | Largura | Transparency do Beam | Giro (rad/s) |
|---|---|---|---|---|
| 3 | 2.4 | 0.14 | 0.45 constante | 0 |
| 4 | 2.5 | 0.18 | 0→0.15, 1→0.9 (cometa) | 0.8 |
| 5 | 2.6 | 0.22 | idem | 1.2 |
| 6 | 2.6 e 3.1 | 0.24 / 0.14 | idem | 1.5 e −1.0 |
| 7 | 2.7 e 3.3 | 0.28 / 0.18 | idem | 1.8 e −1.2 |
| 8 | 2.8, 3.4 e 4.0 | 0.32 / 0.22 / 0.14 | idem | 2.2, −1.5, 0.9 |

Gira-se a peça/attachment-mãe, não cada Beam. O anel do Raro é liso, por isso parado.

**Orbitais** (tier 5+): blocos Neon 0.28·S girados 45° em dois eixos (parecem diamantes) ou bolinhas, sem sombra.
Posição i de n: `ang = t*w + 2π·i/n`; `pos = (cos·R, H + 0.25·sin(1.7t + i), sin·R)`;
`R = 1.6·S`, `H = altura do dino + 0.4` (coroa acima da cabeça: órbita na altura do corpo atravessaria focinho e cauda).
`w`: 1.0 / 1.3 / 1.6 / 2.0 (tiers 5–8). Trail (6+): 2 attachments a ±0.12, Lifetime 0.35 / 0.45 / 0.6, Transparency 0.3→1, WidthScale 1→0, LightEmission 1.

**Highlight** (6+): DepthMode Occluded (não atravessa parede); OutlineColor principal; OutlineTransparency 0.35 / 0.2 / 0.05;
FillColor secundária; FillTransparency 1 / 0.88 / 0.80.

**Luz pulsante** (6+): `Brightness = base*(1 + 0.15*sin(2.2t))`. Luz no `VfxCore`, cor principal.

**Coluna de luz** (7+): 1 Beam vertical, FaceCamera true, do chão até 14 (Divino) / 40 (Secreto) studs, Width0 2.6·S, Width1 1.2·S,
Transparency 0→0.65, 1→1, LightEmission 1, sem textura. **Auréola** (7+): anel do chão repetido acima da cabeça com r = 0.9·S, largura 0.12.

**Matiz cíclico** (8 e mutação arco-íris): `Color3.fromHSV((os.clock()*0.12 + i*0.08) % 1, 0.55, 1)` nas peças de destaque, Highlight, luz e
Beams, a **10 Hz**, não a cada quadro. Não trocar a cor dos emissores (caro [V]): dar a eles uma ColorSequence arco-íris fixa.

**Onda de choque** (8): a cada 4 s, uma peça Cylinder Neon de altura 0.06 vai de diâmetro 2·S a 12·S em 0.7 s (Quad Out), Transparency 0.35→1.
Reusar a mesma peça. Na sequência, o dino faz o pulo de squash (seção d).

### Momentos
| Momento | Efeito |
|---|---|
| Entrar na esteira, tier 5 | brilho do portal + `Emit(20)` |
| Tier 6 / 7 / 8 | aviso no topo da tela 3 / 4 / 6 s; portal muda para a cor; no 8, ColorCorrection.TintColor vai a 235,225,255 e volta em 1,2 s |
| Compra | escala 1→1.18→1 em 0.35 s (Back Out) + `Emit(12)` dourado |
| Roubo iniciado | dono: borda vermelha pulsando + seta até o ladrão; ladrão: Highlight vermelho 255,70,70 |
| Coleta | moedinhas de UI voando ao contador, 6 no máximo |

### Mutações (uma por dino, sem empilhar)
| Mutação | Chance | Renda | Visual |
|---|---|---|---|
| Dourado | 4,0% | ×1,5 | corpo 255,205,72, Reflectance 0.12; +2 part./s |
| Diamante | 1,5% | ×2,5 | corpo 168,232,255, Reflectance 0.2; +4 part./s |
| Arco-íris | 0,3% | ×6 | matiz cíclico no destaque; +6 part./s |

Preço **não** muda com a mutação (é a sorte do comprador). Mutação não dá anel, coluna, contorno nem orbital: esses sinais pertencem ao tier.

## (c) Catálogo: 24 dinos

Cores: base / barriga / destaque. Payback = preço ÷ renda. Base anatômica: B bípede, Q quadrúpede, V voador (seção d).

| id | Nome | Tier | Espécie | Base RGB | Barriga RGB | Destaque RGB | Preço | $/s | Payback |
|---|---|---|---|---|---|---|---|---|---|
| rexito | Rexito | Comum | T-Rex (B) | 134,204,120 | 244,240,200 | 84,158,92 | 25 | 1 | 25 s |
| triquinho | Triquinho | Comum | Triceratops (Q) | 240,172,120 | 255,236,208 | 204,116,84 | 100 | 3 | 33 s |
| ligeirim | Ligeirim | Comum | Velociraptor (B) | 122,190,214 | 232,246,248 | 240,132,96 | 250 | 6 | 42 s |
| cabecudo | Cabeçudo | Comum | Paquicefalossauro (B) | 214,166,196 | 252,234,240 | 160,104,150 | 600 | 13 | 46 s |
| plaquito | Plaquito | Incomum | Estegossauro (Q) | 120,206,168 | 236,250,222 | 255,158,92 | 1.200 | 22 | 55 s |
| bicudim | Bicudim | Incomum | Pterodáctilo (V) | 255,150,134 | 255,234,214 | 98,120,190 | 2.200 | 38 | 58 s |
| bolotauro | Bolotauro | Incomum | Anquilossauro (Q) | 190,170,120 | 246,236,200 | 122,98,72 | 3.800 | 62 | 61 s |
| trombetim | Trombetim | Incomum | Parassaurolofo (B) | 250,206,96 | 255,246,212 | 226,104,86 | 6.000 | 95 | 63 s |
| pescocao | Pescoção | Raro | Braquiossauro (Q) | 112,164,236 | 226,240,255 | 70,104,190 | 10.000 | 140 | 71 s |
| cristinho | Dom Cristinho | Raro | Dilofossauro (B) | 90,196,188 | 230,250,226 | 248,96,120 | 16.000 | 215 | 74 s |
| velaventa | Velaventa | Raro | Espinossauro (B) | 86,132,206 | 224,232,250 | 255,170,80 | 25.000 | 325 | 77 s |
| joinha | Joinha | Raro | Iguanodonte (B) | 164,206,92 | 246,250,210 | 92,130,62 | 40.000 | 500 | 80 s |
| cogutops | Cogutops | Épico | Triceratops cogumelo (Q) | 246,226,206 | 255,248,236 | 232,72,84 | 85.000 | 950 | 89 s |
| gelossauro | Gelossauro | Épico | Estegossauro de gelo (Q) | 168,214,246 | 240,250,255 | 120,240,255 | 150.000 | 1.600 | 94 s |
| melraptor | Melraptor | Épico | Velociraptor abelha (B) | 255,196,64 | 255,240,190 | 92,62,52 | 260.000 | 2.650 | 98 s |
| magmarex | Magmarex | Lendário | T-Rex de lava (B) | 86,62,72 | 255,176,84 | 255,120,40 | 600.000 | 5.500 | 109 s |
| cristaltops | Cristaltops | Lendário | Triceratops de cristal (Q) | 196,160,244 | 246,236,255 | 255,140,230 | 1.100.000 | 9.600 | 115 s |
| trovactilo | Trovoáctilo | Lendário | Pterodáctilo de raio (V) | 74,88,150 | 214,224,250 | 255,236,96 | 2.000.000 | 16.500 | 121 s |
| galaxauro | Galaxauro | Mítico | Braquiossauro galáctico (Q) | 72,54,140 | 176,140,240 | 255,130,214 | 6.000.000 | 44.000 | 136 s |
| assombrauro | Assombrauro | Mítico | Espinossauro fantasma (B) | 190,240,226 | 240,255,250 | 96,255,190 | 12.000.000 | 84.000 | 143 s |
| solarex | Solarex | Divino | T-Rex solar (B) | 255,214,110 | 255,250,226 | 255,150,60 | 45.000.000 | 280.000 | 161 s |
| auroractilo | Auroráctilo | Divino | Pterodáctilo da aurora (V) | 196,250,240 | 255,255,250 | 170,140,255 | 90.000.000 | 530.000 | 170 s |
| buracorex | Buracorrex | Secreto | T-Rex buraco negro (B) | 38,30,58 | 104,76,160 | 255,170,80 | 400.000.000 | 2.000.000 | 200 s |
| primordio | O Primórdio | Secreto | Quimera arco-íris (Q) | 250,246,255 | 255,255,255 | HSV cíclico | 1.000.000.000 | 4.500.000 | 222 s |

Dinheiro inicial 100. Venda = 40% do preço. Renda final = base × mutação × renascimento.

### Traços por peças (limite: ver f)
- **Rexito**: cabeção, focinho largo, 2 dentinhos Wedge, bracinhos mínimos, 3 espinhos Ball pequenos nas costas.
- **Triquinho**: gola = Cylinder raso (espessura 0.35) atrás da cabeça + 5 bolinhas na borda; 2 chifres longos sobre os olhos e 1 curto no nariz, creme 255,244,214.
- **Ligeirim**: corpo mais fino (X ×0.85), focinho comprido, 3 penas Wedge na nuca, garra maior no pé, listras de destaque, cauda longa e reta.
- **Cabeçudo**: domo = esfera destaque no topo da cabeça + coroa de 7 bolinhas em volta; sobrancelha confiante.
- **Plaquito**: 6 placas em pares alternados (Block girado 45°, 0.16 de espessura), a maior no meio; 4 espinhos na cauda.
- **Bicudim**: bico Wedge duplo, crista comprida para trás, asas de 2 segmentos com membrana fina.
- **Bolotauro**: corpo achatado (Y ×0.75, X ×1.25), casco com 8 calotas, clava de 2 esferas na ponta da cauda.
- **Trombetim**: crista de 3 cilindros curvando para trás, bico de pato (Block arredondado por esfera), bochecha rosada.
- **Pescoção**: pescoço de 4 esferas subindo, cabeça menor (0.8×), narinas no alto, pintas claras; silhueta mais alta do jogo.
- **Dom Cristinho**: duas cristas em meia-lua (Cylinder raso) lado a lado, colar de 6 Wedges abertos, papada.
- **Velaventa**: vela de 7 Blocks finos com altura em arco (0.8, 1.3, 1.7, 1.9, 1.7, 1.3, 0.8), focinho longo de crocodilo.
- **Joinha**: polegar espetado enorme para cima nas duas mãos; bico curto; sorriso.
- **Cogutops**: a gola vira chapéu de cogumelo (meia esfera destaque + 6 pintas brancas); chifres são cogumelinhos; pintas Neon claras.
- **Gelossauro**: placas = cristais Glass (Transparency 0.25) com núcleo Neon nas 2 maiores; neve (esferas brancas) no lombo; bochecha azulada.
- **Melraptor**: 3 faixas marrons, 2 antenas com bolinha Neon, 2 asinhas transparentes, ferrão fofo na cauda.
- **Magmarex**: corpo carvão, 4 rachaduras Neon laranja levemente salientes, espinhos em brasa, barriga morna. Olhos amarelos.
- **Cristaltops**: gola de 5 lascas (Block 45°) em leque, chifres Glass com ponta Neon, casquinhos lilás.
- **Trovoáctilo**: crista em raio (3 Wedges em ziguezague Neon), nuvem fofa no pescoço, ponta das asas amarela.
- **Galaxauro**: pescoço em degradê roxo→rosa, 10 pintas-estrela Neon, 1 planetinha com anel orbitando a cabeça (conta como orbital).
- **Assombrauro**: vela Neon; Transparency 0.35 só na ponta da cauda e na borda da vela; no lugar das pernas, saia de 4 gomos; flutua 0.4 de propósito (única exceção, com sombra no chão).
- **Solarex**: juba de 10 raios Wedge alternando dois tamanhos, disco solar atrás da cabeça, bochechas laranja.
- **Auroráctilo**: asas de 3 faixas (verde-água, lilás, rosa), cauda-véu com 2 Beams, crista de cristal, auréola própria.
- **Buracorrex**: corpo quase preto com contorno laranja, disco de acreção (2 anéis inclinados 20° na cintura), olhos brancos Neon, estrelas nas costas.
- **O Primórdio**: chifres do Triquinho + placas do Plaquito + asas pequenas, corpo pérola; todos os destaques em matiz cíclico defasado por índice; coroa de 5 pontas.

Escala `S`: Comum 0.9, Incomum 0.95, Raro 1.0 (Pescoção 1.1), Épico 1.05, Lendário 1.12, Mítico 1.2, Divino 1.27, Secreto 1.35.
Pedestal: 8×8 studs, **12 de centro a centro**: o maior anel (4.0·1.35 = 5,4 de raio) não encosta no vizinho. O quadrúpede Secreto mede ~10,6 de
comprimento, então a cauda passa da borda; deixar 3 studs livres atrás. Vão entre dinos na esteira a cada 3 s: 12 studs.

### Economia restante
- Pedestais 8, +1 por renascimento até 18. Tranca **60 s** +10 s por renascimento; recarga 20 s; ao entrar, 30 s grátis.
- Carregar: WalkSpeed 16→11; segurar E: comprar 0.4 s, roubar 1.5 s. Raquete: recarga 0.9 s, alcance 7, tontura 1.5 s.
- Renascimento n: multiplicador `1 + 0,5n`; zera dinheiro e dinos.

| n | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Custo | 500 mil | 3 M | 15 M | 60 M | 250 M | 1 B | 4 B | 12 B | 40 B | 120 B |
| Dino exigido (≥ tier) | Raro | Épico | Épico | Lendário | Lendário | Mítico | Mítico | Divino | Divino | Secreto |

Ritmo não simulado: usar os testes de economia para achar tempo até o renascimento 1 (alvo 20–30 min).

## (d) Proporções e animação

### Regras de fofura
Cabeça 42–50% da altura; olho 28–32% da altura da cabeça, centro na metade ou pouco abaixo, bem separados; testa livre; focinho curto; pernas
≤ 25% da altura; pontas sempre redondas. Mais escuro em cima, claro embaixo. No máximo 3 cores + creme + preto. Nada de preto puro no corpo.

### Peças de referência (S = 1; tamanho X,Y,Z @ centro)
Elipsoide = Part + `SpecialMesh.Sphere` (a Part Ball só faz esfera uniforme). **Neon/Glass: usar Ball/Block/Cylinder/Wedge puros**, já que o
doc diz que material não aparece corretamente em SpecialMesh [V].

| Peça | B (bípede) | Q (quadrúpede) |
|---|---|---|
| Corpo | 2.4,2.3,2.6 @ 0,1.9,0.15 | 2.5,2.0,3.4 @ 0,1.85,0.3 |
| Barriga | 1.9,1.9,2.2 @ 0,1.75,−0.2 | 2.0,1.7,2.9 @ 0,1.62,0.2 |
| Cabeça | 2.5,2.2,2.3 @ 0,3.6,−0.55 | 2.3,2.1,2.1 @ 0,2.75,−1.75 |
| Focinho | 1.7,1.1,1.2 @ 0,3.2,−1.6 | 1.5,0.95,1.1 @ 0,2.35,−2.7 |
| Pernas | 0.85,1.1,1.0 @ ±0.72,1.0,0.2 | cilindro Ø0.8 alt. 1.2 @ ±0.78,0.6,−0.65 e 1.2 |
| Pés | 0.85,0.45,1.15 @ ±0.72,0.23,−0.05 | 0.9,0.4,1.0 @ sob cada perna, y 0.2 |
| Braços | 0.32,0.75,0.32 @ ±1.18,2.15,−0.75, inclinados 50° à frente | – |
| Cauda 1/2/3 | 1.3,1.2,1.6 @ z 1.6 · 0.9,0.8,1.4 @ z 2.6 · 0.5,0.45,1.1 @ z 3.45; y 1.65/1.7/1.95 | iguais, z +0.6, y 1.75/1.7/1.8 |

**V (voador)**: corpo 1.7,1.7,1.9 @ 0,1.6,0; cabeça 2.1,1.9,1.9 @ 0,2.95,−0.5; pernas curtas até o chão. Asa: ombro em ±0.8,2.1,0; segmento 1
1.7×0.14×1.5, segmento 2 1.5×0.12×1.1. Fica **pousado no chão**, asas batendo; não paira.

**Olho** (não afundar nem flutuar): calcular a superfície do elipsoide da cabeça, com semi-eixos a,b,c e offset lateral x, vertical y:
`z = -c*sqrt(1 - (x/a)^2 - (y/b)^2)`. No bípede, x = ±0.72 e y = 0.10. Camadas orientadas pela normal da superfície: branco 0.62,0.72,0.28;
íris/pupila 0.44,0.54,0.2 (cor 40,34,52) 0.10 à frente; brilho grande Ball 0.17 em cima/fora; brilho pequeno 0.08 embaixo/dentro.
Bochecha: 0.42,0.26,0.12 cor 255,150,160 abaixo e fora do olho. Boca: 2 bolinhas escuras 0.08 nos cantos ou arco de 3 cilindros finos.
Focinho não pode cobrir o olho de frente: topo do focinho abaixo da metade do olho.

### Articulações
`Raiz` (ancorada, invisível) → Corpo → {Cabeça → Mandíbula, Cauda1 → Cauda2 → Cauda3, PernaE/D (ou 4), BraçoE/D, AsaE/D → pontas}. Pivô na
junção, não no centro da peça. Adereços soldados (WeldConstraint) ao grupo. Máx. 12 Motor6D.
Escrever em `Motor6D.Transform` num único laço `RunService.PreSimulation` do cliente para todos os dinos. Um `Animator` sobrescreveria: não criar.

### Fórmulas (t em s; `fase` aleatória por dino; ângulos em rad)
```
respirar   y   = 0.05*S*sin(2π*0.45*t + fase)          -- parado; só o Corpo e filhos, pés parados
escala     sq  = 1 + 0.02*sin(2π*0.45*t + fase)        -- opcional; X,Z = sq, Y = 1/sq^2 (preserva volume)
cabeça     rx  = 0.05*sin(2π*0.45*t + fase - 0.6)      -- atraso dá peso
           ry  = olhar: alvo aleatório em ±0.35 a cada 2.5–5 s, suavizado: a += (alvo-a)*(1-exp(-6*dt))
cauda i    ry  = A[i]*sin(2π*f*t + fase - 0.7*i)       -- A = 0.14,0.20,0.26; f = 0.6 parado, 2× andando
braços     rx  = 0.12*sin(2π*0.9*t + fase)
asa        rz  = lado*(0.25 + 0.35*sin(2π*f*t)); ponta = 0.5*(mesma onda atrasada 0.9 rad); f = 0.8 pousado, 2.2 andando
piscar     intervalo 2.5–6 s; dura 0.14 s; 15% das vezes pisca duas vezes
mandíbula  rx  = 0.05 + 0.25*max(0, sin(2π*3*t)) por 0.6 s, a cada 6–12 s
```
Piscar: encolher as camadas do olho via `SpecialMesh.Scale.Y` para 0.1 e esconder o brilho; não trocar tamanho de peça.

**Andar**, com φ = 2π·f·t e perna pivotando no quadril, comprimento L ≈ 1.1·S, amplitude A = 0.5:
```
f        = clamp(v / (4*L*sin(A)), 0.8, 3)       -- pé não patina: v é a velocidade real da raiz
θ_perna  = A*sin(φ + o)                          -- CFrame.Angles(θ,0,0): θ > 0 leva o pé à frente (−Z)
levantar = 0.25*S*max(0, cos(φ + o))             -- só na volta à frente
corpoY   = -L*(1 - cos(A*sin(φ)))                -- 2 oscilações por ciclo, mantém o pé de apoio no chão (bípede e trote)
rolagem  = 0.06*sin(φ);  inclinação = 0.04*sin(2φ)
```
Defasagens `o`: bípede E 0, D π. Quadrúpede: **trote diagonal** DE/TD 0, DD/TE π. Pescoção/Galaxauro: caminhada lenta TE 0, DE π/2, TD π,
DD 3π/2, com A = 0.35 e corpoY pela metade. Transição parado↔andando: peso `w` suavizado em 0.2 s multiplicando as amplitudes.

**Pulo com squash** (compra, clique, onda do Secreto), 0.55 s: antecipação 0–0.12 Y 0.85 / XZ 1.08; subida até 0.30 Y 1.12 / XZ 0.95, altura 1.2·S;
queda; pouso em 0.45 Y 0.82 / XZ 1.10; volta com `1 + 0.1*exp(-8t)*cos(22t)`. Escalar peças soldadas é caro: aplicar só nas malhas do corpo e da cabeça.

**Carregado**: raiz 3.2 acima do ladrão, cauda f = 2.5, pernas balançando A = 0.3 a 3 Hz, olhos arregalados (escala 1.15).
**Dormir** (dono longe, opcional): respiração 0.25 Hz, olhos fechados.

## (e) Iluminação e interface

### Lighting (tudo [P], exceto o comportamento citado em (a))
| Objeto | Valores |
|---|---|
| Lighting | LightingStyle Soft; PrioritizeLightingQuality true; ClockTime 14.2; GeographicLatitude 25; Brightness 2.4; ExposureCompensation 0.1; Ambient 120,116,140; OutdoorAmbient 150,152,176; ColorShift_Top 255,238,214; ColorShift_Bottom 0,0,0; EnvironmentDiffuseScale 0.45; EnvironmentSpecularScale 0.25; GlobalShadows true; ShadowSoftness 0.5 |
| Atmosphere | Density 0.26; Offset 0.2; Haze 1.2; Glare 0.15; Color 206,226,255; Decay 255,222,204 |
| Bloom | Intensity 0.45; Size 22; Threshold 1.15 |
| ColorCorrection | Brightness 0.02; Contrast 0.06; Saturation 0.14; TintColor 255,250,244 |
| SunRays | Intensity 0.05; Spread 0.6 |

Sem DepthOfField nem Blur no jogo. Se o Neon não brilhar com Threshold 1.15, baixar até 0.95 vigiando o céu e as peças brancas.
No projeto Rojo, definir `LightingStyle` no `default.project.json`; é propriedade nova e pode faltar na versão do rojo: nesse caso, por script com `pcall`.

Mapa: grama 156,220,130; caminho creme 250,232,200; esteira 232,72,92 com bordas 255,214,120; pedra 206,204,220; água 130,212,240; folhas 110,196,130
e 255,176,196. Tudo SmoothPlastic. O mapa é **menos saturado** que os dinos, para o colorido ficar neles.
Bases, uma cor cada: 255,140,140 · 255,196,110 · 140,214,140 · 120,196,250 · 184,150,250 · 250,158,214. Barreira trancada: Plastic/SmoothPlastic 0.6 de transparência
+ borda Neon. **Não usar ForceField** (exige MeshPart com textura [V]).

### UI
- Títulos e raridade **LuckiestGuy**; números, botões e corpo **FredokaOne**. TextScaled + UITextSizeConstraint (14–48). Conferir acentos (ã, ç, é) nas duas
  fontes no Studio; se LuckiestGuy falhar, usar FredokaOne em tudo.
- UIStroke em texto: 2.5 px, cor 38,28,58, LineJoin Round. Em botão: 4 px, tom 35% mais escuro que o fundo, ApplyStrokeMode Border.
- UICorner 14 px; botão com UIGradient vertical (claro +12% → base) e faixa inferior escura de 5 px, que some ao apertar (desce 4 px, 0.08 s).
- Cores: comprar 92,214,108; dinheiro 255,214,72; perigo 255,86,86; neutro 92,120,220; painel 252,246,255; texto 58,44,84.
- Letreiro do dino (BillboardGui 7×3.2 studs, MaxDistance 70, StudsOffset y = altura + 2.2, acima dos orbitais, AlwaysOnTop false): nome branco, raridade na cor do tier,
  `$/s` amarelo, preço verde. Mutação acima do nome.
- Gradiente deslizante (6–7): `UIGradient.Offset.X` de −1 a 1 em 2 s. Arco-íris (8): ColorSequence de 7 matizes com `Rotation = t*60 % 360`. **Nunca** animar Thickness.
- HUD: dinheiro embaixo à esquerda, grande; renda/s menor ao lado; Dinodex/Renascer em coluna à esquerda, alvos ≥ 56 px; longe do joystick e do pulo.
- Contador com pop 1→1.12→1 em 0.15 s a cada ganho, no máximo 5×/s. Números: 1,2 mil / 3,4 M / 5 B.
- Cor nunca é o único sinal: sempre escrever o nome da raridade.

## (f) Limites de desempenho

Limites do motor: 255 Highlights, 100 part./s por emissor no celular, custo por overdraw [V]. Os números abaixo são orçamento nosso [P].

| Recurso | Celular | PC |
|---|---|---|
| Peças por dino | alvo 28–45; máx. 60 (Comum ≤ 40) | igual |
| Dinos existentes (6 bases × 18 + esteira ~20) | ~130 | ~130 |
| Dinos animados por quadro | 25 mais próximos | 60 |
| Animação completa / só corpo+cauda a 15 Hz / parada | < 50 / 50–90 / > 90 studs | < 80 / 80–150 / > 150 |
| VFX completo / só anel+luz / nada | < 45 / 45–80 / > 80 | < 90 / 90–160 / > 160 |
| Partículas vivas somadas | 200 | 600 |
| PointLights de dino | 6 | 16 |
| Highlights ativos | 6 | 16 |
| Emissores ativos | 14 | 40 |
| Draw calls / triângulos da cena | < 500 / < 500 mil | < 1.000 / < 1 M |

1. Pontuar por `tier*20 - distância` e distribuir as vagas a cada 0.5 s: um Secreto a 60 studs ganha de um Raro a 20.
2. Multiplicador de `Rate`: 0.5 no celular ou com qualidade salva ≤ 4; aplicado **ao criar** o emissor, nunca por quadro.
3. Emissor fora de alcance: `Enabled=false` numa troca só; Highlight fora de alcance: `Destroy()`.
4. Todas as peças do dino: `CanCollide=false, CanTouch=false, CanQuery=false, Massless=true`; `CastShadow=true` só em Corpo e Cabeça; no resto, sombra de contato
   falsa (Cylinder 0.05, preto, Transparency 0.75). Sem Humanoid.
5. Servidor replica uma raiz por dino + atributos (`DinoId`, `Mutacao`, `Dono`, `Estado`, `T0`). O cliente monta visual, VFX e animação. Na esteira, a posição pode vir de
   `T0` + velocidade, sem replicar movimento por quadro.
6. Molde (`Clone`) por espécie+mutação em cache; construir no máximo 2 dinos por quadro.
7. `BulkMoveTo` só para orbitais e peças soltas e só se o MicroProfiler apontar gargalo. Articulações continuam em `Transform`.
8. Transparência parcial: ≤ 6 peças por dino, sem empilhar camadas.
9. Fallback de textura: se `sparkles_main.dds` sumir, anéis, orbitais, luz e Highlight mantêm a leitura do tier; a raridade nunca depende só de partículas.
10. Acessibilidade: opção "Reduzir efeitos" = Rate 0.3, sem onda de choque nem mudança de tela. Nenhum piscar acima de 3 Hz.

### Conferir no Studio (não dá para validar fora do motor)
Orientação da faixa dos Beams; Neon/Glass em cada forma; Threshold do Bloom; texturas `rbxasset://`; acentos das fontes; `LightingStyle`; quadros por segundo num celular real.
