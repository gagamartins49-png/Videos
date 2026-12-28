--!strict
-- O desenho de cada dino. Três corpos-base (bípede, quadrúpede, voador) + os traços de cada espécie.
local Modelador = require(script.Parent.Modelador)
local Catalogo = require(script.Parent.DinoCatalog)

type M = Modelador.Modelador
type E = Modelador.Elipsoide
type Corpo = { corpo: E, cabeca: E, focinho: E, cauda: { E }, barriga: E }

local V = Vector3.new
local CF = CFrame.new
local rgb = Color3.fromRGB
local rad = math.rad
local sup, frente = Modelador.superficie, Modelador.frente
local EM_PE = Modelador.EM_PE

local function ang(x: number, y: number, z: number): CFrame
	return CFrame.Angles(rad(x), rad(y), rad(z))
end

local CREME = rgb(255, 244, 214)
local PRETO = rgb(40, 34, 52)
local BRANCO = rgb(255, 255, 255)
local ROSA = rgb(255, 150, 160)

local function misturar(a: Color3, b: Color3, t: number): Color3
	return a:Lerp(b, t)
end

type Op = Modelador.Opcoes
local BASE: Op = { papel = "base" }
local BASE_SOMBRA: Op = { papel = "base", sombra = true }
local BARRIGA: Op = { papel = "barriga" }
local DESTAQUE: Op = { papel = "destaque" }
local DESTAQUE_NEON: Op = { papel = "destaque", mat = "Neon" }

type OpOlho = { x: number?, y: number?, esc: number?, iris: Color3?, branco: Color3?, bochecha: Color3?, palpebra: Color3?, neon: boolean? }

local function olhos(b: M, cab: E, o: OpOlho)
	local x, y, k = o.x or cab.t.X * 0.27, o.y or 0.12, o.esc or 1
	local s = frente(cab, x, y)
	b:par(cab.junta, "Elipse", V(0.74, 0.86, 0.3) * k, s, o.branco or BRANCO, { papel = "olho", mat = if o.neon then "Neon" else "Liso" })
	if not o.neon then
		b:par(cab.junta, "Elipse", V(0.6, 0.72, 0.22) * k, s * CF(-0.03 * k, -0.01 * k, -0.085 * k), o.iris or PRETO, { papel = "olho" })
		if o.iris then
			b:par(cab.junta, "Elipse", V(0.42, 0.54, 0.16) * k, s * CF(-0.03 * k, 0.01 * k, -0.135 * k), PRETO, { papel = "olho" })
		end
		b:par(cab.junta, "Bola", V(0.21, 0.21, 0.21) * k, s * CF(0.1 * k, 0.16 * k, -0.17 * k), BRANCO, { papel = "brilhoOlho" })
		b:par(cab.junta, "Bola", V(0.11, 0.11, 0.11) * k, s * CF(-0.13 * k, -0.15 * k, -0.18 * k), BRANCO, { papel = "brilhoOlho" })
	end
	if o.palpebra then
		-- sobrancelha: dá expressão confiante sem tapar o olho
		b:par(cab.junta, "Elipse", V(0.62, 0.17, 0.2) * k, s * CF(0, 0.5 * k, -0.06 * k) * ang(0, 0, 10), o.palpebra, { papel = "fixo" })
	end
	b:par(cab.junta, "Elipse", V(0.44, 0.27, 0.12), frente(cab, math.min(x + 0.18, cab.t.X * 0.42), y - 0.56 * k, 0.0), o.bochecha or ROSA, { papel = "fixo" })
end

-- Focinho em duas metades: a linha entre elas é o sorriso, e a de baixo abre na animação.
local function boca(b: M, foc: E, corDeCima: Color3, corDeBaixo: Color3, narina: Color3)
	local t = foc.t
	b:junta("Mandibula", "Cabeca", foc.c + V(0, -t.Y * 0.12, t.Z * 0.35))
	b:add("Cabeca", "Elipse", t, foc.c, corDeCima, BASE)
	b:add("Cabeca", "Elipse", V(t.X * 0.9, t.Y * 0.5, t.Z * 0.9), foc.c + V(0, -t.Y * 0.2, -t.Z * 0.02), rgb(150, 62, 84), { papel = "fixo" })
	b:add("Mandibula", "Elipse", V(t.X * 0.93, t.Y * 0.62, t.Z * 0.92), foc.c + V(0, -t.Y * 0.33, 0), corDeBaixo, BARRIGA)
	b:par("Cabeca", "Elipse", V(0.13, 0.1, 0.08), sup(foc, V(t.X * 0.15, t.Y * 0.28, -t.Z * 0.42)), narina, { papel = "fixo" })
end

local function dentinhos(b: M, foc: E, x: number)
	-- Cunha de ponta-cabeça: base escondida sob o lábio de cima
	local s = frente({ c = foc.c, t = foc.t * 0.97, junta = "Cabeca" }, x, -foc.t.Y * 0.14, -0.02)
	b:par("Cabeca", "Elipse", V(0.17, 0.3, 0.13), CF(s.Position) * CF(0, -0.05, 0), rgb(255, 252, 240))
end

type OpB = {
	corpo: Vector3?, corpoPos: Vector3?, cabeca: Vector3?, cabecaPos: Vector3?, focinho: Vector3?, focinhoPos: Vector3?,
	olho: OpOlho?, bracos: boolean?, pernas: boolean?, cauda: number?, caudaFina: number?, caudaReta: boolean?, corFocinho: Color3?,
	corPe: Color3?, corMandibula: Color3?, garras: Color3?, narina: Color3?,
}

local function cauda(b: M, base: Color3, z0: number, y: number, compr: number, fina: number, reta: boolean): { E }
	local k = compr
	local ys = if reta then { y, y + 0.02, y + 0.04 } else { y, y + 0.1, y + 0.42 }
	local tams = { V(1.3 * fina, 1.2 * fina, 1.6 * k), V(0.92 * fina, 0.84 * fina, 1.4 * k), V(0.56 * fina, 0.52 * fina, 1.15 * k) }
	local zs = { z0, z0 + 0.95 * k, z0 + 1.75 * k }
	local pivos = { V(0, y, z0 - 0.55 * k), V(0, ys[2], zs[2] - 0.45 * k), V(0, (ys[2] + ys[3]) / 2, zs[3] - 0.4 * k) }
	local es: { E } = {}
	local pai = "Corpo"
	for i = 1, 3 do
		local nome = "Cauda" .. i
		b:junta(nome, pai, pivos[i])
		local subida = if reta then 0 else ({ 0, 10, 28 })[i]
		b:add(nome, "Elipse", tams[i], CF(0, ys[i], zs[i]) * ang(-subida, 0, 0), base, BASE)
		es[i] = { c = V(0, ys[i], zs[i]), t = tams[i], junta = nome }
		pai = nome
	end
	return es
end

local function bipede(b: M, d: Catalogo.Dino, p: OpB): Corpo
	local corpo: E = { c = p.corpoPos or V(0, 1.85, 0.15), t = p.corpo or V(2.35, 2.35, 2.45), junta = "Corpo" }
	local cab: E = { c = p.cabecaPos or V(0, 3.7, -0.45), t = p.cabeca or V(2.75, 2.45, 2.45), junta = "Cabeca" }
	local foc: E = { c = p.focinhoPos or cab.c + V(0, -0.52, -1.0), t = p.focinho or V(1.75, 1.08, 1.25), junta = "Cabeca" }

	b:junta("Corpo", "Raiz", V(0, corpo.c.Y - corpo.t.Y * 0.35, corpo.c.Z))
	b:junta("Cabeca", "Corpo", V(0, cab.c.Y - cab.t.Y * 0.4, cab.c.Z + 0.35))
	b:add("Corpo", "Elipse", corpo.t, corpo.c, d.base, BASE_SOMBRA)
	local bar: E = { c = corpo.c + V(0, -0.14, -0.22), t = V(corpo.t.X * 0.8, corpo.t.Y * 0.84, corpo.t.Z * 0.92), junta = "Corpo" }
	b:add("Corpo", "Elipse", bar.t, bar.c, d.barriga, BARRIGA)
	b:add("Cabeca", "Elipse", cab.t, cab.c, d.base, BASE_SOMBRA)
	boca(b, foc, p.corFocinho or d.base, p.corMandibula or d.barriga, p.narina or misturar(d.base, PRETO, 0.55))
	olhos(b, cab, p.olho or {})

	if p.pernas ~= false then
		b:juntaPar("Perna", "Raiz", V(0.74, 1.35, 0.25))
		b:par("Perna", "Elipse", V(1.0, 1.3, 1.15), V(0.76, 1.05, 0.22), d.base, BASE)
		b:par("Perna", "Elipse", V(0.95, 0.52, 1.3), V(0.78, 0.26, -0.08), p.corPe or d.base, BASE)
		for i = -1, 1 do
			b:par("Perna", "Elipse", V(0.24, 0.24, 0.24), V(0.78 + i * 0.27, 0.16, -0.66 + math.abs(i) * 0.08), p.garras or CREME)
		end
	end
	if p.bracos ~= false then
		local ombro = V(corpo.t.X * 0.42, corpo.c.Y + 0.42, corpo.c.Z - 0.72)
		b:juntaPar("Braco", "Corpo", ombro)
		local cf, l = Modelador.entre(ombro, ombro + V(0.14, -0.34, -0.58))
		b:par("Braco", "Elipse", V(0.42, l + 0.32, 0.42), cf, d.base, BASE)
	end
	local ks = p.cauda or 1
	local rabo = cauda(b, d.base, corpo.c.Z + corpo.t.Z * 0.5 + 0.2, corpo.c.Y - 0.35, ks, p.caudaFina or 1, p.caudaReta == true)
	b.alturaCabeca = cab.c.Y + cab.t.Y / 2
	return { corpo = corpo, cabeca = cab, focinho = foc, cauda = rabo, barriga = bar }
