--!nolint
-- Um "Roblox" de mentira, só o suficiente para EXECUTAR o servidor e os clientes de verdade e pegar erros de execução.
-- Cada instância tem por trás uma instância real do lune, que recusa classe, propriedade ou tipo inexistente.
-- Não há física, renderização, réplica nem latência: cliente e servidor veem a mesma árvore. Não substitui o Studio.
local rob = require("@lune/roblox")
local C = require("./carregador")
local M = {}

function M.novo()
	local E = { relogio = 0, erros = {}, sons = 0 }
	-- ===== agendador =====
	local fila, serie = {}, 0
	local function correr(co, ...)
		local ok, e = coroutine.resume(co, ...)
		if not ok then table.insert(E.erros, tostring(e) .. "\n" .. debug.traceback(co)) end
	end
	local function agendar(t, co, ...) serie += 1; table.insert(fila, { t = t, n = serie, co = co, a = table.pack(...) }) end
	local function thread(f) return if type(f) == "thread" then f else coroutine.create(f) end
	local tarefa = {
		spawn = function(f, ...) local co = thread(f); correr(co, ...); return co end,
		defer = function(f, ...) local co = thread(f); agendar(E.relogio, co, ...); return co end,
		delay = function(s, f, ...) local co = thread(f); agendar(E.relogio + s, co, ...); return co end,
		wait = function(s) s = math.max(s or 0, 1 / 60); agendar(E.relogio + s, coroutine.running(), s); return coroutine.yield() end,
	}
	E.tarefa = tarefa
	local function sinal()
		local S = { lig = {} }
		function S:Connect(f)
			assert(type(f) == "function", "Connect sem função")
			local c = { Connected = true }; S.lig[c] = f
			function c:Disconnect() S.lig[c] = nil; c.Connected = false end
			return c
		end
		function S:Once(f) local c; c = S:Connect(function(...) c:Disconnect(); f(...) end); return c end
		function S:Wait() local co = coroutine.running(); S:Once(function(...) agendar(E.relogio, co, ...) end); return coroutine.yield() end
		function S:disparar(...) for _, f in table.clone(S.lig) do correr(coroutine.create(f), ...) end end
		return S
	end
	-- ===== instâncias =====
	local EVENTOS = {}
	for n in string.gmatch("ChildAdded ChildRemoved AncestryChanged Destroying Changed MouseButton1Down MouseButton1Up MouseLeave MouseEnter Activated Equipped Unequipped Triggered PromptButtonHoldBegan PromptButtonHoldEnded Died CharacterAdded CharacterRemoving PlayerAdded PlayerRemoving PreRender Heartbeat Stepped Loaded OnServerEvent OnClientEvent Completed Touched", "%S+") do EVENTOS[n] = true end
	local LIVRES = { Character = true, UserId = true, DisplayName = true, LocalPlayer = true, CurrentCamera = true, TouchEnabled = true, MouseEnabled = true, ViewportSize = true, JobId = true, LightingStyle = true, StrokeSizingMode = true, AssemblyLinearVelocity = true, AbsoluteSize = true, RespawnLocation = true, WalkSpeed = true, Health = true }
	local met, mt = {}, {}
	local criar
	local function real(v) return if type(v) == "table" and rawget(v, "_real") then v._real else v end
	local function mudou(o, k) local s = o._mud[k]; if s then s:disparar() end end
	function mt.__index(o, k)
		local p = o._p[k]; if p ~= nil then return p end
		if met[k] then return met[k] end
		if k == "Parent" then return rawget(o, "_pai") end
		if k == "ClassName" then return o._real.ClassName end
		if EVENTOS[k] then local s = o._ev[k]; if not s then s = sinal(); o._ev[k] = s end; return s end
		if k == "Position" and o._real:IsA("BasePart") then return (o._p.CFrame or o._real.CFrame).Position end
		if LIVRES[k] then return nil end
		for _, f in o._f do if f.Name == k then return f end end
		local ok, v = pcall(function() return o._real[k] end)
		if ok then return v end
		error(`{k} is not a valid member of {o._real.ClassName} "{o.Name}"`, 2)
	end
	function mt.__newindex(o, k, v)
		if k == "Parent" then
			assert(not (rawget(o, "_morto") and v), "Parent travado em instância destruída")
			local antes = rawget(o, "_pai")
			if antes == v then return end
			if antes then table.remove(antes._f, table.find(antes._f, o)); rawset(o, "_pai", nil); antes.ChildRemoved:disparar(o) end
			rawset(o, "_pai", v)
			if v then table.insert(v._f, o); v.ChildAdded:disparar(o) end
			o.AncestryChanged:disparar(o, v)
			return
		end
		if k == "Position" and o._real:IsA("BasePart") then o.CFrame = rob.CFrame.new(v); return end
		if type(v) == "number" and v ~= v then error("NaN em " .. k, 2) end
		if k == "Rate" and v > 500 then error("Rate absurdo", 2) end
		if not LIVRES[k] and v ~= nil then
			local ok, e = pcall(function() o._real[k] = real(v) end)
			if not ok then error(`{o._real.ClassName}.{k}: {e}`, 2) end
		end
		local antes = o._p[k]; o._p[k] = v
		if antes ~= v then mudou(o, k) end
	end
	mt.__tostring = function(o) return o.Name end
	function criar(classe)
		local o = setmetatable({ _real = rob.Instance.new(classe), _p = {}, _f = {}, _at = {}, _ev = {}, _mud = {}, _amud = {}, _pai = false }, mt)
		rawset(o, "_pai", nil)
		rawset(o, "_p", { Name = classe })
		if classe == "ScreenGui" then o._p.AbsoluteSize = rob.Vector2.new(750, 332) end
		if classe == "Tool" then o._p.Enabled = true end
		return o
	end
	E.criar = criar
	function met:IsA(c) return self._real:IsA(c) end
	function met:GetChildren() return table.clone(self._f) end
	function met:GetDescendants() local r = {}; local function a(o) for _, f in o._f do table.insert(r, f); a(f) end end; a(self); return r end
	function met:FindFirstChild(n) for _, f in self._f do if f.Name == n then return f end end; return nil end
	function met:FindFirstChildOfClass(c) for _, f in self._f do if f.ClassName == c then return f end end; return nil end
	function met:WaitForChild(n, limite)
		local ini = E.relogio
		while true do
			local f = met.FindFirstChild(self, n); if f then return f end
			if E.relogio - ini > (limite or 20) then if limite then return nil end; error("WaitForChild infinito: " .. n, 2) end
			tarefa.wait(0.05)
		end
	end
	function met:IsDescendantOf(a) local p = rawget(self, "_pai"); while p do if p == a then return true end; p = rawget(p, "_pai") end; return false end
	function met:Destroy()
		if rawget(self, "_morto") then return end
		self.Destroying:disparar(); self.Parent = nil; rawset(self, "_morto", true)
		for _, f in table.clone(self._f) do f:Destroy() end
	end
	function met:Clone()
		local mapa = {}
		local function copia(o)
			local n = setmetatable({ _real = o._real:Clone(), _p = table.clone(o._p), _f = {}, _at = table.clone(o._at), _ev = {}, _mud = {}, _amud = {} }, mt)
			mapa[o] = n
			for _, f in o._f do local c = copia(f); rawset(c, "_pai", n); table.insert(n._f, c) end
			return n
		end
		local n = copia(self)
		for _, c in mapa do for k, v in c._p do if type(v) == "table" and mapa[v] then c._p[k] = mapa[v] end end end
		return n
	end
	function met:SetAttribute(k, v)
		local antes = self._at[k]; assert(v == nil or type(v) ~= "table", "atributo inválido " .. k); assert(v == v, "atributo NaN " .. k); self._at[k] = v
		if antes ~= v and self._amud[k] then self._amud[k]:disparar() end
	end
	function met:GetAttribute(k) return self._at[k] end
	function met:GetAttributeChangedSignal(k) self._amud[k] = self._amud[k] or sinal(); return self._amud[k] end
	function met:GetPropertyChangedSignal(k) self._mud[k] = self._mud[k] or sinal(); return self._mud[k] end
	function met:PivotTo(cf) for _, f in self._f do if f.Name == "HumanoidRootPart" then f.CFrame = cf end end end
	function met:UnequipTools() local ch, p = rawget(self, "_pai"), nil; for _, q in E.Players._f do if q.Character == ch then p = q end end; for _, f in ch:GetChildren() do if f:IsA("Tool") then f.Parent = p.Backpack end end end
	function met:Emit(n) assert(rawget(self, "_pai"), "Emit sem pai") end
	function met:Play() if self:IsA("Sound") then E.sons += 1 end end
	function met:Kick(m) E.expulso = m; E.sair(self) end
	function met:FireServer(...) self.OnServerEvent:disparar(E.quemChama, ...) end
	function met:FireClient(p, ...) E.avisos = (E.avisos or 0) + 1; local c = E.clientes[p]; if c then c:disparar(self.Name, ...) end; E.ultimo = E.ultimo or {}; E.ultimo[p] = table.pack(...) end
	function met:FireAllClients(...) for _, p in E.Players._f do self:FireClient(p, ...) end end
	function met:GetServerTimeNow() return 1000 + E.relogio end
	function met:BulkMoveTo(partes, cfs, modo)
		assert(#partes == #cfs and modo ~= nil, "BulkMoveTo: listas diferentes")
		for i, p in partes do assert(not rawget(p, "_morto"), "movendo peça destruída"); assert(cfs[i].X == cfs[i].X, "CFrame NaN"); p._p.CFrame = cfs[i] end
		E.movidas = math.max(E.movidas or 0, #partes)
	end
	function met:GetPlayers() return table.clone(self._f) end
	function met:GetPlayerByUserId(id) for _, p in self._f do if p.UserId == id then return p end end; return nil end
	function met:IsLoaded() return true end
	function met:BindToClose(f) E.aoFechar = f end
	function met:PointToObjectSpace() error("não é CFrame") end
	-- ===== árvore =====
	local jogo = criar("Folder"); jogo.Name = "Jogo"
	local servicos = {}
	local function servico(classe) local s = criar(classe); s.Parent = jogo; servicos[classe] = s; E[classe] = s; return s end
	for _, c in { "Workspace", "Players", "ReplicatedStorage", "Lighting", "SoundService" } do servico(c) end
	for _, n in { "Shared", "Dinos", "Jogo", "Remotos" } do local f = criar("Folder"); f.Name = n; f.Parent = E.ReplicatedStorage end
	for _, n in { "Comprar", "RouboInicio", "RouboFim", "Soltar", "Vender", "Renascer", "Aviso", "Impacto" } do local r = criar("RemoteEvent"); r.Name = n; r.Parent = E.ReplicatedStorage.Remotos end
	local cor = criar("ColorCorrectionEffect"); cor.Name = "Cor"; cor.Parent = E.Lighting
	local cam = criar("Camera"); cam.ViewportSize = rob.Vector2.new(844, 390); cam.CFrame = rob.CFrame.new(0, 20, 0); cam.Parent = E.Workspace; E.Workspace.CurrentCamera = cam
	E.camera = cam
	-- módulos: ReplicatedStorage.Shared.X e script.Parent.X viram marcadores que o carregador entende
	local function marcador(pasta, nome) return { __pasta = pasta, __nome = nome } end
	local sharedMt = setmetatable({ WaitForChild = function(_, n) return marcador("shared", n) end }, { __index = function(_, k) return marcador("shared", k) end })
	local rs = setmetatable({}, { __index = function(_, k)
		if k == "WaitForChild" then return function(_, n) if n == "Shared" then return sharedMt end; return E.ReplicatedStorage:WaitForChild(n) end end
		return E.ReplicatedStorage[k]
	end })
	local rodaFrame = criar("Folder")
	E.frame = rodaFrame
	local function ambiente(jogador)
		local sv = {
			ReplicatedStorage = rs, Players = E.Players, -- LocalPlayer é definido em E.entrar logo antes de carregar o cliente
			Lighting = E.Lighting, SoundService = E.SoundService,
			RunService = { PreRender = rodaFrame.PreRender, Heartbeat = rodaFrame.Heartbeat, IsStudio = function() return true end },
			UserInputService = { TouchEnabled = true, MouseEnabled = false },
			HttpService = { GenerateGUID = function() serie += 1; return "guid-" .. serie end },
			DataStoreService = { GetDataStore = function() error("sem acesso à API") end },
			TweenService = { Create = function(_, o, info, alvo)
				local t = { Completed = sinal() }
				function t:Play() tarefa.delay(0.3, function() for k, v in alvo do if not rawget(o, "_morto") then o[k] = v end end; t.Completed:disparar() end) end
				for k, v in alvo do local a = o[k]; if a ~= nil then assert(typeof(a) == typeof(v), "Tween de tipo errado: " .. k) end end
				return t
			end },
		}
		local jg = setmetatable({ JobId = "teste", GetService = function(_, n) return assert(sv[n], "serviço " .. n) end, IsLoaded = function() return true end, BindToClose = function(_, f) E.aoFechar = f end }, {})
		return C.novo({ servicos = sv, globais = {
			game = jg, workspace = E.Workspace, task = tarefa, Instance = { new = criar }, warn = function(...) table.insert(E.erros, "warn: " .. table.concat({ ... }, " ")) end, print = function() end,
			os = { clock = function() return E.relogio end, time = function() return math.floor(E.relogio) end }, TweenInfo = { new = function(...) return { ... } end },
			typeof = function(v) return if type(v) == "table" and getmetatable(v) == mt then "Instance" else typeof(v) end,
			Random = { new = function() return { NextNumber = function(_, a, b) local r = math.random(); return if a then a + (b - a) * r else r end, NextInteger = function(_, a, b) return math.random(a, b) end } end },
		} })
	end
	E.clientes = {}
	function E.avancar(s, dt)
		dt = dt or 1 / 20
		local ate = E.relogio + s
		while E.relogio < ate do
			E.relogio += dt
			while true do
				local m = nil
				for i, e in fila do if e.t <= E.relogio and (not m or e.t < fila[m].t or (e.t == fila[m].t and e.n < fila[m].n)) then m = i end end
				if not m then break end
				local e = table.remove(fila, m); correr(e.co, table.unpack(e.a, 1, e.a.n))
			end
			rodaFrame.PreRender:disparar(dt); rodaFrame.Heartbeat:disparar(dt)
		end
	end
	function E.servidor() E.amb = ambiente(nil); tarefa.spawn(function() E.amb("server/Main.server") end) end
	function E.personagem(p)
		local ch = criar("Model"); ch.Name = p.Name
		local r = criar("Part"); r.Name = "HumanoidRootPart"; r.Parent = ch
		local h = criar("Humanoid"); h.Name = "Humanoid"; h.Health = 100; h.Parent = ch
		ch.Parent = E.Workspace; p.Character = ch; p.CharacterAdded:disparar(ch); return ch
	end
	function E.entrar(id, comCliente)
		local p = criar("Player"); p.Name = "J" .. id; p.DisplayName = "Jogador" .. id; p.UserId = id
		for _, c in { "Backpack", "PlayerGui" } do local b = criar(if c == "PlayerGui" then "Folder" else c); b.Name = c; b.Parent = p end
		p.Parent = E.Players; E.Players.PlayerAdded:disparar(p); if not p.Parent then return p end; E.personagem(p)
		if comCliente then
			local amb = ambiente(p); E["amb" .. id] = amb
			-- cada cliente só ouve o que é para ele
			local canais = { Aviso = sinal(), Impacto = sinal() }
			E.clientes[p] = { disparar = function(_, nome, ...) canais[nome]:disparar(...) end }
			tarefa.spawn(function()
				E.Players.LocalPlayer = p; local ctx = amb("client/Contexto")
				ctx.remoto = function(n) return { OnClientEvent = canais[n], FireServer = function(_, ...) E.ReplicatedStorage.Remotos[n].OnServerEvent:disparar(p, ...) end } end
				amb("client/Main.client")
			end)
		end
		return p
	end
	function E.sair(p) if p.Character then p.CharacterRemoving:disparar(p.Character) end; E.Players.PlayerRemoving:disparar(p); p.Parent = nil; if p.Character then p.Character:Destroy() end end
	function E.remoto(p, nome, ...) E.ReplicatedStorage.Remotos[nome].OnServerEvent:disparar(p, ...) end
	return E
end
return M
