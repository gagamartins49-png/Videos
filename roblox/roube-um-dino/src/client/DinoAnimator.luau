--!strict
-- Visual de todos os dinos: monta, posiciona a partir do estado replicado, anima e distribui os efeitos.
-- O servidor não tem nenhuma peça de dino: só um Configuration com atributos por dino.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local Catalogo = require(Shared:WaitForChild("DinoCatalog"))
local DinoBuilder = require(Shared:WaitForChild("DinoBuilder"))
local Layout = require(Shared:WaitForChild("Layout"))
local Pose = require(Shared:WaitForChild("Pose"))
local VfxBuilder = require(Shared:WaitForChild("VfxBuilder"))
local Contexto = require(script.Parent.Contexto)

export type Visual = {
	uid: string,
	conf: Instance,
	especie: string,
	mutacao: string?,
	estado: string,
	dono: number,
	base: number,
	slot: number,
	t0: number,
	partidaZ: number,
	ladrao: number,
	preco: number,
	renda: number,
	acum: number,
	acumT0: number,
	rig: DinoBuilder.Rig?,
	vfx: VfxBuilder.Vfx?,
	rota: { Vector3 }?,
	raiz: CFrame,
	mescla: { de: CFrame, t: number }?,
	fase: number,
	andar: number,
	fasePasso: number,
	olhar: number,
	olharAlvo: number,
	proximoOlhar: number,
	proximaPiscada: number,
	piscando: boolean,
	proximaBoca: number,
	pulo: number?, -- início do pulo
	esticado: boolean,
	nivel: number, -- 0 longe, 1 médio (15 Hz), 2 completo
	proximoQuadro: number,
	distancia: number,
	conexao: RBXScriptConnection?,
	pendente: boolean, -- leitura já agendada
	oculto: boolean, -- longe demais no celular: fora do Workspace
	parado: boolean, -- já posicionado e sem necessidade de atualizar
}

local DinoAnimator = {}
DinoAnimator.visuais = {} :: { [string]: Visual }
DinoAnimator.aoMudar = {} :: { (v: Visual) -> () } -- letreiros e prompts escutam aqui
DinoAnimator.aoSair = {} :: { (v: Visual) -> () }

local cel = Contexto.celular
local LIM = {
	animados = if cel then 25 else 60,
	perto = if cel then 50 else 80,
	medio = if cel then 90 else 150,
	-- no celular, dino de tier baixo além disto sai do Workspace (menos draw calls); 0 = nunca
	some = if cel then 140 else 0,
	vfxPerto = if cel then 45 else 90,
	vfxMedio = if cel then 80 else 160,
	luzes = if cel then 6 else 16,
	contornos = if cel then 6 else 16,
	emissores = if cel then 14 else 40,
	fator = if cel then 0.5 else 1,
	vivas = if cel then 200 else 600,
}

local pasta = Instance.new("Folder")
pasta.Name = "DinosVisuais"
pasta.Parent = workspace

local fila: { Visual } = {}
local partes: { BasePart } = {}
local cfs: { CFrame } = {}
local sorte = Random.new()

local function ler(v: Visual)
	local c = v.conf
	local function n(k: string): number
		return (c:GetAttribute(k) :: number?) or 0
	end
	v.estado = (c:GetAttribute("Estado") :: string?) or "esteira"
	v.dono, v.base, v.slot = n("Dono"), n("Base"), n("Slot")
	v.t0, v.partidaZ, v.ladrao = n("T0"), n("PartidaZ"), n("Ladrao")
	v.preco, v.renda, v.acum, v.acumT0 = n("Preco"), n("Renda"), n("Acum"), n("AcumT0")
end

function DinoAnimator.acumulado(v: Visual): number
	if v.estado ~= "pedestal" then
		return v.acum
	end
	return v.acum + v.renda * math.max(0, Contexto.agora() - v.acumT0)
end

local function posicaoBase(v: Visual): CFrame
	if v.base >= 1 and v.slot >= 1 then
		return Layout.base(v.base) * CFrame.new(Layout.pedestal(v.slot))
	end
	return CFrame.new(0, -200, 0)
end

