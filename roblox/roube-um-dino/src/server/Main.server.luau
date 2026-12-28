--!strict
-- Ordem importa: o mapa existe antes de qualquer jogador receber uma base.
local MapBuilder = require(script.Parent.MapBuilder)
local Jogo = require(script.Parent.Jogo)

for i, base in MapBuilder.construir() do
	Jogo.bases[i] = base
end

require(script.Parent.StealService).iniciar()
require(script.Parent.CombatService).iniciar()
require(script.Parent.RebirthService).iniciar()
require(script.Parent.EventService).iniciar()
require(script.Parent.ConveyorService).iniciar()
require(script.Parent.PlotService).iniciar()

print("[Roube um Dino] servidor pronto")
