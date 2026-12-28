--!strict
-- Placa de nome sobre cada dino e o ProximityPrompt certo para ESTE jogador.
-- Os prompts são criados no cliente: cada um só vê a ação que lhe cabe (comprar, vender o seu, roubar o dos outros).
-- Eles são apenas um pedido; o servidor confere posse, estado, distância e tempo segurado.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local Catalogo = require(Shared:WaitForChild("DinoCatalog"))
local Economy = require(Shared:WaitForChild("Economy"))
local Format = require(Shared:WaitForChild("Format"))
local Layout = require(Shared:WaitForChild("Layout"))
local Contexto = require(script.Parent.Contexto)
local DinoAnimator = require(script.Parent.DinoAnimator)
local Gui = require(script.Parent.Gui)

type Visual = DinoAnimator.Visual
type Placa = { gui: BillboardGui, renda: TextLabel, preco: TextLabel, prompt: ProximityPrompt, acao: string, coleta: BillboardGui?, coletaTexto: TextLabel? }

local Letreiros = {}
local placas: { [string]: Placa } = {}
local pai: Instance

local function criarPlaca(v: Visual): Placa?
	local rig, vfx = v.rig, v.vfx
	if not rig or not vfx then
		return nil
	end
	local dino = rig.dino
	local mut = if v.mutacao then Catalogo.MUTACAO_POR_ID[v.mutacao] else nil
	local g = Gui.criar("BillboardGui", {
		Name = "Letreiro", Adornee = vfx.centro, Size = UDim2.new(7, 0, 3.4, 0), MaxDistance = 70, AlwaysOnTop = false, LightInfluence = 0,
		StudsOffsetWorldSpace = Vector3.new(0, rig.altura / 2 + 2.5, 0), ResetOnSpawn = false, ClipsDescendants = false,
	}, pai) :: BillboardGui
	Gui.criar("UIListLayout", { HorizontalAlignment = Enum.HorizontalAlignment.Center, VerticalAlignment = Enum.VerticalAlignment.Bottom, SortOrder = Enum.SortOrder.LayoutOrder }, g)
	if mut then
		local m = Gui.texto(g, Format.maiusculas(mut.nome), { Size = UDim2.fromScale(1, 0.2), LayoutOrder = 1, max = 100, noMundo = true, TextColor3 = mut.cor, titulo = true })
		if mut.id == "arcoiris" then
			m.TextColor3 = Color3.new(1, 1, 1)
			Gui.criar("UIGradient", { Color = require(Shared:WaitForChild("VfxBuilder")).ARCO_IRIS }, m)
		end
	end
	Gui.texto(g, dino.nome, { Size = UDim2.fromScale(1, 0.27), LayoutOrder = 2, max = 100, noMundo = true })
	local r = Gui.texto(g, "", { Size = UDim2.fromScale(1, 0.23), LayoutOrder = 3, max = 100, noMundo = true, titulo = true })
	Gui.pintarRaridade(r, dino.tier)
	local renda = Gui.texto(g, "", { Size = UDim2.fromScale(1, 0.19), LayoutOrder = 4, max = 100, noMundo = true, TextColor3 = Gui.COR.dinheiro })
	local preco = Gui.texto(g, "", { Size = UDim2.fromScale(1, 0.21), LayoutOrder = 5, max = 100, noMundo = true, TextColor3 = Gui.COR.comprar })

	local p = Instance.new("ProximityPrompt")
	p.RequiresLineOfSight = false
	p.ObjectText = dino.nome
	p.Enabled = false
	p.Parent = vfx.centro
	local placa: Placa = { gui = g, renda = renda, preco = preco, prompt = p, acao = "", coleta = nil, coletaTexto = nil }
	p.PromptButtonHoldBegan:Connect(function()
		if placa.acao == "roubar" then
			Contexto.remoto("RouboInicio"):FireServer(v.uid)
		end
	end)
	p.Triggered:Connect(function()
		if placa.acao == "comprar" then
			Contexto.remoto("Comprar"):FireServer(v.uid)
		elseif placa.acao == "roubar" then
			Contexto.remoto("RouboFim"):FireServer(v.uid)
		elseif placa.acao == "vender" then
			Contexto.remoto("Vender"):FireServer(v.uid)
		end
	end)
	return placa
end

local function baseTrancada(i: number): boolean
	local mapa = workspace:FindFirstChild("Mapa")
	local bases = mapa and mapa:FindFirstChild("Bases")
	local b = bases and bases:FindFirstChild("Base" .. i)
	return b ~= nil and ((b:GetAttribute("TrancaAte") or 0) :: number) > Contexto.agora()
end