end

type OpQ = {
	corpo: Vector3?, corpoPos: Vector3?, cabeca: Vector3?, cabecaPos: Vector3?, focinho: Vector3?, focinhoPos: Vector3?,
	olho: OpOlho?, cauda: number?, caudaFina: number?, corPe: Color3?, corFocinho: Color3?, corMandibula: Color3?, garras: Color3?,
	pescocoPivo: Vector3?, narina: Color3?,
}

local function quadrupede(b: M, d: Catalogo.Dino, p: OpQ): Corpo
	local corpo: E = { c = p.corpoPos or V(0, 1.75, 0.45), t = p.corpo or V(2.6, 2.15, 3.3), junta = "Corpo" }
	local cab: E = { c = p.cabecaPos or V(0, 2.95, -1.35), t = p.cabeca or V(2.65, 2.35, 2.3), junta = "Cabeca" }
	local foc: E = { c = p.focinhoPos or cab.c + V(0, -0.52, -0.95), t = p.focinho or V(1.6, 1.0, 1.15), junta = "Cabeca" }

	b:junta("Corpo", "Raiz", V(0, corpo.c.Y - corpo.t.Y * 0.3, corpo.c.Z))
	b:junta("Cabeca", "Corpo", p.pescocoPivo or V(0, cab.c.Y - cab.t.Y * 0.3, cab.c.Z + 0.75))
	b:add("Corpo", "Elipse", corpo.t, corpo.c, d.base, BASE_SOMBRA)
	local bar: E = { c = corpo.c + V(0, -0.17, -0.1), t = V(corpo.t.X * 0.86, corpo.t.Y * 0.9, corpo.t.Z * 0.95), junta = "Corpo" }
	b:add("Corpo", "Elipse", bar.t, bar.c, d.barriga, BARRIGA)
	b:add("Cabeca", "Elipse", cab.t, cab.c, d.base, BASE_SOMBRA)
	boca(b, foc, p.corFocinho or d.base, p.corMandibula or d.barriga, p.narina or misturar(d.base, PRETO, 0.55))
	olhos(b, cab, p.olho or {})

	local lx = corpo.t.X * 0.31
	for i, nome in { "PernaF", "PernaT" } do
		local z = corpo.c.Z + (if i == 1 then -0.3 else 0.3) * corpo.t.Z
		b:juntaPar(nome, "Raiz", V(lx, 1.15, z))
		b:par(nome, "Elipse", V(0.98, 1.55, 1.05), V(lx + 0.02, 0.88, z), d.base, BASE)
		b:par(nome, "Elipse", V(1.06, 0.66, 1.16), V(lx + 0.02, 0.33, z - 0.04), p.corPe or d.base, BASE)
		for _, s in if i == 1 then { -1, 1 } else {} do
			b:par(nome, "Elipse", V(0.3, 0.26, 0.22), V(lx + 0.02 + s * 0.2, 0.2, z - 0.53), p.garras or CREME)
		end
	end
	local rabo = cauda(b, d.base, corpo.c.Z + corpo.t.Z * 0.5 + 0.12, corpo.c.Y - 0.12, p.cauda or 1, p.caudaFina or 1, false)
	b.alturaCabeca = cab.c.Y + cab.t.Y / 2
	return { corpo = corpo, cabeca = cab, focinho = foc, cauda = rabo, barriga = bar }
end

type OpV = { asa1: Color3?, asa2: Color3?, asa3: Color3?, osso: Color3?, bico: Color3?, bicoBaixo: Color3?, olho: OpOlho?, asaEsc: number? }

local function voador(b: M, d: Catalogo.Dino, p: OpV): Corpo
	local corpo: E = { c = V(0, 1.55, 0.1), t = V(2.0, 2.0, 2.05), junta = "Corpo" }
	local cab: E = { c = V(0, 3.2, -0.3), t = V(2.55, 2.3, 2.25), junta = "Cabeca" }
	local foc: E = { c = cab.c + V(0, -0.34, -1.35), t = V(0.95, 0.72, 1.9), junta = "Cabeca" }
	b:junta("Corpo", "Raiz", V(0, 0.95, 0.1))
	b:junta("Cabeca", "Corpo", V(0, 2.35, 0))
	b:add("Corpo", "Elipse", corpo.t, corpo.c, d.base, BASE_SOMBRA)
	local bar: E = { c = corpo.c + V(0, -0.08, -0.2), t = V(1.62, 1.76, 1.86), junta = "Corpo" }
	b:add("Corpo", "Elipse", bar.t, bar.c, d.barriga, BARRIGA)
	b:add("Cabeca", "Elipse", cab.t, cab.c, d.base, BASE_SOMBRA)
	-- bico comprido e arredondado
	local bico = p.bico or CREME
	b:junta("Mandibula", "Cabeca", foc.c + V(0, -0.1, 0.6))
	b:add("Cabeca", "Elipse", foc.t, CF(foc.c) * ang(-6, 0, 0), bico, { papel = "fixo" })
	b:add("Cabeca", "Elipse", V(0.8, 0.4, 1.5), foc.c + V(0, -0.14, 0.05), rgb(150, 62, 84))
	b:add("Mandibula", "Elipse", V(0.86, 0.44, 1.66), CF(foc.c + V(0, -0.24, 0.03)) * ang(-5, 0, 0), p.bicoBaixo or misturar(bico, rgb(200, 120, 80), 0.18), { papel = "fixo" })
	b:par("Cabeca", "Elipse", V(0.1, 0.1, 0.12), sup(foc, V(0.2, 0.26, -0.3), -0.05), misturar(bico, PRETO, 0.5))
	local op: OpOlho = p.olho or {}
	op.x = op.x or 0.8
	olhos(b, cab, op)

	b:juntaPar("Perna", "Raiz", V(0.5, 0.85, 0.15))
	b:par("Perna", "Elipse", V(0.62, 0.95, 0.66), V(0.52, 0.62, 0.15), d.base, BASE)
	b:par("Perna", "Elipse", V(0.66, 0.34, 0.95), V(0.54, 0.17, -0.08), d.destaque, DESTAQUE)

	-- Asas: osso na borda da frente, membrana em gomos. Segmento 2 dobra na ponta.
	local k = p.asaEsc or 1
	local om = V(0.82, 2.0, 0.1)
	b:juntaPar("Asa", "Corpo", om)
	b:juntaPar("Ponta", "Asa", om + V(1.55 * k, 0.45, 0))
	local osso = p.osso or d.base
	local cf1, l1 = Modelador.entre(om + V(-0.15, -0.05, -0.35), om + V(1.6 * k, 0.45, -0.45))
	b:par("Asa", "Elipse", V(0.42, l1 + 0.35, 0.42), cf1, osso, BASE)
	b:par("Asa", "Elipse", V(2.1 * k, 0.16, 1.9), CF(om + V(0.72 * k, -0.42, 0.1)) * ang(62, 0, 17), p.asa1 or d.destaque, { papel = "destaque" })
	local cf2, l2 = Modelador.entre(om + V(1.5 * k, 0.45, -0.45), om + V(3.0 * k, 0.35, 0.35))
	b:par("Ponta", "Elipse", V(0.34, l2 + 0.25, 0.34), cf2, osso, BASE)
	b:par("Ponta", "Elipse", V(1.75 * k, 0.14, 1.5), CF(om + V(2.1 * k, -0.1, 0.12)) * ang(60, -14, -3), p.asa2 or p.asa1 or d.destaque, { papel = "destaque" })
	b:par("Asa", "Elipse", V(1.4 * k, 0.14, 1.75), CF(om + V(1.42 * k, -0.28, 0.14)) * ang(61, -8, 8), p.asa3 or p.asa2 or p.asa1 or d.destaque, { papel = "destaque" })

	-- rabinho curto
	b:junta("Cauda1", "Corpo", V(0, 1.2, 0.95))
	b:add("Cauda1", "Elipse", V(0.6, 0.45, 1.2), CF(0, 1.2, 1.35) * ang(-12, 0, 0), d.base, BASE)
	b.alturaCabeca = cab.c.Y + cab.t.Y / 2
	return { corpo = corpo, cabeca = cab, focinho = foc, cauda = { { c = V(0, 1.2, 1.35), t = V(0.6, 0.45, 1.2), junta = "Cauda1" } }, barriga = bar }
