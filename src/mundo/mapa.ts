// El mapa: dónde está cada isla, qué forma tiene y qué altura tiene el suelo en cada punto.
// Todo lo demás (terreno, mar, barco, gente) pregunta aquí.
export type IslaId = 'estudios' | 'trabajo' | 'babyvc' | 'startup' | 'proyectos' | 'libre';
type Lobulo = [number, number, number, number];                    // x, z, radio x, radio z; relativos al centro
export interface Loma { x: number; z: number; r: number; h: number }  // montículo: centro relativo, radio y altura
export interface Paleta { hierba: [string, string]; roca: string; arena: string; mojada: string }

export const MUNDO = { w: 2200, h: 1300 };
/** Altura de la meseta: donde se apoyan los edificios. */
export const SUELO = 9;

const VERDE: Paleta = { hierba: ['#5cc46a', '#47b05c'], roca: '#8a7f86', arena: '#f3dfa6', mojada: '#d9bb72' };
const SECA: Paleta = { hierba: ['#a9c65a', '#94b44e'], roca: '#a98a63', arena: '#f6e2a8', mojada: '#dcbd74' };
export const FORMA: Record<IslaId, { x: number; z: number; lob: Lobulo[]; lomas: Loma[]; pal: Paleta }> = {
  estudios: { x: 440, z: 440, lob: [[0, 0, 185, 108], [95, -40, 95, 68], [-90, 28, 95, 72]], lomas: [{ x: 60, z: -88, r: 46, h: 14 }, { x: -140, z: -46, r: 34, h: 10 }], pal: VERDE },
  trabajo: { x: 1000, z: 330, lob: [[0, 0, 185, 102], [70, 14, 105, 76], [-80, -20, 100, 72]], lomas: [{ x: 60, z: -86, r: 40, h: 12 }], pal: VERDE },
  babyvc: { x: 1500, z: 560, lob: [[0, 0, 150, 98], [60, -34, 85, 62]], lomas: [{ x: 0, z: -82, r: 38, h: 12 }], pal: VERDE },
  startup: { x: 1930, z: 350, lob: [[0, 0, 128, 98], [-20, -30, 105, 78]], lomas: [{ x: -14, z: -50, r: 74, h: 34 }, { x: -20, z: -58, r: 46, h: 40 }, { x: -24, z: -62, r: 24, h: 34 }], pal: { hierba: ['#7fa6c8', '#6d93ba'], roca: '#6a6f9c', arena: '#cfd6ff', mojada: '#98a6dd' } },
  proyectos: { x: 640, z: 940, lob: [[-120, -8, 118, 84], [0, -14, 150, 90], [120, -8, 118, 84]], lomas: [{ x: -60, z: -78, r: 36, h: 11 }], pal: SECA },
  libre: { x: 1330, z: 990, lob: [[0, 0, 200, 100], [145, -22, 85, 74], [-95, 8, 105, 84]], lomas: [{ x: 162, z: -36, r: 48, h: 24 }], pal: SECA },
};

/** Huecos que se abren entre edificios: [desde, hasta, cuánto se ensancha], en x local. Los edificios no se deforman: se
 *  separan, y la isla crece con ellos. Cada isla se construye en su plano compacto y `abrir` lo pasa al mundo; `cerrar` hace
 *  el camino de vuelta. El muelle (x = 0) no se mueve. */
const HUECOS: Partial<Record<IslaId, [number, number, number][]>> = {
  estudios: [[-25, -20, 30], [8, 12, 24], [98, 101, 34]],
  trabajo: [[-64, -46, 40], [46, 64, 40]],
  babyvc: [[-16, -14, 34], [43, 46, 34]],
  libre: [[8, 9, 40], [105, 108, 34]],
};
export function abrir(id: IslaId, x: number) { let d = 0; for (const [a, b, e] of HUECOS[id] ?? []) d += b <= 0 ? -e * Math.max(0, Math.min(1, (b - x) / (b - a))) : e * Math.max(0, Math.min(1, (x - a) / (b - a))); return x + d; }
export function cerrar(id: IslaId, X: number) {
  let x = X; const h = HUECOS[id]; if (!h) return x;
  if (X > 0) { for (const [a, b, e] of h) if (a >= 0) { if (x <= a) break; x = x >= b + e ? x - e : a + (x - a) * (b - a) / (b - a + e); if (x < b) break; } }
  else for (let k = h.length - 1; k >= 0; k--) { const [a, b, e] = h[k]; if (b > 0) continue; if (x >= b) break; x = x <= a - e ? x + e : b - (b - x) * (b - a) / (b - a + e); if (x > a) break; }
  return x;
}
/** Medio ancho de la isla ya abierta. */
export const medioAncho = (id: IslaId) => Math.max(...FORMA[id].lob.flatMap(l => [Math.abs(abrir(id, l[0] - l[2])), Math.abs(abrir(id, l[0] + l[2]))]));

