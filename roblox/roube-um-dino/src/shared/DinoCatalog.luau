--!strict
-- Os 24 dinos. Para criar um novo: copie uma linha em LISTA, troque o id (nunca reutilize nem renomeie um id já
-- publicado: ele fica gravado nos dados dos jogadores) e aponte `modelo` para um desenho em Especies.luau.

export type Mutacao = { id: string, nome: string, chance: number, mult: number, cor: Color3, particulas: number }
export type Dino = {
	id: string,
	nome: string,
	tier: number,
	especie: string,
	anatomia: "B" | "Q" | "V",
	modelo: string,
	base: Color3,
	barriga: Color3,
	destaque: Color3,
	preco: number,
	renda: number,
	-- textura das partículas que sobem: "brilho" (padrão), "fogo" ou "fumaca"
	tema: string,
}

local rgb = Color3.fromRGB
local M = 1e6

local LISTA: { Dino } = {}

local function d(id, nome, tier, especie, anatomia, base, barriga, destaque, preco, renda, tema: string?)
	table.insert(LISTA, {
		id = id, nome = nome, tier = tier, especie = especie, anatomia = anatomia, modelo = id,
		base = base, barriga = barriga, destaque = destaque, preco = preco, renda = renda, tema = tema or "brilho",
	} :: Dino)
end

-- id, nome, tier, espécie, anatomia, base, barriga, destaque, preço, renda por segundo
d("rexito", "Rexito", 1, "T-Rex", "B", rgb(134, 204, 120), rgb(244, 240, 200), rgb(84, 158, 92), 25, 1)
d("triquinho", "Triquinho", 1, "Triceratops", "Q", rgb(240, 172, 120), rgb(255, 236, 208), rgb(204, 116, 84), 100, 3)
d("ligeirim", "Ligeirim", 1, "Velociraptor", "B", rgb(122, 190, 214), rgb(232, 246, 248), rgb(240, 132, 96), 250, 6)
d("cabecudo", "Cabeçudo", 1, "Paquicefalossauro", "B", rgb(214, 166, 196), rgb(252, 234, 240), rgb(160, 104, 150), 600, 13)
d("plaquito", "Plaquito", 2, "Estegossauro", "Q", rgb(120, 206, 168), rgb(236, 250, 222), rgb(255, 158, 92), 1200, 22)
d("bicudim", "Bicudim", 2, "Pterodáctilo", "V", rgb(255, 150, 134), rgb(255, 234, 214), rgb(98, 120, 190), 2200, 38)
d("bolotauro", "Bolotauro", 2, "Anquilossauro", "Q", rgb(190, 170, 120), rgb(246, 236, 200), rgb(122, 98, 72), 3800, 62)
d("trombetim", "Trombetim", 2, "Parassaurolofo", "B", rgb(250, 206, 96), rgb(255, 246, 212), rgb(226, 104, 86), 6000, 95)
d("pescocao", "Pescoção", 3, "Braquiossauro", "Q", rgb(112, 164, 236), rgb(226, 240, 255), rgb(70, 104, 190), 10000, 140)
d("cristinho", "Dom Cristinho", 3, "Dilofossauro", "B", rgb(90, 196, 188), rgb(230, 250, 226), rgb(248, 96, 120), 16000, 215)
d("velaventa", "Velaventa", 3, "Espinossauro", "B", rgb(86, 132, 206), rgb(224, 232, 250), rgb(255, 170, 80), 25000, 325)
d("joinha", "Joinha", 3, "Iguanodonte", "B", rgb(164, 206, 92), rgb(246, 250, 210), rgb(92, 130, 62), 40000, 500)
d("cogutops", "Cogutops", 4, "Triceratops cogumelo", "Q", rgb(246, 226, 206), rgb(255, 248, 236), rgb(232, 72, 84), 85000, 950)
d("gelossauro", "Gelossauro", 4, "Estegossauro de gelo", "Q", rgb(168, 214, 246), rgb(240, 250, 255), rgb(120, 240, 255), 150000, 1600, "fumaca")
d("melraptor", "Melraptor", 4, "Velociraptor abelha", "B", rgb(255, 196, 64), rgb(255, 240, 190), rgb(92, 62, 52), 260000, 2650)
d("magmarex", "Magmarex", 5, "T-Rex de lava", "B", rgb(86, 62, 72), rgb(255, 176, 84), rgb(255, 120, 40), 600000, 5500, "fogo")
d("cristaltops", "Cristaltops", 5, "Triceratops de cristal", "Q", rgb(196, 160, 244), rgb(246, 236, 255), rgb(255, 140, 230), 1.1 * M, 9600)
d("trovactilo", "Trovoáctilo", 5, "Pterodáctilo de raio", "V", rgb(74, 88, 150), rgb(214, 224, 250), rgb(255, 236, 96), 2 * M, 16500, "fumaca")
d("galaxauro", "Galaxauro", 6, "Braquiossauro galáctico", "Q", rgb(72, 54, 140), rgb(176, 140, 240), rgb(255, 130, 214), 6 * M, 44000)
d("assombrauro", "Assombrauro", 6, "Espinossauro fantasma", "B", rgb(190, 240, 226), rgb(240, 255, 250), rgb(96, 255, 190), 12 * M, 84000, "fumaca")
d("solarex", "Solarex", 7, "T-Rex solar", "B", rgb(255, 214, 110), rgb(255, 250, 226), rgb(255, 150, 60), 45 * M, 280000)
d("auroractilo", "Auroráctilo", 7, "Pterodáctilo da aurora", "V", rgb(196, 250, 240), rgb(255, 255, 250), rgb(170, 140, 255), 90 * M, 530000)
d("buracorex", "Buracorrex", 8, "T-Rex buraco negro", "B", rgb(38, 30, 58), rgb(104, 76, 160), rgb(255, 170, 80), 400 * M, 2 * M)
d("primordio", "O Primórdio", 8, "Quimera arco-íris", "Q", rgb(250, 246, 255), rgb(255, 255, 255), rgb(255, 150, 220), 1000 * M, 4.5 * M)

local MUTACOES: { Mutacao } = {
	{ id = "dourado", nome = "Dourado", chance = 0.04, mult = 1.5, cor = rgb(255, 205, 72), particulas = 2 },
	{ id = "diamante", nome = "Diamante", chance = 0.015, mult = 2.5, cor = rgb(168, 232, 255), particulas = 4 },
	{ id = "arcoiris", nome = "Arco-íris", chance = 0.003, mult = 6, cor = rgb(255, 150, 220), particulas = 6 },
}

local porId: { [string]: Dino } = {}
local porTier: { { Dino } } = { {}, {}, {}, {}, {}, {}, {}, {} }
for _, dino in LISTA do
	assert(porId[dino.id] == nil, "id repetido no catálogo: " .. dino.id)
	porId[dino.id] = dino
	table.insert(porTier[dino.tier], dino)
end

local mutacaoPorId: { [string]: Mutacao } = {}
for _, m in MUTACOES do
	mutacaoPorId[m.id] = m
end

return {
	LISTA = LISTA,
	POR_ID = porId,
	POR_TIER = porTier,
	MUTACOES = MUTACOES,
	MUTACAO_POR_ID = mutacaoPorId,
}
