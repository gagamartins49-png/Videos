// ============================================================================
//  Cena 3D do Short "E se a temperatura caísse 30 graus em 1 hora?" (Projeto E se? #027)
//  Estilo: low poly estilizado e polido — formas arredondadas e chanfradas, sombreamento suave, céu em
//  degradê (verão dourado → frente fria azulada), luz global suave (PMREM), sombras macias, névoa,
//  partículas, oclusão de ambiente e profundidade de campo (pos.js).
//  Rua de cidade brasileira: sobrados coloridos com venezianas e telhado de barro, caixa d'água azul,
//  calçadão de ondas, coqueiros, carros, termômetro de rua (LED) e um termômetro gigante na praça.
//  Robô de testes cinza com placa laranja "?" (robo.js). Pessoas: atleta v2 de roupa de verão.
// ============================================================================
import * as THREE from '../../vendor/three.module.min.js';
import * as L from './linha.js';
import { criarRobo } from './robo.js';
import { criarPos } from './pos.js';
import { fabricaAtleta, parado, andar } from './atleta.js';

const { clamp, smooth, lerp } = L;
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw && draw(c.getContext('2d'), w, h);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; tx.userData = { g: c.getContext('2d'), c };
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
const BRANCO = new THREE.Color(0xeef4fb);

