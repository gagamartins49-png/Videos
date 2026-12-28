--!strict
-- Bases: distribuição, nascimento do jogador, placas de coleta, botão da tranca e expulsão de intrusos.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)
local Layout = require(Shared.Layout)
local Format = require(Shared.Format)
local Jogo = require(script.Parent.Jogo)
local DataService = require(script.Parent.DataService)
local StealService = require(script.Parent.StealService)

local PlotService = {}
local basePor: { [Player]: number } = {}

local function reservarBase(p: Player): number?
	for i = 1, Config.BASE.MAX_JOGADORES do
		if not Jogo.donoDaBase[i] then
			Jogo.donoDaBase[i] = p.UserId
			basePor[p] = i
			local b = Jogo.bases[i]
			b:SetAttribute("Dono", p.UserId)
			b:SetAttribute("DonoNome", p.DisplayName)
			-- o próprio motor já nasce o personagem na base certa; o PivotTo de `aoNascer` é só garantia
			p.RespawnLocation = b:FindFirstChild("Nascimento") :: SpawnLocation?
			return i
		end
	end
	return nil
end

local function liberarBase(p: Player)
	local i = basePor[p]
	if i then
		basePor[p] = nil
		Jogo.donoDaBase[i] = nil
		local b = Jogo.bases[i]
		b:SetAttribute("Dono", 0)
		b:SetAttribute("DonoNome", "")
		b:SetAttribute("TrancaAte", 0)
		b:SetAttribute("RecargaAte", 0)
		b:SetAttribute("Pedestais", Config.BASE.PEDESTAIS_INICIAIS)
	end
end

local function aoNascer(p: Player, ch: Model)
	local i = basePor[p]
	local hum = ch:WaitForChild("Humanoid", 10)
	local raiz = ch:WaitForChild("HumanoidRootPart", 10)
	if not i or not hum or not raiz or p.Character ~= ch then
		return
	end
	if not ch:IsDescendantOf(workspace) then
		ch.AncestryChanged:Wait()
	end
	task.wait() -- deixa o motor terminar o posicionamento dele no SpawnLocation
	if p.Character == ch then
		ch:PivotTo(Layout.base(i) * CFrame.new(Layout.NASCER + Vector3.new(0, 3.5, 0)))
	end
	(hum :: Humanoid).Died:Connect(function()
		StealService.derrubar(p, "Você caiu e perdeu o dino roubado!")
	end)
end

local function entrou(p: Player)
	local ls = Instance.new("Folder")
	ls.Name = "leaderstats"
	local din = Instance.new("StringValue")
	din.Name = "Dinheiro"
	din.Value = "..."
	din.Parent = ls
	local ren = Instance.new("IntValue")
	ren.Name = "Renascimentos"
	ren.Parent = ls
	ls.Parent = p

	local i = reservarBase(p)
	if not i then
		p:Kick("Este servidor já tem 6 jogadores. Entre de novo para achar outro!")
		return
	end
	p.CharacterAdded:Connect(function(ch)
		aoNascer(p, ch)
	end)
	p.CharacterRemoving:Connect(function()
		StealService.derrubar(p, "Você perdeu o dino roubado!")
	end)
	if p.Character then
		task.spawn(aoNascer, p, p.Character)
	end

	local function aqui(): boolean
		return p.Parent == Players
	end
	local resultado, dados = DataService.carregar(p.UserId, aqui)
	if not aqui() then
		return -- `saiu` já cuidou da base; a trava foi devolvida em carregar
	end
	if resultado == "travado" then
		p:Kick("Seus dinos ainda estão sendo salvos em outro servidor. Espere um minuto e entre de novo.")
		return
	end
	Jogo.nucleo:entrar(p.UserId, i, dados, Jogo.agora())
	p:SetAttribute("Salvando", resultado == "ok")
	p:SetAttribute("Pronto", true)
	if resultado == "memoria" then
		Jogo.avisar(p, "perigo", "Aviso: o progresso NÃO será salvo nesta partida.")
	end
end

