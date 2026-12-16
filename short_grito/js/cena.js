// ============================================================================
//  Cena 3D do Short "E se o fandom mais barulhento ganhasse 1 milhão?" (Projeto E se? #028)
//  Estilo: low poly estilizado e polido — estádio à noite em tons pastel-neon, arquibancadas em degraus
//  chanfrados, céu estrelado em degradê, luz suave (PMREM), sombras macias, feixes de luz, partículas,
//  oclusão de ambiente e profundidade de campo (pos.js).
//  5 setores coloridos (um por fandom, só nome e cor) com torcida instanciada e lightsticks; palco com o
//  robô apresentador (gravata-borboleta e microfone), cheque gigante de R$ 1 milhão, canhões de confete
//  e um telão com o medidor de decibéis. Nenhum rosto de ídolo, nenhum logo oficial.
// ============================================================================
import * as THREE from '../../vendor/three.module.min.js';
import * as L from './linha.js';
import { criarRobo } from './robo.js';
import { criarPos } from './pos.js';
import { fabricaAtleta, parado, comemora, danca } from './atleta.js';

const { clamp, smooth, lerp, FANDOMS } = L;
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
const PR = 17.4, NROW = 12, STEP_R = 1.0, STEP_Y = 0.72, Y0 = 1.3;   // arquibancada: raio inicial, fileiras, degrau
const rowR = (i) => PR + 0.5 + i * STEP_R, rowY = (i) => Y0 + i * STEP_Y;