export async function createScene({ width = 1080, height = 1920, quality = 1 }) {
  const W = Math.round(width * quality), H = Math.round(height * quality);
  const glCanvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  const pos = criarPos(THREE, renderer, W, H);
  const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 170);
  const scene = new THREE.Scene();
  const liso = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.62, metalness: 0, ...o });
  const mesh = (geo, mat, x, y, z, par = scene, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; par.add(m); return m; };
  const DOT = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const brilho = (cor, s, x, y, z, op = 0.5, par = scene, add = true) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: cor, transparent: true, opacity: op, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false })); sp.position.set(x, y, z); sp.scale.setScalar(s); par.add(sp); return sp; };
  // materiais que congelam: guardam a cor original e vão para o branco-gelo com a geada
  const gelaveis = [];
  const gela = (m, k = 0.85) => { gelaveis.push({ m, c0: m.color.clone(), k, r0: m.roughness }); return m; };

  // ------------------------------------------------------------ céu (verão dourado ↔ frente fria) + ambiente
  const ceuM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { ganho: { value: 1 }, frio: { value: 0 }, sol: { value: new THREE.Vector3(-0.6, 0.25, 0.55).normalize() } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float ganho; uniform float frio; uniform vec3 sol; varying vec3 vDir;
      void main(){ float y = clamp(vDir.y, -0.2, 1.0);
        vec3 hor = mix(vec3(1.0, 0.84, 0.66), vec3(0.86, 0.90, 0.95), frio), meio = mix(vec3(0.90, 0.82, 0.90), vec3(0.70, 0.78, 0.90), frio), top = mix(vec3(0.50, 0.70, 0.96), vec3(0.50, 0.60, 0.78), frio);
        vec3 c = mix(hor, meio, smoothstep(0.0, 0.25, y)); c = mix(c, top, smoothstep(0.25, 0.9, y));
        float s = max(dot(vDir, sol), 0.0); c += (1.0 - frio) * (vec3(1.0, 0.82, 0.55) * pow(s, 26.0) * 0.9 + vec3(1.0, 0.74, 0.48) * pow(s, 5.0) * 0.25) + frio * vec3(0.9, 0.95, 1.0) * pow(s, 8.0) * 0.12;
        gl_FragColor = vec4(c * ganho, 1.0); }` });
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(150, 48, 24), ceuM); scene.add(ceu);
  scene.fog = new THREE.FogExp2(0xf4d8c0, 0.006);
  const envCena = new THREE.Scene(); envCena.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), ceuM));
  const chaoEnv = new THREE.Mesh(new THREE.CircleGeometry(9, 32), new THREE.MeshBasicMaterial({ color: 0xb8a088 })); chaoEnv.rotation.x = -Math.PI / 2; chaoEnv.position.y = -1; envCena.add(chaoEnv);
  ceuM.uniforms.ganho.value = 0.6; const pm = new THREE.PMREMGenerator(renderer); const envQuente = pm.fromScene(envCena, 0.04).texture;
  ceuM.uniforms.frio.value = 1; chaoEnv.material.color.setHex(0xc8d0d8); const envFrio = pm.fromScene(envCena, 0.04).texture; ceuM.uniforms.frio.value = 0; ceuM.uniforms.ganho.value = 1;
  scene.environment = envQuente;
  const hemi = new THREE.HemisphereLight(0xd8e0ff, 0xffd8b8, 0.3); scene.add(hemi);
  const sol = new THREE.DirectionalLight(0xffd8a8, 3.2); sol.castShadow = true; sol.shadow.mapSize.set(4096, 4096); sol.shadow.bias = -0.0003; sol.shadow.normalBias = 0.03;
  Object.assign(sol.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 90 }); scene.add(sol, sol.target);
  const preench = new THREE.DirectionalLight(0xc8d8ff, 0.45); scene.add(preench, preench.target);

  // ------------------------------------------------------------ rua, calçada, calçadão de ondas, grama
  const asfTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#6a6a74'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},0.06)`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); } g.fillStyle = '#f4e8c8'; for (let x = 0; x < w; x += 128) g.fillRect(x + 20, h / 2 - 6, 70, 12); }, [8, 1]);
  mesh(new THREE.PlaneGeometry(64, 6), liso(0xffffff, { map: asfTex, roughness: 0.85 }), 0, 0, 0, scene, false).rotation.x = -Math.PI / 2;
  const calcTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e4d8cc'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,100,90,0.25)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } }, [32, 1]);
  const calcM = gela(liso(0xffffff, { map: calcTex, roughness: 0.8 }), 0.35);
  mesh(caixaR(64, 0.16, 2.0, 0.05, 2), calcM, 0, 0.08, -4.0, scene);
  mesh(caixaR(64, 0.18, 0.25, 0.06, 2), liso(0xd8d0c8), 0, 0.09, -3.0, scene); mesh(caixaR(64, 0.18, 0.25, 0.06, 2), liso(0xd8d0c8), 0, 0.09, 3.0, scene);
  // calçadão de ondas (pedra portuguesa) na praça
  const ondaTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#f2ebe2'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a3a40';
    for (let k = -1; k < 5; k++) { g.beginPath(); for (let x = 0; x <= w; x += 4) { const y = k * 128 + 64 + 34 * Math.sin(x / w * Math.PI * 2); x === 0 ? g.moveTo(x, y) : g.lineTo(x, y); } for (let x = w; x >= 0; x -= 4) { const y = k * 128 + 64 + 30 + 34 * Math.sin(x / w * Math.PI * 2); g.lineTo(x, y); } g.closePath(); g.fill(); }
    g.globalAlpha = 0.18; for (let i = 0; i < 4000; i++) { g.fillStyle = Math.random() < 0.5 ? '#000' : '#fff'; g.fillRect(Math.random() * w, Math.random() * h, 5, 5); } }, [12, 3]);
  const ondaM = gela(liso(0xffffff, { map: ondaTex, roughness: 0.75 }), 0.55);
  mesh(new THREE.PlaneGeometry(64, 14), ondaM, 0, 0.02, 10.1, scene, false).rotation.x = -Math.PI / 2;
  const gramaM = gela(liso(0x9fd09a, { roughness: 0.95 }), 0.9);
  mesh(new THREE.RingGeometry(36, 160, 96), gramaM, 0, -0.02, 0, scene, false).rotation.x = -Math.PI / 2;
  mesh(new THREE.PlaneGeometry(64, 20), gramaM, 0, -0.01, -15, scene, false).rotation.x = -Math.PI / 2;
  // canteiros de grama na praça
  for (const [x, z, w, d] of [[-9, 7.5, 5, 3], [8, 8, 6, 3.4], [0.5, 12.5, 7, 2.6]]) { mesh(caixaR(w + 0.3, 0.22, d + 0.3, 0.08, 3), liso(0xe0d4c6), x, 0.1, z, scene); mesh(caixaR(w, 0.24, d, 0.06, 3), gramaM, x, 0.12, z, scene, false); }

  // ------------------------------------------------------------ sobrados coloridos
  const telhaTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e8e0da'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const gr = g.createLinearGradient(x * 32, 0, x * 32 + 32, 0); gr.addColorStop(0, '#d0c8c2'); gr.addColorStop(0.5, '#fbf6f2'); gr.addColorStop(1, '#c8c0ba'); g.fillStyle = gr; rr(g, x * 32 + 1, y * 32 + 2, 30, 30, 8); g.fill(); } }, [6, 3]);
  const telhaM = gela(liso(0xd8794a, { map: telhaTex, roughness: 0.7 }), 0.97);
  const PREDIOS = [
    { x: -14.2, w: 4.2, h: 6.6, c: 0xf6d37a }, { x: -9.9, w: 4.0, h: 5.0, c: 0x8fd8cc }, { x: -5.9, w: 3.8, h: 7.4, c: 0xf6a8b8, ac: true },
    { x: -2.0, w: 3.8, h: 5.4, c: 0xc8b4ee, loja: true }, { x: 1.9, w: 3.8, h: 6.8, c: 0xffc49c, cano: true }, { x: 5.8, w: 3.8, h: 5.0, c: 0xa8e0b0, padaria: true },
    { x: 9.8, w: 4.0, h: 7.2, c: 0x9cc8f4 }, { x: 14.0, w: 4.2, h: 5.6, c: 0xf4a890 },
  ];
  const facTex = (p) => { const pw = 512, ph = Math.round(512 * p.h / p.w); return canvasTex(pw, ph, (g, w, h) => {
    g.fillStyle = hex(p.c); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},0.04)`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
    const pxm = w / p.w, andares = Math.max(2, Math.round(p.h / 2.5)), ah = h / andares;
    g.fillStyle = 'rgba(255,255,255,0.55)'; for (let a = 1; a < andares; a++) g.fillRect(0, h - a * ah - 8, w, 10);
    for (let a = 0; a < andares; a++) for (let k = 0; k < 2; k++) {
      const terreo = a === 0, cx = w * (k ? 0.72 : 0.28), ww = 0.95 * pxm, wh = (terreo ? 1.9 : 1.25) * pxm, y0 = h - a * ah - (terreo ? 0.1 * pxm : 0.55 * pxm) - wh;
      if (terreo && k === 1 && !p.loja && !p.padaria) { g.fillStyle = '#8a5a3a'; rr(g, cx - ww / 2, y0, ww, wh, 10); g.fill(); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(cx - ww / 2 + 10, y0 + 12, ww - 20, 6); g.fillStyle = '#e8c878'; g.beginPath(); g.arc(cx + ww / 2 - 18, y0 + wh / 2, 6, 0, 7); g.fill(); continue; }
      if (terreo && (p.loja || p.padaria)) continue;
      g.fillStyle = '#ffffff'; rr(g, cx - ww / 2 - 10, y0 - 10, ww + 20, wh + 20, 8); g.fill();
      const gr = g.createLinearGradient(0, y0, 0, y0 + wh); gr.addColorStop(0, '#5a7aa8'); gr.addColorStop(1, '#2a3a5a'); g.fillStyle = gr; g.fillRect(cx - ww / 2, y0, ww, wh);
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(cx - ww / 2 + 8, y0 + wh * 0.8); g.lineTo(cx - ww / 2 + ww * 0.45, y0 + 8); g.lineTo(cx - ww / 2 + ww * 0.6, y0 + 8); g.lineTo(cx - ww / 2 + 8, y0 + wh); g.fill();
      // venezianas abertas
      g.fillStyle = hex(new THREE.Color(p.c).multiplyScalar(0.72).getHex()); for (const s of [-1, 1]) { const sx = cx + s * (ww / 2 + 12) - (s < 0 ? ww * 0.42 : 0); g.fillRect(sx, y0 - 6, ww * 0.42, wh + 12); g.fillStyle = 'rgba(0,0,0,0.15)'; for (let yy = y0; yy < y0 + wh; yy += 12) g.fillRect(sx + 4, yy, ww * 0.42 - 8, 4); g.fillStyle = hex(new THREE.Color(p.c).multiplyScalar(0.72).getHex()); }
      g.fillStyle = '#ffffff'; g.fillRect(cx - ww / 2 - 16, y0 + wh + 8, ww + 32, 12);
    }
  }); };
  const janelasF = [], acs = {}, beirais = [];
  const acTex = canvasTex(128, 96, (g, w, h) => { g.fillStyle = '#f0f0f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#c4c8cf'; for (let y = 14; y < h - 10; y += 9) g.fillRect(10, y, w - 20, 4); g.fillStyle = '#5dff7a'; g.fillRect(w - 22, 6, 8, 4); });
  const mkAC = (par, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); par.add(g); mesh(caixaR(0.72, 0.42, 0.42, 0.05, 3), liso(0xf2f2f4, { roughness: 0.4 }), 0, 0, 0, g); mesh(new THREE.PlaneGeometry(0.64, 0.34), liso(0xffffff, { map: acTex, roughness: 0.5 }), 0, 0, 0.215, g, false); return g; };
  for (const p of PREDIOS) {
    const g = new THREE.Group(); g.position.set(p.x, 0, -7.5); scene.add(g); p.g = g;
    const corpoM = liso(0xffffff, { map: facTex(p), roughness: 0.75 });
    mesh(caixaR(p.w, p.h, 5, 0.1, 4), [liso(p.c, { roughness: 0.8 }), liso(p.c, { roughness: 0.8 }), liso(p.c), liso(p.c), corpoM, liso(p.c)].map((m) => m), 0, p.h / 2, 0, g);
    // platibanda/beiral + telhado de duas águas
    mesh(caixaR(p.w + 0.3, 0.18, 5.3, 0.06, 2), liso(0xfaf4ee), 0, p.h + 0.09, 0, g);
    const sh = new THREE.Shape(); sh.moveTo(-p.w / 2 - 0.25, 0); sh.lineTo(p.w / 2 + 0.25, 0); sh.lineTo(0, 1.15); sh.closePath();
    const tg = new THREE.ExtrudeGeometry(sh, { depth: 5.4, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 }); tg.translate(0, 0, -2.7);
    const tm = mesh(tg, telhaM, 0, p.h + 0.18, 0, g); tm.rotation.y = 0;
    const tgeo = tm.geometry; tgeo.computeBoundingBox();
    beirais.push({ x: p.x, y: p.h + 0.12, w: p.w });
    // marquise com faixa e vasos
    if (p.loja || p.padaria) {
      const nome = p.loja ? 'LOJA' : 'PADARIA', cor = p.loja ? '#6a4ab8' : '#c85a2a';
      const sTex = canvasTex(512, 128, (c, w, h) => { c.fillStyle = '#fff8f0'; rr(c, 4, 4, w - 8, h - 8, 24); c.fill(); c.fillStyle = cor; c.font = `900 84px ${F}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(nome, w / 2, h / 2 + 4); });
      mesh(caixaR(2.6, 0.55, 0.12, 0.06, 3), liso(0xffffff, { map: sTex }), 0, 3.0, 2.56, g);
      const tTex = canvasTex(256, 64, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fff6ee' : (p.loja ? '#c9b6f2' : '#f4a878'); c.fillRect(i * 32, 0, 32, h); } });
      mesh(caixaR(3.4, 0.07, 1.1, 0.03, 2), liso(0xffffff, { map: tTex }), 0, 2.55, 3.0, g).rotation.x = 0.25;
      // vitrine
      mesh(caixaR(2.8, 1.9, 0.08, 0.04, 2), new THREE.MeshPhysicalMaterial({ color: 0xbcd8f0, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.35, clearcoat: 1 }), 0, 1.15, 2.52, g, false);
      mesh(new THREE.PlaneGeometry(3.4, 2.2), liso(p.loja ? 0xf4ecf8 : 0xfff2e0, { emissive: 0xffe8c8, emissiveIntensity: 0.15 }), 0, 1.15, 2.45, g, false);
      if (p.loja) for (let k = 0; k < 4; k++) { const cc = [0xff8a8a, 0x8ac8ff, 0xffe08a, 0xa8e8a0][k]; mesh(caixaR(0.5, 0.6, 0.06, 0.05, 2), liso(cc), -1.05 + k * 0.7, 1.35, 2.47, g); mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 6), liso(0x888888), -1.05 + k * 0.7, 1.78, 2.47, g, false); }
      else for (let k = 0; k < 5; k++) mesh(new THREE.CapsuleGeometry(0.08, 0.32, 4, 12), liso(0xd8a060), -1.0 + k * 0.5, 1.0, 2.5, g).rotation.z = Math.PI / 2;
      mesh(caixaR(3.0, 0.2, 0.25, 0.05, 2), liso(0xfaf4ee), 0, 0.1, 2.55, g);
    }
    if (p.ac) { acs.rua = mkAC(g, -0.85, 1.55, 2.72); mkAC(g, 0.95, 4.0, 2.72); mkAC(g, -0.95, 6.3, 2.72); }
    else if (hash(p.x) > 0.4) mkAC(g, 0.9 * (hash(p.x + 1) > 0.5 ? 1 : -1), p.h * 0.58, 2.72);
    if (p.cano) {
      // caixa d'água azul no telhado + cano exposto descendo pela fachada
      const cx = g; mesh(new THREE.CylinderGeometry(0.62, 0.52, 0.95, 32), liso(0x3a8ad8, { roughness: 0.4, clearcoat: 0.5 }), -0.6, p.h + 1.05, 0.9, cx); mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.1, 32), liso(0x2a6ab8), -0.6, p.h + 1.55, 0.9, cx);
      const canoM = liso(0xb8bec8, { roughness: 0.3, metalness: 0.6 });
      mesh(new THREE.CylinderGeometry(0.075, 0.075, p.h + 0.4, 16), canoM, 1.45, (p.h + 0.4) / 2, 2.62, cx);
      for (const y of [0.9, 2.0, 3.4, 4.8, 6.2]) mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.08, 16), liso(0xd0ccc4), 1.45, y, 2.62, cx);
      mesh(new THREE.TorusGeometry(0.2, 0.075, 12, 20, Math.PI / 2), canoM, 1.25, p.h + 0.4, 2.62, cx).rotation.z = 0;
      p.canoPt = new THREE.Vector3(p.x + 1.45, 2.45, -7.5 + 2.7);
    }
  }
  // segunda fileira: prédios altos ao fundo
  for (let i = 0; i < 9; i++) { const x = -20 + i * 5 + hash(i) * 1.5, h = 9 + hash(i + 4) * 8, c = [0xf4e4d4, 0xe0d8f0, 0xf0d8d8, 0xd8e8f0][i % 4];
    const ft = canvasTex(256, 512, (g, w, hh) => { g.fillStyle = hex(c); g.fillRect(0, 0, w, hh); for (let y = 20; y < hh; y += 44) for (let x2 = 18; x2 < w - 20; x2 += 56) { g.fillStyle = '#7a8aa8'; g.fillRect(x2, y, 34, 26); } });
    mesh(caixaR(4.2, h, 4, 0.1, 3), [liso(c), liso(c), liso(c), liso(c), liso(0xffffff, { map: ft }), liso(c)], x, h / 2, -15.5, scene); }
  // colinas, nuvens
  const colinaM = [liso(0x9ccfa0), liso(0xb8d8a8), liso(0xa8c8d8), liso(0xa8c8b8)].map((m) => gela(m, 0.75));
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2 + hash(i) * 0.3, r = 58 + hash(i + 3) * 22; const c = mesh(new THREE.SphereGeometry(14 + hash(i + 5) * 10, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), colinaM[i % 4], Math.cos(a) * r, -1, Math.sin(a) * r, scene, false); c.scale.y = 0.55 + hash(i + 7) * 0.45; }
  const nuvemM = liso(0xfff6f0, { roughness: 0.9 }); const nuvens = [];
  for (let n = 0; n < 16; n++) { const a = n / 16 * Math.PI * 2, g = new THREE.Group(); g.position.set(Math.cos(a) * 80, 30 + hash(n) * 14, Math.sin(a) * 80); g.lookAt(0, g.position.y, 0); scene.add(g); nuvens.push(g); for (let k = 0; k < 6; k++) { const m = mesh(new THREE.SphereGeometry(3 + hash(k + n) * 2.5, 20, 14), nuvemM, (k - 3) * 2.8, hash(k * 2 + n) * 1.8, hash(k + 4) * 1.4, g, false); m.scale.y = 0.7; } }

  // ------------------------------------------------------------ coqueiros, árvores, bancos
  const balanco = [];
  const troncoM = liso(0xb89a78, { roughness: 0.8 }), folhaM = gela(liso(0x6ac08a, { side: THREE.DoubleSide, roughness: 0.7 }), 0.7);
  const coqueiro = (x, z, s, inc) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); let p = new THREE.Vector3(), topo = new THREE.Group();
    for (let i = 0; i < 8; i++) { const seg = mesh(new THREE.CylinderGeometry(0.13 * s * (1 - i * 0.04), 0.16 * s * (1 - i * 0.04), 0.62 * s, 12), troncoM, p.x, p.y + 0.31 * s, p.z, g); seg.rotation.z = -inc * i * 0.05; p.x += Math.sin(inc * i * 0.05) * 0.62 * s; p.y += 0.6 * s; }
    topo.position.copy(p); g.add(topo);
    const geoF = new THREE.PlaneGeometry(0.42 * s, 2.4 * s, 2, 10); geoF.translate(0, 1.2 * s, 0); const pp = geoF.attributes.position;
    for (let i = 0; i < pp.count; i++) { const y = pp.getY(i) / (2.4 * s), x0 = pp.getX(i); pp.setZ(i, -1.1 * s * y * y + Math.abs(x0) * 0.6); pp.setX(i, x0 * (1 - 0.7 * y)); } geoF.computeVertexNormals();
    for (let k = 0; k < 9; k++) { const f = new THREE.Mesh(geoF, folhaM); f.castShadow = true; const a = k / 9 * Math.PI * 2; f.rotation.set(-1.05 + 0.15 * hash(k + x), a, 0, 'YXZ'); topo.add(f); }
    for (let k = 0; k < 4; k++) mesh(new THREE.SphereGeometry(0.11 * s, 12, 10), liso(0x7a5a2a), Math.cos(k * 1.6) * 0.15, -0.12, Math.sin(k * 1.6) * 0.15, topo);
    balanco.push({ topo, ph: hash(x + z) * 6 }); return g;
  };
  for (const [x, z, s, inc] of [[-12, 6.8, 1.15, 1], [-6.2, 8.4, 1.0, -0.7], [5.0, 7.6, 1.1, 0.9], [11.5, 8.6, 1.2, -1], [-16, 11, 1.2, 0.6], [16, 11, 1.1, -0.6], [-21, 3.6, 1.1, 0.5], [20, 3.8, 1.0, -0.4]]) coqueiro(x, z, s, inc);
  const copaM = [liso(0x8fd09a), liso(0xa8d89a)].map((m) => gela(m, 0.8));
  const arvore = (x, z, s) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); mesh(new THREE.CylinderGeometry(0.12 * s, 0.18 * s, 1.6 * s, 12), troncoM, 0, 0.8 * s, 0, g); const cm = copaM[Math.floor(hash(x * 7 + z) * 2)]; const cg = new THREE.Group(); g.add(cg); for (let k = 0; k < 4; k++) mesh(new THREE.IcosahedronGeometry((0.75 + 0.3 * hash(k + x)) * s, 3), cm, (hash(k + z) - 0.5) * 0.8 * s, (1.9 + 0.35 * (k % 2) + hash(k * 3 + x) * 0.4) * s, (hash(k + 9 + x) - 0.5) * 0.8 * s, cg); balanco.push({ topo: cg, ph: hash(x) * 6, arv: true }); return g; };
  for (const [x, z, s] of [[-22, -4, 1.5], [22, -4, 1.4], [-20, 9, 1.6], [21, 6, 1.5], [-8.5, 12.4, 1.1], [9.5, 12.2, 1.2]]) arvore(x, z, s);
  const bancoM = liso(0xc89a6a, { roughness: 0.6 });
  for (const [x, z] of [[-8.8, 5.6], [8.4, 5.8], [0.8, 11.0]]) { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); for (let k = 0; k < 3; k++) mesh(caixaR(1.8, 0.06, 0.14, 0.03, 2), bancoM, 0, 0.45, -0.17 + k * 0.17, g); mesh(caixaR(1.8, 0.4, 0.06, 0.03, 2), bancoM, 0, 0.72, -0.28, g).rotation.x = -0.15; for (const s of [-0.75, 0.75]) mesh(caixaR(0.08, 0.45, 0.5, 0.03, 2), liso(0x4a4a52), s, 0.22, -0.05, g); }

  // ------------------------------------------------------------ carros
  const mkCarro = (x, z, cor, dir) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = dir; scene.add(g);
    const corpoM = gela(new THREE.MeshPhysicalMaterial({ color: cor, roughness: 0.3, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.12 }), 0.55);
    mesh(caixaR(3.5, 0.62, 1.7, 0.26, 5), corpoM, 0, 0.62, 0, g);
    mesh(caixaR(1.9, 0.62, 1.5, 0.28, 5), corpoM, -0.15, 1.15, 0, g);
    const vidro = new THREE.MeshPhysicalMaterial({ color: 0x223040, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.5, clearcoat: 1 });
    mesh(caixaR(1.95, 0.46, 1.54, 0.2, 4), vidro, -0.15, 1.13, 0, g, false);
    const tetoM = gela(liso(0xffffff, { roughness: 0.35 }), 0.4); mesh(caixaR(1.7, 0.06, 1.4, 0.03, 2), corpoM, -0.15, 1.47, 0, g);
    for (const [wx, wz] of [[-1.1, 0.8], [1.1, 0.8], [-1.1, -0.8], [1.1, -0.8]]) { mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 24), liso(0x24242a, { roughness: 0.8 }), wx, 0.34, wz, g).rotation.x = Math.PI / 2; mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.26, 16), liso(0xd8dce4, { metalness: 0.7, roughness: 0.25 }), wx, 0.34, wz, g).rotation.x = Math.PI / 2; }
    const farolM = new THREE.MeshStandardMaterial({ color: 0xfff6e0, emissive: 0xfff0c8, emissiveIntensity: 0.3 });
    for (const s of [-0.55, 0.55]) { mesh(new THREE.SphereGeometry(0.13, 16, 12), farolM, 1.72, 0.72, s, g, false).scale.x = 0.4; mesh(caixaR(0.05, 0.12, 0.3, 0.02, 2), liso(0xff4a4a, { emissive: 0xff2a2a, emissiveIntensity: 0.4 }), -1.74, 0.78, s * 1.1, g, false); }
    mesh(caixaR(0.08, 0.2, 1.6, 0.04, 2), liso(0xd8dce4, { metalness: 0.6, roughness: 0.3 }), 1.76, 0.42, 0, g); mesh(caixaR(0.08, 0.2, 1.6, 0.04, 2), liso(0xd8dce4, { metalness: 0.6, roughness: 0.3 }), -1.76, 0.42, 0, g);
    const geloV = mesh(caixaR(1.92, 0.04, 1.46, 0.02, 2), gela(liso(0xffffff, { transparent: true, opacity: 0, roughness: 0.9 }), 0), -0.15, 1.5, 0, g, false);
    return { g, farolM, geloV, tetoM };
  };
  const carros = [mkCarro(-7.0, -1.5, 0x5a9ae0, 0), mkCarro(6.2, 1.6, 0xf6c84a, Math.PI), mkCarro(13, -1.5, 0xe86a6a, 0), mkCarro(-15, 1.6, 0xf2f2f2, Math.PI)];
  const carroT = carros[1];
  const fumacas = Array.from({ length: 8 }, () => brilho(0x9a9aa4, 0.3, 0, -50, 0, 0.5, scene, false));

  // ------------------------------------------------------------ termômetro gigante + termômetro de rua (LED)
  const TX = -2.6, TZ = 5.8, termo = new THREE.Group(); termo.position.set(TX, 0, TZ); scene.add(termo);
  mesh(caixaR(1.4, 0.36, 1.0, 0.1, 3), liso(0xf4ece4), 0, 0.18, 0, termo);
  const escTex = canvasTex(256, 1024, (g, w, h) => { g.fillStyle = '#fffaf4'; rr(g, 6, 6, w - 12, h - 12, 60); g.fill(); g.textAlign = 'right'; g.textBaseline = 'middle';
    for (let v = 0; v <= 40; v += 2) { const y = 900 - v / 40 * 780; g.fillStyle = '#2a2a34'; g.fillRect(150, y - 2, v % 10 ? 26 : 48, 4); if (v % 10 === 0) { g.font = `900 56px ${F}`; g.fillText(String(v), 136, y + 2); } }
    g.fillStyle = '#c84a3a'; g.font = `900 64px ${F}`; g.textAlign = 'center'; g.fillText('°C', w / 2, 70); });
  mesh(caixaR(0.95, 3.7, 0.16, 0.12, 4), liso(0xffffff, { map: escTex }), 0, 2.25, -0.18, termo);
  const vidroT = new THREE.MeshPhysicalMaterial({ color: 0xe8f4ff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.18, clearcoat: 1, depthWrite: false });
  mesh(new THREE.CapsuleGeometry(0.16, 3.0, 8, 24), vidroT, 0.18, 2.35, 0.02, termo, false);
  mesh(new THREE.SphereGeometry(0.3, 32, 20), vidroT, 0.18, 0.66, 0.02, termo, false);
  const merM = new THREE.MeshStandardMaterial({ color: 0xff2a2a, emissive: 0xff1010, emissiveIntensity: 0.6, roughness: 0.3 });
  mesh(new THREE.SphereGeometry(0.24, 32, 20), merM, 0.18, 0.66, 0.02, termo);
  const coluna = mesh(new THREE.CylinderGeometry(0.09, 0.09, 1, 20), merM, 0.18, 0, 0.02, termo);
  // valor → altura: 0 °C em y=0.96+? (escala: 900px→0, 120px→40 °C no canvas de 1024 → y da caixa)
  const yDe = (v) => 2.25 - 3.7 / 2 + (1024 - (900 - v / 40 * 780)) / 1024 * 3.7;
  const ledTex = canvasTex(512, 256, null); let ledTxt = '';
  const poste = new THREE.Group(); poste.position.set(-5.4, 0, 4.4); scene.add(poste);
  mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.2, 14), liso(0x5a5f6a, { metalness: 0.5, roughness: 0.35 }), 0, 1.6, 0, poste);
  mesh(caixaR(1.5, 0.82, 0.2, 0.08, 3), liso(0x2a2d34, { metalness: 0.3, roughness: 0.4 }), 0, 3.4, 0, poste);
  mesh(new THREE.PlaneGeometry(1.36, 0.68), new THREE.MeshBasicMaterial({ map: ledTex, toneMapped: false }), 0, 3.4, 0.105, poste, false);
  const ledGlow = brilho(0xffa040, 2.0, -5.4, 3.4, 4.65, 0.18);
  const desenhaLED = (m, T) => { const hh = 14 + Math.floor(m / 60), mm = Math.floor(m % 60), s = `${hh}:${String(mm).padStart(2, '0')}|${Math.round(T)}`; if (s === ledTxt) return; ledTxt = s;
    const g = ledTex.userData.g; g.fillStyle = '#0a0c10'; g.fillRect(0, 0, 512, 256); const cor = T > 20 ? '#ffb040' : T > 10 ? '#ffe070' : '#7ad8ff';
    g.fillStyle = cor; g.shadowColor = cor; g.shadowBlur = 18; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 92px ${F}`; g.fillText(`${hh}:${String(mm).padStart(2, '0')}`, 256, 72); g.font = `900 120px ${F}`; g.fillText(`${Math.round(T)}°C`, 256, 184); g.shadowBlur = 0; ledTex.needsUpdate = true; };

  // ------------------------------------------------------------ robô e pessoas
  const R = criarRobo(THREE, caixaR); scene.add(R.root);
  const placaOrig = R.placaMat.map;
  const geloTex = canvasTex(256, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#ffc89a'); gr.addColorStop(1, '#f6a878'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(220,240,255,0.72)'; g.fillRect(0, 0, 256, 256);
    g.font = `900 200px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 14; g.strokeStyle = '#4a8ac8'; g.strokeText('?', 128, 138); g.fillStyle = '#f4fbff'; g.fillText('?', 128, 138);
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 3; for (let k = 0; k < 14; k++) { const x = hash(k) * 256, y = hash(k + 5) * 256; for (let a = 0; a < 6; a++) { const an = a / 6 * Math.PI * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * 16, y + Math.sin(an) * 16); g.stroke(); } }
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(0, 0, 256, 22); });
  const pingentesR = new THREE.Group(); R.torso.add(pingentesR);
  const geloM = new THREE.MeshPhysicalMaterial({ color: 0xdff2ff, roughness: 0.1, transparent: true, opacity: 0.85, clearcoat: 1, emissive: 0x8ac8ff, emissiveIntensity: 0.15 });
  for (let k = 0; k < 5; k++) { const c = mesh(new THREE.ConeGeometry(0.018, 0.08 + 0.05 * hash(k), 8), geloM, -0.09 + k * 0.045, 0.235, 0.145, pingentesR, false); c.rotation.x = Math.PI; }
  // cobertor xadrez aberto na frente (deixa a placa à mostra)
  const xadrez = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e88a8a'; g.fillRect(0, 0, w, h); g.globalAlpha = 0.45; g.fillStyle = '#fff2e4'; for (let i = 0; i < 8; i += 2) { g.fillRect(i * 32, 0, 18, h); g.fillRect(0, i * 32, w, 18); } g.globalAlpha = 0.3; g.fillStyle = '#8a3a4a'; for (let i = 1; i < 8; i += 2) { g.fillRect(i * 32 + 8, 0, 6, h); g.fillRect(0, i * 32 + 8, w, 6); } }, [3, 2]);
  const cobertor = new THREE.Group(); scene.add(cobertor);
  const cobGeo = new THREE.CylinderGeometry(0.28, 0.44, 1.0, 40, 6, true, 0.75, Math.PI * 2 - 1.5);
  const cp = cobGeo.attributes.position; for (let i = 0; i < cp.count; i++) { const a = Math.atan2(cp.getX(i), cp.getZ(i)); const r = Math.hypot(cp.getX(i), cp.getZ(i)) * (1 + 0.05 * Math.sin(a * 7 + cp.getY(i) * 4)); cp.setX(i, Math.sin(a) * r); cp.setZ(i, Math.cos(a) * r); } cobGeo.computeVertexNormals();
  mesh(cobGeo, new THREE.MeshPhysicalMaterial({ map: xadrez, roughness: 0.9, sheen: 0.8, sheenColor: new THREE.Color(0xffd8d8), side: THREE.DoubleSide }), 0, 1.12, 0, cobertor);
  const capuz = mesh(new THREE.SphereGeometry(0.31, 32, 16, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, 0, Math.PI * 0.6), new THREE.MeshPhysicalMaterial({ map: xadrez, roughness: 0.9, sheen: 0.8, side: THREE.DoubleSide }), 0, 1.78, -0.02, cobertor); capuz.scale.y = 1.05;

  const A = fabricaAtleta(THREE);
  const ROUPA = [[0xff8a5a, 0x3a6ab8], [0x5ac8e8, 0xf4f0e8], [0xffd84a, 0x2a8a5a], [0xf4f0f2, 0xe85a6a], [0xa88af0, 0x3a3a44], [0x6ad89a, 0xf4f0e8]];
  const ESTILOS = ['curto', 'longo', 'volume', 'franja', 'longo', 'curto'], CABELOS = [0x2a1a14, 0x3a2418, 0x1a1410, 0x6a4a30, 0xd8b070, 0x16141a];
  const gente = ROUPA.map(([c, sh], i) => A({ casual: true, camisa: c, camisa2: 0xffffff, estampa: i % 3 === 0 ? '☀' : null, calcao: sh, meiao: PELES[i], meiaBaixa: true, chuteira: [0x2a8ae8, 0xf4c84a, 0xe84a5a, 0x3ac88a, 0xf4f4f4, 0x2a2a30][i], num: '', estilo: ESTILOS[i], cabelo: CABELOS[i], pele: PELES[i] }));
  gente.forEach((a) => scene.add(a.root));
  // toalha / cortina enrolada no corpo (fim da tarde gelada)
  const toalhaTex = (c1, c2) => canvasTex(256, 128, (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); g.fillStyle = c2; for (let x = 0; x < w; x += 40) g.fillRect(x, 0, 18, h); g.fillStyle = 'rgba(255,255,255,0.18)'; for (let i = 0; i < 1500; i++) g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }, [2, 1]);
  const toalhas = gente.map((a, i) => { const g = new THREE.Group(); a.root.add(g); const tx = toalhaTex(['#ff9ab8', '#7ac8f4', '#ffe07a', '#c8a8f4', '#8ae0b0', '#ffb07a'][i], ['#fff4f8', '#f4fbff', '#fff8e8', '#f8f4ff', '#f4fff8', '#fff6ee'][i]);
    const geo = new THREE.CylinderGeometry(0.27, 0.34, 0.95, 32, 4, true); const p = geo.attributes.position; for (let k = 0; k < p.count; k++) { const an = Math.atan2(p.getX(k), p.getZ(k)), r = Math.hypot(p.getX(k), p.getZ(k)) * (1 + 0.06 * Math.sin(an * 5 + i)); p.setX(k, Math.sin(an) * r); p.setZ(k, Math.cos(an) * r); } geo.computeVertexNormals();
    mesh(geo, new THREE.MeshPhysicalMaterial({ map: tx, roughness: 0.95, sheen: 0.9, sheenColor: new THREE.Color(0xffffff), side: THREE.DoubleSide }), 0, 1.12, 0, g);
    mesh(new THREE.TorusGeometry(0.24, 0.06, 10, 24), new THREE.MeshPhysicalMaterial({ map: tx, roughness: 0.95, sheen: 0.9 }), 0, 1.56, 0, g).rotation.x = Math.PI / 2;
    g.visible = false; return g; });
  const por = (a, x, z, rot, p) => { a.root.visible = true; a.root.position.set(x, 0, z); a.root.rotation.set(0, rot, 0); a.pose(p); };
  // tremendo de frio: braços cruzados abraçando o corpo, ombros encolhidos
  const treme = (t, i, k = 1) => { const j = Math.sin(t * 55 + i * 3) * 0.04 * k; return { aLx: -1.05, aRx: -1.05, aLz: 0.25, aRz: -0.25, aLy: 0.5, aRy: -0.5, eL: 1.95, eR: 1.95, torso: 0.18 + j, head: 0.12, headZ: j * 1.5, headY: 0.15 * Math.sin(t * 0.8 + i), y: -0.03 + j * 0.3 }; };

  // ------------------------------------------------------------ partículas: poeira dourada, vento, folhas, vapor, água, geada
  const NPa = 220, paPos = new Float32Array(NPa * 3), paGeo = new THREE.BufferGeometry(); paGeo.setAttribute('position', new THREE.BufferAttribute(paPos, 3));
  const paMat = new THREE.PointsMaterial({ map: DOT, color: 0xffe4b8, size: 0.09, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const particulas = new THREE.Points(paGeo, paMat); particulas.frustumCulled = false; scene.add(particulas);
  const NV = 70, ventoM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const vgeo = new THREE.PlaneGeometry(1, 0.018); const ventos = new THREE.InstancedMesh(vgeo, ventoM, NV); ventos.frustumCulled = false; scene.add(ventos);
  const NF = 40, folhas = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.12, 0.07), liso(0x8ac860, { side: THREE.DoubleSide }), NF); folhas.frustumCulled = false; scene.add(folhas);
  for (let i = 0; i < NF; i++) folhas.setColorAt(i, new THREE.Color([0x8ac860, 0xd8c050, 0xe89a4a, 0x6ab87a][i % 4]));
  const vapores = Array.from({ length: 18 }, () => brilho(0xffffff, 0.2, 0, -50, 0, 0.3, scene, false));
  const ar = Array.from({ length: 24 }, () => brilho(0xff9a50, 0.25, 0, -50, 0, 0.4));
  const NA = 260, agPos = new Float32Array(NA * 3), agGeo = new THREE.BufferGeometry(); agGeo.setAttribute('position', new THREE.BufferAttribute(agPos, 3));
  const agua = new THREE.Points(agGeo, new THREE.PointsMaterial({ map: DOT, color: 0x5ab0f0, size: 0.15, transparent: true, opacity: 0.95, depthWrite: false })); agua.frustumCulled = false; scene.add(agua);
  const pingentes = new THREE.Group(); scene.add(pingentes);
  const canoP = PREDIOS.find((p) => p.cano).canoPt;
  for (let k = 0; k < 9; k++) { const c = mesh(new THREE.ConeGeometry(0.025 + 0.02 * hash(k), 0.2 + 0.35 * hash(k + 3), 10), geloM, canoP.x - 0.12 + k * 0.03, canoP.y - 0.15, canoP.z + 0.06 + 0.05 * hash(k + 7), pingentes, false); c.rotation.x = Math.PI; c.userData.l = 0.2 + 0.35 * hash(k + 3); }
  const respingo = brilho(0x9ad4ff, 0.6, 0, 0, 0, 0.7, scene, false); 
  const geloPoça = mesh(new THREE.CircleGeometry(0.9, 32), geloM, canoP.x, 0.17, canoP.z + 0.6, scene, false); geloPoça.rotation.x = -Math.PI / 2; geloPoça.scale.set(1, 0.7, 1);
  // pingentes nos beirais (geada)
  respingo.position.copy(canoP).add(new THREE.Vector3(0, 0, 0.12));
  for (const b of beirais) for (let k = 0; k < 10; k++) { const c = mesh(new THREE.ConeGeometry(0.03, 0.12 + 0.22 * hash(k + b.x), 8), geloM, b.x - b.w / 2 + 0.2 + k * (b.w - 0.4) / 9, b.y - 0.08, -7.5 + 2.66, pingentes, false); c.rotation.x = Math.PI; }
  const NG = 120, gePos = new Float32Array(NG * 3), geGeo = new THREE.BufferGeometry(); geGeo.setAttribute('position', new THREE.BufferAttribute(gePos, 3));
  const cristais = new THREE.Points(geGeo, new THREE.PointsMaterial({ map: DOT, color: 0xe8f6ff, size: 0.06, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); cristais.frustumCulled = false; scene.add(cristais);
  const dummy = new THREE.Object3D();

  function renderFrame(t) {
    const { nome, cam } = L.shot(t);
    const m = L.minuto(t), T = L.temp(m), fr = L.frio(t), ge = L.geada(t);
    const vento = nome === 'gancho' ? 0.3 * smooth(1, 3, t) : t < 8 ? 0 : t < 20 ? smooth(8, 9, t) : t < 40 ? 0.55 : 0.25;
    // ---- clima: verão dourado → frente fria; céu, névoa, sol e ambiente seguem a temperatura
    ceuM.uniforms.frio.value = fr; scene.environment = fr > 0.5 ? envFrio : envQuente;
    scene.fog.color.setRGB(lerp(0.96, 0.84, fr), lerp(0.85, 0.89, fr), lerp(0.75, 0.95, fr)); scene.fog.density = lerp(0.006, 0.013, fr);
    sol.intensity = lerp(3.3, 1.7, fr); sol.color.setRGB(1, lerp(0.85, 0.96, fr), lerp(0.66, 1.0, fr)); hemi.intensity = lerp(0.3, 0.55, fr); hemi.color.setRGB(lerp(0.85, 0.85, fr), lerp(0.88, 0.92, fr), 1);
    preench.intensity = lerp(0.45, 0.6, fr);
    nuvemM.color.setRGB(lerp(1, 0.86, fr), lerp(0.965, 0.9, fr), lerp(0.94, 0.96, fr));
    nuvens.forEach((g, n) => { g.scale.setScalar(1 + 0.5 * fr); g.position.y = 30 + hash(n) * 14 - 6 * fr; });
    gelaveis.forEach(({ m: mm, c0, k, r0 }) => { mm.color.copy(c0).lerp(BRANCO, k * ge); if (mm.opacity !== undefined && k === 0) mm.opacity = 0.85 * ge; mm.roughness = lerp(r0, 0.85, ge * k * 0.6); });
    // ---- termômetros
    const yt = yDe(T); coluna.scale.y = Math.max(0.01, yt - 0.66); coluna.position.y = 0.66 + (yt - 0.66) / 2;
    merM.emissiveIntensity = 0.5 + 0.25 * (1 - fr); desenhaLED(m, T); ledGlow.material.color.setHex(T > 20 ? 0xffa040 : T > 10 ? 0xffe070 : 0x7ad8ff);
    // ---- vento: coqueiros e árvores curvando
    balanco.forEach(({ topo, ph, arv }) => { const w = vento * (0.6 + 0.4 * Math.sin(t * 3.1 + ph)) + 0.04 * Math.sin(t * 1.3 + ph); topo.rotation.z = -(arv ? 0.08 : 0.32) * w; topo.rotation.x = (arv ? 0.03 : 0.1) * w * Math.sin(t * 5 + ph); });
    camera.updateMatrixWorld();
    for (let i = 0; i < NV; i++) { const sp = 8 + 6 * hash(i), u = ((t * sp * 0.08 + hash(i + 2)) % 1); const x = cam[1][0] - 14 + 28 * u, y = 0.4 + hash(i + 4) * 5, z = cam[1][2] - 4 + hash(i + 6) * 8; dummy.position.set(x, y + 0.2 * Math.sin(t * 2 + i), z); dummy.quaternion.copy(camera.quaternion); dummy.scale.set((0.8 + 1.4 * hash(i + 8)) * (vento > 0.05 ? 1 : 0.0001), 1, 1); dummy.updateMatrix(); ventos.setMatrixAt(i, dummy.matrix); }
    ventos.instanceMatrix.needsUpdate = true; ventoM.opacity = 0.32 * vento; ventos.visible = vento > 0.05;
    for (let i = 0; i < NF; i++) { const u = ((t * (0.12 + 0.06 * hash(i)) + hash(i + 3)) % 1); dummy.position.set(cam[1][0] - 9 + 18 * u, 0.3 + hash(i + 5) * 3 + 0.4 * Math.sin(t * 3 + i), cam[1][2] - 3 + hash(i + 7) * 6); dummy.rotation.set(t * 5 + i, t * 3 + i * 2, t * 4); dummy.scale.setScalar(vento > 0.3 && !['robo', 'geada'].includes(nome) ? 1 : 0.0001); dummy.updateMatrix(); folhas.setMatrixAt(i, dummy.matrix); }
    folhas.instanceMatrix.needsUpdate = true;
    // ---- robô
    const off = R;
    R.root.visible = true; R.root.rotation.set(0, 0, 0); cobertor.visible = false; pingentesR.visible = false;
    const congelada = (nome === 'robo' && t > L.EV.congela) || nome === 'final' || (nome === 'gancho' && t > 3.2) || nome === 'geada';
    const pm2 = congelada ? geloTex : placaOrig; if (R.placaMat.map !== pm2) { R.placaMat.map = pm2; R.placaMat.needsUpdate = true; }
    R.placaMat.emissiveIntensity = congelada ? 0.02 : 0.12; pingentesR.visible = congelada; R.olhoMat.color.setHex(congelada ? 0x9ad8ff : 0x8fe8ff);
    const tremeR = (k) => ({ dx: Math.sin(t * 60) * 0.012 * k });
    const enrolado = nome === 'robo' || nome === 'final' || nome === 'geada' || (nome === 'gancho' && t > 3.2);
    if (nome === 'gancho' || nome === 'final' || nome === 'robo') {
      const j = enrolado ? tremeR(1).dx : 0; R.root.position.set(-1.05 + j, 0, 6.6); R.root.rotation.y = -0.35;
      R.pose(enrolado ? { aLx: -0.6, aRx: -0.6, aLz: 0.05, aRz: 0.05, eL: 1.4, eR: 1.4, head: -0.25 + 0.05 * Math.sin(t * 40), headY: -0.5, torso: 0.08 } : { aRx: -0.4, aRz: 0.6, eR: 1.6, aLz: 0.15, head: -0.35, headY: -0.6 + 0.1 * Math.sin(t * 2) });
    } else if (nome === 'apresenta') { R.root.position.set(-0.8, 0, 6.2); R.pose({ aRz: 2.5 + 0.3 * Math.sin(t * 7), eR: 0.6, aLz: 0.15, headY: 0.15 * Math.sin(t) }); }
    else if (nome === 'vento') { R.root.position.set(0.6 + Math.sin(t * 50) * 0.01, 0, 5.4); R.root.rotation.y = -0.3; R.pose({ aLx: -1.0, aRx: -1.0, eL: 2.0, eR: 2.0, aLz: 0.3, aRz: 0.3, torso: 0.15, head: 0.1, headY: 0.4 * Math.sin(t * 0.9), hipZ: 0.06 * vento }); }
    else if (nome === 'cano') { const u = smooth(L.EV.cano, L.EV.cano + 0.4, t); R.root.position.set(0.9 - 0.3 * u, 0.16, -3.9 + 0.2 * u); R.root.rotation.y = 1.0; R.pose(u > 0 ? { aLz: 1.2 * u + 0.2, aRz: 1.2 * u + 0.2, eL: 0.6, eR: 0.6, torso: -0.15 * u, head: -0.3 } : { aRx: -1.6, eR: 0.2, aRz: 0.3, aLz: 0.15, head: -0.3 }); }
    else if (nome === 'carro') { const pz = Math.sin(t * 4) * 0.5 + 0.5; R.root.position.set(8.55 + 0.04 * pz, 0, 1.6); R.root.rotation.y = -Math.PI / 2; R.pose({ hipX: 0.45, torso: 0.15, aLx: -1.35, aRx: -1.35, eL: 0.4 + 0.2 * pz, eR: 0.4 + 0.2 * pz, aLz: 0.15, aRz: 0.15, lL: -0.5, kL: 0.4, lR: 0.35, kR: 0.1, head: -0.3 }); }
    else if (nome === 'roupa') { R.root.position.set(-1.0, 0.16, -3.6); R.root.rotation.y = -0.3; R.pose({ aRx: -1.1, aRz: 0.6, eR: 0.3, aLz: 0.2, headY: 0.4 * Math.sin(t * 1.2), torso: 0.1 }); }
    else if (nome === 'geada') { R.root.position.set(-1.05, 0, 6.6); R.root.rotation.y = -0.35; R.pose({ aLx: -0.6, aRx: -0.6, aLz: 0.05, aRz: 0.05, eL: 1.4, eR: 1.4, head: -0.2, headY: -0.4 }); }
    else R.root.visible = false;
    if (enrolado && R.root.visible) { cobertor.visible = true; cobertor.position.copy(R.root.position); cobertor.rotation.copy(R.root.rotation); }
    // ---- carro que não pega (faróis fracos piscando, fumacinha)
    const tentando = nome === 'carro' && t > L.EV.tec;
    carroT.farolM.emissiveIntensity = tentando ? 0.2 + 0.6 * Math.max(0, Math.sin(t * 9)) * hash(Math.floor(t * 9)) : 0.3;
    carroT.g.position.set(6.2 + (tentando ? 0.012 * Math.sin(t * 40) : 0), 0, 1.6);
    fumacas.forEach((s, i) => { if (!tentando) { s.position.y = -50; return; } const u = ((t - L.EV.tec) * 0.7 + i / 8) % 1; s.position.set(6.2 + 1.85 + u * 0.9, 0.35 + u * 0.7, 1.6 - 0.5 + 0.2 * Math.sin(i * 3 + u * 4)); s.scale.setScalar(0.2 + 0.7 * u); s.material.opacity = 0.45 * (1 - u); });
    carros.forEach((c) => (c.geloV.material.opacity = 0.9 * ge));
    // ---- pessoas
    gente.forEach((a) => (a.root.visible = false)); toalhas.forEach((g) => (g.visible = false));
    vapores.forEach((s) => (s.position.y = -50)); ar.forEach((s) => (s.position.y = -50));
    let nv = 0;
    const vapor = (a, i) => { if (T > 13 || nv >= vapores.length - 1) return; a.root.updateMatrixWorld(true); const u = ((t * 0.8 + i * 0.37) % 1); const s = vapores[nv++]; a.head.getWorldPosition(s.position); const fw = new THREE.Vector3(Math.sin(a.root.rotation.y), 0, Math.cos(a.root.rotation.y)); s.position.addScaledVector(fw, 0.16 + 0.35 * u); s.position.y += 0.02 + 0.12 * u; s.scale.setScalar(0.08 + 0.3 * u); s.material.opacity = 0.42 * (1 - u) * clamp((13 - T) / 5); };
    const POS = { // posições por cena: [x, z, rot]
      apresenta: [[-4.6, 7.2, 0.4], [-3.6, 7.6, -0.3], [1.6, 8.6, 2.6], [2.6, 6.6, -1.2], [-7.6, 5.2, 0.8], [6.8, 6.4, -0.6]],
      vento: [[-2.8, 4.6, 0.3], [-1.9, 5.0, -0.2], [-0.4, 3.8, 0.1], [1.9, 4.2, -0.4], [-4.0, 3.4, 0.5], [3.2, 3.3, -0.3]],
      ar: [[-7.35, -4.15, -0.74], [-4.7, -4.2, 1.57], [-3.95, -4.05, 1.5], [-3.2, -3.9, 1.6]],
      roupa: [[-3.4, -1.0, 1.3], [-1.9, 1.2, 1.5], [-4.4, 0.8, 1.6], [-2.6, -3.7, 0.1], [0.2, -3.7, -0.4], [-0.6, 1.9, 1.4]],
      geada: [[-4.6, 7.2, 0.4], [-3.6, 7.6, -0.3], [1.6, 8.6, 2.6], [2.6, 6.6, -1.2], [-7.6, 5.2, 0.8], [6.8, 6.4, -0.6]],
      gancho: [[-4.4, 4.6, 0.5], [0.9, 4.2, -0.4]], final: [[-4.4, 4.6, 0.5], [0.9, 4.2, -0.4]], robo: [[-4.4, 4.6, 0.5], [0.9, 4.2, -0.4]],
    };
    const lista = POS[nome] || [];
    lista.forEach(([x, z, rot], i) => {
      const a = gente[i];
      if (nome === 'apresenta') { const w = (i === 2 || i === 4) ? andar(t, i) : { ...parado(t, i), aRz: i === 1 ? -2.4 + 0.3 * Math.sin(t * 6) : -0.14 }; const dx = (i === 2 ? -0.6 : i === 4 ? 0.7 : 0) * (t - 4.4); por(a, x + dx * Math.cos(rot), z, rot, w); }
      else if (nome === 'vento') { const k = smooth(8.3, 9.5, t); por(a, x, z, rot + 0.15 * Math.sin(t * 2 + i) * k, k > 0.3 ? { ...treme(t, i, 1), hipZ: 0.05 * vento } : parado(t, i)); vapor(a, i); }
      else if (nome === 'ar') { const quentinho = { aLz: 1.4, aRz: -1.4, aLx: -0.9, aRx: -0.9, eL: 0.4, eR: 0.4, head: -0.25, torso: -0.05, y: -0.005 * Math.sin(t * 3 + i) }; por(a, x, z, Math.PI + rot, i === 0 ? quentinho : treme(t, i, 1)); a.root.position.y = 0.16; }
      else if (nome === 'roupa') { const anda = i < 3 || i === 5; const dx = anda ? (0.5 + 0.1 * i) * (t - 32.2) : 0; por(a, x + dx * Math.sin(rot) - 2.0 * (anda ? 1 : 0), z, rot, anda ? { ...andar(t, i), aLx: -1.0, aRx: -1.0, aLz: 0.2, aRz: -0.2, eL: 1.8, eR: 1.8, torso: 0.15 } : treme(t, i, 1)); toalhas[i].visible = i !== 4; if (i === 3) { a.root.rotation.y = Math.PI; a.pose({ ...parado(t), aRx: -0.2, head: -0.1, headY: 0.3 }); } vapor(a, i); }
      else if (nome === 'geada' || nome === 'robo' || nome === 'final' || (nome === 'gancho' && t > 3.2)) { por(a, x, z, rot, treme(t, i, 0.8)); toalhas[i].visible = true; vapor(a, i); }
      else if (nome === 'gancho') { por(a, x, z, rot, { ...parado(t, i), aRz: i ? -2.4 + 0.3 * Math.sin(t * 6) : -0.14 }); }
    });
    if (nome === 'carro') { const a = gente[1]; por(a, 5.85, 1.95, -Math.PI / 2, { lL: -1.45, lR: -1.45, kL: 1.5, kR: 1.5, aLx: -1.1, aRx: -1.1 + (t > L.EV.tec ? 0.15 * Math.sin(t * 9) : 0), eL: 0.5, eR: 0.5, head: t > L.EV.tec ? -0.15 : 0, headY: 0.3 * Math.sin(t * 1.5) }); a.root.position.y = -0.5; }
    if (nome === 'ar') ar.forEach((s, i) => { const u = ((t * 1.1 + i / ar.length) % 1); const ac = acs.rua; ac.updateMatrixWorld(true); ac.getWorldPosition(s.position); s.position.x += (hash(i) - 0.5) * 0.5; s.position.y += -0.1 - 0.15 * u + (hash(i + 3) - 0.5) * 0.3; s.position.z += 0.25 + 1.1 * u; s.scale.setScalar(0.18 + 0.4 * u); s.material.opacity = 0.42 * Math.sin(u * Math.PI); });
    // ---- cano: estoura, espirra e vira gelo
    const estourou = t > L.EV.cano && t < 40, jorro = nome === 'cano' && estourou ? clamp(1 - smooth(26.5, 28, t) * 0.7) : 0;
    for (let i = 0; i < NA; i++) { const u = ((t - L.EV.cano) * 1.6 + hash(i)) % 1, vx = (hash(i + 1) - 0.5) * 1.6, vz = 1.2 + 1.8 * hash(i + 2), vy = 0.5 + 1.4 * hash(i + 4), tt = u * 0.9; agPos[i * 3] = canoP.x + vx * tt; agPos[i * 3 + 1] = jorro > hash(i + 9) ? canoP.y + vy * tt - 4.9 * tt * tt : -50; agPos[i * 3 + 2] = canoP.z + 0.1 + vz * tt; }
    agGeo.attributes.position.needsUpdate = true; agua.visible = jorro > 0;
    const gp = t > L.EV.cano ? smooth(L.EV.cano + 1.5, 28, t) : 0; let ip = 0;
    pingentes.children.forEach((c, k) => { if (k < 9) { c.scale.set(1, Math.max(0.01, (t < 40 ? gp : 1) * (t < 4.4 ? 0 : 1)), 1); c.position.y = canoP.y - 0.05 - c.userData.l / 2 * c.scale.y; } else c.scale.set(1, Math.max(0.01, ge), 1); ip++; });
    geloPoça.visible = t > L.EV.cano + 1 && t >= 20; geloPoça.material.opacity = 0.85; respingo.visible = jorro > 0; respingo.material.opacity = 0.7 * jorro * (0.7 + 0.3 * Math.sin(t * 30)); respingo.scale.setScalar(0.6 + 0.1 * Math.sin(t * 23));
    // ---- partículas: poeira dourada no calor, cristais de gelo no frio
    for (let i = 0; i < NPa; i++) { const ph = hash(i) * 6.28; paPos[i * 3] = cam[1][0] + (hash(i + 1) - 0.5) * 24 + 0.5 * Math.sin(t * 0.3 + ph) + vento * ((t * 3 + hash(i) * 20) % 20 - 10); paPos[i * 3 + 1] = 0.3 + ((hash(i + 2) * 12 + t * (0.1 + 0.08 * hash(i + 4))) % 12); paPos[i * 3 + 2] = cam[1][2] + (hash(i + 3) - 0.5) * 18 + 0.5 * Math.cos(t * 0.25 + ph); }
    paGeo.attributes.position.needsUpdate = true; paMat.color.setRGB(1, lerp(0.89, 0.97, fr), lerp(0.72, 1.0, fr)); paMat.opacity = 0.7;
    for (let i = 0; i < NG; i++) { const ph = hash(i + 50) * 6.28; gePos[i * 3] = cam[1][0] + (hash(i + 51) - 0.5) * 10; gePos[i * 3 + 1] = cam[1][1] - 1.5 + hash(i + 52) * 4 + 0.2 * Math.sin(t * 0.5 + ph); gePos[i * 3 + 2] = cam[1][2] + (hash(i + 53) - 0.5) * 6; }
    geGeo.attributes.position.needsUpdate = true; cristais.visible = ge > 0.3; cristais.material.opacity = 0.9 * ge * (0.6 + 0.4 * Math.sin(t * 4));
    // ---- câmera, sol e pós
    camera.position.set(...cam[0]); camera.lookAt(...cam[1]); camera.fov = cam[2]; camera.updateProjectionMatrix();
    const foco = new THREE.Vector3(cam[1][0], 0, clamp(cam[1][2], -6, 8));
    sol.target.position.set(foco.x, Math.min(cam[1][1], 4), foco.z); sol.position.set(foco.x - 16, sol.target.position.y + 14, foco.z + 10);
    preench.target.position.copy(sol.target.position); preench.position.set(cam[0][0] + 4, cam[0][1] + 6, cam[0][2] + 6);
    ceu.position.copy(camera.position);
    const dist = Math.hypot(cam[0][0] - cam[1][0], cam[0][1] - cam[1][1], cam[0][2] - cam[1][2]);
    pos.render(scene, camera, { foco: cam[3] || dist, faixa: cam[4] || Math.max(3, dist * 0.75), maxBlur: 7 * (W / 1080) * (dist < 9 ? 1.2 : 0.8), aoRaio: 0.45, aoForca: 0.5 });
    return { canvas: glCanvas, info: { nome, noite: false, frio: fr, minuto: m, temp: T, flash: 0 } };
  }
  return { renderFrame };
}
