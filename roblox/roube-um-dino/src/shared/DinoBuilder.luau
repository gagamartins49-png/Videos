--!strict
-- Monta o Model de um dino a partir do desenho em Especies.luau.
-- Resultado: Rig = Model + lista de juntas + deslocamento de cada peça até a sua junta.
--
-- ANIMAÇÃO SEM MOTOR6D: todas as peças ficam ancoradas e o cliente calcula o CFrame de cada uma
-- (raiz × juntas × deslocamento) e aplica com workspace:BulkMoveTo. Assim nada depende de física, de Animator nem de
-- redefinição de Motor6D.Transform a cada quadro, e o mesmo código de pose roda no jogo, nos testes e na prévia.
local Especies = require(script.Parent.Especies)
local Modelador = require(script.Parent.Modelador)
local Catalogo = require(script.Parent.DinoCatalog)
local Raridades = require(script.Parent.Raridades)

local DinoBuilder = {}

export type Junta = { nome: string, pai: number, pivo: Vector3 }
export type PecaRig = { part: BasePart, junta: number, offset: CFrame, papel: string, matiz: number?, malha: SpecialMesh? }
export type Rig = {
	modelo: Model,
	dino: Catalogo.Dino,
	mutacao: string?,
	escala: number,
	altura: number, -- topo do dino, já escalado (para letreiro e orbitais)
	juntas: { Junta },
	indice: { [string]: number },
	pecas: { PecaRig },
}

local MATERIAIS = { Liso = Enum.Material.SmoothPlastic, Neon = Enum.Material.Neon, Vidro = Enum.Material.Glass }

type Molde = { rig: Rig }
local moldes: { [string]: Rig } = {}

local function luminancia(c: Color3): number
	return c.R * 0.3 + c.G * 0.59 + c.B * 0.11
end

-- Mutação recolore o corpo mas preserva a relação claro/escuro entre base, barriga e destaque.
local function corMutada(cor: Color3, papel: string, mutacao: Catalogo.Mutacao?): (Color3, number)
	if not mutacao or mutacao.id == "arcoiris" then
		return cor, 0
	end
	if papel == "base" then
		return mutacao.cor, if mutacao.id == "diamante" then 0.2 else 0.12
	elseif papel == "barriga" then
		return mutacao.cor:Lerp(Color3.new(1, 1, 1), 0.6), 0.05
	elseif papel == "destaque" then
		local alvo = if mutacao.id == "dourado" then Color3.fromRGB(226, 140, 30) else Color3.fromRGB(70, 160, 235)
		return alvo:Lerp(Color3.new(1, 1, 1), math.clamp(luminancia(cor) - 0.55, 0, 0.35)), 0.12
	end
	return cor, 0
end

local function construir(dino: Catalogo.Dino, mutacaoId: string?): Rig
	local desenhar = Especies[dino.modelo]
	assert(desenhar, "sem desenho para " .. dino.modelo)
	local b = Modelador.novo()
	desenhar(b, dino)

	local S = Raridades[dino.tier].escala * (if dino.id == "pescocao" then 1.1 else 1)
	local mutacao = if mutacaoId then Catalogo.MUTACAO_POR_ID[mutacaoId] else nil

	local juntas: { Junta } = {}
	local indice: { [string]: number } = {}
	for i, j in b.juntas do
		juntas[i] = { nome = j.nome, pai = if j.pai then indice[j.pai] else 0, pivo = j.pivo * S }
		indice[j.nome] = i
	end

	local modelo = Instance.new("Model")
	modelo.Name = dino.nome
	local pecas: { PecaRig } = {}
	local topo = 0
	local contaMatiz = 0
	for i, p in b.pecas do
		local part: BasePart
		if p.forma == "Cunha" then
			part = Instance.new("WedgePart")
		else
			local pt = Instance.new("Part")
			pt.Shape = if p.forma == "Bola"
				then Enum.PartType.Ball
				elseif p.forma == "Cilindro" then Enum.PartType.Cylinder
				else Enum.PartType.Block
			part = pt
		end
		local malha: SpecialMesh? = nil
		if p.forma == "Elipse" then
			malha = Instance.new("SpecialMesh")
			assert(malha, "sem malha")
			malha.MeshType = Enum.MeshType.Sphere
			malha.Parent = part
		end
		local cor, refl = corMutada(p.cor, p.papel, mutacao)
		part.Name = "p" .. i
		part.Anchored = true
		part.CanCollide = false
		part.CanTouch = false
		part.CanQuery = false
		part.Massless = true
		part.CastShadow = p.sombra
		part.TopSurface = Enum.SurfaceType.Smooth
		part.BottomSurface = Enum.SurfaceType.Smooth
		part.Material = MATERIAIS[p.mat] or Enum.Material.SmoothPlastic
		part.Color = cor
		part.Reflectance = refl
		part.Transparency = p.transp
		part.Size = p.tam * S
		local cf = p.cf.Rotation + p.cf.Position * S
		part.CFrame = cf
		part.Parent = modelo

		local j = indice[p.junta]
		local matiz = p.matiz
		if mutacaoId == "arcoiris" and p.papel == "destaque" and not matiz then
			contaMatiz += 1
			matiz = contaMatiz
		elseif mutacaoId == "arcoiris" and p.papel == "base" and not matiz then
			-- a mutação mais rara tem de ser vista de longe: arco-íris do focinho à cauda, em cima do ciclo de cores
			matiz = 6 + p.cf.Position.Z * 1.3 - p.cf.Position.Y * 0.5
			part.Color = Color3.fromHSV((matiz * 0.08) % 1, 0.55, 1)
		end
		pecas[i] = { part = part, junta = j, offset = CFrame.new(-juntas[j].pivo) * cf, papel = p.papel, matiz = matiz, malha = malha }
		topo = math.max(topo, cf.Position.Y)
	end
	return {
		modelo = modelo, dino = dino, mutacao = mutacaoId, escala = S,
		altura = math.max(b.alturaCabeca * S, topo + 0.2), juntas = juntas, indice = indice, pecas = pecas,
	}
end

-- Cada chamada devolve uma cópia independente; o molde de cada espécie+mutação fica em cache.
function DinoBuilder.montar(especie: string, mutacao: string?): Rig
	local dino = Catalogo.POR_ID[especie]
	assert(dino, "espécie desconhecida: " .. tostring(especie))
	local chave = especie .. "|" .. (mutacao or "")
	local molde = moldes[chave]
	if not molde then
		molde = construir(dino, mutacao)
		moldes[chave] = molde
	end
	local modelo = molde.modelo:Clone()
	local pecas: { PecaRig } = {}
	for i, p in molde.pecas do
		local part = modelo:FindFirstChild(p.part.Name) :: BasePart
		pecas[i] = {
			part = part, junta = p.junta, offset = p.offset, papel = p.papel, matiz = p.matiz,
			malha = part:FindFirstChildOfClass("SpecialMesh") :: SpecialMesh?,
		}
	end
	return {
		modelo = modelo, dino = dino, mutacao = mutacao, escala = molde.escala, altura = molde.altura,
		juntas = molde.juntas, indice = molde.indice, pecas = pecas,
	}
end

return DinoBuilder
