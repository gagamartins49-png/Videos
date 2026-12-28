--!strict
-- Roubo, venda e velocidade do personagem. O cliente só pede; quem decide é o Nucleo.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)
local Catalogo = require(Shared.DinoCatalog)
local Format = require(Shared.Format)
local Layout = require(Shared.Layout)
local Jogo = require(script.Parent.Jogo)
local Nucleo = require(script.Parent.Nucleo)

local StealService = {}

type Tentativa = { uid: string, t: number }
-- minimo: instante mais cedo aceitável para a entrega (contra teleporte); limite: quando o dino volta sozinho
type Fuga = { minimo: number, limite: number }
local tentativas: { [Player]: Tentativa } = {}
local fugas: { [Player]: Fuga } = {}
local tontoAte: { [Player]: number } = {}

local function posicaoPedestal(d: Nucleo.Dino): Vector3?
	local j = d.dono and Jogo.nucleo.jogadores[d.dono]
	if not j or not d.slot then
		return nil
	end
	return Layout.base(j.base) * Layout.pedestal(d.slot)
end

function StealService.tonto(p: Player): boolean
	return (tontoAte[p] or 0) > os.clock()
end

function StealService.atualizarVelocidade(p: Player)
	local _, hum = Jogo.raiz(p)
	if not hum then
		return
	end
	local j = Jogo.jogador(p)
	hum.UseJumpPower = false
	if StealService.tonto(p) then
		hum.WalkSpeed = 0
		hum.JumpHeight = 0
	else
		local levando = j ~= nil and j.carregando ~= nil
		hum.WalkSpeed = if levando then Config.ROUBO.VELOCIDADE_CARREGANDO else Config.ROUBO.VELOCIDADE_NORMAL
		hum.JumpHeight = 7.2
	end
end

function StealService.atordoar(p: Player, segundos: number)
	tontoAte[p] = os.clock() + segundos
	StealService.atualizarVelocidade(p)
	task.delay(segundos + 0.05, function()
		if p.Parent == Players then
			StealService.atualizarVelocidade(p)
		end
	end)
end

-- Tira o dino das mãos de `p`; ele volta ao pedestal do dono. Devolve o dono (se ainda estiver no jogo).
function StealService.derrubar(p: Player, aviso: string): Player?
	tentativas[p] = nil
	fugas[p] = nil
	local j = Jogo.jogador(p)
	local uid = j and j.carregando
	local d = uid and Jogo.nucleo.dinos[uid]
	if not d then
		return nil
	end
	local dono = Players:GetPlayerByUserId(d.dono :: number)
	if Jogo.nucleo:devolver(d.uid, Jogo.agora()) then
		StealService.atualizarVelocidade(p)
		Jogo.avisar(p, "perigo", aviso)
		if dono then
			Jogo.avisar(dono, "ok", `{Catalogo.POR_ID[d.especie].nome} voltou para a sua base!`)
		end
	end
	return dono
end

function StealService.esquecer(p: Player)
	tentativas[p] = nil
	fugas[p] = nil
	tontoAte[p] = nil
end

local function inicio(p: Player, uid: any)
	if not Jogo.permitido(p, "RouboInicio", 5, 2) then
		return
	end
	tentativas[p] = nil
	local d = Jogo.dinoValido(uid)
	local raiz = Jogo.raiz(p)
	if not d or not raiz or StealService.tonto(p) then
		return
	end
	local pos = posicaoPedestal(d)
	if not pos or not Jogo.perto(raiz.Position, pos, Config.ROUBO.DISTANCIA) then
		return
	end
	local ok, motivo = Jogo.nucleo:podeRoubar(p.UserId, d.uid, Jogo.agora())
	if ok then
		tentativas[p] = { uid = d.uid, t = os.clock() }
	else
		Jogo.avisar(p, "erro", motivo or "Não deu para roubar.")
	end
end

