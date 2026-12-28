--!strict
-- Ferramentas de desenho: guarda peças e juntas como DADOS (sem Instance) no espaço do modelo.
-- Frente = -Z, chão = y 0, escala 1. DinoBuilder transforma isso em Parts.
-- Tudo que é par passa por :par(), que espelha posição E rotação: simetria garantida por construção.

export type Forma = "Elipse" | "Bola" | "Bloco" | "Cilindro" | "Cunha"
export type Opcoes = {
	mat: ("Liso" | "Neon" | "Vidro")?,
	transp: number?,
	papel: string?, -- base, barriga, destaque, olho, brilhoOlho, fixo...
	matiz: number?, -- índice de defasagem do arco-íris
	sombra: boolean?,
}
export type Peca = {
	forma: Forma,
	junta: string,
	tam: Vector3,
	cf: CFrame,
	cor: Color3,
	mat: string,
	transp: number,
	papel: string,
	matiz: number?,
	sombra: boolean,
}
export type Junta = { nome: string, pai: string?, pivo: Vector3 }
export type Elipsoide = { c: Vector3, t: Vector3, junta: string }

local Modelador = {}
Modelador.__index = Modelador

export type Modelador = typeof(setmetatable(
	{} :: {
		pecas: { Peca },
		juntas: { Junta },
		temJunta: { [string]: boolean },
		alturaCabeca: number,
	},
	Modelador
))

local V = Vector3.new

function Modelador.novo(): Modelador
	local self = setmetatable({
		pecas = {} :: { Peca },
		juntas = {} :: { Junta },
		temJunta = {} :: { [string]: boolean },
		alturaCabeca = 4,
	}, Modelador)
	self:junta("Raiz", nil, V(0, 0, 0))
	return self
end

function Modelador.junta(self: Modelador, nome: string, pai: string?, pivo: Vector3)
	table.insert(self.juntas, { nome = nome, pai = pai, pivo = pivo })
	self.temJunta[nome] = true
end

function Modelador.juntaPar(self: Modelador, nome: string, pai: string, pivo: Vector3)
	local function lado(p: string, s: string): string
		return if self.temJunta[p .. s] then p .. s else p
	end
	self:junta(nome .. "D", lado(pai, "D"), pivo)
	self:junta(nome .. "E", lado(pai, "E"), V(-pivo.X, pivo.Y, pivo.Z))
end

function Modelador.add(self: Modelador, junta: string, forma: Forma, tam: Vector3, onde: Vector3 | CFrame, cor: Color3, o: Opcoes?)
	assert(self.temJunta[junta], "junta inexistente: " .. junta)
	local op: Opcoes = o or {}
	table.insert(self.pecas, {
		forma = forma,
		junta = junta,
		tam = tam,
		cf = if typeof(onde) == "CFrame" then onde else CFrame.new(onde :: Vector3),
		cor = cor,
		mat = op.mat or "Liso",
		transp = op.transp or 0,
		papel = op.papel or "fixo",
		matiz = op.matiz,
		sombra = op.sombra == true,
	})
end

-- Reflexo no plano X = 0 (M·R·M com M = diag(-1,1,1))
function Modelador.espelhar(cf: CFrame): CFrame
	local x, y, z, r00, r01, r02, r10, r11, r12, r20, r21, r22 = cf:GetComponents()
	return CFrame.new(-x, y, z, r00, -r01, -r02, -r10, r11, r12, -r20, r21, r22)
end

-- Peça do lado direito (+X) e a gêmea do esquerdo. Usa "PernaD"/"PernaE" se existirem, senão a junta central.
function Modelador.par(self: Modelador, junta: string, forma: Forma, tam: Vector3, onde: Vector3 | CFrame, cor: Color3, o: Opcoes?)
	local cf = if typeof(onde) == "CFrame" then onde else CFrame.new(onde :: Vector3)
	local d = if self.temJunta[junta .. "D"] then junta .. "D" else junta
	local e = if self.temJunta[junta .. "E"] then junta .. "E" else junta
	self:add(d, forma, tam, cf, cor, o)
	self:add(e, forma, tam, Modelador.espelhar(cf), cor, o)
end

-- Igual a CFrame.lookAt, escrito com componentes: o lookAt do lune 0.8.9 devolve o eixo invertido, e assim o jogo e a
-- prévia usam exatamente a mesma conta.
function Modelador.olhar(pos: Vector3, alvo: Vector3, cima: Vector3): CFrame
	local z = (pos - alvo).Unit
	local x = cima:Cross(z).Unit
	local y = z:Cross(x)
	return CFrame.new(pos.X, pos.Y, pos.Z, x.X, y.X, z.X, x.Y, y.Y, z.Y, x.Z, y.Z, z.Z)
end

function Modelador.um(self: Modelador, par: boolean, junta: string, forma: Forma, tam: Vector3, onde: Vector3 | CFrame, cor: Color3, o: Opcoes?)
	if par then
		self:par(junta, forma, tam, onde, cor, o)
	else
		self:add(junta, forma, tam, onde, cor, o)
	end
end

-- CFrame na superfície de um elipsoide, na direção `dir` a partir do centro. -Z aponta para fora.
-- `fora` afasta (positivo) ou afunda (negativo) ao longo da normal.
function Modelador.superficie(e: Elipsoide, dir: Vector3, fora: number?): CFrame
	local a, b, c = e.t.X / 2, e.t.Y / 2, e.t.Z / 2
	local k = 1 / math.sqrt((dir.X / a) ^ 2 + (dir.Y / b) ^ 2 + (dir.Z / c) ^ 2)
	local p = dir * k
	local n = V(p.X / (a * a), p.Y / (b * b), p.Z / (c * c)).Unit
	local pos = e.c + p + n * (fora or 0)
	local cima = if math.abs(n.Y) > 0.98 then V(0, 0, 1) else V(0, 1, 0)
	return Modelador.olhar(pos, pos + n, cima)
end

-- Ponto da frente do elipsoide com deslocamento lateral x e vertical y a partir do centro.
function Modelador.frente(e: Elipsoide, x: number, y: number, fora: number?): CFrame
	local a, b, c = e.t.X / 2, e.t.Y / 2, e.t.Z / 2
	local z = -c * math.sqrt(math.max(0.001, 1 - (x / a) ^ 2 - (y / b) ^ 2))
	return Modelador.superficie(e, V(x, y, z), fora)
end

-- Gira para que o eixo Y da peça aponte para fora (chifres, espinhos, placas).
Modelador.EM_PE = CFrame.Angles(-math.pi / 2, 0, 0)

-- Junta dois pontos com um elipsoide comprido no eixo Y.
function Modelador.entre(p0: Vector3, p1: Vector3): (CFrame, number)
	local d = p1 - p0
	local up = if math.abs(d.Unit.Y) > 0.95 then V(0, 0, 1) else V(0, 1, 0)
	return Modelador.olhar((p0 + p1) / 2, p1, up) * CFrame.Angles(-math.pi / 2, 0, 0), d.Magnitude
end

return Modelador
