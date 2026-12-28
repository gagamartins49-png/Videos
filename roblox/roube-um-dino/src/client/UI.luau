--!strict
-- HUD, avisos, Dinodex, Renascimento e opções.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local Shared = ReplicatedStorage:WaitForChild("Shared")
local Catalogo = require(Shared:WaitForChild("DinoCatalog"))
local DinoBuilder = require(Shared:WaitForChild("DinoBuilder"))
local Economy = require(Shared:WaitForChild("Economy"))
local Format = require(Shared:WaitForChild("Format"))
local Raridades = require(Shared:WaitForChild("Raridades"))
local Contexto = require(script.Parent.Contexto)
local DinoAnimator = require(script.Parent.DinoAnimator)
local Gui = require(script.Parent.Gui)
local Sons = require(script.Parent.Sons)

local UI = {}
local eu = Contexto.jogador
local C = Gui.COR
local tela: ScreenGui
local escalas: { UIScale } = {}
local centrais: { { o: GuiObject, w: number, escala: UIScale } } = {} -- faixa, evento, avisos e dica
local paineis: { { w: number, h: number, escala: UIScale, fechar: TextButton } } = {}

local function atributo(nome: string): number
	return (eu:GetAttribute(nome) or 0) :: number
end

-- Tudo é desenhado para 1280×720 e escalado; no celular o piso garante alvos de toque grandes.
local faixaY = 60
local soltar: TextButton
local function escalar()
	local cam = workspace.CurrentCamera
	if not cam then
		return
	end
	local v = cam.ViewportSize
	local e = math.clamp(math.min(v.X / 1280, v.Y / 720), 0.82, 1.4) -- 0,82 x 69 px = 57 px de altura para o dedo
	for _, s in escalas do
		s.Scale = e
	end
	-- Tela estreita (celular): o que é central vai para o espaço entre a coluna da esquerda e a borda direita (ou o
	-- botão SOLTAR), em vez de cobrir o dinheiro e os botões. AbsoluteSize já desconta a barra do Roblox e o entalhe.
	local area = tela.AbsoluteSize
	local esquerda = 14 + 230 * e + 10
	local direita = if soltar and soltar.Visible then 20 + 170 * e + 8 else 10
	faixaY = 14 + 40 * e + 4
	for _, c in centrais do
		local cabe = area.X / 2 - c.w * e / 2 >= esquerda and area.X / 2 + c.w * e / 2 <= area.X - direita
		local vao = area.X - direita - esquerda
		c.escala.Scale = if cabe then e else math.clamp(vao / c.w, 0.4, e)
		local x = if cabe then UDim.new(0.5, 0) else UDim.new(0, esquerda + vao / 2)
		local y = c.o.Position.Y
		if c.o.Name == "Faixa" then
			y = UDim.new(0, faixaY)
		elseif c.o.Name == "Avisos" then
			y = UDim.new(1, -(92 + 64 * e + 10)) -- logo acima da dica
		end
		c.o.Position = UDim2.new(x, y)
	end
	for _, p in paineis do
		local cabe = math.min(e, (v.X - 24) / p.w, (v.Y - 60) / p.h)
		p.escala.Scale = cabe
		-- painel encolhido no celular: o X continua com pelo menos 56 px na tela
		local x = math.max(56, 56 / cabe)
		p.fechar.Size = UDim2.fromOffset(x, x)
	end
end

local function comEscala(o: GuiObject): GuiObject
	table.insert(escalas, Gui.criar("UIScale", { Name = "Escala" }, o))
	return o
end

local function central(o: GuiObject, w: number)
	table.insert(centrais, { o = o, w = w, escala = Gui.criar("UIScale", { Name = "Escala" }, o) })
end

