--!strict
-- Todos os números que dá para ajustar sem mexer na lógica.
-- Tempo em segundos, distância em studs.

local Config = {
	VERSAO_DADOS = 1,
	NOME_DATASTORE = "RoubeUmDino_v1",

	DINHEIRO_INICIAL = 100,
	FRACAO_VENDA = 0.4,

	ESTEIRA = {
		INTERVALO = 3, -- um dino novo a cada X segundos
		VELOCIDADE = 4,
		PREENCHER = 21, -- quantos dinos já estão na esteira quando o servidor recebe o primeiro jogador
		GARANTIA_MITICO = 15 * 60, -- sem tier >= 6 por esse tempo, o próximo é Mítico
	},

	BASE = {
		MAX_JOGADORES = 6,
		PEDESTAIS_INICIAIS = 8,
		PEDESTAIS_MAX = 18,
		TRANCA_DURACAO = 60,
		TRANCA_POR_RENASCIMENTO = 10,
		TRANCA_RECARGA = 20,
		TRANCA_AO_ENTRAR = 30,
	},

	COMPRA = { SEGURAR = 0.4, DISTANCIA = 11, VELOCIDADE_CAMINHADA = 14 },
	ROUBO = {
		SEGURAR = 1.5,
		DISTANCIA = 10,
		FOLGA_SERVIDOR = 5, -- tolerância de atraso de rede nas checagens de distância
		VELOCIDADE_NORMAL = 16,
		VELOCIDADE_CARREGANDO = 11,
		ALTURA_CARREGADO = 3.2,
		TEMPO_MAX = 60, -- sem entregar nesse tempo, o dino volta ao dono (ninguém prende o dino de outro para sempre)
	},
	VENDA = { SEGURAR = 1.2, DISTANCIA = 10 },
	RAQUETE = { RECARGA = 0.9, ALCANCE = 7, TONTURA = 1.5, IMUNIDADE = 3.5, EMPURRAO = 45 },

	-- Eventos globais: `peso` relativo no sorteio.
	EVENTOS = {
		INTERVALO = 6 * 60,
		DURACAO = 75,
		LISTA = {
			{ id = "meteoros", nome = "CHUVA DE METEOROS", texto = "Dinos raros aparecem 4x mais!", peso = 4 },
			{ id = "dourada", nome = "FEBRE DOURADA", texto = "Mutações aparecem 6x mais!", peso = 3 },
			{ id = "liquidacao", nome = "LIQUIDAÇÃO JURÁSSICA", texto = "Tudo na esteira com 30% de desconto!", peso = 3 },
		},
		METEOROS_MULTIPLICADOR = 4, -- sobre o peso dos tiers >= 4
		DOURADA_MULTIPLICADOR = 6,
		LIQUIDACAO_PRECO = 0.7,
	},

	-- Quem ficou sem nenhum dino e sem dinheiro para o mais barato recebe este mínimo.
	SOCORRO = 100,

	SALVAR = {
		AUTOSAVE = 90,
		TRAVA_EXPIRA = 5 * 60, -- trava de outro servidor mais velha que isso é considerada abandonada
		TENTATIVAS = 4,
	},

	-- Volume geral dos sons embutidos do Roblox (0 desliga tudo).
	VOLUME = 0.5,

	-- Monetização desligada de propósito: nenhum ID real aqui, nada é vendido por Robux.
	MONETIZACAO = { ATIVA = false, PASSES = {}, PRODUTOS = {} },
}

return Config