-- Onde a raiz deve estar agora e a que velocidade anda.
local function destino(v: Visual, agora: number): (CFrame, number)
	if v.estado == "esteira" then
		local cf = Layout.naEsteira(math.max(0, agora - v.t0), Config.ESTEIRA.VELOCIDADE)
		return cf or CFrame.new(0, -200, 0), Config.ESTEIRA.VELOCIDADE
	elseif v.estado == "andando" and v.base >= 1 then
		local rota = v.rota
		if not rota then
			rota = Layout.rota(v.base, v.slot, v.partidaZ)
			v.rota = rota
		end
		local s = (agora - v.t0) * Config.COMPRA.VELOCIDADE_CAMINHADA
		local anda = s < Layout.comprimento(rota :: { Vector3 })
		return Layout.naRota(v.base, rota :: { Vector3 }, s), if anda then Config.COMPRA.VELOCIDADE_CAMINHADA else 0
	elseif v.estado == "carregado" then
		local p = Players:GetPlayerByUserId(v.ladrao)
		local raiz = p and p.Character and p.Character:FindFirstChild("HumanoidRootPart")
		if raiz and raiz:IsA("BasePart") then
			local _, giro = raiz.CFrame:ToOrientation()
			return CFrame.new(raiz.Position + Vector3.new(0, Config.ROUBO.ALTURA_CARREGADO, 0)) * CFrame.Angles(0, giro, 0), 0
		end
	end
	return posicaoBase(v), 0
end

local function piscar(v: Visual, fechar: boolean)
	local rig = v.rig
	if not rig or v.piscando == fechar then
		return
	end
	v.piscando = fechar
	for _, p in rig.pecas do
		if p.papel == "olho" and p.malha then
			p.malha.Scale = if fechar then Vector3.new(1, 0.1, 1) else Vector3.one
		elseif p.papel == "brilhoOlho" then
			p.part.Transparency = if fechar then 1 else 0
		end
	end
end

-- Pulo com achatar/esticar, 0,55 s. Só as malhas grandes mudam de escala.
local function curvaPulo(f: number): (number, number, number)
	if f < 0.12 then
		return 0, 0.85, 1.08
	elseif f < 0.45 then
		local k = (f - 0.12) / 0.33
		return 4 * k * (1 - k), 1.12, 0.95
	end
	local r = f - 0.45
	local e = 1 - 0.18 * math.exp(-8 * r) * math.cos(22 * r)
	return 0, e, 2 - e
end

local function esticar(v: Visual, y: number, xz: number)
	local rig = v.rig
	if not rig then
		return
	end
	v.esticado = y ~= 1
	for _, p in rig.pecas do
		if p.malha and (p.papel == "base" or p.papel == "barriga") then
			p.malha.Scale = Vector3.new(xz, y, xz)
		end
	end
end

function DinoAnimator.pular(v: Visual)
	if not v.pulo then
		v.pulo = os.clock()
		v.parado = false
	end
end

local function posicionar(v: Visual, agora: number, dt: number, completo: boolean)
	local rig = v.rig
	if not rig then
		return
	end
	local alvo, vel = destino(v, agora)
	local mescla = v.mescla
	if mescla then
		local f = (os.clock() - mescla.t) / 0.35
		if f < 1 then
			local e = f * f * (3 - 2 * f)
			alvo = mescla.de:Lerp(alvo, e) * CFrame.new(0, 1.6 * math.sin(math.pi * e), 0)
		else
			v.mescla = nil
		end
	end
	local pose: { CFrame }
	local carregado = v.estado == "carregado"
	v.andar += ((if vel > 0 then 1 else 0) - v.andar) * (1 - math.exp(-dt / 0.08))
	v.fasePasso += 2 * math.pi * Pose.frequenciaPasso(rig, vel) * dt
	if v.pulo then
		local f = os.clock() - v.pulo
		if f >= 1 then
			v.pulo = nil
			esticar(v, 1, 1)
		else
			local alto, sy, sxz = curvaPulo(f)
			alvo *= CFrame.new(0, alto * 1.2 * rig.escala, 0)
			esticar(v, sy, sxz)
		end
	end
	local t = os.clock()
	if completo then
		if t >= v.proximoOlhar then
			v.proximoOlhar = t + sorte:NextNumber(2.5, 5)
			v.olharAlvo = sorte:NextNumber(-0.35, 0.35)
		end
		if t >= v.proximaPiscada then
			piscar(v, true)
			if t >= v.proximaPiscada + 0.14 then
				piscar(v, false)
				v.proximaPiscada = t + (if sorte:NextNumber() < 0.15 then 0.15 else sorte:NextNumber(2.5, 6))
			end
		end
		if t > v.proximaBoca + 0.6 then
			v.proximaBoca = t + sorte:NextNumber(6, 12)
		end
	end
	v.olhar += (v.olharAlvo - v.olhar) * (1 - math.exp(-6 * dt))
	pose = Pose.calcular(rig, {
		t = t, fase = v.fase, andar = v.andar, fasePasso = v.fasePasso, olhar = v.olhar,
		mandibula = if carregado then 0.8 elseif t >= v.proximaBoca then math.max(0, math.sin((t - v.proximaBoca) * 6 * math.pi)) else 0,
		carregado = carregado,
	})
	v.raiz = alvo
	local mundo = Pose.juntasMundo(rig, alvo, pose)
	for _, p in rig.pecas do
		table.insert(partes, p.part)
		table.insert(cfs, mundo[p.junta] * p.offset)
	end
	local vfx = v.vfx
	if vfx then
		VfxBuilder.mover(vfx, t, alvo, partes, cfs, completo, carregado)
	end
