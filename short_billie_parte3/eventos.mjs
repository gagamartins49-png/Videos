// Instantes da MESMA linha do tempo do vídeo, para o gerar_audio.py.
// Uso: node short_billie_parte3/eventos.mjs > short_billie_parte3/build/eventos.json
import * as L from './js/linha.js';
process.stdout.write(JSON.stringify({ fps: 30, eventos: L.EV, flash: L.FLASH, cenas: L.CENAS, pontos: L.PONTOS }));