local function saiu(p: Player)
	local agora = Jogo.agora()
	local dados, ladroes = Jogo.nucleo:sair(p.UserId, agora)
	StealService.esquecer(p)
	Jogo.esquecer(p)
	liberarBase(p)
	for _, id in ladroes do
		local l = Players:GetPlayerByUserId(id)
		if l then
			StealService.atualizarVelocidade(l)
			Jogo.avisar(l, "perigo", "O dono saiu do jogo e levou o dino com ele.")
		end
	end
	if dados then
		DataService.encerrar(p.UserId, dados)
	else
		DataService.soltarTrava(p.UserId)
	end
end

-- Expulsa quem está na base trancada de outro. Se estiver com um dino daquela base, ele volta ao pedestal.
local function expulsar(i: number, donoId: number)
	for _, p in Players:GetPlayers() do
		if p.UserId ~= donoId then
			local raiz = Jogo.raiz(p)
			if raiz and Layout.dentro(i, raiz.Position, 0) then
				local j = Jogo.jogador(p)
				local uid = j and j.carregando
				local d = uid and Jogo.nucleo.dinos[uid]
				if d and d.dono == donoId then
					StealService.derrubar(p, "A base trancou e o dino voltou para o dono!")
				end
				(p.Character :: Model):PivotTo(Layout.fora(i))
				Jogo.avisar(p, "erro", "Base trancada: você foi levado para fora.")
			end
		end
	end
end

local function passo()
	local agora = Jogo.agora()
	for _, p in Players:GetPlayers() do
		local i, j = basePor[p], Jogo.jogador(p)
		if i and j then
			if Jogo.nucleo:trancada(p.UserId, agora) then
				expulsar(i, p.UserId)
			end
			Jogo.nucleo:socorrer(p.UserId)
			local raiz = Jogo.raiz(p)
			if raiz and Layout.dentro(i, raiz.Position, 1) then
				local pos = Layout.base(i):PointToObjectSpace(raiz.Position)
				for slot, uid in j.slots do
					local placa = Layout.placa(slot)
					if math.abs(pos.X - placa.X) < Layout.PLACA.largura / 2 + 0.8 and math.abs(pos.Z - placa.Z) < Layout.PLACA.fundo / 2 + 0.8 and math.abs(pos.Y - placa.Y) < 6 then
						local valor = Jogo.nucleo:coletar(p.UserId, uid, agora)
						if valor > 0 then
							Jogo.avisar(p, "coleta", Format.dinheiro(valor), slot)
						end
					end
				end
				local bt = Layout.BOTAO
				if (Vector3.new(pos.X, 0, pos.Z) - Vector3.new(bt.X, 0, bt.Z)).Magnitude < 3 and math.abs(pos.Y) < 5 then
					if Jogo.nucleo:trancar(p.UserId, agora) then
						Jogo.avisar(p, "ok", "Base trancada!")
						expulsar(i, p.UserId)
					end
				end
			end
		end
	end
end

function PlotService.iniciar()
	Players.PlayerAdded:Connect(entrou)
	Players.PlayerRemoving:Connect(saiu)
	for _, p in Players:GetPlayers() do
		task.spawn(entrou, p)
	end
	task.spawn(function()
		while true do
			task.wait(0.2)
			local ok, erro = pcall(passo)
			if not ok then
				warn("[Base] " .. tostring(erro))
			end
		end
	end)
	DataService.iniciar(function(id)
		return Jogo.nucleo:exportar(id, Jogo.agora())
	end, function(id)
		local p = Players:GetPlayerByUserId(id)
		if p then
			p:Kick("Sua conta entrou em outro servidor.")
		end
	end)
	game:BindToClose(function()
		-- PlayerRemoving já grava cada um; aqui só garantimos que terminou antes de o servidor morrer.
		for _, p in Players:GetPlayers() do
			task.spawn(saiu, p)
		end
		local limite = os.clock() + 25
		while DataService.pendentes() > 0 and os.clock() < limite do
			task.wait(0.2)
		end
	end)
end

return PlotService
