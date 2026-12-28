--!strict
-- Parte visual do mapa que depende de quem olha: letreiro da base, barreira, pedestais liberados, esteira e portal.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local Format = require(Shared:WaitForChild("Format"))
local Layout = require(Shared:WaitForChild("Layout"))
local Contexto = require(script.Parent.Contexto)
local Gui = require(script.Parent.Gui)

local Bases = {}

type Base = {
	modelo: Instance, indice: number, barreiras: { BasePart }, bordas: { BasePart }, titulo: { TextLabel }, estado: TextLabel,
	botao: BasePart, fechada: boolean?, minha: boolean?,
}
local lista: { Base } = {}
local pedestaisVistos: { [number]: number } = {}

local function preparar(m: Instance, tela: Instance): Base
	local barreiras, bordas = {}, {}
	-- o mapa chega em pedaços: o servidor diz quantas peças a base tem
	local limite = os.clock() + 15
	while #m:GetChildren() < ((m:GetAttribute("Pecas") or 1) :: number) and os.clock() < limite do
		task.wait(0.1)
	end
	for _, c in m:GetChildren() do
		if c.Name == "Barreira" and c:IsA("BasePart") then
			table.insert(barreiras, c)
		elseif c.Name == "BarreiraBorda" and c:IsA("BasePart") then
			table.insert(bordas, c)
		end
	end
	local fundo = m:WaitForChild("LetreiroFundo") :: BasePart
	local titulos = {}
	for _, face in { Enum.NormalId.Front, Enum.NormalId.Back } do
		local s = Gui.criar("SurfaceGui", { Adornee = fundo, Face = face, SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud, PixelsPerStud = 24, LightInfluence = 0.3, ResetOnSpawn = false }, tela)
		table.insert(titulos, Gui.texto(s, "", { max = 100, noMundo = true, Size = UDim2.new(1, -24, 1, -10), Position = UDim2.fromOffset(12, 5) }))
	end
	local botao = m:WaitForChild("Botao") :: BasePart
	local bb = Gui.criar("BillboardGui", { Adornee = botao, Size = UDim2.new(9, 0, 2.2, 0), StudsOffsetWorldSpace = Vector3.new(0, 3, 0), MaxDistance = 90, LightInfluence = 0, ResetOnSpawn = false }, tela)
	return {
		modelo = m, indice = m:GetAttribute("Indice") :: number, barreiras = barreiras, bordas = bordas, titulo = titulos,
		estado = Gui.texto(bb, "", { max = 100, noMundo = true }), botao = botao,
	}
end

local function num(m: Instance, k: string): number
	return (m:GetAttribute(k) or 0) :: number
end

local function atualizar(b: Base)
	local agora = Contexto.agora()
	local dono = num(b.modelo, "Dono")
	local eu = Contexto.jogador.UserId
	local minha = dono == eu
	local tranca, recarga = num(b.modelo, "TrancaAte"), num(b.modelo, "RecargaAte")
	local fechada = dono ~= 0 and agora < tranca

	local nome = (b.modelo:GetAttribute("DonoNome") or "") :: string
	local titulo = if dono == 0 then "BASE LIVRE" elseif minha then "SUA BASE" else "Base de " .. nome
	for _, t in b.titulo do
		if t.Text ~= titulo then
			t.Text = titulo
			t.TextColor3 = if minha then Gui.COR.dinheiro else Color3.new(1, 1, 1)
		end
	end
	if dono == 0 then
		b.estado.Text = ""
	elseif fechada then
		b.estado.Text = "Trancada " .. Format.tempo(tranca - agora)
		b.estado.TextColor3 = Gui.COR.dinheiro
	elseif minha and agora < recarga then
		b.estado.Text = "Recarregando " .. Format.tempo(recarga - agora)
		b.estado.TextColor3 = Color3.fromRGB(214, 206, 230)
	else
		b.estado.Text = if minha then "Pise para TRANCAR" else "Aberta!"
		b.estado.TextColor3 = if minha then Color3.new(1, 1, 1) else Gui.COR.comprar
	end
	if b.fechada ~= fechada or b.minha ~= minha then
		b.fechada, b.minha = fechada, minha
		for _, p in b.barreiras do
			-- Só neste cliente. Para o dono ela é um véu atravessável.
			p.CanCollide = fechada and not minha
			TweenService:Create(p, TweenInfo.new(0.35), { Transparency = if fechada then (if minha then 0.86 else 0.6) else 1 }):Play()
		end
		for _, p in b.bordas do
			TweenService:Create(p, TweenInfo.new(0.35), { Transparency = if fechada then 0 else 1 }):Play()
		end
		TweenService:Create(b.botao, TweenInfo.new(0.3), { Color = if fechada then Gui.COR.comprar else Gui.COR.perigo }):Play()
	end
	local livres = num(b.modelo, "Pedestais")
	if pedestaisVistos[b.indice] ~= livres then
		pedestaisVistos[b.indice] = livres
		for slot = 1, Config.BASE.PEDESTAIS_MAX do
			local tr = if slot <= livres then 0 else 0.75
			for _, n in { "Pedestal", "Aro" } do
				local p = b.modelo:FindFirstChild(n .. slot)
				if p and p:IsA("BasePart") then
					p.Transparency = tr
				end
			end
			local placa = b.modelo:FindFirstChild("Placa" .. slot)
			if placa and placa:IsA("BasePart") then
				placa.Transparency = if slot <= livres then 0 else 1
			end
		end
	end
end

function Bases.minha(): number?
	return Contexto.jogador:GetAttribute("Base") :: number?
end

function Bases.portal(cor: Color3)
	local mapa = workspace:FindFirstChild("Mapa")
	local portal = mapa and mapa:FindFirstChild("PortalInicio")
	local brilho = portal and portal:FindFirstChild("Brilho")
	if brilho and brilho:IsA("BasePart") then
		brilho.Color = cor
		TweenService:Create(brilho, TweenInfo.new(6), { Color = Color3.fromRGB(150, 120, 255) }):Play()
	end
end

function Bases.iniciar(tela: Instance)
	local mapa = workspace:WaitForChild("Mapa")
	local pasta = mapa:WaitForChild("Bases")
	for i = 1, Config.BASE.MAX_JOGADORES do
		lista[i] = preparar(pasta:WaitForChild("Base" .. i), tela)
	end
	task.spawn(function()
		while true do
			for _, b in lista do
				atualizar(b)
			end
			task.wait(0.25)
		end
	end)
	-- listras da esteira andando (só visual; 30 Hz basta)
	local listras: { BasePart } = {}
	for _, p in mapa:WaitForChild("Esteira"):GetChildren() do
		if p.Name == "Listra" and p:IsA("BasePart") then
			table.insert(listras, p)
		end
	end
	local E = Layout.ESTEIRA
	local cfs: { CFrame } = {}
	local acum = 0
	RunService.PreRender:Connect(function(dt)
		acum += dt
		if acum < 1 / 30 or #listras == 0 then
			return
		end
		acum = 0
		local desl = (Contexto.agora() * Config.ESTEIRA.VELOCIDADE) % 6
		for i in listras do
			cfs[i] = CFrame.new(0, E.topo + 0.02, E.z0 + (i - 1) * 6 + desl)
		end
		workspace:BulkMoveTo(listras, cfs, Enum.BulkMoveMode.FireCFrameChanged)
	end)
end

return Bases
