--!nolint
local A = require("./apoio")
local carregar = require("./carregador")
local E, F = carregar("shared/Economy"), carregar("shared/Format")
local Cat, R, C = carregar("shared/DinoCatalog"), carregar("shared/Raridades"), carregar("shared/Config")

A.igual(#Cat.LISTA, 24, "24 dinos")
local soma = 0
for i, t in R do
	soma += t.peso
	A.ok(#Cat.POR_TIER[i] > 0, "tier com dino: " .. t.nome)
end
A.perto(soma, 100, "pesos somam 100")
local antes = nil
for _, d in Cat.LISTA do
	A.ok(d.renda > 0 and d.preco > 0, d.id .. " valores positivos")
	if antes then
		A.ok(d.preco > antes.preco and d.renda > antes.renda and d.tier >= antes.tier, d.id .. " mais caro que o anterior")
		A.ok(d.preco / d.renda >= antes.preco / antes.renda, d.id .. " payback não diminui")
	end
	A.ok(E.venda(d.id) < E.preco(d.id, "liquidacao"), d.id .. ": revender não dá lucro nem na liquidação")
	antes = d
end
A.perto(E.renda("rexito", nil, 0), 1, "renda base"); A.perto(E.renda("rexito", "arcoiris", 2), 12, "mutação x renascimento")
A.igual(E.renda("nao_existe", nil, 0), 0, "espécie desconhecida rende 0")
A.igual(E.pedestais(0), 8, "8 pedestais"); A.igual(E.pedestais(10), 18, "18 no fim"); A.igual(E.pedestais(99), 18, "teto")
A.igual(E.duracaoTranca(3), 90, "tranca cresce"); A.igual(#E.RENASCIMENTOS, 10, "10 renascimentos"); A.igual(E.proximoRenascimento(10), nil, "fim")
A.ok(not E.finito(0 / 0) and not E.finito(math.huge) and not E.finito("5"), "NaN, inf e texto recusados")

-- sorteio: distribuição de 400 mil amostras contra os pesos
local semente = 12345
local function rnd() semente = (semente * 48271) % 2147483647; return semente / 2147483647 end
local function amostrar(evento, n)
	local cont, mut = table.create(8, 0), 0
	for _ = 1, n do
		local id, m = E.sortear(evento, 0, rnd(), rnd(), rnd())
		cont[Cat.POR_ID[id].tier] += 1
		if m then mut += 1 end
	end
	return cont, mut
end
local N = 400000
local cont, mut = amostrar(nil, N)
for i, t in R do
	local esp = t.peso / 100 * N
	A.ok(math.abs(cont[i] - esp) < 5 * math.sqrt(esp) + 5, `frequência {t.nome}: {cont[i]} ~ {esp}`)
end
A.ok(math.abs(mut / N - 0.058) < 0.002, "mutações ~5,8%")
local c2 = amostrar("meteoros", N); A.ok(c2[5] > cont[5] * 2.5, "meteoros aumentam lendários")
local _, m2 = amostrar("dourada", N); A.ok(m2 > mut * 5.5, "febre dourada aumenta mutações")
A.igual(Cat.POR_ID[(E.sortear(nil, 15 * 60, 0, 0, 0.99))].tier, 6, "garantia de mítico")
A.igual(Cat.POR_ID[(E.sortear(nil, 15 * 60, 0.99999, 0, 0.99))].tier, 8, "garantia não rebaixa secreto")
E.escolher({ 1, 1 }, 1); A.igual(E.escolher({ 1, 1 }, 0.9999999), 2, "borda do sorteio")

A.igual(F.numero(950), "950", "950"); A.igual(F.numero(1234), "1,2 mil", "1,2 mil"); A.igual(F.numero(3400000), "3,4 M", "3,4 M")
A.igual(F.numero(5e9), "5 B", "5 B"); A.igual(F.numero(999999), "999 mil", "não arredonda para cima"); A.igual(F.numero(1e3), "1 mil", "1 mil")
A.igual(F.numero(0 / 0), "0", "NaN"); A.igual(F.tempo(75), "1:15", "tempo")

-- VFX: nenhuma coluna diminui, e cada tier ganha algo em relação ao anterior
local function resumo(v)
	return { v.brilhoRate + v.subidaRate, v.brilhoPico, #v.aneis, v.orbitais, v.luz, v.luzAlcance, v.contorno, v.preenchimento, v.coluna, v.disco, v.trail,
		if v.aureola then 1 else 0, if v.matiz then 1 else 0, if v.onda then 1 else 0 }
end
for i = 2, 8 do
	local a, b = resumo(R[i - 1].vfx), resumo(R[i].vfx)
	local cresceu = 0
	for k = 1, #a do
		A.ok(b[k] >= a[k], `VFX tier {i} coluna {k} não diminui`)
		if b[k] > a[k] then cresceu += 1 end
	end
	A.ok(cresceu >= 2, `VFX tier {i} cresce em pelo menos 2 aspectos ({cresceu})`)
end
for _, x in resumo(R[1].vfx) do A.igual(x, 0, "comum sem aura") end

-- Ritmo: simulação de um jogador atento até poder renascer. Compra o que tem melhor retorno e cabe no bolso;
-- com a base cheia, vende o pior. Faz uma compra a cada 12 s no máximo e só junta o dinheiro das placas a cada 30 s.
-- Não modela roubo.
local function simular(sem)
	semente = sem
	local din, t, meus, esteira, semMitico, acum, livre = C.DINHEIRO_INICIAL, 0, {}, {}, 0, 0, 0
	while t < 4 * 3600 do
		if t % 3 == 0 then
			local id, m = E.sortear(nil, semMitico, rnd(), rnd(), rnd())
			semMitico = if Cat.POR_ID[id].tier >= 6 then 0 else semMitico + 3
			table.insert(esteira, { id = id, m = m, t = t })
		end
		if #esteira > 0 and t - esteira[1].t > 45 then table.remove(esteira, 1) end
		local renda, temRaro = 0, false
		for _, d in meus do renda += d.r; temRaro = temRaro or Cat.POR_ID[d.id].tier >= 3 end
		acum += renda
		if t % 30 == 0 then din += acum; acum = 0 end
		if din >= E.RENASCIMENTOS[1].custo and temRaro then return t end
		for i, d in esteira do
			local dino = Cat.POR_ID[d.id]
			local r = E.renda(d.id, d.m, 0)
			if t >= livre and dino.preco <= din and (r >= renda * 0.06) then
				if #meus >= 8 then
					table.sort(meus, function(a, b) return a.r < b.r end)
					if meus[1].r >= r then continue end
					din += E.venda(meus[1].id); table.remove(meus, 1)
				end
				din -= dino.preco; table.insert(meus, { id = d.id, r = r }); table.remove(esteira, i)
				livre = t + 12
				break
			end
		end
		t += 1
	end
	return t
end
local tempos = {}
for s = 1, 60 do tempos[s] = simular(s * 7919) / 60 end
table.sort(tempos)
print(string.format("  ritmo até o renascimento 1 (60 simulações): mediana %.0f min, 10%%–90%% %.0f–%.0f min", tempos[30], tempos[6], tempos[54]))
A.ok(tempos[30] > 10 and tempos[30] < 45, "mediana do 1º renascimento entre 10 e 45 min")
do
	local F = carregar and carregar("shared/Format") or require("./carregador")("shared/Format")
	A.igual(F.renda(1.5), "$1,5/s", "renda com fração"); A.igual(F.renda(3), "$3/s", "renda inteira"); A.igual(F.renda(1500), "$1,5 mil/s", "renda grande")
	A.igual(F.maiusculas("Lendário Mítico Épico Arco-íris ção"), "LENDÁRIO MÍTICO ÉPICO ARCO-ÍRIS ÇÃO", "maiúsculas com acento")
end
A.fim("economia")
