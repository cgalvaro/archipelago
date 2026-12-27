// Projects: un puerto-astillero. Al sur, el muelle corrido con un barco por proyecto (barcos.ts); en tierra, de oeste a
// este, la nave del astillero, la grúa pórtico con su patio de maderas, el rincón del bocadillo y la grada grande vacía.
import * as THREE from 'three';
import { M, Obra } from '../motor/obra';
import { matMundo } from '../motor/materiales';
import { AMARRES, Z_AMARRE, azar } from '../mundo/mapa';
import { ponerGente } from '../mundo/gente';
import { barril, birrete, cajon, cuerda, flota, letras, libro, malla, maleta, rollo, torno } from './barcos';
import type { Foco, IslaHecha } from './tipos';

type P3 = [number, number, number];
const { PI, sin, cos, max, min, floor } = Math;
const TB = ['#b98350', '#a87242', '#c69360', '#9c6838', '#b27a48'], VIGA = '#6e4522', HIERRO = '#3d4660', CABO = '#d9c194', ORO = '#f2b632', PAPEL = '#f7f1de', AMA = '#ffc02e';
const tabla = (k: number) => TB[floor(azar(k, 77) * TB.length)];

/* ───────────── el muelle ───────────── */
const YM = .6;                                                        // suelo del muelle, un dedo sobre la meseta
function noray(o: Obra, x: number, z: number) { torno(o, x, YM, z, [[1.7, 0], [1.7, .6], [1, 1], [1, 2.6], [1.9, 3], [1.9, 3.8], [0, 4.1]], '#2b3148', 7); torno(o, x, YM, z, [[1.5, 1], [1.6, 1.5], [1.4, 2.2]], CABO, 7); }
function tramo(o: Obra, x0: number, x1: number) {
  const n = Math.round((x1 - x0) / 4.4), w = (x1 - x0) / n; for (let i = 0; i < n; i++) { const x = x0 + (i + .5) * w, s = azar(i, floor(x0)) * 1.6; o.caja(x, YM - 1.2, 60 + s / 2, w - .25, 1.2, 24 + s, tabla(i + floor(x0)), { mat: M.tabla }); }
  o.caja((x0 + x1) / 2, -3.4, 71.2, x1 - x0, 2.2, 1.6, VIGA, { mat: M.tabla }); o.caja((x0 + x1) / 2, YM, 72.6, x1 - x0, .9, 1.2, '#8a5a2b'); o.caja((x0 + x1) / 2, -3, 61, x1 - x0, 1.8, 1.4, VIGA);
  for (let x = x0 + 3, k = 0; x < x1; x += 11, k++) { { const z = 71.4; o.cil(x, -15, z, 1.5, 14.6, k % 3 ? '#7a5230' : '#6a4526', { n: 7 }); } o.cil(x, -9.4, 71.4, 1.62, 1.8, '#4c6b4a', { n: 7 }); if (x + 11 < x1) { o.barra([x, -8.4, 72], [x + 11, -3, 72], .7, VIGA); } o.caja(x, YM, 72.8, 2, 1.3, 1.8, HIERRO); }
}
function muelle(o: Obra) {
  tramo(o, -208, -21); tramo(o, 21, 208);
  for (const x of [-21, 21]) for (const z of [51, 60, 69]) { o.cil(x, -14, z, 1.3, 19, '#7a5230', { n: 7 }); o.cil(x, 5, z, 1.5, .8, ORO, { n: 7 }); if (z < 69) cuerda(o, [x, 4, z], [x, 4, z + 9], 1.2, .45, CABO, 4); }
  AMARRES.forEach(x => {
    for (const s of [-1, 1]) { noray(o, x + s * 12.5, 68.6); cuerda(o, [x + s * 12.5, 2.8, 68.6], [x + s * 6.6, 6, 77.6], 1.6, .5, CABO, 5); rollo(o, x + s * 12.6, YM, 64, 1.7, CABO); }
    // pasarela a bordo
    o.girado(x, 1, 71, -.2, 0, 0, () => { o.caja(0, 0, 4, 5, .6, 11, '#c69360', { mat: M.tabla }); for (let k = 0; k < 5; k++) o.caja(0, .6, k * 2.1, 4.6, .3, .4, VIGA); for (const s of [-1, 1]) { for (const z of [0, 4.4, 8.8]) o.caja(s * 2.5, .4, z, .5, 3.4, .5, '#eef2ff'); o.barra([s * 2.5, 3.6, 0], [s * 2.5, 3.6, 8.8], .4, CABO); } });
    // los dos pilotes de proa
    for (const s of [-1, 1]) { const X = x + s * 13.5; o.cil(X, -16, 121, 1.7, 17, '#7a5230', { n: 7, r2: 1.4 }); o.cil(X, -9.3, 121, 1.8, 1.8, '#4c6b4a', { n: 7 }); o.cil(X, 1, 121, 1.7, 1, '#eef2ff', { n: 7 }); o.cil(X, -2, 121, 1.75, 1, CABO, { n: 7 }); cuerda(o, [X, -1.4, 121], [x + s * 5.2, 4.2, 116], 1.2, .45, CABO, 5); }
  });
}
/** Lo que espera en el muelle para subir a cada barco. */
function carga(o: Obra) {
  const en = (i: number, dx: number, z: number, r: number, fn: () => void) => o.en(AMARRES[i] + dx, YM, z, r, fn);
  en(0, 31, 66, 0, () => { libro(o, 0, 0, 0, 6.4, 1.7, 5, '#2f73c9', .1); libro(o, .2, 1.7, 0, 5.8, 1.5, 4.6, '#d8483e', -.15); libro(o, 0, 3.2, 0, 5, 1.6, 4, ORO, .2); birrete(o, 0, 4.8, 0, 1.9, '#20253f'); o.caja(5, 0, .6, 3, 3.2, 3, '#4aa36a'); });
  en(1, 19, 66, 0, () => { barril(o, -2, 0, 0, '#2d2a40'); barril(o, 2.4, 0, .8, '#2d2a40'); o.caja(.4, 4, .2, 4, .4, 3, PAPEL, { rot: .2 }); o.caja(.4, 4.4, .2, 3.8, .4, 3, '#e4dfd0', { rot: -.1 }); o.girado(6, 1.1, 0, PI / 2, 0, .3, () => o.cil(0, -2.4, 0, 1.1, 5, PAPEL, { n: 8 })); });
  en(2, 17.5, 68.4, 0, () => { cajon(o, 0, 0, 0, 4.4, 2, 3.4, '#d9a563'); for (let k = 0; k < 6; k++) o.bola(-1.3 + (k % 3) * 1.3, 2.3, -.7 + floor(k / 3) * 1.4, .75, k % 2 ? '#fff4e0' : '#e8b98a', { n: 6, ey: 1.25 }); });
  en(3, 31, 66, 0, () => { maleta(o, 0, 0, 0, 7, 4.6, 3.4, '#e0536b', .1, ['#ffd23f', '#58c08a']); maleta(o, .4, 5, 0, 5, 3.2, 3, '#12807f', -.1); maleta(o, 5.8, 0, .6, 3.6, 4, 2.8, '#ff8a3c', .4); });
  en(4, 31, 66, 0, () => { cajon(o, 0, 0, 0, 6, 3.6, 4.4, '#7a4622'); for (const [x, c] of [[-1.6, '#fff6e0'], [1.4, '#2b2230']] as [number, string][]) torno(o, x, 3.6, 0, [[1.3, 0], [1.3, .6], [.8, 1], [.6, 2.4], [1, 2.6], [.7, 2.9], [1, 3.6], [.7, 4.3], [0, 4.6]], c, 8); o.caja(5.2, 0, .8, 3, 1.4, 3, '#fff6e0'); o.caja(5.2, 1.4, .8, 1.5, .1, 1.5, '#2b2230'); });
  // pertrechos: redes, nasas, barriles y anclas, a lo largo del borde de atrás
  for (const [x, k] of [[-196, 0], [-120, 1], [-70, 2], [36, 0], [92, 1], [148, 2], [197, 0]] as [number, number][]) o.en(x, YM, 53, azar(x, 3) * .5 - .25, () => {
    if (k === 0) { barril(o, 0, 0, 0); barril(o, 4.2, 0, .6, '#8a5325'); barril(o, 2, 4, .2, '#b67c3f'); cajon(o, -5, 0, 0, 4.6, 3.8, 4); }
    if (k === 1) { for (let i = 0; i < 9; i++) o.bola((i % 3 - 1) * 2.6, .4 + (i > 5 ? 1 : 0), (floor(i / 3) - 1) * 1.6, 1.7, i % 2 ? '#3f8f8a' : '#4fa89f', { n: 6, ey: .7 }); for (let i = 0; i < 5; i++) o.bola(-3 + i * 1.6, 2.1, (i % 2) * 1.4, .7, '#ff7a3c', { n: 6 }); cajon(o, 7, 0, 0, 4, 3, 4, '#a87242', .3); }
    if (k === 2) { o.caja(0, 0, 0, 1.2, 1, 9, HIERRO); o.caja(0, .8, -3.4, 5, .9, .9, '#7a5230'); for (const s of [-1, 1]) { o.barra([0, .6, 4], [s * 3.4, .8, 2], 1.1, HIERRO); o.caja(s * 3.5, .3, 1.4, 1.5, 1, 1.6, HIERRO); } rollo(o, 5, 0, 1, 2.2); barril(o, -5, 0, 0); } });
}
/** La placa con el nombre, sobre el pilote de proa. */
function placa(o: Obra, x: number, nombre: string[], fondo: string, tinta: string, hueco: number, z = 122.9, y = -5.6, e = .74) {
  const an = max(...nombre.map(t => [...t].reduce((a, c) => a + (c === ' ' ? 2 : 'MWN'.includes(c) ? (c === 'N' ? 4 : 5) : c === 'I' ? 1 : 3) + 1, -1))) * e, w = max(14, an + 3.4), h = nombre.length * 6.2 * e + 2; x -= hueco + w / 2;
  o.caja(x, y, z, w + 1.6, h + 1.6, 1, ORO); o.caja(x, y + .8, z + .5, w, h, .9, fondo); for (const s of [-1, 1]) for (const v of [0, 1]) o.caja(x + s * (w / 2 - .7), y + 1.2 + v * (h - 1.7), z + 1, .7, .7, .4, ORO);
  nombre.forEach((t, k) => letras(o, t, x, y + 2 + (nombre.length - 1 - k) * 6.2 * e, z + 1.25, e, tinta));
  o.caja(x - w / 2 + 3, y - 14, z - .4, 1.4, 14, 1.4, '#7a5230'); o.caja(x + w / 2 - 3, y - 14, z - .4, 1.4, 14, 1.4, '#7a5230');
}

