--!strict
-- Só sons embutidos no Roblox (rbxasset://). Se algum não existir na versão instalada, o jogo segue mudo naquele ponto.
local SoundService = game:GetService("SoundService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Config = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Config"))
local Contexto = require(script.Parent.Contexto)

local ARQUIVOS: { [string]: { any } } = {
	moeda = { "rbxasset://sounds/electronicpingshort.wav", 0.5, 1.5 },
	compra = { "rbxasset://sounds/electronicpingshort.wav", 0.7, 1.0 },
	golpe = { "rbxasset://sounds/swordslash.wav", 0.6, 1.0 },
	alarme = { "rbxasset://sounds/electronicpingshort.wav", 0.9, 0.55 },
	raro = { "rbxasset://sounds/victory.wav", 0.6, 1.0 },
	clique = { "rbxasset://sounds/clickfast.wav", 0.5, 1.0 },
}

local Sons = {}
local criados: { [string]: Sound } = {}

function Sons.tocar(nome: string)
	if not Contexto.som or Config.VOLUME <= 0 then
		return
	end
	local a = ARQUIVOS[nome]
	if not a then
		return
	end
	local s = criados[nome]
	if not s then
		s = Instance.new("Sound")
		s.Name = nome
		s.SoundId = a[1]
		s.Volume = a[2] * Config.VOLUME
		s.PlaybackSpeed = a[3]
		s.Parent = SoundService
		criados[nome] = s
	end
	s:Play()
end

return Sons