-- ===== avisos =====
local pilha: Frame
local function toast(texto: string, cor: Color3, duracao: number)
	local filhos: { Frame } = {}
	for _, c in pilha:GetChildren() do
		if c:IsA("Frame") then
			table.insert(filhos, c)
		end
	end
	if #filhos >= (if Contexto.celular then 2 else 4) then
		table.sort(filhos, function(a: Frame, b: Frame)
			return a.LayoutOrder < b.LayoutOrder
		end)
		filhos[1]:Destroy()
	end
	local f = Gui.criar("Frame", { Size = UDim2.fromOffset(560, 44), BackgroundColor3 = C.tinta, BackgroundTransparency = 0.25, LayoutOrder = math.floor(os.clock() * 100) % 1000000000 }, pilha) :: Frame
	Gui.canto(f, 22)
	Gui.criar("UIStroke", { Thickness = 2.5, Color = cor }, f)
	Gui.texto(f, texto, { Size = UDim2.new(1, -36, 1, -12), Position = UDim2.fromOffset(18, 6), max = 24, contorno = false })
	Gui.pop(f, 0.8)
	task.delay(duracao, function()
		if f.Parent then
			local t = TweenService:Create(f, TweenInfo.new(0.25), { BackgroundTransparency = 1 })
			t:Play()
			t.Completed:Wait()
			f:Destroy()
		end
	end)
end

local faixa: Frame
local faixaTexto: TextLabel
local faixaSerie = 0
local function anunciar(texto: string, cor: Color3, segundos: number)
	faixaSerie += 1
	local minha = faixaSerie
	faixaTexto.Text = texto
	faixaTexto.TextColor3 = cor
	faixa.Visible = true
	local x = faixa.Position.X
	faixa.Position = UDim2.new(x, UDim.new(0, -80))
	TweenService:Create(faixa, TweenInfo.new(0.4, Enum.EasingStyle.Back), { Position = UDim2.new(x, UDim.new(0, faixaY)) }):Play()
	task.delay(segundos, function()
		if faixaSerie == minha then
			faixa.Visible = false
		end
	end)
end
UI.anunciar = anunciar

-- ===== painéis =====
local aberto: Frame? = nil
local function painel(titulo: string, w: number, h: number): (Frame, Frame)
	local p = Gui.criar("Frame", {
		AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromOffset(w, h),
		BackgroundColor3 = C.painel, Visible = false, ZIndex = 10,
	}, tela) :: Frame
	Gui.canto(p, 22)
	Gui.criar("UIStroke", { Thickness = 5, Color = C.roxo }, p)
	local cab = Gui.criar("Frame", { Size = UDim2.new(1, 0, 0, 64), BackgroundColor3 = C.roxo, BorderSizePixel = 0 }, p)
	Gui.canto(cab, 22)
	Gui.texto(cab, titulo, { Size = UDim2.new(1, -150, 1, -16), Position = UDim2.fromOffset(75, 8), titulo = true, max = 40 })
	local fechar = Gui.botao(p, "X", C.perigo, { AnchorPoint = Vector2.new(1, 0), Size = UDim2.fromOffset(56, 56), Position = UDim2.new(1, -5, 0, 5), ZIndex = 5 }, function()
		p.Visible = false
		aberto = nil
	end)
	table.insert(paineis, { w = w, h = h, escala = Gui.criar("UIScale", {}, p), fechar = fechar })
	local corpo = Gui.criar("Frame", { Size = UDim2.new(1, -32, 1, -88), Position = UDim2.fromOffset(16, 76), BackgroundTransparency = 1 }, p) :: Frame
	return p, corpo
end

local function alternar(p: Frame): boolean
	if aberto and aberto ~= p then
		aberto.Visible = false
	end
	p.Visible = not p.Visible
	aberto = if p.Visible then p else nil
	return p.Visible
end

-- ----- Dinodex -----
local cartoes: { [string]: { nome: TextLabel, quadro: ViewportFrame, partes: { { part: BasePart, cor: Color3 } }?, visto: boolean? } } = {}
local dexTitulo: TextLabel

local function vistos(): { [string]: boolean }
	local s: { [string]: boolean } = {}
	for id in string.gmatch((eu:GetAttribute("Indice") or "") :: string, "[^,]+") do
		s[id] = true
	end
	return s
end