export async function createScene({ width = 1080, height = 1920, quality = 1 }) {
  const W = Math.round(width * quality), H = Math.round(height * quality);
  const glCanvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const pos = criarPos(THREE, renderer, W, H);
  const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 220);
  const scene = new THREE.Scene();
  const liso = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.62, metalness: 0, ...o });
  const mesh = (geo, mat, x, y, z, par = scene, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; par.add(m); return m; };
  const DOT = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const brilho = (cor, s, x, y, z, op = 0.5, par = scene) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: cor, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); sp.position.set(x, y, z); sp.scale.setScalar(s); par.add(sp); return sp; };

  // ------------------------------------------------------------ céu noturno estrelado + ambiente
  const ceuM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ganho: { value: 1 } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float ganho; varying vec3 vDir;
      float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      void main(){ float y = clamp(vDir.y, -0.2, 1.0);
        vec3 c = mix(vec3(0.42, 0.30, 0.55), vec3(0.20, 0.16, 0.40), smoothstep(0.0, 0.3, y)); c = mix(c, vec3(0.06, 0.07, 0.20), smoothstep(0.3, 0.95, y));
        vec3 q = floor(vDir * 220.0); float s = h(q); c += vec3(0.9, 0.9, 1.0) * step(0.9965, s) * smoothstep(0.08, 0.4, y) * (0.6 + 0.4 * h(q + 3.0));
        gl_FragColor = vec4(c * ganho, 1.0); }` });
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(200, 48, 24), ceuM); scene.add(ceu);
  scene.fog = new THREE.FogExp2(0x2a2444, 0.0035);
  const envCena = new THREE.Scene(); envCena.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), ceuM));
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; const m = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 8), new THREE.MeshBasicMaterial({ color: [0xffe0c0, 0xd8c8ff, 0xffc8e0][k % 3] })); m.position.set(Math.cos(a) * 8, 4, Math.sin(a) * 8); envCena.add(m); }
  ceuM.uniforms.ganho.value = 0.8; const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(envCena, 0.04).texture; ceuM.uniforms.ganho.value = 1;
  scene.environmentIntensity = 0.6;
  const hemi = new THREE.HemisphereLight(0xb8b0ff, 0x3a2a4a, 0.35); scene.add(hemi);
  const sol = new THREE.DirectionalLight(0xfff0e0, 2.2); sol.castShadow = true; sol.shadow.mapSize.set(4096, 4096); sol.shadow.bias = -0.0003; sol.shadow.normalBias = 0.03;
  Object.assign(sol.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 110 }); scene.add(sol, sol.target);
  const preench = new THREE.DirectionalLight(0xd8c8ff, 0.5); scene.add(preench, preench.target);

  // ------------------------------------------------------------ campo, pista
  const gramaTex = canvasTex(512, 512, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#5aa86a' : '#66b476'; g.fillRect(0, i * 64, w, 64); } g.globalAlpha = 0.08; for (let i = 0; i < 5000; i++) { g.fillStyle = Math.random() < 0.5 ? '#000' : '#fff'; g.fillRect(Math.random() * w, Math.random() * h, 2, 3); } }, [2, 2]);
  mesh(new THREE.CircleGeometry(15.4, 96), liso(0xffffff, { map: gramaTex, roughness: 0.9 }), 0, 0, 0, scene, false).rotation.x = -Math.PI / 2;
  mesh(new THREE.RingGeometry(15.4, PR + 0.1, 96), liso(0xc8a0d8, { roughness: 0.8 }), 0, 0.005, 0, scene, false).rotation.x = -Math.PI / 2;
  for (const r of [15.9, 16.4, 16.9]) mesh(new THREE.RingGeometry(r - 0.02, r + 0.02, 96), liso(0xffffff, { roughness: 0.6 }), 0, 0.01, 0, scene, false).rotation.x = -Math.PI / 2;
  mesh(new THREE.RingGeometry(4.0, 4.12, 64), liso(0xffffff), 0, 0.012, 0, scene, false).rotation.x = -Math.PI / 2;
  mesh(new THREE.RingGeometry(80, 200, 32), liso(0x1a1828), 0, -0.05, 0, scene, false).rotation.x = -Math.PI / 2;

  // ------------------------------------------------------------ arquibancadas em degraus, 5 setores
  const perfil = [new THREE.Vector2(PR, 0), new THREE.Vector2(PR, Y0 - 0.05), new THREE.Vector2(PR + 0.05, Y0)];
  for (let i = 0; i < NROW; i++) { const r0 = PR + i * STEP_R, y = rowY(i); perfil.push(new THREE.Vector2(r0 + STEP_R - 0.06, y), new THREE.Vector2(r0 + STEP_R, y + 0.06), new THREE.Vector2(r0 + STEP_R, y + STEP_Y - 0.06), new THREE.Vector2(r0 + STEP_R + 0.06, y + STEP_Y)); }
  const rTopo = PR + NROW * STEP_R, yTopo = rowY(NROW);
  perfil.push(new THREE.Vector2(rTopo + 0.6, yTopo), new THREE.Vector2(rTopo + 0.6, yTopo + 1.6), new THREE.Vector2(rTopo + 1.0, yTopo + 1.6), new THREE.Vector2(rTopo + 1.0, 0));
  const setorLuz = [], aneis = [];
  FANDOMS.forEach((f, fi) => {
    const k = f.setor, a0 = Math.PI + 0.7 + k * L.SETOR_LARG;
    const cor = new THREE.Color(f.cor).lerp(new THREE.Color(0xf4f0ff), 0.45);
    const g = new THREE.LatheGeometry(perfil, 40, a0 + 0.015, L.SETOR_LARG - 0.03); g.computeVertexNormals();
    mesh(g, liso(cor, { roughness: 0.7, side: THREE.DoubleSide }), 0, 0, 0);
    // faixa do fandom na mureta (só o nome) e corrimão neon
    const ft = canvasTex(1024, 128, (c, w, h) => { c.fillStyle = hex(f.cor2 === 0x24222a ? 0x24222a : f.cor2); c.fillRect(0, 0, w, h); c.fillStyle = hex(f.cor); c.font = `900 96px ${F}`; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let x = 128; x < w; x += 384) c.fillText(f.nome, x + 64, h / 2 + 4); });
    const fg = new THREE.CylinderGeometry(PR - 0.03, PR - 0.03, 0.9, 40, 1, true, a0 + 0.06, L.SETOR_LARG - 0.12);
    mesh(fg, new THREE.MeshStandardMaterial({ map: ft, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: ft, emissiveIntensity: 0.35, roughness: 0.6 }), 0, 0.6, 0, scene, false);
    const neon = new THREE.Mesh(new THREE.TorusGeometry(PR + 0.04, 0.035, 8, 64, L.SETOR_LARG - 0.06), new THREE.MeshBasicMaterial({ color: f.ls, toneMapped: false }));
    neon.rotation.x = Math.PI / 2; neon.rotation.z = -(a0 + 0.03) + Math.PI / 2 - (L.SETOR_LARG - 0.06); neon.position.y = Y0 + 0.02; scene.add(neon);
    const ac = L.SETOR_ANG(k); const pl = new THREE.PointLight(f.ls, 30, 22, 1.4); pl.position.set(Math.sin(ac) * (PR + 4), 7, Math.cos(ac) * (PR + 4)); scene.add(pl); setorLuz.push(pl);
    // anéis de som (arcos que saem do setor rumo ao campo)
    const arr = []; for (let j = 0; j < 4; j++) { const ag = new THREE.RingGeometry(0.965, 1.0, 48, 1, a0 + 0.05 - Math.PI / 2, L.SETOR_LARG - 0.1); const m = new THREE.Mesh(ag, new THREE.MeshBasicMaterial({ color: f.ls, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.y = 4.5; scene.add(m); arr.push(m); }
    aneis.push(arr);
  });
  // anel de cobertura com refletores
  const coberturaG = new THREE.Group(); scene.add(coberturaG);
  mesh(new THREE.TorusGeometry(rTopo + 0.8, 0.25, 10, 120), liso(0xe8e4f4, { metalness: 0.4, roughness: 0.35 }), 0, yTopo + 3.2, 0, coberturaG).rotation.x = Math.PI / 2;
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; if (Math.cos(a) < -0.82) continue; mesh(new THREE.CylinderGeometry(0.09, 0.12, 3.2, 10), liso(0xd8d4e4, { metalness: 0.4 }), Math.sin(a) * (rTopo + 0.8), yTopo + 1.6, Math.cos(a) * (rTopo + 0.8), coberturaG); brilho(0xfff4e0, 2.2, Math.sin(a) * (rTopo + 0.6), yTopo + 3.0, Math.cos(a) * (rTopo + 0.6), 0.55); mesh(new THREE.SphereGeometry(0.22, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff8f0, toneMapped: false }), Math.sin(a) * (rTopo + 0.6), yTopo + 3.0, Math.cos(a) * (rTopo + 0.6), coberturaG, false); }

  // ------------------------------------------------------------ torcida instanciada + lightsticks
  const lugares = [];   // {x,y,z,fi,ph}
  FANDOMS.forEach((f, fi) => { const a0 = Math.PI + 0.7 + f.setor * L.SETOR_LARG; for (let i = 0; i < NROW; i++) { const r = rowR(i), n = Math.floor((L.SETOR_LARG - 0.08) * r / 0.62); for (let j = 0; j < n; j++) { const a = a0 + 0.04 + (j + 0.5 + (i % 2) * 0.25) / n * (L.SETOR_LARG - 0.08); lugares.push({ x: Math.sin(a) * (r + (hash(j + i * 7) - 0.5) * 0.12), y: rowY(i), z: Math.cos(a) * (r + (hash(j + i * 5) - 0.5) * 0.12), fi, ph: hash(j * 3.1 + i * 17 + fi * 101) * 6.28, row: i, a }); } } });
  const NP = lugares.length;
  const corpoI = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.2, 0.42, 4, 12), liso(0xffffff, { roughness: 0.75 }), NP);
  const cabecaI = new THREE.InstancedMesh(new THREE.SphereGeometry(0.14, 14, 10), liso(0xffffff, { roughness: 0.6 }), NP);
  const bracoI = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.045, 0.42, 3, 8), liso(0xffffff, { roughness: 0.6 }), NP);
  [corpoI, cabecaI, bracoI].forEach((m) => { m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); });
  const c = new THREE.Color();
  lugares.forEach((p, i) => { const f = FANDOMS[p.fi]; corpoI.setColorAt(i, c.setHex(hash(i + 0.3) < 0.62 ? f.cor : (f.cor2 === 0x24222a ? 0x2a2830 : f.cor2)).lerp(new THREE.Color(0xffffff), 0.08)); const pele = PELES[Math.floor(hash(i * 1.7) * PELES.length)]; cabecaI.setColorAt(i, c.setHex(hash(i + 9) < 0.5 ? [0x2a1a14, 0x1a1410, 0x4a2a18, 0xe8d0a0][Math.floor(hash(i + 4) * 4)] : pele)); bracoI.setColorAt(i, c.setHex(pele)); });
  const lsPos = new Float32Array(NP * 3), lsCor = new Float32Array(NP * 3), lsGeo = new THREE.BufferGeometry();
  lsGeo.setAttribute('position', new THREE.BufferAttribute(lsPos, 3)); lsGeo.setAttribute('color', new THREE.BufferAttribute(lsCor, 3));
  lugares.forEach((p, i) => { c.setHex(FANDOMS[p.fi].ls); lsCor[i * 3] = c.r; lsCor[i * 3 + 1] = c.g; lsCor[i * 3 + 2] = c.b; });
  const lsMat = new THREE.PointsMaterial({ map: DOT, size: 0.42, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const lsPts = new THREE.Points(lsGeo, lsMat); lsPts.frustumCulled = false; scene.add(lsPts);
  const dm = new THREE.Object3D();

  // ------------------------------------------------------------ palco, telão, cheque gigante, canhões
  const [PX, , PZ] = L.PALCO; const palco = new THREE.Group(); palco.position.set(PX, 0, PZ); scene.add(palco);
  mesh(new THREE.CylinderGeometry(4.6, 4.8, 0.9, 64), liso(0x2a2640, { roughness: 0.35, metalness: 0.3 }), 0, 0.45, 0, palco);
  const pisoP = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#3a3458'; g.fillRect(0, 0, w, h); for (let r = 240; r > 0; r -= 40) { g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 3; g.beginPath(); g.arc(256, 256, r, 0, 7); g.stroke(); } const gr = g.createRadialGradient(256, 256, 0, 256, 256, 256); gr.addColorStop(0, 'rgba(255,210,63,0.35)'); gr.addColorStop(1, 'rgba(255,210,63,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  mesh(new THREE.CircleGeometry(4.55, 64), liso(0xffffff, { map: pisoP, roughness: 0.25, metalness: 0.2 }), 0, 0.905, 0, palco, false).rotation.x = -Math.PI / 2;
  const ledPalco = new THREE.Mesh(new THREE.TorusGeometry(4.72, 0.05, 8, 96), new THREE.MeshBasicMaterial({ color: 0xffd23f, toneMapped: false })); ledPalco.rotation.x = Math.PI / 2; ledPalco.position.y = 0.88; palco.add(ledPalco);
  for (let k = 0; k < 4; k++) mesh(caixaR(2.4, 0.22, 0.6, 0.06, 2), liso(0x3a3458), 0, 0.11 + k * 0 , 4.9 + k * 0, palco).visible = k === 0;
  mesh(caixaR(2.6, 0.45, 1.2, 0.08, 3), liso(0x3a3458), 0, 0.22, 4.95, palco);
  // telão
  const TELA = canvasTex(1024, 512, null);
  const telao = new THREE.Group(); telao.position.set(0, 6.6, -17.2); scene.add(telao);
  mesh(caixaR(14.0, 7.6, 0.5, 0.2, 4), liso(0x1a1826, { metalness: 0.4, roughness: 0.4 }), 0, 0, -0.1, telao);
  mesh(new THREE.PlaneGeometry(13.2, 6.6), new THREE.MeshBasicMaterial({ map: TELA, toneMapped: false }), 0, 0, 0.17, telao, false);
  for (const x of [-5.5, 5.5]) mesh(new THREE.CylinderGeometry(0.25, 0.3, 6.6, 16), liso(0x3a3650, { metalness: 0.5, roughness: 0.3 }), x, -6.6, -0.3, telao);
  const telaGlow = brilho(0xc8a8ff, 18, 0, 6.6, -16.6, 0.12);
  // cheque gigante num cavalete
  const chequeTex = canvasTex(1024, 480, (g, w, h) => { g.fillStyle = '#f8fff4'; rr(g, 6, 6, w - 12, h - 12, 30); g.fill(); g.strokeStyle = '#3aa86a'; g.lineWidth = 10; rr(g, 26, 26, w - 52, h - 52, 22); g.stroke();
    g.fillStyle = '#2a6a4a'; g.font = `700 40px ${F}`; g.textAlign = 'left'; g.fillText('PAGUE A:  O FANDOM MAIS BARULHENTO', 70, 110); g.fillRect(70, 124, 880, 4);
    g.textAlign = 'center'; g.fillStyle = '#1a3a2a'; g.font = `900 150px ${F}`; g.fillText('R$ 1.000.000', w / 2, 300); g.font = `700 36px ${F}`; g.fillStyle = '#2a6a4a'; g.fillText('UM MILHÃO DE REAIS', w / 2, 370); g.textAlign = 'right'; g.fillText('PROJETO E SE?', w - 70, 430); });
  const cheque = new THREE.Group(); cheque.position.set(-2.9, 0.9, -1.3); cheque.rotation.y = 0.3; palco.add(cheque);
  mesh(caixaR(2.6, 1.22, 0.06, 0.04, 2), liso(0xffffff, { map: chequeTex, roughness: 0.5 }), 0, 1.75, 0, cheque);
  for (const [x, rz] of [[-0.8, 0.12], [0.8, -0.12]]) mesh(caixaR(0.07, 2.4, 0.07, 0.02, 2), liso(0xc89a6a), x, 1.1, -0.12, cheque).rotation.z = rz;
  // canhões de confete (carregados, nunca disparam)
  const canhoes = [];
  for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * (s < 0 ? 1.9 : 2.9), 0.9, -2.6); g.rotation.z = -s * 0.3; palco.add(g); mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.5, 24), liso(0x2a2a34, { metalness: 0.6, roughness: 0.3 }), 0, 0.25, 0, g); const tubo = mesh(new THREE.CylinderGeometry(0.24, 0.3, 1.5, 24), liso(0xffd23f, { metalness: 0.5, roughness: 0.25 }), 0, 1.15, 0, g); mesh(new THREE.TorusGeometry(0.25, 0.05, 8, 24), liso(0xfff0a0, { metalness: 0.6 }), 0, 1.9, 0, g).rotation.x = Math.PI / 2;
    for (let k = 0; k < 14; k++) { const p = mesh(new THREE.PlaneGeometry(0.1, 0.06), liso([0xff8ac0, 0xc8a8ff, 0xffd23f, 0x9ad8ff, 0x9af0b0][k % 5], { side: THREE.DoubleSide }), (hash(k + s) - 0.5) * 0.36, 1.88 + hash(k * 2 + s) * 0.08, (hash(k * 3 + s) - 0.5) * 0.36, g, false); p.rotation.set(hash(k) * 3, hash(k + 1) * 3, 0); }
    const gl = brilho(0xffd23f, 1.4, 0, 2.0, 0, 0, g); canhoes.push({ g, gl, tubo }); }
  // treliça com refletores coloridos (feixes)
  const feixes = [];
  const trel = liso(0x8a86a0, { metalness: 0.6, roughness: 0.35 });
  mesh(caixaR(10.5, 0.25, 0.25, 0.05, 2), trel, 0, 6.0, 2.2, palco); for (const x of [-5.2, 5.2]) mesh(caixaR(0.25, 6.0, 0.25, 0.05, 2), trel, x, 3.0, 2.2, palco);
  const coneGeo = new THREE.ConeGeometry(1.3, 6.5, 32, 1, true); coneGeo.translate(0, -3.25, 0);
  for (let k = 0; k < 5; k++) { const x = -4 + k * 2; const m = new THREE.Mesh(coneGeo, new THREE.MeshBasicMaterial({ color: FANDOMS[k].ls, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.position.set(x, 5.9, 2.2); palco.add(m); feixes.push(m); brilho(FANDOMS[k].ls, 0.7, x, 5.85, 2.2, 0.8, palco); }
  const holofote = new THREE.SpotLight(0xfff0e0, 120, 30, 0.38, 0.6, 1.5); holofote.position.set(PX + 2, 11, PZ + 8); holofote.target.position.set(PX, 1, PZ); holofote.castShadow = false; scene.add(holofote, holofote.target);
  // feixes de busca varrendo o céu
  const buscas = []; for (let k = 0; k < 4; k++) { const geo = new THREE.CylinderGeometry(1.4, 0.2, 60, 24, 1, true); geo.translate(0, 30, 0); const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: [0xc8a8ff, 0xff8ac0, 0x9ad8ff, 0xffd8a0][k], transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false })); const a = (k + 0.5) / 4 * Math.PI * 2; m.position.set(Math.sin(a) * (rTopo + 0.6), yTopo + 3, Math.cos(a) * (rTopo + 0.6)); scene.add(m); buscas.push(m); }

  // ------------------------------------------------------------ robô apresentador + fãs da primeira fila
  const R = criarRobo(THREE, caixaR); scene.add(R.root);
  const gravataM = liso(0xff3a5a, { roughness: 0.35, clearcoat: 0.6 });
  for (const s of [-1, 1]) { const cn = mesh(new THREE.ConeGeometry(0.06, 0.12, 16), gravataM, s * 0.06, 0.6, 0.12, R.torso); cn.rotation.z = s * Math.PI / 2; }
  mesh(new THREE.SphereGeometry(0.03, 12, 8), gravataM, 0, 0.6, 0.13, R.torso);
  const mic = new THREE.Group(); R.maoR.add(mic); mic.position.set(0, -0.3, 0.04); mic.rotation.x = -0.4;
  mesh(new THREE.CylinderGeometry(0.022, 0.016, 0.2, 12), liso(0x2a2a30, { metalness: 0.5, roughness: 0.3 }), 0, 0.06, 0, mic); mesh(new THREE.SphereGeometry(0.042, 16, 12), liso(0xb8bcc8, { metalness: 0.8, roughness: 0.3 }), 0, 0.18, 0, mic);
  const A = fabricaAtleta(THREE);
  const ESTILOS = ['franja', 'longo', 'volume', 'curto', 'longo', 'franja'], CABELOS = [0x2a1a14, 0x3a2418, 0xd8c8ff, 0x1a1410, 0xf4b8c8, 0x4a2a18, 0x16141a, 0xffd8a0];
  const fas = []; FANDOMS.forEach((f, fi) => { for (let j = 0; j < 3; j++) { const n = fi * 3 + j; const a = A({ casual: true, camisa: j === 1 ? (f.cor2 === 0x24222a ? 0x24222a : f.cor2) : f.cor, camisa2: j === 1 ? f.cor : 0xffffff, estampa: j === 0 ? f.nome : j === 2 ? '♡' : null, calcao: [0x5a6a9a, 0x3a3a44, 0xf4eef8][j], meiao: 0xffffff, meiaBaixa: true, chuteira: 0xfaf6f2, num: '', estilo: ESTILOS[(n * 7) % 6], cabelo: CABELOS[(n * 5) % 8], pele: PELES[(n * 7 + 2) % 6] }); a.root.visible = false; scene.add(a.root); fas.push({ a, fi, j }); } });
  const mkLS = (cor) => { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.24, 12), liso(0x3a3a44), 0, 0.1, 0, g); mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshBasicMaterial({ color: cor, toneMapped: false }), 0, 0.27, 0, g, false); brilho(cor, 0.55, 0, 0.27, 0, 0.75, g); scene.add(g); return g; };
  const lsFas = fas.map(({ fi }) => mkLS(FANDOMS[fi].ls));

  // ------------------------------------------------------------ confete ambiente / partículas
  const NPa = 200, paPos = new Float32Array(NPa * 3), paGeo = new THREE.BufferGeometry(); paGeo.setAttribute('position', new THREE.BufferAttribute(paPos, 3));
  const particulas = new THREE.Points(paGeo, new THREE.PointsMaterial({ map: DOT, color: 0xffe8c8, size: 0.1, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); particulas.frustumCulled = false; scene.add(particulas);

  // ------------------------------------------------------------ telão: medidor de decibéis
  let telaKey = '';
  function desenhaTela(t, nome) {
    const r = L.rodada(t), db = L.medidor(t);
    const key = `${nome}|${r ? r.i : -1}|${Math.round(db * 2)}|${Math.floor(t * 6) % 2}`; if (key === telaKey) return; telaKey = key;
    const g = TELA.userData.g, w = 1024, h = 512;
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#1a1438'); bg.addColorStop(1, '#0a0a18'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 1; for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const gauge = (cx, cy, R0, v, cor) => {
      const a0 = Math.PI * 0.8, a1 = Math.PI * 2.2, va = a0 + (a1 - a0) * clamp((v - 40) / 100);
      for (let k = 0; k < 50; k++) { const u = k / 50, a = a0 + (a1 - a0) * u, on = a <= va; const cc = u < 0.55 ? [93, 255, 122] : u < 0.8 ? [255, 210, 63] : [255, 59, 59]; g.strokeStyle = `rgba(${cc[0]},${cc[1]},${cc[2]},${on ? 1 : 0.15})`; g.lineWidth = 28; g.beginPath(); g.arc(cx, cy, R0, a, a + (a1 - a0) / 50 * 0.75); g.stroke(); }
      g.save(); g.translate(cx, cy); g.rotate(va); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -8); g.lineTo(R0 - 30, 0); g.lineTo(0, 8); g.fill(); g.restore(); g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, 16, 0, 7); g.fill();
      g.fillStyle = cor; g.font = `900 120px ${F}`; g.fillText(String(Math.round(v)), cx, cy + R0 * 0.55); g.font = `900 40px ${F}`; g.fillStyle = '#fff'; g.fillText('dB', cx, cy + R0 * 0.55 + 74);
    };
    if (nome === 'final' || (nome === 'enquete' && false)) {
      g.fillStyle = '#ffd23f'; g.font = `900 64px ${F}`; g.fillText('GRANDE FINAL', w / 2, 52);
      [0, 1].forEach((k) => { const f = FANDOMS[k], v = t < L.EV.final + 0.01 ? 60 : L.finalLado(t, k), x = k ? 770 : 254; g.fillStyle = hex(f.ls); g.font = `900 78px ${F}`; g.fillText(f.nome, x, 128);
        const bh = 300, y0 = 480, fill = clamp((v - 40) / 90); for (let s = 0; s < 20; s++) { const u = s / 20, on = u < fill; g.fillStyle = on ? (u < 0.55 ? '#5dff7a' : u < 0.8 ? '#ffd23f' : '#ff3b3b') : 'rgba(255,255,255,0.08)'; rr(g, x - 110, y0 - (s + 1) * (bh / 20), 220, bh / 20 - 4, 4); g.fill(); }
        g.fillStyle = '#fff'; g.font = `900 64px ${F}`; g.fillText(`${Math.round(v)} dB`, x + (k ? -260 : 260), 330); });
      g.fillStyle = '#fff'; g.font = `900 90px ${F}`; g.fillText('×', w / 2, 250);
      if (t > L.EV.limite && Math.floor(t * 6) % 2) { g.fillStyle = '#ff3b3b'; g.font = `900 70px ${F}`; g.fillText('LIMITE!', w / 2, 420); }
      if (t > L.EV.confete) { g.fillStyle = 'rgba(10,8,20,0.82)'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd23f'; g.font = `900 240px ${F}`; g.fillText('???', w / 2, 230); g.fillStyle = '#fff'; g.font = `900 60px ${F}`; g.fillText('QUEM LEVA O MILHÃO?', w / 2, 420); }
    } else if (r) {
      const f = FANDOMS[r.f]; g.fillStyle = hex(f.ls); g.font = `900 64px ${F}`; g.fillText(`RODADA ${r.i + 1}/5 • ${f.nome}`, w / 2, 52);
      gauge(330, 300, 190, db, hex(f.ls));
      // placar das rodadas anteriores
      g.textAlign = 'left'; g.font = `900 44px ${F}`; for (let k = 0; k <= r.i; k++) { const ff = FANDOMS[L.RODADAS[k]], v = k < r.i ? ff.db : Math.round(db); g.fillStyle = hex(ff.ls); g.fillText(ff.nome, 640, 140 + k * 72); g.fillStyle = '#fff'; g.textAlign = 'right'; g.fillText(k < r.i || r.u > 3.0 ? `${v} dB` : '...', 980, 140 + k * 72); g.textAlign = 'left'; }
      g.textAlign = 'center';
    } else {
      g.fillStyle = '#ffd23f'; g.font = `900 64px ${F}`; g.fillText('QUEM GRITA MAIS ALTO?', w / 2, 52); gauge(330, 300, 190, db, '#ffd23f');
      g.fillStyle = '#5dff7a'; g.font = `900 92px ${F}`; g.fillText('R$ 1', 770, 220); g.fillText('MILHÃO', 770, 320); g.fillStyle = '#fff'; g.font = `900 40px ${F}`; g.fillText('PRO FANDOM MAIS', 770, 400); g.fillText('BARULHENTO', 770, 446);
    }
    TELA.needsUpdate = true;
  }

  function renderFrame(t) {
    const S = L.shot(t), { nome, cam } = S, r = L.rodada(t), db = L.medidor(t);
    desenhaTela(t, nome);
    // ---- quem está gritando: intensidade por fandom
    const grita = FANDOMS.map((f, fi) => {
      if (r) return fi === r.f ? smooth(0.1, 0.6, r.u) * (1 - smooth(4.7, 5.2, r.u)) : 0.12;
      if (nome === 'final') return fi < 2 ? (t < L.EV.juntos ? 0.35 : t < L.EV.confete ? 1 : 0.55) : 0.15;
      if (nome === 'gancho') return 0.25 + 0.75 * smooth(0.6, 3.0, t);
      if (nome === 'enquete') return 0.45;
      return 0.2;
    });
    // ---- torcida
    for (let i = 0; i < NP; i++) {
      const p = lugares[i], gi = grita[p.fi], pulo = gi * 0.22 * Math.abs(Math.sin(t * 7.5 + p.ph)), bal = 0.03 * Math.sin(t * 2 + p.ph);
      const y = p.y + pulo; const ang = p.a;
      dm.position.set(p.x, y + 0.42, p.z); dm.rotation.set(0, ang, bal); dm.scale.set(1, 1, 0.85); dm.updateMatrix(); corpoI.setMatrixAt(i, dm.matrix);
      dm.position.set(p.x, y + 0.98, p.z); dm.scale.set(1, 1.08, 1); dm.updateMatrix(); cabecaI.setMatrixAt(i, dm.matrix);
      const lado = (i % 2 ? 1 : -1), bx = Math.cos(ang) * lado * 0.21, bz = -Math.sin(ang) * lado * 0.21, wave = 0.35 * Math.sin(t * 4 + p.ph) * (0.4 + gi);
      dm.position.set(p.x + bx, y + 1.05, p.z + bz); dm.rotation.set(0, ang, lado * (0.25 + wave)); dm.scale.set(1, 1, 1); dm.updateMatrix(); bracoI.setMatrixAt(i, dm.matrix);
      lsPos[i * 3] = p.x + bx * 1.6 + Math.cos(ang) * lado * Math.sin(lado * (0.25 + wave)) * 0.25; lsPos[i * 3 + 1] = y + 1.42; lsPos[i * 3 + 2] = p.z + bz * 1.6 - Math.sin(ang) * lado * Math.sin(lado * (0.25 + wave)) * 0.25;
    }
    corpoI.instanceMatrix.needsUpdate = true; cabecaI.instanceMatrix.needsUpdate = true; bracoI.instanceMatrix.needsUpdate = true; lsGeo.attributes.position.needsUpdate = true;
    lsMat.size = S.sub === 'grito' ? 0.26 : 0.42;
    // ---- luzes dos setores e anéis de som
    setorLuz.forEach((pl, fi) => (pl.intensity = 14 + 40 * grita[fi] * (0.8 + 0.2 * Math.sin(t * 9 + fi))));
    aneis.forEach((arr, fi) => arr.forEach((m, j) => { const gi = grita[fi] > 0.5 ? grita[fi] : 0; const u = ((t * 0.7 + j / 4) % 1); m.scale.setScalar(PR - 1 - 10 * u); m.material.opacity = gi * 0.75 * (1 - u) * smooth(0, 0.1, u); m.position.y = 3.0 + 3 * u; }));
    feixes.forEach((m, k) => { m.rotation.z = 0.35 * Math.sin(t * 0.9 + k * 1.3); m.rotation.x = 0.25 * Math.sin(t * 0.7 + k); m.material.opacity = 0.05 + 0.04 * Math.sin(t * 3 + k); });
    buscas.forEach((m, k) => { m.rotation.z = 0.45 * Math.sin(t * 0.35 + k * 1.7); m.rotation.x = 0.35 * Math.cos(t * 0.3 + k); });
    ledPalco.material.color.setHSL((t * 0.08) % 1, 0.7, 0.65);
    const carga = nome === 'final' && t > L.EV.confete ? smooth(L.EV.confete, L.EV.enquete, t) : 0;
    canhoes.forEach(({ g, gl }, k) => { gl.material.opacity = carga * (0.5 + 0.5 * Math.sin(t * 14 + k)); g.position.x = (k ? 2.9 : -1.9) + carga * 0.015 * Math.sin(t * 50 + k); });
    // ---- robô apresentador
    R.root.visible = true; R.root.position.set(PX, 0.9, PZ); R.root.rotation.set(0, 0, 0);
    const tremor = 0.02 * Math.sin(t * 40);
    const ouvidos = { aLx: -2.75, aRx: -2.75, aLz: 0.55, aRz: 0.55, eL: 2.2, eR: 2.2, head: 0.12, y: -0.04 + tremor * 0.5, headZ: tremor * 2, torso: 0.1 };
    if (nome === 'apresenta') R.pose({ aRx: -1.25, aRz: 0.25, eR: 1.75, aLz: 0.6 + 0.5 * Math.abs(Math.sin(t * 2.5)), eL: 0.4, headY: 0.2 * Math.sin(t * 1.5), y: -0.01 * Math.abs(Math.sin(t * 5)) });
    else if (S.sub === 'medidor') { const uu = r ? r.u : t - L.EV.limite; R.pose(uu > 2.9 || nome === 'final' ? ouvidos : { aRx: -1.25, aRz: 0.25, eR: 1.75, aLz: 0.3, headY: -0.6, head: -0.25 }); R.root.rotation.y = 0.15; R.root.position.x = PX - 1.1; }
    else if (S.sub === 'confete') { R.root.position.x = PX + 0.4; R.root.rotation.y = -0.35; R.pose({ aLz: 1.25, aLx: -0.2, eL: 0.2, aRx: -1.25, aRz: 0.25, eR: 1.75, headY: 0.4 * Math.sin(t * 1.4), head: -0.05 }); }
    else R.pose({ aRx: -1.25, aRz: 0.25, eR: 1.75, aLz: 2.4 + 0.25 * Math.sin(t * 6), eL: 0.3, head: -0.15 });
    // ---- fãs na primeira fila do setor em foco
    fas.forEach(({ a }) => (a.root.visible = false)); lsFas.forEach((l) => (l.visible = false));
    const foco = S.sub === 'grito' ? (r ? r.f : S.lado) : null;
    if (foco != null) {
      const f = FANDOMS[foco], ac = L.SETOR_ANG(f.setor);
      fas.forEach(({ a, fi, j }, n) => { if (fi !== foco) return; const row = j === 1 ? 1 : 0, da = (j - 1) * 0.075 + (row ? 0.035 : 0), rr2 = rowR(row) - 0.05;
        a.root.visible = true; a.root.position.set(Math.sin(ac + da) * rr2, rowY(row), Math.cos(ac + da) * rr2); a.root.rotation.set(0, ac + da + Math.PI, 0);
        const gi = grita[fi]; a.pose(gi > 0.4 ? { ...comemora(t * 1.25, n), aRz: -2.75, aLz: 2.2 + 0.3 * Math.sin(t * 7 + n), head: -0.15 } : { ...parado(t, n), aRz: -2.4 });
        const l = lsFas[n]; l.visible = true; a.root.updateMatrixWorld(true); a.maoR.getWorldPosition(l.position); l.position.y -= 0.02; });
    }
    // ---- partículas (brilho no ar)
    for (let i = 0; i < NPa; i++) { const ph = hash(i) * 6.28; paPos[i * 3] = cam[1][0] + (hash(i + 1) - 0.5) * 20 + 0.5 * Math.sin(t * 0.3 + ph); paPos[i * 3 + 1] = 0.5 + ((hash(i + 2) * 14 + t * (0.12 + 0.08 * hash(i + 4))) % 14); paPos[i * 3 + 2] = cam[1][2] + (hash(i + 3) - 0.5) * 20 + 0.5 * Math.cos(t * 0.25 + ph); }
    paGeo.attributes.position.needsUpdate = true;
    // ---- câmera, luz e pós
    camera.position.set(...cam[0]); camera.lookAt(...cam[1]); camera.fov = cam[2]; camera.updateProjectionMatrix();
    const fx = clamp(cam[1][0], -16, 16), fz = clamp(cam[1][2], -16, 20);
    sol.target.position.set(fx * 0.6, 1, fz * 0.6); sol.position.set(fx * 0.6 - 14, 26, fz * 0.6 + 12);
    preench.target.position.copy(sol.target.position); preench.position.set(cam[0][0] + 4, cam[0][1] + 6, cam[0][2] + 6);
    ceu.position.copy(camera.position);
    const dist = Math.hypot(cam[0][0] - cam[1][0], cam[0][1] - cam[1][1], cam[0][2] - cam[1][2]);
    const fd = cam[3] ? cam[3] : S.sub === 'grito' ? dist * 0.72 : S.sub === 'duelo' ? 20 : S.sub === 'medidor' || S.sub === 'confete' || nome === 'apresenta' ? Math.hypot(cam[0][0] - PX, cam[0][1] - 1.8, cam[0][2] - PZ) : dist;
    pos.render(scene, camera, { foco: fd, faixa: cam[4] || Math.max(3, fd * 0.7), maxBlur: 7 * (W / 1080) * (dist < 12 ? 1.1 : 0.7), aoRaio: 0.45, aoForca: 0.5 });
    return { canvas: glCanvas, info: { nome, sub: S.sub, noite: true, db, flash: 0 } };
  }
  return { renderFrame };
}
