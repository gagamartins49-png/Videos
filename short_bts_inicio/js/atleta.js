// ============================================================================
//  Atleta v2 — personagem estilizado de alta resolução (Projeto E se?).
//  Proporção humana (~1,78 m), sombreamento suave e bem mais polígonos: músculos (bíceps, panturrilha),
//  mãos com 5 dedos, rosto completo (olhos com esclera/íris/pupila/brilho/pálpebra, sobrancelhas curvas,
//  nariz com narinas, lábios, orelhas), cabelo em dezenas de mechas, roupas com gola/barras/punhos,
//  meião canelado, chuteira com sola, cravos e cadarço. Tecido com "sheen". Nenhum rosto real.
//  Mesma API da v1: atleta(opts) → { root, pose(p), maoR, maoL, head, peR, mats:{ camisa, camisaLisa } }
//  Poses: y, dx, dz, rotY, hipX, hipZ, torso, torsoY, torsoZ, head, headY, headZ,
//         aLx, aLy, aLz, aRx, aRy, aRz, eL, eR, lL, lR, lLz, lRz, kL, kR, fL, fR
// ============================================================================
export function fabricaAtleta(THREE) {
  const pele = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0 });
  const pano = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.82, metalness: 0, sheen: 0.6, sheenRoughness: 0.6, sheenColor: new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.35), ...o });
  const liso = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0, ...o });
  const hex = (c) => '#' + new THREE.Color(c).getHexString();
  function texCamisa(cor, cor2, num, nome, moletom, estampa, casual) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
    g.fillStyle = cor; g.fillRect(0, 0, 1024, 512);
    // trama do tecido (pontinhos) e sombras sutis de dobra
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},0.035)`; g.fillRect(Math.random() * 1024, Math.random() * 512, 2, 2); }
    for (let k = 0; k < 7; k++) { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5 + 0.08 * Math.sin(k), 'rgba(0,0,0,0.07)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(k * 150 + 30, 0, 40, 512); }
    g.fillStyle = cor2; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (casual) {
      if (estampa) { g.font = '900 86px Anton, Impact, sans-serif'; g.fillText(estampa, 112, 200); }
    } else if (!moletom) {
      g.fillRect(0, 486, 1024, 26);
      for (let k = 0; k < 2; k++) g.fillRect(0, 40 + k * 14, 1024, 5);   // faixas no ombro
      g.font = '900 230px Anton, Impact, sans-serif'; g.lineWidth = 10; g.strokeStyle = 'rgba(0,0,0,0.25)'; if (num !== '' && num != null) { g.strokeText(String(num), 512, 300); g.fillText(String(num), 512, 300); }
      g.font = '900 64px Anton, Impact, sans-serif'; if (nome) g.fillText(nome, 512, 120);
      g.font = '900 72px Anton, Impact, sans-serif'; if (num !== '' && num != null) g.fillText(String(num), 112, 190);
      g.beginPath(); g.arc(920, 175, 34, 0, Math.PI * 2); g.lineWidth = 6; g.strokeStyle = cor2; g.stroke();   // escudo genérico
    } else {
      if (estampa === 'pingo') { for (let k = 0; k < 9; k++) { const x = 40 + k * 22; g.fillRect(x, 150, 14, 60 + (k * 37 % 90)); g.beginPath(); g.arc(x + 7, 210 + (k * 37 % 90), 10, 0, Math.PI * 2); g.fill(); } g.font = '900 64px Anton, Impact, sans-serif'; g.fillText('CHILL', 140, 120); }
      else if (estampa) { g.font = '900 72px Anton, Impact, sans-serif'; g.fillText(estampa, 130, 190); }
      if (num !== '' && num != null) { g.font = '900 200px Anton, Impact, sans-serif'; g.fillText(String(num), 512, 280); }
    }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx;
  }
  // ---------- geometrias de apoio (todas com a "origem" no topo, penduradas)
  const torno = (perfil, segs = 24) => { let pts = perfil.map(([r, y]) => new THREE.Vector2(r, -y)); if (pts[0].y > pts[pts.length - 1].y) pts = pts.reverse(); const g = new THREE.LatheGeometry(pts, segs); g.computeVertexNormals(); return g; };
  const membro = (perfil, mat, segs = 20) => new THREE.Mesh(torno(perfil, segs), mat);
  const esfera = (r, mat, w = 20, h = 14) => new THREE.Mesh(new THREE.SphereGeometry(r, w, h), mat);
  const capsula = (r, len, mat, seg = 12) => { const g = new THREE.CapsuleGeometry(r, len, 4, seg); g.translate(0, -len / 2 - r, 0); return new THREE.Mesh(g, mat); };
  const SOMBRA = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,0.75)'); gr.addColorStop(0.45, 'rgba(0,0,0,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const anel = (R, r, mat) => { const m = new THREE.Mesh(new THREE.TorusGeometry(R, r, 8, 28), mat); m.rotation.x = Math.PI / 2; return m; };

  return function atleta({ pele: corPele = 0xe0b088, cabelo = 0x1a1410, camisa = 0x7a3ad8, camisa2 = 0xffffff, calcao = 0xffffff, meiao = 0x7a3ad8,
    chuteira = 0x111114, num = 10, nome = '', estilo = 'curto', goleiro = false, barba = false, escala = 1, moletom = false, raiz = null, estampa = null,
    meiaBaixa = false, olhos = 0x3a2a1a, casual = false } = {}) {
    const S = pele(corPele), Sesc = pele(new THREE.Color(corPele).multiplyScalar(0.82).getHex()), Hm = liso(cabelo, { roughness: 0.45 });
    const Cal = pano(calcao), Mei = pano(meiao), Ch = liso(chuteira, { roughness: 0.32, metalness: 0.15 }), Sola = liso(0xf2f2f2, { roughness: 0.5 });
    const Cam = new THREE.MeshPhysicalMaterial({ map: texCamisa(hex(camisa), hex(camisa2), num, nome, moletom, estampa, casual), roughness: 0.82, sheen: 0.55, sheenRoughness: 0.6, sheenColor: new THREE.Color(camisa).lerp(new THREE.Color(0xffffff), 0.35) });
    const CamLisa = pano(camisa), Det = pano(camisa2), Luva = liso(0x2a2a2e, { roughness: 0.7 });
    const root = new THREE.Group(), body = new THREE.Group(); body.scale.setScalar(escala); root.add(body);

    // ================= quadril / calção
    const hips = new THREE.Group(); hips.position.y = 0.95; body.add(hips);
    const pelve = new THREE.Mesh(torno([[0.15, -0.1], [0.162, -0.04], [0.172, 0.05], [0.178, 0.11]], 28), Cal); pelve.scale.z = 0.74; hips.add(pelve);
    const cos = anel(0.153, 0.012, Det); cos.position.y = 0.1; cos.scale.y = 0.74; hips.add(cos);
    // ================= tronco (peito > cintura), gola, faixas
    const torso = new THREE.Group(); torso.position.y = 0.1; hips.add(torso);
    const tronco = new THREE.Mesh(torno([[0.152, 0.02], [0.145, -0.06], [0.148, -0.14], [0.16, -0.22], [0.182, -0.31], [0.192, -0.38], [0.19, -0.44], [0.17, -0.48], [0.13, -0.515], [0.075, -0.54], [0.02, -0.548]], 32), Cam);
    tronco.scale.z = 0.7; if (moletom) tronco.scale.set(1.08, 1.03, 0.82); torso.add(tronco);
    const gola = anel(0.072, 0.016, moletom ? CamLisa : Det); gola.position.y = 0.53; gola.scale.y = 0.85; torso.add(gola);
    if (moletom) {
      const capuz = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.055, 14, 32, Math.PI * 1.3), CamLisa); capuz.position.set(0, 0.5, -0.085); capuz.rotation.set(-0.45, 0, Math.PI * 1.15); capuz.scale.set(1.15, 1, 1.25); torso.add(capuz);
      for (const sx of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.17, 6), liso(0xf0f0f0)); c.position.set(sx * 0.042, 0.42, 0.158); torso.add(c); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.022, 8), liso(0xc8c8c8, { metalness: 0.6, roughness: 0.3 })); p.position.set(sx * 0.042, 0.33, 0.158); torso.add(p); }
      const bolso = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.022, 4, 2, 1), CamLisa); bolso.position.set(0, 0.1, 0.152); torso.add(bolso);
      const barra = anel(0.162, 0.018, CamLisa); barra.position.y = 0.02; barra.scale.set(1.13, 0.84, 1); torso.add(barra);
    }
    for (const sx of [-1, 1]) { const d = esfera(0.062, CamLisa, 20, 14); d.scale.set(1.0, 0.82, 0.95); d.position.set(sx * 0.192, 0.44, 0); torso.add(d); }
    // ================= pescoço e cabeça
    const neck = new THREE.Mesh(torno([[0.05, -0.05], [0.047, 0.0], [0.05, 0.06]], 20), S); neck.position.y = 0.6; torso.add(neck);
    const head = new THREE.Group(); head.position.y = 0.6; torso.add(head);
    const cg = new THREE.SphereGeometry(0.112, 40, 30);
    { const p = cg.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const yn = y / 0.112; const queixo = yn < -0.2 ? 1 - 0.32 * Math.pow((-yn - 0.2) / 0.8, 1.2) : 1; x *= 0.86 * queixo; z *= (z > 0 ? 1.04 : 0.98) * (yn < -0.3 ? 1 - 0.1 * (-yn - 0.3) : 1); if (z > 0.06 && Math.abs(yn + 0.05) < 0.25) z += 0.004 * Math.cos(x * 30); y *= 1.17; if (yn < -0.75) y -= 0.006; p.setXYZ(i, x, y, z); } cg.computeVertexNormals(); }
    const cranio = new THREE.Mesh(cg, S); cranio.position.y = 0.115; head.add(cranio);
    // nariz com ponte e narinas
    const ponte = capsula(0.011, 0.028, S, 8); ponte.position.set(0, 0.145, 0.1); ponte.rotation.x = 0.35; head.add(ponte);
    const ponta = esfera(0.0135, S, 14, 10); ponta.scale.set(1.1, 0.85, 0.9); ponta.position.set(0, 0.1, 0.119); head.add(ponta);
    for (const sx of [-1, 1]) { const asa = esfera(0.0085, S, 10, 8); asa.position.set(sx * 0.013, 0.094, 0.111); head.add(asa); const nar = esfera(0.004, liso(0x3a2018), 8, 6); nar.position.set(sx * 0.009, 0.088, 0.118); head.add(nar); }
    // olhos completos
    for (const sx of [-1, 1]) {
      const g = new THREE.Group(); g.position.set(sx * 0.037, 0.134, 0.1); head.add(g);
      const escl = esfera(0.0155, liso(0xf6f2ee, { roughness: 0.25 }), 18, 14); escl.scale.z = 0.7; g.add(escl);
      const iris = esfera(0.0085, liso(olhos, { roughness: 0.3 }), 14, 10); iris.scale.z = 0.4; iris.position.z = 0.0105; g.add(iris);
      const pup = esfera(0.0042, liso(0x050505, { roughness: 0.2 }), 10, 8); pup.scale.z = 0.4; pup.position.z = 0.0128; g.add(pup);
      const br = esfera(0.0022, new THREE.MeshBasicMaterial({ color: 0xffffff }), 6, 4); br.position.set(sx * 0.003 + 0.003, 0.004, 0.0142); g.add(br);
      const palp = new THREE.Mesh(new THREE.SphereGeometry(0.0168, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.3), S); palp.scale.z = 0.72; palp.rotation.x = -0.15; g.add(palp);
      const cilio = new THREE.Mesh(new THREE.TorusGeometry(0.0155, 0.0018, 4, 16, Math.PI * 0.9), liso(0x141010)); cilio.rotation.set(0.35, 0, Math.PI * 0.05); cilio.position.set(0, 0.001, 0.004); g.add(cilio);
      const curva = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.022, -0.002, 0), new THREE.Vector3(0, 0.006, 0.004), new THREE.Vector3(0.022, 0.001, -0.002)].map((v) => v.multiply(new THREE.Vector3(sx, 1, 1))));
      const sob = new THREE.Mesh(new THREE.TubeGeometry(curva, 10, 0.0042, 6), Hm); sob.position.set(0, 0.03, 0.006); g.add(sob);
      // orelhas
      const ore = new THREE.Mesh(new THREE.SphereGeometry(0.026, 14, 10), S); ore.scale.set(0.42, 1, 0.72); ore.position.set(sx * 0.097, 0.12, -0.005); head.add(ore);
      const oreIn = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 8), Sesc); oreIn.scale.set(0.3, 0.8, 0.55); oreIn.position.set(sx * 0.103, 0.118, 0.0); head.add(oreIn);
    }
    // lábios
    const Lab = liso(new THREE.Color(corPele).lerp(new THREE.Color(0xb05060), 0.4).getHex(), { roughness: 0.4 });
    const labS = capsula(0.0075, 0.026, Lab, 8); labS.rotation.z = Math.PI / 2; labS.position.set(-0.0205, 0.066, 0.104); labS.scale.set(1, 1, 0.6); head.add(labS);
    const labI = capsula(0.0088, 0.022, Lab, 8); labI.rotation.z = Math.PI / 2; labI.position.set(-0.0198, 0.055, 0.101); labI.scale.set(1, 1, 0.6); head.add(labI);
    if (barba) { const bm = liso(new THREE.Color(cabelo).lerp(new THREE.Color(corPele), 0.35).getHex(), { roughness: 0.95 }); const b = new THREE.Mesh(new THREE.SphereGeometry(0.1135, 32, 16, Math.PI * 0.1, Math.PI * 0.8, Math.PI * 0.62, Math.PI * 0.3), bm); b.position.set(0, 0.116, 0.002); b.scale.set(0.88, 1.17, 1.05); b.rotation.y = 0; head.add(b); const big = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.005, 6, 16, Math.PI), bm); big.position.set(0, 0.07, 0.105); big.rotation.z = Math.PI; head.add(big); }
    // ================= cabelo (calota + mechas)
    const calota = new THREE.Mesh(new THREE.SphereGeometry(0.119, 36, 18, 0, Math.PI * 2, 0, Math.PI * (estilo === 'raspado' ? 0.43 : 0.53)), Hm);
    calota.position.set(0, 0.128, -0.01); calota.scale.set(0.9, estilo === 'volume' ? 1.27 : 1.15, 1.04); calota.rotation.x = -0.42; head.add(calota);
    if (raiz) { const r = new THREE.Mesh(new THREE.SphereGeometry(0.1215, 36, 10, 0, Math.PI * 2, 0, Math.PI * 0.24), liso(raiz, { roughness: 0.5, emissive: raiz, emissiveIntensity: 0.12 })); r.position.copy(calota.position); r.scale.copy(calota.scale); r.rotation.copy(calota.rotation); head.add(r); }
    const mecha = (x, y, z, rx, ry, rz, len, r) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, len, 9, 2), Hm); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); head.add(m); return m; };
    if (estilo === 'longo') {
      for (let k = 0; k < 26; k++) { const a = Math.PI * 0.32 + (k / 25) * Math.PI * 1.36, r = 0.112; const m = capsula(0.017, 0.25 + 0.04 * Math.sin(k * 2.1), Hm, 8); m.scale.set(1, 1, 0.42); m.position.set(Math.cos(a) * r * 0.95, 0.2, Math.sin(a) * -r * 0.9 - 0.01); m.rotation.set(Math.sin(a) * -0.12, 0, Math.cos(a) * 0.12); head.add(m); }
      for (let k = 0; k < 9; k++) { const f = capsula(0.0095, 0.05 + 0.012 * Math.sin(k * 1.7), Hm, 8); f.scale.z = 0.5; f.position.set(-0.068 + k * 0.017, 0.226, 0.104 - 0.012 * Math.abs(k - 4) / 4); f.rotation.set(-0.15, 0, (k - 4) * 0.045); head.add(f); }   // franja
    } else if (estilo !== 'raspado') {
      const n = estilo === 'volume' ? 44 : 34;
      for (let k = 0; k < n; k++) {
        const u = (k * 0.618) % 1, v = (k / n), a = u * Math.PI * 2, el = 0.25 + v * 0.95;
        const x = Math.sin(a) * Math.sin(el) * 0.11, y = 0.13 + Math.cos(el) * 0.125 * (estilo === 'volume' ? 1.25 : 1.12), z = Math.cos(a) * Math.sin(el) * 0.108 - 0.01;
        if (z > 0.07 && y < 0.2 && estilo !== 'franja') continue;
        const len = (estilo === 'volume' ? 0.09 : 0.06) * (0.8 + 0.4 * ((k * 0.37) % 1));
        mecha(x * 1.05, y + 0.01, z * 1.05, -el * 0.6 + (z > 0 ? -0.6 : 0.5), a * 0.15, -x * 6, len, 0.026);
      }
      if (estilo === 'franja') for (let k = 0; k < 9; k++) { const f = capsula(0.0105, 0.042 + 0.01 * Math.sin(k * 1.7), Hm, 8); f.scale.z = 0.5; f.position.set(-0.068 + k * 0.017, 0.228, 0.102 - 0.012 * Math.abs(k - 4) / 4); f.rotation.set(-0.22, 0, (k - 4) * 0.05); head.add(f); }
    }
    // ================= braços
    const braco = (sx) => {
      const sh = new THREE.Group(); sh.position.set(sx * (moletom ? 0.214 : 0.2), 0.43, 0); torso.add(sh);
      sh.add(membro([[0.056, 0.0], [0.06, 0.07], [0.058, 0.13], [0.05, 0.22], [0.045, 0.28]], moletom ? CamLisa : S));
      const manga = membro(moletom ? [[0.074, 0.0], [0.074, 0.15], [0.068, 0.3]] : [[0.07, 0.0], [0.069, 0.08], [0.066, 0.15]], CamLisa, 24); manga.position.y = 0.012; sh.add(manga);
      const barra = anel(moletom ? 0.067 : 0.065, 0.007, moletom ? CamLisa : Det); barra.position.y = moletom ? -0.29 : -0.14; sh.add(barra);
      const el = new THREE.Group(); el.position.y = -0.28; sh.add(el); el.add(esfera(0.046, moletom ? CamLisa : S));
      el.add(membro([[0.046, 0.0], [0.049, 0.06], [0.042, 0.15], [0.033, 0.25]], goleiro ? CamLisa : S));
      if (moletom) { el.add(membro([[0.068, 0.0], [0.066, 0.12], [0.056, 0.22]], CamLisa)); const pun = membro([[0.048, 0.0], [0.047, 0.04]], pano(0x1a1a1e)); pun.position.y = -0.22; el.add(pun); }
      const mao = new THREE.Group(); mao.position.y = -0.255; el.add(mao);
      const M = goleiro ? Luva : S;
      const palma = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.074, 0.026, 3, 3, 2), M); palma.position.y = -0.04;
      { const p = palma.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setZ(i, z * (1 - 0.3 * Math.abs(x) / 0.032)); } palma.geometry.computeVertexNormals(); }
      mao.add(palma);
      for (let f = 0; f < 4; f++) { const dd = capsula(0.0085, 0.028 + (f === 1 || f === 2 ? 0.008 : 0), M, 8); dd.position.set(-0.024 + f * 0.016, -0.078, 0.004); dd.rotation.x = 0.35 + 0.1 * f; mao.add(dd); }
      const pol = capsula(0.0095, 0.026, M, 8); pol.position.set(-sx * 0.034, -0.03, 0.014); pol.rotation.set(0.5, 0, sx * 0.7); mao.add(pol);
      if (goleiro) mao.scale.setScalar(1.25);
      return { sh, el, mao };
    };
    // ================= pernas
    const perna = (sx) => {
      const hp = new THREE.Group(); hp.position.set(sx * 0.086, -0.04, 0); hips.add(hp);
      hp.add(membro([[0.088, 0.0], [0.092, 0.08], [0.085, 0.2], [0.07, 0.34], [0.058, 0.44]], S, 22));
      const short = membro(moletom ? [[0.112, 0.0], [0.114, 0.2], [0.11, 0.42]] : [[0.1, 0.0], [0.1, 0.12], [0.097, 0.21]], Cal, 26); short.position.y = 0.03; hp.add(short);
      const bs = anel(moletom ? 0.108 : 0.096, 0.008, moletom ? Cal : Det); bs.position.y = moletom ? -0.39 : -0.18; hp.add(bs);
      const kn = new THREE.Group(); kn.position.y = -0.44; hp.add(kn); kn.add(esfera(0.058, S));
      kn.add(membro([[0.056, 0.0], [0.064, 0.09], [0.058, 0.18], [0.045, 0.3], [0.036, 0.42]], S, 22));
      if (!meiaBaixa) { const m = membro([[0.062, 0.0], [0.068, 0.06], [0.06, 0.18], [0.047, 0.3]], Mei, 22); m.position.y = -0.12; kn.add(m); for (let r = 0; r < 3; r++) { const a = anel(0.063 - r * 0.001, 0.0045, Mei); a.position.y = -0.125 - r * 0.012; kn.add(a); } }
      else { const m = membro([[0.042, 0.0], [0.04, 0.06]], Mei, 18); m.position.y = -0.36; kn.add(m); }
      const tz = new THREE.Group(); tz.position.y = -0.42; kn.add(tz);
      const pe = new THREE.Group(); tz.add(pe);
      const cab = new THREE.Mesh(new THREE.SphereGeometry(0.055, 22, 14), Ch); cab.scale.set(0.95, 0.75, 2.35); cab.position.set(0, -0.03, 0.055); pe.add(cab);
      const sola = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.022, 22), Sola); sola.scale.set(0.98, 1, 2.45); sola.position.set(0, -0.065, 0.055); pe.add(sola);
      for (let c = 0; c < 4; c++) { const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.006, 0.014, 8), Sola); tr.position.set((c % 2 ? 1 : -1) * 0.025, -0.08, -0.02 + Math.floor(c / 2) * 0.12); pe.add(tr); }
      for (let c = 0; c < 4; c++) { const ca = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.006, 0.008), Sola); ca.position.set(0, 0.0 - c * 0.005, 0.045 + c * 0.022); ca.rotation.x = 0.45; pe.add(ca); }
      const faixa = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.005, 6, 20, Math.PI), Det); faixa.rotation.set(0, Math.PI / 2, 0); faixa.scale.set(1, 0.55, 1.6); faixa.position.set(0, -0.04, 0.05); pe.add(faixa);
      return { hp, kn, tz };
    };
    const aL = braco(-1), aR = braco(1), lL = perna(-1), lR = perna(1);
    root.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    // sombra de contato (oclusão suave no chão, fica no pé mesmo quando o corpo pula)
    const blob = new THREE.Mesh(new THREE.CircleGeometry(0.42, 32), new THREE.MeshBasicMaterial({ map: SOMBRA, transparent: true, depthWrite: false, opacity: 0.75 }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = 0.006; blob.renderOrder = -1; root.add(blob);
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

// ---------------------------------------------------------------- movimentos (iguais à v1)
export const parado = (t, ph = 0) => ({ y: -0.005 * Math.sin(t * 2 + ph), aLz: 0.14, aRz: -0.14, eL: 0.2, eR: 0.2, headY: 0.1 * Math.sin(t * 0.7 + ph), torso: 0.02 });
export const correr = (t, ph = 0, v = 1) => { const w = t * 10 * v + ph, s = Math.sin(w), c = Math.cos(w); return { lL: 0.85 * s, lR: -0.85 * s, kL: 0.25 + 1.2 * Math.max(0, -c), kR: 0.25 + 1.2 * Math.max(0, c), fL: 0.3 * Math.max(0, s), fR: 0.3 * Math.max(0, -s), aLx: -0.8 * s, aRx: 0.8 * s, aLz: 0.18, aRz: -0.18, eL: 1.35, eR: 1.35, torso: 0.18, y: -0.04 + 0.05 * Math.abs(s), torsoY: 0.12 * s }; };
export const andar = (t, ph = 0) => { const w = t * 6 + ph, s = Math.sin(w), c = Math.cos(w); return { lL: 0.42 * s, lR: -0.42 * s, kL: 0.08 + 0.5 * Math.max(0, -c), kR: 0.08 + 0.5 * Math.max(0, c), aLx: -0.35 * s, aRx: 0.35 * s, aLz: 0.12, aRz: -0.12, eL: 0.3, eR: 0.3, y: -0.015 * Math.abs(c), torsoY: 0.06 * s }; };
export const chute = (u) => { const b = u < 0.45 ? u / 0.45 : 1, f = u < 0.45 ? 0 : (u - 0.45) / 0.55; const back = Math.sin(Math.min(1, b) * Math.PI / 2); return { lR: 0.6 * back - 1.9 * Math.sin(f * Math.PI * 0.6), kR: 1.4 * back * (1 - f) + 0.1, lL: -0.15, kL: 0.35, aLx: -0.9, aLz: 0.5, aRx: 0.6, aRz: -0.4, eL: 0.6, eR: 0.5, torso: -0.15 + 0.35 * f, y: -0.05 }; };
export const comemora = (t, ph = 0) => { const s = Math.abs(Math.sin(t * 6 + ph)); return { y: 0.12 * s, aLz: 2.6, aRz: -2.6, eL: 0.25, eR: 0.25, kL: 0.5 * (1 - s), kR: 0.5 * (1 - s), lL: -0.25 * (1 - s), lR: -0.25 * (1 - s), head: -0.25 }; };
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