local function atualizarDex()
	local v = vistos()
	local n = 0
	for id, c in cartoes do
		local tem = v[id] == true
		if tem then
			n += 1
		end
		if c.partes and c.visto ~= tem then
			c.visto = tem
			c.nome.Text = if tem then Catalogo.POR_ID[id].nome else "???"
			for _, p in c.partes do
				p.part.Color = if tem then p.cor else Color3.fromRGB(70, 60, 96)
			end
		end
	end
	dexTitulo.Text = `Descobertos: {n} de {#Catalogo.LISTA}`
end

local function montarDex(corpo: Frame)
	dexTitulo = Gui.texto(corpo, "", { Size = UDim2.new(1, 0, 0, 28), TextColor3 = C.texto, contorno = false, max = 24 })
	local rol = Gui.criar("ScrollingFrame", {
		Size = UDim2.new(1, 0, 1, -34), Position = UDim2.fromOffset(0, 34), BackgroundTransparency = 1, BorderSizePixel = 0,
		ScrollBarThickness = 10, ScrollBarImageColor3 = C.roxo, AutomaticCanvasSize = Enum.AutomaticSize.Y, CanvasSize = UDim2.new(),
	}, corpo)
	Gui.criar("UIGridLayout", { CellSize = UDim2.fromOffset(158, 196), CellPadding = UDim2.fromOffset(10, 10), SortOrder = Enum.SortOrder.LayoutOrder, HorizontalAlignment = Enum.HorizontalAlignment.Center }, rol)
	Gui.criar("UIPadding", { PaddingTop = UDim.new(0, 6), PaddingBottom = UDim.new(0, 6) }, rol)
	for i, d in Catalogo.LISTA do
		local r = Raridades[d.tier]
		local card = Gui.criar("Frame", { BackgroundColor3 = r.cor:Lerp(Color3.new(1, 1, 1), 0.72), LayoutOrder = i }, rol)
		Gui.canto(card, 14)
		Gui.criar("UIStroke", { Thickness = 3, Color = r.cor }, card)
		local vp = Gui.criar("ViewportFrame", { Size = UDim2.new(1, -8, 0, 124), Position = UDim2.fromOffset(4, 4), BackgroundTransparency = 1, Ambient = Color3.fromRGB(190, 186, 205), LightColor = Color3.fromRGB(255, 246, 232), LightDirection = Vector3.new(0.5, -1, 0.9) }, card) :: ViewportFrame
		local nome = Gui.texto(card, "...", { Size = UDim2.new(1, -8, 0, 24), Position = UDim2.fromOffset(4, 128), max = 22 })
		local rar = Gui.texto(card, "", { Size = UDim2.new(1, -8, 0, 20), Position = UDim2.fromOffset(4, 151), max = 18, titulo = true })
		Gui.pintarRaridade(rar, d.tier)
		Gui.texto(card, `{Format.dinheiro(d.preco)} · {Format.renda(d.renda)}`, { Size = UDim2.new(1, -8, 0, 17), Position = UDim2.fromOffset(4, 173), max = 15, TextColor3 = C.texto, contorno = false })
		cartoes[d.id] = { nome = nome, quadro = vp }
	end
end

-- Os modelos só são montados na primeira vez que o painel abre, um por quadro.
local dexMontado = false
local function carregarModelos()
	if dexMontado then
		return
	end
	dexMontado = true
	task.spawn(function()
		for _, d in Catalogo.LISTA do
			local c = cartoes[d.id]
			local rig = DinoBuilder.montar(d.id, nil)
			local partes = {}
			for _, p in rig.pecas do
				table.insert(partes, { part = p.part, cor = p.part.Color })
			end
			c.partes = partes
			local mundo = Instance.new("WorldModel")
			rig.modelo.Parent = mundo
			mundo.Parent = c.quadro
			local cam = Instance.new("Camera")
			cam.FieldOfView = 30
			local alvo = Vector3.new(0, rig.altura * 0.47, 0)
			local dist = math.max(rig.altura, 5.4 * rig.escala) * 2.25
			cam.CFrame = CFrame.lookAt(alvo + Vector3.new(0.55, 0.2, -0.82).Unit * dist, alvo)
			cam.Parent = c.quadro
			c.quadro.CurrentCamera = cam
			atualizarDex()
			RunService.Heartbeat:Wait()
		end
	end)