local function fim(p: Player, uid: any)
	if not Jogo.permitido(p, "RouboFim", 5, 2) then
		return
	end
	local tent = tentativas[p]
	tentativas[p] = nil
	local d = Jogo.dinoValido(uid)
	local raiz = Jogo.raiz(p)
	if not d or not raiz or StealService.tonto(p) then
		return
	end
	-- precisa ter segurado o botão de verdade (folga de 0,35 s para o atraso da rede)
	if not tent then
		return -- `inicio` já explicou por que não dá
	end
	if tent.uid ~= d.uid or os.clock() - tent.t < Config.ROUBO.SEGURAR - 0.35 then
		Jogo.avisar(p, "erro", "Segure o botão até o fim para roubar.")
		return
	end
	local pos = posicaoPedestal(d)
	if not pos or not Jogo.perto(raiz.Position, pos, Config.ROUBO.DISTANCIA) then
		return
	end
	local donoId = d.dono :: number
	local ok, motivo = Jogo.nucleo:roubar(p.UserId, d.uid, Jogo.agora())
	if not ok then
		Jogo.avisar(p, "erro", motivo or "Não deu para roubar.")
		return
	end
	local j = Jogo.jogador(p) :: Nucleo.Jogador
	local distancia = (Layout.base(j.base).Position - raiz.Position).Magnitude
	fugas[p] = {
		minimo = os.clock() + math.max(0, distancia - 12) / (Config.ROUBO.VELOCIDADE_CARREGANDO * 1.5),
		limite = os.clock() + Config.ROUBO.TEMPO_MAX,
	}
	local _, hum = Jogo.raiz(p)
	if hum then
		hum:UnequipTools()
	end
	StealService.atualizarVelocidade(p)
	local nome = Catalogo.POR_ID[d.especie].nome
	Jogo.avisar(p, "ok", `Você pegou {nome}! Corra para a sua base!`)
	local dono = Players:GetPlayerByUserId(donoId)
	if dono then
		Jogo.avisar(dono, "perigo", `{p.DisplayName} está roubando {nome}! Acerte com a raquete!`, p.UserId)
	end
end

local function passo()
	for _, p in Players:GetPlayers() do
		local j = Jogo.jogador(p)
		if j and j.carregando then
			local raiz = Jogo.raiz(p)
			local fuga = fugas[p]
			local d = Jogo.nucleo.dinos[j.carregando]
			if fuga and os.clock() > fuga.limite then
				StealService.derrubar(p, "Você demorou demais e o dino voltou para o dono!")
			elseif raiz and d and Layout.dentro(j.base, raiz.Position, 0) and (not fuga or os.clock() >= fuga.minimo) then
				local nome = Catalogo.POR_ID[d.especie].nome
				local antigo = Jogo.nucleo:entregar(p.UserId, Jogo.agora())
				if antigo then
					fugas[p] = nil
					StealService.atualizarVelocidade(p)
					Jogo.avisar(p, "ok", `{nome} agora é seu!`)
					local dono = Players:GetPlayerByUserId(antigo)
					if dono then
						Jogo.avisar(dono, "perigo", `{p.DisplayName} roubou {nome}!`)
					end
				end
			end
		end
	end
end

function StealService.iniciar()
	local r = Jogo.remotos;
	(r:WaitForChild("RouboInicio") :: RemoteEvent).OnServerEvent:Connect(inicio);
	(r:WaitForChild("RouboFim") :: RemoteEvent).OnServerEvent:Connect(fim);
	(r:WaitForChild("Soltar") :: RemoteEvent).OnServerEvent:Connect(function(p)
		if Jogo.permitido(p, "Soltar", 3, 1) then
			StealService.derrubar(p, "Você soltou o dino.")
		end
	end);
	(r:WaitForChild("Vender") :: RemoteEvent).OnServerEvent:Connect(function(p, uid: any)
		if not Jogo.permitido(p, "Vender", 6, 2) then
			return
		end
		local d = Jogo.dinoValido(uid)
		local raiz = Jogo.raiz(p)
		if not d or not raiz or d.dono ~= p.UserId then
			return
		end
		local pos = posicaoPedestal(d)
		if not pos or not Jogo.perto(raiz.Position, pos, Config.VENDA.DISTANCIA) then
			return
		end
		local valor = Jogo.nucleo:vender(p.UserId, d.uid, Jogo.agora())
		if valor then
			Jogo.avisar(p, "ok", `Vendido por {Format.dinheiro(valor)}.`)
		else
			Jogo.avisar(p, "erro", "Esse dino não pode ser vendido agora.")
		end
	end)
	task.spawn(function()
		while true do
			task.wait(0.15)
			local ok, erro = pcall(passo)
			if not ok then
				warn("[Roubo] " .. tostring(erro))
			end
		end
	end)
end

return StealService
