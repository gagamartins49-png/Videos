--!nolint
-- Carrega os módulos REAIS de src/ dentro do lune, imitando `script.Parent.X`, `game:GetService` e o require do Roblox.
-- novo({ globais = {...}, servicos = {...} }) cria um mundo isolado; chamar o módulo direto usa um mundo padrão.
local fs = require("@lune/fs")
local luau = require("@lune/luau")
local roblox = require("@lune/roblox")

-- lido de uma vez: fs.readFile suspende a thread no lune, o que atrapalharia o tempo virtual dos testes
local fontes = {}
for _, pasta in { "shared", "server", "client" } do
	for _, arq in fs.readDir("src/" .. pasta) do
		fontes[pasta .. "/" .. string.gsub(arq, "%.luau$", "")] = luau.compile(fs.readFile(`src/{pasta}/{arq}`), { debugLevel = 2 })
	end
end

local function novo(op)
	op = op or {}
	local cache = {}
	local carregar
	local function no(pasta, nome)
		return setmetatable({ __pasta = pasta, __nome = nome }, { __index = function(_, k)
			if k == "Parent" then
				return setmetatable({}, { __index = function(_, irmao)
					if irmao == "WaitForChild" then return function(_, n) return no(pasta, n) end end
					return no(pasta, irmao)
				end })
			end
			return nil
		end })
	end
	local globais = {
		Vector3 = roblox.Vector3, CFrame = roblox.CFrame, Color3 = roblox.Color3, Instance = roblox.Instance, Enum = roblox.Enum,
		UDim2 = roblox.UDim2, UDim = roblox.UDim, Vector2 = roblox.Vector2, NumberSequence = roblox.NumberSequence, ColorSequence = roblox.ColorSequence,
		NumberSequenceKeypoint = roblox.NumberSequenceKeypoint, ColorSequenceKeypoint = roblox.ColorSequenceKeypoint, NumberRange = roblox.NumberRange,
		warn = function() end,
	}
	globais.game = {
		JobId = "teste",
		GetService = function(_, nome)
			if op.servicos and op.servicos[nome] then return op.servicos[nome] end
			-- ReplicatedStorage:WaitForChild("Shared").X -> src/shared/X
			return { WaitForChild = function(_, pasta)
				return setmetatable({}, { __index = function(_, irmao)
					if irmao == "WaitForChild" then return function(_, n) return no(string.lower(pasta), n) end end
					return no(string.lower(pasta), irmao)
				end })
			end }
		end,
	}
	for k, v in op.globais or {} do globais[k] = v end
	function carregar(caminho)
		if cache[caminho] then return cache[caminho].valor end
		local pasta, nome = string.match(caminho, "^(.*)/([^/]+)$")
		local amb = table.clone(globais)
		amb.script = no(pasta, nome)
		amb.require = function(alvo) return carregar(alvo.__pasta .. "/" .. alvo.__nome) end
		local f = luau.load(fontes[caminho], { debugName = caminho, environment = amb, injectGlobals = true })
		cache[caminho] = { valor = f() }
		return cache[caminho].valor
	end
	return carregar
end

return setmetatable({ novo = novo }, { __call = (function()
	local padrao = novo()
	return function(_, caminho) return padrao(caminho) end
end)() })
