--!strict
-- Contexto comum do cliente.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Players = game:GetService("Players")
local UserInputService = game:GetService("UserInputService")

local Contexto = {
	jogador = Players.LocalPlayer,
	remotos = ReplicatedStorage:WaitForChild("Remotos"),
	pastaDinos = ReplicatedStorage:WaitForChild("Dinos"),
	pastaJogo = ReplicatedStorage:WaitForChild("Jogo"),
	celular = UserInputService.TouchEnabled and not UserInputService.MouseEnabled,
	reduzido = false, -- opção "Reduzir efeitos"
	som = true,
}

function Contexto.agora(): number
	return workspace:GetServerTimeNow()
end

function Contexto.remoto(nome: string): RemoteEvent
	return Contexto.remotos:WaitForChild(nome) :: RemoteEvent
end

return Contexto
