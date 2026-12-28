--!nolint
-- Máquina de estados: compra, roubo, corridas, saídas e 60 mil ações aleatórias com invariantes conferidas a cada passo.
local A = require("./apoio")
local carregar = require("./carregador")
-- Compartilhado só redireciona para ReplicatedStorage.Shared, que o carregador resolve para src/shared
local N, E, C, Cat = carregar("server/Nucleo"), carregar("shared/Economy"), carregar("shared/Config"), carregar("shared/DinoCatalog")
local serie = 0
local function mundo()
	local log = { importante = {}, removido = {} }
	local n = N.novo({
		dino = function() end, jogador = function() end,
		removido = function(u) table.insert(log.removido, u) end,
		importante = function(id) table.insert(log.importante, id) end,
	}, function() serie += 1; return "u" .. serie end)
	return n, log
end
local function dur() return 5 end
local function rico(n, id, base, din)
	local d = N.dadosNovos(); d.dinheiro = din or 1e9
	return n:entrar(id, base, d, 0)
end
local function comDino(n, id, especie, t)
	local d = n:nascer(especie, nil, 0, t); assert(n:comprar(id, d.uid, 0, dur, t)); n:atualizar(t + 6, 60)
	return d
end

do -- compra dupla: só um leva
	local n = mundo(); local a, b = rico(n, 1, 1), rico(n, 2, 2)
	local d = n:nascer("rexito", nil, 25, 0)
	A.ok(n:comprar(1, d.uid, 0, dur, 1), "primeiro compra"); A.ok(not n:comprar(2, d.uid, 0, dur, 1), "segundo é recusado")
	A.igual(a.dinheiro, 1e9 - 25, "pagou uma vez"); A.igual(b.dinheiro, 1e9, "o outro não pagou"); A.igual(d.dono, 1, "dono")
	A.ok(not n:podeRoubar(2, d.uid, 100), "não rouba dino andando"); n:verificar()
	n:atualizar(3, 60); A.igual(d.estado, "andando", "ainda andando"); n:atualizar(6, 60); A.igual(d.estado, "pedestal", "chegou")
	A.igual(n:coletar(1, d.uid, 16), 10, "10 s x $1"); A.igual(n:coletar(1, d.uid, 16), 0, "não coleta duas vezes"); A.igual(n:coletar(2, d.uid, 30), 0, "outro não coleta")
end
do -- dinheiro curto, base cheia
	local n = mundo(); rico(n, 1, 1, 10)
	local d = n:nascer("rexito", nil, 25, 0); A.ok(not n:comprar(1, d.uid, 0, dur, 0), "sem dinheiro"); A.igual(d.estado, "esteira", "segue na esteira")
	rico(n, 2, 2); for _ = 1, 8 do comDino(n, 2, "rexito", 0) end
	A.ok(not n:comprar(2, d.uid, 0, dur, 0), "base cheia"); n:verificar()
end
do -- roubo
	local n, log = mundo(); local a, b, c = rico(n, 1, 1, 0), rico(n, 2, 2), rico(n, 3, 3)
	local d = comDino(n, 1, "rexito", 0)
	A.ok(not n:roubar(2, d.uid, 10), "tranca de entrada protege"); A.ok(not n:roubar(1, d.uid, 100), "não rouba o próprio")
	A.ok(n:roubar(2, d.uid, 100), "rouba"); A.ok(not n:roubar(3, d.uid, 100), "segundo ladrão recusado"); n:verificar()
	A.igual(a.dinheiro, 94, "acumulado vai para o dono"); A.igual(n:vender(1, d.uid, 101), nil, "dono não vende o que está sendo levado")
	A.igual(n:coletar(1, d.uid, 140), 0, "carregado não rende"); A.ok(not n:comprar(2, n:nascer("rexito", nil, 1, 100).uid, 0, dur, 100), "não compra carregando")
	A.ok(n:devolver(d.uid, 110), "derrubado"); A.igual(d.dono, 1, "volta ao dono"); A.ok(not n:devolver(d.uid, 110), "não devolve duas vezes"); A.igual(b.carregando, nil, "mãos livres"); n:verificar()
	A.igual(n:entregar(2, 111), nil, "não entrega o que não tem")
	A.ok(n:roubar(2, d.uid, 120), "rouba de novo"); log.importante = {}
	A.igual(n:entregar(2, 130), 1, "entrega"); A.igual(d.dono, 2, "novo dono"); A.igual(next(a.slots), nil, "vaga do antigo liberada"); n:verificar()
	A.igual(log.importante[1], 1, "quem perdeu grava primeiro"); A.igual(log.importante[2], 2, "depois quem ganhou")
	A.ok(b.indice.rexito, "entra no índice"); local _ = c
	A.ok(n:trancar(2, 131), "tranca"); A.ok(not n:trancar(2, 132), "já trancada"); A.ok(not n:roubar(3, d.uid, 150), "trancada")
	A.ok(not n:trancar(2, 131 + 60 + 19), "recarga"); A.ok(n:trancar(2, 131 + 81), "de novo depois da recarga")
