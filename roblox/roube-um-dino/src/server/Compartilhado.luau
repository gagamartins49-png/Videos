--!strict
-- Ponto único de acesso aos módulos de ReplicatedStorage.Shared para o código do servidor.
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Shared")

return {
	Config = require(Shared.Config),
	Economy = require(Shared.Economy),
	Catalogo = require(Shared.DinoCatalog),
}
