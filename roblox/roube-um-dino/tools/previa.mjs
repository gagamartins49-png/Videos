// Gera as folhas de contato. Uso: node tools/previa.mjs dados.json pasta-saida [modo] [ids,separados]
// Precisa de playwright e do three.js em ../../vendor. APROXIMA o Roblox: não é o motor real.
import { createRequire } from 'node:module';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const req = createRequire(import.meta.url);
let pw; try { pw = req('playwright'); } catch { pw = req(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright'); }
const AQUI = path.dirname(fileURLToPath(import.meta.url));
const [dados, saida, modo = 'tudo', ids = ''] = process.argv.slice(2);
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  const f = u === '/dados.json' ? dados : u === '/mapa.json' ? ids : u.startsWith('/vendor/') ? path.join(AQUI, '../../../vendor', path.basename(u)) : path.join(AQUI, 'previa.html');
  r.writeHead(200, { 'Content-Type': f.endsWith('js') ? 'text/javascript' : f.endsWith('json') ? 'application/json' : 'text/html' }); fs.createReadStream(f).pipe(r);
}).listen(0, '127.0.0.1');
await new Promise((r) => srv.on('listening', r));
const br = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const pg = await br.newPage({ viewport: { width: 1600, height: 1200 } });
pg.on('pageerror', (e) => console.log('ERRO', e.message)); pg.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && console.log(m.text()));
await pg.goto(`http://127.0.0.1:${srv.address().port}/`); await pg.waitForFunction(() => window.pronto, null, { timeout: 60000 });
const foto = async (nome, codigo, arg) => { const t = await pg.evaluate(codigo, arg); await pg.setViewportSize(t); await pg.screenshot({ path: path.join(saida, nome) }); console.log(nome); };
fs.mkdirSync(saida, { recursive: true });
if (modo === 'perto') {
  await foto('perto.png', async (l) => { const x = l.split(',').flatMap((i) => { const d = D.dinos.find((q) => q.id === i); return [35, 0, 90, 200].map((ang) => ({ d, ang, txt: d.nome })); }); await folha(x, 4, 480, 480); return { width: 1920, height: 480 * x.length / 4 }; }, ids);
} else if (modo === 'mapa') { // aqui o 4º argumento é o JSON de tools/exportar-mapa.luau
  await foto('mapa.png', async () => { await mapa([{ de: [150, 120, 190], para: [0, 0, 0] }, { de: [2, 9, 26], para: [-60, 3, 2], fov: 70 }, { de: [0, 12, -60], para: [0, 6, -132], fov: 70 }], 1400, 700); return { width: 1400, height: 2100 }; });
} else {
  const lote = async (nome, campo, tiers, vfx) => foto(nome, async ({ campo, tiers, vfx }) => { const l = D[campo].filter((d) => tiers.includes(d.tier)); const x = l.flatMap((d) => [{ d, ang: 35, txt: `${d.nome} (${D.tiers[d.tier - 1].nome})` }, { d, ang: 90 }]); await folha(x, 4, 400, 400, { vfx, escuro: vfx }); return { width: 1600, height: 400 * Math.ceil(x.length / 4) }; }, { campo, tiers, vfx });
  await lote('dinos-1-comum-incomum.png', 'dinos', [1, 2], false);
  await lote('dinos-2-raro-epico.png', 'dinos', [3, 4], false);
  await lote('dinos-3-lendario-a-secreto.png', 'dinos', [5, 6, 7, 8], false);
  await foto('escada-de-raridade.png', async () => { const x = ['rexito', 'plaquito', 'pescocao', 'gelossauro', 'cristaltops', 'galaxauro', 'solarex', 'primordio'].map((i) => { const d = D.dinos.find((q) => q.id === i); return { d, ang: 35, txt: `${d.tier}. ${D.tiers[d.tier - 1].nome}` }; }); await folha(x, 4, 480, 560, { vfx: true, escuro: true, dist: 27, alvo: 4.2, elev: 17, fov: 28 }); return { width: 1920, height: 1120 }; });
  await lote('vfx-lendario-a-secreto.png', 'dinos', [5, 6, 7, 8], true);
  await foto('mutacoes.png', async () => { const x = D.mutacoes.map((d) => ({ d, ang: 35, txt: `${d.nome} · ${d.mut}` })); await folha(x, 3, 420, 420); return { width: 1260, height: 1260 }; });
  if (await pg.evaluate(() => D.andando.length)) await foto('andando.png', async () => { const x = D.andando.map((d) => ({ d, ang: 70, txt: d.nome })); await folha(x, 6, 320, 320); return { width: 1920, height: 1280 }; });
}
await br.close(); srv.close();