/* ───────────── la nave del astillero ───────────── */
/** faldón de cubierta entre dos alturas, con sus nervios de chapa */
function faldon(o: Obra, x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, c: string, c2: string, op: { cristal?: boolean; paso?: number } = {}) {
  const l = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0), D = z1 - z0; o.girado((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 0, 0, a, () => {
    if (op.cristal) o.cristal.caja(0, 0, 0, l, .5, D, '#bfe6ff'); else o.caja(0, 0, 0, l, 1, D, c);
    const p = op.paso ?? 3; for (let z = -D / 2 + p / 2; z < D / 2; z += p) o.caja(0, op.cristal ? .1 : 1, z, l, .55, op.cristal ? .5 : .8, c2); if (op.cristal) for (let k = 1; k < 5; k++) o.caja(-l / 2 + l * k / 5, .2, 0, .5, .6, D, c2);
  });
}
function astillero(o: Obra, halos: IslaHecha['halos']) {
  const LAD = '#a8503a', MAD = '#a86a3a', MAD2 = '#8f572e', TEC = '#3b8b8f', TEC2 = '#2c6c74', BL = '#efe3c8', q = o;
  o.en(-114, 0, -33, 0, () => {
    q.caja(0, -.6, 0, 88, 1.2, 46, '#b9a58c', { mat: M.losa }); q.caja(0, .6, 0, 48, .3, 45, '#a87a4c', { mat: M.tabla, luz: 1.15 });
    // muros de los costados y del fondo
    for (const s of [-1, 1]) { q.caja(s * 43.3, .6, 0, 1.6, 6, 44, LAD, { mat: M.ladrillo }); q.caja(s * 43.3, 6.6, 0, 1.2, 15, 44, MAD, { mat: M.tabla }); for (let k = 0; k < 4; k++) q.caja(s * 43.3, 9, -16 + k * 10.6, 1.7, 8, 6, '#ffd98a', { luz: .8 }); }
    q.caja(0, .6, -21.6, 88, 6, 1.4, LAD, { mat: M.ladrillo }); q.caja(0, 6.6, -21.7, 88, 15, 1, MAD2, { mat: M.tabla, luz: 1.1 }); q.caja(0, 21.6, -21.7, 54, 15, 1, MAD2, { mat: M.tabla, luz: 1.1 }); q.cara([[-27, 36, -21.4], [27, 36, -21.4], [0, 57, -21.4]], MAD2, { mat: M.tabla }, true);
    for (let k = -2; k <= 2; k++) { q.caja(k * 9.6, 20, -21.2, 7, 12, .5, '#ffdf9a', { luz: .9, fase: -1 }); q.caja(k * 9.6, 20, -20.9, .6, 12, .4, VIGA); q.caja(k * 9.6, 25.6, -20.9, 7, .6, .4, VIGA); }
    // pilares de hierro y cerchas
    for (const z of [-20, -10, 0, 10, 20.6]) {
      for (const s of [-1, 1]) { q.caja(s * 26, .6, z, 2, 36, .7, HIERRO); q.caja(s * 25.2, .6, z, .6, 36, 1.8, HIERRO); q.caja(s * 26.8, .6, z, .6, 36, 1.8, HIERRO); q.caja(s * 26, .6, z, 3.4, 1.6, 3, '#8f8a86'); q.barra([s * 25, 29, z], [s * 19, 35.6, z], 1, HIERRO); }
      q.caja(0, 35.4, z, 53, 1.5, 1.3, VIGA); for (const s of [-1, 1]) { q.barra([s * 27, 36, z], [0, 56, z], 1.5, VIGA); q.barra([0, 37, z], [s * 13, 46, z], 1, VIGA); q.barra([s * 13, 36.6, z], [s * 13, 46, z], 1, VIGA); q.barra([s * 13, 36.6, z], [s * 20, 41, z], .8, VIGA); q.caja(s * 13, 34.9, z, 2, 2.2, 1.7, HIERRO); } q.caja(0, 36, z, 1.4, 19.6, 1.4, VIGA); q.caja(0, 34.9, z, 2.4, 2.4, 1.8, HIERRO);
      for (const s of [-1, 1]) q.barra([s * 27, 29, z], [s * 43, 21.4, z], 1.1, VIGA);
    }
    // cubierta: delante, montera de cristal; detrás, chapa con claraboyas
    for (const s of [-1, 1]) {
      faldon(q, s * 29.4, 34.8, 0, 57.4, 5, 24, TEC, HIERRO, { cristal: true, paso: 4.7 }); faldon(q, s < 0 ? -29.4 : 0, s < 0 ? 34.8 : 57.4, s < 0 ? 0 : 29.4, s < 0 ? 57.4 : 34.8, -24, 5, TEC, TEC2);
      faldon(q, s < 0 ? -47 : 26.6, s < 0 ? 20.4 : 30, s < 0 ? -26.6 : 47, s < 0 ? 30 : 20.4, -24, 24, '#c0643c', '#a35030');
      q.girado(s * 14.6, 47.4, -10, 0, 0, s * -Math.atan2(22.6, 29.4), () => { for (const z of [-8, 1.5]) { q.caja(0, .8, z, 12, 1.5, 6.4, BL); q.caja(0, 2.3, z, 10.8, .4, 5.2, '#bfe6ff', { luz: .95, fase: -1 }); q.caja(0, 2.4, z, .5, .5, 5.4, BL); q.caja(0, 2.4, z, 11, .5, .5, BL); } });
      q.barra([s * 29.6, 34.2, -24.4], [s * 29.6, 34.2, 24.4], 1.3, BL); q.barra([s * 47.2, 20, -24.4], [s * 47.2, 20, 24.4], 1.3, BL);
      q.barra([s * 29.8, 35, 24.4], [0, 58, 24.4], 1.5, BL); q.barra([s * 27, 30.8, 24.4], [s * 47.4, 21, 24.4], 1.3, BL);
    }
    q.caja(0, 57.4, 0, 3.4, 1.4, 49.4, BL); for (const z of [-17, -6]) { q.caja(0, 58.8, z, 4.4, 2.6, 5, HIERRO); q.tejado(0, 61.4, z, 6.4, 2.6, 6.6, TEC2, { hastial: HIERRO }); }
    // veleta con forma de barco
    q.caja(0, 58.8, 21, .9, 9, .9, HIERRO); q.caja(0, 65.6, 21, 8, .6, .6, ORO); q.caja(.4, 66.2, 21, 6, 1.4, .8, ORO); q.caja(.4, 67.6, 21, .6, 5.4, .6, ORO); q.caja(-1.2, 68.2, 21, 2.6, 3.8, .5, ORO); q.caja(1.8, 68.2, 21, 1.9, 2.8, .5, ORO);
    // fachada: dintel con el rótulo, tímpano acristalado y portón abierto
    q.caja(0, 34, 22.4, 57, 9, 1.4, '#22405a'); q.caja(0, 42.8, 22.6, 58, 1, 2, ORO); q.caja(0, 33.2, 22.6, 58, 1, 2, ORO); q.texto('PROJECTS', 0, 35.4, 23.5, 1.26, '#ffe08a', { grosor: .8, luz: -.45 }); for (const s of [-1, 1]) for (const [dx, dy, w, h] of [[0, 4, 1.5, 1], [0, .4, .7, 3.8], [0, 2.9, 2.6, .6], [0, 0, 2.4, .7], [-1.5, .5, .7, 1.3], [1.5, .5, .7, 1.3]]) q.caja(s * 22.7 + dx, 35.2 + dy, 23.4, w, h, .7, '#ffb03c', { luz: -.4 });      // un ancla a cada lado
    for (let k = -3; k <= 3; k++) if (k) q.barra([k * 5, 43.6, 22.4], [k * 5, 57 - Math.abs(k) * 5 * .77, 22.4], .6, BL); q.cristal.cara([[-19, 43.6, 22], [19, 43.6, 22], [0, 57, 22]], '#bfe6ff'); q.caja(0, 48, 22.4, 25, .6, .6, BL);
    q.girado(0, 49.8, 23, PI / 2, 0, 0, () => { q.cil(0, 0, 0, 3.6, .9, BL, { n: 10 }); q.cil(0, .8, 0, 2.9, .4, '#ffe6b0', { n: 10, luz: .9, fase: -1 }); }); q.barra([0, 49.8, 24.4], [0, 52, 24.4], .5, HIERRO); q.barra([0, 49.8, 24.4], [1.6, 49.2, 24.4], .5, HIERRO);
    for (const s of [-1, 1]) q.en(s * 26, .8, 23, s * -1.05, () => { const w = 15; q.caja(s * w / 2, 0, 0, w, 32, 1.2, '#2f7f86', { mat: M.tabla }); for (const d of [-.8, .8]) { q.caja(s * w / 2, 0, d, w, 1.6, .5, BL); q.caja(s * w / 2, 30.4, d, w, 1.6, .5, BL); q.caja(s * w / 2, 15, d, w, 1.4, .5, BL); q.barra([s * .8, 1.4, d], [s * (w - .8), 15, d], 1.1, BL); q.barra([s * .8, 30.4, d], [s * (w - .8), 16, d], 1.1, BL); for (const e of [.6, w - .6]) q.caja(s * e, 0, d, 1.2, 32, .5, BL); } });
    for (const s of [-1, 1]) { q.caja(s * 28.4, .6, 22, 3.4, 5.4, 1.6, LAD, { mat: M.ladrillo }); q.caja(s * 28.4, 6, 22, 3, 24, 1.2, MAD, { mat: M.tabla }); q.caja(s * 43, .6, 22, 2.6, 21, 1.6, LAD, { mat: M.ladrillo }); q.caja(s * 35.6, 19, 22.2, 17, 2.4, 1.4, VIGA); q.barra([s * 31, 13.4, 22.2], [s * 34, 19, 22.2], 1, VIGA); q.barra([s * 41, 13.4, 22.2], [s * 38, 19, 22.2], 1, VIGA); }

    // dentro: un barco a medias en su cama
    const L = 37, W = 19, cu = (z: number) => { const t = (z + L / 2) / L; return (t < .5 ? .5 * .74 + .5 * .26 * sin(t * PI) : .5 * Math.pow(max(0, 1 - Math.pow((t - .5) * 2, 2.4)), .75)) * W; }, sec = (z: number, s: number): P3[] => { const w = cu(z), sb = Math.pow(Math.abs(z / L * 2), 2.2) * 3.4; return [[0, 4.6, z], [s * w * .55, 5.4 + sb * .3, z], [s * w * .9, 8.6 + sb * .5, z], [s * w, 13 + sb * .8, z], [s * w * 1.02, 18 + sb, z]]; };
    const MC = '#e2b06c', MC2 = '#c98f4f', lz = { luz: 1.35 };
    q.caja(0, 3.2, -.6, 1.8, 1.8, L, MC2, lz); q.barra([0, 3.6, L / 2 - 1.4], [0, 23.6, L / 2 + 2.4], 1.9, MC2, lz); q.barra([0, 4, -L / 2], [0, 21, -L / 2 - .6], 1.8, MC2, lz);
    for (let k = 0; k <= 11; k++) { const z = -L / 2 + 1 + k * 3.1; for (const s of [-1, 1]) { const p = sec(z, s); for (let i = 0; i < 4; i++) q.barra(p[i], p[i + 1], 1, k % 2 ? MC : '#d6a05c', lz); } if (k % 3 === 1) { const p = sec(z, 1)[3]; q.barra([-p[0], p[1] - 1, z], [p[0], p[1] - 1, z], .9, MC2, lz); } if (k % 2 === 0) q.caja(0, .9, z, 4.4, 2.4, 1.6, VIGA); }
    for (const s of [-1, 1]) for (let h = 0; h < (s < 0 ? 7 : 3); h++) for (let k = s < 0 && h > 4 ? 2 : 0; k < (h > 4 ? 8 : 11); k++) { const f = h / 7 * 4, i = min(3, floor(f)), u = f - i, m = (z: number): P3 => { const p = sec(z, s); return [p[i][0] + (p[i + 1][0] - p[i][0]) * u + s * .7, p[i][1] + (p[i + 1][1] - p[i][1]) * u + .4, z]; }; const z = -L / 2 + 1 + k * 3.1; q.barra(m(z), m(z + 3.1), 1.75, h % 2 ? '#b8763a' : '#c98545', lz); }
    for (const s of [-1, 1]) for (const z of [-10, 0, 9]) { q.barra([s * 14.4, .8, z], [s * 9, 10, z], 1, VIGA); q.caja(s * 14.4, .8, z, 2, 1, 2, '#5b3b1c'); }
    // andamio interior y polipasto con una tabla colgando
    for (const z of [-13, -2, 9]) { q.caja(17.6, .9, z, .9, 15, .9, MC2); q.caja(12.6, .9, z, .9, 13, .9, MC2); } q.caja(15, 12.6, -2, 5.6, .7, 24, '#c69360', { mat: M.tabla }); q.caja(17.8, 17.2, -2, .5, .5, 23, MC2); for (let k = 0; k < 6; k++) q.caja(18.4, 2 + k * 2, 5, .5, .4, 2.6, MC2);
    q.caja(0, 33.6, 4, 40, 1, 1.4, AMA); q.caja(-9, 31.8, 4, 3.4, 2.4, 3, AMA); q.barra([-9, 25.8, 4], [-9, 31.8, 4], .4, '#20242f'); q.barra([-9, 26, 4], [-13, 23.4, 4], .3, '#20242f'); q.barra([-9, 26, 4], [-5, 23.4, 4], .3, '#20242f'); q.caja(-9, 22.4, 4, 13, 1, 2, MC, lz);
    for (const [x, z] of [[-14, 14], [14, 14], [-14, -8], [14, -8]]) { q.caja(x, 28.6, z, .3, 6.8, .3, '#20242f'); q.cil(x, 27, z, 2.3, 1.7, '#2f7f86', { n: 8, r2: .6 }); q.caja(x, 26.2, z, 1.6, 1, 1.6, '#ffe2a0', { luz: -1 }); }
    // la fragua, a poniente
    q.en(-35, .6, -8, 0, () => { q.caja(0, 0, -5, 13, 6, 9, LAD, { mat: M.ladrillo }); q.caja(0, 6, -5, 9.4, .8, 6, '#2a2233'); for (let k = 0; k < 12; k++) q.caja(-3.4 + (k % 4) * 2.2, 6.6, -6.8 + floor(k / 4) * 1.7, 1.7, .9 + azar(k, 2) * .9, 1.4, k % 3 ? '#ff7a1f' : '#ffd23f', { luz: -1 }); q.caja(0, 0, -.4, 5, 4, .4, '#3a2016'); q.caja(0, .4, -.1, 3.6, 2.6, .3, '#ff7a1f', { luz: -.8 });
      q.caja(-5.6, 6, -5, 1.6, 7, 8, LAD, { mat: M.ladrillo }); q.caja(5.6, 6, -5, 1.6, 7, 8, LAD, { mat: M.ladrillo }); q.caja(0, 6, -9, 12, 8, 1.4, '#8a3f2d', { mat: M.ladrillo, luz: 1.3 }); q.cara([[-6.6, 13, -.8], [6.6, 13, -.8], [3, 19, -3.4], [-3, 19, -3.4]], HIERRO); q.cara([[-6.6, 13, -9.6], [-6.6, 13, -.8], [-3, 19, -3.4], [-3, 19, -7.6]], HIERRO); q.cara([[6.6, 13, -.8], [6.6, 13, -9.6], [3, 19, -7.6], [3, 19, -3.4]], HIERRO); q.caja(0, 12.4, -.8, 13.4, 1, .6, ORO);
      q.caja(0, 19, -5.5, 6, 32, 5, LAD, { mat: M.ladrillo }); q.caja(0, 50, -5.5, 7.4, 1.4, 6.4, BL); q.caja(0, 51.4, -5.5, 4.4, 2.4, 3.6, '#7a3527', { mat: M.ladrillo }); q.caja(0, 53.8, -5.5, 3, .3, 2.4, '#1b1a26'); q.caja(0, 38, -5.5, 6.6, 1, 5.6, BL);
      q.caja(-1, 0, 7, 3, 3.4, 3, '#7a5230'); q.caja(-1, 3.4, 7, 5, 1.6, 1.8, '#5a637d'); q.caja(2, 3.8, 7, 2.2, 1, 1.2, '#5a637d'); q.caja(-1.6, 5, 7, 3.4, .5, .8, '#ff9a3c', { luz: -.9 }); torno(q, 5.6, 0, 7, [[2, 0], [2.3, 3.6], [1.9, 3.6], [1.9, 3], [0, 3]], '#7a5230', 8); torno(q, 5.6, 3.1, 7, [[1.9, 0], [0, .05]], '#5fb4e8', 8); for (let k = 0; k < 5; k++) { q.caja(-7.2, 5 + (k % 2), 3 + k * 2.2, .5, 5, .5, '#5a637d'); q.caja(-7.2, 4.4 + (k % 2), 3 + k * 2.2, .7, 1.4, 1.2, k % 2 ? HIERRO : '#8a93ad'); } ponerGente(q, { x: 2.8, y: 0, z: 9.6, rot: -2.4, ropa: '#8a4a26' }); });
    halos.push([-149, 9, -36, 32, '#ff7a2a'], [-128, 26, -19, 26, '#ffc870'], [-100, 26, -19, 26, '#ffc870']);
    // la carpintería, a levante
    q.en(35, .6, 2, 0, () => { for (const z of [-12, 1]) { q.caja(-1, 4.2, z, 12, 1, 4.6, '#d9a563', { mat: M.tabla, luz: 1.3 }); for (const s of [-1, 1]) q.caja(-1 + s * 5, 0, z, 1, 4.2, 4, VIGA); q.caja(-1, 1.4, z, 9, .6, 3.4, VIGA); } q.caja(-1, 5.2, 1, 9.6, .7, 1.8, MC, lz); q.caja(-3, 5.9, 1, 2.6, 1.1, 1.2, '#c23b2e'); q.caja(2, 5.9, 1, 3.6, .3, 1.4, '#c9d2e8'); q.caja(4.4, 5.9, 1, 1.4, 1.1, 1, VIGA); q.caja(-4, 5.2, -12, 2, 1.6, 1.6, '#2f73c9'); q.caja(0, 5.2, -12, 4, .5, 2.6, PAPEL, lz); q.caja(3.4, 5.2, -12, 1.4, 2.2, 1.4, '#58c08a');
      for (let k = 0; k < 7; k++) q.caja(-6 + k * 2.2, 9 + (k % 3), -23, .8, 4.6 - (k % 3), .5, k % 2 ? '#c9d2e8' : ORO, lz); for (let k = 0; k < 5; k++) q.caja(6.6, 1 + k * 1.3, 9, 1.4, 1.2, 14, tabla(k + 5), { mat: M.tabla, luz: 1.2 }); [['#ff6a6f', 0], ['#ffd23f', 1], ['#2ec4b6', 2], ['#eef2ff', 3]].forEach(([c, k]) => { q.cil(-6 + +k * 2.7, 0, 9.4, 1.2, 2.4, '#8a93ad', { n: 8 }); q.cil(-6 + +k * 2.7, 2.4, 9.4, 1, .2, c as string, { n: 8 }); }); ponerGente(q, { x: -1.6, y: 0, z: 5, rot: PI, ropa: '#2f73c9' }); ponerGente(q, { x: 2, y: 0, z: -7.6, rot: PI, ropa: ORO }); });
    ponerGente(q, { x: 15, y: 13.3, z: 2, rot: -1.5, ropa: '#e0536b' }); ponerGente(q, { x: -13, y: .9, z: 16, rot: 1.9, ropa: '#eef2ff', pantalon: '#6d3f1e' }); ponerGente(q, { x: 15.6, y: 13.3, z: -8, rot: -1.2, ropa: '#58c08a' });
    // fuera: madera apilada al costado
    for (let k = 0; k < 9; k++) { const f = k < 4 ? 0 : k < 7 ? 1 : 2; q.girado(-58 + [0, 4, 8, 12, 2, 6, 10, 4, 8][k] - 0, 2 + f * 3.4, 0, PI / 2, 0, 0, () => { q.cil(0, -15, 0, 2, 30, k % 2 ? '#8a5a35' : '#7a4c2a', { n: 8 }); q.cil(0, 14.8, 0, 1.6, .4, '#e2b878', { n: 8 }); }); }
    for (const x of [-61.4, -43.6]) for (const z of [-10, 10]) q.caja(x, 0, z, 1, 8, 1, VIGA);
    cajon(q, 36, 0, 28.4, 6, 5, 5); cajon(q, 41.6, 0, 28, 4.4, 4, 4.4, '#a87242', .2); barril(q, 31, 0, 28); q.en(-36, 0, 28, .2, () => { rollo(q, 0, 0, 0, 2.6); rollo(q, .2, 1.2, 0, 2.3); }); barril(q, -41, 0, 27.4, '#8a5325');
  });
}

