--!strict
-- Mapa inteiro por código. Tudo ancorado; cores menos saturadas que as dos dinos, para o destaque ficar neles.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Shared")
local Layout = require(Shared.Layout)
local Config = require(Shared.Config)

local MapBuilder = {}

local V, CF, rgb = Vector3.new, CFrame.new, Color3.fromRGB
local PI = math.pi
local DE_PE = CFrame.Angles(0, 0, PI / 2) -- Cylinder tem o eixo em X; isto o deixa de pé

MapBuilder.CORES_BASE = {
	rgb(255, 140, 140), rgb(255, 196, 110), rgb(140, 214, 140), rgb(120, 196, 250), rgb(184, 150, 250), rgb(250, 158, 214),
}
local GRAMA, CAMINHO, ESTEIRA = rgb(156, 220, 130), rgb(250, 232, 200), rgb(232, 72, 92)
local OURO, PEDRA, AGUA = rgb(255, 214, 120), rgb(206, 204, 220), rgb(130, 212, 240)
local FOLHA, FLOR, TRONCO, CREME = rgb(110, 196, 130), rgb(255, 176, 196), rgb(176, 132, 104), rgb(255, 246, 230)

type Op = { forma: Enum.PartType?, neon: boolean?, transp: number?, colide: boolean?, sombra: boolean?, nome: string? }

local function peca(pai: Instance, tam: Vector3, cf: CFrame, cor: Color3, o: Op?): Part
	local op: Op = o or {}
	local p = Instance.new("Part")
	p.Shape = op.forma or Enum.PartType.Block
	p.Size = tam
	p.CFrame = cf
	p.Color = cor
	p.Material = if op.neon then Enum.Material.Neon else Enum.Material.SmoothPlastic
	p.Transparency = op.transp or 0
	p.CanCollide = op.colide ~= false
	p.CanTouch = false
	p.CastShadow = op.sombra ~= false
	p.Anchored = true
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Name = op.nome or "Peca"
	p.Parent = pai
	return p
end

local CIL, BOLA = Enum.PartType.Cylinder, Enum.PartType.Ball

local function disco(pai: Instance, diam: number, alto: number, cf: CFrame, cor: Color3, o: Op?): Part
	local op: Op = table.clone(o or {}) :: any
	op.forma = CIL
	return peca(pai, V(alto, diam, diam), cf * DE_PE, cor, op)
end

local function rampa(pai: Instance, tam: Vector3, cf: CFrame, cor: Color3)
	local w = Instance.new("WedgePart")
	w.Size = tam
	w.CFrame = cf
	w.Color = cor
	w.Material = Enum.Material.SmoothPlastic
	w.Anchored = true
	w.CanTouch = false
	w.TopSurface = Enum.SurfaceType.Smooth
	w.BottomSurface = Enum.SurfaceType.Smooth
	w.Name = "Rampa"
	w.Parent = pai
end

local function modelo(nome: string, pai: Instance): Model
	local m = Instance.new("Model")
	m.Name = nome
	m.Parent = pai
	return m
end

local function arvore(pai: Instance, pos: Vector3, k: number, cor: Color3)
	disco(pai, 1.6 * k, 6 * k, CF(pos + V(0, 3 * k, 0)), TRONCO, { colide = false })
	peca(pai, V(7, 7, 7) * k, CF(pos + V(0, 8 * k, 0)), cor, { forma = BOLA, colide = false })
	peca(pai, V(5, 5, 5) * k, CF(pos + V(2.4 * k, 6.6 * k, 1 * k)), cor:Lerp(rgb(255, 255, 255), 0.1), { forma = BOLA, colide = false })
	peca(pai, V(4.4, 4.4, 4.4) * k, CF(pos + V(-2.4 * k, 7 * k, -0.8 * k)), cor:Lerp(rgb(60, 120, 110), 0.12), { forma = BOLA, colide = false })
end

local function ovo(pai: Instance, pos: Vector3, k: number, cor: Color3, pintas: Color3)
	local p = peca(pai, V(4, 5.2, 4) * k, CF(pos + V(0, 2.3 * k, 0)) * CFrame.Angles(0.1, 0, 0.08), cor, { colide = false })
	local m = Instance.new("SpecialMesh")
	m.MeshType = Enum.MeshType.Sphere
	m.Parent = p
	for i = 0, 4 do
		local a = i * 2.4
		local alt = 1.2 + (i % 3) * 1.1
		local r = 1.94 * math.sqrt(math.max(0.05, 1 - ((alt - 2.3) / 2.6) ^ 2))
		peca(pai, V(0.9, 0.9, 0.9) * k, CF(pos + V(math.cos(a) * r, alt, math.sin(a) * r) * k * 0.93), pintas, { forma = BOLA, colide = false, sombra = false })
	end
