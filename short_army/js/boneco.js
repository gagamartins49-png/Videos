// ============================================================================
//  Boneco low-poly ARTICULADO (ombro + cotovelo, quadril + joelho, pescoço, tronco),
//  desenho próprio e genérico (Projeto E se?). Poses em radianos:
//    y, dx, torso, torsoZ, torsoY, head, headY, aLx, aLz, aRx, aRz, eL, eR, lL, lR, kL, kR, lLz, lRz
// ============================================================================
export function fabrica(THREE, std) {
  const glowM = (c) => new THREE.MeshBasicMaterial({ color: c });
  return function boneco({ pele = 0xe8c09a, cabelo = 0x1a1a24, terno = 0x2a2a34, camisa = 0xffffff, calca = null, gravata = null, faixa = false,
    escala = 1, franja = true, estilo = 'terno', longo = false, bone = null, sapato = 0x15151a } = {}) {
    const T = std(terno), C = std(camisa), P = std(calca ?? terno), K = std(0x15151a), S = std(pele), Hm = std(cabelo), SH = std(sapato, { roughness: 0.3, metalness: 0.2 });
    const root = new THREE.Group(), body = new THREE.Group(); body.scale.setScalar(escala); root.add(body);
    const hips = new THREE.Group(); hips.position.y = 0.93; body.add(hips);
    hips.add(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.22), P));
    const torso = new THREE.Group(); torso.position.y = 0.09; hips.add(torso);
    const blusa = estilo === 'terno' ? T : C;
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.52, 8), blusa); chest.position.y = 0.27; torso.add(chest);
    const ombro = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, 0.24), blusa); ombro.position.y = 0.5; torso.add(ombro);
    if (estilo === 'terno') {
      const peito = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.02), C); peito.position.set(0, 0.3, 0.17); torso.add(peito);
      for (const sx of [-1, 1]) { const lap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 0.02), std(terno, { roughness: 0.4 })); lap.position.set(sx * 0.07, 0.4, 0.182); lap.rotation.z = sx * 0.35; torso.add(lap); }
      for (let k = 0; k < 2; k++) { const bt = new THREE.Mesh(new THREE.IcosahedronGeometry(0.014, 0), std(0xd8c08a, { metalness: 0.7, roughness: 0.3 })); bt.position.set(0.075, 0.2 - k * 0.1, 0.18); torso.add(bt); }
    } else if (estilo === 'policial') {
      const dist = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.02), std(0xd8b84a, { metalness: 0.7, roughness: 0.3 })); dist.position.set(-0.09, 0.4, 0.18); torso.add(dist);
      const cinto = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.06, 8), K); cinto.position.y = 0.03; torso.add(cinto);
    } else {
      const gola = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 4, 10), C); gola.rotation.x = Math.PI / 2; gola.position.y = 0.53; torso.add(gola);
    }
    if (gravata) { const gv = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.02), std(gravata)); gv.position.set(0, 0.32, 0.185); torso.add(gv); }
    let sash = null;
    if (faixa) { sash = new THREE.Group(); torso.add(sash); const v = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.72, 0.03), std(0x2aa84a)); v.position.set(0, 0.28, 0.19); v.rotation.z = 0.75; sash.add(v); sash.visible = false; }
    const head = new THREE.Group(); head.position.y = 0.56; torso.add(head);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.1, 6), S); neck.position.y = 0.03; head.add(neck);
    const skull = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 2), S); skull.scale.set(0.95, 1.08, 0.95); skull.position.y = 0.19; head.add(skull);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.168, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.56), Hm); hair.position.y = 0.21; hair.rotation.x = -0.15; head.add(hair);
    if (!bone) for (let k = 0; k < 7; k++) { const tuf = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.13, 5), Hm); const a = -1.2 + k * 0.4; tuf.position.set(Math.sin(a) * 0.13, 0.31 - 0.02 * Math.abs(a), Math.cos(a) * 0.08 - 0.02); tuf.rotation.set(0.9 - 0.2 * Math.abs(a), 0, -a * 0.6); head.add(tuf); }
    const nuca = new THREE.Mesh(new THREE.BoxGeometry(0.28, longo ? 0.42 : 0.14, 0.08), Hm); nuca.position.set(0, longo ? 0.08 : 0.2, -0.12); head.add(nuca);
    if (longo) for (const sx of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.16), Hm); m.position.set(sx * 0.15, 0.12, -0.02); head.add(m); }
    if (franja && !bone) { const fr = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 0.06), Hm); fr.position.set(0, 0.315, 0.1); fr.rotation.x = 0.6; fr.scale.set(1, 0.8, 0.7); head.add(fr); }
    if (bone) { const cap = new THREE.Mesh(new THREE.SphereGeometry(0.172, 10, 5, 0, Math.PI * 2, 0, Math.PI * 0.5), std(bone)); cap.position.y = 0.23; head.add(cap); const aba = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.14), std(bone)); aba.position.set(0, 0.25, 0.17); head.add(aba); }
    for (const sx of [-1, 1]) { const ore = new THREE.Mesh(new THREE.IcosahedronGeometry(0.035, 0), S); ore.position.set(sx * 0.145, 0.18, 0); head.add(ore); }
    const branco = glowM(0xffffff);
    for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.032, 0.01), K); e.position.set(sx * 0.055, 0.2, 0.142); head.add(e); const br = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.01), branco); br.position.set(sx * 0.055 + 0.009, 0.208, 0.148); head.add(br); const sb = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.01, 0.01), Hm); sb.position.set(sx * 0.055, 0.235, 0.14); sb.rotation.z = -sx * 0.12; head.add(sb); }
    const boca = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.01), std(0xa85a5a)); boca.position.set(0, 0.12, 0.138); head.add(boca);
    // membros com duas partes (articulados)
    const seg = (parent, x, y, z, len, wd, mat) => { const p = new THREE.Group(); p.position.set(x, y, z); const m = new THREE.Mesh(new THREE.BoxGeometry(wd, len, wd), mat); m.position.y = -len / 2; p.add(m); const j = new THREE.Mesh(new THREE.IcosahedronGeometry(wd * 0.55, 0), mat); p.add(j); parent.add(p); return p; };
    const manga = estilo === 'terno' || estilo === 'policial' ? blusa : S;
    const braco = (sx) => { const up = seg(torso, sx * 0.25, 0.48, 0, 0.27, 0.1, blusa); const lo = seg(up, 0, -0.27, 0, 0.25, 0.088, manga); const mao = new THREE.Mesh(new THREE.IcosahedronGeometry(0.055, 0), S); mao.position.y = -0.28; lo.add(mao); return { up, lo, mao }; };
    const perna = (sx) => { const up = seg(hips, sx * 0.09, -0.06, 0, 0.43, 0.14, P); const lo = seg(up, 0, -0.43, 0, 0.41, 0.12, P); const pe = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.25), SH); pe.position.set(0, -0.44, 0.05); lo.add(pe); return { up, lo }; };
    const armL = braco(-1), armR = braco(1), legL = perna(-1), legR = perna(1);
    root.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    const pose = (p) => {
      hips.position.y = 0.93 + (p.y || 0); hips.position.x = p.dx || 0; hips.rotation.y = p.hipY || 0;
      torso.rotation.set(p.torso || 0, p.torsoY || 0, p.torsoZ || 0); head.rotation.set(p.head || 0, p.headY || 0, p.headZ || 0);
      armL.up.rotation.set(p.aLx || 0, 0, p.aLz || 0); armR.up.rotation.set(p.aRx || 0, 0, p.aRz || 0);
      armL.lo.rotation.x = -(p.eL || 0); armR.lo.rotation.x = -(p.eR || 0);
      legL.up.rotation.set(p.lL || 0, 0, p.lLz || 0); legR.up.rotation.set(p.lR || 0, 0, p.lRz || 0);
      legL.lo.rotation.x = p.kL || 0; legR.lo.rotation.x = p.kR || 0;
    };
    pose({});
    return { root, pose, armR: armR.lo, armL: armL.lo, maoR: armR.mao, sash, head, mats: { T, C, P, Hm } };
  };
}
// ciclos de movimento (todos articulados)
export const andar = (t, k = 1, ph = 0, vel = 7) => { const s = Math.sin(t * vel + ph) * k, c = Math.cos(t * vel + ph) * k; return { lL: 0.5 * s, lR: -0.5 * s, kL: 0.6 * Math.max(0, -c), kR: 0.6 * Math.max(0, c), aLx: -0.45 * s, aRx: 0.45 * s, eL: 0.35 + 0.2 * Math.max(0, s), eR: 0.35 + 0.2 * Math.max(0, -s), y: -0.03 * Math.abs(c) }; };
export const correr = (t, ph = 0) => { const s = Math.sin(t * 11 + ph), c = Math.cos(t * 11 + ph); return { lL: 0.9 * s, lR: -0.9 * s, kL: 1.3 * Math.max(0, -c) + 0.2, kR: 1.3 * Math.max(0, c) + 0.2, aLx: -0.9 * s, aRx: 0.9 * s, eL: 1.4, eR: 1.4, torso: 0.25, y: -0.06 + 0.05 * Math.abs(s) }; };
export const sentado = { lL: -1.5, lR: -1.5, kL: 1.5, kR: 1.5, y: -0.47, aLx: -0.5, aRx: -0.5, eL: 0.6, eR: 0.6 };
export const pular = (t, ph = 0) => { const j = Math.abs(Math.sin(t * 6 + ph)); return { y: 0.25 * j - 0.1 * (1 - j), kL: 0.6 * (1 - j), kR: 0.6 * (1 - j), lL: -0.3 * (1 - j), lR: -0.3 * (1 - j), aLz: 2.5 + 0.3 * j, aRz: -2.5 - 0.3 * j, eL: 0.2, eR: 0.2 }; };
// coreografia sincronizada articulada (troca de passo a cada 4 tempos, 120 BPM)
export function danca(t, i = 0, k = 1) {
  const b = t * 2 + i * 0.04, passo = Math.floor(b / 4) % 4, ph = b * Math.PI, s = Math.sin(ph), c = Math.cos(ph), up = Math.abs(s);
  let p;
  if (passo === 0) p = { aLz: 2.2 + 0.4 * s, aRz: -2.2 + 0.4 * s, eL: 0.4 + 0.4 * up, eR: 0.4 + 0.4 * up, y: -0.08 * up, kL: 0.25 * up, kR: 0.25 * up, lL: -0.12 * up, lR: -0.12 * up, torso: 0.05 * s, head: -0.1, dx: 0.1 * s };
  else if (passo === 1) p = { aRx: -1.5 * Math.max(0, s), aLx: -1.5 * Math.max(0, -s), eR: 1.2 * (1 - Math.max(0, s)), eL: 1.2 * (1 - Math.max(0, -s)), aLz: 0.3, aRz: -0.3, y: -0.08 * up, kL: 0.3 * up, kR: 0.3 * up, lL: -0.15 * up, lR: -0.15 * up, headY: 0.3 * s, torsoY: 0.25 * s };
  else if (passo === 2) p = { torso: 0.25 * c, head: -0.2 * c, aLz: 1.0 + 0.5 * c, aRz: -1.0 - 0.5 * c, aLx: -0.6, aRx: -0.6, eL: 1.6, eR: 1.6, y: -0.12 * up, kL: 0.4 * up, kR: 0.4 * up, lL: -0.2 * up, lR: -0.2 * up, dx: 0.18 * c, torsoZ: 0.12 * c };
  else p = { aLx: -1.2, aRx: -1.2, aLz: 0.9 * s, aRz: 0.9 * s, eL: 0.8, eR: 0.8, y: -0.1 * up, lL: 0.45 * Math.max(0, s), lR: 0.45 * Math.max(0, -s), kL: 0.7 * Math.max(0, s), kR: 0.7 * Math.max(0, -s), headY: -0.25 * s, torsoY: -0.2 * s };
  for (const key of Object.keys(p)) p[key] *= k;
  return p;
}
export const FORM = [[0, 0], [-0.75, 0.5], [0.75, 0.5], [-1.5, 1.0], [1.5, 1.0], [-2.25, 1.5], [2.25, 1.5]];
export const IDOLS = [[0x1a1a24, 0xf2f2f6, 0x9a6ad8], [0xd8d8e8, 0x2a2a34, 0xffffff], [0xff9ac8, 0xf2f2f6, 0x2a2a34], [0xffd88a, 0x6a4ab8, 0xffffff],
  [0x8ae8d0, 0x2a2a34, 0xc8a8ff], [0x6a4a3a, 0xc8b8f0, 0xffffff], [0xa88aff, 0x1a1a24, 0xf2f2f6]];
