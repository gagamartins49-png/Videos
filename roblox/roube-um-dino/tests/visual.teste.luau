--!nolint
-- Verificações geométricas dos 24 dinos e do mapa (o que dá para provar sem olhar).
local A = require("./apoio")
local carregar = require("./carregador")
local Cat, B, Pose, L = carregar("shared/DinoCatalog"), carregar("shared/DinoBuilder"), carregar("shared/Pose"), carregar("shared/Layout")
local rob = require("@lune/roblox")
local function chave(p, cf, espelho)
	local s = p.Size
	return string.format("%.2f|%.2f|%.2f|%.2f|%.2f|%.2f", (if espelho then -cf.X else cf.X) + 0.0001, cf.Y, cf.Z, s.X, s.Y, s.Z)
end
for _, d in Cat.LISTA do
	local rig = B.montar(d.id, nil)
	A.ok(#rig.pecas <= 60, `{d.id}: {#rig.pecas} peças (máx. 60)`)
	A.ok(#rig.juntas <= 16, d.id .. " juntas")
	-- simetria: toda peça fora do eixo tem gêmea
	local pos = {}
	for _, p in rig.pecas do pos[chave(p.part, p.part.CFrame)] = true end
	local minY, transp = math.huge, 0
	for _, p in rig.pecas do
		local cf = p.part.CFrame
		if math.abs(cf.X) > 0.3 * rig.escala then
			local k1 = chave(p.part, cf, true)
			local ok = pos[k1]
			if not ok then -- tolera arredondamento na 2ª casa
				for _, q in rig.pecas do
					local c2 = q.part.CFrame
					if math.abs(c2.X + cf.X) < 0.02 and math.abs(c2.Y - cf.Y) < 0.02 and math.abs(c2.Z - cf.Z) < 0.02 then ok = true; break end
				end
			end
			A.ok(ok, `{d.id}: {p.part.Name} sem gêmea`)
		end
		if p.malha then
			local x, y, z = select(4, cf:GetComponents()), 0, 0
			local _, _, _, r00, r01, r02, r10, r11, r12 = cf:GetComponents()
			local s = p.part.Size / 2
			minY = math.min(minY, cf.Y - math.sqrt((r10 * s.X) ^ 2 + (r11 * s.Y) ^ 2 + (r12 * s.Z) ^ 2))
			A.ok(p.part.Material.Name ~= "Glass", d.id .. ": vidro em SpecialMesh")
		end
		if p.part.Transparency > 0 then transp += 1 end
		A.ok(p.part.Anchored and not p.part.CanCollide and not p.part.CanQuery and not p.part.CanTouch, d.id .. ": peça solta")
	end
	if d.id == "assombrauro" then
		A.ok(minY > 0.2 and minY < 0.8, `{d.id} flutua de propósito ({minY})`)
	else
		A.ok(minY > -0.08 and minY < 0.08, `{d.id}: pés no chão ({minY})`)
	end
	A.ok(transp <= 14, `{d.id}: {transp} peças translúcidas`)
	-- pose neutra remonta exatamente o modelo
	local ident = {}
	for i in rig.juntas do ident[i] = rob.CFrame.new() end
	local m = Pose.juntasMundo(rig, rob.CFrame.new(), ident)
	local pior = 0
	for _, p in rig.pecas do pior = math.max(pior, ((m[p.junta] * p.offset).Position - p.part.CFrame.Position).Magnitude) end
	A.ok(pior < 1e-3, d.id .. ": juntas remontam o modelo")
	-- nenhuma pose gera NaN nem afunda o pé mais que 0,25
	local fundo = 0
	for t = 0, 40 do
		local w = Pose.juntasMundo(rig, rob.CFrame.new(), Pose.calcular(rig, { t = t * 0.13, fase = 1, andar = 1, fasePasso = t * 0.4, olhar = 0.3, mandibula = 0.5, carregado = t % 9 == 0 }))
		for _, p in rig.pecas do
			local cf = w[p.junta] * p.offset
			A.ok(cf.X == cf.X and cf.Position.Magnitude < 30, d.id .. " pose válida")
			if p.malha and t % 9 ~= 0 then
				local _, _, _, _, _, _, r10, r11, r12 = cf:GetComponents()
				local s = p.part.Size / 2
				fundo = math.min(fundo, cf.Y - math.sqrt((r10 * s.X) ^ 2 + (r11 * s.Y) ^ 2 + (r12 * s.Z) ^ 2))
			end
		end
	end
	A.ok(fundo > -0.25 * rig.escala, string.format("%s: pé afunda %.2f ao andar", d.id, fundo))
	for _, mut in Cat.MUTACOES do A.ok(B.montar(d.id, mut.id) ~= nil, "mutação") end
end

-- mapa
for b = 1, 6 do
	for s = 1, 18 do
		local p = L.base(b) * L.pedestal(s)
		A.ok(L.dentro(b, p, 0), "pedestal dentro da base")
		for o = 1, 6 do if o ~= b then A.ok(not L.dentro(o, p, 0), "bases não se sobrepõem") end end
		local r = L.rota(b, s, -100)
		local c = L.comprimento(r)
		A.ok((L.naRota(b, r, c + 5).Position - p).Magnitude < 1e-2, "rota termina no pedestal")
		A.ok((L.naRota(b, r, 0).Position - rob.Vector3.new(0, 0.6, -100)).Magnitude < 1e-2, "rota começa na esteira")
	end
	local cf = L.base(b)
	A.ok((cf.Position + cf.LookVector * 24).X * cf.Position.X < 1, "frente da base olha para a esteira")
	A.ok(not L.dentro(b, L.fora(b).Position, 0), "expulsão leva para fora")
	A.ok(L.dentro(b, cf * L.NASCER, 0), "nasce dentro")
end
A.ok(L.naEsteira(0, 4) ~= nil and L.naEsteira(67, 4) == nil, "esteira acaba")
A.ok(L.naEsteira(1, 4).LookVector.Z > 0.99, "dino anda de frente")
A.fim("visual e mapa")
