--!strict
-- Efeitos por raridade, montados no CLIENTE a partir da receita de Raridades.luau.
-- Regra: a raridade nunca depende só de partículas. Se uma textura rbxasset:// sumir, anéis (Beam sem textura), disco,
-- orbitais, luz e contorno continuam mostrando o tier.
local DinoBuilder = require(script.Parent.DinoBuilder)
local Raridades = require(script.Parent.Raridades)
local Catalogo = require(script.Parent.DinoCatalog)
local Config = require(script.Parent.Config)

local VfxBuilder = {}

export type Opcoes = { particulas: boolean, fator: number, luz: boolean, contorno: boolean, reduzido: boolean }
type Giro = { part: BasePart, vel: number, y: number, beams: { Beam } }
export type Vfx = {
	pasta: Folder,
	centro: BasePart,
	tier: Raridades.Tier,
	rig: DinoBuilder.Rig,
	opcoes: Opcoes?,
	emissores: { ParticleEmitter },
	taxas: { number }, -- Rate de cada emissor com fator 1
	giros: { Giro },
	orbitais: { BasePart },
	fixos: { { part: BasePart, cf: CFrame } }, -- acompanham a raiz
	sombra: BasePart?,
	luz: PointLight?,
	contorno: Highlight?,
	onda: BasePart?,
	matizados: { Beam },
	proximaCor: number,
	fase: number,
}

local TEXTURAS = {
	brilho = "rbxasset://textures/particles/sparkles_main.dds",
	fogo = "rbxasset://textures/particles/fire_main.dds",
	fumaca = "rbxasset://textures/particles/smoke_main.dds",
}
VfxBuilder.PERIODO_ONDA = 4
local ATE_O_CHAO = Config.ROUBO.ALTURA_CARREGADO + 3 -- a raiz do personagem fica a ~3 studs do chão

local NS, NSK, CS = NumberSequence.new, NumberSequenceKeypoint.new, ColorSequence.new

local function arcoIris(): ColorSequence
	local k = {}
	for i = 0, 6 do
		k[i + 1] = ColorSequenceKeypoint.new(i / 6, Color3.fromHSV((i / 6) % 1, 0.55, 1))
	end
	return CS(k)
end
VfxBuilder.ARCO_IRIS = arcoIris()

function VfxBuilder.corMatiz(t: number, i: number): Color3
	return Color3.fromHSV((t * 0.12 + i * 0.08) % 1, 0.55, 1)
end

local function parte(pai: Instance, tam: Vector3, forma: Enum.PartType, cor: Color3, transp: number, neon: boolean): Part
	local p = Instance.new("Part")
	p.Shape = forma
	p.Size = tam
	p.Color = cor
	p.Transparency = transp
	p.Material = if neon then Enum.Material.Neon else Enum.Material.SmoothPlastic
	p.Anchored = true
	p.CanCollide = false
	p.CanTouch = false
	p.CanQuery = false
	p.CastShadow = false
	p.Massless = true
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Parent = pai
	return p
end

local DEITADO = CFrame.Angles(0, 0, math.pi / 2)

-- Dois Beams curvos formam o círculo (Bézier com curva 4r/3). FaceCamera = true: a documentação não diz para que lado a
-- largura se abre com false, e assim o anel é visível de qualquer ângulo.
local function anel(v: Vfx, r: number, largura: number, vel: number, y: number, cor: ColorSequence, cometa: boolean, transp: number): Giro
	local p = parte(v.pasta, Vector3.new(0.2, 0.2, 0.2), Enum.PartType.Block, Color3.new(1, 1, 1), 1, false)
	local a0, a1 = Instance.new("Attachment"), Instance.new("Attachment")
	a0.CFrame = CFrame.fromMatrix(Vector3.new(r, 0, 0), Vector3.new(0, 0, 1), Vector3.yAxis)
	a1.CFrame = CFrame.fromMatrix(Vector3.new(-r, 0, 0), Vector3.new(0, 0, -1), Vector3.yAxis)
	a0.Parent = p
	a1.Parent = p
	local beams = {}
	for i = 1, 2 do
		local b = Instance.new("Beam")
		b.Attachment0 = if i == 1 then a0 else a1
		b.Attachment1 = if i == 1 then a1 else a0
		b.CurveSize0 = 4 * r / 3
		b.CurveSize1 = 4 * r / 3
		b.Segments = 20
		b.FaceCamera = true
		b.Width0 = largura
		b.Width1 = if cometa then largura * 0.4 else largura
		b.LightEmission = 1
		b.LightInfluence = 0
		b.Color = cor
		b.Transparency = if cometa then NS(0.15, 0.9) else NS(transp)
		b.Parent = p
		beams[i] = b
	end
	local g: Giro = { part = p, vel = vel, y = y, beams = beams }
	table.insert(v.giros, g)
	return g
