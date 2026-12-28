--!strict
-- Tiers e receita de VFX. Cada linha tem de ser >= a anterior em tudo (tests/ confere).

export type Anel = { raio: number, largura: number, giro: number }
export type Vfx = {
	brilhoRate: number,
	brilhoPico: number,
	brilhoEmissao: number,
	subidaRate: number,
	aneis: { Anel },
	orbitais: number,
	orbitaVel: number,
	trail: number, -- Lifetime; 0 = sem rastro
	luz: number,
	luzAlcance: number,
	luzPulsa: boolean,
	contorno: number, -- 1 - OutlineTransparency; 0 = sem Highlight
	preenchimento: number, -- 1 - FillTransparency
	coluna: number, -- altura em studs
	aureola: boolean,
	disco: number, -- opacidade do disco de brilho no chão
	matiz: boolean,
	onda: boolean,
}
export type Tier = {
	ordem: number,
	nome: string,
	cor: Color3,
	cor2: Color3,
	peso: number,
	escala: number,
	vfx: Vfx,
}

local rgb = Color3.fromRGB

local function v(t: { [string]: any }): Vfx
	return {
		brilhoRate = t.rate or 0,
		brilhoPico = t.pico or 0,
		brilhoEmissao = t.emissao or 0,
		subidaRate = t.subida or 0,
		aneis = t.aneis or {},
		orbitais = t.orbitais or 0,
		orbitaVel = t.orbitaVel or 0,
		trail = t.trail or 0,
		luz = t.luz or 0,
		luzAlcance = t.alcance or 0,
		luzPulsa = t.pulsa == true,
		contorno = t.contorno or 0,
		preenchimento = t.fill or 0,
		coluna = t.coluna or 0,
		aureola = t.aureola == true,
		disco = t.disco or 0,
		matiz = t.matiz == true,
		onda = t.onda == true,
	}
end

local function anel(raio: number, largura: number, giro: number): Anel
	return { raio = raio, largura = largura, giro = giro }
end

local Raridades: { Tier } = {
	{ ordem = 1, nome = "Comum", cor = rgb(168, 178, 186), cor2 = rgb(214, 220, 226), peso = 50, escala = 0.9, vfx = v({}) },
	{
		ordem = 2, nome = "Incomum", cor = rgb(96, 205, 112), cor2 = rgb(178, 240, 170), peso = 25, escala = 0.95,
		vfx = v({ rate = 2, pico = 0.35, emissao = 0.6 }),
	},
	{
		ordem = 3, nome = "Raro", cor = rgb(72, 156, 255), cor2 = rgb(160, 214, 255), peso = 13, escala = 1,
		vfx = v({ rate = 5, pico = 0.42, emissao = 0.6, aneis = { anel(2.4, 0.14, 0) }, luz = 0.6, alcance = 7, disco = 0.1 }),
	},
	{
		ordem = 4, nome = "Épico", cor = rgb(176, 96, 255), cor2 = rgb(224, 176, 255), peso = 7, escala = 1.05,
		vfx = v({ rate = 6, pico = 0.48, emissao = 0.6, subida = 4, aneis = { anel(2.5, 0.18, 0.8) }, luz = 0.9, alcance = 9, disco = 0.16 }),
	},
	{
		ordem = 5, nome = "Lendário", cor = rgb(255, 184, 40), cor2 = rgb(255, 232, 140), peso = 3.2, escala = 1.12,
		vfx = v({
			rate = 8, pico = 0.55, emissao = 0.8, subida = 8, aneis = { anel(2.6, 0.22, 1.2) }, orbitais = 3, orbitaVel = 1,
			luz = 1.3, alcance = 11, disco = 0.22,
		}),
	},
	{
		ordem = 6, nome = "Mítico", cor = rgb(255, 72, 104), cor2 = rgb(255, 160, 96), peso = 1.3, escala = 1.2,
		vfx = v({
			rate = 10, pico = 0.62, emissao = 0.8, subida = 12, aneis = { anel(2.6, 0.24, 1.5), anel(3.1, 0.14, -1) },
			orbitais = 4, orbitaVel = 1.3, trail = 0.35, luz = 1.7, alcance = 13, pulsa = true, contorno = 0.65, disco = 0.28,
		}),
	},
	{
		ordem = 7, nome = "Divino", cor = rgb(92, 240, 232), cor2 = rgb(255, 246, 196), peso = 0.4, escala = 1.27,
		vfx = v({
			rate = 13, pico = 0.7, emissao = 0.9, subida = 16, aneis = { anel(2.7, 0.28, 1.8), anel(3.3, 0.18, -1.2) },
			orbitais = 5, orbitaVel = 1.6, trail = 0.45, luz = 2.2, alcance = 16, pulsa = true, contorno = 0.8, fill = 0.12,
			coluna = 14, aureola = true, disco = 0.34,
		}),
	},
	{
		ordem = 8, nome = "Secreto", cor = rgb(255, 120, 220), cor2 = rgb(255, 255, 255), peso = 0.1, escala = 1.35,
		vfx = v({
			rate = 16, pico = 0.8, emissao = 0.9, subida = 20,
			aneis = { anel(2.8, 0.32, 2.2), anel(3.4, 0.22, -1.5), anel(4, 0.14, 0.9) },
			orbitais = 6, orbitaVel = 2, trail = 0.6, luz = 2.8, alcance = 20, pulsa = true, contorno = 0.95, fill = 0.2,
			coluna = 40, aureola = true, disco = 0.4, matiz = true, onda = true,
		}),
	},
}

return Raridades
