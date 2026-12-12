// ============================================================================
//  Atleta low-poly "realista" (Projeto E se? #027): proporção de gente de verdade (~1,78 m,
//  7,5 cabeças), tronco torneado (peito > cintura), ombros, quadril, membros afunilados com
//  articulações, mãos com polegar, chuteiras, rosto com queixo/nariz/orelhas/sobrancelhas e
//  cabelo com mechas. Facetado (flatShading) — bonito e polido, nada de palitinho.
//  Poses (radianos): y, dx, rotY, torso, torsoY, torsoZ, head, headY, headZ,
//    aLx, aLy, aLz, aRx, aRy, aRz, eL, eR, lL, lR, lLz, lRz, kL, kR, fL, fR
// ============================================================================
export function fabricaAtleta(THREE) {
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.72, metalness: 0, flatShading: true, ...o });
  const camisaTex = (cor, cor2, num, nome) => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
    g.fillStyle = cor; g.fillRect(0, 0, 512, 256);
    g.fillStyle = cor2; g.fillRect(0, 0, 512, 22); g.fillRect(0, 236, 512, 20);          // golas/barra
    for (let k = 0; k < 6; k++) { g.globalAlpha = 0.12; g.fillRect(k * 86 + 30, 22, 14, 214); } g.globalAlpha = 1;   // listras sutis
    g.fillStyle = cor2; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 120px Anton, Impact, sans-serif'; g.fillText(String(num), 256, 145);      // costas (u = 0,5 → -z)
    g.font = '900 40px Anton, Impact, sans-serif'; g.fillText(nome, 256, 58);
    g.font = '900 40px Anton, Impact, sans-serif'; g.fillText(String(num), 56, 95);          // frente, no peito (u ≈ 0,1)
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
  };
  const moletomTex = (cor, cor2, estampa, num) => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
    g.fillStyle = cor; g.fillRect(0, 0, 512, 256); g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(0, 226, 512, 30);
    g.fillStyle = cor2; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (estampa === 'pingo') { for (let k = 0; k < 7; k++) { const x = 20 + k * 14; g.fillRect(x, 70, 9, 40 + (k * 37 % 50)); g.beginPath(); g.arc(x + 4.5, 110 + (k * 37 % 50), 6, 0, Math.PI * 2); g.fill(); } g.font = '900 34px Anton, Impact, sans-serif'; g.fillText('CHILL', 60, 60); }
    else if (estampa) { g.font = '900 38px Anton, Impact, sans-serif'; g.fillText(estampa, 60, 95); }
    if (num !== '' && num != null) { g.font = '900 110px Anton, Impact, sans-serif'; g.fillText(String(num), 256, 140); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
  };
  // cilindro afunilado com a "origem" no topo (pendurado), para membros
  const membro = (r0, r1, len, segs, m) => { const g = new THREE.CylinderGeometry(r0, r1, len, segs, 2); g.translate(0, -len / 2, 0); return new THREE.Mesh(g, m); };
  const junta = (r, m) => new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), m);

  return function atleta({ pele = 0xe0b088, cabelo = 0x1a1410, camisa = 0x7a3ad8, camisa2 = 0xffffff, calcao = 0xffffff, meiao = 0x7a3ad8,
    chuteira = 0x111114, num = 10, nome = '', estilo = 'curto', goleiro = false, arbitro = false, barba = false, escala = 1, moletom = false, raiz = null, estampa = null, meiaBaixa = false } = {}) {
    const S = mat(pele), Hm = mat(cabelo, { roughness: 0.85 }), Cal = mat(calcao), Mei = mat(meiao), Ch = mat(chuteira, { roughness: 0.35, metalness: 0.25 });
    const camTex = moletom ? moletomTex('#' + new THREE.Color(camisa).getHexString(), '#' + new THREE.Color(camisa2).getHexString(), estampa, num)
      : camisaTex('#' + new THREE.Color(camisa).getHexString(), '#' + new THREE.Color(camisa2).getHexString(), num, nome);
    const Cam = new THREE.MeshStandardMaterial({ map: camTex, roughness: 0.7, flatShading: true });
    const CamLisa = mat(camisa), K = mat(0x16100c), Bco = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const root = new THREE.Group(), body = new THREE.Group(); body.scale.setScalar(escala); root.add(body);

    // ---------- quadril / pelve
    const hips = new THREE.Group(); hips.position.y = 0.95; body.add(hips);
    const pelve = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.17, 0.22, 12, 1), Cal); pelve.scale.z = 0.74; pelve.position.y = 0.0; hips.add(pelve);
    // ---------- tronco torneado (lathe): cintura -> peito -> ombros
    const torso = new THREE.Group(); torso.position.y = 0.1; hips.add(torso);
    const perfil = [[0.15, -0.02], [0.142, 0.08], [0.15, 0.18], [0.178, 0.3], [0.19, 0.38], [0.19, 0.44], [0.15, 0.5], [0.07, 0.535], [0.001, 0.54]].map(([r, y]) => new THREE.Vector2(r, y));
    const tg = new THREE.LatheGeometry(perfil, 14);
    const tronco = new THREE.Mesh(tg, Cam); tronco.scale.z = 0.7; torso.add(tronco);
    if (moletom) {   // moletom largo: tronco mais volumoso, capuz caído nas costas, cordões
      tronco.scale.set(1.14, 1.04, 0.86);
      const capuz = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.055, 8, 14, Math.PI * 1.25), CamLisa); capuz.position.set(0, 0.5, -0.07); capuz.rotation.set(-0.5, 0, Math.PI * 1.13); capuz.scale.set(1.15, 1, 1.25); torso.add(capuz);
      for (const sx of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 4), mat(0xf0f0f0)); c.position.set(sx * 0.04, 0.42, 0.15); torso.add(c); }
      const bolso = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.02), CamLisa); bolso.position.set(0, 0.1, 0.152); torso.add(bolso);
    }
    // trapézio/ombros (deltoides)
    for (const sx of [-1, 1]) { const d = junta(0.058, CamLisa); d.scale.set(1.0, 0.8, 0.95); d.position.set(sx * 0.195, 0.44, 0); torso.add(d); }
    // ---------- pescoço e cabeça
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.1, 8), S); neck.position.y = 0.56; torso.add(neck);
    const head = new THREE.Group(); head.position.y = 0.6; torso.add(head);
    const cg = new THREE.IcosahedronGeometry(0.115, 2); { const p = cg.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = y < 0 ? 1 - 0.28 * (-y / 0.115) : 1; x *= 0.86 * k; z *= (z > 0 ? 1.02 : 0.98) * (y < 0 ? 1 - 0.12 * (-y / 0.115) : 1); y *= 1.16; p.setXYZ(i, x, y, z); } cg.computeVertexNormals(); }
    const cranio = new THREE.Mesh(cg, S); cranio.position.y = 0.11; head.add(cranio);
    const nariz = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.045, 4), S); nariz.rotation.x = Math.PI / 2 + 0.25; nariz.position.set(0, 0.1, 0.112); head.add(nariz);
    for (const sx of [-1, 1]) {
      const o = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 5), S); o.scale.set(0.5, 1, 0.8); o.position.set(sx * 0.1, 0.11, -0.005); head.add(o);
      const olho = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), K); olho.scale.z = 0.5; olho.position.set(sx * 0.037, 0.135, 0.1); head.add(olho);
      const br = new THREE.Mesh(new THREE.SphereGeometry(0.004, 4, 4), Bco); br.position.set(sx * 0.037 + 0.005, 0.14, 0.107); head.add(br);
      const sob = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.009, 0.012), Hm); sob.position.set(sx * 0.038, 0.162, 0.1); sob.rotation.z = -sx * 0.12; head.add(sob);
    }
    const boca = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.007, 0.01), mat(0x9a5a50)); boca.position.set(0, 0.055, 0.103); head.add(boca);
    if (barba) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 6, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.35), Hm); b.position.set(0, 0.11, 0.01); b.scale.set(0.95, 1.1, 1.05); head.add(b); }
    // cabelo: calota + mechas
    const calota = new THREE.Mesh(new THREE.SphereGeometry(0.122, 12, 7, 0, Math.PI * 2, 0, Math.PI * (estilo === 'raspado' ? 0.42 : 0.5)), Hm);
    calota.position.set(0, 0.135, -0.012); calota.scale.set(0.92, estilo === 'volume' ? 1.3 : 1.15, 1.04); calota.rotation.x = -0.42; head.add(calota);
    if (raiz) { const r = new THREE.Mesh(new THREE.SphereGeometry(0.126, 12, 5, 0, Math.PI * 2, 0, Math.PI * 0.22), mat(raiz, { roughness: 0.8, emissive: raiz, emissiveIntensity: 0.15 })); r.position.set(0, 0.137, -0.012); r.scale.set(0.93, 1.17, 1.05); r.rotation.x = -0.42; head.add(r); }
    if (estilo === 'longo') {   // cabelo comprido liso caindo nos ombros e nas costas
      const tras = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, 0.07), Hm); tras.position.set(0, -0.02, -0.1); tras.rotation.x = 0.12; head.add(tras);
      for (const sx of [-1, 1]) { const lado = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.11), Hm); lado.position.set(sx * 0.115, 0.02, 0.0); lado.rotation.z = sx * 0.06; head.add(lado); }
      const fr = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.045, 0.05), Hm); fr.position.set(0, 0.2, 0.098); fr.rotation.x = 0.35; head.add(fr);
    }
    if (estilo !== 'raspado' && estilo !== 'longo') {
      const n = estilo === 'volume' ? 11 : 8;
      for (let k = 0; k < n; k++) { const a = -1.2 + (k / (n - 1)) * 2.4; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(estilo === 'volume' ? 0.055 : 0.045, 0), Hm); m.scale.set(1.1, 0.55, 1.3); m.position.set(Math.sin(a) * 0.07, 0.225 + 0.012 * Math.cos(a * 2), Math.cos(a) * 0.045 - 0.01); m.rotation.set(0.5, a * 0.4, -a * 0.3); head.add(m); }
      if (estilo === 'franja') { const f = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.05, 0.04), Hm); f.position.set(0, 0.19, 0.095); f.rotation.x = 0.5; head.add(f); }
    }
    // ---------- braços (ombro -> cotovelo -> mão)
    const braco = (sx) => {
      const sh = new THREE.Group(); sh.position.set(sx * 0.2, 0.43, 0); torso.add(sh);
      const up = membro(0.058, 0.047, 0.28, 9, S); sh.add(up);
      const manga = moletom ? membro(0.074, 0.068, 0.3, 9, CamLisa) : membro(0.067, 0.062, 0.15, 9, CamLisa); manga.position.y = 0.015; sh.add(manga);
      const el = new THREE.Group(); el.position.y = -0.28; sh.add(el); el.add(junta(0.047, goleiro ? CamLisa : S));
      const lo = membro(0.047, 0.034, 0.25, 9, goleiro ? CamLisa : S); el.add(lo);
      if (moletom) { const mb = membro(0.066, 0.05, 0.24, 9, CamLisa); el.add(mb); const pun = membro(0.05, 0.048, 0.04, 9, mat(0x1a1a1a)); pun.position.y = -0.22; el.add(pun); }
      const mao = new THREE.Group(); mao.position.y = -0.26; el.add(mao);
      const palma = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.08, 0.028), goleiro ? mat(0x2a2a2a) : S); palma.position.y = -0.045; mao.add(palma);
      const dedos = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.05, 0.024), goleiro ? mat(0x2a2a2a) : S); dedos.position.set(0, -0.105, 0.006); dedos.rotation.x = 0.35; mao.add(dedos);
      const pol = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.045, 0.02), goleiro ? mat(0x2a2a2a) : S); pol.position.set(-sx * 0.042, -0.04, 0.016); pol.rotation.z = sx * 0.5; mao.add(pol);
      if (goleiro) mao.scale.setScalar(1.25);
      return { sh, el, mao };
    };
    // ---------- pernas (quadril -> joelho -> tornozelo -> chuteira)
    const perna = (sx) => {
      const hp = new THREE.Group(); hp.position.set(sx * 0.085, -0.04, 0); hips.add(hp);
      const coxa = membro(0.09, 0.062, 0.44, 10, S); hp.add(coxa);
      const short = moletom ? membro(0.115, 0.108, 0.42, 10, Cal) : membro(0.1, 0.094, 0.21, 10, Cal); short.position.y = 0.03; hp.add(short);
      const kn = new THREE.Group(); kn.position.y = -0.44; hp.add(kn); kn.add(junta(0.06, S));
      const can = membro(0.062, 0.04, 0.42, 10, S); kn.add(can);
      const mei = meiaBaixa ? membro(0.05, 0.046, 0.08, 10, Mei) : membro(0.066, 0.046, 0.3, 10, Mei); mei.position.y = meiaBaixa ? -0.34 : -0.12; kn.add(mei);
      const tz = new THREE.Group(); tz.position.y = -0.42; kn.add(tz);
      const pe = new THREE.Group(); tz.add(pe);
      const sola = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.055, 0.26), Ch); sola.position.set(0, -0.035, 0.055); pe.add(sola);
      const bico = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), Ch); bico.scale.set(0.95, 0.8, 1.2); bico.position.set(0, -0.06, 0.15); pe.add(bico);
      const cano = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.05, 0.07, 8), Ch); cano.position.y = -0.02; pe.add(cano);
      const faixa = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.012, 0.2), mat(0xffffff)); faixa.position.set(0, -0.012, 0.06); pe.add(faixa);
      return { hp, kn, tz };
    };
    const aL = braco(-1), aR = braco(1), lL = perna(-1), lR = perna(1);
    root.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    const pose = (p = {}) => {
      hips.position.set(p.dx || 0, 0.95 + (p.y || 0), p.dz || 0); hips.rotation.set(p.hipX || 0, p.rotY || 0, p.hipZ || 0);
      torso.rotation.set(p.torso || 0, p.torsoY || 0, p.torsoZ || 0); head.rotation.set(p.head || 0, p.headY || 0, p.headZ || 0);
      aL.sh.rotation.set(p.aLx || 0, p.aLy || 0, (p.aLz ?? 0.12)); aR.sh.rotation.set(p.aRx || 0, p.aRy || 0, (p.aRz ?? -0.12));
      aL.el.rotation.x = -(p.eL ?? 0.15); aR.el.rotation.x = -(p.eR ?? 0.15);
      lL.hp.rotation.set(p.lL || 0, 0, p.lLz || 0); lR.hp.rotation.set(p.lR || 0, 0, p.lRz || 0);
      lL.kn.rotation.x = p.kL || 0; lR.kn.rotation.x = p.kR || 0; lL.tz.rotation.x = p.fL || 0; lR.tz.rotation.x = p.fR || 0;
    };
    pose({});
    return { root, pose, maoR: aR.mao, maoL: aL.mao, head, peR: lR.tz, mats: { camisa: Cam, camisaLisa: CamLisa } };
  };
}

