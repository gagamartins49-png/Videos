--!strict
-- Esteira: sorteio, anúncio dos raros e compra.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)
local Catalogo = require(Shared.DinoCatalog)
local Economy = require(Shared.Economy)
local Format = require(Shared.Format)
local Layout = require(Shared.Layout)
local Raridades = require(Shared.Raridades)
local Jogo = require(script.Parent.Jogo)
local EventService = require(script.Parent.EventService)

local ConveyorService = {}
local sorte = Random.new()
local TEMPO = (Layout.ESTEIRA.z1 - Layout.ESTEIRA.z0) / Config.ESTEIRA.VELOCIDADE

local function comprar(p: Player, uid: any)
	if not Jogo.permitido(p, "Comprar", 6, 3) then
		return
	end
	local d = Jogo.dinoValido(uid)
	local raiz = Jogo.raiz(p)
	local j = Jogo.jogador(p)
	if not raiz or not j then
		return
	end
	if not d or d.estado ~= "esteira" then
		Jogo.avisar(p, "erro", "Alguém foi mais rápido!")
		return
	end
	local agora = Jogo.agora()
	local cf = Layout.naEsteira(agora - d.t0, Config.ESTEIRA.VELOCIDADE)
	if not cf or not Jogo.perto(raiz.Position, cf.Position, Config.COMPRA.DISTANCIA) then
		return
	end
	local z = cf.Position.Z
	local ok, motivo = Jogo.nucleo:comprar(p.UserId, d.uid, z, function(slot)
		return Layout.comprimento(Layout.rota(j.base, slot, z)) / Config.COMPRA.VELOCIDADE_CAMINHADA
	end, agora)
	if ok then
		Jogo.avisar(p, "compra", `{Catalogo.POR_ID[d.especie].nome} está indo para a sua base!`, d.uid)
	else
		Jogo.avisar(p, "erro", motivo or "Não deu para comprar.")
	end
end

-- Esteira vazia: quem abre o servidor esperaria 30 s pelo primeiro dino. Preenche como se ela já estivesse rodando,
-- só com raridades baixas (nada de Secreto de graça) e alternando com um que o dinheiro inicial paga.
local function preencher(agora: number)
	for i = Config.ESTEIRA.PREENCHER, 1, -1 do
		local especie = if i % 2 == 0
			then Catalogo.POR_TIER[1][sorte:NextInteger(1, 2)].id
			else Catalogo.LISTA[sorte:NextInteger(1, #Catalogo.POR_TIER[1] + #Catalogo.POR_TIER[2])].id
		Jogo.nucleo:nascer(especie, nil, Economy.preco(especie, EventService.atual()), agora - i * Config.ESTEIRA.INTERVALO)
	end
end

function ConveyorService.iniciar()
	(Jogo.remotos:WaitForChild("Comprar") :: RemoteEvent).OnServerEvent:Connect(comprar)
	task.spawn(function()
		local ultimoMitico = Jogo.agora()
		local proximo = Jogo.agora()
		local comGente = false
		while true do
			local agora = Jogo.agora()
			local certo, erro = pcall(Jogo.nucleo.atualizar, Jogo.nucleo, agora, TEMPO)
			if not certo then
				warn("[Esteira] " .. tostring(erro))
			end
			local antes = comGente
			comGente = #Players:GetPlayers() > 0
			if comGente and not antes and next(Jogo.nucleo.dinos) == nil then
				preencher(agora)
				proximo = agora
			end
			if agora >= proximo then
				-- sem acumular atraso: se o servidor travou, não despeja vários de uma vez
				proximo = math.max(proximo + Config.ESTEIRA.INTERVALO, agora)
				if comGente then
					local evento = EventService.atual()
					local especie, mutacao = Economy.sortear(evento, agora - ultimoMitico, sorte:NextNumber(), sorte:NextNumber(), sorte:NextNumber())
					local dino = Catalogo.POR_ID[especie]
					if dino.tier >= 6 then
						ultimoMitico = agora
					end
					Jogo.nucleo:nascer(especie, mutacao, Economy.preco(especie, evento), agora)
					if dino.tier >= 5 then
						local texto = `{Format.maiusculas(Raridades[dino.tier].nome)}: {dino.nome} apareceu na esteira!`
						Jogo.avisar(nil, "raro", texto, dino.tier)
					end
				end
			end
			task.wait(0.1)
		end
	end)
end

return ConveyorService