/* ───────────── el patio de maderas y la grúa pórtico ───────────── */
function patio(o: Obra) {
  for (const x of [-56, 14]) { o.caja(x, 0, -14, 3.4, .5, 60, '#9a8f86', { mat: M.piedra }); o.caja(x, .5, -14, .9, .9, 60, '#5a637d'); for (let z = -42; z < 15; z += 4) o.caja(x, .4, z, 5, .5, 1.3, VIGA); for (const z of [-44, 15.4]) { o.caja(x, .5, z, 3, 3.4, 1.4, '#e0536b'); o.caja(x, 2.4, z, 3.1, .8, 1.5, '#ffffff'); } }
  const pila = (x: number, z: number, w: number, d: number, n: number, rot = 0) => o.en(x, 0, z, rot, () => { for (let j = 0; j < n; j++) { for (let i = 0; i < 5; i++) o.caja((i - 2) * w / 5, .8 + j * 2.1, (azar(i + j * 7, x) - .5) * 2.4, w / 5 - .35, 1.5, d, tabla(i + j * 5 + floor(x)), { mat: M.tabla }); for (const z2 of [-d / 3, d / 3]) o.caja(0, j * 2.1 + (j ? .2 : 0), z2, w, j ? .6 : .8, 1, VIGA); } });
  pila(-45, -28, 13, 24, 4); pila(-28, -32, 12, 20, 3); pila(2, -34, 13, 20, 5);
  // una sección de casco lista para izar
  o.en(-13, 0, -31, 0, () => { for (const z of [-5, 0, 5]) { for (const s of [-1, 1]) { o.barra([0, 2.6, z], [s * 5, 4, z], 1.1, '#e2b06c'); o.barra([s * 5, 4, z], [s * 7.4, 9, z], 1.1, '#e2b06c'); o.barra([s * 7.4, 9, z], [s * 7.8, 15, z], 1.1, '#e2b06c'); } o.barra([-7.4, 9.4, z], [7.4, 9.4, z], .9, '#c98f4f'); o.caja(0, 0, z, 4, 2.4, 1.6, VIGA); } for (const s of [-1, 1]) for (let k = 0; k < 4; k++) o.caja(s * (6.4 + k * .45), 4.6 + k * 2.1, 0, .9, 1.9, 12, k % 2 ? '#b8763a' : '#c98545'); o.caja(0, 9.9, -1.6, 13.6, .5, 8, '#d8a15c', { mat: M.tabla }); });
  // barca boca abajo recibiendo pintura
  o.en(-40, 0, 2, .25, () => { for (const x of [-6, 6]) { o.barra([x, 0, -3], [x, 4.4, 0], .8, VIGA); o.barra([x, 0, 3], [x, 4.4, 0], .8, VIGA); o.caja(x, 4, 0, 1, .8, 8, VIGA); } for (let i = 0; i < 8; i++) { const w = (k: number) => sin(PI * (.08 + k / 8 * .84)) * 4.2, x0 = -9 + i * 2.25, x1 = x0 + 2.25; for (const s of [-1, 1]) { const a = w(i), b = w(i + 1), c = i < 5 ? '#2ec4b6' : '#d9a563', p: P3[] = [[x0, 4.8, s * a], [x1, 4.8, s * b], [x1, 8.2, s * b * .5], [x0, 8.2, s * a * .5]], t: P3[] = [[x0, 8.2, s * a * .5], [x1, 8.2, s * b * .5], [x1, 9.2, 0], [x0, 9.2, 0]]; o.cara(s > 0 ? p : [...p].reverse(), c, { mat: M.tabla }); o.cara(s > 0 ? t : [...t].reverse(), c); } } o.caja(0, 8.8, 0, 17, 1, .8, '#eef2ff'); o.cil(9, 0, 6, 1.3, 2.4, '#8a93ad', { n: 8 }); o.cil(9, 2.4, 6, 1.1, .2, '#2ec4b6', { n: 8 }); ponerGente(o, { x: 5, y: 0, z: 7, rot: PI + .3, ropa: '#eef2ff', pantalon: '#3d6be0' }); });
  // caballetes con una pieza curva y el que la cepilla
  o.en(-14, 0, 4, -.1, () => { for (const x of [-7, 7]) { o.barra([x - 1.4, 0, -1.6], [x, 5, 0], .8, VIGA); o.barra([x + 1.4, 0, -1.6], [x, 5, 0], .8, VIGA); o.barra([x, 0, 2], [x, 5, 0], .8, VIGA); o.caja(x, 4.6, 0, 2, .9, 4.6, VIGA); } for (let i = 0; i < 8; i++) { const y = (k: number) => 5.6 + Math.pow((k - 4) / 4, 2) * 2.4; o.barra([-10 + i * 2.5, y(i), 0], [-7.5 + i * 2.5, y(i + 1), 0], 1.8, '#e2b06c'); } o.caja(1.4, 7.4, 0, 2.6, 1, 1.4, '#c23b2e'); for (let i = 0; i < 9; i++) o.caja(azar(i, 1) * 14 - 7, 0, azar(i, 2) * 5 + 1, .9, .5, .9, '#f0cf9a'); ponerGente(o, { x: 1, y: 0, z: -4, ropa: '#ffd23f' }); });
  o.en(3, 0, 3, .4, () => { barril(o, 0, 0, 0, '#2a2233'); barril(o, 3.8, 0, 1, '#2a2233'); rollo(o, -4.4, 0, 1.6, 2.4); });
}
function grua() {
  const g = new THREE.Group(), p = new Obra(), A2 = '#e09a14', NE = '#2a2f45';
  for (const s of [-1, 1]) { for (const z of [-1, 1]) { p.barra([s * 35, 3, z * 9], [s * 35, 47, z * 2.6], 2.4, AMA); p.caja(s * 35, .9, z * 9, 3, 3.4, 5, NE); for (const w of [-1.4, 1.4]) p.girado(s * 35 - 1.8, 1.6, z * 9 + w, 0, 0, -PI / 2, () => p.cil(0, 0, 0, 1.2, 3.6, '#8a93ad', { n: 8 })); }
    p.caja(s * 35, 4, 0, 2, 2, 18, AMA); for (let k = 0; k < 3; k++) { const y0 = 6 + k * 13.4, y1 = y0 + 13.4, f = (y: number) => 9 - 6.4 * (y - 3) / 44; p.barra([s * 35, y0, -f(y0)], [s * 35, y1, f(y1)], 1, A2); p.barra([s * 35, y0, f(y0)], [s * 35, y1, -f(y1)], 1, A2); p.caja(s * 35, y1 - .4, 0, 1.4, 1.2, f(y1) * 2, A2); }
    for (let k = 0; k < 14; k++) p.caja(s * 36.6, 6 + k * 2.9, 9 - 6.4 * (3 + k * 2.9) / 44 + .8, .6, .5, 2.2, NE); p.barra([s * 35, 34, 0], [s * 25, 47, 0], 1.6, AMA); }
  for (const z of [-2.6, 2.6]) { p.caja(0, 47, z, 82, 2, 1.8, AMA); p.caja(0, 54, z, 78, 1.4, 1.4, AMA); for (let k = 0; k < 13; k++) { const x = -39 + k * 6; p.barra([x, 48.6, z], [x + 3, 54.4, z], .9, A2); p.barra([x + 3, 54.4, z], [x + 6, 48.6, z], .9, A2); } } for (let k = 0; k < 9; k++) p.caja(-36 + k * 9, 54.6, 0, 1, .9, 6.6, A2); for (let k = 0; k < 10; k++) p.caja(-40.4 + k * 9, 47.5, 3.7, 3, 1.2, .3, NE);
  p.caja(0, 55.4, 3.9, 76, .5, .4, '#fff3c9'); p.caja(-27, 55, 0, 9, 6, 6.4, NE); p.caja(-27, 61, 0, 10, .9, 7.4, AMA); for (let k = 0; k < 3; k++) p.caja(-29.6 + k * 2.6, 56.8, 3.3, 1.8, 2.6, .4, '#8a93ad'); for (const s of [-1, 1]) { p.caja(s * 40, 55, 0, .9, 4, .9, NE); p.caja(s * 40.6, 58.6, 0, 1.4, 1.4, 1.4, '#ff5a4a', { luz: -1 }); } p.bandera(24, 57, 0, 9, 5, '#2ec4b6', { mastil: 8, franjas: ['#2ec4b6', '#eef2ff', '#2ec4b6'] });
  const pm = malla(p); g.add(pm);
  // carro con la cabina del gruista
  const c = new Obra(); c.caja(0, 45, 0, 11, 2.2, 8.4, NE); c.caja(0, 49, 0, 7, 3.6, 4, '#c23b2e'); for (const s of [-1, 1]) c.caja(s * 4, 47, 0, 1.2, 1.8, 6, '#8a93ad'); c.caja(9, 37.6, 2.4, 6.4, 1, 7, NE); c.caja(9, 44.6, 2.4, 7, 1, 7.6, AMA); for (const a of [-1, 1]) for (const b of [-1, 1]) c.caja(9 + a * 2.8, 38.6, 2.4 + b * 3.1, .7, 6, .7, AMA); c.caja(9, 38.6, -.6, 5.6, 3, .6, AMA); c.en(9, 38.6, 1.6, 0, () => ponerGente(c, { x: 0, y: 0, z: 0, ropa: '#2ec4b6', sentado: true }), .52); c.cristal.caja(9, 38.6, 5.4, 5.4, 6, .3, '#bfe6ff'); c.caja(9, 37.2, 5.8, 1.6, 1, 1, '#ffe2a0', { luz: -1 });
  const mc = malla(c); g.add(mc);
  // cable (se estira) y gancho con un haz de tablas
  const k = new Obra(); for (const [x, z] of [[-1.6, -1], [1.6, -1], [-1.6, 1], [1.6, 1]]) k.caja(x, -1, z, .45, 1, .45, NE); const mk = malla(k); mk.position.y = 45; mc.add(mk);
  const h = new Obra(); h.caja(0, -2, 0, 5, 3, 3.4, '#c23b2e'); h.caja(0, -2.6, 0, 5.4, .8, 3.8, NE); h.caja(0, -5, 0, 1, 3, 1, '#5a637d'); h.caja(.8, -5.6, 0, 2, 1, 1, '#5a637d'); for (const s of [-1, 1]) { h.barra([0, -5, 0], [s * 7, -10.6, 0], .4, CABO); h.caja(s * 7, -14.8, 0, .5, 4.4, 5.6, CABO); } for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) h.caja((i % 2) * .8 - .4, -14.6 + j * 2, (i - 1) * 1.8, 21, 1.8, 1.6, tabla(i + j * 3 + 2)); const mh = malla(h); mc.add(mh);
  g.position.set(-21, 0, -16);
  // el turno del gruista: [segundo, z del pórtico, x del carro, altura del gancho]. Solo baja donde el suelo está libre
  const T: number[][] = [[0, -11, -22, 38], [8, -11, 16, 38], [14, -11, 16, 16], [18, -11, 16, 16], [24, -11, 16, 38], [33, -25, -4, 38], [42, -11, -22, 38], [48, -11, -22, 16], [52, -11, -22, 16], [58, -11, -22, 38]];
  return { g, mover: (t: number) => {
    const u = t % 58; let k = 0; while (k < T.length - 2 && T[k + 1][0] <= u) k++; const a = T[k], b = T[k + 1], f = (u - a[0]) / (b[0] - a[0]), e = f * f * (3 - 2 * f), v = (i: number) => a[i] + (b[i] - a[i]) * e;
    g.position.z = v(1); mc.position.x = v(2); mh.position.y = v(3); mh.rotation.y = sin(t * .4) * .1; mh.rotation.z = cos(t * .8) * .012; mk.scale.y = 45 - v(3); mk.position.y = 45;
  } };
}

