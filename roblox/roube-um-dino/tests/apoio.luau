--!nolint
local process = require("@lune/process")
local A = { n = 0, falhas = 0 }
function A.ok(cond, nome)
	A.n += 1
	if not cond then A.falhas += 1; print("  FALHOU: " .. nome) end
end
function A.igual(a, b, nome) A.ok(a == b, `{nome} (esperado {b}, veio {a})`) end
function A.perto(a, b, nome) A.ok(math.abs(a - b) <= 1e-6 * math.max(1, math.abs(b)), `{nome} (esperado {b}, veio {a})`) end
function A.fim(titulo)
	print(`{titulo}: {A.n - A.falhas}/{A.n} verificações ok`)
	if A.falhas > 0 then process.exit(1) end
end
return A