local function atualizar(v: Visual)
	local pl = placas[v.uid]
	if not pl then
		pl = criarPlaca(v)
		if not pl then
			return
		end
		placas[v.uid] = pl
	end
	assert(pl, "placa ausente")
	local eu = Contexto.jogador.UserId
	local mult = if v.mutacao then Catalogo.MUTACAO_POR_ID[v.mutacao].mult else 1
	-- na esteira ainda não há dono: mostra a renda para QUEM está olhando
	local renda = if v.dono == 0 then Catalogo.POR_ID[v.especie].renda * mult * Economy.multiplicador((Contexto.jogador:GetAttribute("Renascimentos") or 0) :: number) else v.renda
	pl.renda.Text = Format.renda(renda)
	pl.preco.Visible = v.estado == "esteira"
	pl.preco.Text = Format.dinheiro(v.preco)

	local p = pl.prompt
	local ocupado = ((Contexto.jogador:GetAttribute("Carregando") or "") :: string) ~= ""
	local acao = ""
	if v.estado == "esteira" and not ocupado then
		acao = "comprar"
	elseif v.estado == "pedestal" and v.dono == eu then
		acao = "vender"
	elseif v.estado == "pedestal" and not ocupado and not baseTrancada(v.base) then
		acao = "roubar"
	end
	if acao ~= pl.acao then
		pl.acao = acao
		p.GamepadKeyCode = if acao == "vender" then Enum.KeyCode.ButtonY else Enum.KeyCode.ButtonX
		if acao == "comprar" then
			p.ActionText = "Comprar " .. Format.dinheiro(v.preco)
			p.HoldDuration = Config.COMPRA.SEGURAR
			p.MaxActivationDistance = Config.COMPRA.DISTANCIA
			p.KeyboardKeyCode = Enum.KeyCode.E
		elseif acao == "roubar" then
			p.ActionText = "Roubar"
			p.HoldDuration = Config.ROUBO.SEGURAR
			p.MaxActivationDistance = Config.ROUBO.DISTANCIA
			p.KeyboardKeyCode = Enum.KeyCode.E
		elseif acao == "vender" then
			p.ActionText = "Vender " .. Format.dinheiro(Economy.venda(v.especie))
			p.HoldDuration = Config.VENDA.SEGURAR
			p.MaxActivationDistance = Config.VENDA.DISTANCIA
			p.KeyboardKeyCode = Enum.KeyCode.F
		end
		p.Enabled = acao ~= ""
	end

	-- valor acumulado sobre a placa dourada, só dos meus dinos
	local minha = v.estado == "pedestal" and v.dono == eu
	if minha and not pl.coleta then
		local anc = Gui.criar("Part", { Anchored = true, CanCollide = false, CanQuery = false, CanTouch = false, Transparency = 1, Size = Vector3.new(0.2, 0.2, 0.2) }, workspace:FindFirstChild("DinosVisuais"))
		local c = Gui.criar("BillboardGui", { Adornee = anc, Size = UDim2.new(4.6, 0, 1.3, 0), MaxDistance = 60, LightInfluence = 0, ResetOnSpawn = false }, pai)
		pl.coletaTexto = Gui.texto(c, "$0", { max = 100, noMundo = true, TextColor3 = Gui.COR.dinheiro })
		pl.coleta = c
	elseif not minha and pl.coleta then
		if pl.coleta.Adornee then
			(pl.coleta.Adornee :: Instance):Destroy()
		end
		pl.coleta:Destroy()
		pl.coleta, pl.coletaTexto = nil, nil
	end
	if pl.coleta and pl.coleta.Adornee then
		(pl.coleta.Adornee :: BasePart).CFrame = Layout.base(v.base) * CFrame.new(Layout.placa(v.slot) + Vector3.new(0, 1.3, 0))
	end
end

function Letreiros.iniciar(tela: Instance)
	pai = tela
	table.insert(DinoAnimator.aoMudar, atualizar)
	table.insert(DinoAnimator.aoSair, function(v: Visual)
		local pl = placas[v.uid]
		if pl then
			placas[v.uid] = nil
			pl.gui:Destroy()
			if pl.coleta then
				if pl.coleta.Adornee then
					(pl.coleta.Adornee :: Instance):Destroy()
				end
				pl.coleta:Destroy()
			end
		end
	end)
	-- 4x por segundo: tranca que abre/fecha, valores acumulados
	task.spawn(function()
		while true do
			task.wait(0.25)
			for uid, pl in placas do
				local v = DinoAnimator.visuais[uid]
				if v and v.distancia < 100 then
					atualizar(v)
					if pl.coletaTexto then
						pl.coletaTexto.Text = Format.dinheiro(DinoAnimator.acumulado(v))
					end
				end
			end
		end
	end)
	Contexto.jogador:GetAttributeChangedSignal("Carregando"):Connect(function()
		for uid in placas do
			local v = DinoAnimator.visuais[uid]
			if v then
				atualizar(v)
			end
		end
	end)
end

return Letreiros
