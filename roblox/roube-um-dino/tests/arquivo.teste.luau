--!nolint
-- Abre o build/RoubeUmDino.rbxlx e confere que tudo de src/ está lá, no lugar e com a classe certa.
local A = require("./apoio")
local fs, rob = require("@lune/fs"), require("@lune/roblox")
local texto = fs.readFile("build/RoubeUmDino.rbxlx")
local jogo = rob.deserializePlace(texto)
local RS, SSS = jogo:GetService("ReplicatedStorage"), jogo:GetService("ServerScriptService")
local SPS = jogo:GetService("StarterPlayer"):FindFirstChild("StarterPlayerScripts")
local lugares = { shared = RS:FindFirstChild("Shared"), server = SSS:FindFirstChild("Servidor"), client = SPS and SPS:FindFirstChild("Cliente") }
local total = 0
for pasta, lugar in lugares do
	for _, arq in fs.readDir("src/" .. pasta) do
		local nome = string.gsub(arq, "%.luau$", "")
		local classe = "ModuleScript"
		if string.find(nome, "%.server$") then classe = "Script" elseif string.find(nome, "%.client$") then classe = "LocalScript" end
		nome = string.gsub(string.gsub(nome, "%.server$", ""), "%.client$", "")
		local s = lugar:FindFirstChild(nome)
		A.ok(s ~= nil and s.ClassName == classe, `{pasta}/{arq} como {classe}`)
		if s then A.igual(s.Source, fs.readFile(`src/{pasta}/{arq}`), arq .. ": código em dia") end
		total += 1
	end
end
for _, r in { "Comprar", "RouboInicio", "RouboFim", "Soltar", "Vender", "Renascer", "Aviso", "Impacto" } do
	local e = RS.Remotos:FindFirstChild(r); A.ok(e ~= nil and e.ClassName == "RemoteEvent", "remote " .. r)
end
for _, f in { "Dinos", "Jogo" } do A.ok(RS:FindFirstChild(f) ~= nil, "pasta " .. f) end
local W, Li = jogo:GetService("Workspace"), jogo:GetService("Lighting")
A.igual(W.StreamingEnabled, false, "StreamingEnabled"); A.igual(Li.Technology.Name, "ShadowMap", "Technology"); A.ok(string.find(texto, 'MaxPlayers[^>]*">6<') ~= nil, "6 jogadores")
A.ok(not string.find(texto, "rbxassetid://"), "nenhum asset id inventado"); A.ok(not string.find(texto, "roblox.com/asset"), "nenhum asset da web (exceto esquema)")
print(`  {total} scripts no arquivo`)
A.fim("arquivo rbxlx")