// ---------------------------------------------------------------- movimentos (articulados)
export const parado = (t, ph = 0) => ({ y: -0.005 * Math.sin(t * 2 + ph), aLz: 0.14, aRz: -0.14, eL: 0.2, eR: 0.2, headY: 0.1 * Math.sin(t * 0.7 + ph), torso: 0.02 });
export const correr = (t, ph = 0, v = 1) => { const w = t * 10 * v + ph, s = Math.sin(w), c = Math.cos(w); return { lL: 0.85 * s, lR: -0.85 * s, kL: 0.25 + 1.2 * Math.max(0, -c), kR: 0.25 + 1.2 * Math.max(0, c), fL: 0.3 * Math.max(0, s), fR: 0.3 * Math.max(0, -s), aLx: -0.8 * s, aRx: 0.8 * s, aLz: 0.18, aRz: -0.18, eL: 1.35, eR: 1.35, torso: 0.18, y: -0.04 + 0.05 * Math.abs(s), torsoY: 0.12 * s }; };
export const andar = (t, ph = 0) => { const w = t * 6 + ph, s = Math.sin(w), c = Math.cos(w); return { lL: 0.42 * s, lR: -0.42 * s, kL: 0.08 + 0.5 * Math.max(0, -c), kR: 0.08 + 0.5 * Math.max(0, c), aLx: -0.35 * s, aRx: 0.35 * s, aLz: 0.12, aRz: -0.12, eL: 0.3, eR: 0.3, y: -0.015 * Math.abs(c), torsoY: 0.06 * s }; };
export const chute = (u) => { const b = u < 0.45 ? u / 0.45 : 1, f = u < 0.45 ? 0 : (u - 0.45) / 0.55; const back = Math.sin(Math.min(1, b) * Math.PI / 2); return { lR: 0.6 * back - 1.9 * Math.sin(f * Math.PI * 0.6), kR: 1.4 * back * (1 - f) + 0.1, lL: -0.15, kL: 0.35, aLx: -0.9, aLz: 0.5, aRx: 0.6, aRz: -0.4, eL: 0.6, eR: 0.5, torso: -0.15 + 0.35 * f, y: -0.05 }; };
export const comemora = (t, ph = 0) => { const s = Math.abs(Math.sin(t * 6 + ph)); return { y: 0.12 * s, aLz: 2.6, aRz: -2.6, eL: 0.25, eR: 0.25, kL: 0.5 * (1 - s), kR: 0.5 * (1 - s), lL: -0.25 * (1 - s), lR: -0.25 * (1 - s), head: -0.25 }; };
// coreografia sincronizada (troca de passo a cada 4 tempos, 120 BPM)
export function danca(t, i = 0, k = 1) {
  const b = t * 2 + i * 0.03, passo = Math.floor(b / 4) % 4, ph = b * Math.PI, s = Math.sin(ph), c = Math.cos(ph), up = Math.abs(s);
  let p;
  if (passo === 0) p = { aLz: 2.2 + 0.4 * s, aRz: -2.2 + 0.4 * s, eL: 0.4 + 0.4 * up, eR: 0.4 + 0.4 * up, y: -0.07 * up, kL: 0.28 * up, kR: 0.28 * up, lL: -0.14 * up, lR: -0.14 * up, dx: 0.08 * s };
  else if (passo === 1) p = { aRx: -1.5 * Math.max(0, s), aLx: -1.5 * Math.max(0, -s), eR: 1.2 * (1 - Math.max(0, s)), eL: 1.2 * (1 - Math.max(0, -s)), aLz: 0.3, aRz: -0.3, y: -0.07 * up, kL: 0.3 * up, kR: 0.3 * up, lL: -0.15 * up, lR: -0.15 * up, headY: 0.3 * s, torsoY: 0.25 * s };
  else if (passo === 2) p = { torso: 0.22 * c, head: -0.18 * c, aLz: 1.0 + 0.5 * c, aRz: -1.0 - 0.5 * c, aLx: -0.6, aRx: -0.6, eL: 1.6, eR: 1.6, y: -0.1 * up, kL: 0.42 * up, kR: 0.42 * up, lL: -0.21 * up, lR: -0.21 * up, dx: 0.15 * c, torsoZ: 0.1 * c };
  else p = { aLx: -1.2, aRx: -1.2, aLz: 0.9 * s, aRz: 0.9 * s, eL: 0.8, eR: 0.8, y: -0.08 * up, lL: 0.45 * Math.max(0, s), lR: 0.45 * Math.max(0, -s), kL: 0.75 * Math.max(0, s), kR: 0.75 * Math.max(0, -s), headY: -0.25 * s, torsoY: -0.2 * s };
  for (const key of Object.keys(p)) p[key] *= k;
  return p;
}
