// Instantes da MESMA linha do tempo do vídeo, para o gerar_audio.py.
// Uso: node short_bts_parte3_chibi3d/eventos.mjs > short_bts_parte3_chibi3d/build/eventos.json
import * as L from './js/linha.js';
process.stdout.write(JSON.stringify({ fps: 30, eventos: L.EV, cenas: L.CENAS, pontos: L.PONTOS }));