end

-- ----- Renascer -----
local ren: { mult: TextLabel, custo: TextLabel, dino: TextLabel, barra: Frame, botao: TextButton, texto: TextLabel }
local confirmarAte = 0

local function atualizarRenascer()
	local n = atributo("Renascimentos")
	local req = Economy.proximoRenascimento(n)
	if not req then
		ren.mult.Text = `Renda x{Economy.multiplicador(n)} (máximo!)`
		ren.custo.Text, ren.dino.Text, ren.texto.Text = "", "", "Completo!"
		ren.barra.Size = UDim2.fromScale(1, 1)
		return
	end
	ren.mult.Text = `Renda: x{Economy.multiplicador(n)}  >  x{Economy.multiplicador(n + 1)}\n+1 pedestal · tranca +10 s`
	local din = atributo("Dinheiro")
	ren.custo.Text = `{Format.dinheiro(din)} de {Format.dinheiro(req.custo)}`
	ren.barra.Size = UDim2.fromScale(math.clamp(din / req.custo, 0, 1), 1)
	local tem = false
	for _, v in DinoAnimator.visuais do
		if v.dono == eu.UserId and Catalogo.POR_ID[v.especie].tier >= req.tier then
			tem = true
			break
		end
	end
	ren.dino.Text = (if tem then "OK: " else "Falta: ") .. `um dino {Raridades[req.tier].nome} ou melhor`
	ren.dino.TextColor3 = if tem then Color3.fromRGB(50, 150, 70) else Color3.fromRGB(200, 60, 70)
	ren.texto.Text = if os.clock() < confirmarAte then "TEM CERTEZA? TOQUE DE NOVO" else "RENASCER"
end

local function montarRenascer(corpo: Frame)
	local mult = Gui.texto(corpo, "", { Size = UDim2.new(1, 0, 0, 84), titulo = false, TextColor3 = C.texto, contorno = false, max = 32 })
	Gui.texto(corpo, "Você recomeça com $100 e SEM os seus dinos, mas ganha mais para sempre.", { Size = UDim2.new(1, 0, 0, 52), Position = UDim2.fromOffset(0, 90), TextColor3 = Color3.fromRGB(200, 60, 70), contorno = false, max = 22, TextWrapped = true })
	local trilho = Gui.criar("Frame", { Size = UDim2.new(1, 0, 0, 40), Position = UDim2.fromOffset(0, 154), BackgroundColor3 = Color3.fromRGB(214, 204, 230) }, corpo)
	Gui.canto(trilho, 20)
	local barra = Gui.criar("Frame", { Size = UDim2.fromScale(0, 1), BackgroundColor3 = C.dinheiro }, trilho) :: Frame
	Gui.canto(barra, 20)
	local custo = Gui.texto(trilho, "", { Size = UDim2.new(1, -20, 1, -8), Position = UDim2.fromOffset(10, 4), max = 24, ZIndex = 2 })
	local dino = Gui.texto(corpo, "", { Size = UDim2.new(1, 0, 0, 32), Position = UDim2.fromOffset(0, 206), contorno = false, max = 24 })
	local botao, texto = Gui.botao(corpo, "RENASCER", C.roxo, { Size = UDim2.new(1, -60, 0, 82), Position = UDim2.new(0, 30, 1, -86) }, function()
		if os.clock() < confirmarAte then
			confirmarAte = 0
			Contexto.remoto("Renascer"):FireServer()
		else
			confirmarAte = os.clock() + 4
		end
		atualizarRenascer()
	end)
	ren = { mult = mult, custo = custo, dino = dino, barra = barra, botao = botao, texto = texto }
end

-- ===== alerta de roubo =====
local borda: Frame
local bordaTraco: UIStroke
local seta: TextLabel
local dica: TextLabel

