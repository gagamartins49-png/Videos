--!strict
-- Evento global periódico. O estado vai em atributos da pasta ReplicatedStorage.Jogo.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)
local Economy = require(Shared.Economy)
local Jogo = require(script.Parent.Jogo)

local EventService = {}
local evento: string? = nil

function EventService.atual(): string?
	return evento
end

function EventService.iniciar()
	local C = Config.EVENTOS
	local sorte = Random.new()
	local pesos = {}
	for i, e in C.LISTA do
		pesos[i] = e.peso
	end
	local pasta = Jogo.pasta
	pasta:SetAttribute("Evento", "")
	task.spawn(function()
		while true do
			pasta:SetAttribute("ProximoEvento", Jogo.agora() + C.INTERVALO)
			task.wait(C.INTERVALO)
			local e = C.LISTA[Economy.escolher(pesos, sorte:NextNumber())]
			evento = e.id
			pasta:SetAttribute("EventoFim", Jogo.agora() + C.DURACAO)
			pasta:SetAttribute("EventoNome", e.nome)
			pasta:SetAttribute("Evento", e.id)
			Jogo.avisar(nil, "evento", e.nome .. " — " .. e.texto)
			task.wait(C.DURACAO)
			evento = nil
			pasta:SetAttribute("Evento", "")
		end
	end)
end

return EventService
