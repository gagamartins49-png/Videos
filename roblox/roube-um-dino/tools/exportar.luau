--!nolint
-- Uso (na pasta do projeto): lune run tools/exportar.luau saida.json
-- Monta cada dino com o DinoBuilder real e grava as peças em JSON para a prévia.
local fs = require("@lune/fs")
local CFrame = require("@lune/roblox").CFrame
local serde = require("@lune/serde")
local process = require("@lune/process")
local carregar = require("../tests/carregador")
local Catalogo = carregar("shared/DinoCatalog")
local Builder = carregar("shared/DinoBuilder")
local Raridades = carregar("shared/Raridades")

local function cor(c) return { c.R, c.G, c.B } end
local function exportar(id, mut, pose)
	local rig = Builder.montar(id, mut)
	local mundo
	if pose then
		local Pose = carregar("shared/Pose")
		mundo = Pose.juntasMundo(rig, CFrame.new(), Pose.calcular(rig, pose))
	end
	local pecas = {}
	for i, p in rig.pecas do
		local part = p.part
		local cf = if mundo then mundo[p.junta] * p.offset else part.CFrame
		local forma = if p.malha then "Elipse" elseif part.ClassName == "WedgePart" then "Cunha" elseif part.Shape.Name == "Ball" then "Bola" elseif part.Shape.Name == "Cylinder" then "Cilindro" else "Bloco"
		pecas[i] = {
			forma = forma, tam = { part.Size.X, part.Size.Y, part.Size.Z }, cf = { cf:GetComponents() }, cor = cor(part.Color),
			mat = part.Material.Name, transp = part.Transparency, refl = part.Reflectance, junta = rig.juntas[p.junta].nome, matiz = p.matiz,
		}
	end
	return { id = id, mut = mut, nome = rig.dino.nome, tier = rig.dino.tier, tema = rig.dino.tema, escala = rig.escala, altura = rig.altura, pecas = pecas }
end

local saida = { dinos = {}, andando = {}, mutacoes = {}, tiers = {} }
local temPose = fs.isFile("src/shared/Pose.luau")
for _, d in Catalogo.LISTA do
	table.insert(saida.dinos, exportar(d.id, nil))
	if temPose then
		table.insert(saida.andando, exportar(d.id, nil, { t = 0.5, dt = 0, fase = 0, andar = 1, fasePasso = 1.2, velocidade = 5, olhar = 0, mandibula = 0.7, carregado = false }))
	end
end
for _, id in { "rexito", "plaquito", "pescocao" } do
	for _, m in Catalogo.MUTACOES do table.insert(saida.mutacoes, exportar(id, m.id)) end
end
for i, t in Raridades do
	saida.tiers[i] = { nome = t.nome, cor = cor(t.cor), cor2 = cor(t.cor2), vfx = t.vfx }
end
fs.writeFile(process.args[1], serde.encode("json", saida))
local maior, texto = 0, {}
for _, d in saida.dinos do maior = math.max(maior, #d.pecas); table.insert(texto, d.id .. "=" .. #d.pecas) end
print("peças por dino:", table.concat(texto, " "), "| máximo", maior)