end

-- ===== adereços reutilizados =====

-- Chifre suave: três gomos que afinam, em arco.
local function chifre(b: M, junta: string, p0: Vector3, p1: Vector3, p2: Vector3, esp: number, cor: Color3, par: boolean)
	local m = (p0 + p1) / 2
	local cfa, la = Modelador.entre(p0, p1)
	local cfb, lb = Modelador.entre(m:Lerp(p1, 0.55), p2)
	b:um(par, junta, "Elipse", V(esp, la * 1.35, esp), cfa, cor)
	b:um(par, junta, "Elipse", V(esp * 0.66, lb * 1.25, esp * 0.66), cfb, cor)
end

-- Placa das costas: elipse achatada ou losango, com a base enterrada no lombo.
local function placa(b: M, corpo: E, x: number, z: number, alt: number, larg: number, incl: number, cor: Color3, o: Modelador.Opcoes)
	local c = corpo.t.Z / 2
	local bb = corpo.t.Y / 2
	local a = corpo.t.X / 2
	local dz = z - corpo.c.Z
	local y = corpo.c.Y + bb * math.sqrt(math.max(0, 1 - (dz / c) ^ 2 - (x / a) ^ 2))
	local cf = CF(x, y + alt * 0.28, z) * ang(math.deg(-dz / c * 0.5), 0, incl)
	if o.mat then
		-- Vidro/Neon só em formas puras: losango = bloco girado 45°
		local l = alt * 0.62
		b:add("Corpo", "Bloco", V(0.26, l, l), CF(x, y + l * 0.36, z) * cf.Rotation * ang(45, 0, 0), cor, o)
	else
		b:add("Corpo", "Elipse", V(0.26, alt, larg), cf, cor, o)
	end
end

local function pintas(b: M, e: E, dirs: { Vector3 }, tam: number, cor: Color3, par: boolean, o: Modelador.Opcoes?)
	for i, dir in dirs do
		local k = tam * (1 - 0.18 * ((i - 1) % 3))
		local neon = o and o.mat
		-- mancha lisa = lente afundada na pele: acompanha a curva, sem a borda levantar como uma tampa
		local fundo = k * k * 0.12
		local cf = sup(e, dir, if neon then -k * 0.32 else -fundo)
		local t = if neon then V(k, k, k) else V(k, k, 2 * fundo + 0.09)
		if par then
			b:par(e.junta, if neon then "Bola" else "Elipse", t, cf, cor, o)
		else
			b:add(e.junta, if neon then "Bola" else "Elipse", t, cf, cor, o)
		end
	end
end

-- Triângulo pontudo feito de duas cunhas costas com costas. `cf` = meio da base, +Y = ponta, espessura em X.
-- Cunha é forma pura: Neon e Vidro aparecem corretamente nela.
local function ponta(b: M, junta: string, cf: CFrame, alt: number, larg: number, esp: number, cor: Color3, o: Modelador.Opcoes, par: boolean?)
	local t = V(esp, alt, larg / 2)
	b:um(par == true, junta, "Cunha", t, cf * CF(0, alt / 2, -larg / 4), cor, o)
	b:um(par == true, junta, "Cunha", t, cf * CF(0, alt / 2, larg / 4) * CFrame.Angles(0, math.pi, 0), cor, o)
end

local DE_FRENTE = ang(0, 90, 0) -- vira a ponta para ser vista de frente

local ESPECIES: { [string]: (b: M, d: Catalogo.Dino) -> () } = {}

-- ===== COMUM =====

function ESPECIES.rexito(b, d)
	local c = bipede(b, d, { focinho = V(1.95, 1.15, 1.35) })
	dentinhos(b, c.focinho, 0.42)
	for _, z in { 0.15, 0.85 } do
		b:add("Cabeca", "Elipse", V(0.36, 0.62, 0.46), sup(c.cabeca, V(0, 1, 0.15 + z), 0.08) * EM_PE, d.destaque, DESTAQUE)
	end
	for i, ddir in { V(0, 0.75, 1), V(0, 0.2, 1) } do
		b:add("Corpo", "Elipse", V(0.36, 0.6, 0.44) * (1.05 - i * 0.05), sup(c.corpo, ddir, 0.08) * EM_PE, d.destaque, DESTAQUE)
	end
	b:add("Cauda1", "Elipse", V(0.32, 0.5, 0.4), sup(c.cauda[1], V(0, 1, 0.3), 0.05) * EM_PE, d.destaque, DESTAQUE)
	b:add("Cauda2", "Elipse", V(0.26, 0.42, 0.34), sup(c.cauda[2], V(0, 1, 0.1), 0.05) * EM_PE, d.destaque, DESTAQUE)
end

local function gola(b: M, d: Catalogo.Dino, cab: E, corGola: Color3, corBolinha: Color3)
	-- disco inclinado atrás da cabeça + bolinhas na borda
	local centro = CF(0, cab.c.Y + 0.55, cab.c.Z + 0.72) * ang(18, 0, 0)
	b:add("Cabeca", "Elipse", V(3.7, 3.1, 0.62), centro, d.base, BASE)
	b:add("Cabeca", "Elipse", V(3.05, 2.5, 0.62), centro * CF(0, 0, -0.1), corGola, DESTAQUE)
	for i = 0, 4 do
		local a = rad(90 - i * 26)
		local p = centro * CF(math.cos(a) * 1.8, math.sin(a) * 1.5, 0)
		if i == 0 then
			b:add("Cabeca", "Bola", V(0.52, 0.52, 0.52), p, corBolinha)
		else
			b:par("Cabeca", "Bola", V(1, 1, 1) * (0.52 - i * 0.02), p, corBolinha)
		end
	end
end

function ESPECIES.triquinho(b, d)
	local c = quadrupede(b, d, {})
	gola(b, d, c.cabeca, d.destaque, CREME)
	local y, z = c.cabeca.c.Y, c.cabeca.c.Z
	chifre(b, "Cabeca", V(0.62, y + 0.85, z - 0.55), V(0.78, y + 1.45, z - 0.95), V(0.82, y + 1.95, z - 1.45), 0.44, CREME, true)
	b:add("Cabeca", "Elipse", V(0.4, 0.66, 0.42), CF(c.focinho.c + V(0, 0.5, -0.3)) * ang(-26, 0, 0), CREME)
end

function ESPECIES.ligeirim(b, d)
	local c = bipede(b, d, {
		corpo = V(1.95, 2.1, 2.35), cabeca = V(2.5, 2.2, 2.4), cabecaPos = V(0, 3.6, -0.5),
		focinho = V(1.35, 0.92, 1.75), focinhoPos = V(0, 3.08, -1.7), cauda = 1.3, caudaFina = 0.82, caudaReta = true,
		corPe = d.destaque, olho = { palpebra = misturar(d.base, PRETO, 0.35) },
	})
	-- topete de penas
	for i, a in { 8, 38, 68 } do
		local s = sup(c.cabeca, V(0, math.cos(rad(a)), math.sin(rad(a))), 0.22) * EM_PE
		b:add("Cabeca", "Elipse", V(0.3, 1.15 - i * 0.12, 0.46), s * ang(22, 0, 0), if i == 2 then CREME else d.destaque, DESTAQUE)
	end
	-- listras
	for _, a in { 35, 62 } do
		b:par("Corpo", "Elipse", V(0.22, 0.85, 0.1), sup(c.corpo, V(math.sin(rad(58)), math.cos(rad(58)) + 0.1, a / 62 - 0.35)), d.destaque, DESTAQUE)
	end
	b:add("Cauda2", "Elipse", V(0.8, 0.74, 0.32), c.cauda[2].c + V(0, 0, 0.1), d.destaque, DESTAQUE)
	b:add("Cauda3", "Elipse", V(0.9, 0.16, 1.2), c.cauda[3].c + V(0, 0.05, 0.6), d.destaque, DESTAQUE)
	-- garra maior
	b:par("Perna", "Elipse", V(0.2, 0.46, 0.24), CF(0.46, 0.5, -0.5) * ang(-30, 0, 0), CREME)