/* ───────────── el rincón del bocadillo, a la sombra ───────────── */
function descanso(o: Obra) {
  o.en(40, 0, 8, -.12, () => {
    o.caja(0, 4.4, 0, 15, .8, 5.4, '#c69360', { mat: M.tabla }); for (const s of [-1, 1]) { o.barra([s * 5.4, 0, -3.4], [s * 5.4, 4.6, 0], .9, VIGA); o.barra([s * 5.4, 0, 3.4], [s * 5.4, 4.6, 0], .9, VIGA); o.caja(0, 2.4, s * 5, 15, .7, 2.2, '#a87242', { mat: M.tabla }); for (const x of [-5.4, 5.4]) o.caja(x, 0, s * 5, .8, 2.4, 1.6, VIGA); }
    o.caja(-3.4, 5.2, .2, 3.4, 1.4, 2, '#e8b060'); o.caja(1.6, 5.2, -.6, 3, .3, 2.2, '#ffffff'); o.bola(1.6, 5.9, -.6, .8, '#ff6a4a', { n: 6 }); o.cil(4.6, 5.2, .8, .7, 2.2, '#2ec4b6', { n: 7 }); o.caja(0, 5.15, 0, 5, .12, 5.6, '#d8362e');
    ponerGente(o, { x: -9.6, y: 0, z: 5, rot: 1.9, ropa: '#3d6be0', pantalon: '#6d3f1e' }); ponerGente(o, { x: 10.4, y: 0, z: 2, rot: -1.7, ropa: '#ff8a3c' });
    cajon(o, -13, 0, -5, 5, 4, 4.4); barril(o, 12.6, 0, -5.4);
  });
}

