--!nolint
-- Calcula os retângulos da interface de verdade em vários tamanhos de tela e confere que nada importante se cobre.
-- Área = o que sobra para um ScreenGui depois da barra do Roblox (58 px) e do entalhe do celular. Aproxima o layout do motor.
local A = require("./apoio")
local rob = require("@lune/roblox")
local V2 = rob.Vector2.new
local process = require("@lune/process")
local saida = {}
for _, T in { { "celular 844x390 com entalhe", 844, 390, 750, 332 }, { "celular 844x390", 844, 390, 844, 332 }, { "celular 667x375", 667, 375, 667, 317 }, { "tablet 1024x768", 1024, 768, 1024, 710 }, { "1280x720", 1280, 720, 1280, 662 }, { "1920x1080", 1920, 1080, 1920, 1022 } } do
	local E = require("./motor-falso").novo()
	E.servidor(); E.avancar(0.3); local p = E.entrar(-1, true); E.avancar(2)
	local tela = p.PlayerGui.Interface
	E.camera.ViewportSize = V2(T[2], T[3]); tela.AbsoluteSize = V2(T[4], T[5])
	local function ret(o, pai)
		local e = 1; for _, f in o:GetChildren() do if f.ClassName == "UIScale" then e *= f.Scale end end
		local tam = o.Size; local w, h = (tam.X.Scale * pai.w / pai.e + tam.X.Offset) * e * pai.e, (tam.Y.Scale * pai.h / pai.e + tam.Y.Offset) * e * pai.e
		local a = o.AnchorPoint; local x = pai.x + o.Position.X.Scale * pai.w + o.Position.X.Offset * pai.e - a.X * w
		return { x = x, y = pai.y + o.Position.Y.Scale * pai.h + o.Position.Y.Offset * pai.e - a.Y * h, w = w, h = h, e = e * pai.e }
	end
	local raiz = { x = 0, y = 0, w = T[4], h = T[5], e = 1 }
	local function medir(levando)
		p:SetAttribute("Carregando", if levando then "x" else ""); E.avancar(0.6)
		local r, filhos = {}, tela:GetChildren()
		for _, o in filhos do
			if o.ClassName == "Frame" or o.ClassName == "TextButton" then
				local q = ret(o, raiz)
				if o.Name == "Faixa" then r.faixa = q
				elseif o.Size.X.Offset == 230 then r.coluna = q
				elseif o.Size.X.Offset == 420 then r.evento = q
				elseif o.Size.X.Offset == 460 then r.dica = q
				elseif o.Size.X.Offset == 170 then if levando then r.soltar = q end
				elseif o.Size.X.Offset == 560 and o.Size.Y.Offset == 200 then -- pilha: só a parte que os avisos ocupam
					local n = 2; local h = (n * 44 + (n - 1) * 6) * q.e; r.avisos = { x = q.x, y = q.y + q.h - h, w = q.w, h = h, e = q.e }
				end
			end
		end
		-- botão de pulo e barra de ferramentas do Roblox
		if T[3] < 500 then r.pulo = { x = T[4] - 95, y = T[5] - 90, w = 70, h = 70, e = 1 } end
		r.ferramentas = { x = T[4] / 2 - 35, y = T[5] - 70, w = 70, h = 70, e = 1 }
		return r
	end
	for _, levando in { false, true } do
		local r = medir(levando); local nomes = {}
		for k in r do table.insert(nomes, k) end; table.sort(nomes); A.ok(#nomes >= 6, "achou os elementos")
		for i, a in nomes do
			local q = r[a]
			A.ok(q.x >= -1 and q.y >= -1 and q.x + q.w <= T[4] + 1 and q.y + q.h <= T[5] + 1, `{T[1]}: {a} sai da tela ({math.floor(q.x)},{math.floor(q.y)} {math.floor(q.w)}x{math.floor(q.h)})`)
			for j = i + 1, #nomes do
				local b = nomes[j]; local s = r[b]
				local ox, oy = math.min(q.x + q.w, s.x + s.w) - math.max(q.x, s.x), math.min(q.y + q.h, s.y + s.h) - math.max(q.y, s.y)
				A.ok(ox <= 1 or oy <= 1, `{T[1]}{if levando then " levando" else ""}: {a} cobre {b} ({math.floor(ox)}x{math.floor(oy)} px)`)
			end
			if a == "dica" or a == "avisos" then A.ok(q.e * 24 >= 11, `{T[1]}: letra de {a} com {q.e * 24} px`) end
		end
		table.insert(saida, { nome = T[1] .. (if levando then " (levando)" else ""), w = T[4], h = T[5], r = r })
	end
	A.igual(#E.erros, 0, T[1] .. " sem erros")
end
if process.args[1] then require("@lune/fs").writeFile(process.args[1], require("@lune/serde").encode("json", saida)) end
A.fim("interface em 6 telas")