end

local function construir(v: Visual)
	if DinoAnimator.visuais[v.uid] ~= v or v.rig then
		return
	end
	local rig = DinoBuilder.montar(v.especie, v.mutacao)
	v.rig = rig
	v.vfx = VfxBuilder.criar(rig, pasta, v.fase)
	posicionar(v, Contexto.agora(), 0, false)
	rig.modelo.Parent = pasta
	for _, f in DinoAnimator.aoMudar do
		f(v)
	end
end

local function chegou(conf: Instance)
	if DinoAnimator.visuais[conf.Name] then
		return
	end
	local especie = conf:GetAttribute("Especie") :: string?
	if not especie or not Catalogo.POR_ID[especie] then
		return
	end
	local mut = conf:GetAttribute("Mutacao") :: string?
	local t = os.clock()
	local v: Visual = {
		uid = conf.Name, conf = conf, especie = especie, mutacao = if mut and mut ~= "" then mut else nil,
		estado = "", dono = 0, base = 0, slot = 0, t0 = 0, partidaZ = 0, ladrao = 0, preco = 0, renda = 0, acum = 0, acumT0 = 0,
		rig = nil, vfx = nil, rota = nil, raiz = CFrame.new(0, -200, 0), mescla = nil, fase = sorte:NextNumber(0, 6.28),
		andar = 0, fasePasso = 0, olhar = 0, olharAlvo = 0, proximoOlhar = t, proximaPiscada = t + sorte:NextNumber(1, 5), piscando = false,
		proximaBoca = t + sorte:NextNumber(2, 10), pulo = nil, esticado = false, nivel = 2, proximoQuadro = 0, distancia = 0, parado = false,
		conexao = nil, pendente = false, oculto = false,
	}
	ler(v)
	DinoAnimator.visuais[v.uid] = v
	table.insert(fila, v)
	local function mudou()
		v.pendente = false
		if DinoAnimator.visuais[v.uid] ~= v then
			return
		end
		local antes = v.estado
		local slotAntes, baseAntes = v.slot, v.base
		ler(v)
		if antes ~= v.estado or slotAntes ~= v.slot or baseAntes ~= v.base then
			v.rota = nil
			v.parado = false
			-- só a troca pedestal/mãos salta de lugar; esteira -> andando já é contínua
			if v.estado == "carregado" or antes == "carregado" then
				v.mescla = { de = v.raiz, t = os.clock() }
			end
			if antes == "andando" or (antes == "carregado" and v.dono ~= 0) then
				DinoAnimator.pular(v)
			end
			if antes == "esteira" and v.vfx then
				VfxBuilder.estourar(v.vfx, 12, Color3.fromRGB(255, 214, 72))
				DinoAnimator.pular(v)
			end
		end
		if v.rig then
			for _, f in DinoAnimator.aoMudar do
				f(v)
			end
		end
	end
	-- A ordem em que os atributos chegam não é garantida: lê tudo um passo depois, uma vez só por leva.
	v.conexao = conf:GetAttributeChangedSignal("Rev"):Connect(function()
		if not v.pendente then
			v.pendente = true
			task.defer(mudou)
		end
	end)
end

local function saiu(conf: Instance)
	local v = DinoAnimator.visuais[conf.Name]
	if not v or v.conf ~= conf then
		return
	end
	DinoAnimator.visuais[conf.Name] = nil
	-- sem isto a conexão seguraria o dino inteiro na memória (nasce um a cada 3 s)
	if v.conexao then
		v.conexao:Disconnect()
		v.conexao = nil
	end
	for _, f in DinoAnimator.aoSair do
		f(v)
	end
	if v.vfx then
		VfxBuilder.destruir(v.vfx)
	end
	if v.rig then
		v.rig.modelo:Destroy()
	end
end