/** Amarres: x relativa de los barcos de Projects, y otros cascos en el agua que el barco tiene que rodear. */
export const AMARRES = [-140, -72, 50, 105, 160];
export const Z_AMARRE = 100;
const OBSTACULOS: [number, number, number, number][] = [
  ...AMARRES.map(x => [FORMA.proyectos.x + x, FORMA.proyectos.z + Z_AMARRE, 21, 30] as [number, number, number, number]),
  [FORMA.trabajo.x + abrir('trabajo', -98), FORMA.trabajo.z + 124, 62, 13],                      // el submarino
  [FORMA.startup.x + 123, FORMA.startup.z + 8, 17, 15], [FORMA.startup.x + 155, FORMA.startup.z + 44, 26, 22],   // el puente a medio hacer y su barcaza
];

const IDS = Object.keys(FORMA) as IslaId[], ANCHO = Object.fromEntries(IDS.map(id => [id, medioAncho(id)])) as Record<IslaId, number>;

export const azar = (x: number, y: number) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export function ruido(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
  const a = azar(i, j), b = azar(i + 1, j), c = azar(i, j + 1), d = azar(i + 1, j + 1); return (a + (b - a) * f) + ((c + (d - c) * f) - (a + (b - a) * f)) * g;
}

/** Campo de tierra: >0 dentro de la isla, 0 en la orilla, negativo en el mar. */
export function campo(x: number, z: number) {
  let f = -9; for (const id of IDS) { const F = FORMA[id]; if (Math.abs(x - F.x) > ANCHO[id] + 420 || Math.abs(z - F.z) > 420) continue; const lx = cerrar(id, x - F.x); for (const b of F.lob) { const dx = (lx - b[0]) / b[2], dz = (z - F.z - b[1]) / b[3], v = 1 - dx * dx - dz * dz; if (v > f) f = v; } }
  return f;
}
/** El mismo campo con la orilla irregular: es el que se ve. */
export const campoVisto = (x: number, z: number) => campo(x, z) + (ruido(x / 26, z / 26) - .5) * .3 + (ruido(x / 9, z / 9) - .5) * .07;
export const campoCascos = (x: number, z: number) => { let f = -9; for (const b of OBSTACULOS) { const dx = (x - b[0]) / b[2], dz = (z - b[1]) / b[3], v = 1 - dx * dx - dz * dz; if (v > f) f = v; } return f; };
/** Lo que nota el barco: tierra más barcos amarrados. */
export const campoBarco = (x: number, z: number) => Math.max(campo(x, z), campoCascos(x, z) - .05);
export function normal(x: number, z: number) { const gx = campoBarco(x + 2, z) - campoBarco(x - 2, z), gz = campoBarco(x, z + 2) - campoBarco(x, z - 2), m = Math.hypot(gx, gz) || 1; return { x: gx / m, z: gz / m }; }

const sua = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Altura del suelo. El mar está en 0; la playa sube a 4 y la meseta está en SUELO. */
export function altura(x: number, z: number) {
  const f = campoVisto(x, z);
  if (f < 0) return Math.max(-16, f * 46);
  let h = sua(0, .13, f) * 4.2 + sua(.15, .2, f) * (SUELO - 4.2);
  if (f > .16) for (const id in FORMA) { const F = FORMA[id as IslaId]; if (Math.abs(x - F.x) > ANCHO[id as IslaId] + 20 || Math.abs(z - F.z) > 170) continue; const lx = cerrar(id as IslaId, x - F.x);
    for (const l of F.lomas) { const d = Math.hypot(lx - l.x, z - F.z - l.z) / l.r + (ruido(x / 14, z / 14) - .5) * .3; if (d < 1) h += Math.floor(sua(1, .15, d) * l.h / 5 + .3) * 5 * sua(.16, .3, f); } }
  return h;
}
