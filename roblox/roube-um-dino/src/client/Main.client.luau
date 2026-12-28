--!strict
local Lighting = game:GetService("Lighting")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")

if not game:IsLoaded() then
	game.Loaded:Wait()
end
local pasta = script.Parent
local Shared = ReplicatedStorage:WaitForChild("Shared")
local Raridades = require(Shared:WaitForChild("Raridades"))
local Contexto = require(pasta:WaitForChild("Contexto"))
local DinoAnimator = require(pasta:WaitForChild("DinoAnimator"))
local Letreiros = require(pasta:WaitForChild("Letreiros"))
local Bases = require(pasta:WaitForChild("Bases"))
local Sons = require(pasta:WaitForChild("Sons"))
local Gui = require(pasta:WaitForChild("Gui"))
local UI = require(pasta:WaitForChild("UI"))

-- LightingStyle é nova e não existe no banco de propriedades do rojo 7.4: se o motor não deixar, fica o padrão.
pcall(function()
	(Lighting :: any).LightingStyle = (Enum :: any).LightingStyle.Soft
end)

-- Letreiros 3D ficam numa pasta própria do PlayerGui, para sobreviver ao respawn.
local mundo = Instance.new("Folder")
mundo.Name = "Letreiros"
mundo.Parent = Contexto.jogador:WaitForChild("PlayerGui")

UI.iniciar()
Letreiros.iniciar(mundo) -- antes do animador: escuta os dinos que ele montar
DinoAnimator.iniciar()

-- ===== momentos =====
local cor = Lighting:FindFirstChildOfClass("ColorCorrectionEffect")
local tomNormal = if cor then cor.TintColor else Color3.new(1, 1, 1)
local TOM_EVENTO = { meteoros = Color3.fromRGB(255, 226, 214), dourada = Color3.fromRGB(255, 240, 200), liquidacao = Color3.fromRGB(230, 255, 238) }

local function tomAtual(): Color3
	return TOM_EVENTO[(Contexto.pastaJogo:GetAttribute("Evento") or "") :: string] or tomNormal
end

local function destacarLadrao(id: number)
	local p = Players:GetPlayerByUserId(id)
	local ch = p and p.Character
	if not p or not ch then
		return
	end
	local h = Instance.new("Highlight")
	h.FillColor = Gui.COR.perigo
	h.OutlineColor = Gui.COR.perigo
	h.FillTransparency = 0.6
	h.DepthMode = Enum.HighlightDepthMode.AlwaysOnTop
	h.Adornee = ch
	h.Parent = ch
	task.spawn(function()
		repeat
			task.wait(0.3)
		until p.Parent == nil or p.Character ~= ch or ((p:GetAttribute("Carregando") or "") :: string) == ""
		h:Destroy()
	end)
end

Contexto.remoto("Aviso").OnClientEvent:Connect(function(tipo: string, texto: string, extra: any)
	if tipo == "raro" then
		local tier = extra :: number
		local r = Raridades[tier]
		if not r then
			return
		end
		if tier >= 6 then
			UI.anunciar(texto, r.cor, if tier == 6 then 3 elseif tier == 7 then 4 else 6)
			Sons.tocar("raro")
		end
		Bases.portal(r.cor)
		if tier == 8 and cor and not Contexto.reduzido then
			cor.TintColor = Color3.fromRGB(235, 225, 255)
			TweenService:Create(cor, TweenInfo.new(1.2), { TintColor = tomAtual() }):Play()
		end
	elseif tipo == "evento" then
		UI.anunciar(texto, Gui.COR.dinheiro, 6)
		Sons.tocar("raro")
	else
		UI.aviso(tipo, texto)
		if tipo == "perigo" and type(extra) == "number" then
			destacarLadrao(extra)
		end
	end
end)

Contexto.remoto("Impacto").OnClientEvent:Connect(function(velocidade: Vector3, _segundos: number)
	local ch = Contexto.jogador.Character
	local raiz = ch and ch:FindFirstChild("HumanoidRootPart")
	if raiz and raiz:IsA("BasePart") then
		raiz.AssemblyLinearVelocity = velocidade
	end
	Sons.tocar("golpe")
end)

-- Balanço da raquete: só visual, gira o cabo pelo Grip (não depende de Motor6D do avatar nem de animação enviada).
local function prepararRaquete(t: Instance)
	if t:IsA("Tool") and t.Name == "Raquete" and not t:GetAttribute("Pronta") then
		t:SetAttribute("Pronta", true)
		local normal = t.Grip
		t.Activated:Connect(function()
			Sons.tocar("golpe")
			t.Grip = normal * CFrame.Angles(math.rad(75), 0, 0)
			TweenService:Create(t, TweenInfo.new(0.35, Enum.EasingStyle.Back), { Grip = normal }):Play()
		end)
	end
end
local function aoPersonagem(ch: Model)
	ch.ChildAdded:Connect(prepararRaquete)
	for _, c in ch:GetChildren() do
		prepararRaquete(c)
	end
end
Contexto.jogador.CharacterAdded:Connect(aoPersonagem)
if Contexto.jogador.Character then
	aoPersonagem(Contexto.jogador.Character)
end

Contexto.pastaJogo:GetAttributeChangedSignal("Evento"):Connect(function()
	if cor then
		TweenService:Create(cor, TweenInfo.new(1.5), { TintColor = tomAtual() }):Play()
	end
end)

-- Chuva de meteoros no céu, só no cliente e sem partículas: bola Neon + Trail.
task.spawn(function()
	local r = Random.new()
	while true do
		task.wait(r:NextNumber(0.35, 0.9))
		if Contexto.pastaJogo:GetAttribute("Evento") == "meteoros" and not Contexto.reduzido then
			local p = Instance.new("Part")
			p.Shape = Enum.PartType.Ball
			p.Size = Vector3.one * r:NextNumber(2.5, 5)
			p.Material = Enum.Material.Neon
			p.Color = Color3.fromRGB(255, 170, 90)
			p.Anchored, p.CanCollide, p.CanQuery, p.CanTouch, p.CastShadow = true, false, false, false, false
			local ini = Vector3.new(r:NextNumber(-260, 260), 170, r:NextNumber(-330, 100))
			p.Position = ini
			local a0, a1 = Instance.new("Attachment"), Instance.new("Attachment")
			a0.Position, a1.Position = Vector3.new(0, 1.2, 0), Vector3.new(0, -1.2, 0)
			a0.Parent, a1.Parent = p, p
			local t = Instance.new("Trail")
			t.Attachment0, t.Attachment1 = a0, a1
			t.Lifetime = 0.8
			t.LightEmission = 1
			t.FaceCamera = true
			t.Color = ColorSequence.new(Color3.fromRGB(255, 220, 140), Color3.fromRGB(255, 90, 70))
			t.Transparency = NumberSequence.new(0.2, 1)
			t.WidthScale = NumberSequence.new(1, 0)
			t.Parent = p
			p.Parent = workspace
			local tw = TweenService:Create(p, TweenInfo.new(r:NextNumber(1.8, 2.6), Enum.EasingStyle.Linear), { Position = ini + Vector3.new(110, -200, 60) })
			tw.Completed:Connect(function()
				p:Destroy()
			end)
			tw:Play()
		end
	end
end)

-- por último: só isto espera o mapa, que o servidor constrói ao iniciar
Bases.iniciar(mundo)