/* ───────────── la grada grande, vacía ───────────── */
function grada(o: Obra, halos: IslaHecha['halos']) {
  o.en(125, 0, -24, 0, () => {
    const zs = 29, zn = -27, y = (z: number) => 1 + (zs - z) / (zs - zn) * 19, N = 26, d = (zs - zn) / N;
    // la rampa: escalones de tablón, con su armazón a los lados
    for (let k = 0; k < N; k++) { const z = zs - (k + .5) * d; o.caja(0, k ? y(z) - 3 : 0, z, 46 + (k % 2) * .8, k ? 3 : y(z), d - .12, tabla(k + 90), { mat: M.tabla }); }
    for (const s of [-1, 1]) { for (let z = -24; z < 24; z += 8) { o.caja(s * 21.6, 0, z, 2, y(z) - 2, 2, VIGA); o.barra([s * 22, .5, z], [s * 22, y(z + 8) - 3, z + 8 > 24 ? 24 : z + 8], 1, VIGA); } o.barra([s * 23.4, y(zs) + .2, zs], [s * 23.4, y(zn) + .2, zn], 1.8, '#8a5a2b');
      // raíles
      for (const f of [9, 12]) o.barra([s * f, y(zs) + .3, zs + .4], [s * f, y(zn) + .3, zn], 1.1, '#8a93ad'); for (let z = 26; z > -26; z -= 5) o.caja(s * 10.5, y(z) - .3, z, 6.6, .9, 1.6, '#4a2c18'); for (const f of [9, 12]) { o.caja(s * f, 0, 40, 1, .5, 22, '#8a93ad'); } }
    // picaderos en fila, esperando
    for (let k = 0; k < 9; k++) { const z = 23 - k * 5.6; o.caja(0, y(z) - .4, z, 5.6, 1.8, 2.2, '#4a2c18'); o.caja(0, y(z) + 1.4, z, 4, 1.4, 1.9, '#c98545'); o.caja(0, y(z) + 2.8, z, 3, .7, 1.7, ORO); }
    // la silueta de lo que vendrá, pintada en los tablones
    const cu = (t: number) => (t < .5 ? .5 * .74 + .5 * .26 * sin(t * PI) : .5 * Math.pow(max(0, 1 - Math.pow((t - .5) * 2, 2.4)), .75)) * 36, P = 26; for (const s of [-1, 1]) for (let i = 0; i < P; i += 1) { if (i % 3 === 2) continue; const a = i / P, b = (i + 1) / P, za = -23 + 49 * a, zb = -23 + 49 * b; o.barra([s * cu(a), y(za) + .5, za], [s * cu(b), y(zb) + .5, zb], 1.2, '#fff6e0', { luz: -.12 }); } for (let i = 0; i < 7; i++) if (i % 3 < 2) o.barra([-13 + i * 3.8, y(-23) + .5, -23], [-9.6 + i * 3.8, y(-23) + .5, -23], 1.2, '#fff6e0', { luz: -.12 });
    // andamios a los dos lados, más bajos hacia el mar para que se vea la rampa
    const zz = [-28, -15, -2, 11, 24], hh = [36, 36, 25, 25, 14]; for (const s of [-1, 1]) {
      for (let k = 0; k < 5; k++) for (const x of [26.4, 34]) { o.caja(s * x, 0, zz[k], 1.5, hh[k] + 4, 1.5, k % 2 ? '#a87242' : '#9c6838'); o.caja(s * x, 0, zz[k], 2.8, 1, 2.8, '#8f8a86'); o.caja(s * x, hh[k] + 4, zz[k], 2, .8, 2, ORO); }
      for (let h = 11, p = 0; h < 40; h += 11, p++) { const q = hh.filter(v => v >= h).length; if (q < 1) continue; const z1 = zz[q - 1] + (q < 5 ? 5 : 1.6), z0 = -29.6; for (const x of [27.6, 30.2, 32.8]) o.caja(s * x, h, (z0 + z1) / 2, 2.4, .8, z1 - z0, tabla(p * 3 + floor(x)), { mat: M.tabla }); for (const x of [26, 34.4]) { o.caja(s * x, h + 4, (z0 + z1) / 2, .6, .6, z1 - z0, '#e2b06c'); o.caja(s * x, h - .8, (z0 + z1) / 2, 1, 1, z1 - z0, VIGA); }
        for (let k = 0; k + 1 < q; k++) { o.barra([s * 34.6, h - 10, zz[k]], [s * 34.6, h, zz[k + 1]], .8, '#c98545'); o.barra([s * 34.6, h, zz[k]], [s * 34.6, h - 10, zz[k + 1]], .8, '#c98545'); } o.barra([s * 26.4, h - 10, zz[q - 1] + .8], [s * 34, h, zz[q - 1] + .8], .9, '#c98545'); o.barra([s * 34, h - 10, zz[q - 1] + .8], [s * 26.4, h, zz[q - 1] + .8], .9, '#c98545'); o.caja(s * 30.2, h - .8, zz[q - 1] + 1, 8.6, 1, 1, VIGA);
        const ze = z1 - 2.6; for (const e of [-1, 1]) o.barra([s * 30.2 + e * 1.1, h - 11 + (p ? .8 : 0), ze + 2.2], [s * 30.2 + e * 1.1, h + 2.6, ze + 1], .5, ORO); for (let r = 0; r < 6; r++) o.caja(s * 30.2, h - 10 + r * 2, ze + 2 - r * .18, 2.2, .4, .4, ORO); }
      // puntales sueltos, cubos y faroles
      for (let k = 0; k < 5; k++) o.barra([s * (19.6 - k * .2), y(8 - k * 7), 8 - k * 7], [s * 25.4, y(8 - k * 7) + 15, 8 - k * 7], 1.3, '#d6a05c'); for (const [h, z] of [[14, 24], [25, 11], [25, -2], [36, -15]]) { o.caja(s * 25, h + 1.4, z, 3, .5, .5, HIERRO); o.caja(s * 23.8, h - 1, z, 1.8, 2.4, 1.8, '#ffd98a', { luz: -.8 }); o.caja(s * 23.8, h + 1.4, z, 2.3, .6, 2.3, HIERRO); }
      halos.push([125 + s * 23.8, 25, -13, 24, '#ffc870'], [125 + s * 23.8, 36, -39, 24, '#ffc870']); barril(o, s * 31.6, 11.8, 4); cajon(o, s * 29, 22.8, -8, 4, 3, 4); ponerGente(o, { x: s * 30.4, y: s > 0 ? 22.8 : 11.8, z: s > 0 ? 1.4 : 13, rot: s * -.7, ropa: s > 0 ? '#e0536b' : '#3d6be0' }); }
    ponerGente(o, { x: -5.6, y: y(27) + .2, z: 25.6, rot: .4, ropa: '#2ec4b6' });
    // el pórtico del fondo, que sostiene la pancarta
    for (const s of [-1, 1]) { o.caja(s * 38, 0, -28, 3, 70, 3, '#8a5a2b', { mat: M.tabla }); o.caja(s * 38, 0, -28, 5, 3, 5, '#8f8a86'); o.caja(s * 38, 70, -28, 4.4, 1.4, 4.4, ORO); o.barra([s * 38, 58, -28], [s * 28, 68, -28], 1.6, VIGA); o.bandera(s * 38, 73, -28, 11, 6, '#ff6fd0', { mastil: 8, franjas: s > 0 ? ['#ff6a6f', '#fff6e0'] : ['#2ec4b6', '#fff6e0'] }); } o.caja(0, 67, -28, 79, 2.6, 2.6, VIGA, { mat: M.tabla }); for (let k = 0; k < 5; k++) { const x = -28 + k * 14; o.caja(x, 69.6, -27, .7, 3, .7, HIERRO); o.barra([x, 72.4, -27], [x, 72.4, -23.4], .7, HIERRO); o.caja(x, 70.8, -23, 3, 1.7, 2.4, HIERRO); o.caja(x, 70.3, -22.8, 2.2, .6, 1.8, '#fff1c0', { luz: -1 }); }
    halos.push([97, 70, -46, 24, '#ffdc8a'], [153, 70, -46, 24, '#ffdc8a']);
    // cabrestante en lo alto de la rampa
    o.caja(0, y(zn) - 1, zn - 1, 44, 1.6, 6, '#8a5a2b', { mat: M.tabla }); for (const s of [-1, 1]) o.caja(s * 6, y(zn) + .6, zn - 1.6, 1.6, 6, 3.4, HIERRO); o.girado(-6, y(zn) + 4.4, zn - 1.6, 0, 0, -PI / 2, () => { o.cil(0, 0, 0, 2, 12, '#a87242', { n: 9 }); for (const h of [2, 4, 6, 8]) o.cil(0, h, 0, 2.3, 1.3, CABO, { n: 9 }); }); o.barra([0, y(zn) + 3, zn + .4], [0, y(20) + 4, 20], .45, CABO);
  });
}
function pancarta() {
  const o = new Obra(), W = 66, H = 25, F = '#fff6e0', T = '#d8362e'; const n = 12; for (let i = 0; i < n; i++) { const p = (k: number, y: number): P3 => { const u = k / n * 2 - 1; return [u * W / 2, y, (1 - u * u) * (y < -H / 2 ? 1.9 : .7)]; }; o.cara([p(i, -H), p(i + 1, -H), p(i + 1, 0), p(i, 0)], F, { luz: -.12 }, true); o.cara([p(i, -1.6), p(i + 1, -1.6), p(i + 1, 0), p(i, 0)].map(v => [v[0], v[1], v[2] + .3] as P3), T); o.cara([p(i, -H), p(i + 1, -H), p(i + 1, -H + 1.6), p(i, -H + 1.6)].map(v => [v[0], v[1], v[2] + .3] as P3), T); }
  letras(o, 'MINE', 0, -11.6, 2.2, 1.7, T, { luz: -.15 }); letras(o, 'GOES HERE', 0, -22.2, 2.4, 1.7, '#22405a'); const e = (x: number) => { for (const [dx, dy, w] of [[0, 3, 1], [0, 2, 1], [0, 1, 5], [0, 0, 3], [-1, -1, 1], [1, -1, 1]]) o.caja(x + dx * 1.2, -8.4 + dy * 1.2, 1.6, w * 1.2, 1.2, .9, ORO, { luz: -.2 }); }; e(-22); e(22);
  for (let k = 0; k < 8; k++) { const x = -W / 2 + 2 + k * (W - 4) / 7; o.barra([x, 0, .4], [x, 3.4, 0], .5, CABO); } for (const s of [-1, 1]) o.barra([s * W / 2, -H + .6, 0], [s * 37, -H - 5, -.6], .5, CABO);
  const m = malla(o); m.position.set(125, 65, -49.6); return m;
}

