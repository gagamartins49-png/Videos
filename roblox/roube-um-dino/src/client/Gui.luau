--!strict
-- Peças de interface reutilizadas: cores, texto com contorno, botão "gordinho" e gradientes de raridade.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")
local Shared = ReplicatedStorage:WaitForChild("Shared")
local Raridades = require(Shared:WaitForChild("Raridades"))
local Format = require(Shared:WaitForChild("Format"))
local VfxBuilder = require(Shared:WaitForChild("VfxBuilder"))
local Sons = require(script.Parent.Sons)

local Gui = {}
local rgb = Color3.fromRGB

Gui.COR = {
	comprar = rgb(92, 214, 108), dinheiro = rgb(255, 214, 72), perigo = rgb(255, 86, 86), neutro = rgb(92, 120, 220),
	painel = rgb(252, 246, 255), texto = rgb(58, 44, 84), tinta = rgb(38, 28, 58), roxo = rgb(168, 110, 240),
}
Gui.TITULO = Enum.Font.LuckiestGuy
Gui.CORPO = Enum.Font.FredokaOne

function Gui.criar(classe: string, props: { [string]: any }, pai: Instance?): any
	local o = Instance.new(classe :: any) :: any
	for k, v in props do
		o[k] = v
	end
	if pai then
		o.Parent = pai
	end
	return o
end

function Gui.canto(pai: Instance, px: number?)
	Gui.criar("UICorner", { CornerRadius = UDim.new(0, px or 14) }, pai)
end

function Gui.texto(pai: Instance, texto: string, props: { [string]: any }): TextLabel
	local titulo = props.titulo == true
	local maximo = props.max or 32
	local contorno, noMundo = props.contorno, props.noMundo
	props.titulo, props.max, props.contorno, props.noMundo = nil, nil, nil, nil
	local t = Gui.criar("TextLabel", {
		BackgroundTransparency = 1, Font = if titulo then Gui.TITULO else Gui.CORPO, Text = texto, TextScaled = true,
		TextColor3 = Color3.new(1, 1, 1), Size = UDim2.fromScale(1, 1),
	}, pai) :: TextLabel
	for k, v in props do
		(t :: any)[k] = v
	end
	Gui.criar("UITextSizeConstraint", { MaxTextSize = maximo, MinTextSize = 8 }, t)
	if contorno ~= false then
		local tr = Gui.criar("UIStroke", { Thickness = if noMundo then 1.5 else 2.5, Color = Gui.COR.tinta, LineJoinMode = Enum.LineJoinMode.Round }, t)
		if noMundo then
			-- letreiro no mundo encolhe com a distância; o contorno tem de encolher junto (propriedade recente, daí o pcall)
			pcall(function()
				tr.StrokeSizingMode = Enum.StrokeSizingMode.ScaledSize
				tr.Thickness = 0.09
			end)
		end
	end
	return t
end

function Gui.botao(pai: Instance, texto: string, cor: Color3, props: { [string]: any }, aoClicar: () -> ()): (TextButton, TextLabel)
	local b = Gui.criar("TextButton", { Text = "", AutoButtonColor = false, BackgroundColor3 = cor:Lerp(Color3.new(), 0.3) }, pai) :: TextButton
	for k, v in props do
		(b :: any)[k] = v
	end
	Gui.canto(b, 16)
	local face = Gui.criar("Frame", { Size = UDim2.new(1, 0, 1, -5), BackgroundColor3 = Color3.new(1, 1, 1), BorderSizePixel = 0, Name = "Face" }, b)
	Gui.canto(face, 16)
	Gui.criar("UIGradient", { Rotation = 90, Color = ColorSequence.new(cor:Lerp(Color3.new(1, 1, 1), 0.22), cor) }, face)
	Gui.criar("UIStroke", { Thickness = 3, Color = cor:Lerp(Color3.new(), 0.45), ApplyStrokeMode = Enum.ApplyStrokeMode.Border }, b)
	local t = Gui.texto(face, texto, { Size = UDim2.new(1, -14, 1, -8), Position = UDim2.fromOffset(7, 4), max = 26, Name = "Texto" })
	local function desce(sim: boolean)
		TweenService:Create(face, TweenInfo.new(0.08), { Position = UDim2.fromOffset(0, if sim then 4 else 0) }):Play()
	end
	b.MouseButton1Down:Connect(function()
		desce(true)
	end)
	b.MouseButton1Up:Connect(function()
		desce(false)
	end)
	b.MouseLeave:Connect(function()
		desce(false)
	end)
	b.Activated:Connect(function()
		Sons.tocar("clique")
		aoClicar()
	end)
	return b, t
end

-- ===== nome da raridade =====
-- Tiers 1–3 cor lisa; 4–5 gradiente parado; 6–7 deslizando; 8 arco-íris girando.
local animados: { [UIGradient]: number } = {}

function Gui.pintarRaridade(rotulo: TextLabel, tier: number)
	local r = Raridades[tier]
	rotulo.Text = Format.maiusculas(r.nome)
	if tier <= 3 then
		rotulo.TextColor3 = r.cor
		return
	end
	rotulo.TextColor3 = Color3.new(1, 1, 1)
	local g = Instance.new("UIGradient")
	g.Color = if tier == 8
		then VfxBuilder.ARCO_IRIS
		else ColorSequence.new({
			ColorSequenceKeypoint.new(0, r.cor), ColorSequenceKeypoint.new(0.5, r.cor2), ColorSequenceKeypoint.new(1, r.cor),
		})
	g.Parent = rotulo
	if tier >= 6 then
		animados[g] = tier
		g.Destroying:Connect(function()
			animados[g] = nil
		end)
	end
end

function Gui.animarGradientes(t: number)
	for g, tier in animados do
		if tier == 8 then
			g.Rotation = (t * 60) % 360
		else
			g.Offset = Vector2.new((t % 2) - 1, 0)
		end
	end
end

function Gui.pop(o: GuiObject, forca: number?)
	local e = o:FindFirstChildOfClass("UIScale") or Gui.criar("UIScale", {}, o)
	e.Scale = forca or 1.12
	TweenService:Create(e, TweenInfo.new(0.15, Enum.EasingStyle.Quad), { Scale = 1 }):Play()
end

return Gui
