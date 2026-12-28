--!strict
local Jogo = require(script.Parent.Jogo)

local RebirthService = {}

function RebirthService.iniciar()
	(Jogo.remotos:WaitForChild("Renascer") :: RemoteEvent).OnServerEvent:Connect(function(p: Player)
		if not Jogo.permitido(p, "Renascer", 2, 0.5) then
			return
		end
		local ok, motivo = Jogo.nucleo:renascer(p.UserId, Jogo.agora())
		if ok then
			local j = Jogo.jogador(p)
			local n = if j then j.renascimentos else 0
			Jogo.avisar(p, "renasceu", `Renascimento {n}! Sua renda agora vale x{1 + 0.5 * n}.`)
			for _, outro in game:GetService("Players"):GetPlayers() do
				if outro ~= p then
					Jogo.avisar(outro, "ok", `{p.DisplayName} renasceu pela {n}ª vez!`)
				end
			end
		else
			Jogo.avisar(p, "erro", motivo or "Ainda não dá para renascer.")
		end
	end)
end

return RebirthService
