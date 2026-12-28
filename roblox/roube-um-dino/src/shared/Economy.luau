--!strict
-- Funções PURAS de economia: sem Instance, sem relógio e sem sorteio próprio (o acaso entra por parâmetro).
local Config = require(script.Parent.Config)
local Catalogo = require(script.Parent.DinoCatalog)
local Raridades = require(script.Parent.Raridades)

local Economy = {}

export type Requisito = { custo: number, tier: number }

local B = 1e9
Economy.RENASCIMENTOS = {
	{ custo = 1.5e6, tier = 3 },
	{ custo = 6e6, tier = 4 },
	{ custo = 20e6, tier = 4 },
	{ custo = 60e6, tier = 5 },
	{ custo = 250e6, tier = 5 },
	{ custo = 1 * B, tier = 6 },
	{ custo = 4 * B, tier = 6 },
	{ custo = 12 * B, tier = 7 },
	{ custo = 40 * B, tier = 7 },
	{ custo = 120 * B, tier = 8 },
} :: { Requisito }

function Economy.finito(n: any): boolean
	return type(n) == "number" and n == n and n ~= math.huge and n ~= -math.huge
end

function Economy.multiplicador(renascimentos: number): number
	return 1 + 0.5 * renascimentos
end

function Economy.pedestais(renascimentos: number): number
	return math.min(Config.BASE.PEDESTAIS_INICIAIS + renascimentos, Config.BASE.PEDESTAIS_MAX)
end

function Economy.duracaoTranca(renascimentos: number): number
	return Config.BASE.TRANCA_DURACAO + Config.BASE.TRANCA_POR_RENASCIMENTO * renascimentos
end

function Economy.proximoRenascimento(renascimentos: number): Requisito?
	return Economy.RENASCIMENTOS[renascimentos + 1]
end

function Economy.renda(especie: string, mutacao: string?, renascimentos: number): number
	local dino = Catalogo.POR_ID[especie]
	if not dino then
		return 0
	end
	local mut = mutacao and Catalogo.MUTACAO_POR_ID[mutacao]
	return dino.renda * (if mut then mut.mult else 1) * Economy.multiplicador(renascimentos)
end

function Economy.venda(especie: string): number
	local dino = Catalogo.POR_ID[especie]
	return if dino then math.floor(dino.preco * Config.FRACAO_VENDA) else 0
end

function Economy.preco(especie: string, evento: string?): number
	local dino = Catalogo.POR_ID[especie]
	assert(dino, "espécie desconhecida")
	return math.ceil(dino.preco * (if evento == "liquidacao" then Config.EVENTOS.LIQUIDACAO_PRECO else 1))
end

function Economy.pesos(evento: string?): { number }
	local pesos = {}
	for i, tier in Raridades do
		pesos[i] = tier.peso * (if evento == "meteoros" and i >= 4 then Config.EVENTOS.METEOROS_MULTIPLICADOR else 1)
	end
	return pesos
end

-- r em [0,1). Devolve o índice sorteado.
function Economy.escolher(pesos: { number }, r: number): number
	local total = 0
	for _, p in pesos do
		total += p
	end
	local alvo = r * total
	for i, p in pesos do
		alvo -= p
		if alvo < 0 then
			return i
		end
	end
	return #pesos
end

-- semMitico: segundos desde o último tier >= 6
function Economy.sortear(evento: string?, semMitico: number, r1: number, r2: number, r3: number): (string, string?)
	local tier = Economy.escolher(Economy.pesos(evento), r1)
	if tier < 6 and semMitico >= Config.ESTEIRA.GARANTIA_MITICO then
		tier = 6
	end
	local opcoes = Catalogo.POR_TIER[tier]
	local dino = opcoes[math.min(#opcoes, 1 + math.floor(r2 * #opcoes))]
	local mult = if evento == "dourada" then Config.EVENTOS.DOURADA_MULTIPLICADOR else 1
	for i = #Catalogo.MUTACOES, 1, -1 do -- da mais rara para a mais comum
		local m = Catalogo.MUTACOES[i]
		if r3 < m.chance * mult then
			return dino.id, m.id
		end
		r3 -= m.chance * mult
	end
	return dino.id, nil
end

return Economy
