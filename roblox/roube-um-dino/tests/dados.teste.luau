--!nolint
-- DataService contra um DataStore falso com tempo virtual: trava de sessão, falhas e ordem de gravação.
local A = require("./apoio")
local C = require("./carregador")
local relogio, banco, falhar, gravacoes
local espera = {} -- threads dormindo
local function rodar(ate)
	while true do
		local k = nil
		for i, e in espera do if e.t <= ate and (not k or e.t < espera[k].t) then k = i end end
		if not k then break end
		local e = table.remove(espera, k); relogio = math.max(relogio, e.t)
		local ok, erro = coroutine.resume(e.co); if not ok then error(erro) end
	end
	relogio = ate
end
local function dormir(s) table.insert(espera, { t = relogio + (s or 0.03), co = coroutine.running() }); coroutine.yield() end
local function novoServidor(nome)
	local loja = { UpdateAsync = function(_, chave, f)
		dormir(0.2)
		if falhar then error("DataStore fora do ar") end
		local serde = require("@lune/serde")
		local atual = banco[chave] and serde.decode("json", banco[chave])
		local r = f(atual)
		if r ~= nil then banco[chave] = serde.encode("json", r); table.insert(gravacoes, nome .. ":" .. chave) end
		return r
	end }
	local carregar = C.novo({
		globais = {
			task = { wait = dormir, spawn = function(f, ...) local co = coroutine.create(f); local ok, e = coroutine.resume(co, ...); if not ok then error(e) end end },
			os = { clock = function() return relogio end, time = function() return math.floor(1e9 + relogio) end },
		},
		servicos = {
			DataStoreService = { GetDataStore = function() return loja end },
			HttpService = { GenerateGUID = function() return nome end },
			RunService = { IsStudio = function() return false end },
		},
	})
	return carregar("server/DataService"), carregar("server/Nucleo")
end
local function reiniciar() relogio, banco, falhar, gravacoes, espera = 0, {}, false, {}, {} end
local function sempre() return true end
local function fazer(f) local co = coroutine.create(f); local ok, e = coroutine.resume(co); if not ok then error(e) end end
local function ler(id) local s = banco["jogador_" .. id]; return s and require("@lune/serde").decode("json", s) end

do -- ida e volta
	reiniciar(); local S = novoServidor("A"); local r, d
	fazer(function() r, d = S.carregar(7, sempre) end); rodar(5)
	A.igual(r, "ok", "carrega"); A.igual(d.dinheiro, 100, "novo"); A.ok(ler(7).trava ~= nil, "trava criada")
	d.dinheiro = 555; fazer(function() S.encerrar(7, d) end); rodar(10)
	A.igual(ler(7).dados.dinheiro, 555, "salvo"); A.igual(ler(7).trava, nil, "trava devolvida"); A.igual(S.pendentes(), 0, "nada pendente")
end
do -- trava de outro servidor
	reiniciar(); local S1 = novoServidor("A"); local S2 = novoServidor("B"); local d1, r2, d2
	fazer(function() _, d1 = S1.carregar(7, sempre) end); rodar(2)
	fazer(function() r2, d2 = S2.carregar(7, sempre) end); rodar(10); A.igual(r2, nil, "B espera")
	d1.dinheiro = 777; fazer(function() S1.encerrar(7, d1) end); rodar(30)
	A.igual(r2, "ok", "B entra quando A solta"); A.igual(d2.dinheiro, 777, "B lê o último valor")
	-- A travado para sempre: B desiste
	reiniciar(); S1 = novoServidor("A"); S2 = novoServidor("B"); r2 = nil
	fazer(function() S1.carregar(7, sempre) end); rodar(2); fazer(function() r2 = S2.carregar(7, sempre) end); rodar(100); A.igual(r2, "travado", "B desiste (e o jogador é avisado)")
	rodar(400); fazer(function() r2 = S2.carregar(8, sempre) end); fazer(function() S2.soltarTrava(7) end)
	-- trava velha expira
	fazer(function() r2 = S2.carregar(7, sempre) end); rodar(420); A.igual(r2, "ok", "trava abandonada expira")
	local antes = banco.jogador_7; fazer(function() S1.encerrar(7, { v = 1, dinheiro = 1, renascimentos = 0, dinos = {}, indice = {} }) end); rodar(430)
	A.igual(banco.jogador_7, antes, "servidor velho não grava por cima do novo")
end
do -- falha ao carregar nunca apaga
	reiniciar(); banco.jogador_7 = '{"dados":{"v":1,"dinheiro":9999,"renascimentos":2,"dinos":[],"indice":{}}}'
	local S = novoServidor("A"); falhar = true; local r, d
	fazer(function() r, d = S.carregar(7, sempre) end); rodar(60); A.igual(r, "memoria", "joga em memória"); falhar = false
	fazer(function() S.encerrar(7, d) end); rodar(70); A.igual(ler(7).dados.dinheiro, 9999, "dado antigo intacto"); A.igual(#gravacoes, 0, "nenhuma gravação")
end
do -- saiu durante o carregamento: a trava não fica presa
	reiniciar(); local S = novoServidor("A"); local aqui = true
	fazer(function() S.carregar(7, function() return aqui end) end); aqui = false; fazer(function() S.soltarTrava(7) end); rodar(20)
	A.igual(ler(7).trava, nil, "trava solta"); A.igual(S.pendentes(), 0, "sessão limpa")
end
do -- volta rápido ao mesmo servidor
	reiniciar(); local S = novoServidor("A"); local d, d2
	fazer(function() _, d = S.carregar(7, sempre) end); rodar(2); d.dinheiro = 321
	fazer(function() S.encerrar(7, d) end); fazer(function() _, d2 = S.carregar(7, sempre) end); rodar(20); A.igual(d2.dinheiro, 321, "espera a gravação de saída")
end
do -- PlayerRemoving e BindToClose juntos, no servidor fechando: a segunda saída não solta a trava antes da gravação
	reiniciar(); local S = novoServidor("A"); local d
	fazer(function() _, d = S.carregar(7, sempre) end); rodar(2); d.dinheiro = 4242
	fazer(function() S.encerrar(7, d) end); fazer(function() S.soltarTrava(7) end); A.igual(S.pendentes(), 1, "BindToClose ainda espera a gravação"); rodar(20)
	A.igual(ler(7).dados.dinheiro, 4242, "saída dupla salva"); A.igual(ler(7).trava, nil, "e solta a trava"); A.igual(S.pendentes(), 0, "nada pendente")
end
do -- ordem no roubo e autosave
	reiniciar(); local S, N = novoServidor("A"); local dados = {}
	for id = 1, 2 do fazer(function() _, dados[id] = S.carregar(id, sempre) end) end; rodar(10); gravacoes = {}
	S.iniciar(function(id) return dados[id] end, function() end)
	S.pedir(2); S.pedir(1); S.pedir(2); rodar(30)
	A.igual(gravacoes[1], "A:jogador_1", "quem perdeu primeiro"); A.igual(gravacoes[2], "A:jogador_2", "quem ganhou depois"); A.igual(#gravacoes, 2, "sem gravação repetida")
	rodar(230); A.ok(#gravacoes >= 6, "autosave a cada 90 s"); local _ = N
end
A.fim("dados")
