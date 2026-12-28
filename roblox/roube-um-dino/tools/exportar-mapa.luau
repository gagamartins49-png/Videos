--!nolint
-- Uso: lune run tools/exportar-mapa.luau saida.json — peças do mapa real, com um dino em cada pedestal inicial.
local fs = require("@lune/fs")
local serde = require("@lune/serde")
local process = require("@lune/process")
local roblox = require("@lune/roblox")
local carregar = require("../tests/carregador")
local Mapa = carregar("server/MapBuilder")
local Layout = carregar("shared/Layout")
local Builder = carregar("shared/DinoBuilder")
local Catalogo = carregar("shared/DinoCatalog")
local raiz = roblox.Instance.new("Folder")
Mapa.construir(raiz)
local pecas, total = {}, 0
local function por(part, cf)
	if part.Transparency >= 1 then return end
	local malha = part:FindFirstChildOfClass("SpecialMesh")
	local forma = if malha then "Elipse" elseif part.ClassName == "WedgePart" then "Cunha" elseif part.Shape.Name == "Ball" then "Bola" elseif part.Shape.Name == "Cylinder" then "Cilindro" else "Bloco"
	table.insert(pecas, { forma = forma, tam = { part.Size.X, part.Size.Y, part.Size.Z }, cf = { (cf or part.CFrame):GetComponents() }, cor = { part.Color.R, part.Color.G, part.Color.B }, mat = part.Material.Name, transp = part.Transparency, refl = 0 })
end
for _, p in raiz:GetDescendants() do
	if p:IsA("BasePart") then total += 1; por(p) end
end
local n = 0
for b = 1, 6 do
	for slot = 1, 18 do
		n += 1
		local rig = Builder.montar(Catalogo.LISTA[(n * 5) % 24 + 1].id)
		local cf = Layout.base(b) * roblox.CFrame.new(Layout.pedestal(slot))
		for _, p in rig.pecas do por(p.part, cf * p.part.CFrame) end
	end
end
for i = 0, 20 do
	local rig = Builder.montar(Catalogo.LISTA[(i * 7) % 24 + 1].id)
	local cf = Layout.naEsteira(i * 3 + 1, 4)
	for _, p in rig.pecas do por(p.part, cf * p.part.CFrame) end
end
fs.writeFile(process.args[1], serde.encode("json", pecas))
print("peças do mapa:", total, "| desenhadas com dinos:", #pecas)