local function dinoRoubado(): DinoAnimator.Visual?
	for _, v in DinoAnimator.visuais do
		if v.estado == "carregado" and v.dono == eu.UserId then
			return v
		end
	end
	return nil
end

local function quadroAlerta(t: number)
	local v = dinoRoubado()
	borda.Visible = v ~= nil
	seta.Visible = v ~= nil
	local cam = workspace.CurrentCamera
	if v and cam then
		bordaTraco.Transparency = 0.35 + 0.35 * math.sin(t * 5) -- ~0,8 Hz: bem abaixo do limite de 3 Hz
		local alvo = v.raiz.Position
		local rel = cam.CFrame:PointToObjectSpace(alvo)
		local ang = math.atan2(rel.X, -rel.Z)
		seta.Rotation = math.deg(ang)
		seta.Position = UDim2.new(0.5, math.sin(ang) * 150, 0.42, -math.cos(ang) * 120)
	end
end

local function atualizarDica()
	local carregando = ((eu:GetAttribute("Carregando") or "") :: string) ~= ""
	if soltar.Visible ~= carregando then
		soltar.Visible = carregando
		escalar()
	end
	local texto = ""
	if not eu:GetAttribute("Pronto") then
		texto = "Carregando seus dinos..."
	elseif carregando then
		texto = "Leve o dino para a SUA BASE!"
	else
		local meus, maior = 0, 0
		for _, v in DinoAnimator.visuais do
			if v.dono == eu.UserId then
				meus += 1
				maior = math.max(maior, DinoAnimator.acumulado(v))
			end
		end
		if meus == 0 then
			texto = "Vá até a esteira vermelha e segure E perto de um dino para comprar"
			if Contexto.celular then
				texto = "Vá até a esteira vermelha e segure o botão de um dino para comprar"
			end
		elseif meus <= 2 and maior >= 15 then
			texto = "Pise na placa dourada na frente do dino para coletar"
		end
	end
	dica.Text = texto;
	(dica.Parent :: Frame).Visible = texto ~= ""
end

