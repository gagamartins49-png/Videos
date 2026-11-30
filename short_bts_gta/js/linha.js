// ============================================================================
//  Linha do tempo do Short "E se o BTS estivesse no GTA 6?" (Projeto E se? #025)
//  Paródia em low-poly com cidade praiana genérica (nenhum logo, mapa ou personagem oficial).
//  Cada cena acontece num "set" 3D separado (offset em x).
// ============================================================================
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (e0, e1, x) => { const u = clamp((x - e0) / (e1 - e0)); return u * u * (3 - 2 * u); };
export const lerp = (a, b, u) => a + (b - a) * u;
export const DUR = 62;
export const BPM = 120;
export const beat = (t) => t * BPM / 60;
export const CENAS = [
  ['gancho', 0, 4.2], ['chegada', 4.2, 8.9], ['fas', 8.9, 13.4], ['carro', 13.4, 17.9], ['loja', 17.9, 22.6], ['npcs', 22.6, 27.2],
  ['policia', 27.2, 31.8], ['praia', 31.8, 36.4], ['dinheiro', 36.4, 41.0], ['mansao', 41.0, 45.6], ['jacare', 45.6, 50.2],
  ['fim', 50.2, 55.0], ['final', 55.0, 62],
];
export const SETX = { estrada: 0, cidade: 200, loja: 400, praia: 600, mansao: 800, pantano: 1000 };
export const SET_DE = { gancho: 'estrada', carro: 'estrada', chegada: 'cidade', fas: 'cidade', npcs: 'cidade', policia: 'cidade', fim: 'cidade', loja: 'loja', praia: 'praia', final: 'praia', dinheiro: 'mansao', mansao: 'mansao', jacare: 'pantano' };
export const EV = {
  spawn: [4.6, 5.0, 5.3, 5.6, 5.9, 6.2, 6.5], missao: 5.2, corre: 9.2, gritos: [9.4, 31.9, 51.0, 55.2], porta: 13.6, roupa: [18.6, 19.6, 20.6, 21.6], sirene: 27.4,
  autografo: 29.4, show: 32.0, grana: 36.8, heli: 41.6, jacare: 46.4, cidade: 50.4, enquete: 55.3, volta: 60.9,
};
export const cenaAt = (t) => CENAS.find(([, a, b]) => t >= a && t < b) || CENAS[CENAS.length - 1];
export const noite = (nome) => nome === 'praia' || nome === 'final' || nome === 'fim';
// trajetos
export const carroX = (t) => lerp(-30, 30, smooth(13.4, 17.9, t));                 // set estrada (anda em +x)
export const fugaZ = (t) => lerp(-18, 10, clamp((t - EV.corre) / 4.2));                  // set cidade (correm em +z)
export function heliPos(t) { const u = smooth(EV.heli, 45.6, t); return [lerp(14, 3.5, u), lerp(14, 2.2, u), lerp(-20, -8, u)]; }

// câmera: [posição, alvo, fov] em coordenadas locais do set
export function shot(t) {
  const [nome, a, b] = cenaAt(t), k = smooth(a, b, t);
  switch (nome) {
    case 'gancho': { const ang = -0.6 + 0.9 * k; return { nome, cam: [[Math.sin(ang) * 7, 1.7 + 0.5 * k, Math.cos(ang) * 7], [0, 1.6, 0], 50] }; }
    case 'chegada': return { nome, cam: [[2.5 - 1.5 * k, 2.6 - 0.6 * k, 9.5 - 1.5 * k], [0, 1.8 + 2.2 * (1 - smooth(4.2, 6.8, t)), 0], 54] };
    case 'fas': { const z = fugaZ(t); return { nome, cam: [[1.6, 1.9, z + 6.5], [0, 1.2, z - 2.5], 56] }; }
    case 'carro': { const x = carroX(t); return { nome, cam: [[x + 4.5 - 3 * k, 2.2 + 1.2 * k, 5.2], [x, 1.0, 0], 52] }; }
    case 'loja': return { nome, cam: [[0.8 - 1.6 * k, 1.8, 5.6 - 0.6 * k], [0, 1.4, 0], 52] };
    case 'npcs': return { nome, cam: [[7.5 - 2 * k, 2.4, 5 - 4 * k], [0, 1.2, 1 - 4 * k], 54] };
    case 'policia': return { nome, cam: [[6.0 - 0.8 * k, 2.0, 7.4 - 0.8 * k], [-0.4, 1.1, 3.2], 50 - 4 * k] };
    case 'praia': { const ang = 0.5 - 0.8 * k; return { nome, cam: [[Math.sin(ang) * 11, 3.2 - 0.6 * k, 4 + Math.cos(ang) * 9], [0, 2.4, -3.6], 54] }; }
    case 'dinheiro': return { nome, cam: [[0.8 * Math.sin(k * 3), 2.0 + 0.6 * k, 7.5 - 1.2 * k], [0, 1.8, 0], 54] };
    case 'mansao': { const ang = 0.9 - 0.5 * k; return { nome, cam: [[Math.sin(ang) * 18, 6 - 1.5 * k, 4 + Math.cos(ang) * 12], [1, 4.5, -9], 54] }; }
    case 'jacare': return { nome, cam: [[0.2 - 0.8 * k, 1.9, 7.4 - 0.6 * k], [-1.0, 1.0, -0.6], 54] };
    case 'fim': { const k2 = smooth(50.2, 55, t); return { nome, cam: [[0.5, 9 - 5 * k2, 18 - 6 * k2], [0, 1.6, -4], 56] }; }
    default: { const k2 = smooth(55, 62, t); return { nome: 'final', cam: [[1.2 * Math.sin(k2 * 1.5), 2.2, 6.6 - 0.6 * k2], [0, 3.0, -3.6], 60] }; }
  }
}
