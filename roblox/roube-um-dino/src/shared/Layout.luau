--!strict
-- Geometria do mapa, PURA: servidor (validação), cliente (visual) e testes usam as mesmas contas.
-- Referencial da base: origem no meio da borda da frente, +Z entra na base, -Z olha para a esteira.
local Layout = {}

local V = Vector3.new

Layout.ESTEIRA = { z0 = -132, z1 = 132, largura = 11, topo = 0.6 }
Layout.BASE = { largura = 76, fundo = 62, frenteX = 24, passo = 84 }
Layout.CHAO = V(270, 4, 340)

Layout.TERRACOS = { { z = 24.5, y = 1.5 }, { z = 41.5, y = 3 } }
Layout.RAMPA = 3
Layout.PEDESTAL = { lado = 8, alto = 0.8 }
Layout.PLACA = { dz = -6.2, largura = 5, fundo = 2.6 }
Layout.BOTAO = V(16, 0, 4.5)
Layout.NASCER = V(0, 0, 4)
Layout.BARREIRA_ALTURA = 16

local FILAS = { 16, 33, 50 }
local ORDEM = { 3, 4, 2, 5, 1, 6 } -- do centro para fora

function Layout.base(i: number): CFrame
	local direita = i > 3
	local n = if direita then i - 3 else i
	local z = (n - 2) * Layout.BASE.passo
	local x = Layout.BASE.frenteX
	if direita then
		return CFrame.new(x, 0, z) * CFrame.Angles(0, math.pi / 2, 0) -- -Z local aponta para -X
	end
	return CFrame.new(-x, 0, z) * CFrame.Angles(0, -math.pi / 2, 0)
end

-- Altura do piso da base em função da profundidade (com as rampas).
function Layout.piso(z: number): number
	local y = 0
	for _, t in Layout.TERRACOS do
		if z >= t.z then
			y = t.y
		elseif z > t.z - Layout.RAMPA then
			y += (t.y - y) * (z - (t.z - Layout.RAMPA)) / Layout.RAMPA
			break
		else
			break
		end
	end
	return y
end

function Layout.pedestal(slot: number): Vector3
	local fila = (slot - 1) // 6 + 1
	local col = ORDEM[(slot - 1) % 6 + 1]
	local z = FILAS[fila]
	return V((col - 3.5) * 12, Layout.piso(z) + Layout.PEDESTAL.alto, z)
end

function Layout.placa(slot: number): Vector3
	local p = Layout.pedestal(slot)
	local z = p.Z + Layout.PLACA.dz
	return V(p.X, Layout.piso(z), z)
end

function Layout.dentro(i: number, pos: Vector3, folga: number?): boolean
	local f = folga or 0
	local p = Layout.base(i):PointToObjectSpace(pos)
	return math.abs(p.X) <= Layout.BASE.largura / 2 + f and p.Z >= -f and p.Z <= Layout.BASE.fundo + f and p.Y > -6 and p.Y < 60
end

function Layout.fora(i: number): CFrame
	return Layout.base(i) * CFrame.new(0, 3.5, -7)
end

-- Posição de um dino na esteira. Devolve nil quando já saiu pelo fim.
function Layout.naEsteira(decorrido: number, velocidade: number): CFrame?
	local z = Layout.ESTEIRA.z0 + decorrido * velocidade
	if z > Layout.ESTEIRA.z1 then
		return nil
	end
	return CFrame.new(0, Layout.ESTEIRA.topo, z) * CFrame.Angles(0, math.pi, 0)
end

-- Caminho comprado -> pedestal, em coordenadas da base.
function Layout.rota(base: number, slot: number, partidaZ: number): { Vector3 }
	local cf = Layout.base(base)
	local inicio = cf:PointToObjectSpace(V(0, Layout.ESTEIRA.topo, partidaZ))
	local destino = Layout.pedestal(slot)
	local corredor = destino.X + 6
	return {
		inicio,
		V(math.clamp(inicio.X, corredor - 10, corredor + 10), 0, -9),
		V(corredor, 0, -2),
		V(corredor, Layout.piso(destino.Z), destino.Z),
		destino,
	}
end

function Layout.comprimento(rota: { Vector3 }): number
	local total = 0
	for i = 2, #rota do
		total += (V(rota[i].X, 0, rota[i].Z) - V(rota[i - 1].X, 0, rota[i - 1].Z)).Magnitude
	end
	return total
end

-- CFrame de mundo depois de andar `s` studs na rota.
function Layout.naRota(base: number, rota: { Vector3 }, s: number): CFrame
	local cf = Layout.base(base)
	for i = 2, #rota do
		local a, b = rota[i - 1], rota[i]
		local plano = V(b.X - a.X, 0, b.Z - a.Z)
		local l = plano.Magnitude
		if s <= l and l > 0.01 then
			local p = a + (b - a) * (s / l)
			local y = if i == #rota then p.Y else math.max(Layout.piso(p.Z), if i == 2 then a.Y * (1 - s / l) else 0)
			return cf * CFrame.new(p.X, y, p.Z) * CFrame.Angles(0, math.atan2(-plano.X, -plano.Z), 0)
		end
		s -= l
	end
	return cf * CFrame.new(rota[#rota])
end

return Layout
