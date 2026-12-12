// ============================================================================
//  Cena 3D do Short "E se os fãs de K-pop fossem num show da Billie Eilish (e vice-versa)?" (#028)
//  Arena coberta genérica: palco com telão de fundo, treliças e refletores, pista lotada (instanciada).
//  Modo "chill" (escuro, verde/azul, cantora sentada na beira do palco) e modo "K-pop" (colorido, 7 idols
//  sincronizados). Fãs em close com o atleta low-poly realista (moletom × roupa colorida + lightstick).
// ============================================================================
import * as THREE from '../../vendor/three.module.min.js';
import * as L from './linha.js';
import { fabricaAtleta, parado, andar, comemora, danca } from './atleta.js';

const { clamp, smooth, lerp } = L;
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw && draw(c.getContext('2d'), w, h);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; tx.userData = { g: c.getContext('2d') }; return tx;
}
const PELES = [0xe8c09a, 0xc8946a, 0x8a5a3a, 0xf0d0b0, 0xd8a878, 0x6a4028];

// ambiente de estúdio gerado por código (reflexos e luz de preenchimento suaves) — sem arquivos externos
function ambiente(THREE, renderer, cores) {
  const env = new THREE.Scene(); env.background = new THREE.Color(cores[0]);
  const painel = (c, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  painel(cores[1], 8, 3, 0, 7, 3); painel(cores[2], 5, 5, -7, 2, 1); painel(cores[3], 5, 5, 7, 2, -2); painel(0x101014, 30, 30, 0, -6, 0);
  const pm = new THREE.PMREMGenerator(renderer); const tex = pm.fromScene(env, 0.04).texture; pm.dispose(); return tex;
}

export async function createScene({ width = 1080, height = 1920, quality = 1 }) {
  const W = width, H = height;
  const glCanvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(Math.round(W * quality), Math.round(H * quality), false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  const ENV = ambiente(THREE, renderer, [0x10101a, 0xe8f0ff, 0xc8a8ff, 0xb8ffd0]);
  const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 300);
  const scene = new THREE.Scene(); scene.environment = ENV; scene.background = new THREE.Color(0x05040a); scene.fog = new THREE.FogExp2(0x07060e, 0.03);
  const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, flatShading: true, ...extra });
  const mesh = (geo, mat, x, y, z, par = scene, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; par.add(m); return m; };
  const DOT = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const brilho = (cor, s, x, y, z, op = 0.5, par = scene) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: cor, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); sp.position.set(x, y, z); sp.scale.setScalar(s); par.add(sp); return sp; };
  const dm = new THREE.Object3D(), corC = new THREE.Color();

  const hemi = new THREE.HemisphereLight(0x8a8ab8, 0x1a1a24, 0.5); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 80 }); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xffffff, 1.2); scene.add(rim, rim.target);

  // ------------------------------------------------------------ arena
  mesh(new THREE.PlaneGeometry(80, 80), std(0x141218, { roughness: 0.55 }), 0, 0, 0, scene, false).rotation.x = -Math.PI / 2;
  const palcoM = std(0x15151c, { metalness: 0.55, roughness: 0.25 });
  mesh(new THREE.BoxGeometry(18, 1.2, 7), palcoM, 0, 0.6, -10.5);
  const borda = mesh(new THREE.BoxGeometry(18.1, 0.07, 0.12), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.2 }), 0, 1.2, -7.0, scene, false);
  mesh(new THREE.BoxGeometry(20, 1.0, 0.4), std(0x222230), 0, 0.5, -6.6, scene, false);   // grade da pista
  for (const sx of [-1, 1]) { mesh(new THREE.BoxGeometry(0.45, 10, 0.45), std(0x3a3a48, { metalness: 0.6 }), sx * 9.4, 5, -13.6); mesh(new THREE.BoxGeometry(1.8, 3.2, 1.4), std(0x111116), sx * 8.2, 2.8, -8.0); }
  mesh(new THREE.BoxGeometry(19.2, 0.45, 0.45), std(0x3a3a48, { metalness: 0.6 }), 0, 9.8, -13.6);
  for (let i = 0; i < 20; i++) { const sx = i % 2 ? 1 : -1, z = -2 - Math.floor(i / 2) * 2.5; mesh(new THREE.BoxGeometry(6, 4 + (i % 3), 2.2), std(0x1c1a24), sx * 16, 1.5, z, scene, false); }   // arquibancadas laterais escuras
  const telaTex = canvasTex(1024, 576); const tg = telaTex.userData.g;
  const telao = mesh(new THREE.PlaneGeometry(18, 10.1), new THREE.MeshBasicMaterial({ map: telaTex }), 0, 6.3, -13.9, scene, false);
  const feixes = Array.from({ length: 8 }, (_, i) => { const g = new THREE.Group(); g.position.set(-8 + i * 2.3, 9.6, -13); const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); const cone = new THREE.Mesh(new THREE.ConeGeometry(1.6, 11, 20, 1, true), m); cone.position.y = -5.5; g.add(cone); scene.add(g); return { g, m }; });
  const luzes = [0, 1, 2, 3].map((i) => { const l = new THREE.PointLight(0xffffff, 0, 26, 1.3); l.position.set(-6 + i * 4, 6, -6); scene.add(l); return l; });
  const spotCantora = new THREE.SpotLight(0xffffff, 0, 20, 0.28, 0.6, 1.2); spotCantora.position.set(0, 10, -3); spotCantora.castShadow = false; scene.add(spotCantora, spotCantora.target);
  const haze = Array.from({ length: 12 }, (_, i) => brilho(0xffffff, 8 + 5 * hash(i + 5), -9 + i * 1.7, 2 + hash(i) * 4, -9 + hash(i + 3) * 4, 0.08));

  // ------------------------------------------------------------ pista lotada (instanciada)
  const NP = 1300, pts = [];
  for (let i = 0; i < NP; i++) { const x = (hash(i) - 0.5) * 26, z = -4.6 + hash(i + 5) * 26; if (Math.abs(x - L.GRUPO_K[0]) < 2.3 && Math.abs(z - L.GRUPO_K[1]) < 1.8) continue; if (Math.abs(x - L.GRUPO_B[0]) < 2.3 && Math.abs(z - L.GRUPO_B[1]) < 1.8) continue; pts.push([x, z, hash(i + 9) * 6, hash(i + 11)]); }
  const N = pts.length;
  const corpos = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.21, 0.42, 4, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }), N), cabs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), N), luzP = new THREE.InstancedMesh(new THREE.SphereGeometry(0.085, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), N);
  pts.forEach(([x, z, ph, r], k) => cabs.setColorAt(k, corC.set(PELES[k % 6])));
  scene.add(corpos, cabs, luzP);
  function atualizaPista(t, m, cx, cz, cy = 5) {
    const raio2 = cy < 3 ? 17 : 6.5;
    const b = L.beat(t), pulse = 0.5 + 0.5 * Math.abs(Math.sin(b * Math.PI));
    pts.forEach(([x, z, ph, r], k) => {
      // quem é quem: na 1ª parte, pista = fãs chill (escuros, celular); fãs de K-pop entram e a onda espalha lightsticks.
      const kpopFan = m === 'chill' ? r < 0.12 : m === 'virando' ? r < 0.85 : m === 'kpop' || m === 'balada' ? r < 0.88 : r < 0.6;
      const vira = (m === 'chill' && t > L.EV.onda) ? clamp((t - L.EV.onda - (z + 5) * 0.08) * 2) : 0;
      const temLS = kpopFan || vira > 0.5;
      const pulo = m === 'chill' ? (t > L.EV.grito ? 0.08 : 0.0) : m === 'balada' ? 0.0 : 0.16;
      const j = (kpopFan ? 1 : 0.35) * pulo * Math.abs(Math.sin(b * Math.PI + ph));
      corpos.setColorAt(k, corC.set(kpopFan ? [0xb89aff, 0xff8ac8, 0xffffff, 0x7a3ad8, 0x5ad8ff][k % 5] : [0x1e1e24, 0x2a2a32, 0x16161a, 0x34343e][k % 4]));
      const perto = (x - cx) * (x - cx) + (z - cz) * (z - cz) < raio2;   // some quem estiver colado na câmera
      dm.rotation.set(0, 0, 0); dm.scale.setScalar(perto ? 0.0001 : 1); dm.position.set(x, 0.43 + j, z); dm.updateMatrix(); corpos.setMatrixAt(k, dm.matrix);
      dm.position.set(x, 1.0 + j, z); dm.updateMatrix(); cabs.setMatrixAt(k, dm.matrix);
      const sw = temLS ? 0.3 * Math.sin(b * Math.PI * 0.5 + (m === 'chill' && t > L.EV.onda ? -z * 0.4 : ph)) : 0.05 * Math.sin(t + ph);
      dm.position.set(x + 0.2 + sw * 0.3, 1.5 + j + (temLS ? 0.08 * pulse : 0), z); dm.scale.setScalar(perto ? 0.0001 : temLS ? 1 + 0.3 * pulse : 0.6); dm.updateMatrix(); luzP.setMatrixAt(k, dm.matrix);
      luzP.setColorAt(k, corC.setHex(temLS ? (k % 2 ? 0xc8a8ff : 0xff9ad8) : 0xeaffd8));
    });
    corpos.instanceMatrix.needsUpdate = cabs.instanceMatrix.needsUpdate = luzP.instanceMatrix.needsUpdate = true; corpos.instanceColor.needsUpdate = luzP.instanceColor.needsUpdate = true;
  }

  // ------------------------------------------------------------ personagens
  const A = fabricaAtleta(THREE);
  const cantora = A({ moletom: true, camisa: 0x1c1c22, camisa2: 0x9aff3a, calcao: 0x1c1c22, meiao: 0xf0f0f0, meiaBaixa: true, chuteira: 0xf4f4f4, estilo: 'longo', cabelo: 0x0e0e10, raiz: 0x9aff3a, estampa: 'pingo', num: '', pele: 0xf0d4bc });
  scene.add(cantora.root);
  const mic = mesh(new THREE.CylinderGeometry(0.02, 0.014, 0.2, 8), std(0x222222, { metalness: 0.6, roughness: 0.3 }), 0, 0, 0); const micT = mesh(new THREE.SphereGeometry(0.035, 10, 8), std(0x777777, { metalness: 0.8, roughness: 0.3 }), 0, 0.1, 0, mic);
  const IDC = [[0xffffff, 0xb89aff], [0xff8ac8, 0xffffff], [0x5ad8ff, 0xffffff], [0xffd23a, 0x222222], [0xb89aff, 0xffffff], [0xffffff, 0xff8ac8], [0x7a3ad8, 0xffffff]];
  const idols = IDC.map(([c, c2], i) => { const a = A({ camisa: c, camisa2: c2, calcao: 0x1a1a24, meiao: 0x1a1a24, meiaBaixa: true, chuteira: 0xf4f4f4, num: '', nome: '', estilo: ['franja', 'volume', 'curto', 'franja', 'volume', 'curto', 'franja'][i], cabelo: [0xd8c8ff, 0x1a1410, 0xff9ac8, 0xf0e0a0, 0x101010, 0x8ad8ff, 0x3a2010][i], pele: PELES[i % 6] }); scene.add(a.root); return a; });
  const FORM = [[0, 0], [-1.1, 0.7], [1.1, 0.7], [-2.2, 1.4], [2.2, 1.4], [-3.3, 2.1], [3.3, 2.1]];
  const fansK = [0, 1, 2, 3, 4].map((i) => { const a = A({ camisa: [0xb89aff, 0xff8ac8, 0x5ad8ff, 0xffffff, 0xffd23a][i], camisa2: 0xffffff, calcao: [0x2a3a6a, 0x1a1a24, 0xd8c8ff, 0x8a8aa8, 0x2a3a6a][i], meiao: 0xffffff, meiaBaixa: true, chuteira: 0xf4f4f4, num: '', nome: '', estilo: ['longo', 'franja', 'volume', 'longo', 'curto'][i], cabelo: [0x2a1a12, 0x101010, 0xff9ac8, 0x6a3a2a, 0x1a1410][i], pele: PELES[(i + 1) % 6] }); scene.add(a.root); return a; });
  const fansB = [0, 1, 2, 3, 4].map((i) => { const a = A({ moletom: true, camisa: [0x1c1c22, 0x26262e, 0x1c1c22, 0x2e3a2a, 0x1c1c22][i], camisa2: 0x9aff3a, calcao: 0x1c1c22, meiao: 0x1c1c22, meiaBaixa: true, chuteira: 0x1a1a1a, num: '', estampa: i % 2 ? 'pingo' : null, estilo: ['longo', 'curto', 'longo', 'volume', 'longo'][i], cabelo: [0x0e0e10, 0x3a2010, 0x1a1410, 0x0e0e10, 0x5a3a20][i], raiz: i === 0 ? 0x9aff3a : null, pele: PELES[(i + 3) % 6] }); scene.add(a.root); return a; });
  const mkLS = () => { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.24, 8), std(0x18181c), 0, 0.1, 0, g); const bulb = mesh(new THREE.IcosahedronGeometry(0.07, 1), new THREE.MeshBasicMaterial({ color: 0xe0c8ff }), 0, 0.27, 0, g, false); g.userData.bulb = bulb; scene.add(g); return g; };
  const lsK = fansK.map(() => mkLS()), lsB = mkLS();
  const faixaTex = canvasTex(512, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#b07aff'; g.font = '900 70px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PROJETO DOS FÃS 💜', w / 2, h / 2 + 4); });
  const faixa = mesh(new THREE.PlaneGeometry(2.6, 0.65), new THREE.MeshStandardMaterial({ map: faixaTex, side: THREE.DoubleSide, roughness: 0.8 }), 0, 0, 0);
  const lagrimas = Array.from({ length: 10 }, () => brilho(0x9ad8ff, 0.06, 0, -9, 0, 0.9));
  const NC = 900, cPos = new Float32Array(NC * 3), cCol = new Float32Array(NC * 3);
  for (let i = 0; i < NC; i++) { corC.set([0xc8a8ff, 0xff8ac8, 0x9aff3a, 0xffffff, 0x1c1c22][i % 5]); cCol.set([corC.r, corC.g, corC.b], i * 3); }
  const cGeo = new THREE.BufferGeometry(); cGeo.setAttribute('position', new THREE.BufferAttribute(cPos, 3)); cGeo.setAttribute('color', new THREE.BufferAttribute(cCol, 3));
  const confete = new THREE.Points(cGeo, new THREE.PointsMaterial({ size: 0.1, vertexColors: true, transparent: true, depthWrite: false })); confete.frustumCulled = false; scene.add(confete);
  const por = (a, x, y, z, rot, p) => { a.root.visible = true; a.root.position.set(x, y, z); a.root.rotation.set(0, rot, 0); a.pose(p); };
  const naMao = (obj, a, dy = 0) => { a.root.updateMatrixWorld(true); a.maoR.getWorldPosition(obj.position); obj.position.y += dy; };

  // ------------------------------------------------------------ telão por modo
  let telaChave = '';
  function desenhaTela(m, t) {
    const chave = m + Math.floor(t * 6); if (chave === telaChave) return; telaChave = chave;
    const g = tg, w = 1024, h = 576; g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
    if (m === 'chill' || m === 'balada') {
      const gr = g.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w * 0.7); gr.addColorStop(0, m === 'balada' ? '#0a2a4a' : '#0c2a10'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = m === 'balada' ? '#8ad8ff' : '#9aff3a'; g.font = '900 120px Anton, Impact, sans-serif'; g.globalAlpha = 0.85 + 0.15 * Math.sin(t * 2); g.fillText(m === 'balada' ? '~ balada ~' : '~ shh ~', w / 2, h / 2); g.globalAlpha = 1;
      for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(154,255,58,0.25)'; g.fillRect((hash(k) * w + t * 20 * (1 + hash(k + 1))) % w, hash(k + 2) * h, 3, 3); }
    } else {
      const gr = g.createLinearGradient(0, 0, w, h); const ph = (t * 0.3) % 1; gr.addColorStop(0, '#ff5aa8'); gr.addColorStop(0.5, '#8a5ad8'); gr.addColorStop(1, '#3ae8ff'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let k = 0; k < 12; k++) { g.fillStyle = `rgba(255,255,255,${0.12 + 0.12 * Math.sin(t * 4 + k)})`; g.beginPath(); g.moveTo(w / 2, h / 2); g.arc(w / 2, h / 2, w, (k / 12) * Math.PI * 2 + t * 0.5, ((k + 0.5) / 12) * Math.PI * 2 + t * 0.5); g.fill(); }
      g.fillStyle = '#fff'; g.font = '900 140px Anton, Impact, sans-serif'; g.fillText(m === 'virando' ? 'K-POP MODE' : m === 'juntos' ? 'TODO MUNDO!' : 'WORLD TOUR', w / 2, h / 2);
    }
    telaTex.needsUpdate = true;
  }

  function renderFrame(t) {
    const { nome, cam } = L.shot(t), m = L.modo(t), b = L.beat(t);
    const escuro = m === 'chill' || m === 'balada';
    hemi.intensity = m === 'balada' ? 0.55 : escuro ? 0.35 : 0.7; scene.fog.density = escuro ? 0.035 : 0.022;
    key.intensity = m === 'balada' ? 1.7 : escuro ? 1.1 : 1.8; key.color.setHex(m === 'chill' ? 0xc8ffd8 : m === 'balada' ? 0xa8d8ff : 0xfff0f8);
    rim.color.setHex(m === 'chill' ? 0x5aff8a : m === 'balada' ? 0x5aa8ff : 0xff8ad8); rim.intensity = 1.6;
    desenhaTela(m, t);
    const coresK = [0xff5aa8, 0xb07aff, 0x3ae8ff, 0xffd23a];
    feixes.forEach((f, i) => { f.g.rotation.z = (escuro ? 0.15 : 0.5) * Math.sin(t * (escuro ? 0.5 : 1.4) + i * 1.1); f.g.rotation.x = 0.35 + 0.2 * Math.sin(t * 0.9 + i); f.m.color.setHex(m === 'chill' ? (i % 2 ? 0x5aff8a : 0x3a8aff) : m === 'balada' ? 0x5aa8ff : coresK[i % 4]); f.m.opacity = escuro ? 0.07 : 0.14; });
    luzes.forEach((l, i) => { l.color.setHex(m === 'chill' ? 0x3aff7a : m === 'balada' ? 0x3a8aff : coresK[i]); l.intensity = escuro ? 14 : 40 * (0.4 + 0.6 * (Math.floor(b) % 4 === i ? 1 : 0.3)); });
    haze.forEach((h, i) => { h.material.color.setHex(m === 'chill' ? 0x3aff7a : m === 'balada' ? 0x3a8aff : coresK[i % 4]); h.material.opacity = 0.06 + 0.04 * Math.sin(t * 0.7 + i); });
    borda.material.emissive.setHex(m === 'chill' ? 0x3aff7a : m === 'balada' ? 0x3a8aff : 0xff5aa8);
    atualizaPista(t, m, cam[0][0], cam[0][2], cam[0][1]);
    // ---- palco
    const palcoChill = t < 27.2;
    cantora.root.visible = palcoChill; mic.visible = palcoChill;
    if (palcoChill) {
      const levanta = smooth(L.EV.virou - 0.6, L.EV.virou + 0.4, t);
      if (levanta < 0.5) por(cantora, 0, 1.2 - 0.02, -7.25, 0, { lL: -1.45, lR: -1.3, kL: 1.6, kR: 1.35, y: -0.52, aRx: -1.2 - 0.25 * (t > L.EV.grito && t < 17.9 ? 0 : 1), eR: 1.9, aLx: 0.3, aLz: 0.35, eL: 0.4, torso: 0.18, head: -0.08 + 0.06 * Math.sin(t * 1.3), headY: t > L.EV.grito && t < 17.9 ? -0.9 * smooth(L.EV.grito, L.EV.grito + 0.4, t) : 0.15 * Math.sin(t * 0.6) });
      else por(cantora, 0, 1.2, -8.2, 0, { ...danca(t, 0, 0.5), aRx: -1.2, eR: 1.9 });
      naMao(mic, cantora, 0.05); mic.rotation.set(0.6, 0, 0.3);
      spotCantora.position.set(0, 10, -4); spotCantora.target.position.set(0, 1.2, -7.4); spotCantora.intensity = escuro ? 160 : 60; spotCantora.color.setHex(0xe8fff0);
    } else spotCantora.intensity = 0;
    idols.forEach((a, i) => { a.root.visible = !palcoChill; if (palcoChill) return; const [fx, fz] = FORM[i]; por(a, fx * 1.1, 1.2, -9.4 - fz * 0.9, 0, m === 'balada' ? { lL: -1.45, lR: -1.45, kL: 1.5, kR: 1.5, y: -0.5, aLx: -0.4, aRx: -0.4, eL: 0.5, eR: 0.5, head: 0.1 } : danca(t, i)); if (m === 'balada') a.root.position.y = 1.2 + 0.02; });
    if (m === 'balada') { spotCantora.position.set(0, 10, -5); spotCantora.target.position.set(0, 1.2, -9.5); spotCantora.intensity = 120; spotCantora.color.setHex(0xa8d8ff); }
    // ---- fãs de K-pop (1ª parte) e fãs chill (2ª parte)
    const [kx, kz] = L.GRUPO_K, [bx, bz] = L.GRUPO_B;
    const fasKVis = t >= 8.9 && t < 27.2, fasBVis = t >= 27.2;
    fansK.forEach((a, i) => {
      a.root.visible = fasKVis; lsK[i].visible = fasKVis && t > 8.9;
      if (!fasKVis) return;
      const ox = kx + (i - 2) * 0.75, oz = kz + (i % 2) * 0.7;
      const entra = clamp((t - L.EV.entram - i * 0.25) / 2.2);
      const x = lerp(ox - 7, ox, entra), z = lerp(oz + 2, oz, entra);
      const p = entra < 1 ? { ...andar(t, i), aRx: -1.6, eR: 1.2 } : t > L.EV.grito && t < 17.9 ? { ...comemora(t, i), aLz: 0.6, eL: 1.2 } : { ...danca(t, 0, 0.5), aRz: -2.5, aRx: 0, eR: 0.2 };
      por(a, x, 0, z, entra < 1 ? Math.PI / 2 : Math.PI + 0.2 * (i - 2) * 0.3, p);
      naMao(lsK[i], a, -0.02); lsK[i].rotation.set(0, 0, 0.2 * Math.sin(b * Math.PI + i));
      lsK[i].userData.bulb.material.color.setHex(i % 2 ? 0xc8a8ff : 0xff9ad8); lsK[i].userData.bulb.scale.setScalar(1 + 0.3 * Math.abs(Math.sin(b * Math.PI)));
    });
    faixa.visible = fasKVis && t > L.EV.entram + 1.6;
    if (faixa.visible) { faixa.position.set(kx + 0.1, 2.5 + 0.05 * Math.sin(t * 3), kz + 0.35); faixa.rotation.set(0, 0, 0.04 * Math.sin(t * 2)); }
    fansB.forEach((a, i) => {
      a.root.visible = fasBVis; if (!fasBVis) return;
      const x = bx + (i - 2) * 0.72, z = bz + (i % 2) * 0.6;
      let p;
      if (m === 'juntos') p = comemora(t, i);
      else if (nome === 'sussurro') p = { ...parado(t, i), aRx: -0.9 * smooth(37.2 + i * 0.3, 37.6 + i * 0.3, t), eR: 1.1, aRz: -0.2, head: -0.1, torso: 0.1 };
      else if (nome === 'vela' && i === 2) p = { aLx: -1.0, aRx: -1.0, eL: 1.3, eR: 1.3, aLz: 0.35, aRz: -0.35, head: 0.2 };
      else if (m === 'balada') p = { ...parado(t, i), aLx: -0.9, eL: 1.8, aLz: 0.7, head: 0.25, torso: 0.08, headY: 0.1 * Math.sin(t + i) };
      else p = { ...parado(t, i), torso: 0.12, head: 0.08 + 0.08 * Math.abs(Math.sin(b * Math.PI * 0.5)), aLx: -0.1, aRx: -0.1, eL: 0.7, eR: 0.7 };
      por(a, x, 0, z, Math.PI + 0.15 * (i - 2) * 0.4, p);
    });
    lsB.visible = fasBVis && t > L.EV.empresta && m !== 'juntos' ? true : m === 'juntos';
    if (lsB.visible) { naMao(lsB, fansB[2], -0.02); if (nome === 'vela') { lsB.rotation.set(0, 0, 0); lsB.userData.bulb.material.color.setHex(0xfff0c8); } else lsB.userData.bulb.material.color.setHex(0xc8a8ff); }
    // lágrimas na balada
    lagrimas.forEach((l, i) => { if (m !== 'balada' || t < L.EV.choro) { l.position.y = -9; return; } const a = fansB[i % 5]; a.root.updateMatrixWorld(true); const p = new THREE.Vector3(); a.head.getWorldPosition(p); const u = ((t - L.EV.choro) * 0.9 + i * 0.37) % 1; l.position.set(p.x + (i % 2 ? 0.04 : -0.04), p.y + 0.13 - u * 0.12, p.z - 0.1); l.material.opacity = 0.9 * (1 - u); });
    confete.visible = m === 'juntos' || nome === 'final';
    if (confete.visible) { for (let i = 0; i < NC; i++) { const alt = 9, fall = ((t - 50.2) * (0.9 + 0.6 * hash(i + 2)) + hash(i + 5) * alt) % alt; cPos[i * 3] = (hash(i) - 0.5) * 18; cPos[i * 3 + 1] = alt - fall; cPos[i * 3 + 2] = (hash(i + 7) - 0.5) * 14 + 1; } cGeo.attributes.position.needsUpdate = true; }
    // ---- câmera e luzes
    camera.position.set(...cam[0]); camera.lookAt(...cam[1]); camera.fov = cam[2]; camera.updateProjectionMatrix();
    const foco = new THREE.Vector3(cam[1][0], 0, clamp(cam[1][2], -10, 12)); const lado = Math.sign(cam[0][2] - cam[1][2]) || 1;
    key.target.position.copy(foco); key.position.set(foco.x + 8, 18, foco.z + 12 * lado);
    rim.target.position.copy(foco); rim.position.set(foco.x - 8, 10, foco.z - 14 * lado);
    renderer.render(scene, camera);
    return { canvas: glCanvas, info: { nome, noite: true } };
  }
  return { renderFrame };
}
