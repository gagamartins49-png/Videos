--!strict
-- Raquete. Usa Tool.Activated no SERVIDOR: não existe remote de "acertei fulano" para ser falsificado.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)
local Jogo = require(script.Parent.Jogo)
local StealService = require(script.Parent.StealService)

local CombatService = {}
local R = Config.RAQUETE
local ultimoGolpe: { [Player]: number } = {}
local imuneAte: { [Player]: number } = {}

local function peca(nome: string, tam: Vector3, cf: CFrame, cor: Color3, cabo: BasePart?, forma: Enum.PartType?): Part
	local p = Instance.new("Part")
	p.Name = nome
	p.Shape = forma or Enum.PartType.Block
	p.Size = tam
	p.Color = cor
	p.Material = Enum.Material.SmoothPlastic
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.CanCollide = false
	p.Massless = true
	if cabo then
		p.CFrame = cabo.CFrame * cf
		local w = Instance.new("WeldConstraint")
		w.Part0 = cabo
		w.Part1 = p
		w.Parent = p
	end
	return p
end

local function criarRaquete(): Tool
	local t = Instance.new("Tool")
	t.Name = "Raquete"
	t.ToolTip = "Clique para derrubar ladrões"
	t.CanBeDropped = false
	t.RequiresHandle = true
	local cabo = peca("Handle", Vector3.new(0.35, 1.5, 0.35), CFrame.new(), Color3.fromRGB(150, 104, 78))
	cabo.Parent = t
	local aro = peca("Aro", Vector3.new(0.28, 2.1, 2.1), CFrame.new(0, 1.7, 0) * CFrame.Angles(0, math.pi / 2, 0), Color3.fromRGB(255, 110, 120), cabo, Enum.PartType.Cylinder)
	aro.Parent = t
	local rede = peca("Rede", Vector3.new(0.32, 1.7, 1.7), CFrame.new(0, 1.7, 0) * CFrame.Angles(0, math.pi / 2, 0), Color3.fromRGB(255, 246, 226), cabo, Enum.PartType.Cylinder)
	rede.Parent = t
	t.Grip = CFrame.new(0, -0.45, 0)
	return t
end

local function golpear(p: Player)
	local agora = os.clock()
	local raiz = Jogo.raiz(p)
	local j = Jogo.jogador(p)
	if not raiz or not j or j.carregando or StealService.tonto(p) or agora - (ultimoGolpe[p] or 0) < R.RECARGA then
		return
	end
	ultimoGolpe[p] = agora
	-- alvo mais próximo dentro do alcance e à frente; quem carrega um dino tem prioridade
	local alvo: Player? = nil
	local melhor = math.huge
	for _, outro in Players:GetPlayers() do
		if outro ~= p then
			local r2 = Jogo.raiz(outro)
			if r2 then
				local delta = r2.Position - raiz.Position
				local dist = delta.Magnitude
				local plano = Vector3.new(delta.X, 0, delta.Z)
				local naFrente = plano.Magnitude < 2 or plano.Unit:Dot(raiz.CFrame.LookVector) > 0.1
				if dist <= R.ALCANCE and naFrente then
					local oj = Jogo.jogador(outro)
					local nota = dist - (if oj and oj.carregando then 100 else 0)
					if nota < melhor then
						melhor = nota
						alvo = outro
					end
				end
			end
		end
	end
	if not alvo then
		return
	end
	local r2 = Jogo.raiz(alvo) :: BasePart
	StealService.derrubar(alvo, `{p.DisplayName} derrubou você! O dino voltou para o dono.`)
	if agora < (imuneAte[alvo] or 0) then
		return -- já apanhou há pouco: não dá para prender alguém em tontura infinita
	end
	imuneAte[alvo] = agora + R.IMUNIDADE
	StealService.atordoar(alvo, R.TONTURA)
	local dir = Vector3.new(r2.Position.X - raiz.Position.X, 0, r2.Position.Z - raiz.Position.Z)
	dir = if dir.Magnitude > 0.1 then dir.Unit else raiz.CFrame.LookVector;
	-- o personagem é simulado pelo cliente dele, então o empurrão tem de ser aplicado lá
	(Jogo.remotos:WaitForChild("Impacto") :: RemoteEvent):FireClient(alvo, dir * R.EMPURRAO + Vector3.new(0, 28, 0), R.TONTURA)
end

local function equipar(p: Player)
	local mochila = p:WaitForChild("Backpack", 10)
	if not mochila or mochila:FindFirstChild("Raquete") or (p.Character and p.Character:FindFirstChild("Raquete")) then
		return
	end
	local t = criarRaquete()
	t.Activated:Connect(function()
		if t.Parent == p.Character then
			golpear(p)
		end
	end)
	t.Equipped:Connect(function()
		local j = Jogo.jogador(p)
		local _, hum = Jogo.raiz(p)
		if hum and j and j.carregando then
			task.defer(function()
				hum:UnequipTools()
			end)
		end
	end)
	t.Parent = mochila
end

function CombatService.iniciar()
	local function preparar(p: Player)
		p.CharacterAdded:Connect(function()
			equipar(p)
			StealService.atualizarVelocidade(p)
		end)
		if p.Character then
			equipar(p)
		end
	end
	Players.PlayerAdded:Connect(preparar)
	for _, p in Players:GetPlayers() do
		task.spawn(preparar, p)
	end
	Players.PlayerRemoving:Connect(function(p)
		ultimoGolpe[p] = nil
		imuneAte[p] = nil
	end)
end

return CombatService
