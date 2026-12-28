--!strict
-- Gravação. Regras: UpdateAsync + trava de sessão; se o carregamento falhou, NUNCA gravar por cima.
local DataStoreService = game:GetService("DataStoreService")
local HttpService = game:GetService("HttpService")
local RunService = game:GetService("RunService")
local ref = require(script.Parent.Compartilhado)
local Config = ref.Config
local Nucleo = require(script.Parent.Nucleo)

local DataService = {}

type Trava = { id: string, t: number }
type Registro = { dados: Nucleo.Dados?, trava: Trava? }
export type Sessao = {
	id: number,
	persistente: boolean, -- false = só memória: nada será gravado
	perdida: boolean, -- outro servidor assumiu a trava
	ultimo: number,
	pedido: number?, -- ordem na fila de gravação antecipada
	gravando: boolean,
	liberada: boolean,
	encerrando: boolean, -- a gravação final já foi pedida
}
export type Resultado = "ok" | "memoria" | "travado"

local SERVIDOR = game.JobId .. HttpService:GenerateGUID(false)
local INTERVALO_MIN = 7 -- segundos entre gravações da mesma chave
local sessoes: { [number]: Sessao } = {}
local ordem = 0
local loja: DataStore? = nil

local function chave(id: number): string
	return "jogador_" .. id
end

local function abrir(): DataStore?
	if loja then
		return loja
	end
	-- Num place ainda não publicado, GetDataStore lança erro.
	local ok, r = pcall(function()
		return DataStoreService:GetDataStore(Config.NOME_DATASTORE)
	end)
	if ok then
		loja = r
		return r
	end
	return nil
end

local gravar: (s: Sessao, dados: Nucleo.Dados?, liberar: boolean) -> boolean

function DataService.carregar(id: number, aindaAqui: () -> boolean): (Resultado, Nucleo.Dados)
	local novos = Nucleo.dadosNovos()
	-- voltou rápido para o mesmo servidor: esperar a gravação de saída terminar antes de ler
	while sessoes[id] and aindaAqui() do
		task.wait(0.2)
	end
	local sessao: Sessao = { id = id, persistente = false, perdida = false, ultimo = os.clock(), pedido = nil, gravando = false, liberada = false, encerrando = false }
	sessoes[id] = sessao
	local ds = abrir()
	if not ds or id <= 0 then -- id <= 0: jogadores de teste do servidor local do Studio
		return "memoria", novos
	end

	local falhas, esperas = 0, 0
	while aindaAqui() do
		local travado = false
		local lido: Nucleo.Dados? = nil
		local ok, erro = pcall(function()
			(ds :: DataStore):UpdateAsync(chave(id), function(antigo: any)
				travado, lido = false, nil
				local reg: Registro = if type(antigo) == "table" then antigo else {}
				if reg.trava and reg.trava.id ~= SERVIDOR and os.time() - reg.trava.t < Config.SALVAR.TRAVA_EXPIRA then
					travado = true
					return nil :: any -- não grava nada
				end
				lido = reg.dados
				reg.trava = { id = SERVIDOR, t = os.time() }
				return reg
			end)
		end)
		if ok and not travado then
			sessao.persistente = true
			sessao.ultimo = os.clock()
			if not aindaAqui() then
				gravar(sessao, nil, true) -- saiu durante a leitura: só devolver a trava
				if sessoes[id] == sessao then
					sessoes[id] = nil
				end
				break
			end
			return "ok", lido or novos
		elseif ok then
			esperas += 1
			if esperas > 8 then
				return "travado", novos
			end
			task.wait(7)
		else
			falhas += 1
			warn(`[Dados] Falha ao carregar {id} ({falhas}): {erro}`)
			if falhas >= Config.SALVAR.TENTATIVAS or RunService:IsStudio() then
				return "memoria", novos
			end
			task.wait(2 ^ falhas)
		end
	end
	return "memoria", novos
end

-- dados = nil só devolve a trava, sem mexer no que está gravado.
function gravar(s: Sessao, dados: Nucleo.Dados?, liberar: boolean): boolean
	local ds = loja
	if not ds or not s.persistente or s.perdida then
		return false
	end
	while s.gravando do
		task.wait(0.1)
	end
	if s.liberada then
		return false -- a gravação final já aconteceu; uma atrasada não pode passar por cima
	end
	s.gravando = true
	s.pedido = nil
	local certo = false
	for tentativa = 1, Config.SALVAR.TENTATIVAS do
		local perdeu = false
		local ok, erro = pcall(function()
			ds:UpdateAsync(chave(s.id), function(antigo: any)
				perdeu = false
				local reg: Registro = if type(antigo) == "table" then antigo else {}
				if reg.trava and reg.trava.id ~= SERVIDOR then
					perdeu = true
					return nil :: any
				end
				return {
					dados = dados or reg.dados,
					trava = if liberar then nil else { id = SERVIDOR, t = os.time() },
				} :: any
			end)
		end)
		if ok then
			if perdeu then
				s.perdida = true
				warn(`[Dados] Outro servidor assumiu a sessão de {s.id}; nada foi gravado.`)
			else
				certo = true
			end
			break
		end
		warn(`[Dados] Falha ao salvar {s.id} (tentativa {tentativa}): {erro}`)
		task.wait(tentativa)
	end
	s.ultimo = os.clock()
	if liberar then
		s.liberada = true
	end
	s.gravando = false
	return certo
end

function DataService.soltarTrava(id: number)
	local s = sessoes[id]
	-- PlayerRemoving e BindToClose chamam a saída duas vezes: a segunda não pode soltar a trava antes da gravação final
	if s and not s.encerrando then
		gravar(s, nil, true)
		if sessoes[id] == s then
			sessoes[id] = nil
		end
	end
end

function DataService.encerrar(id: number, dados: Nucleo.Dados)
	local s = sessoes[id]
	if s then
		s.encerrando = true
		gravar(s, dados, true)
		if sessoes[id] == s then
			sessoes[id] = nil
		end
	end
end

function DataService.persistente(id: number): boolean
	local s = sessoes[id]
	return s ~= nil and s.persistente
end

function DataService.pendentes(): number
	local n = 0
	for _ in sessoes do
		n += 1
	end
	return n
end

-- Pede gravação cedo (compra, venda, roubo, renascimento). A fila respeita a ordem dos pedidos:
-- num roubo, quem perdeu é gravado antes de quem ganhou (por isso um pedido novo vai sempre para o fim).
function DataService.pedir(id: number)
	local s = sessoes[id]
	if s then
		ordem += 1
		s.pedido = ordem
	end
end

function DataService.iniciar(exportar: (id: number) -> Nucleo.Dados?, aoPerder: (id: number) -> ())
	task.spawn(function()
		while true do
			task.wait(1)
			local agora = os.clock()
			local escolhida: Sessao? = nil
			for _, s in sessoes do
				if s.persistente and not s.perdida and not s.gravando and not s.liberada then
					local furaFila = s.pedido and (not escolhida or not escolhida.pedido or s.pedido < (escolhida.pedido :: number))
					if furaFila or (not escolhida and agora - s.ultimo >= Config.SALVAR.AUTOSAVE) then
						escolhida = s
					end
				end
			end
			-- a primeira da fila segura as outras até poder gravar de novo a mesma chave
			if escolhida and agora - escolhida.ultimo >= INTERVALO_MIN then
				local s = escolhida
				local dados = exportar(s.id)
				if dados then
					gravar(s, dados, false)
					if s.perdida then
						aoPerder(s.id)
					end
				else
					s.pedido = nil
				end
			end
		end
	end)
end

return DataService