end

local function construirBase(i: number, pai: Instance): Model
	local cor = MapBuilder.CORES_BASE[i]
	local clara = cor:Lerp(rgb(255, 255, 255), 0.62)
	local B, L = Layout.BASE, Layout.base(i)
	local m = modelo("Base" .. i, pai)
	m:SetAttribute("Indice", i)
	m:SetAttribute("Dono", 0)
	m:SetAttribute("DonoNome", "")
	m:SetAttribute("TrancaAte", 0)
	m:SetAttribute("RecargaAte", 0)
	m:SetAttribute("Pedestais", Config.BASE.PEDESTAIS_INICIAIS)

	-- piso e terraços: tampo a 0,05 do chão para não brigar com a grama
	peca(m, V(B.largura, 1, B.fundo), L * CF(0, -0.45, B.fundo / 2), clara, { nome = "Piso", sombra = false })
	local antes = 0
	for n, t in Layout.TERRACOS do
		local tom = clara:Lerp(cor, 0.16 * n)
		peca(m, V(B.largura, t.y - antes, B.fundo - t.z), L * CF(0, antes + (t.y - antes) / 2 + 0.04, (B.fundo + t.z) / 2), tom, { nome = "Terraco" })
		rampa(m, V(B.largura, t.y - antes, Layout.RAMPA), L * CF(0, antes + (t.y - antes) / 2 + 0.04, t.z - Layout.RAMPA / 2), tom:Lerp(cor, 0.2))
		antes = t.y
	end
	-- faixa colorida na entrada
	peca(m, V(B.largura, 0.12, 1.2), L * CF(0, 0.08, 0.6), cor, { colide = false, sombra = false })

	-- mureta baixa com pilares redondos (dá para pular quando está destrancada)
	for _, s in { -1, 1 } do
		peca(m, V(1.2, 3, B.fundo), L * CF(s * (B.largura / 2 - 0.6), 1.5, B.fundo / 2), cor)
		for _, z in { 1, 21, 41, 61 } do
			local alto = 5 + Layout.piso(z)
			disco(m, 2.4, alto, L * CF(s * (B.largura / 2 - 0.6), alto / 2, z), CREME)
			peca(m, V(2.8, 2.8, 2.8), L * CF(s * (B.largura / 2 - 0.6), alto + 0.9, z), cor, { forma = BOLA })
		end
	end
	peca(m, V(B.largura, 6, 1.2), L * CF(0, 3, B.fundo - 0.6), cor)

	-- pórtico da entrada, com lugar para o letreiro
	for _, s in { -1, 1 } do
		disco(m, 2, 15, L * CF(s * 11, 7.5, 0.6), CREME)
		peca(m, V(3, 3, 3), L * CF(s * 11, 15.6, 0.6), cor, { forma = BOLA })
	end
	peca(m, V(22, 4.4, 1), L * CF(0, 13, 0.6), cor, { nome = "Letreiro", colide = false })
	peca(m, V(21, 3.4, 1.2), L * CF(0, 13, 0.6), CREME, { nome = "LetreiroFundo", colide = false, sombra = false })

	-- pedestais e placas de coleta
	for slot = 1, Config.BASE.PEDESTAIS_MAX do
		local p = Layout.pedestal(slot)
		local chao = p.Y - Layout.PEDESTAL.alto
		disco(m, 8, 0.5, L * CF(p.X, chao + 0.25, p.Z), cor, { nome = "Aro" .. slot })
		disco(m, 7.2, 0.8, L * CF(p.X, chao + 0.4, p.Z), CREME, { nome = "Pedestal" .. slot })
		local pl = Layout.placa(slot)
		peca(m, V(Layout.PLACA.largura, 0.2, Layout.PLACA.fundo), L * CF(pl.X, pl.Y + 0.12, pl.Z), OURO, { nome = "Placa" .. slot, colide = false, sombra = false })
	end

	-- botão da tranca
	local b = Layout.BOTAO
	disco(m, 5.6, 0.3, L * CF(b.X, 0.2, b.Z), CREME, { colide = false })
	disco(m, 4.4, 0.6, L * CF(b.X, 0.35, b.Z), rgb(255, 86, 86), { nome = "Botao", colide = false })

	-- Barreira: o servidor nunca a torna sólida. Cada cliente mostra e solidifica a SUA versão (a do próprio dono
	-- continua atravessável), e o servidor garante a regra expulsando quem estiver dentro.
	local h = Layout.BARREIRA_ALTURA
	for n, w in {
		{ V(B.largura, h, 0.5), V(0, h / 2, 0) }, { V(B.largura, h, 0.5), V(0, h / 2, B.fundo) },
		{ V(0.5, h, B.fundo), V(-B.largura / 2, h / 2, B.fundo / 2) }, { V(0.5, h, B.fundo), V(B.largura / 2, h / 2, B.fundo / 2) },
	} do
		peca(m, w[1], L * CF(w[2]), cor:Lerp(rgb(255, 255, 255), 0.3), { nome = "Barreira", transp = 1, colide = false, sombra = false })
		local eixoX = n <= 2
		peca(m, if eixoX then V(B.largura, 0.5, 0.7) else V(0.7, 0.5, B.fundo), L * CF(w[2] + V(0, h / 2, 0)), cor, { nome = "BarreiraBorda", neon = true, transp = 1, colide = false, sombra = false })
	end

	local s = Instance.new("SpawnLocation")
	s.Name = "Nascimento"
	s.Size = V(7, 0.3, 5)
	s.CFrame = L * CF(Layout.NASCER + V(0, 0.1, 0))
	s.Color = CREME
	s.Material = Enum.Material.SmoothPlastic
	s.TopSurface = Enum.SurfaceType.Smooth
	s.Anchored = true
	s.CanCollide = false
	s.CanTouch = false
	s.Neutral = true
	s.Duration = 0
	s.Parent = m
	m:SetAttribute("Pecas", #m:GetChildren()) -- o cliente espera todas chegarem
	return m
end

local function portal(pai: Instance, z: number, cor: Color3, nome: string)
	local m = modelo(nome, pai)
	local s = if z < 0 then -1 else 1
	-- arco de pedras redondas em volta de um disco luminoso
	for i = 0, 10 do
		local a = PI * i / 10
		local k = 5.6 + (i % 2) * 0.9
		peca(m, V(k, k, k), CF(math.cos(a) * 10.5, math.sin(a) * 11 + 0.6, z + s * 1.6), if i % 2 == 0 then PEDRA else PEDRA:Lerp(rgb(150, 146, 176), 0.35), { forma = BOLA })
	end
	peca(m, V(0.8, 18.5, 18.5), CF(0, 2.6, z + s * 1.4) * CFrame.Angles(0, PI / 2, 0), cor, { forma = CIL, neon = true, colide = false, nome = "Brilho", sombra = false })
	peca(m, V(0.9, 14, 14), CF(0, 2.6, z + s * 1.3) * CFrame.Angles(0, PI / 2, 0), cor:Lerp(rgb(255, 255, 255), 0.45), { forma = CIL, neon = true, colide = false, nome = "BrilhoCentro", sombra = false })
	peca(m, V(30, 24, 8), CF(0, 6, z + s * 7), PEDRA, { transp = 1, sombra = false })
end

local function vulcao(pai: Instance)
	local m = modelo("Vulcao", pai)
	local base = V(0, -2, -236)
	for i = 0, 6 do
		disco(m, 118 - i * 14, 11, CF(base + V(0, 5 + i * 10, 0)), rgb(176, 148, 168):Lerp(rgb(130, 100, 128), i / 7), { colide = false, sombra = false })
	end
	disco(m, 24, 2, CF(base + V(0, 71, 0)), rgb(255, 150, 80), { neon = true, colide = false, sombra = false })
	for i, a in { 0.5, 1.45, 2.4 } do
		for k = 0, 3 do
			local r = 20 + k * 7
			peca(m, V(7 - k * 0.6, 13, 7 - k * 0.6), CF(base + V(math.cos(a) * r, 65 - k * 10.5 - i, math.sin(a) * r)) * CFrame.Angles(0, -a, 0), rgb(255, 160, 90), { neon = true, colide = false, sombra = false })
		end
	end
	for _, n in { { 2, 84, 0, 20 }, { 12, 95, 3, 25 }, { 27, 107, 0, 30 }, { 47, 116, -4, 24 }, { 64, 121, 0, 16 } } do
		peca(m, V(1, 1, 1) * n[4], CF(base + V(n[1], n[2], n[3])), rgb(250, 244, 252), { forma = BOLA, colide = false, sombra = false, transp = 0.1 })
	end
end

function MapBuilder.construir(destino: Instance?): { Model }
	local mapa = modelo("Mapa", destino or workspace)
	local C, E = Layout.CHAO, Layout.ESTEIRA

	local mar = peca(mapa, V(1600, 1, 1600), CF(0, -4.5, 0), AGUA, { nome = "Mar", sombra = false })
	mar.Reflectance = 0.05
	peca(mapa, V(C.X + 14, 3, C.Z + 14), CF(0, -2.6, 0), rgb(250, 230, 184), { nome = "Areia", sombra = false })
	peca(mapa, C, CF(0, -C.Y / 2, 0), GRAMA, { nome = "Grama" })
	peca(mapa, V(2 * Layout.BASE.frenteX, 0.12, E.z1 - E.z0 + 16), CF(0, 0.02, 0), CAMINHO, { nome = "Caminho", sombra = false })

	-- paredes invisíveis na borda da ilha
	for _, s in { -1, 1 } do
		peca(mapa, V(2, 60, C.Z), CF(s * C.X / 2, 28, 0), PEDRA, { transp = 1, sombra = false, nome = "Limite" })
		peca(mapa, V(C.X, 60, 2), CF(0, 28, s * C.Z / 2), PEDRA, { transp = 1, sombra = false, nome = "Limite" })
	end

	-- esteira
	local est = modelo("Esteira", mapa)
	local comp = E.z1 - E.z0
	peca(est, V(E.largura, E.topo, comp), CF(0, E.topo / 2, 0), ESTEIRA, { nome = "Tapete" })
	for _, s in { -1, 1 } do
		peca(est, V(1.1, 1, comp), CF(s * (E.largura / 2 + 0.55), 0.5, 0), OURO)
	end
	for n = 0, comp // 6 - 1 do
		peca(est, V(E.largura - 1.4, 0.06, 1.5), CF(0, E.topo + 0.02, E.z0 + 3 + n * 6), ESTEIRA:Lerp(rgb(255, 255, 255), 0.22), { nome = "Listra", colide = false, sombra = false })
	end
	portal(mapa, E.z0, rgb(150, 120, 255), "PortalInicio")
	portal(mapa, E.z1, rgb(96, 205, 160), "PortalFim")

	local bases = {}
	local pastaBases = modelo("Bases", mapa)
	for i = 1, Config.BASE.MAX_JOGADORES do
		bases[i] = construirBase(i, pastaBases)
	end

	-- decoração: posições fixas (nada aleatório, o mapa é igual em todo servidor)
	local deco = modelo("Decoracao", mapa)
	vulcao(deco)
	local copas = { FOLHA, FLOR, rgb(150, 214, 140) }
	for i = 0, 13 do
		local z = -150 + i * 23
		for _, s in { -1, 1 } do
			arvore(deco, V(s * (108 + (i * 7) % 17), 0, z), 1 + (i * 3 % 5) * 0.12, copas[(i + (if s > 0 then 1 else 0)) % 3 + 1])
		end
	end
	for _, s in { -1, 1 } do
		for i, x in { 32, 52, 74, 94 } do
			arvore(deco, V(s * x, 0, -150 - (i % 2) * 8), 1.1 + (i % 3) * 0.15, copas[i % 3 + 1])
			arvore(deco, V(s * x, 0, 150 + (i % 2) * 8), 1.1 + (i % 3) * 0.15, copas[(i + 1) % 3 + 1])
		end
		ovo(deco, V(s * 19, 0, E.z0 + 3), 1.25, rgb(255, 246, 226), rgb(255, 150, 160))
		ovo(deco, V(s * 25, 0, E.z0 - 3), 0.9, rgb(214, 240, 255), rgb(120, 170, 250))
		ovo(deco, V(s * 19, 0, E.z1 - 3), 1.1, rgb(236, 226, 255), rgb(176, 130, 250))
		-- arbustos entre as bases
		for _, z in { -42, 42 } do
			for k = 0, 4 do
				local x = s * (30 + k * 12)
				peca(deco, V(5, 5, 5), CF(x, 0.6, z), if k % 2 == 0 then FOLHA else FLOR, { forma = BOLA, colide = false })
			end
		end
	end
	return bases
end

return MapBuilder
