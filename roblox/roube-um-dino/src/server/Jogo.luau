--!strict
-- Liga a máquina de estados (Nucleo) ao Roblox: replica cada mudança por atributos.
-- Atributos chegam também a quem entra depois, sem nenhum "pedido de estado inicial" pelo cliente.
local HttpService = game:GetService("HttpService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)
local Economy = require(Shared.Economy)
local Format = require(Shared.Format)
local Nucleo = require(script.Parent.Nucleo)
local DataService = require(script.Parent.DataService)

local Jogo = {}

local pastaDinos = ReplicatedStorage:WaitForChild("Dinos")
local remotos = ReplicatedStorage:WaitForChild("Remotos")
Jogo.pasta = ReplicatedStorage:WaitForChild("Jogo")
Jogo.remotos = remotos
Jogo.bases = {} :: { [number]: Instance } -- preenchido pelo MapBuilder
Jogo.donoDaBase = {} :: { [number]: number }

function Jogo.agora(): number
	return workspace:GetServerTimeNow()
end

local function replicarDino(d: Nucleo.Dino)
	local c = pastaDinos:FindFirstChild(d.uid)
	local novo = c == nil
	if not c then
		c = Instance.new("Configuration")
		c.Name = d.uid
	end
	assert(c, "sem Configuration")
	local j = d.dono and Jogo.nucleo.jogadores[d.dono]
	c:SetAttribute("Especie", d.especie)
	c:SetAttribute("Mutacao", d.mutacao or "")
	c:SetAttribute("Estado", d.estado)
	c:SetAttribute("Preco", d.preco)
	c:SetAttribute("Dono", d.dono or 0)
	c:SetAttribute("Base", if j then j.base else 0)
	c:SetAttribute("Slot", d.slot or 0)
	c:SetAttribute("T0", d.t0)
	c:SetAttribute("ChegaEm", d.chegaEm)
	c:SetAttribute("PartidaZ", d.partidaZ)
	c:SetAttribute("Ladrao", d.ladrao or 0)
	c:SetAttribute("Renda", Jogo.nucleo:renda(d))
	c:SetAttribute("Acum", d.acum)
	c:SetAttribute("AcumT0", d.acumT0)
	-- por último: o cliente só relê tudo quando Rev muda
	c:SetAttribute("Rev", ((c:GetAttribute("Rev") or 0) :: number) + 1)
	if novo then
		c.Parent = pastaDinos
	end
end

local function replicarJogador(j: Nucleo.Jogador)
	local p = Players:GetPlayerByUserId(j.id)
	if p then
		p:SetAttribute("Dinheiro", math.floor(j.dinheiro))
		p:SetAttribute("Renda", Jogo.nucleo:rendaTotal(j))
		p:SetAttribute("Renascimentos", j.renascimentos)
		p:SetAttribute("Base", j.base)
		p:SetAttribute("Carregando", j.carregando or "")
		local vistos = {}
		for id in j.indice do
			table.insert(vistos, id)
		end
		table.sort(vistos)
		p:SetAttribute("Indice", table.concat(vistos, ","))
		local ls = p:FindFirstChild("leaderstats")
		if ls then
			(ls:FindFirstChild("Dinheiro") :: StringValue).Value = Format.dinheiro(j.dinheiro);
			(ls:FindFirstChild("Renascimentos") :: IntValue).Value = j.renascimentos
		end
	end
	local b = Jogo.bases[j.base]
	if b then
		b:SetAttribute("TrancaAte", j.trancaAte)
		b:SetAttribute("RecargaAte", j.recargaAte)
		b:SetAttribute("Pedestais", Economy.pedestais(j.renascimentos))
	end
end

Jogo.nucleo = Nucleo.novo({
	dino = replicarDino,
	removido = function(uid)
		local c = pastaDinos:FindFirstChild(uid)
		if c then
			c:Destroy()
		end
	end,
	jogador = replicarJogador,
	importante = DataService.pedir,
}, function()
	return HttpService:GenerateGUID(false)
end)

-- tipo: "ok" | "erro" | "perigo" | "raro" | "evento"
function Jogo.avisar(p: Player?, tipo: string, texto: string, extra: any?)
	local r = remotos:WaitForChild("Aviso") :: RemoteEvent
	if p then
		r:FireClient(p, tipo, texto, extra)
	else
		r:FireAllClients(tipo, texto, extra)
	end
end

function Jogo.jogador(p: Player): Nucleo.Jogador?
	return Jogo.nucleo.jogadores[p.UserId]
end

-- Posição do personagem VIVO, ou nil.
function Jogo.raiz(p: Player): (BasePart?, Humanoid?)
	local ch = p.Character
	local hum = ch and ch:FindFirstChildOfClass("Humanoid")
	local raiz = ch and ch:FindFirstChild("HumanoidRootPart")
	if ch and ch.Parent and hum and hum.Health > 0 and raiz and raiz:IsA("BasePart") then
		return raiz, hum
	end
	return nil, nil
end

-- ===== proteção dos remotes =====
-- Balde de fichas por jogador e por remote: até `rajada` de uma vez, repondo `porSegundo`.
local baldes: { [Player]: { [string]: { fichas: number, t: number } } } = {}

function Jogo.permitido(p: Player, nome: string, rajada: number, porSegundo: number): boolean
	local meus = baldes[p]
	if not meus then
		if p.Parent ~= Players then
			return false
		end
		meus = {}
		baldes[p] = meus
	end
	local agora = os.clock()
	local b = meus[nome] or { fichas = rajada, t = agora }
	meus[nome] = b
	b.fichas = math.min(rajada, b.fichas + (agora - b.t) * porSegundo)
	b.t = agora
	if b.fichas < 1 then
		return false
	end
	b.fichas -= 1
	return true
end

function Jogo.esquecer(p: Player)
	baldes[p] = nil
end

-- Uid vindo do cliente: só texto curto que exista no núcleo.
function Jogo.dinoValido(uid: any): Nucleo.Dino?
	if type(uid) ~= "string" or #uid > 64 then
		return nil
	end
	return Jogo.nucleo.dinos[uid]
end

function Jogo.perto(a: Vector3, b: Vector3, limite: number): boolean
	local d = (a - b).Magnitude
	return d == d and d <= limite + Config.ROUBO.FOLGA_SERVIDOR
end

return Jogo