end
do -- saídas no meio do roubo
	local n = mundo(); rico(n, 1, 1); rico(n, 2, 2)
	local d = comDino(n, 1, "rexito", 0); n:roubar(2, d.uid, 100)
	local dl = n:sair(2, 101); A.igual(#dl.dinos, 0, "ladrão que sai não salva o dino"); A.igual(d.estado, "pedestal", "voltou"); n:verificar()
	rico(n, 2, 2); A.ok(n:roubar(2, d.uid, 200), "rouba")
	A.igual(#n:exportar(1, 200).dinos, 1, "autosave do dono inclui o carregado"); A.igual(#n:exportar(2, 200).dinos, 0, "autosave do ladrão não")
	local dd, ladroes = n:sair(1, 201); A.igual(#dd.dinos, 1, "dono que sai leva o dino"); A.igual(ladroes[1], 2, "ladrão avisado")
	A.igual(n.dinos[d.uid], nil, "sumiu do servidor"); A.igual(n.jogadores[2].carregando, nil, "mãos vazias"); A.igual(next(n.jogadores[2].slots), nil, "reserva solta"); n:verificar()
	-- volta com os mesmos dados
	n:entrar(1, 3, dd, 300); A.igual(n.dinos[d.uid].especie, "rexito", "mesmo uid"); n:verificar()
	-- sair andando
	local e = n:nascer("triquinho", nil, 100, 300); n:comprar(1, e.uid, 0, dur, 300); A.igual(#n:sair(1, 301).dinos, 2, "dino pago e ainda andando é salvo")
	A.igual(n:sair(1, 302), nil, "sair duas vezes não faz nada")
end
do -- renascimento
	local n = mundo(); local a = rico(n, 1, 1, 1e7); rico(n, 2, 2)
	comDino(n, 1, "rexito", 0); A.ok(not n:renascer(1, 10), "falta raro")
	local r = comDino(n, 1, "pescocao", 10); n:roubar(2, r.uid, 100); A.ok(not n:renascer(1, 101), "não renasce com dino sendo levado (evita clonar)")
	n:devolver(r.uid, 102); A.ok(n:renascer(1, 103), "renasce"); A.igual(a.renascimentos, 1, "n=1"); A.igual(a.dinheiro, 100, "recomeça com 100"); A.igual(next(a.slots), nil, "sem dinos")
	A.ok(a.indice.pescocao, "índice fica"); A.ok(not n:renascer(1, 104), "não de novo"); n:verificar()
	a.dinheiro = 3; A.ok(n:socorrer(1), "socorro"); A.igual(a.dinheiro, 100, "mínimo"); A.ok(not n:socorrer(1), "só quando precisa")
end
do -- dados estragados não derrubam nem perdem coisas
	local n = mundo()
	local j = n:entrar(1, 1, { v = 1, dinheiro = 0 / 0, renascimentos = 99, indice = {}, dinos = {
		{ u = "a", e = "rexito", s = 1 }, { u = "b", e = "rexito", s = 1 }, { u = "c", e = "dino_removido", s = 2 }, { u = "d", e = "rexito", s = 400, a = 0 / 0 }, { u = "a", e = "rexito", s = 5 },
	} }, 0)
	A.igual(j.dinheiro, 100, "NaN vira inicial"); A.igual(j.renascimentos, 10, "limite"); n:verificar()
	A.igual(#n:exportar(1, 0).dinos, 5, "espécie desconhecida e uid repetido são preservados"); A.igual(#j.extras, 2, "2 guardados à parte")
end
do -- aleatório: 6 jogadores entrando, saindo, comprando, roubando, vendendo, renascendo
	local n = mundo(); local salvos, t = {}, 0
	local rng = 99; local function r(k) rng = (rng * 48271) % 2147483647; return rng % k + 1 end
	local acoes = {}
	for _ = 1, 60000 do
		t += r(20) / 10
		local id = r(6); local j = n.jogadores[id]
		local uids = {}; for u in n.dinos do table.insert(uids, u) end; table.sort(uids)
		local u = if #uids > 0 then uids[r(#uids)] else "nada"
		local a = r(12); acoes[a] = (acoes[a] or 0) + 1
		if not j then
			if r(4) == 1 then n:entrar(id, id, salvos[id] or N.dadosNovos(), t) end
		elseif a <= 2 then n:nascer(Cat.LISTA[r(24)].id, nil, r(50), t)
		elseif a <= 4 then n:comprar(id, u, 0, dur, t)
		elseif a <= 6 then n:roubar(id, u, t)
		elseif a == 7 then n:entregar(id, t)
		elseif a == 8 then if j.carregando then n:devolver(j.carregando, t) end
		elseif a == 9 then if r(4) == 1 then n:vender(id, u, t) else n:coletar(id, u, t) end
		elseif a == 10 then n:trancar(id, t); n:socorrer(id)
		elseif a == 11 then if r(20) == 1 then j.dinheiro += 1e6; n:renascer(id, t) end
		elseif r(15) == 1 then
			salvos[id] = n:sair(id, t)
		end
		n:atualizar(t, 60); n:verificar()
		-- nenhum uid em dois lugares: jogadores online + salvos de quem está fora
		if r(20) == 1 then
			local vistos = {}
			for i = 1, 6 do
				local dados = if n.jogadores[i] then n:exportar(i, t) else salvos[i]
				for _, s in (dados or { dinos = {} }).dinos do
					if vistos[s.u] then A.ok(false, "dino duplicado " .. s.u) end
					vistos[s.u] = true
				end
			end
		end
	end
	A.ok(true, "60 mil ações"); print("  60000 ações aleatórias sem quebrar invariantes")
end
A.fim("nucleo")