end

function ESPECIES.cabecudo(b, d)
	local c = bipede(b, d, { cabecaPos = V(0, 3.6, -0.45), olho = { y = -0.02, palpebra = d.destaque } })
	-- domo
	local domo: E = { c = c.cabeca.c + V(0, 0.72, 0.1), t = V(2.15, 1.9, 2.05), junta = "Cabeca" }
	b:add("Cabeca", "Elipse", domo.t, domo.c, d.destaque, DESTAQUE)
	b:add("Cabeca", "Elipse", V(0.7, 0.28, 0.5), sup(domo, V(0.35, 1, -0.5), -0.04) * EM_PE, misturar(d.destaque, BRANCO, 0.45))
	for i = 0, 5 do
		local a = rad(15 + i * 30)
		b:par("Cabeca", "Bola", V(1, 1, 1) * 0.36, domo.c + V(math.sin(a) * 1.12, -0.05 - 0.05 * i, -math.cos(a) * 1.08), CREME)
	end
	b.alturaCabeca = domo.c.Y + 0.95
end

-- ===== INCOMUM =====

function ESPECIES.plaquito(b, d)
	local c = quadrupede(b, d, { corpo = V(2.6, 2.4, 3.4), corpoPos = V(0, 1.85, 0.5), cabeca = V(2.45, 2.15, 2.15), cabecaPos = V(0, 2.55, -1.6) })
	for i, k in { { -0.55, 1.15 }, { 0.05, 1.5 }, { 0.7, 1.75 }, { 1.35, 1.5 }, { 1.95, 1.1 } } do
		placa(b, c.corpo, if i % 2 == 0 then 0.24 else -0.24, k[1], k[2], k[2] * 0.82, if i % 2 == 0 then -12 else 12, d.destaque, DESTAQUE)
	end
	b:add("Cabeca", "Elipse", V(0.2, 0.62, 0.55), sup(c.cabeca, V(0, 1, 0.25), 0.1) * EM_PE, d.destaque, DESTAQUE)
	for _, z in { -0.18, 0.28 } do
		b:par("Cauda3", "Elipse", V(0.24, 0.82, 0.24), CF(c.cauda[3].c + V(0.4, 0.2, z)) * ang(0, 0, -55), CREME)
	end
	pintas(b, c.corpo, { V(0.9, 0.45, 0.5), V(0.95, 0.15, 0.05) }, 0.42, misturar(d.base, BRANCO, 0.4), true)
end

function ESPECIES.bicudim(b, d)
	local c = voador(b, d, { bico = rgb(255, 206, 110), osso = d.base })
	-- crista comprida para trás
	local t = c.cabeca.c
	b:add("Cabeca", "Elipse", V(0.5, 0.85, 1.7), CF(t + V(0, 0.86, 0.75)) * ang(-32, 0, 0), d.destaque, DESTAQUE)
	b:add("Cabeca", "Elipse", V(0.36, 0.55, 1.35), CF(t + V(0, 1.42, 1.72)) * ang(-26, 0, 0), d.destaque, DESTAQUE)
end

function ESPECIES.bolotauro(b, d)
	local c = quadrupede(b, d, {
		corpo = V(3.25, 2.0, 3.4), corpoPos = V(0, 1.6, 0.5), cabeca = V(2.5, 2.05, 2.1), cabecaPos = V(0, 2.35, -1.7), cauda = 1.05, caudaFina = 0.85,
	})
	-- casco
	local casco: E = { c = c.corpo.c + V(0, 0.34, 0.12), t = V(3.15, 1.95, 3.1), junta = "Corpo" }
	b:add("Corpo", "Elipse", casco.t, casco.c, d.destaque, DESTAQUE)
	local claro = misturar(d.destaque, CREME, 0.62)
	for _, v in { V(0, 1, -0.35), V(0, 1, 0.45) } do
		b:add("Corpo", "Elipse", V(0.62, 0.62, 0.5), sup(casco, v), claro)
	end
	for _, v in { V(0.62, 0.8, -0.55), V(0.72, 0.85, 0.12), V(0.6, 0.75, 0.8) } do
		b:par("Corpo", "Elipse", V(0.56, 0.56, 0.5), sup(casco, v), claro)
	end
	-- espinhos laterais fofos
	for _, z in { -0.55, 0.45, 1.35 } do
		b:par("Corpo", "Elipse", V(0.8, 0.36, 0.42), CF(1.5 - math.abs(z - 0.4) * 0.12, 1.5, z) * ang(0, 0, -8), CREME)
	end
	b:par("Cabeca", "Elipse", V(0.36, 0.7, 0.4), CF(c.cabeca.c + V(0.95, 0.72, 0.35)) * ang(15, 0, -38), CREME)
	-- clava
	b:par("Cauda3", "Elipse", V(1.0, 0.92, 1.05), c.cauda[3].c + V(0.38, 0.32, 0.62), d.destaque, DESTAQUE)
	b:add("Cauda3", "Elipse", V(0.7, 0.55, 0.6), c.cauda[3].c + V(0, 0.5, 0.95), claro)
end

function ESPECIES.trombetim(b, d)
	local c = bipede(b, d, { focinho = V(1.5, 0.95, 1.25), corFocinho = d.base })
	-- bico de pato
	b:add("Cabeca", "Elipse", V(1.85, 0.42, 1.0), c.focinho.c + V(0, -0.06, -0.55), rgb(255, 170, 96))
	-- crista tubular
	local t = c.cabeca.c
	b:add("Cabeca", "Elipse", V(0.78, 1.0, 1.5), CF(t + V(0, 0.95, 0.4)) * ang(-48, 0, 0), d.destaque, DESTAQUE)
	b:add("Cabeca", "Elipse", V(0.7, 0.82, 1.5), CF(t + V(0, 1.62, 1.15)) * ang(-38, 0, 0), d.destaque, DESTAQUE)
	b:add("Cabeca", "Elipse", V(0.62, 0.66, 1.25), CF(t + V(0, 1.98, 1.95)) * ang(-10, 0, 0), misturar(d.destaque, BRANCO, 0.28), DESTAQUE)
	pintas(b, c.corpo, { V(0.6, 0.6, 0.8), V(0.85, 0.35, 0.45), V(0.5, 0.95, 0.45) }, 0.4, d.destaque, true, DESTAQUE)
	b.alturaCabeca = t.Y + 2.3
end

-- ===== RARO =====

local function pescoco(b: M, d: Catalogo.Dino, corAlta: Color3): Corpo
	-- cabeça no alto; o pescoço balança com ela por ficar na mesma junta
	local c = quadrupede(b, d, {
		corpo = V(2.75, 2.45, 3.3), corpoPos = V(0, 1.85, 0.6), cabeca = V(2.2, 1.95, 1.95), cabecaPos = V(0, 5.35, -1.35),
		focinho = V(1.5, 0.95, 1.05), olho = { esc = 0.9 }, pescocoPivo = V(0, 2.6, -0.55), cauda = 1.15,
	})
	local p = { V(0, 2.5, -0.55), V(0, 3.15, -0.88), V(0, 3.85, -1.08), V(0, 4.5, -1.2) }
	for i, pos in p do
		local t = 1.75 - i * 0.14
		b:add("Cabeca", "Elipse", V(t, 1.75, t), pos, misturar(d.base, corAlta, (i - 1) / 4), BASE)
	end
	return c
end

function ESPECIES.pescocao(b, d)
	local c = pescoco(b, d, d.base)
	b:add("Cabeca", "Elipse", V(1.05, 2.5, 1.1), CF(0, 3.4, -1.22) * ang(12, 0, 0), d.barriga, BARRIGA)
	b:par("Cabeca", "Elipse", V(0.34, 0.5, 0.34), CF(c.cabeca.c + V(0.4, 1.02, -0.1)) * ang(0, 0, -12), d.destaque, DESTAQUE)
	pintas(b, c.corpo, { V(0.75, 0.65, 0.55), V(0.95, 0.3, 0.1), V(0.45, 0.9, 0.05), V(0.6, 0.75, -0.45) }, 0.55, misturar(d.base, BRANCO, 0.45), true)
	for i = 1, 2 do
		b:add("Cauda" .. i, "Elipse", V(0.45, 0.12, 0.45), sup(c.cauda[i], V(0, 1, 0), 0) * EM_PE, d.destaque, DESTAQUE)
	end
