--!strict
-- Pose procedural PURA: recebe o rig e o estado, devolve a rotação de cada junta. Sem Instance nem relógio.
local DinoBuilder = require(script.Parent.DinoBuilder)

type Rig = DinoBuilder.Rig

export type Estado = {
	t: number,
	fase: number,
	andar: number, -- 0 parado … 1 andando (suavizado por quem chama)
	fasePasso: number, -- acumulada com a velocidade real, para o pé não patinar
	olhar: number, -- giro da cabeça em rad
	mandibula: number, -- 0 … 1
	carregado: boolean,
}

local Pose = {}

local sin, cos, max, abs, PI = math.sin, math.cos, math.max, math.abs, math.pi
local A_PASSO = 0.45

function Pose.frequenciaPasso(rig: Rig, velocidade: number): number
	if velocidade < 0.1 then
		return 0
	end
	local a = if rig.dino.anatomia == "Q" then 0.36 else A_PASSO
	return math.clamp(velocidade / (4 * 1.1 * rig.escala * sin(a)), 0.8, 3)
end

function Pose.calcular(rig: Rig, e: Estado): { CFrame }
	local S, t, w = rig.escala, e.t, e.andar
	local out: { CFrame } = table.create(#rig.juntas, CFrame.new())
	local idx = rig.indice
	local resp = 2 * PI * 0.45 * t + e.fase
	local phi = e.fasePasso
	local lento = rig.indice.Mandibula ~= nil and (rig.dino.id == "pescocao" or rig.dino.id == "galaxauro")
	local quad = rig.dino.anatomia == "Q"
	local A = (if lento then 0.3 elseif quad then 0.36 else A_PASSO) * w
	local corpoY = -1.1 * S * (1 - cos(A * sin(phi))) * (if lento then 0.5 else 1)

	local function por(nome: string, cf: CFrame)
		local i = idx[nome]
		if i then
			out[i] = cf
		end
	end

	-- corpo
	local flutua = if rig.dino.id == "assombrauro" then 0.16 * S * sin(2 * PI * 0.35 * t + e.fase) else 0
	por("Corpo", CFrame.new(0, 0.05 * S * sin(resp) * (1 - w) + corpoY + flutua, 0) * CFrame.Angles(0.04 * sin(2 * phi) * w, 0, 0.06 * sin(phi) * w))
	por("Cabeca", CFrame.Angles(0.05 * sin(resp - 0.6) - 0.05 * sin(2 * phi - 0.5) * w, e.olhar * (1 - 0.6 * w), -0.04 * sin(phi) * w))
	por("Mandibula", CFrame.Angles(-(0.02 + 0.28 * e.mandibula), 0, 0))

	-- cauda: cada gomo atrasado em relação ao anterior
	local fc = if e.carregado then 2.5 else 0.6 + 0.6 * w
	for i = 1, 3 do
		por("Cauda" .. i, CFrame.Angles(0.04 * sin(resp - 0.5 * i), (0.08 + 0.06 * i) * sin(2 * PI * fc * t + e.fase - 0.7 * i), 0))
	end

	-- pernas
	local function perna(nome: string, defasagem: number)
		if not idx[nome] then
			return
		end
		if e.carregado then
			por(nome, CFrame.Angles(0.3 * sin(2 * PI * 3 * t + defasagem), 0, 0))
			return
		end
		local th = A * sin(phi + defasagem)
		local sobe = (0.25 * max(0, cos(phi + defasagem)) * w + 0.32 * abs(sin(th))) * S
		por(nome, CFrame.new(0, sobe + corpoY, 0) * CFrame.Angles(th, 0, 0))
	end
	perna("PernaE", 0)
	perna("PernaD", PI)
	if lento then
		perna("PernaTE", 0)
		perna("PernaFE", PI / 2)
		perna("PernaTD", PI)
		perna("PernaFD", 3 * PI / 2)
	else
		perna("PernaFE", 0)
		perna("PernaTD", 0)
		perna("PernaFD", PI)
		perna("PernaTE", PI)
	end

	-- braços e asas (D = +X; girar +Z levanta a ponta direita)
	local br = 0.12 * sin(2 * PI * 0.9 * t + e.fase) + 0.25 * w * sin(phi)
	por("BracoD", CFrame.Angles(br, 0, 0))
	por("BracoE", CFrame.Angles(0.12 * sin(2 * PI * 0.9 * t + e.fase) - 0.25 * w * sin(phi), 0, 0))
	if idx.AsaD then
		local voa = rig.dino.anatomia == "V"
		local f = if not voa then 3 else 0.8 + 1.4 * w + (if e.carregado then 1.4 else 0)
		local onda = 2 * PI * f * t + e.fase
		local bate = if voa then 0.2 + 0.32 * sin(onda) else 0.22 * sin(onda)
		por("AsaD", CFrame.Angles(0, 0, bate))
		por("AsaE", CFrame.Angles(0, 0, -bate))
		local pt = 0.5 * (0.1 + 0.4 * sin(onda - 0.9))
		por("PontaD", CFrame.Angles(0, 0, pt))
		por("PontaE", CFrame.Angles(0, 0, -pt))
	end
	-- disco de acreção do Buracorrex gira devagar com leve oscilação
	por("Disco", CFrame.Angles(0.06 * sin(t * 1.3), 0, 0.06 * cos(t * 1.3)))
	return out
end

-- CFrame de mundo de cada junta. A lista vem em ordem: pai sempre antes do filho.
function Pose.juntasMundo(rig: Rig, raiz: CFrame, transf: { CFrame }): { CFrame }
	local mundo: { CFrame } = {}
	for i, j in rig.juntas do
		if j.pai == 0 then
			mundo[i] = raiz * CFrame.new(j.pivo) * transf[i]
		else
			mundo[i] = mundo[j.pai] * CFrame.new(j.pivo - rig.juntas[j.pai].pivo) * transf[i]
		end
	end
	return mundo
end

return Pose
