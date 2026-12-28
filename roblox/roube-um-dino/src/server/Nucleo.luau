--!strict
-- MÁQUINA DE ESTADOS do jogo. Lua puro: sem Instance, sem yield, sem relógio próprio (testada em tests/).
--
-- Cada dino existe em UM lugar (self.dinos[uid]) e em UM estado:
--   esteira -> andando -> pedestal <-> carregado
-- Enquanto é carregado o dino continua sendo do dono (é salvo com ele) e reserva dois lugares: o do dono, para voltar,
-- e um do ladrão, para onde vai. Só `entregar` troca o dono. Como nada aqui dá yield, cada função é atômica:
-- de dois pedidos "simultâneos", o segundo já encontra o estado mudado e é recusado.
local ref = require(script.Parent.Compartilhado)
local Config, Economy, Catalogo = ref.Config, ref.Economy, ref.Catalogo

export type Estado = "esteira" | "andando" | "pedestal" | "carregado"
export type Dino = {
	uid: string,
	especie: string,
	mutacao: string?,
	estado: Estado,
	preco: number,
	dono: number?,
	slot: number?, -- lugar na base do dono
	t0: number, -- início do estado atual
	chegaEm: number, -- fim da caminhada
	partidaZ: number,
	ladrao: number?,
	slotLadrao: number?,
	acum: number,
	acumT0: number,
}
export type DinoSalvo = { u: string, e: string, m: string?, s: number, a: number? }
export type Dados = { v: number, dinheiro: number, renascimentos: number, dinos: { DinoSalvo }, indice: { [string]: boolean } }
export type Jogador = {
	id: number,
	base: number,
	dinheiro: number,
	renascimentos: number,
	indice: { [string]: boolean },
	slots: { [number]: string },
	carregando: string?,
	trancaAte: number,
	recargaAte: number,
	extras: { DinoSalvo }, -- espécie que não existe mais ou sem lugar: guardado intacto e salvo de volta
}
export type Ouvintes = {
	dino: (d: Dino) -> (),
	removido: (uid: string) -> (),
	jogador: (j: Jogador) -> (),
	importante: (id: number) -> (), -- pedir gravação cedo
}

local Nucleo = {}
Nucleo.__index = Nucleo

export type Nucleo = typeof(setmetatable(
	{} :: {
		dinos: { [string]: Dino },
		jogadores: { [number]: Jogador },
		ouvintes: Ouvintes,
		novoUid: () -> string,
	},
	Nucleo
))

local TETO = 1e15

function Nucleo.novo(ouvintes: Ouvintes, novoUid: () -> string): Nucleo
	return setmetatable({ dinos = {}, jogadores = {}, ouvintes = ouvintes, novoUid = novoUid } :: any, Nucleo) :: any
end

function Nucleo.dadosNovos(): Dados
	return { v = Config.VERSAO_DADOS, dinheiro = Config.DINHEIRO_INICIAL, renascimentos = 0, dinos = {}, indice = {} }
end

local function creditar(j: Jogador, valor: number)
	if Economy.finito(valor) then
		j.dinheiro = math.clamp(j.dinheiro + valor, 0, TETO)
	end
end

function Nucleo.slotLivre(self: Nucleo, j: Jogador): number?
	for i = 1, Economy.pedestais(j.renascimentos) do
		if j.slots[i] == nil then
			return i
		end
	end
	return nil
end

function Nucleo.renda(self: Nucleo, d: Dino): number
	local j = d.dono and self.jogadores[d.dono]
	return if j then Economy.renda(d.especie, d.mutacao, j.renascimentos) else 0
end

function Nucleo.acumulado(self: Nucleo, d: Dino, agora: number): number
	if d.estado ~= "pedestal" then
		return d.acum
	end
	return d.acum + self:renda(d) * math.max(0, agora - d.acumT0)
end

function Nucleo.rendaTotal(self: Nucleo, j: Jogador): number
	local total = 0
	for _, uid in j.slots do
		local d = self.dinos[uid]
		if d and d.dono == j.id and d.estado == "pedestal" then
			total += self:renda(d)
		end
	end
	return total
end

local function paraPedestal(d: Dino, agora: number)
	d.estado = "pedestal"
	d.t0 = agora
	d.acumT0 = agora
	d.ladrao = nil
	d.slotLadrao = nil
end

-- ===== entrada e saída =====