-- A cada 0,5 s: quem anima e quem recebe luz, contorno e partículas (tier pesa mais que distância).
local function distribuir()
	local cam = workspace.CurrentCamera
	if not cam then
		return
	end
	local olho = cam.CFrame.Position
	local lista: { Visual } = {}
	for _, v in DinoAnimator.visuais do
		if v.rig then
			v.distancia = (v.raiz.Position - olho).Magnitude
			table.insert(lista, v)
		end
	end
	table.sort(lista, function(a: Visual, b: Visual)
		return a.distancia < b.distancia
	end)
	for i, v in lista do
		local antes = v.nivel
		v.nivel = if v.distancia < LIM.perto and i <= LIM.animados then 2 elseif v.distancia < LIM.medio then 1 else 0
		if v.nivel ~= antes then
			v.parado = false
			if v.nivel == 0 then
				piscar(v, false)
			end
		end
		local rig, vfx = v.rig, v.vfx
		if LIM.some > 0 and rig and vfx and rig.dino.tier <= 4 then
			local longe = v.distancia > LIM.some - (if v.oculto then 10 else 0)
			if longe ~= v.oculto then
				v.oculto = longe
				v.parado = false
				rig.modelo.Parent = if longe then nil else pasta
				vfx.pasta.Parent = if longe then nil else pasta
			end
		end
	end
	table.sort(lista, function(a: Visual, b: Visual)
		return Catalogo.POR_ID[a.especie].tier * 20 - a.distancia > Catalogo.POR_ID[b.especie].tier * 20 - b.distancia
	end)
	local luzes, contornos, emissores, vivas = LIM.luzes, LIM.contornos, LIM.emissores, LIM.vivas
	local red = Contexto.reduzido
	for _, v in lista do
		local vfx = v.vfx
		if vfx then
			local rec = vfx.tier.vfx
			local mut = if v.mutacao then Catalogo.MUTACAO_POR_ID[v.mutacao].particulas else 0
			local fator = LIM.fator * (if red then 0.3 else 1)
			local qtd = (rec.brilhoRate + mut) * 1.15 * fator + rec.subidaRate * 1.7 * fator
			local custo = (if rec.brilhoRate + mut > 0 then 1 else 0) + (if rec.subidaRate > 0 then 1 else 0)
			local op: VfxBuilder.Opcoes = {
				particulas = custo > 0 and v.distancia < LIM.vfxPerto and emissores >= custo and vivas >= qtd,
				fator = fator,
				luz = rec.luz > 0 and v.distancia < LIM.vfxMedio and luzes > 0,
				contorno = rec.contorno > 0 and v.distancia < LIM.vfxMedio and contornos > 0,
				reduzido = red,
			}
			if op.particulas then
				emissores -= custo
				vivas -= qtd
			end
			if op.luz then
				luzes -= 1
			end
			if op.contorno then
				contornos -= 1
			end
			VfxBuilder.definir(vfx, op)
		end
	end
end

local function quadro(dt: number)
	-- no máximo 2 dinos construídos por quadro
	for _ = 1, 2 do
		local v = table.remove(fila, 1)
		if v then
			construir(v)
		end
	end
	table.clear(partes)
	table.clear(cfs)
	local agora, t = Contexto.agora(), os.clock()
	for _, v in DinoAnimator.visuais do
		if v.oculto then
			v.raiz = destino(v, agora) -- só para saber quando volta a aparecer
		elseif v.rig then
			if v.nivel == 2 then
				posicionar(v, agora, dt, true)
			elseif t >= v.proximoQuadro then
				local passo = if v.nivel == 1 then 1 / 15 else 1 / 8
				local seMove = v.estado ~= "pedestal" or v.mescla ~= nil or v.pulo ~= nil
				-- longe e parado no pedestal: posiciona uma vez e não gasta mais nada
				if v.nivel == 1 or seMove or not v.parado then
					posicionar(v, agora, passo, false)
					v.parado = not seMove
				end
				v.proximoQuadro = t + passo
			end
			-- onda do Secreto vem junto com um pulo
			local vfx = v.vfx
			if vfx and vfx.onda and v.nivel == 2 and v.estado == "pedestal" and not Contexto.reduzido then
				if (t + vfx.fase) % VfxBuilder.PERIODO_ONDA < dt then
					DinoAnimator.pular(v)
				end
			end
		end
	end
	if #partes > 0 then
		workspace:BulkMoveTo(partes, cfs, Enum.BulkMoveMode.FireCFrameChanged)
	end
end

function DinoAnimator.iniciar()
	Contexto.pastaDinos.ChildAdded:Connect(chegou)
	Contexto.pastaDinos.ChildRemoved:Connect(saiu)
	for _, c in Contexto.pastaDinos:GetChildren() do
		chegou(c)
	end
	RunService.PreRender:Connect(quadro)
	task.spawn(function()
		while true do
			distribuir()
			task.wait(0.5)
		end
	end)
end

return DinoAnimator