export function construir(): IslaHecha {
  const o = new Obra(), halos: IslaHecha['halos'] = [], sueltos: THREE.Object3D[] = [];
  muelle(o); carga(o); astillero(o, halos); patio(o); descanso(o); grada(o, halos);
  const barcos = flota(); barcos.forEach((b, i) => { b.grupo.position.set(AMARRES[i], -9, Z_AMARRE); sueltos.push(b.grupo); placa(o, AMARRES[i], b.nombre, b.fondo, b.tinta, [10.5, 7, 8, 10, 9][i]); for (const h of b.halos) halos.push([AMARRES[i] + h[0], h[1] - 9, Z_AMARRE + h[2], h[3], h[4]]); });
  const g = grua(), pan = pancarta(); sueltos.push(g.g, pan);
  // el humo de la fragua y las gaviotas
  const hu = new Obra(); hu.bola(0, 0, 0, 2.6, '#e6e2ee', { n: 7 }); const humo = new THREE.InstancedMesh(hu.geometria(), matMundo, 9); humo.frustumCulled = false; sueltos.push(humo);
  const ala = (s: number) => { const a = new Obra(); a.caja(s * 2, 0, 0, 4, .5, 1.9, '#ffffff'); a.caja(s * 4.6, 0, -.2, 1.6, .5, 1.3, '#5a637d'); return a.geometria(); }, cu = new Obra(); cu.caja(0, -.5, 0, 1.6, 1.4, 4.2, '#ffffff'); cu.caja(0, 0, 2.5, 1.3, 1.2, 1.2, '#ffffff'); cu.caja(0, .1, 3.4, .5, .5, .8, '#ffae1f');
  const G = 6, gav = [cu.geometria(), ala(1), ala(-1)].map(x => { const m = new THREE.InstancedMesh(x, matMundo, G); m.frustumCulled = false; sueltos.push(m); return m; });
  const D = new THREE.Object3D(), E = new THREE.Object3D(); D.add(E);
  const animar = (t: number, _dt: number, noche: number) => {
    barcos.forEach((b, i) => { const f = i * 1.37; b.grupo.position.y = -9 + sin(t * .9 + f) * .35; b.grupo.rotation.x = sin(t * .7 + f * 1.3) * .011; b.grupo.rotation.z = sin(t * .55 + f * .8) * .016; b.animar?.(t + i * 1.9, noche); });
    g.mover(t); pan.rotation.x = sin(t * .8) * .022 - .02;
    for (let i = 0; i < 9; i++) { const u = (t * .11 + i / 9) % 1; D.position.set(-149 + u * u * 17 + sin(i * 4 + t * .4) * 1.4, 54 + u * 34, -46.5 - u * 5); D.rotation.set(0, i, 0); D.scale.setScalar((.45 + u * 1.7) * (u > .82 ? (1 - u) / .18 : 1)); D.updateMatrix(); humo.setMatrixAt(i, D.matrix); } humo.instanceMatrix.needsUpdate = true; D.scale.setScalar(1);
    for (let i = 0; i < G; i++) { const a = t * (.16 + i * .012) * (i % 2 ? 1 : -1) + i * 1.9, r = 42 + i * 9, cx = -110 + i * 46; D.position.set(cx + cos(a) * r, 74 + i * 4 + sin(t * .6 + i) * 3, 62 + sin(a) * r * .55); D.rotation.set(0, Math.atan2(-sin(a), cos(a) * .55) + (i % 2 ? 0 : PI), 0); const al = sin(t * 5 + i * 2) * (sin(t * .5 + i) > -.2 ? .55 : .08) + .12; for (let k = 0; k < 3; k++) { E.scale.setScalar(.8); E.rotation.z = k === 0 ? 0 : k === 1 ? al : -al; D.updateMatrixWorld(true); gav[k].setMatrixAt(i, E.matrixWorld); } } for (const m of gav) m.instanceMatrix.needsUpdate = true;
  };
  animar(0, 0, 0);
  const alto = [65, 68, 67, 66, 71], focos: Foco[] = AMARRES.map((x, i) => ({ o: [x, alto[i], 88] as P3, pie: [x + 17, 57] as [number, number], vista: 122, giro: 0, caida: .6, sube: .13 }));
  return {
    obra: o, halos, sueltos, animar, focos,
    zonas: [[-114, -20, 98, 82], [-166, -33, 24, 38], [-21, -16, 80, 66], [40, 8, 34, 22], [125, -24, 82, 66], [-114, 60, 192, 30], [114, 60, 192, 30], [0, 60, 50, 50]],
    caminos: [{ p: [[-192, 34], [-120, 36], [0, 34], [120, 36], [192, 34]], w: 17 }, { p: [[0, 80], [0, 34]], w: 15 }, { p: [[-114, -4], [-114, 36]], w: 34 }, { p: [[125, 8], [125, 48]], w: 38 }, { p: [[-143, 36], [-143, 50]], w: 12 }, { p: [[-88, 36], [-88, 50]], w: 12 }, { p: [[67, 36], [67, 50]], w: 12 }],
    farolas: [[-166, 50.5], [-104, 50.5], [-76, 50.5], [-24, 46], [24, 46], [80, 50.5], [138, 50.5], [188, 50.5], [-62, 24], [70, 24]],
    arboles: [['roble', 34, -20, 1.35], ['roble', 52, -12, 1.1], ['pino', 44, -36, 1.2], ['palmera', -190, 20, 1.15], ['palmera', -199, 8, .95], ['palmera', 190, 18, 1.1], ['palmera', 201, 4, 1], ['cipres', 78, -30, 1.1], ['cipres', 78, -44, 1.2], ['pino', 180, -30, 1.2], ['pino', 188, -44, 1], ['roble', 62, -38, 1.1], ['pino', -186, -28, 1.2], ['pino', -196, -14, 1]],
    siembra: { tipos: ['pino', 'cipres', 'arbusto', 'roca', 'palmera', 'roble'], n: 30 },
    paseos: [[[-180, 31], [-20, 30]], [[20, 30], [180, 31]], [[-150, 39], [150, 39]]],
  };
}