-- ===== montagem =====
function UI.iniciar()
	local pg = eu:WaitForChild("PlayerGui")
	tela = Gui.criar("ScreenGui", { Name = "Interface", ResetOnSpawn = false, ZIndexBehavior = Enum.ZIndexBehavior.Sibling, DisplayOrder = 5 }, pg)

	-- coluna esquerda: dinheiro e botões, acima do joystick do celular
	local col = Gui.criar("Frame", { AnchorPoint = Vector2.new(0, 0.5), Position = UDim2.new(0, 14, 0.42, 0), Size = UDim2.fromOffset(230, 226), BackgroundTransparency = 1 }, tela) :: Frame
	comEscala(col)
	local caixa = Gui.criar("Frame", { Size = UDim2.fromOffset(230, 66), BackgroundColor3 = C.tinta, BackgroundTransparency = 0.3 }, col)
	Gui.canto(caixa, 18)
	Gui.criar("UIStroke", { Thickness = 3, Color = C.dinheiro }, caixa)
	local dinheiro = Gui.texto(caixa, "$0", { Size = UDim2.new(1, -20, 0, 40), Position = UDim2.fromOffset(12, 2), max = 38, TextColor3 = C.dinheiro, TextXAlignment = Enum.TextXAlignment.Left, titulo = false })
	local renda = Gui.texto(caixa, "+$0/s", { Size = UDim2.new(1, -20, 0, 20), Position = UDim2.fromOffset(13, 41), max = 19, TextXAlignment = Enum.TextXAlignment.Left })

	local dex, corpoDex = painel("DINODEX", 760, 560)
	montarDex(corpoDex)
	local pr, corpoRen = painel("RENASCER", 560, 470)
	montarRenascer(corpoRen)

	Gui.botao(col, "Dinodex", C.neutro, { Size = UDim2.fromOffset(111, 70), Position = UDim2.fromOffset(0, 76) }, function()
		if alternar(dex) then
			carregarModelos()
			atualizarDex()
		end
	end)
	Gui.botao(col, "Renascer", C.roxo, { Size = UDim2.fromOffset(111, 70), Position = UDim2.fromOffset(119, 76) }, function()
		confirmarAte = 0
		if alternar(pr) then
			atualizarRenascer()
		end
	end)
	local efTexto: TextLabel
	local _b1
	_b1, efTexto = Gui.botao(col, "Efeitos: MÁX", Color3.fromRGB(120, 112, 150), { Size = UDim2.fromOffset(143, 70), Position = UDim2.fromOffset(0, 154) }, function()
		Contexto.reduzido = not Contexto.reduzido
		efTexto.Text = if Contexto.reduzido then "Efeitos: MÍN" else "Efeitos: MÁX"
	end)
	local somTexto: TextLabel
	local _b2
	_b2, somTexto = Gui.botao(col, "Som", Color3.fromRGB(120, 112, 150), { Size = UDim2.fromOffset(79, 70), Position = UDim2.fromOffset(151, 154) }, function()
		Contexto.som = not Contexto.som
		somTexto.Text = if Contexto.som then "Som" else "Mudo"
	end)

	-- topo: anúncio e evento
	faixa = Gui.criar("Frame", { Name = "Faixa", AnchorPoint = Vector2.new(0.5, 0), Size = UDim2.fromOffset(760, 62), BackgroundColor3 = C.tinta, BackgroundTransparency = 0.2, Visible = false }, tela)
	central(faixa, 760)
	Gui.canto(faixa, 20)
	faixaTexto = Gui.texto(faixa, "", { Size = UDim2.new(1, -30, 1, -14), Position = UDim2.fromOffset(15, 7), max = 34, titulo = true })
	local evento = Gui.criar("Frame", { AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 14), Size = UDim2.fromOffset(420, 40), BackgroundColor3 = C.roxo, BackgroundTransparency = 0.15, Visible = false }, tela)
	central(evento, 420)
	Gui.canto(evento, 20)
	local eventoTexto = Gui.texto(evento, "", { Size = UDim2.new(1, -24, 1, -10), Position = UDim2.fromOffset(12, 5), max = 24 })

	-- base: dica e avisos (acima da barra de ferramentas)
	pilha = Gui.criar("Frame", { Name = "Avisos", AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -150), Size = UDim2.fromOffset(560, 200), BackgroundTransparency = 1 }, tela)
	central(pilha, 560)
	Gui.criar("UIListLayout", { VerticalAlignment = Enum.VerticalAlignment.Bottom, HorizontalAlignment = Enum.HorizontalAlignment.Center, Padding = UDim.new(0, 6), SortOrder = Enum.SortOrder.LayoutOrder }, pilha)
	local dicaCaixa = Gui.criar("Frame", { AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -92), Size = UDim2.fromOffset(460, 64), BackgroundColor3 = C.neutro, BackgroundTransparency = 0.1, Visible = false }, tela)
	central(dicaCaixa, 460)
	Gui.canto(dicaCaixa, 24)
	dica = Gui.texto(dicaCaixa, "", { Size = UDim2.new(1, -30, 1, -12), Position = UDim2.fromOffset(15, 6), max = 24 })

	soltar = Gui.botao(tela, "SOLTAR", C.perigo, { AnchorPoint = Vector2.new(1, 0.5), Position = UDim2.new(1, -20, 0.42, 0), Size = UDim2.fromOffset(170, 72), Visible = false }, function()
		Contexto.remoto("Soltar"):FireServer()
	end)
	comEscala(soltar)

	borda = Gui.criar("Frame", { Size = UDim2.new(1, -16, 1, -16), Position = UDim2.fromOffset(8, 8), BackgroundTransparency = 1, Visible = false }, tela)
	bordaTraco = Gui.criar("UIStroke", { Thickness = 14, Color = C.perigo }, borda)
	seta = Gui.texto(tela, "▲", { AnchorPoint = Vector2.new(0.5, 0.5), Size = UDim2.fromOffset(64, 64), max = 64, TextColor3 = C.perigo, Visible = false })

	-- dados
	local ultimoPop, valorAnterior = 0, 0
	local function atualizarDinheiro()
		local d = atributo("Dinheiro")
		dinheiro.Text = Format.dinheiro(d)
		if d > valorAnterior and os.clock() - ultimoPop > 0.2 then
			ultimoPop = os.clock()
			Gui.pop(dinheiro)
		end
		valorAnterior = d
		if pr.Visible then
			atualizarRenascer()
		end
	end
	eu:GetAttributeChangedSignal("Dinheiro"):Connect(atualizarDinheiro)
	eu:GetAttributeChangedSignal("Renda"):Connect(function()
		renda.Text = "+" .. Format.renda(atributo("Renda"))
	end)
	eu:GetAttributeChangedSignal("Indice"):Connect(atualizarDex)
	atualizarDinheiro()
	renda.Text = "+" .. Format.renda(atributo("Renda"))

	local cam = workspace.CurrentCamera
	if cam then
		cam:GetPropertyChangedSignal("ViewportSize"):Connect(escalar)
	end
	tela:GetPropertyChangedSignal("AbsoluteSize"):Connect(escalar)
	escalar()

	RunService.PreRender:Connect(function()
		quadroAlerta(os.clock())
	end)
	task.spawn(function()
		while true do
			task.wait(0.1)
			Gui.animarGradientes(os.clock())
		end
	end)
	task.spawn(function()
		while true do
			task.wait(0.5)
			atualizarDica()
			if pr.Visible then
				atualizarRenascer()
			end
			local nome = Contexto.pastaJogo:GetAttribute("Evento")
			local ativo = nome ~= nil and nome ~= ""
			evento.Visible = ativo
			if ativo then
				local resta = ((Contexto.pastaJogo:GetAttribute("EventoFim") or 0) :: number) - Contexto.agora()
				eventoTexto.Text = `{Contexto.pastaJogo:GetAttribute("EventoNome")}  {Format.tempo(resta)}`
			end
		end
	end)
	return tela