function Nucleo.entrar(self: Nucleo, id: number, base: number, dados: Dados, agora: number): Jogador
	assert(not self.jogadores[id], "jogador já está no núcleo")
	local j: Jogador = {
		id = id, base = base,
		dinheiro = if Economy.finito(dados.dinheiro) then math.clamp(dados.dinheiro, 0, TETO) else Config.DINHEIRO_INICIAL,
		renascimentos = if Economy.finito(dados.renascimentos)
			then math.clamp(math.floor(dados.renascimentos), 0, #Economy.RENASCIMENTOS)
			else 0,
		indice = {}, slots = {}, carregando = nil, trancaAte = agora + Config.BASE.TRANCA_AO_ENTRAR, recargaAte = 0, extras = {},
	}
	for especie in dados.indice or {} do
		j.indice[especie] = true
	end
	self.jogadores[id] = j
	local limite = Economy.pedestais(j.renascimentos)
	for _, s in dados.dinos or {} do
		local slot: number? = if type(s.s) == "number" and s.s % 1 == 0 and s.s >= 1 and s.s <= limite and not j.slots[s.s] then s.s else nil
		slot = slot or self:slotLivre(j)
		if slot and Catalogo.POR_ID[s.e] and not self.dinos[s.u] then
			local d: Dino = {
				uid = s.u, especie = s.e, mutacao = if s.m and Catalogo.MUTACAO_POR_ID[s.m] then s.m else nil,
				estado = "pedestal", preco = 0, dono = id, slot = slot, t0 = agora, chegaEm = 0, partidaZ = 0,
				acum = if Economy.finito(s.a) then math.max(0, s.a :: number) else 0, acumT0 = agora,
			}
			self.dinos[d.uid] = d
			j.slots[slot] = d.uid
			j.indice[d.especie] = true
			self.ouvintes.dino(d)
		else
			table.insert(j.extras, s)
		end
	end
	self.ouvintes.jogador(j)
	return j
end

function Nucleo.exportar(self: Nucleo, id: number, agora: number): Dados?
	local j = self.jogadores[id]
	if not j then
		return nil
	end
	local lista: { DinoSalvo } = {}
	for slot, uid in j.slots do
		local d = self.dinos[uid]
		-- `d.dono == id`: a vaga reservada por quem está roubando não conta
		if d and d.dono == id then
			table.insert(lista, { u = uid, e = d.especie, m = d.mutacao, s = slot, a = math.floor(self:acumulado(d, agora)) })
		end
	end
	table.sort(lista, function(a: DinoSalvo, b: DinoSalvo)
		return a.s < b.s
	end)
	for _, s in j.extras do
		table.insert(lista, s)
	end
	local indice = {}
	for k in j.indice do
		indice[k] = true
	end
	return { v = Config.VERSAO_DADOS, dinheiro = math.floor(j.dinheiro), renascimentos = j.renascimentos, dinos = lista, indice = indice }
end

-- Regra de saída: ladrão que sai perde o roubo (o dino volta ao dono); dono que sai durante um roubo leva o dino
-- com ele (volta aos dados do dono e some das mãos do ladrão). Nunca fica nos dois.
function Nucleo.sair(self: Nucleo, id: number, agora: number): (Dados?, { number })
	local j = self.jogadores[id]
	if not j then
		return nil, {}
	end
	local ladroes: { number } = {}
	if j.carregando then
		self:devolver(j.carregando, agora)
	end
	for _, uid in table.clone(j.slots) do
		local d = self.dinos[uid]
		if d and d.dono == id and d.estado == "carregado" then
			table.insert(ladroes, d.ladrao :: number)
			self:devolver(uid, agora)
		end
	end
	local dados = self:exportar(id, agora)
	for _, uid in table.clone(j.slots) do
		self.dinos[uid] = nil
		self.ouvintes.removido(uid)
	end
	self.jogadores[id] = nil
	return dados, ladroes
end

-- ===== esteira =====

function Nucleo.nascer(self: Nucleo, especie: string, mutacao: string?, preco: number, agora: number): Dino
	local d: Dino = {
		uid = self.novoUid(), especie = especie, mutacao = mutacao, estado = "esteira", preco = preco,
		t0 = agora, chegaEm = 0, partidaZ = 0, acum = 0, acumT0 = agora,
	}
	self.dinos[d.uid] = d
	self.ouvintes.dino(d)
	return d
end

-- `duracao(slot)` calcula a caminhada até o pedestal escolhido.
function Nucleo.comprar(self: Nucleo, id: number, uid: string, partidaZ: number, duracao: (slot: number) -> number, agora: number): (boolean, string?)
	local j, d = self.jogadores[id], self.dinos[uid]
	if not j or not d or d.estado ~= "esteira" then
		return false, "Alguém foi mais rápido!"
	end
	if j.carregando then
		return false, "Entregue o dino que você está carregando primeiro."
	end
	if j.dinheiro < d.preco then
		return false, "Dinheiro insuficiente."
	end
	local slot = self:slotLivre(j)
	if not slot then
		return false, "Sua base está cheia. Venda um dino ou renasça."
	end
	j.dinheiro -= d.preco
	j.slots[slot] = uid
	j.indice[d.especie] = true
	d.dono = id
	d.slot = slot
	d.estado = "andando"
	d.t0 = agora
	d.partidaZ = partidaZ
	d.chegaEm = agora + duracao(slot)
	self.ouvintes.dino(d)
	self.ouvintes.jogador(j)
	self.ouvintes.importante(id)
	return true, nil
end

function Nucleo.atualizar(self: Nucleo, agora: number, tempoEsteira: number)
	for uid, d in self.dinos do
		if d.estado == "esteira" and agora - d.t0 >= tempoEsteira then
			self.dinos[uid] = nil
			self.ouvintes.removido(uid)
		elseif d.estado == "andando" and agora >= d.chegaEm then
			paraPedestal(d, agora)
			self.ouvintes.dino(d)
			local j = self.jogadores[d.dono :: number]
			if j then
				self.ouvintes.jogador(j)
			end
		end
	end
end

-- ===== roubo =====

function Nucleo.trancada(self: Nucleo, id: number, agora: number): boolean
	local j = self.jogadores[id]
	return j ~= nil and agora < j.trancaAte
end

function Nucleo.podeRoubar(self: Nucleo, id: number, uid: string, agora: number): (boolean, string?)
	local j, d = self.jogadores[id], self.dinos[uid]
	if not j or not d or d.estado ~= "pedestal" or not d.dono then
		return false, "Esse dino não está mais aqui."
	end
	if d.dono == id then
		return false, "Esse dino já é seu."
	end
	if j.carregando then
		return false, "Você já está carregando um dino."
	end
	if self:trancada(d.dono, agora) then
		return false, "A base está trancada."
	end
	if not self:slotLivre(j) then
		return false, "Sua base está cheia. Libere um pedestal antes de roubar."
	end
	return true, nil
end

function Nucleo.roubar(self: Nucleo, id: number, uid: string, agora: number): (boolean, string?)
	local ok, motivo = self:podeRoubar(id, uid, agora)
	if not ok then
		return false, motivo
	end
	local j, d = self.jogadores[id], self.dinos[uid]
	local dono = self.jogadores[d.dono :: number]
	-- o que já rendeu é do dono
	creditar(dono, self:acumulado(d, agora))
	d.acum = 0
	d.acumT0 = agora
	local slot = self:slotLivre(j) :: number
	j.slots[slot] = uid
	j.carregando = uid
	d.estado = "carregado"
	d.t0 = agora
	d.ladrao = id
	d.slotLadrao = slot
	self.ouvintes.dino(d)
	self.ouvintes.jogador(dono)
	self.ouvintes.jogador(j)
	return true, nil
end

function Nucleo.devolver(self: Nucleo, uid: string, agora: number): boolean
	local d = self.dinos[uid]
	if not d or d.estado ~= "carregado" then
		return false
	end
	local ladrao = self.jogadores[d.ladrao :: number]
	if ladrao then
		ladrao.slots[d.slotLadrao :: number] = nil
		ladrao.carregando = nil
	end
	paraPedestal(d, agora)
	self.ouvintes.dino(d)
	if ladrao then
		self.ouvintes.jogador(ladrao)
	end
	local dono = self.jogadores[d.dono :: number]
	if dono then
		self.ouvintes.jogador(dono)
	end
	return true
end

-- Devolve o id do antigo dono.
function Nucleo.entregar(self: Nucleo, id: number, agora: number): number?
	local j = self.jogadores[id]
	local uid = j and j.carregando
	local d = uid and self.dinos[uid]
	if not j or not d or d.estado ~= "carregado" or d.ladrao ~= id then
		return nil
	end
	local antigo = d.dono :: number
	local dono = self.jogadores[antigo]
	if dono then
		dono.slots[d.slot :: number] = nil
	end
	d.dono = id
	d.slot = d.slotLadrao
	j.carregando = nil
	j.indice[d.especie] = true
	paraPedestal(d, agora)
	self.ouvintes.dino(d)
	self.ouvintes.jogador(j)
	-- primeiro quem perdeu, depois quem ganhou: se o servidor cair no meio, o erro não cria cópia
	if dono then
		self.ouvintes.jogador(dono)
		self.ouvintes.importante(antigo)
	end
	self.ouvintes.importante(id)
	return antigo
end

-- ===== base =====

function Nucleo.coletar(self: Nucleo, id: number, uid: string, agora: number): number
	local j, d = self.jogadores[id], self.dinos[uid]
	if not j or not d or d.dono ~= id or d.estado ~= "pedestal" then
		return 0
	end
	local valor = math.floor(self:acumulado(d, agora))
	if valor < 1 then
		return 0
	end
	creditar(j, valor)
	d.acum = 0
	d.acumT0 = agora
	self.ouvintes.dino(d)
	self.ouvintes.jogador(j)
	return valor
end

function Nucleo.vender(self: Nucleo, id: number, uid: string, agora: number): number?
	local j, d = self.jogadores[id], self.dinos[uid]
	if not j or not d or d.dono ~= id or d.estado ~= "pedestal" then
		return nil
	end
	local valor = Economy.venda(d.especie) + math.floor(self:acumulado(d, agora))
	creditar(j, valor)
	j.slots[d.slot :: number] = nil
	self.dinos[uid] = nil
	self.ouvintes.removido(uid)
	self.ouvintes.jogador(j)
	self.ouvintes.importante(id)
	return valor
end

function Nucleo.trancar(self: Nucleo, id: number, agora: number): boolean
	local j = self.jogadores[id]
	if not j or agora < j.trancaAte or agora < j.recargaAte then
		return false
	end
	j.trancaAte = agora + Economy.duracaoTranca(j.renascimentos)
	j.recargaAte = j.trancaAte + Config.BASE.TRANCA_RECARGA
	self.ouvintes.jogador(j)
	return true
end

function Nucleo.podeRenascer(self: Nucleo, id: number): (boolean, string?)
	local j = self.jogadores[id]
	if not j then
		return false, "Dados ainda carregando."
	end
	local req = Economy.proximoRenascimento(j.renascimentos)
	if not req then
		return false, "Você já chegou ao último renascimento!"
	end
	if j.carregando then
		return false, "Entregue ou solte o dino que está carregando."
	end
	if j.dinheiro < req.custo then
		return false, "Ainda falta dinheiro."
	end
	local tem = false
	for _, uid in j.slots do
		local d = self.dinos[uid]
		if d and d.estado == "carregado" then
			return false, "Estão roubando um dino seu! Resolva isso antes."
		end
		if d and Catalogo.POR_ID[d.especie].tier >= req.tier then
			tem = true
		end
	end
	if not tem then
		return false, "Falta um dino da raridade exigida."
	end
	return true, nil
end

function Nucleo.renascer(self: Nucleo, id: number, agora: number): (boolean, string?)
	local ok, motivo = self:podeRenascer(id)
	if not ok then
		return false, motivo
	end
	local j = self.jogadores[id]
	for slot, uid in table.clone(j.slots) do
		j.slots[slot] = nil
		self.dinos[uid] = nil
		self.ouvintes.removido(uid)
	end
	j.renascimentos += 1
	j.dinheiro = Config.DINHEIRO_INICIAL
	j.trancaAte = agora + Config.BASE.TRANCA_AO_ENTRAR
	j.recargaAte = 0
	self.ouvintes.jogador(j)
	self.ouvintes.importante(id)
	return true, nil
end

-- Evita beco sem saída: sem dino nenhum e sem dinheiro, o jogador volta a ter o mínimo.
function Nucleo.socorrer(self: Nucleo, id: number): boolean
	local j = self.jogadores[id]
	if not j or next(j.slots) ~= nil or j.dinheiro >= Config.SOCORRO then
		return false
	end
	j.dinheiro = Config.SOCORRO
	self.ouvintes.jogador(j)
	return true
end

-- Confere todas as invariantes; usada nos testes (e útil para depurar no Studio).
function Nucleo.verificar(self: Nucleo)
	local usos: { [string]: number } = {}
	for id, j in self.jogadores do
		assert(j.id == id, "id trocado")
		assert(Economy.finito(j.dinheiro) and j.dinheiro >= 0, "dinheiro inválido")
		for slot, uid in j.slots do
			local d = self.dinos[uid]
			assert(d, "vaga aponta para dino inexistente")
			assert(slot >= 1 and slot <= Economy.pedestais(j.renascimentos), "vaga fora do limite")
			assert((d.dono == id and d.slot == slot) or (d.ladrao == id and d.slotLadrao == slot), "vaga sem vínculo")
			usos[uid] = (usos[uid] or 0) + 1
		end
		if j.carregando then
			local d = self.dinos[j.carregando]
			assert(d and d.estado == "carregado" and d.ladrao == id, "carregando inconsistente")
		end
	end
	for uid, d in self.dinos do
		if d.estado == "esteira" then
			assert(d.dono == nil and usos[uid] == nil, "dino da esteira com dono")
		else
			local dono = self.jogadores[d.dono :: number]
			assert(dono and dono.slots[d.slot :: number] == uid, "dono sem a vaga do dino")
			assert(usos[uid] == (if d.estado == "carregado" then 2 else 1), "dino em número errado de vagas")
			assert((d.estado == "carregado") == (d.ladrao ~= nil), "ladrão fora de hora")
			if d.ladrao then
				assert(self.jogadores[d.ladrao].carregando == uid, "ladrão não sabe que carrega")
			end
		end
	end
end

return Nucleo