end

function ESPECIES.cristinho(b, d)
	local c = bipede(b, d, { corMandibula = d.barriga, olho = { palpebra = d.destaque } })
	-- duas cristas em meia-lua
	b:par("Cabeca", "Elipse", V(0.3, 1.75, 1.9), CF(c.cabeca.c + V(0.5, 1.12, 0.1)) * ang(12, 0, -14), d.destaque, DESTAQUE)
	b:par("Cabeca", "Elipse", V(0.34, 1.05, 1.15), CF(c.cabeca.c + V(0.5, 1.05, 0.08)) * ang(12, 0, -14), rgb(255, 206, 110))
	-- colar aberto em leque atrás da cabeça
	local cen = CF(0, c.cabeca.c.Y - 0.35, c.cabeca.c.Z + 0.62)
	for i = 0, 3 do
		local a = 52 + i * 27
		local cor = if i % 2 == 0 then d.destaque else rgb(255, 206, 110)
		b:par("Cabeca", "Elipse", V(0.85, 1.7, 0.24), cen * ang(0, 0, -a) * CF(0, 1.35, 0), cor, if i % 2 == 0 then DESTAQUE else nil)
	end
	b:add("Cauda3", "Elipse", V(0.62, 0.58, 0.5), c.cauda[3].c + V(0, 0.05, 0.1), d.destaque, DESTAQUE)
	b.alturaCabeca += 0.7
end

local function vela(b: M, c: Corpo, cor: Color3, corPonta: Color3, o: Modelador.Opcoes, escala: number, transpPonta: number?)
	local alturas = { 0.9, 1.45, 1.85, 2.05, 1.85, 1.4, 0.85 }
	for i, h in alturas do
		local z = c.corpo.c.Z - 0.75 + (i - 1) * 0.36
		local dz = (z - c.corpo.c.Z) / (c.corpo.t.Z / 2)
		local y = c.corpo.c.Y + c.corpo.t.Y / 2 * math.sqrt(math.max(0, 1 - dz * dz))
		local alt = h * escala
		local cf = CF(0, y + alt * 0.33, z) * ang((i - 4) * 5, 0, 0)
		if o.mat then
			ponta(b, "Corpo", CF(0, y - 0.25, z) * ang((i - 4) * 5, 0, 0), alt * 1.15, 0.78, 0.22 + (i % 2) * 0.05, if i % 2 == 0 then cor else corPonta, if i % 2 == 0 then o else { mat = "Neon", papel = "destaque", transp = transpPonta })
		else
			b:add("Corpo", "Elipse", V(0.3, alt * 1.15, 0.62), cf, if i % 2 == 0 then cor else corPonta, o)
		end
	end
end

function ESPECIES.velaventa(b, d)
	local c = bipede(b, d, {
		corpo = V(2.25, 2.2, 2.7), corpoPos = V(0, 1.8, 0.35), cabeca = V(2.45, 2.15, 2.25), cabecaPos = V(0, 3.3, -0.85),
		focinho = V(1.35, 0.92, 2.0), focinhoPos = V(0, 2.82, -2.1), cauda = 1.1,
	})
	vela(b, c, d.destaque, misturar(d.destaque, rgb(255, 100, 90), 0.42), DESTAQUE, 1.12)
	dentinhos(b, c.focinho, 0.3)
	b:add("Cabeca", "Elipse", V(0.24, 0.55, 0.6), sup(c.cabeca, V(0, 1, 0), 0.08) * EM_PE, d.destaque, DESTAQUE)
	b.alturaCabeca = 4.9
end

function ESPECIES.joinha(b, d)
	local c = bipede(b, d, { bracos = false, focinho = V(1.6, 1.0, 1.1), focinhoPos = V(0, 3.2, -1.4), corFocinho = d.base })
	b:add("Cabeca", "Elipse", V(1.15, 0.5, 0.62), c.focinho.c + V(0, 0.02, -0.4), rgb(255, 206, 110))
	-- braços para a frente, mãos fechadas e o polegar enorme para cima
	local om = V(0.95, 2.3, -0.55)
	b:juntaPar("Braco", "Corpo", om)
	local mao = om + V(0.75, -0.02, -0.72)
	local cf, l = Modelador.entre(om, mao)
	b:par("Braco", "Elipse", V(0.52, l + 0.35, 0.52), cf, d.base, BASE)
	b:par("Braco", "Elipse", V(0.78, 0.7, 0.78), mao, d.base, BASE)
	-- polegar da cor da pele com a unha creme: lê como "joinha", não como um chifre na mão
	b:par("Braco", "Elipse", V(0.52, 1.0, 0.52), CF(mao + V(-0.06, 0.55, 0.02)) * ang(0, 0, 8), d.base, BASE)
	b:par("Braco", "Elipse", V(0.36, 0.6, 0.36), CF(mao + V(-0.13, 1.0, 0.02)) * ang(0, 0, 8), CREME)
	-- faixa escura nas costas
	for _, z in { -0.05, 0.5, 1.05 } do
		b:add("Corpo", "Elipse", V(1.5 - math.abs(z - 0.4) * 0.6, 0.4, 0.3), sup(c.corpo, V(0, 1, z + 0.12), -0.03) * EM_PE * ang(0, 0, 0), d.destaque, DESTAQUE)
	end
	pintas(b, c.cabeca, { V(0, 1, -0.05), V(0, 0.85, 0.6) }, 0.8, d.destaque, false, DESTAQUE)
	pintas(b, c.cabeca, { V(0.42, 0.9, 0.3) }, 0.5, d.destaque, true, DESTAQUE)
	b:add("Cauda2", "Elipse", V(0.97, 0.88, 0.34), c.cauda[2].c, d.destaque, DESTAQUE)
end

-- ===== ÉPICO =====

function ESPECIES.cogutops(b, d)
	local c = quadrupede(b, d, { cabecaPos = V(0, 2.85, -1.35), olho = { y = -0.02 } })
	-- chapéu de cogumelo
	local chapeu: E = { c = c.cabeca.c + V(0, 1.28, 0.42), t = V(4.0, 2.2, 3.6), junta = "Cabeca" }
	b:add("Cabeca", "Elipse", chapeu.t, chapeu.c, d.destaque, DESTAQUE)
	b:add("Cabeca", "Elipse", V(3.65, 0.7, 3.25), chapeu.c + V(0, -0.72, 0), rgb(255, 238, 214))
	pintas(b, chapeu, { V(0, 0.75, -0.8), V(0, 1, 0.35) }, 0.95, BRANCO, false)
	pintas(b, chapeu, { V(0.85, 0.75, -0.55), V(0.9, 0.8, 0.45) }, 0.8, BRANCO, true)
	-- chifres-cogumelinho
	local y, z = c.focinho.c.Y, c.focinho.c.Z
	b:add("Cabeca", "Elipse", V(0.26, 0.5, 0.26), V(0, y + 0.5, z - 0.35), CREME)
	b:add("Cabeca", "Elipse", V(0.54, 0.36, 0.54), V(0, y + 0.74, z - 0.4), d.destaque, DESTAQUE)
	-- cogumelos no lombo com luzinha
	for _, v in { V(0.42, 2.55, 1.15), V(0.75, 2.25, 0.35) } do
		b:par("Corpo", "Elipse", V(0.28, 0.6, 0.28), v + V(0, 0.1, 0), CREME)
		b:par("Corpo", "Elipse", V(0.72, 0.48, 0.72), v + V(0, 0.42, 0), d.destaque, DESTAQUE)
	end
	b:add("Cauda3", "Bola", V(0.46, 0.46, 0.46), c.cauda[3].c + V(0, 0.25, 0.5), rgb(255, 196, 170), { mat = "Neon", papel = "destaque" })
	b.alturaCabeca = chapeu.c.Y + 1.1
end