end

-- Moedinhas voando da placa até o contador (no máximo 6).
local function moedas()
	if Contexto.reduzido then
		return
	end
	for i = 1, 6 do
		local m = Gui.criar("Frame", { AnchorPoint = Vector2.new(0.5, 0.5), Size = UDim2.fromOffset(24, 24), Position = UDim2.new(0.5, math.random(-50, 50), 0.62, math.random(-30, 30)), BackgroundColor3 = C.dinheiro }, tela)
		Gui.canto(m, 12)
		Gui.criar("UIStroke", { Thickness = 3, Color = Color3.fromRGB(214, 150, 30) }, m)
		local t = TweenService:Create(m, TweenInfo.new(0.45 + i * 0.05, Enum.EasingStyle.Quad, Enum.EasingDirection.In), { Position = UDim2.new(0, 90, 0.42, -90), Size = UDim2.fromOffset(14, 14) })
		t.Completed:Connect(function()
			m:Destroy()
		end)
		t:Play()
	end
end

local ultimaColeta = 0
function UI.aviso(tipo: string, texto: string)
	if tipo == "coleta" then
		if os.clock() - ultimaColeta > 0.35 then
			ultimaColeta = os.clock()
			moedas()
			Sons.tocar("moeda")
		end
	elseif tipo == "compra" then
		toast(texto, C.comprar, 2.5)
		Sons.tocar("compra")
	elseif tipo == "perigo" then
		toast(texto, C.perigo, 5)
		Sons.tocar("alarme")
	elseif tipo == "erro" then
		toast(texto, Color3.fromRGB(255, 170, 80), 2.5)
	elseif tipo == "renasceu" then
		anunciar(texto, C.dinheiro, 5)
		Sons.tocar("raro")
		if aberto then
			aberto.Visible = false
			aberto = nil
		end
	else
		toast(texto, C.comprar, 3)
	end
end

return UI
