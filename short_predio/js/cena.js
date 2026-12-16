// ============================================================================
//  Cena 3D do Short "E se todos os fandoms de K-pop morassem no mesmo prédio por 30 dias?" (Projeto E se? #026)
//  Estilo: low poly estilizado e polido — formas arredondadas e chanfradas, sombreamento suave, céu em
//  degradê (hora dourada → anoitecer), luz global suave (PMREM do céu), sombras macias, névoa leve,
//  partículas no ar, oclusão de ambiente e profundidade de campo (pos.js).
//  Prédio "casa de bonecas": fachada com sacadas e bandeiras de cada fandom; nas cenas internas a fachada
//  sai e aparecem os andares (guerra de som), o elevador lotado, a fila do banheiro e o salão da reunião.
//  Síndico: robô cinza com placa laranja "?" (robo.js). Fãs: atleta v2 (roupa casual), sem rosto real.
// ============================================================================
import * as THREE from '../../vendor/three.module.min.js';
import * as L from './linha.js';
import { criarRobo } from './robo.js';
import { criarPos } from './pos.js';
import { fabricaAtleta, parado, andar, comemora, danca } from './atleta.js';

const { clamp, smooth, lerp, FANDOMS } = L;
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw && draw(c.getContext('2d'), w, h);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; tx.userData = { g: c.getContext('2d') };
  if (rep) { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(rep[0], rep[1]); } return tx;
}
function caixaR(w, h, d, r = 0.08, seg = 6) {
  const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
  const ix = w / 2 - r, iy = h / 2 - r, iz = d / 2 - r;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(clamp(v.x, -ix, ix), clamp(v.y, -iy, iy), clamp(v.z, -iz, iz)); v.sub(c).normalize().multiplyScalar(r).add(c); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
const F = 'Anton, Impact, sans-serif';
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const PELES = [0xe8c09a, 0xc8946a, 0x8a5a3a, 0xf0d0b0, 0xd8a878, 0x6a4028];
const ROOF = 18.15, NIVEL = (i) => i * L.ANDAR + 0.15;

export async function createScene({ width = 1080, height = 1920, quality = 1 }) {
  const W = Math.round(width * quality), H = Math.round(height * quality);
  const glCanvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  const pos = criarPos(THREE, renderer, W, H);
  const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 160);
  const scene = new THREE.Scene();
  const liso = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.62, metalness: 0, ...o });
  const mesh = (geo, mat, x, y, z, par = scene, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; par.add(m); return m; };
  const DOT = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const brilho = (cor, s, x, y, z, op = 0.5, par = scene) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: cor, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); sp.position.set(x, y, z); sp.scale.setScalar(s); par.add(sp); return sp; };

  // ------------------------------------------------------------ céu (hora dourada ↔ noite) + ambiente
  const ceuM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { ganho: { value: 1 }, noite: { value: 0 }, sol: { value: new THREE.Vector3(-0.6, 0.2, 0.55).normalize() } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float ganho; uniform float noite; uniform vec3 sol; varying vec3 vDir;
      void main(){ float y = clamp(vDir.y, -0.2, 1.0);
        vec3 hor = mix(vec3(1.0, 0.82, 0.68), vec3(0.40, 0.34, 0.60), noite), meio = mix(vec3(0.84, 0.76, 0.94), vec3(0.18, 0.18, 0.42), noite), top = mix(vec3(0.52, 0.66, 0.92), vec3(0.07, 0.08, 0.22), noite);
        vec3 c = mix(hor, meio, smoothstep(0.0, 0.25, y)); c = mix(c, top, smoothstep(0.25, 0.9, y));
        float s = max(dot(vDir, sol), 0.0); c += (1.0 - noite) * (vec3(1.0, 0.8, 0.52) * pow(s, 26.0) * 0.8 + vec3(1.0, 0.72, 0.48) * pow(s, 5.0) * 0.22);
        gl_FragColor = vec4(c * ganho, 1.0); }` });
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(140, 48, 24), ceuM); scene.add(ceu);
  scene.fog = new THREE.FogExp2(0xf0d4c4, 0.006);
  const envCena = new THREE.Scene(); envCena.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), ceuM));
  const chaoEnv = new THREE.Mesh(new THREE.CircleGeometry(9, 32), new THREE.MeshBasicMaterial({ color: 0xb8a088 })); chaoEnv.rotation.x = -Math.PI / 2; chaoEnv.position.y = -1; envCena.add(chaoEnv);
  ceuM.uniforms.ganho.value = 0.6; const pm = new THREE.PMREMGenerator(renderer); const envDia = pm.fromScene(envCena, 0.04).texture; ceuM.uniforms.noite.value = 1; const envNoite = pm.fromScene(envCena, 0.04).texture; ceuM.uniforms.noite.value = 0; ceuM.uniforms.ganho.value = 1;
  scene.environment = envDia;
  const hemi = new THREE.HemisphereLight(0xd8e0ff, 0xffd8b8, 0.3); scene.add(hemi);
  const sol = new THREE.DirectionalLight(0xffd8a8, 3.2); sol.castShadow = true; sol.shadow.mapSize.set(4096, 4096); sol.shadow.bias = -0.0003; sol.shadow.normalBias = 0.03;
  Object.assign(sol.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 90 }); scene.add(sol, sol.target);
  const preench = new THREE.DirectionalLight(0xc8d8ff, 0.45); scene.add(preench, preench.target);

  // ------------------------------------------------------------ chão, árvores, colinas, nuvens
  const pedra = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#e6d6c6'; g.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = ['#f2e6d8', '#eddfd0', '#f5ebdf'][(x * 3 + y) % 3]; rr(g, x * 128 + 4, y * 128 + 4, 120, 120, 12); g.fill(); } }, [8, 8]);
  mesh(new THREE.CircleGeometry(16, 96), liso(0xffffff, { map: pedra, roughness: 0.8 }), 0, 0, 0, scene, false).rotation.x = -Math.PI / 2;
  mesh(new THREE.RingGeometry(16, 140, 96), liso(0xa8d4a0, { roughness: 0.95 }), 0, -0.01, 0, scene, false).rotation.x = -Math.PI / 2;
  const copaM = [liso(0x9fd8a8), liso(0xf6c0d4), liso(0xa8d0a0), liso(0xd8c8f4)], troncoM = liso(0xb08a70);
  const arvore = (x, z, s) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); mesh(new THREE.CylinderGeometry(0.12 * s, 0.18 * s, 1.6 * s, 12), troncoM, 0, 0.8 * s, 0, g); const cm = copaM[Math.floor(hash(x * 7 + z) * 4)]; for (let k = 0; k < 4; k++) mesh(new THREE.IcosahedronGeometry((0.75 + 0.3 * hash(k + x)) * s, 3), cm, (hash(k + z) - 0.5) * 0.8 * s, (1.9 + 0.35 * (k % 2) + hash(k * 3 + x) * 0.4) * s, (hash(k + 9 + x) - 0.5) * 0.8 * s, g); return g; };
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2 + 0.1, r = 13 + hash(i) * 8; if (Math.sin(a) > 0.55 && Math.abs(Math.cos(a)) < 0.6) continue; arvore(Math.cos(a) * r, Math.sin(a) * r, 1.2 + hash(i + 2) * 0.7); }
  const colinaM = [liso(0x9ccfa0), liso(0xb8d8a8), liso(0xc8c8e8), liso(0xa8c8b8)];
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2 + hash(i) * 0.3, r = 48 + hash(i + 3) * 22; const c = mesh(new THREE.SphereGeometry(12 + hash(i + 5) * 10, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), colinaM[i % 4], Math.cos(a) * r, -1, Math.sin(a) * r, scene, false); c.scale.y = 0.5 + hash(i + 7) * 0.4; }
  const nuvemM = liso(0xfff6f0, { roughness: 0.9 });
  for (let n = 0; n < 12; n++) { const a = n / 12 * Math.PI * 2, g = new THREE.Group(); g.position.set(Math.cos(a) * 75, 28 + hash(n) * 14, Math.sin(a) * 75); g.lookAt(0, g.position.y, 0); scene.add(g); for (let k = 0; k < 6; k++) { const m = mesh(new THREE.SphereGeometry(3 + hash(k + n) * 2.5, 20, 14), nuvemM, (k - 3) * 2.8, hash(k * 2 + n) * 1.8, hash(k + 4) * 1.4, g, false); m.scale.y = 0.7; } }

  // ------------------------------------------------------------ o prédio (casca + andares internos)
  const predio = new THREE.Group(); scene.add(predio);
  const cascaM = liso(0xf6e6d6, { roughness: 0.7 });
  mesh(caixaR(0.3, 18.4, 6.3, 0.12), cascaM, -5.0, 9.1, 0, predio); mesh(caixaR(0.3, 18.4, 6.3, 0.12), cascaM, 5.0, 9.1, 0, predio); mesh(caixaR(10.3, 18.4, 0.3, 0.12), cascaM, 0, 9.1, -3.0, predio);
  for (let i = 0; i <= 6; i++) mesh(caixaR(10.4, 0.3, 6.4, 0.1), liso(i === 6 ? 0xe8d8ec : 0xfaf2ea, { roughness: 0.6 }), 0, i * 3, 0, predio);
  // paredes internas de cada nível (cor do fandom, pôsteres genéricos) + piso
  const paredeTex = (f, i) => canvasTex(1024, 360, (g, w, h) => {
    if (i === 0) { g.fillStyle = '#f4ebe0'; g.fillRect(0, 0, w, h); g.fillStyle = '#e6d8c8'; g.fillRect(0, h - 50, w, 50); return; }
    const fd = FANDOMS[f]; g.fillStyle = hex(fd.cor); g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.18)'; for (let x = 0; x < w; x += 48) g.fillRect(x, 0, 24, h);
    g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(0, h - 46, w, 46);
    for (let k = 0; k < 4; k++) { const x = 70 + k * 240, y = 70; g.fillStyle = '#fff'; rr(g, x, y, 150, 190, 14); g.fill(); g.fillStyle = hex(k % 2 ? fd.cor2 : fd.cor); rr(g, x + 12, y + 12, 126, 140, 10); g.fill(); g.fillStyle = '#fff'; g.font = `900 34px ${F}`; g.textAlign = 'center'; g.fillText(fd.nome, x + 75, y + 180); g.beginPath(); g.arc(x + 75, y + 70, 30, 0, 7); g.fill(); }
  });
  const pisoTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d8b898'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#d0ae8c' : '#dcc0a2'; g.fillRect(0, i * 32, w, 30); } }, [4, 3]);
  const salaLuz = [], interior = new THREE.Group(); predio.add(interior);
  for (let i = 0; i < 6; i++) {
    const y0 = NIVEL(i), f = i - 1;
    const pa = mesh(new THREE.PlaneGeometry(8.2, 2.7), liso(0xffffff, { map: paredeTex(f, i), roughness: 0.75 }), -0.7, y0 + 1.35, -2.84, interior, false);
    mesh(new THREE.PlaneGeometry(8.2, 5.6), liso(0xffffff, { map: pisoTex, roughness: 0.6 }), -0.7, y0 + 0.005, 0, interior, false).rotation.x = -Math.PI / 2;
    const ladoE = mesh(new THREE.PlaneGeometry(5.6, 2.7), liso(i === 0 ? 0xf0e4d6 : FANDOMS[f].cor, { roughness: 0.75 }), -4.84, y0 + 1.35, 0, interior, false); ladoE.rotation.y = Math.PI / 2;
    // parede do poço do elevador com porta
    mesh(caixaR(0.16, 2.7, 5.8, 0.05), liso(0xece4da), L.SHAFT, y0 + 1.35, 0, interior);
    mesh(caixaR(0.04, 2.1, 1.1, 0.02), liso(0xb8bcc4, { metalness: 0.6, roughness: 0.3 }), L.SHAFT - 0.09, y0 + 1.05, 0.2, interior, false);
    // luminária no teto + luz do andar
    mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 32), new THREE.MeshBasicMaterial({ color: 0xfff0d8, toneMapped: false }), -0.7, y0 + 2.83, 0, interior, false);
    const pl = new THREE.PointLight(0xffe2c0, 9, 10, 1.6); pl.position.set(-0.7, y0 + 2.5, 0.6); interior.add(pl); salaLuz.push(pl);
  }
  // poço do elevador (fundo cinza) + cabine
  mesh(new THREE.PlaneGeometry(1.5, 18), liso(0x9aa0aa), 4.2, 9, -2.84, interior, false);
  const cabine = new THREE.Group(); interior.add(cabine);
  const cabM = liso(0xd8dce4, { metalness: 0.5, roughness: 0.3 });
  mesh(caixaR(1.5, 0.1, 2.0, 0.03), cabM, 0, 0, 0, cabine); mesh(caixaR(1.5, 0.1, 2.0, 0.03), cabM, 0, 2.45, 0, cabine);
  mesh(caixaR(0.06, 2.45, 2.0, 0.02), cabM, -0.72, 1.22, 0, cabine); mesh(caixaR(0.06, 2.45, 2.0, 0.02), cabM, 0.72, 1.22, 0, cabine); mesh(caixaR(1.5, 2.45, 0.06, 0.02), cabM, 0, 1.22, -0.98, cabine);
  mesh(new THREE.PlaneGeometry(1.2, 0.06), new THREE.MeshBasicMaterial({ color: 0xfff4e0, toneMapped: false }), 0, 2.39, 0, cabine, false).rotation.x = Math.PI / 2;
  const portaE = mesh(caixaR(0.72, 2.3, 0.05, 0.02), liso(0xc8ccd4, { metalness: 0.6, roughness: 0.3 }), -0.36, 1.2, 1.0, cabine), portaD = mesh(caixaR(0.72, 2.3, 0.05, 0.02), liso(0xc8ccd4, { metalness: 0.6, roughness: 0.3 }), 0.36, 1.2, 1.0, cabine);
  const cabLuz = new THREE.PointLight(0xfff0e0, 4, 4, 1.5); cabLuz.position.set(0, 2.1, 0.3); cabine.add(cabLuz);
  // banheiro do 2º andar: porta na parede lateral esquerda
  const wcTex = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#2a6aa8'; rr(g, 4, 4, w - 8, h - 8, 20); g.fill(); g.fillStyle = '#fff'; g.font = `900 80px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('WC', w / 2, h / 2 + 4); });
  const wcG = new THREE.Group(); wcG.position.set(-4.78, NIVEL(2), -1.0); interior.add(wcG);
  mesh(caixaR(0.08, 2.2, 1.1, 0.03), liso(0xfaf6f0), 0, 1.1, 0, wcG); mesh(caixaR(0.1, 2.3, 1.2, 0.03), liso(0xe0d4c4), -0.02, 1.15, 0, wcG, false);
  mesh(new THREE.SphereGeometry(0.05, 12, 10), liso(0xd8b060, { metalness: 0.8, roughness: 0.3 }), 0.07, 1.05, 0.4, wcG, false);
  const wcPl = mesh(new THREE.PlaneGeometry(0.5, 0.25), liso(0xffffff, { map: wcTex }), 0.06, 2.45, 0, wcG, false); wcPl.rotation.y = Math.PI / 2;
  // caixas de som (uma por andar) + anéis de som
  const caixas = [], aneis = [];
  for (let f = 0; f < 5; f++) {
    const g = new THREE.Group(); g.position.set(1.7, NIVEL(f + 1), -1.6); interior.add(g);
    mesh(caixaR(0.9, 1.5, 0.7, 0.1), liso(0x2a2a32, { roughness: 0.5 }), 0, 0.75, 0, g);
    for (const [y, r] of [[1.12, 0.22], [0.5, 0.3]]) { mesh(new THREE.CylinderGeometry(r, r, 0.04, 32), liso(0x55555f, { roughness: 0.35 }), 0, y, 0.36, g, false).rotation.x = Math.PI / 2; mesh(new THREE.CylinderGeometry(r * 0.35, r * 0.35, 0.06, 24), liso(FANDOMS[f].cor), 0, y, 0.38, g, false).rotation.x = Math.PI / 2; }
    caixas.push(g);
    for (let k = 0; k < 3; k++) { const m = mesh(new THREE.TorusGeometry(1, 0.035, 8, 64), new THREE.MeshBasicMaterial({ color: FANDOMS[f].ls, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), 1.7, NIVEL(f + 1) + 0.9, -1.2, interior, false); aneis.push({ m, f, k }); }
  }
  // salão (térreo): cadeiras, púlpito e painel de votação
  const salaoG = new THREE.Group(); interior.add(salaoG);
  const painelTex = canvasTex(1024, 512); const pg = painelTex.userData.g;
  mesh(caixaR(4.6, 2.3, 0.12, 0.08), liso(0x2a2a36), -0.7, 1.75, -2.76, salaoG);
  mesh(new THREE.PlaneGeometry(4.36, 2.1), new THREE.MeshBasicMaterial({ map: painelTex, toneMapped: false }), -0.7, 1.75, -2.69, salaoG, false);
  mesh(caixaR(0.9, 1.1, 0.6, 0.1), liso(0x8a6a58, { roughness: 0.5 }), -0.7, 0.7, -1.6, salaoG);
  mesh(caixaR(0.94, 0.08, 0.64, 0.03), liso(0xa8866c), -0.7, 1.28, -1.6, salaoG);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) { const g = new THREE.Group(); g.position.set(-3.3 + c * 1.3, 0.15, 0.4 + r * 1.3); salaoG.add(g); mesh(caixaR(0.5, 0.08, 0.5, 0.03), liso(0xc8b098), 0, 0.46, 0, g); mesh(caixaR(0.5, 0.5, 0.07, 0.03), liso(0xc8b098), 0, 0.72, 0.22, g); for (const [dx, dz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.46, 8), liso(0x6a5a50), dx, 0.23, dz, g); }
  let painelChave = '';
  function desenhaPainel(t) {
    const fase = t < L.EV.voto ? 0 : t < L.EV.empate ? 1 : 2, n = fase === 0 ? 0 : Math.min(2, Math.floor((t - L.EV.voto) / 1.2) + 1);
    const chave = fase + ':' + n; if (chave === painelChave) return; painelChave = chave;
    const g = pg, w = 1024, h = 512; g.fillStyle = '#1c1c26'; g.fillRect(0, 0, w, h);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffd23f'; g.font = `900 64px ${F}`; g.fillText(fase === 0 ? 'REUNIÃO DE CONDOMÍNIO' : 'QUEM SAI DO PRÉDIO?', w / 2, 56);
    FANDOMS.forEach((fd, i) => { const y = 140 + i * 70; g.textAlign = 'right'; g.fillStyle = hex(fd.ls); g.font = `900 48px ${F}`; g.fillText(fd.nome, 300, y); g.fillStyle = 'rgba(255,255,255,0.12)'; rr(g, 330, y - 22, 560, 44, 12); g.fill(); g.fillStyle = hex(fd.cor); if (n > 0) { rr(g, 330, y - 22, 280 * n, 44, 12); g.fill(); } g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = `700 40px monospace`; if (n > 0) g.fillText(`${n}`, 910, y + 2); });
    if (fase === 2) { g.save(); g.translate(w / 2, 300); g.rotate(-0.08); g.fillStyle = 'rgba(255,59,59,0.92)'; rr(g, -260, -70, 520, 140, 18); g.fill(); g.fillStyle = '#fff'; g.font = `900 110px ${F}`; g.textAlign = 'center'; g.fillText('EMPATE', 0, 8); g.restore(); }
    painelTex.needsUpdate = true;
  }
  // fachada (some nas cenas internas)
  const fachada = new THREE.Group(); predio.add(fachada);
  const bandeiras = [];
  const fachadaTex = (f, i, mask) => canvasTex(1024, 300, (g, w, h) => {
    const cor = i === 0 ? '#f4e6d8' : hex(FANDOMS[f].cor);
    g.fillStyle = mask ? '#000' : cor; g.fillRect(0, 0, w, h);
    if (!mask) { g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(0, h - 26, w, 26); }
    const jan = i === 0 ? [[80, 60, 300, 210], [644, 60, 300, 210]] : [[60, 50, 220, 170], [400, 50, 220, 200], [744, 50, 220, 170]];
    for (const [x, y, ww, hh] of jan) { if (!mask) { g.fillStyle = '#fff8f0'; rr(g, x - 10, y - 10, ww + 20, hh + 20, 14); g.fill(); } const gr = g.createLinearGradient(0, y, 0, y + hh); if (mask) { gr.addColorStop(0, '#ffcf8a'); gr.addColorStop(1, '#ff9a5a'); } else { gr.addColorStop(0, '#9cc8e8'); gr.addColorStop(1, '#dcecf8'); } g.fillStyle = gr; rr(g, x, y, ww, hh, 8); g.fill(); if (!mask) { g.fillStyle = '#fff8f0'; g.fillRect(x + ww / 2 - 4, y, 8, hh); } }
    if (i === 0) { g.fillStyle = mask ? '#ffd8a0' : '#3a4a6a'; rr(g, 420, 40, 184, 260, 10); g.fill(); }
  });
  const janelasM = [];
  for (let i = 0; i < 6; i++) {
    const y0 = i * 3, f = i - 1;
    const m = liso(0xffffff, { map: fachadaTex(f, i, false), emissive: 0xffffff, emissiveMap: fachadaTex(f, i, true), emissiveIntensity: 0, roughness: 0.7 }); janelasM.push(m);
    mesh(caixaR(10.3, 2.86, 0.22, 0.08), m, 0, y0 + 1.5, 3.05, fachada);
    if (i === 0) continue;
    mesh(caixaR(3.6, 0.16, 1.1, 0.06), liso(0xfaf2ea), -2.6, y0 + 0.2, 3.65, fachada);
    mesh(caixaR(3.6, 0.9, 0.05, 0.03), new THREE.MeshPhysicalMaterial({ color: 0xd8ecf8, transparent: true, opacity: 0.35, roughness: 0.05 }), -2.6, y0 + 0.7, 4.18, fachada, false);
    mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.6, 8), liso(0xfaf6f0, { metalness: 0.5, roughness: 0.3 }), -2.6, y0 + 1.16, 4.18, fachada).rotation.z = Math.PI / 2;
    // bandeira do fandom
    const bTex = canvasTex(256, 160, (g, w, h) => { g.fillStyle = hex(FANDOMS[f].cor); g.fillRect(0, 0, w, h); g.fillStyle = hex(FANDOMS[f].cor2); g.fillRect(0, h - 34, w, 34); g.fillStyle = '#fff'; g.font = `900 70px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(FANDOMS[f].nome, w / 2, 62); });
    const pole = mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.9, 8), liso(0xe8e8ec, { metalness: 0.6, roughness: 0.3 }), 1.2, y0 + 1.6, 3.6, fachada); pole.rotation.x = 0.55;
    const geo = new THREE.PlaneGeometry(1.2, 0.75, 12, 4); geo.translate(0.6, 0, 0);
    const b = mesh(geo, liso(0xffffff, { map: bTex, side: THREE.DoubleSide, roughness: 0.8 }), 1.22, y0 + 2.2, 4.05, fachada, false); bandeiras.push({ b, base: Float32Array.from(geo.attributes.position.array), f });
  }
  const placaTex = canvasTex(1024, 160, (g, w, h) => { g.fillStyle = '#fff6ee'; rr(g, 4, 4, w - 8, h - 8, 30); g.fill(); g.fillStyle = '#7a5ac8'; g.font = `900 104px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('EDIFÍCIO FANDOM', w / 2, h / 2 + 4); });
  mesh(caixaR(4.4, 0.72, 0.12, 0.08), liso(0xffffff, { map: placaTex }), 0, 2.62, 3.2, fachada);
  const toldoTex = canvasTex(256, 64, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff6ee' : '#c9b6f2'; g.fillRect(i * 32, 0, 32, h); } });
  mesh(caixaR(2.4, 0.08, 1.2, 0.04), liso(0xffffff, { map: toldoTex }), 0, 2.15, 3.7, fachada).rotation.x = 0.22;
  // terraço: parapeito, varal de luzinhas, mesa de DJ
  const terraco = new THREE.Group(); terraco.position.y = ROOF; predio.add(terraco);
  const pisoT = canvasTex(256, 256, (g, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = ['#e8dcf4', '#f8e4ec', '#e4f0f8', '#f4ecdc'][(x + y * 2) % 4]; g.fillRect(x * 64, y * 64, 64, 64); } }, [3, 2]);
  mesh(new THREE.PlaneGeometry(10, 6), liso(0xffffff, { map: pisoT, roughness: 0.6 }), 0, 0.01, 0, terraco, false).rotation.x = -Math.PI / 2;
  mesh(caixaR(10.4, 0.8, 0.22, 0.08), liso(0xfaf2ea), 0, 0.4, -3.1, terraco); mesh(caixaR(0.22, 0.8, 6.4, 0.08), liso(0xfaf2ea), -5.1, 0.4, 0, terraco); mesh(caixaR(0.22, 0.8, 6.4, 0.08), liso(0xfaf2ea), 5.1, 0.4, 0, terraco);
  mesh(caixaR(10.4, 0.5, 0.22, 0.08), liso(0xfaf2ea), 0, 0.25, 3.1, terraco);
  mesh(caixaR(2.4, 0.9, 0.8, 0.1), liso(0x3a3a46, { roughness: 0.5 }), 0, 0.45, -2.2, terraco);
  for (const x of [-1.6, 1.6]) { mesh(caixaR(0.7, 1.2, 0.6, 0.08), liso(0x2a2a32), x, 0.6, -2.3, terraco); mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 24), liso(0x55555f), x, 0.75, -1.98, terraco, false).rotation.x = Math.PI / 2; }
  const bulbos = [];
  for (const [x0, z0, x1, z1] of [[-5, -3, 5, -3], [-5, 3, 5, 3], [-5, -3, -5, 3], [5, -3, 5, 3]]) {
    const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push(new THREE.Vector3(lerp(x0, x1, u), 2.6 - 0.5 * 4 * u * (1 - u), lerp(z0, z1, u))); }
    const curva = new THREE.CatmullRomCurve3(pts); mesh(new THREE.TubeGeometry(curva, 40, 0.012, 6), liso(0x5a4a4a), 0, 0, 0, terraco, false);
    for (let i = 1; i < 20; i += 1.4) { const p = curva.getPoint(i / 20); const m = mesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffc878, emissiveIntensity: 1.2 }), p.x, p.y - 0.06, p.z, terraco, false); bulbos.push({ m, s: brilho(0xffd8a0, 0.5, p.x, p.y - 0.06, p.z, 0.4, terraco), c: FANDOMS[Math.floor(i) % 5].ls }); }
  }
  for (const [x, z] of [[-5, -3], [5, -3], [-5, 3], [5, 3]]) mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.7, 10), liso(0xe8e4dc), x, 1.35, z, terraco);

  // ------------------------------------------------------------ síndico (robô) e fãs
  const R = criarRobo(THREE, caixaR); scene.add(R.root);
  const rachaTex = canvasTex(256, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#ffa040'); gr.addColorStop(1, '#ff7a1a'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); g.fillStyle = '#fff'; g.font = `900 200px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 14; g.strokeStyle = '#7a3000'; g.strokeText('?', 128, 138); g.fillText('?', 128, 138); g.strokeStyle = '#2a1000'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(30, 20); g.lineTo(100, 110); g.lineTo(80, 150); g.lineTo(150, 230); g.moveTo(100, 110); g.lineTo(190, 90); g.lineTo(240, 120); g.moveTo(80, 150); g.lineTo(20, 190); g.stroke(); });
  const placaOrig = R.placaMat.map;
  const faiscas = Array.from({ length: 10 }, () => brilho(0xffd060, 0.12, 0, -50, 0, 1));
  const A = fabricaAtleta(THREE);
  const ESTILOS = ['franja', 'longo', 'volume', 'curto', 'longo', 'franja', 'curto', 'longo', 'volume', 'franja'];
  const CABELOS = [0x2a1a14, 0x3a2418, 0xd8c8ff, 0x1a1410, 0xf4b8c8, 0x4a2a18, 0x16141a, 0xffd8a0, 0x2a1a14, 0x6a4a30];
  const fas = Array.from({ length: 10 }, (_, i) => { const fd = FANDOMS[i >> 1]; return A({ casual: true, camisa: i % 2 ? fd.cor : fd.cor2 === 0x24222a ? 0x24222a : fd.cor, camisa2: i % 2 ? 0xffffff : fd.cor2, estampa: i % 2 ? '♡' : null, calcao: [0x5a6a9a, 0x3a3a44, 0xf4eef8][i % 3], meiao: 0xffffff, meiaBaixa: true, chuteira: 0xfaf6f2, num: '', estilo: ESTILOS[i], cabelo: CABELOS[i], pele: PELES[(i * 7) % 6], olhos: 0x3a2418 }); });
  fas.forEach((a) => scene.add(a.root));
  const mkLS = (cor) => { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.24, 12), liso(0x3a3a44), 0, 0.1, 0, g); const bulb = mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshBasicMaterial({ color: cor, toneMapped: false }), 0, 0.27, 0, g, false); g.userData.glow = brilho(cor, 0.5, 0, 0.27, 0, 0.6, g); scene.add(g); return g; };
  const ls = fas.map((_, i) => mkLS(FANDOMS[i >> 1].ls));
  const lsExtra = Array.from({ length: 10 }, (_, i) => mkLS(FANDOMS[i % 5].ls));
  const por = (a, x, y, z, rot, p) => { a.root.visible = true; a.root.position.set(x, y, z); a.root.rotation.set(0, rot, 0); a.pose(p); };
  const naMao = (obj, a, dy = 0) => { a.root.updateMatrixWorld(true); a.maoR.getWorldPosition(obj.position); obj.position.y += dy; };
  const briga = (t, i) => { const w = t * 5 + i * 1.7; return { aRx: -1.2 - 0.4 * Math.sin(w), eR: 0.4 + 0.4 * Math.abs(Math.sin(w * 1.3)), aLz: 0.4 + 0.3 * Math.sin(w * 0.8), eL: 1.4, torso: 0.08, headY: 0.3 * Math.sin(w * 0.5), head: -0.1 }; };

  // ------------------------------------------------------------ partículas no ar
  const NPa = 260, paPos = new Float32Array(NPa * 3), paGeo = new THREE.BufferGeometry(); paGeo.setAttribute('position', new THREE.BufferAttribute(paPos, 3));
  const particulas = new THREE.Points(paGeo, new THREE.PointsMaterial({ map: DOT, color: 0xffe4b8, size: 0.09, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); particulas.frustumCulled = false; scene.add(particulas);

  function renderFrame(t) {
    const { nome, cam } = L.shot(t), b = L.beat(t);
    const corte = ['som', 'elevador', 'banheiro', 'reuniao'].includes(nome);
    // ---- clima: dia → anoitecer na festa; noite na guerra de som; dia na reunião
    const noite = nome === 'terraco' ? 0.75 * smooth(9, 16, t) : ['som', 'elevador', 'banheiro'].includes(nome) ? 0.9 : 0;
    ceuM.uniforms.noite.value = noite; scene.environment = noite > 0.5 ? envNoite : envDia;
    scene.fog.color.setRGB(lerp(0.94, 0.3, noite), lerp(0.83, 0.28, noite), lerp(0.77, 0.48, noite));
    sol.intensity = lerp(3.2, 0.25, noite); hemi.intensity = lerp(0.3, 0.14, noite); preench.intensity = lerp(0.45, 0.25, noite);
    janelasM.forEach((m) => (m.emissiveIntensity = 1.3 * noite));
    bulbos.forEach(({ m, s, c }, i) => { const on = nome === 'terraco'; m.material.emissiveIntensity = 1.0 + 2.5 * noite; s.material.opacity = on ? 0.3 + 0.6 * noite + 0.1 * Math.sin(t * 3 + i) : 0.2; if (on && t > 11) { s.material.color.setHex(c); } else s.material.color.setHex(0xffd8a0); });
    // ---- prédio: fachada x corte, luzes internas, tremida
    fachada.visible = !corte; interior.visible = corte || nome === 'terraco';
    salaLuz.forEach((l) => (l.visible = corte)); cabLuz.visible = nome === 'elevador';
    const tre = nome === 'som' ? smooth(L.EV.treme - 0.2, L.EV.treme + 0.3, t) : nome === 'elevador' ? 0.25 : 0;
    predio.position.set(0.05 * tre * Math.sin(t * 47), 0.02 * tre * Math.sin(t * 61), 0);
    bandeiras.forEach(({ b: bb, base }, k) => { const p = bb.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = base[i * 3]; p.array[i * 3 + 2] = 0.12 * (x / 1.2) * Math.sin(x * 4 - t * 5 + k); p.array[i * 3 + 1] = base[i * 3 + 1] - 0.05 * (x / 1.2) * (1 + Math.sin(t * 3 + k)); } p.needsUpdate = true; bb.geometry.computeVertexNormals(); });
    aneis.forEach(({ m, f, k }) => { const on = nome === 'som'; const u = ((t * 1.3 + k / 3 + f * 0.17) % 1); m.material.opacity = on ? 0.85 * (1 - u) * (0.6 + 0.4 * tre) : 0; m.scale.setScalar(0.3 + 2.4 * u); });
    caixas.forEach((g, f) => { const s = nome === 'som' ? 1 + 0.06 * Math.abs(Math.sin(t * 16 + f)) : 1; g.scale.set(s, s, s); });
    cabine.position.set(4.2, NIVEL(3) + (nome === 'elevador' ? -0.35 + 0.03 * Math.sin(t * 30) : 0), 0);
    const pf = nome === 'elevador' ? (t < L.EV.porta ? 1 : 0.66 + 0.34 * Math.cos((t - L.EV.porta) * 5)) : 1;   // portas: tentam fechar e voltam
    portaE.position.x = -0.36 - 0.34 * pf; portaD.position.x = 0.36 + 0.34 * pf;
    desenhaPainel(t); salaoG.visible = true;
    // ---- robô síndico
    const pm2 = t >= L.EV.racha && t < 55 ? rachaTex : placaOrig; if (R.placaMat.map !== pm2) { R.placaMat.map = pm2; R.placaMat.needsUpdate = true; }
    const off = nome === 'reuniao' && t > L.EV.desliga;
    R.olhoMat.color.setHex(off ? 0x1a1e26 : 0x8fe8ff); R.placaMat.emissiveIntensity = off ? 0 : 0.12;
    faiscas.forEach((s, i) => { if (!off || t > L.EV.desliga + 1.6) { s.position.y = -50; return; } const u = ((t - L.EV.desliga) * 2.2 + i * 0.17) % 1; s.position.set(-0.7 + (hash(i) - 0.5) * 0.4 + (hash(i + 3) - 0.5) * u * 0.8, 1.72 + 0.35 + u * 0.4 - u * u * 0.9, -1.85 + 0.2); s.material.opacity = 1 - u; });
    R.root.visible = true; R.root.rotation.set(0, 0, 0); R.root.scale.setScalar(1);
    if (nome === 'gancho' || nome === 'final' || nome === 'apresenta') { R.root.position.set(0.5, 0, 4.7); R.pose({ aRz: 2.5 + 0.3 * Math.sin(t * 7), eR: 0.6, headY: 0.15 * Math.sin(t), aLz: 0.15 }); }
    else if (nome === 'terraco') { R.root.position.set(0, ROOF, -1.55); R.pose({ y: -0.03 * Math.abs(Math.sin(b * Math.PI)), aLx: -1.0, aRx: -1.0 + 0.3 * Math.sin(b * Math.PI), eL: 1.0, eR: 1.0, head: 0.1 * Math.sin(b * Math.PI), aLz: 0.3, aRz: 0.3 }); }
    else if (nome === 'som') { R.root.position.set(-2.6, NIVEL(0), 0.8); R.pose({ aLx: -2.3, aRx: -2.3, eL: 2.3, eR: 2.3, aLz: 0.6, aRz: 0.6, head: 0.15 * Math.sin(t * 9), y: -0.02 * Math.abs(Math.sin(t * 9)) }); }
    else if (nome === 'reuniao') { R.root.position.set(-0.7, NIVEL(0) + 0.0, -2.15); R.pose(off ? { head: 0.7, torso: 0.3, aLz: 0.02, aRz: 0.02, eL: 0, eR: 0 } : t > L.EV.voto && t < L.EV.empate ? { aRx: -1.6, eR: 0.6, aRz: 0.3, aLz: 0.2, headY: 0.4 * Math.sin(t * 2) } : { aLx: -0.9, aRx: -0.9 - 0.3 * Math.sin(t * 6), eL: 1.0, eR: 1.0, aLz: 0.3, aRz: 0.3, headY: 0.3 * Math.sin(t * 1.7) }); }
    else R.root.visible = false;
    // ---- fãs
    fas.forEach((a) => (a.root.visible = false)); ls.forEach((l) => (l.visible = false)); lsExtra.forEach((l) => (l.visible = false));
    const comLS = (i, dy = -0.02) => { ls[i].visible = true; naMao(ls[i], fas[i], dy); ls[i].userData.glow.material.opacity = 0.35 + 0.55 * noite; };
    fas.forEach((a, i) => {
      const f = i >> 1;
      if (nome === 'gancho' || nome === 'final' || nome === 'apresenta') { por(a, -3.3 + (i % 2) * 1.2, (f + 1) * 3 + 0.28, 3.65, 0, { ...danca(t, i % 2, 0.6), aRz: -2.5 }); comLS(i); }
      else if (nome === 'terraco') { const ang = i / 10 * Math.PI * 2 + 0.3; por(a, Math.cos(ang) * 3.0, ROOF, 0.6 + Math.sin(ang) * 1.6, -ang * 0 + 0.2 * Math.sin(ang), danca(t, 0)); if (t > 10.5) comLS(i); }
      else if (nome === 'som') { por(a, -3.4 + (i % 2) * 1.3, NIVEL(f + 1), -0.6 + (i % 2) * 0.5, 0.25, { ...comemora(t, i), aRz: -2.7 }); comLS(i); }
      else if (nome === 'elevador' && i % 2 === 0) { const k = i >> 1; por(a, 4.2 + [-0.4, 0.35, -0.15, 0.4, -0.45][k], NIVEL(3) - 0.35 + 0.05, [-0.45, -0.55, 0.2, 0.35, 0.55][k], 0.15 * (k - 2), { ...parado(t, k), aLx: -0.5, aRz: -2.9, eR: 0.2, aLz: 0.5, head: k % 2 ? -0.15 : 0.1, headY: 0.3 * (k - 2) }); comLS(i, 0.05); }
      else if (nome === 'banheiro' && i % 2 === 1) { const k = i >> 1, x = -3.7 + k * 0.72 + (k === 1 ? 0.12 * Math.sin(t * 6) : 0); por(a, x, NIVEL(2), -1.0 + (k % 2) * 0.18, -Math.PI / 2 + (k > 0 ? 0.35 * Math.sin(t * 1.5 + k) : 0.6), k === 0 ? { ...parado(t), aLz: 1.3, aRz: -1.3, eL: 0.3, eR: 0.3, headY: 1.0 } : briga(t, k)); }
      else if (nome === 'reuniao') { const r = i % 2, c = i >> 1; const levanta = t > L.EV.voto && t < L.EV.desliga + 1.5; por(a, -3.3 + c * 1.3 + (r ? 0.15 : 0), NIVEL(0), 0.15 + r * 1.3, Math.PI + 0.25 * Math.sin(t * 1.3 + i) * (levanta ? 1 : 0.3), levanta ? (t > L.EV.empate ? { ...comemora(t, i), aRz: -2.7 } : briga(t, i)) : { ...parado(t, i), headY: 0.2 * Math.sin(t + i) }); if (levanta) comLS(i); }
    });
    if (nome === 'elevador') lsExtra.forEach((l, k) => { l.visible = true; l.position.set(4.2 + (hash(k) - 0.5) * 1.1, NIVEL(3) - 0.3 + 1.6 + hash(k + 3) * 0.6, (hash(k + 5) - 0.5) * 1.4); l.rotation.set((hash(k + 7) - 0.5) * 1.2, 0, (hash(k + 9) - 0.5) * 1.2); l.userData.glow.material.opacity = 0.8; });
    else lsExtra.forEach((l) => l.rotation.set(0, 0, 0));
    for (let i = 0; i < NPa; i++) { const ph = hash(i) * 6.28; paPos[i * 3] = (hash(i + 1) - 0.5) * 26 + 0.5 * Math.sin(t * 0.3 + ph); paPos[i * 3 + 1] = 0.3 + ((hash(i + 2) * 22 + t * (0.1 + 0.08 * hash(i + 4))) % 22); paPos[i * 3 + 2] = (hash(i + 3) - 0.5) * 22 + 0.5 * Math.cos(t * 0.25 + ph); }
    paGeo.attributes.position.needsUpdate = true; particulas.visible = !['elevador', 'banheiro', 'reuniao'].includes(nome);
    // ---- câmera, sol e pós
    camera.position.set(...cam[0]); camera.lookAt(...cam[1]); camera.fov = cam[2]; camera.updateProjectionMatrix();
    const foco = new THREE.Vector3(cam[1][0], 0, clamp(cam[1][2], -6, 6));
    sol.target.position.set(foco.x, Math.min(cam[1][1], 12), foco.z); sol.position.set(foco.x - 16, sol.target.position.y + 13, foco.z + 10);
    preench.target.position.copy(sol.target.position); preench.position.set(cam[0][0] + 4, cam[0][1] + 6, cam[0][2] + 6);
    ceu.position.copy(camera.position);
    const dist = Math.hypot(cam[0][0] - cam[1][0], cam[0][1] - cam[1][1], cam[0][2] - cam[1][2]);
    pos.render(scene, camera, { foco: cam[3] || dist, faixa: cam[4] || Math.max(3, dist * 0.75), maxBlur: 7 * (W / 1080) * (dist < 9 ? 1.2 : 0.8), aoRaio: 0.45, aoForca: 0.5 });
    return { canvas: glCanvas, info: { nome, noite: noite > 0.5, flash: 0 } };
  }
  return { renderFrame };
}