function ESPECIES.gelossauro(b, d)
	local c = quadrupede(b, d, {
		corpo = V(2.6, 2.4, 3.4), corpoPos = V(0, 1.85, 0.5), cabeca = V(2.45, 2.15, 2.15), cabecaPos = V(0, 2.55, -1.6),
		olho = { bochecha = rgb(120, 190, 255) }, garras = rgb(214, 244, 255),
	})
	local lista = { { -0.55, 1.3 }, { 0.05, 1.75 }, { 0.72, 2.05 }, { 1.38, 1.7 }, { 1.95, 1.2 } }
	for i, k in lista do
		local lado = if i % 2 == 0 then 1 else -1
		placa(b, c.corpo, 0.26 * lado, k[1], k[2], 0, -14 * lado, rgb(150, 226, 255), { mat = "Vidro", transp = 0.25, papel = "destaque" })
		if i == 3 or i == 2 then
			local l = k[2] * 0.62
			local ult = b.pecas[#b.pecas]
			b:add("Corpo", "Bloco", V(0.3, l * 0.5, l * 0.5), ult.cf, d.destaque, DESTAQUE_NEON)
		end
	end
	-- neve no lombo e na testa
	for _, n in { { 0.72, 0.65, 0.35, 0.95 }, { 0.8, 0.55, -0.35, 0.8 }, { 0.72, 0.55, 0.95, 0.75 } } do
		b:par("Corpo", "Elipse", V(n[4], n[4], 0.42), sup(c.corpo, V(n[1], n[2] + 0.25, n[3]), -0.06), BRANCO)
	end
	b:add("Cabeca", "Elipse", V(1.45, 0.5, 1.2), sup(c.cabeca, V(0, 1, 0.1), -0.02) * EM_PE, BRANCO)
	b:par("Cabeca", "Elipse", V(0.8, 0.42, 0.8), sup(c.cabeca, V(0.6, 1, 0.15), -0.04) * EM_PE, BRANCO)
	for _, zz in { -0.18, 0.28 } do
		b:par("Cauda3", "Bloco", V(0.24, 0.66, 0.24), CF(c.cauda[3].c + V(0.4, 0.2, zz)) * ang(0, 0, -55), d.destaque, { mat = "Vidro", transp = 0.1, papel = "destaque" })
	end
end

function ESPECIES.melraptor(b, d)
	local c = bipede(b, d, {
		corpo = V(2.2, 2.25, 2.45), cabeca = V(2.65, 2.35, 2.4), focinho = V(1.4, 0.95, 1.35), cauda = 1.05, caudaFina = 0.95, corPe = d.destaque,
	})
	-- faixas de abelha
	b:add("Corpo", "Elipse", V(2.3, 2.32, 0.42), c.corpo.c + V(0, 0.02, 0.42), d.destaque, DESTAQUE)
	b:add("Corpo", "Elipse", V(1.78, 1.76, 0.4), c.corpo.c + V(0, 0, 0.95), d.destaque, DESTAQUE)
	b:add("Cauda1", "Elipse", V(1.18, 1.1, 0.34), c.cauda[1].c + V(0, 0, 0.5), d.destaque, DESTAQUE)
	b:add("Cauda2", "Elipse", V(0.86, 0.8, 0.3), c.cauda[2].c + V(0, 0.05, 0.35), d.destaque, DESTAQUE)
	b:add("Cauda3", "Elipse", V(0.32, 0.3, 0.95), CF(c.cauda[3].c + V(0, 0.36, 0.65)) * ang(-28, 0, 0), d.destaque, DESTAQUE)
	-- gola fofinha
	b:add("Corpo", "Elipse", V(2.05, 0.75, 1.95), V(0, 2.72, -0.1), rgb(255, 250, 232))
	-- antenas
	local t = c.cabeca.c
	local cf, l = Modelador.entre(t + V(0.4, 1.0, -0.2), t + V(0.72, 1.85, -0.6))
	b:par("Cabeca", "Elipse", V(0.15, l + 0.2, 0.15), cf, d.destaque, DESTAQUE)
	b:par("Cabeca", "Bola", V(0.42, 0.42, 0.42), t + V(0.74, 1.95, -0.65), rgb(255, 226, 120), { mat = "Neon", papel = "destaque" })
	-- asinhas
	b:juntaPar("Asa", "Corpo", V(0.5, 2.45, 0.7))
	b:par("Asa", "Elipse", V(2.0, 0.12, 1.05), CF(1.45, 3.0, 1.0) * ang(0, -18, 32), rgb(232, 248, 255), { transp = 0.3 })
	b:par("Asa", "Elipse", V(1.4, 0.12, 0.75), CF(1.2, 2.45, 1.25) * ang(0, -28, 8), rgb(232, 248, 255), { transp = 0.3 })
	b.alturaCabeca = t.Y + 2.1
end

-- ===== LENDÁRIO =====

function ESPECIES.magmarex(b, d)
	local lava = d.destaque
	local c = bipede(b, d, {
		focinho = V(1.95, 1.15, 1.35), garras = lava, olho = { iris = rgb(255, 190, 40), palpebra = rgb(56, 38, 50), bochecha = lava },
		corMandibula = rgb(132, 90, 90), narina = rgb(255, 150, 60),
	})
	dentinhos(b, c.focinho, 0.42)
	-- espinhos em brasa, da testa à cauda
	local function brasa(e: E, dir: Vector3, t: number)
		ponta(b, e.junta, sup(e, dir, -0.14) * EM_PE, 0.85 * t, 0.85 * t, 0.26 * t, lava, DESTAQUE_NEON)
	end
	brasa(c.cabeca, V(0, 1, 0.15), 1.15)
	brasa(c.cabeca, V(0, 0.72, 1), 1.15)
	brasa(c.corpo, V(0, 0.6, 1), 1.15)
	brasa(c.cauda[1], V(0, 1, 0.25), 0.95)
	-- rachaduras: blocos finos rentes à pele, em Y
	local function racha(e: E, dir: Vector3, comp: number, giro: number)
		b:par(e.junta, "Bloco", V(0.15, comp, 0.12), sup(e, dir, -0.02) * ang(0, 0, giro), rgb(255, 170, 60), DESTAQUE_NEON)
	end
	racha(c.corpo, V(0.95, 0.4, 0.25), 0.72, 28)
	racha(c.corpo, V(0.95, 0.12, 0.42), 0.5, -38)
	racha(c.cabeca, V(0.95, 0.35, 0.4), 0.6, 30)
	racha(c.cabeca, V(0.9, 0.72, 0.42), 0.42, -34)
	-- chifres de pedra
	chifre(b, "Cabeca", c.cabeca.c + V(0.85, 0.8, 0.05), c.cabeca.c + V(1.28, 1.3, 0.05), c.cabeca.c + V(1.35, 1.8, -0.15), 0.52, rgb(56, 38, 50), true)
end

function ESPECIES.cristaltops(b, d)
	local c = quadrupede(b, d, { corPe = rgb(158, 112, 226), olho = { iris = rgb(170, 80, 220) }, garras = rgb(236, 214, 255) })
	local cab = c.cabeca
	-- gola de lascas em leque
	local cen = CF(0, cab.c.Y + 0.35, cab.c.Z + 0.7) * ang(14, 0, 0)
	b:add("Cabeca", "Elipse", V(2.95, 2.6, 0.55), cen, rgb(158, 112, 226))
	local vidro = { mat = "Vidro", transp = 0.15, papel = "destaque" } :: Modelador.Opcoes
	for i = 0, 2 do
		local cf = cen * ang(0, 0, -i * 41) * CF(0, 0.75, 0) * DE_FRENTE
		ponta(b, "Cabeca", cf, 2.05 - i * 0.28, 1.35 - i * 0.12, 0.34, rgb(222, 184, 255), vidro, i > 0)
		if i == 0 then
			ponta(b, "Cabeca", cf, 1.5 - i * 0.22, 0.62, 0.44, d.destaque, DESTAQUE_NEON, i > 0)
		end
	end
	-- chifres: base lisa + ponta Neon
	local y, z = cab.c.Y, cab.c.Z
	local cfa, la = Modelador.entre(V(0.6, y + 0.8, z - 0.55), V(0.78, y + 1.35, z - 0.92))
	b:par("Cabeca", "Elipse", V(0.52, la * 1.5, 0.52), cfa, rgb(240, 222, 255))
	b:par("Cabeca", "Elipse", V(0.36, 1.05, 0.36), cfa * CF(0, la * 0.95, 0), d.destaque, DESTAQUE)
	b:par("Cabeca", "Bola", V(0.24, 0.24, 0.24), cfa * CF(0, la * 0.95 + 0.46, 0), rgb(255, 214, 246), DESTAQUE_NEON)
	b:add("Cabeca", "Elipse", V(0.38, 0.7, 0.4), CF(c.focinho.c + V(0, 0.5, -0.3)) * ang(-26, 0, 0), d.destaque, DESTAQUE)
	-- cristais no lombo e na cauda
	ponta(b, "Corpo", CF(0, 2.6, 0.55) * ang(6, 45, 0), 1.35, 0.6, 0.6, d.destaque, DESTAQUE_NEON)
	ponta(b, "Cauda3", CF(c.cauda[3].c + V(0, 0.18, 0.35)) * ang(62, 0, 0) * ang(0, 45, 0), 0.95, 0.5, 0.5, d.destaque, DESTAQUE_NEON)
	b.alturaCabeca = cab.c.Y + 2.6
end

function ESPECIES.trovactilo(b, d)
	local c = voador(b, d, {
		bico = rgb(255, 214, 92), osso = d.base, asa1 = rgb(104, 122, 200), asa3 = rgb(134, 152, 226), asa2 = d.destaque,
		olho = { iris = rgb(255, 214, 60), palpebra = rgb(48, 58, 110) },
	})
	local t = c.cabeca.c
	-- crista-raio em ziguezague
	b:add("Cabeca", "Bloco", V(0.32, 1.15, 0.6), CF(t + V(0, 1.35, 0.15)) * ang(26, 0, 0), d.destaque, DESTAQUE_NEON)
	b:add("Cabeca", "Bloco", V(0.32, 0.46, 1.15), CF(t + V(0, 1.72, 0.72)) * ang(12, 0, 0), d.destaque, DESTAQUE_NEON)
	ponta(b, "Cabeca", CF(t + V(0, 1.6, 1.05)) * ang(32, 0, 0), 1.6, 0.62, 0.32, d.destaque, DESTAQUE_NEON)
	-- raiozinhos nas têmporas
	ponta(b, "Cabeca", CF(t + V(0.95, 0.5, 0.45)) * ang(20, 0, -48) * DE_FRENTE, 0.95, 0.5, 0.26, d.destaque, DESTAQUE_NEON, true)
	-- nuvem no pescoço
	local nuvem = rgb(226, 232, 250)
	for i = 0, 3 do
		local a = rad(22 + i * 45)
		b:par("Corpo", "Elipse", V(1.05, 0.85, 1.05), V(math.sin(a) * 0.82, 2.28, 0.05 - math.cos(a) * 0.82), nuvem)
	end
	b.alturaCabeca = t.Y + 2.7
end

-- ===== MÍTICO =====

function ESPECIES.galaxauro(b, d)
	local c = pescoco(b, d, d.destaque)
	b:add("Cabeca", "Elipse", V(1.05, 2.5, 1.1), CF(0, 3.4, -1.22) * ang(12, 0, 0), d.barriga, BARRIGA)
	b:par("Cabeca", "Elipse", V(0.34, 0.5, 0.34), CF(c.cabeca.c + V(0.4, 1.02, -0.1)) * ang(0, 0, -12), d.destaque, DESTAQUE)
	b:par("Cabeca", "Bola", V(0.3, 0.3, 0.3), c.cabeca.c + V(0.45, 1.3, -0.1), rgb(255, 236, 170), { mat = "Neon", papel = "destaque" })
	local o = { mat = "Neon", papel = "destaque" } :: Modelador.Opcoes
	pintas(b, c.corpo, { V(0.7, 0.7, 0.5), V(0.98, 0.3, -0.15) }, 0.34, rgb(255, 236, 170), true, o)
	pintas(b, c.corpo, { V(0.45, 0.95, 0.1), V(0.9, 0.35, 0.7) }, 0.26, rgb(255, 160, 226), true, o)
	pintas(b, c.cabeca, { V(0.62, 0.85, -0.45), V(0.95, 0.45, 0.35) }, 0.24, rgb(255, 236, 170), true, o)
	-- cinturão nebuloso no corpo
	pintas(b, c.corpo, { V(0.85, 0.5, 0.15), V(0.6, 0.6, 0.95) }, 0.85, rgb(122, 88, 206), true)
	b:add("Cauda3", "Bola", V(0.5, 0.5, 0.5), c.cauda[3].c + V(0, 0.28, 0.55), rgb(255, 236, 170), o)
	b:add("Cauda1", "Bola", V(0.26, 0.26, 0.26), sup(c.cauda[1], V(0.3, 1, 0), -0.06), rgb(255, 160, 226), o)
end

function ESPECIES.assombrauro(b, d)
	local c = bipede(b, d, {
		corpo = V(2.3, 2.3, 2.6), corpoPos = V(0, 2.15, 0.25), cabeca = V(2.6, 2.35, 2.35), cabecaPos = V(0, 3.75, -0.7),
		focinho = V(1.4, 0.95, 1.7), focinhoPos = V(0, 3.2, -1.85), pernas = false, cauda = 1.1,
		olho = { iris = rgb(40, 200, 150), bochecha = rgb(130, 235, 200) },
	})
	vela(b, c, d.destaque, rgb(170, 255, 226), DESTAQUE_NEON, 1.05, 0.35)
	-- saia de gomos: flutua 0,4 do chão de propósito
	for i = 0, 3 do
		local a = rad(45 + i * 90)
		b:add("Corpo", "Elipse", V(1.15, 1.6, 1.15), V(math.sin(a) * 0.66, 1.2, 0.25 + math.cos(a) * 0.72), d.base, BASE)
	end
	b:add("Corpo", "Elipse", V(0.9, 1.2, 0.9), V(0, 1.05, 0.25), d.barriga, BARRIGA)
	b.pecas[#b.pecas].tam = V(0.9, 1.25, 0.9)
	-- barra da saia verde-água e manchas mais fundas: dá volume ao corpo claro
	for i = 0, 3 do
		local a = rad(45 + i * 90)
		b:add("Corpo", "Elipse", V(1.22, 0.85, 1.22), V(math.sin(a) * 0.66, 0.83, 0.25 + math.cos(a) * 0.72), rgb(120, 226, 190), DESTAQUE)
	end
	pintas(b, c.corpo, { V(0.85, 0.5, 0.35), V(0.7, 0.75, -0.1) }, 0.6, rgb(136, 220, 196), true, DESTAQUE)
	-- chama de fogo-fátuo na testa: a cabeça sobe e se enrola para trás, com a ponta acesa
	local t = c.cabeca.c
	b:add("Cabeca", "Elipse", V(1.75, 1.3, 1.7), CF(t + V(0, 0.95, 0.2)) * ang(20, 0, 0), d.base, BASE)
	b:add("Cabeca", "Elipse", V(1.15, 1.2, 1.1), CF(t + V(0, 1.5, 0.5)) * ang(38, 0, 0), rgb(160, 236, 210), DESTAQUE)
	b:add("Cabeca", "Elipse", V(0.72, 1.0, 0.68), CF(t + V(0, 1.98, 0.92)) * ang(52, 0, 0), rgb(120, 232, 188), DESTAQUE)
	b:add("Cabeca", "Elipse", V(0.4, 0.75, 0.38), CF(t + V(0, 2.36, 1.24)) * ang(10, 0, 0), rgb(96, 236, 184), DESTAQUE)
	b:add("Cabeca", "Bola", V(0.34, 0.34, 0.34), t + V(0, 2.78, 1.24), rgb(190, 255, 232), DESTAQUE_NEON)
	-- ponta da cauda quase desfeita
	b:add("Cauda3", "Elipse", V(0.5, 0.45, 1.1), CF(c.cauda[3].c + V(0, 0.45, 0.6)) * ang(-48, 0, 0), rgb(210, 255, 240), { transp = 0.35 })
	b.alturaCabeca = t.Y + 2.75
end

-- ===== DIVINO =====

function ESPECIES.solarex(b, d)
	local c = bipede(b, d, { focinho = V(1.95, 1.15, 1.35), olho = { iris = rgb(230, 120, 30), bochecha = d.destaque }, garras = BRANCO })
	local cab = c.cabeca
	local cen = CF(0, cab.c.Y + 0.05, cab.c.Z + 0.5)
	-- disco solar atrás da cabeça
	b:add("Cabeca", "Cilindro", V(0.3, 3.5, 3.5), cen * CF(0, 0, 0.12) * ang(0, 90, 0), rgb(255, 188, 70), DESTAQUE_NEON)
	-- juba de 10 raios alternados
	for i = 0, 9 do
		local grande = i % 2 == 0
		local cf = cen * ang(0, 0, i * 36) * CF(0, 1.35, if grande then 0 else -0.06) * DE_FRENTE
		ponta(b, "Cabeca", cf, if grande then 1.55 else 1.1, if grande then 1.15 else 0.95, 0.2, if grande then rgb(255, 226, 120) else d.destaque, DESTAQUE_NEON)
	end
	-- solzinho no peito
	b:add("Corpo", "Cilindro", V(0.1, 0.62, 0.62), frente(c.barriga, 0, 0.22, 0) * ang(0, 90, 0), rgb(255, 190, 80), DESTAQUE)
	b:add("Cauda3", "Bola", V(0.75, 0.75, 0.75), c.cauda[3].c + V(0, 0.28, 0.55), rgb(255, 200, 90), DESTAQUE_NEON)
	b.alturaCabeca = cab.c.Y + 2.8
end

function ESPECIES.auroractilo(b, d)
	local c = voador(b, d, {
		bico = rgb(255, 240, 210), osso = rgb(255, 255, 250), asa1 = rgb(110, 236, 214), asa3 = rgb(176, 150, 255), asa2 = rgb(255, 160, 220),
		olho = { iris = rgb(140, 100, 235) }, asaEsc = 1.15,
	})
	local t = c.cabeca.c
	-- crista de cristal
	ponta(b, "Cabeca", CF(t + V(0, 0.85, 0.05)) * ang(12, 0, 0) * DE_FRENTE, 1.75, 0.75, 0.42, rgb(196, 172, 255), DESTAQUE_NEON)
	ponta(b, "Cabeca", CF(t + V(0.42, 0.75, 0.1)) * ang(12, 0, -26) * DE_FRENTE, 1.35, 0.6, 0.38, rgb(255, 160, 220), DESTAQUE_NEON, true)
	ponta(b, "Cabeca", CF(t + V(0.75, 0.5, 0.15)) * ang(12, 0, -52) * DE_FRENTE, 1.05, 0.5, 0.34, rgb(110, 236, 214), DESTAQUE_NEON, true)
	-- véu da cauda em três fitas
	b:add("Cauda1", "Elipse", V(0.55, 0.14, 2.2), CF(0, 1.55, 2.5) * ang(-16, 0, 0), rgb(176, 150, 255), { papel = "destaque" })
	b:par("Cauda1", "Elipse", V(0.5, 0.14, 2.0), CF(0.5, 1.42, 2.3) * ang(-12, 16, 0), rgb(110, 236, 214), { papel = "destaque" })
	b:par("Cauda1", "Elipse", V(0.42, 0.14, 1.6), CF(0.9, 1.3, 1.95) * ang(-8, 30, 0), rgb(255, 160, 220), { papel = "destaque" })
	-- gola de plumas
	for i = 0, 2 do
		local a = rad(28 + i * 56)
		b:par("Corpo", "Elipse", V(0.9, 0.62, 0.9), V(math.sin(a) * 0.76, 2.25, 0.08 - math.cos(a) * 0.76), rgb(255, 255, 250))
	end
	-- joia no peito
	b:add("Corpo", "Bloco", V(0.36, 0.36, 0.2), frente(c.barriga, 0, 0.12, 0) * ang(0, 0, 45), d.destaque, DESTAQUE_NEON)
	b.alturaCabeca = t.Y + 2.1
end

-- ===== SECRETO =====

function ESPECIES.buracorex(b, d)
	local laranja = d.destaque
	local c = bipede(b, d, {
		focinho = V(1.95, 1.15, 1.35), corpo = V(2.3, 2.4, 2.4), garras = laranja, corMandibula = d.barriga,
		olho = { neon = true, branco = rgb(255, 250, 240), bochecha = rgb(150, 90, 220) }, narina = laranja,
	})
	dentinhos(b, c.focinho, 0.42)
	-- pupilas em espiral de luz: anel escuro pequeno para o olhar não ficar vazio
	local s = frente(c.cabeca, c.cabeca.t.X * 0.27, 0.12)
	b:par("Cabeca", "Elipse", V(0.4, 0.5, 0.2), s * CF(-0.03, 0, -0.09), rgb(70, 30, 110), { papel = "olho" })
	b:par("Cabeca", "Bola", V(0.17, 0.17, 0.17), s * CF(0.07, 0.12, -0.18), BRANCO, { papel = "brilhoOlho" })
	-- disco de acreção: dois anéis de contas inclinados na cintura
	b:junta("Disco", "Corpo", V(0, 1.75, 0.2))
	local eixo = CF(0, 1.75, 0.2) * ang(-14, 0, 0)
	b:add("Disco", "Cilindro", V(0.1, 5.1, 5.1), eixo * ang(0, 0, 90), rgb(255, 150, 70), { mat = "Neon", papel = "destaque", transp = 0.35 })
	b:add("Disco", "Cilindro", V(0.16, 4.1, 4.1), eixo * ang(0, 0, 90), rgb(255, 214, 140), { mat = "Neon", papel = "destaque", transp = 0.1 })
	-- cristas de contorno laranja
	for _, k in { { "Cabeca", c.cabeca, V(0, 1, 0.2), 0.85 }, { "Cabeca", c.cabeca, V(0, 0.8, 1), 1.0 }, { "Corpo", c.corpo, V(0, 0.75, 1), 0.95 }, { "Cauda1", c.cauda[1], V(0, 1, 0.1), 0.8 }, { "Cauda2", c.cauda[2], V(0, 1, 0.1), 0.62 } } :: { { any } } do
		local t = k[4]
		ponta(b, k[1], sup(k[2], k[3], -0.12) * EM_PE, 0.85 * t, 0.85 * t, 0.24, laranja, DESTAQUE_NEON)
	end
	chifre(b, "Cabeca", c.cabeca.c + V(0.8, 0.85, 0.05), c.cabeca.c + V(1.35, 1.35, 0.1), c.cabeca.c + V(1.5, 2.0, -0.1), 0.56, rgb(104, 76, 160), true)
	-- estrelas
	pintas(b, c.cabeca, { V(0.95, 0.35, 0.3), V(0.5, 0.95, -0.35), V(0.75, 0.8, 0.5) }, 0.24, rgb(255, 240, 210), true, { mat = "Neon", papel = "fixo" })
	b.alturaCabeca = c.cabeca.c.Y + 2.1
end

function ESPECIES.primordio(b, d)
	local c = quadrupede(b, d, {
		corpo = V(2.6, 2.35, 3.3), corpoPos = V(0, 1.85, 0.5), corPe = rgb(226, 214, 250), olho = { iris = rgb(150, 90, 235) }, garras = rgb(255, 226, 150),
	})
	local cab = c.cabeca
	local n = 0
	local function m(): Modelador.Opcoes
		n += 1
		return { papel = "destaque", mat = "Neon", matiz = n }
	end
	local function cor(): Color3
		return Color3.fromHSV(((n + 1) * 0.08) % 1, 0.55, 1)
	end
	-- gola pérola + 5 pontas da coroa
	local cen = CF(0, cab.c.Y + 0.5, cab.c.Z + 0.72) * ang(16, 0, 0)
	b:add("Cabeca", "Elipse", V(3.5, 2.95, 0.6), cen, d.base, BASE)
	b:add("Cabeca", "Elipse", V(2.85, 2.35, 0.6), cen * CF(0, 0, -0.1), rgb(236, 222, 255))
	for i = 0, 2 do
		local cf = cen * ang(0, 0, -i * 36) * CF(0, 1.2 + i * 0.08, 0) * DE_FRENTE
		ponta(b, "Cabeca", cf, 1.25 - i * 0.12, 0.95, 0.3, cor(), m(), i > 0)
	end
	-- chifres dourados do Triquinho
	local y, z = cab.c.Y, cab.c.Z
	chifre(b, "Cabeca", V(0.62, y + 0.85, z - 0.55), V(0.78, y + 1.45, z - 0.95), V(0.82, y + 1.95, z - 1.45), 0.46, rgb(255, 214, 120), true)
	b:add("Cabeca", "Elipse", V(0.4, 0.66, 0.42), CF(c.focinho.c + V(0, 0.5, -0.3)) * ang(-26, 0, 0), rgb(255, 214, 120))
	-- placas do Plaquito
	for i, k in { { 0.35, 1.7 }, { 1.1, 2.0 }, { 1.85, 1.5 } } do
		local tom = cor()
		local o = m()
		o.mat = nil -- placa redonda e lisa, como a do Plaquito
		placa(b, c.corpo, if i % 2 == 0 then 0.2 else -0.2, k[1], k[2], k[2] * 0.8, if i % 2 == 0 then -12 else 12, tom, o)
	end
	-- asas abertas de anjo: a pena de cima é pérola, a de baixo entra no ciclo de cores
	b:juntaPar("Asa", "Corpo", V(0.9, 2.45, 0.35))
	b:par("Asa", "Elipse", V(3.3, 0.26, 1.35), CF(2.2, 3.4, 0.55) * ang(50, -10, 40), BRANCO, BASE)
	local pena = cor()
	b:par("Asa", "Elipse", V(2.7, 0.2, 1.2), CF(2.1, 2.72, 0.95) * ang(50, -16, 20), pena, { papel = "destaque", matiz = n + 1 })
	n += 1
	b:add("Cauda3", "Bola", V(0.6, 0.6, 0.6), c.cauda[3].c + V(0, 0.28, 0.55), cor(), m())
	b.alturaCabeca = cab.c.Y + 2.4
end

return ESPECIES
