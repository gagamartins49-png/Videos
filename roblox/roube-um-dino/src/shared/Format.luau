--!strict
-- Números no jeito brasileiro: 950 · 1,2 mil · 3,4 M · 5 B
local Format = {}

local ESCALAS = {
	{ v = 1e15, s = " Qa" }, { v = 1e12, s = " T" }, { v = 1e9, s = " B" }, { v = 1e6, s = " M" }, { v = 1e3, s = " mil" },
}

function Format.numero(n: number): string
	if n ~= n or n == math.huge or n == -math.huge then
		return "0"
	end
	if n < 0 then
		return "-" .. Format.numero(-n)
	end
	for _, e in ESCALAS do
		if n >= e.v then
			-- arredonda para baixo: nunca mostrar mais dinheiro do que existe
			local x = math.floor(n / e.v * 10 + 1e-6) / 10
			if x >= 100 or x % 1 < 0.05 then
				return string.format("%d", math.floor(x)) .. e.s
			end
			return (string.gsub(string.format("%.1f", x), "%.", ",")) .. e.s
		end
	end
	return tostring(math.floor(n + 1e-6))
end

-- string.upper só conhece ASCII: "Lendário" viraria "LENDáRIO".
local ACENTOS = {
	["á"] = "Á", ["à"] = "À", ["â"] = "Â", ["ã"] = "Ã", ["é"] = "É", ["ê"] = "Ê", ["í"] = "Í", ["ó"] = "Ó", ["ô"] = "Ô", ["õ"] = "Õ", ["ú"] = "Ú", ["ç"] = "Ç",
}
function Format.maiusculas(s: string): string
	return (string.gsub(string.upper(s), "[\xC3][\x80-\xBF]", ACENTOS))
end

function Format.dinheiro(n: number): string
	return "$" .. Format.numero(n)
end

-- Renda por segundo: abaixo de 100 mostra a casa decimal (Rexito dourado rende 1,5, não 1).
function Format.renda(n: number): string
	if n < 100 and n % 1 >= 0.05 then
		return "$" .. (string.gsub(string.format("%.1f", math.floor(n * 10 + 1e-6) / 10), "%.", ",")) .. "/s"
	end
	return Format.dinheiro(n) .. "/s"
end

function Format.tempo(s: number): string
	s = math.max(0, math.ceil(s))
	if s < 60 then
		return s .. "s"
	end
	return string.format("%d:%02d", s // 60, s % 60)
end

return Format