end

local function emissor(pai: BasePart, rate: number, cor: ColorSequence): ParticleEmitter
	local e = Instance.new("ParticleEmitter")
	e.Rate = rate
	e.Color = cor
	e.LightInfluence = 0
	e.Enabled = false
	e.Parent = pai
	return e
end

function VfxBuilder.criar(rig: DinoBuilder.Rig, pai: Instance, fase: number): Vfx
	local tier = Raridades[rig.dino.tier]
	local rec = tier.vfx
	local S, H = rig.escala, rig.altura
	local pasta = Instance.new("Folder")
	pasta.Name = "Vfx"
	pasta.Parent = pai

	local centro = parte(pasta, Vector3.new(3.4 * S, H, 4.2 * S), Enum.PartType.Block, tier.cor, 1, false)
	centro.Name = "VfxCore"
	local v: Vfx = {
		pasta = pasta, centro = centro, tier = tier, rig = rig, sombra = nil, opcoes = nil, emissores = {}, taxas = {}, giros = {}, orbitais = {},
		fixos = { { part = centro, cf = CFrame.new(0, H / 2, 0) } }, luz = nil, contorno = nil, onda = nil, matizados = {},
		proximaCor = 0, fase = fase,
	}
	-- sombra de contato: todo tier tem
	local sombra = parte(pasta, Vector3.new(0.05, 3.3 * S, 3.3 * S), Enum.PartType.Cylinder, Color3.new(0, 0, 0), 0.75, false)
	v.sombra = sombra
	table.insert(v.fixos, { part = sombra, cf = CFrame.new(0, 0.06, 0.25 * S) * DEITADO })

	local cor = if rec.matiz then VfxBuilder.ARCO_IRIS else CS(tier.cor)
	if rec.disco > 0 then
		local d = parte(pasta, Vector3.new(0.05, 4.4 * S, 4.4 * S), Enum.PartType.Cylinder, tier.cor, 1 - rec.disco, true)
		table.insert(v.fixos, { part = d, cf = CFrame.new(0, 0.09, 0) * DEITADO })
	end
	for i, a in rec.aneis do
		local g = anel(v, a.raio * S, a.largura, a.giro, 0.22 + i * 0.04, cor, a.giro ~= 0, 0.45)
		if rec.matiz then
			table.move(g.beams, 1, #g.beams, #v.matizados + 1, v.matizados)
		end
	end
	if rec.aureola then
		anel(v, 0.9 * S, 0.12, 0, H + 0.55 * S, CS(tier.cor2), false, 0.1)
	end
	for i = 1, rec.orbitais do
		local o = parte(pasta, Vector3.new(0.28, 0.28, 0.28) * S, Enum.PartType.Block, if i % 2 == 0 then tier.cor2 else tier.cor, 0, true)
		if rec.trail > 0 then
			local a0, a1 = Instance.new("Attachment"), Instance.new("Attachment")
			a0.Position = Vector3.new(0, 0.12, 0)
			a1.Position = Vector3.new(0, -0.12, 0)
			a0.Parent = o
			a1.Parent = o
			local t = Instance.new("Trail")
			t.Attachment0 = a0
			t.Attachment1 = a1
			t.Lifetime = rec.trail
			t.Color = if rec.matiz then VfxBuilder.ARCO_IRIS else CS(o.Color)
			t.Transparency = NS(0.3, 1)
			t.WidthScale = NS(1, 0)
			t.LightEmission = 1
			t.FaceCamera = true
			t.Parent = o
		end
		v.orbitais[i] = o
	end
	-- coluna de luz: três faixas, uma dentro da outra, para a borda não ficar dura
	if rec.coluna > 0 then
		local p = parte(pasta, Vector3.new(0.2, 0.2, 0.2), Enum.PartType.Block, tier.cor, 1, false)
		local a0, a1 = Instance.new("Attachment"), Instance.new("Attachment")
		a1.Position = Vector3.new(0, rec.coluna, 0)
		a0.Parent = p
		a1.Parent = p
		for _, k in { 1, 0.66, 0.33 } do
			local b = Instance.new("Beam")
			b.Attachment0 = a0
			b.Attachment1 = a1
			b.FaceCamera = true
			b.Width0 = 2.9 * S * k
			b.Width1 = 1.4 * S * k
			b.Segments = 4
			b.LightEmission = 1
			b.LightInfluence = 0
			b.Color = CS(tier.cor2, tier.cor)
			b.Transparency = NS(0.8, 1)
			b.Parent = p
			if rec.matiz then
				table.insert(v.matizados, b)
			end
		end
		table.insert(v.fixos, { part = p, cf = CFrame.new(0, 0.1, 0) })
	end
	if rec.onda then
		v.onda = parte(pasta, Vector3.new(0.06, 2 * S, 2 * S), Enum.PartType.Cylinder, Color3.new(1, 0.9, 1), 1, true)
	end
	return v
end

local function criarEmissores(v: Vfx, op: Opcoes)
	local rec, S, tier, rig = v.tier.vfx, v.rig.escala, v.tier, v.rig
	local mut = if rig.mutacao then Catalogo.MUTACAO_POR_ID[rig.mutacao] else nil
	local extra = if mut then mut.particulas else 0
	local cor = if rec.matiz then VfxBuilder.ARCO_IRIS else CS(tier.cor2, tier.cor)
	if rec.brilhoRate + extra > 0 then
		local e = emissor(v.centro, (rec.brilhoRate + extra) * op.fator, if mut and mut.id == "arcoiris" then VfxBuilder.ARCO_IRIS elseif mut and rec.brilhoRate == 0 then CS(mut.cor) else cor)
		local pico = math.max(rec.brilhoPico, 0.35) * S
		e.Texture = TEXTURAS.brilho
		e.Shape = Enum.ParticleEmitterShape.Sphere
		e.ShapeStyle = Enum.ParticleEmitterShapeStyle.Surface
		e.ShapeInOut = Enum.ParticleEmitterShapeInOut.Outward
		e.Speed = NumberRange.new(0.2, 0.6)
		e.Lifetime = NumberRange.new(0.9, 1.4)
		e.Rotation = NumberRange.new(0, 360)
		e.RotSpeed = NumberRange.new(-40, 40)
		e.LightEmission = math.max(rec.brilhoEmissao, 0.6)
		e.LockedToPart = true
		e.ZOffset = 0.4
		e.Size = NS({ NSK(0, 0), NSK(0.35, pico), NSK(1, 0) })
		e.Transparency = NS({ NSK(0, 1), NSK(0.2, 0.1), NSK(0.8, 0.3), NSK(1, 1) })
		table.insert(v.emissores, e)
		table.insert(v.taxas, rec.brilhoRate + extra)
	end
	if rec.subidaRate > 0 then
		local base = parte(v.pasta, Vector3.new(4.4 * S, 0.2, 4.4 * S), Enum.PartType.Block, tier.cor, 1, false)
		table.insert(v.fixos, { part = base, cf = CFrame.new(0, 0.2, 0) })
		local tema = rig.dino.tema
		local e = emissor(base, rec.subidaRate * op.fator * (if tema == "fumaca" then 0.5 else 1), if tema == "fogo" then CS(Color3.fromRGB(255, 210, 90), Color3.fromRGB(255, 90, 40)) else cor)
		e.Texture = TEXTURAS[tema] or TEXTURAS.brilho
		e.Shape = Enum.ParticleEmitterShape.Disc
		e.EmissionDirection = Enum.NormalId.Top
		e.Speed = NumberRange.new(1.5, 2.6)
		e.Lifetime = NumberRange.new(1.4, 2)
		e.Drag = 0.6
		e.Acceleration = Vector3.new(0, 0.8, 0)
		e.SpreadAngle = Vector2.new(8, 8)
		e.LightEmission = if tema == "fogo" then 0.9 else 0.8
		if tema == "fumaca" then
			e.Size = NS(0.7 * S, 1.3 * S)
			e.Transparency = NS({ NSK(0, 1), NSK(0.2, 0.75), NSK(1, 1) })
		else
			e.Size = NS((if tema == "fogo" then 0.5 else 0.22) * S, 0)
			e.Transparency = NS({ NSK(0, 1), NSK(0.15, 0.15), NSK(1, 1) })
		end
		table.insert(v.emissores, e)
		table.insert(v.taxas, rec.subidaRate * (if tema == "fumaca" then 0.5 else 1))
	end
end

-- Liga/desliga o que custa caro. Só mexe em propriedades quando algo muda.
function VfxBuilder.definir(v: Vfx, op: Opcoes)
	local antes = v.opcoes
	local rec, tier = v.tier.vfx, v.tier
	if op.particulas and #v.emissores == 0 then
		criarEmissores(v, op)
	end
	if not antes or antes.particulas ~= op.particulas then
		for _, e in v.emissores do
			e.Enabled = op.particulas
		end
	end
	if antes and antes.fator ~= op.fator then
		for i, e in v.emissores do
			e.Rate = v.taxas[i] * op.fator
		end
	end
	if op.luz and rec.luz > 0 and not v.luz then
		local l = Instance.new("PointLight")
		l.Color = tier.cor
		l.Brightness = rec.luz
		l.Range = rec.luzAlcance
		l.Shadows = false
		l.Parent = v.centro
		v.luz = l
	elseif not op.luz and v.luz then
		v.luz:Destroy()
		v.luz = nil
	end
	-- Highlight desligado ainda ocupa vaga no motor: por isso é destruído, não desativado
	if op.contorno and rec.contorno > 0 and not v.contorno then
		local h = Instance.new("Highlight")
		h.DepthMode = Enum.HighlightDepthMode.Occluded
		h.OutlineColor = tier.cor
		h.OutlineTransparency = 1 - rec.contorno
		h.FillColor = tier.cor2
		h.FillTransparency = 1 - rec.preenchimento
		h.Adornee = v.rig.modelo
		h.Parent = v.pasta
		v.contorno = h
	elseif not op.contorno and v.contorno then
		v.contorno:Destroy()
		v.contorno = nil
	end
	v.opcoes = op
end

-- Acrescenta às listas do BulkMoveTo as peças deste efeito.
function VfxBuilder.mover(v: Vfx, t: number, raiz: CFrame, partes: { BasePart }, cfs: { CFrame }, animar: boolean, carregado: boolean?)
	for _, f in v.fixos do
		table.insert(partes, f.part)
		-- nas mãos do ladrão a sombra fica no chão, aos pés dele, e não como um prato no ar
		table.insert(cfs, if carregado and f.part == v.sombra then raiz * CFrame.new(0, -ATE_O_CHAO, 0) * f.cf else raiz * f.cf)
	end
	for _, g in v.giros do
		table.insert(partes, g.part)
		table.insert(cfs, raiz * CFrame.new(0, g.y, 0) * CFrame.Angles(0, t * g.vel, 0))
	end
	local rec, S = v.tier.vfx, v.rig.escala
	local n = #v.orbitais
	local R, H = 1.6 * S, v.rig.altura + 0.4
	for i, o in v.orbitais do
		local a = t * rec.orbitaVel + v.fase + 2 * math.pi * i / n
		table.insert(partes, o)
		table.insert(cfs, raiz * CFrame.new(math.cos(a) * R, H + 0.25 * math.sin(1.7 * t + i), math.sin(a) * R) * CFrame.Angles(math.pi / 4, a, math.pi / 4))
	end
	if not animar then
		return
	end
	if v.luz and rec.luzPulsa then
		v.luz.Brightness = rec.luz * (1 + 0.15 * math.sin(2.2 * t))
	end
	local onda = v.onda
	if onda and v.opcoes and not v.opcoes.reduzido then
		local f = ((t + v.fase) % VfxBuilder.PERIODO_ONDA) / 0.7
		if f < 1 then
			local e = 1 - (1 - f) ^ 2
			local d = (2 + 10 * e) * S
			onda.Size = Vector3.new(0.06, d, d)
			onda.Transparency = 0.35 + 0.65 * f
			table.insert(partes, onda)
			table.insert(cfs, raiz * CFrame.new(0, 0.14, 0) * DEITADO)
		elseif onda.Transparency < 1 then
			onda.Transparency = 1
		end
	end
	-- matiz cíclico a 10 Hz
	if (rec.matiz or v.rig.mutacao == "arcoiris") and t >= v.proximaCor then
		v.proximaCor = t + 0.1
		for _, p in v.rig.pecas do
			if p.matiz then
				p.part.Color = VfxBuilder.corMatiz(t, p.matiz)
			end
		end
		if rec.matiz then
			local c = VfxBuilder.corMatiz(t, 0)
			for i, o in v.orbitais do
				o.Color = VfxBuilder.corMatiz(t, i * 2)
			end
			for i, b in v.matizados do
				b.Color = CS(VfxBuilder.corMatiz(t, i), VfxBuilder.corMatiz(t, i + 4))
			end
			if v.luz then
				v.luz.Color = c
			end
			if v.contorno then
				v.contorno.OutlineColor = c
			end
		end
	end
end

-- Explosão curta de partículas (compra, chegada de um raro).
function VfxBuilder.estourar(v: Vfx, quantidade: number, cor: Color3)
	local e = emissor(v.centro, 0, CS(cor))
	e.Texture = TEXTURAS.brilho
	e.Speed = NumberRange.new(5, 9)
	e.Lifetime = NumberRange.new(0.5, 0.9)
	e.SpreadAngle = Vector2.new(180, 180)
	e.Drag = 3
	e.LightEmission = 0.8
	e.Size = NS(0.9, 0)
	e.Enabled = false
	task.defer(function() -- um passo depois de criado, para o emissor já existir no motor
		if e.Parent then
			e:Emit(quantidade)
		end
	end)
	task.delay(1.2, function()
		e:Destroy()
	end)
end

function VfxBuilder.destruir(v: Vfx)
	v.pasta:Destroy()
end

return VfxBuilder
