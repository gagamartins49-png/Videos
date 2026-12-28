--!nolint
local A = require("./apoio")
local E = require("./motor-falso").novo()
local rob = require("@lune/roblox")
local V = rob.Vector3.new
E.servidor(); E.avancar(0.5)
A.igual(#E.erros, 0, "servidor inicia sem erro")
local p1, p2 = E.entrar(-1, true), E.entrar(-2, false) -- ids negativos, como no servidor local do Studio
E.avancar(1)
do
	local J = E.amb("server/Jogo"); local perto, barato = 0, 0
	for _, x in J.nucleo.dinos do if x.estado == "esteira" then perto += 1; if x.preco <= 100 then barato += 1 end; if x.t0 < 1000.3 then A.ok(x.preco <= 6000, "nada de raro de graça") end end end
	A.ok(perto >= 20 and barato >= 8, `esteira já cheia para o primeiro jogador ({perto} dinos, {barato} que cabem no bolso)`)
	A.ok(p1.RespawnLocation ~= nil and p1.RespawnLocation.Parent.Name == "Base1", "renasce na própria base")
end
E.avancar(11)
local function mostrar(onde) for i, e in E.erros do if i <= 6 then print(onde, e) end end; A.igual(#E.erros, 0, onde .. " sem erros"); table.clear(E.erros) end
mostrar("início")
local Jogo, L, An = E.amb("server/Jogo"), E.amb("shared/Layout"), E["amb-1"]("client/DinoAnimator")
local n = Jogo.nucleo
local j1, j2 = n.jogadores[-1], n.jogadores[-2]
A.ok(p1:GetAttribute("Pronto"), "modo memória"); A.igual(p1:GetAttribute("Salvando"), false, "avisa que não salva")
A.ok(p1.Backpack:FindFirstChild("Raquete") ~= nil, "tem raquete")
local function ir(p, pos) p.Character:PivotTo(rob.CFrame.new(pos)) end
local function esteira() local m; for _, d in n.dinos do if d.estado == "esteira" and (not m or d.t0 > m.t0) then m = d end end; return m end
j1.dinheiro, j2.dinheiro = 1e9, 1e9
-- cliente: aperta o prompt de comprar de verdade
local d = esteira(); local v = An.visuais[d.uid]
A.ok(v ~= nil and v.rig ~= nil, "cliente montou o dino da esteira")
ir(p1, V(300, 3, 0)); v.vfx.centro.ProximityPrompt.Triggered:disparar(p1); A.igual(d.estado, "esteira", "longe demais: recusado")
ir(p1, L.naEsteira(Jogo.agora() - d.t0, 4).Position); v.vfx.centro.ProximityPrompt.Triggered:disparar(p1)
A.igual(d.estado, "andando", "comprou pelo prompt"); E.avancar(25); A.igual(d.estado, "pedestal", "chegou")
A.igual(v.vfx.centro.ProximityPrompt.ActionText:sub(1, 6), "Vender", "prompt do dono vira Vender")
A.ok((v.raiz.Position - L.base(j1.base) * L.pedestal(d.slot)).Magnitude < 0.1, "visual no pedestal")
-- coleta pela placa
local antes = j1.dinheiro; ir(p1, L.base(j1.base) * (L.placa(d.slot) + V(0, 3, 0))); E.avancar(0.5); A.ok(j1.dinheiro > antes, "coleta pisando")
mostrar("compra e coleta")
-- todos os 24 dinos e mutações passando pela esteira
E.camera.CFrame = rob.CFrame.new(20, 12, -95)
for i, dd in E.amb("shared/DinoCatalog").LISTA do n:nascer(dd.id, E.amb("shared/DinoCatalog").MUTACOES[i % 4 + 1] and E.amb("shared/DinoCatalog").MUTACOES[i % 4 + 1].id, 1, Jogo.agora() - i); E.avancar(0.1) end
E.avancar(6, 1 / 20); mostrar("24 dinos animando"); A.ok(E.movidas > 500, `peças movidas por quadro: {E.movidas}`); print("  peças movidas no quadro mais cheio testado:", E.movidas)
-- roubo pelo jogador 2
local pos = L.base(j1.base) * L.pedestal(d.slot)
ir(p1, V(0, 3, 0)); j1.trancaAte = 0; ir(p2, pos)
E.remoto(p2, "RouboFim", d.uid); A.igual(d.estado, "pedestal", "fim sem início: recusado")
E.remoto(p2, "RouboInicio", d.uid); E.avancar(0.5); E.remoto(p2, "RouboFim", d.uid); A.igual(d.estado, "pedestal", "soltou cedo: recusado")
E.avancar(2); E.remoto(p2, "RouboInicio", d.uid); E.avancar(1.5); E.remoto(p2, "RouboFim", d.uid); A.igual(d.estado, "carregado", "roubou")
E.avancar(0.6); A.igual(p2.Character.Humanoid.WalkSpeed, 11, "ladrão mais lento"); A.ok((v.raiz.Position - p2.Character.HumanoidRootPart.Position).Magnitude < 5, "dino sobre o ladrão")
A.igual(v.vfx.centro.ProximityPrompt.Enabled, false, "sem prompt enquanto é levado"); A.ok(p2.Character:FindFirstChild("Highlight") ~= nil, "dono vê o ladrão destacado")
-- teleporte para a base: tem de esperar
ir(p2, L.base(j2.base) * (L.NASCER + V(0, 3, 0))); E.avancar(0.3); A.igual(d.dono, -1, "teleporte não entrega na hora")
-- raquete
ir(p2, V(0, 3, 0)); ir(p1, V(0, 3, 4)) -- p1 olha para -Z
local raq = p1.Backpack.Raquete; raq.Parent = p1.Character; raq.Activated:disparar(); A.igual(d.estado, "pedestal", "raquete derruba"); A.igual(p2.Character.Humanoid.WalkSpeed, 0, "tonto")
E.avancar(2); A.igual(p2.Character.Humanoid.WalkSpeed, 16, "volta ao normal"); mostrar("roubo e raquete")
-- roubo completo
ir(p1, V(0, 3, 0)); ir(p2, pos); E.remoto(p2, "RouboInicio", d.uid); E.avancar(1.6); E.remoto(p2, "RouboFim", d.uid); A.igual(d.estado, "carregado", "segundo roubo"); ir(p2, V(0, 3, 30)); E.avancar(12); A.igual(d.estado, "carregado", "segue na mão"); ir(p2, L.base(j2.base) * (L.NASCER + V(0, 3, 0))); E.avancar(1); A.igual(d.dono, -2, "entregou"); n:verificar()
-- base cheia: o motivo certo, e o dino não fica preso para sempre com quem não entrega
do
	local extra = n:nascer("rexito", nil, 1, Jogo.agora()); n:comprar(-1, extra.uid, 0, function() return 1 end, Jogo.agora()); E.avancar(2)
	local p = L.base(j1.base) * L.pedestal(extra.slot); ir(p2, p); j1.trancaAte = 0
	local guardados = table.clone(j2.slots); for i = 1, 8 do j2.slots[i] = j2.slots[i] or "cheio" end
	E.remoto(p2, "RouboInicio", extra.uid); A.ok(string.find(E.ultimo[p2][2], "cheia") ~= nil, "avisa que a base está cheia: " .. tostring(E.ultimo[p2][2]))
	E.avancar(1.6); E.remoto(p2, "RouboFim", extra.uid); A.ok(string.find(E.ultimo[p2][2], "Segure") == nil, "sem a mensagem enganosa de segurar o botão: " .. tostring(E.ultimo[p2][2]))
	for i = 1, 8 do j2.slots[i] = guardados[i] end
	E.avancar(2); E.remoto(p2, "RouboInicio", extra.uid); E.avancar(1.6); E.remoto(p2, "RouboFim", extra.uid); A.igual(extra.estado, "carregado", "roubou o terceiro")
	ir(p2, V(0, 3, 60)); E.avancar(50); A.igual(extra.estado, "carregado", "ainda dentro do prazo"); E.avancar(12); A.igual(extra.estado, "pedestal", "prazo esgotado: voltou ao dono")
	n:vender(-1, extra.uid, Jogo.agora()); E.avancar(1); mostrar("base cheia e prazo")
end
-- longe no celular: dino comum sai do Workspace e volta
do
	local x = An.visuais[d.uid]; E.camera.CFrame = rob.CFrame.new(0, 600, 0); E.avancar(1.2); A.igual(x.rig.modelo.Parent == nil, x.rig.dino.tier <= 4, "longe: some, a não ser do Lendário para cima")
	E.camera.CFrame = rob.CFrame.new(L.base(j2.base).Position); E.avancar(1.2); A.ok(x.rig.modelo.Parent ~= nil and x.vfx.pasta.Parent ~= nil, "perto: volta"); mostrar("ocultar")
end
-- tranca e expulsão
ir(p1, L.base(j2.base) * (L.NASCER + V(0, 3, 0))); ir(p2, L.base(j2.base) * (L.BOTAO + V(0, 3, 0))); E.avancar(0.6)
A.ok(j2.trancaAte > Jogo.agora(), "pisou e trancou"); A.ok(not L.dentro(j2.base, p1.Character.HumanoidRootPart.Position, 0), "intruso expulso"); E.avancar(1)
A.ok(E.Workspace.Mapa.Bases["Base" .. j2.base].Barreira.CanCollide, "barreira sólida para o outro cliente"); mostrar("tranca")
-- lixo nos remotes
for _, r in { "Comprar", "RouboInicio", "RouboFim", "Soltar", "Vender", "Renascer" } do
	for _, x in { 0 / 0, math.huge, "", string.rep("x", 1000), {}, true, d.uid } do E.remoto(p1, r, x); E.avancar(0.6) end; E.remoto(p1, r)
end
n:verificar(); mostrar("lixo nos remotes")
-- venda pelo prompt de outra pessoa: recusada; pelo dono: aceita
ir(p1, L.base(j2.base) * L.pedestal(d.slot)); E.remoto(p1, "Vender", d.uid); A.igual(d.dono, -2, "não vende o dos outros")
ir(p2, L.base(j2.base) * L.pedestal(d.slot)); E.remoto(p2, "Vender", d.uid); A.igual(n.dinos[d.uid], nil, "dono vende"); E.avancar(0.5); A.igual(An.visuais[d.uid], nil, "visual some")
-- interface: apertar todos os botões
for _, b in p1.PlayerGui.Interface:GetDescendants() do if b:IsA("TextButton") then b.MouseButton1Down:disparar(); b.MouseButton1Up:disparar(); b.Activated:disparar(); E.avancar(0.1) end end
E.avancar(4); mostrar("botões")
for _, b in p1.PlayerGui.Interface:GetDescendants() do if b:IsA("TextButton") and b.Face.Texto.Text ~= "X" then
	local esc = 1; local o = b; while o and o.ClassName ~= "ScreenGui" do local s = o:FindFirstChild("Escala") or o:FindFirstChildOfClass("UIScale"); if s then esc *= s.Scale end; o = o.Parent end
	A.ok(b.Size.Y.Offset * esc >= 55, `botão {b.Face.Texto.Text}: {b.Size.Y.Offset * esc} px num celular 844x390`)
end end
-- avisos raros, evento, renascimento, morte, saída
Jogo.avisar(nil, "raro", "SECRETO!", 8); j1.dinheiro = 1e9
n:comprar(-1, n:nascer("pescocao", nil, 1, Jogo.agora()).uid, 0, function() return 1 end, Jogo.agora()); E.avancar(2); E.remoto(p1, "Renascer"); A.igual(j1.renascimentos, 1, "renasceu"); E.avancar(1)
p1.Character.Humanoid.Died:disparar(); p1.CharacterRemoving:disparar(p1.Character); p1.Character:Destroy(); E.personagem(p1); E.avancar(2)
E.avancar(360, 1 / 10); A.ok(E.ReplicatedStorage.Jogo:GetAttribute("EventoNome") ~= nil, "evento aconteceu"); E.avancar(5); mostrar("evento")
E.sair(p2); E.avancar(2); n:verificar(); A.igual(E.Workspace.Mapa.Bases["Base" .. 2]:GetAttribute("Dono"), 0, "base liberada")
for i = 3, 7 do E.entrar(i, false) end; E.avancar(1); A.igual(E.expulso, nil, "seis cabem"); E.entrar(8, false); E.avancar(1); A.ok(E.expulso ~= nil, "o sétimo é recusado com aviso")
E.tarefa.spawn(E.aoFechar); E.avancar(3); mostrar("fechamento")
A.fim("integração")
