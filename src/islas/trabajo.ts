// Isla Work: la torre morada de Accenture con el submarino S-81 amarrado delante, la oficina de BCG abierta en sección
// (moqueta verde, planta por planta) y el invernadero de Laborai, donde una máquina ordena montones de papeles.
import * as THREE from 'three';
import { M, Obra, type Op } from '../motor/obra';
import { matMundo } from '../motor/materiales';
import { ponerGente, type Figurante } from '../mundo/gente';
import { azar } from '../mundo/mapa';
import type { IslaHecha } from './tipos';

type P3 = [number, number, number];
const TRAJES = ['#28305e', '#eef2ff', '#4a5a86', '#8fa3cf', '#1f2338', '#c9d6f5', '#0e7a50'];
const HOJAS = ['#2f9e57', '#46b866', '#238049', '#6fcf6a'];

/* ============================ PIEZAS COMUNES ============================ */

/** Todo lo que se dibuje dentro y no tenga luz propia luce de noche como interior. */
function conLuz(o: Obra, luz: number, fn: () => void) {
  const i = o.dat.length; fn();
  for (let k = i + 1; k < o.dat.length; k += 3) if (o.dat[k] === 0 && o.dat[k - 1] !== M.vidrio) o.dat[k] = luz;
}
const traje = (x: number, z: number) => TRAJES[Math.floor(azar(Math.round(x * 3), Math.round(z * 5)) * TRAJES.length)];
/** Gente de interior: un poco más menuda, para que quepa holgada bajo cada techo. */
const oficinista = (o: Obra, p: Figurante, escala = .84) => { const { x, y, z, rot, ...q } = p; o.en(x, y, z, rot ?? 0, () => ponerGente(o, { ropa: traje(x + y, z), pelo: PELOS[Math.floor(azar(Math.round(x * 7 + y), Math.round(z * 5)) * 5)], ...q, x: 0, y: 0, z: 0 }), escala); };
const PELOS = ['#3a2418', '#8a5526', '#d9ae52', '#22202e', '#b5532c'];
/** Brillos en diagonal sobre un cristal que mira al sur. */
const reflejo = (o: Obra, x: number, y: number, z: number, h: number, w = 2.4) => { for (const [d, g] of [[0, w], [w + 1.4, w * .4]]) o.cristal.cara([[x + d, y, z], [x + d + g, y, z], [x + d + g + h * .5, y + h, z], [x + d + h * .5, y + h, z]], '#ffffff'); };

/** Cable que cuelga entre dos puntos. `cada` recibe cada punto intermedio (para banderines o bombillas). */
function cable(o: Obra, a: P3, b: P3, comba: number, g: number, color: string, n = 7, cada?: (p: P3, i: number) => void) {
  const p = (t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - comba * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  for (let i = 0; i < n; i++) { o.barra(p(i / n), p((i + 1) / n), g, color); if (cada && i) cada(p(i / n), i); }
}
/** Maceta con planta. Arriba de los edificios no usa M.hoja: el vaivén crece con la altura y se saldría del tiesto. */
function planta(o: Obra, x: number, y: number, z: number, h: number, t: 'bola' | 'palma' | 'alta' = 'bola', tiesto = '#f7f3e8') {
  const mat = y > 9 ? M.liso : M.hoja, r = azar(Math.round(x * 5 + y), Math.round(z * 5)), c = (i: number) => HOJAS[Math.floor(r * 9 + i) % 4];
  o.cil(x, y, z, 1.3, 2.4, tiesto, { n: 6, r2: 1.7 }); o.cil(x, y + 2.3, z, 1.4, .3, '#5b3b1c', { n: 6 });
  if (t === 'palma') {
    o.barra([x, y + 2, z], [x + .4, y + h * .6, z], .6, '#7a5a34');
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + r * 6, d = h * .42; o.barra([x + .4, y + h * .6, z], [x + Math.cos(a) * d * .6, y + h * .95, z + Math.sin(a) * d * .6], 1, c(i), { mat }); o.barra([x + Math.cos(a) * d * .6, y + h * .95, z + Math.sin(a) * d * .6], [x + Math.cos(a) * d * 1.1, y + h * .66, z + Math.sin(a) * d * 1.1], 1.1, c(i + 1), { mat }); }
  } else if (t === 'alta') { for (let i = 0; i < 3; i++) o.bola(x + (i % 2 - .5) * .9, y + 3.6 + i * h * .24, z, h * .2 * (1.25 - i * .2), c(i), { mat, n: 6 }); }
  else { o.bola(x, y + 2.4 + h * .3, z, h * .34, c(0), { mat, n: 6 }); o.bola(x + h * .16, y + 2.4 + h * .5, z - h * .08, h * .22, c(1), { mat, n: 6 }); }
}
/** Jardinera corrida con matas. */
function jardinera(o: Obra, x: number, y: number, z: number, w: number, d: number, color = '#f2ead8', flor?: string) {
  const mat = y > 9 ? M.liso : M.hoja; o.caja(x, y, z, w, 2.6, d, color); o.caja(x, y + 2.6, z, w - .8, .3, d - .8, '#5b3b1c');
  const a = w >= d, L = a ? w : d, n = Math.max(1, Math.round(L / 3.2));
  for (let i = 0; i < n; i++) { const u = (i + .5) / n * L - L / 2, r = azar(Math.round(x * 3) + i * 7, Math.round(z * 3 + y)), px = x + (a ? u : 0), pz = z + (a ? 0 : u); o.bola(px, y + 3.4 + r * .8, pz, 1.7 + r * .5, HOJAS[Math.floor(r * 40) % 4], { mat, n: 6, ey: .9 + r * .5 }); if (flor) for (let k = 0; k < 2; k++) o.caja(px + (k - .5) * 1.6, y + 4.8 + r, pz + (k - .4) * 1.2, .9, .9, .9, flor); }
}
function banco(o: Obra, x: number, z: number, rot = 0, y = 0) {
  o.en(x, y, z, rot, () => { for (const s of [-4.4, 4.4]) { o.caja(s, 0, 0, .9, 3, 3.2, '#3b4058'); o.caja(s, 3, -1.6, .9, 3.4, .7, '#3b4058'); } for (const q of [-1, .2, 1.4]) o.caja(0, 3, q, 11, .6, 1, '#c98d4e'); for (const q of [4.4, 5.8]) o.caja(0, q, -1.3, 11, .9, .5, '#c98d4e'); });
}
function bici(o: Obra, x: number, z: number, rot: number, c: string, y = 0) {
  o.en(x, y, z, rot, () => {
    for (const s of [-2.9, 2.9]) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, b = (i + 1) / 8 * 6.283; o.barra([s + Math.cos(a) * 2, 2.1 + Math.sin(a) * 2, 0], [s + Math.cos(b) * 2, 2.1 + Math.sin(b) * 2, 0], .45, '#20242f'); }
    o.barra([-2.9, 2.1, 0], [-1.1, 4.9, 0], .5, c); o.barra([-1.1, 4.9, 0], [2, 4.9, 0], .5, c); o.barra([2, 5, 0], [0, 2, 0], .5, c); o.barra([-1.2, 5.4, 0], [0, 2, 0], .5, c); o.barra([-2.9, 2.1, 0], [0, 2, 0], .4, c); o.barra([2.9, 2.1, 0], [1.9, 6.2, 0], .5, c);
    o.caja(-1.3, 5.3, 0, 1.9, .5, 1, '#20242f'); o.caja(1.9, 6.1, 0, .5, .5, 3.2, '#20242f'); o.caja(3.4, 4.9, 0, 1.6, 1.4, 1.8, '#c98d4e');
  });
}
function aparcabicis(o: Obra, x: number, z: number, n: number, colores: string[]) {
  o.caja(x, 0, z, n * 3.4 + 3, .3, 10, '#aab2c8', { mat: M.losa });
  for (let i = 0; i < n; i++) { const u = x + (i - (n - 1) / 2) * 3.4; o.caja(u - 1.1, .3, z + 2.6, .4, 3.4, .4, '#7b84a0'); o.caja(u - 1.1, .3, z - 1, .4, 3.4, .4, '#7b84a0'); o.caja(u - 1.1, 3.5, z + .8, .4, .4, 4, '#7b84a0'); if (colores[i]) bici(o, u, z + .8, Math.PI / 2 + (i % 2 ? .06 : -.05), colores[i], .3); }
}
/** Rejilla de máquina de clima con ventilador. */
function clima(o: Obra, x: number, y: number, z: number, w: number, h: number, d: number, n = 1) {
  o.caja(x, y, z, w + 1, .8, d + 1, '#8d95ab'); o.caja(x, y + .8, z, w, h, d, '#d5dbe8', { mat: M.chapa }); o.caja(x, y + 1.6, z + d / 2 + .1, w - 1.4, h - 1.8, .3, '#5d667f', { mat: M.chapa });
  for (let i = 0; i < n; i++) { const u = x + (i - (n - 1) / 2) * w / n, r = Math.min(w / n, d) * .38; o.cil(u, y + h + .8, z, r, .9, '#aeb7ca', { n: 8 }); o.cil(u, y + h + 1.7, z, r * .8, .15, '#39415a', { n: 8 }); o.caja(u, y + h + 1.85, z, r * 1.5, .2, .5, '#c3cad9', { rot: .5 + i }); o.caja(u, y + h + 1.85, z, .5, .2, r * 1.5, '#c3cad9', { rot: .5 + i }); }
}

/* ============================ MUEBLES DE OFICINA ============================ */

const silla = (o: Obra, x: number, y: number, z: number, rot = 0, c = '#2b3352') => o.en(x, y, z, rot, () => { o.caja(0, 2.5, 0, 3.6, .8, 3.4, c); o.caja(0, 3.6, -1.9, 3.4, 4.2, .6, c); o.caja(0, .4, 0, .7, 2.1, .7, '#aab2c8'); o.caja(0, .01, 0, 3, .5, .8, '#aab2c8'); o.caja(0, .01, 0, .8, .5, 3, '#aab2c8'); });
/** Pantalla que mira a +z, con una gráfica o líneas de código. */
function monitor(o: Obra, x: number, y: number, z: number, rot: number, k: number, w = 4.6) {
  const fondo = ['#123a5c', '#0f4a3a', '#e9f3ff', '#1c2350'][k % 4], c = ['#6fd3ff', '#5ff0a8', '#1f9d6b', '#ffd23f'][k % 4], h = w * .62;
  o.en(x, y, z, rot, () => {
    o.caja(0, .01, -.2, 1.8, .25, 1.2, '#9aa3ba'); o.caja(0, .2, -.4, .5, 1.4, .4, '#9aa3ba'); o.caja(0, 1.2, -.1, w, h, .5, '#20263a'); o.caja(0, 1.45, .2, w - .5, h - .5, .15, fondo, { luz: -.42 });
    if (k % 2) for (let i = 0; i < 4; i++) o.caja(-w * .3 + i * w * .2, 1.6, .33, w * .12, .4 + ((i * 7 + k) % 5) * .32, .1, c, { luz: -.6 });
    else for (let i = 0; i < 3; i++) o.caja(-w * .08 - (i % 2) * .3, 1.75 + i * .75, .33, w * (.62 - ((i + k) % 3) * .14), .32, .1, c, { luz: -.6 });
  });
}
/** Bancada doble: n puestos por lado; se sienta gente en los que toca. */
function bancada(o: Obra, x: number, y: number, z: number, n: number, rot = 0, semilla = 1, lleno = .7) {
  o.en(x, y, z, rot, () => {
    const W = n * 8.6; o.caja(0, 4.3, 0, W, .7, 9.6, '#fbf7ee'); o.caja(0, 5, 0, W - 1, 1.5, .3, '#2f9e74');
    for (const s of [-W / 2 + 1, W / 2 - 1]) { for (const d of [-3.8, 3.8]) o.caja(s, 0, d, .7, 4.3, .7, '#c3cad9'); o.caja(s, 0, 0, .7, .5, 8.3, '#c3cad9'); o.caja(s, .5, 0, 2.6, 3.4, 2.6, '#e8eef8'); }
    for (let i = 0; i < n; i++) for (const s of [1, -1]) {
      const u = (i - (n - 1) / 2) * 8.6, r = azar(semilla * 13 + i * 7 + (s > 0 ? 3 : 0), semilla), k = Math.floor(r * 97), ry = s > 0 ? 0 : Math.PI;
      monitor(o, u - (k % 3 ? 1.2 : 0), 5, s * 1.3, ry, k); if (k % 3) monitor(o, u + 2.9, 5, s * 1.5, ry - .35 * s, k + 1, 3.2);
      o.caja(u, 5, s * 3.5, 3, .25, 1.1, '#dfe5f2'); if (k % 2) o.caja(u + 2.8, 5, s * 3.4, .9, 1.1, .9, ['#e0536b', '#1f9d6b', '#ffd23f'][k % 3]); if (k % 4 === 1) o.caja(u - 3, 5, s * 3.3, 1.8, .4, 2.3, '#fff');
      const fuera = r > lleno; silla(o, u + (fuera ? 1 : 0), 0, s * 7.2, fuera ? .7 + r * 3 : s > 0 ? Math.PI : 0, k % 5 ? '#2b3352' : '#0e7a50');
      if (!fuera) oficinista(o, { x: u, y: 0, z: s * 7, rot: s > 0 ? Math.PI : 0, sentado: true, ropa: TRAJES[k % 7] });
    }
  });
}
function sofa(o: Obra, x: number, y: number, z: number, rot: number, w: number, c: string) {
  o.en(x, y, z, rot, () => { o.caja(0, .8, 0, w, 2.4, 5, c); o.caja(0, 3.2, -2, w, 3, 1.3, c); for (const s of [-1, 1]) o.caja(s * (w / 2 - .6), 3.2, .2, 1.2, 1.5, 4.6, c); const n = Math.max(1, Math.round(w / 5)); for (let i = 0; i < n; i++) { o.caja((i - (n - 1) / 2) * (w - 3) / n, 3.2, .5, (w - 3) / n - .4, .5, 3.4, '#f2ead8'); } o.caja(-w / 2 + 2.4, 3.7, -.6, 1.8, 1.8, .8, '#ffd23f'); });
}
/** Cuadro enmarcado como los de la entrada de la oficina: marco negro, paspartú blanco y una mancha oscura. */
function cuadro(o: Obra, x: number, y: number, z: number, w: number, h: number, k: number, rot = 0) {
  o.en(x, y, z, rot, () => { o.caja(0, 0, 0, w, h, .5, '#181a22'); o.caja(0, .5, .3, w - 1, h - 1, .3, '#fffdf6'); if (k % 3 === 0) { o.caja(0, h * .28, .5, w - 2.4, h * .2, .25, '#1d2130'); o.caja(0, h * .54, .5, w - 2.4, h * .16, .25, '#1d2130'); } else if (k % 3 === 1) { o.caja(-w * .1, h * .25, .5, w * .3, h * .5, .25, '#0e7a50'); o.caja(w * .16, h * .25, .5, w * .16, h * .3, .25, '#ffb703'); } else { o.caja(0, h * .25, .5, w - 2.4, h * .22, .25, '#3d6be0'); o.caja(w * .12, h * .5, .5, w * .22, h * .22, .25, '#ff7a59'); } });
}
/** Puerta blanca de dos hojas con cristal azulado. */
function puerta(o: Obra, x: number, y: number, z: number, h = 12, rot = 0) {
  o.en(x, y, z, rot, () => { o.caja(0, 0, 0, 10, h + 1, .7, '#fffdf6'); for (const s of [-1, 1]) { o.caja(s * 2.1, .4, .4, 3.8, h - .8, .4, '#efe9da'); o.caja(s * 2.1, 2, .6, 2.3, h - 3.6, .35, '#4f8fe0', { luz: 1.5 }); o.caja(s * .5, h * .44, .9, .35, 1.4, .5, '#c9a24a'); } });
}
/** Lámpara lineal que cuelga del techo. */
function lampara(o: Obra, x: number, techo: number, z: number, w: number, baja = 2.6) { o.caja(x, techo - baja, z, w, .5, .9, '#ffe2a8', { luz: -.75 }); for (const s of [-.38, .38]) o.caja(x + w * s, techo - baja + .5, z, .2, baja - .5, .2, '#6b7284'); }
function estanteria(o: Obra, x: number, y: number, z: number, w: number, h: number, k = 0, madera = '#b07a42') {
  o.caja(x, y, z, w, h, .6, '#8a5a2c'); const n = Math.round(h / 3);
  for (let i = 0; i <= n; i++) o.caja(x, y + i * (h - .4) / n, z + 1.2, w, .4, 2.4, madera); for (const s of [-1, 1]) o.caja(x + s * w / 2, y, z + 1.2, .5, h, 2.5, madera);
  for (let i = 0; i < n; i++) for (let u = -w / 2 + .8, j = 0; u < w / 2 - 1.2; j++) { const r = azar(k + i * 17 + j * 5, Math.round(x) + j), a = .6 + r * .7; if (r < .16) { u += 1.6; continue; } o.caja(x + u + a / 2, y + i * (h - .4) / n + .4, z + 1.2, a, 1.3 + r * .9, 1.6, ['#1f9d6b', '#e0536b', '#f2ead8', '#3d6be0', '#ffb703', '#5b3fa0', '#0a4f38'][Math.floor(r * 70) % 7]); u += a + .12; }
}

/* ============================ 1 · ACCENTURE ============================ */

const MOR = { cristal: '#7b3fe4', claro: '#b78bff', oscuro: '#3a1f73', noche: '#24124d', neon: '#c77dff', blanco: '#f3ecff' };
function torre(o: Obra) {
  const X = -98, Z = -28;
  // plaza
  o.caja(X, 0, 5, 66, .5, 26, '#d9d2ee', { mat: M.losa }); o.caja(X, 0, -28, 58, .9, 50, '#c5bbe3', { mat: M.losa });
  for (const s of [-1, 1]) o.caja(X + s * 14, .5, 5, .8, .15, 25, MOR.neon, { luz: -.35 });
  // vestíbulo: fachada sur y laterales de cristal, con lo de dentro a la vista
  const ax = 48, az = 42, h0 = 18, sur = Z + az / 2;
  conLuz(o, 1.55, () => {
    o.caja(X, .9, Z + 6, ax - 1, .3, az - 13, '#efe9ff', { mat: M.losa });
    o.caja(X, 1, Z - 6, ax - 1, h0 - 1, 1, '#f3ecff'); o.caja(X, 1.2, Z - 5.3, 40, h0 - 3, .5, '#6a34cf');        // pared morada
    for (let i = 0; i < 9; i++) o.caja(X - 11.5 + i * 2.9, 3 + (i * 5 % 4), Z - 4.9, .8, 9 - (i * 3 % 5), .4, i % 3 ? MOR.claro : MOR.neon, { luz: -.55 });
    o.caja(X, 1.2, Z + 3, 16, 4.4, 3, '#fff'); o.caja(X, 5.6, Z + 3, 17, .6, 3.8, MOR.oscuro); o.caja(X, 2.2, Z + 4.6, 14, .6, .3, MOR.neon, { luz: -.8 });   // mostrador
    for (const u of [-4, 4]) oficinista(o, { x: X + u, y: 1.2, z: Z + .2, ropa: MOR.oscuro }); monitor(o, X, 6.2, Z + 2.6, Math.PI, 1);
    for (let i = 0; i < 4; i++) { o.caja(X + 13 + i * 2.7, 1.2, Z + 9, .7, 4, 4, '#cfc4ee'); o.caja(X + 13 + i * 2.7, 5.2, Z + 9, .5, .4, 3.4, '#5ff0a8', { luz: -.7 }); }   // tornos
    oficinista(o, { x: X + 17, y: 1.2, z: Z + 13, rot: Math.PI }); oficinista(o, { x: X - 6, y: 1.2, z: Z + 12, rot: .7 }); oficinista(o, { x: X - 9.5, y: 1.2, z: Z + 13.5, rot: 2.2 });
    sofa(o, X - 18, 1.2, Z + 8, .3, 9, MOR.cristal); o.cil(X - 14, 1.2, Z + 14, 2, 2.4, '#fff', { n: 8 }); planta(o, X - 21.5, 1.2, Z + 16, 9, 'palma'); planta(o, X + 21.5, 1.2, Z + 3, 9, 'alta');
    for (const u of [-14, 0, 14]) lampara(o, X + u, h0 - 1, Z + 11, 9, 2);
  });
  o.caja(X, 0, Z - 14, ax, h0, 14, MOR.oscuro, { mat: M.losa });
  o.cristal.caja(X, 1, sur, ax, h0 - 2, .3, '#5a35a8'); for (const s of [-1, 1]) o.cristal.caja(X + s * ax / 2, 1, Z + 7, .3, h0 - 2, az - 14, '#5a35a8');
  for (let i = 0; i <= 8; i++) if (i !== 4) o.caja(X - ax / 2 + i * 6, .9, sur, i % 4 ? .6 : 1.6, h0 - 1, i % 4 ? .8 : 1.6, i % 4 ? MOR.claro : MOR.blanco);
  for (const s of [-1, 1]) for (let i = 1; i < 5; i++) o.caja(X + s * ax / 2, .9, sur - i * 6, .8, h0 - 1, .7, MOR.claro);
  o.cil(X, 13, sur + .4, 5.4, 1.4, MOR.oscuro, { n: 10 }); o.cil(X, .9, sur + .4, 5.4, .3, MOR.oscuro, { n: 10 }); for (const a of [.5, 2.07]) o.caja(X, 1.2, sur + .4, 9.4, 11.8, .3, MOR.claro, { rot: a, luz: 1.3 }); o.cristal.cil(X, 1.2, sur + .4, 5, 11.8, '#5a35a8', { n: 10 }); for (let i = 0; i < 4; i++) { const a = .3 + i * .84; o.caja(X + Math.cos(a) * 4.9, .9, sur + .4 + Math.sin(a) * 4.9, .6, 13, .6, MOR.oscuro); }   // puerta giratoria
  // forjado del podio y rótulo
  o.caja(X, h0 - 1, Z, ax + 3, 2.4, az + 3, MOR.blanco); o.caja(X, h0 - .6, Z, ax + 3.6, .7, az + 3.6, MOR.neon, { luz: -.6 });
  o.caja(X, h0 + 1.4, sur + 1, ax, .6, 1.4, MOR.oscuro); o.texto('ACCENTURE', X, h0 + 2, sur + 1, 1.27, '#ffffff', { luz: -.9, grosor: 1.2 }); for (const s of [-1, 0, 1]) o.barra([X + s * 20, h0 + 7, sur + .2], [X + s * 20, h0 + 1.4, sur - 4], .4, MOR.oscuro);
  jardinera(o, X - 22, h0 + 1.4, Z + 4, 2.6, 28, MOR.blanco); jardinera(o, X + 22, h0 + 1.4, Z + 6, 2.6, 22, MOR.blanco);
  // cuerpos de cristal con aletas; las juntas caen en la rejilla de la textura (5 × 7,5)
  const cuerpo = (w: number, d: number, y: number, h: number, c: string, dx = 0) => {
    const cx = X + dx; o.caja(cx, y, Z, w, h, d, c, { mat: M.vidrio, fase: .37 });
    for (let x = Math.ceil((cx - w / 2) / 5) * 5; x <= cx + w / 2; x += 5) for (const s of [1, -1]) o.caja(x, y, Z + s * (d / 2 + .5), .6, h + (s > 0 ? 1.4 : 0), 1.3, MOR.claro);
    for (let z = Math.ceil((Z - d / 2) / 5) * 5; z <= Z + d / 2; z += 5) for (const s of [1, -1]) o.caja(cx + s * (w / 2 + .5), y, z, 1.3, h + 1.4, .6, MOR.claro);
    for (let v = 21; v < y + h - 3; v += 15) if (v > y + 2) o.caja(cx, v - .5, Z, w + 1.4, 1, d + 1.4, MOR.oscuro);
    for (const s of [-1, 1]) { o.caja(cx + s * (w / 2 + .3), y, Z + d / 2 + .3, 1.6, h + 1.4, 1.6, MOR.blanco); o.caja(cx + s * (w / 2 + .3), y + 1, Z + d / 2 + 1.2, .6, h - 1, .4, MOR.neon, { luz: -.8 }); }
  };
  cuerpo(40, 36, 19.4, 40.6, MOR.cristal);
  // mirador: tres salas de cristal voladas, con gente trabajando
  const fz = Z + 18, bz = fz + 3.4;
  for (let i = 0; i < 3; i++) {
    const y = 28.4 + i * 10.5; o.caja(X, y - .9, bz, 21, 1.4, 6.8, MOR.blanco); o.caja(X, y - .5, bz + 3.6, 19, .5, .3, MOR.neon, { luz: -.8 });
    conLuz(o, 1.75, () => {
      o.caja(X, y + .5, fz + .9, 19.4, 9, .4, '#efe3ff'); o.caja(X, y + .5, bz, 19.6, .2, 6, ['#caa06a', '#4b2a91', '#caa06a'][i], { mat: M.tabla });
      if (i === 0) { o.caja(X - 2, y + 4, bz - .6, 10, .5, 3, '#fff'); for (const u of [-4, 4]) o.caja(X - 2 + u, y + .5, bz - .6, .5, 3.5, 2.4, MOR.oscuro); monitor(o, X - 4, y + 4.5, bz - .8, .2, 1, 3.4); monitor(o, X, y + 4.5, bz - .8, -.2, 2, 3.4); oficinista(o, { x: X + 5.4, y: y + .5, z: bz, rot: -1.3 }, .7); planta(o, X - 8, y + .6, bz, 5, 'alta', MOR.cristal); }
      if (i === 1) { o.caja(X, y + 3, fz + 1.4, 9, 5, .4, '#1a1038'); for (let k = 0; k < 5; k++) o.caja(X - 3 + k * 1.5, y + 3.6, fz + 1.7, .9, 1 + ((k * 3) % 4) * .8, .2, MOR.neon, { luz: -.8 }); oficinista(o, { x: X - 6.4, y: y + .5, z: bz, rot: 1 }, .7); oficinista(o, { x: X + 6.6, y: y + .5, z: bz + .6, rot: -2 }, .7); oficinista(o, { x: X + 3.4, y: y + .5, z: bz + 1.4, rot: 3 }, .7); }
      if (i === 2) { sofa(o, X - 3, y + .5, bz - .6, 0, 8, MOR.cristal); oficinista(o, { x: X - 3.6, y: y + .5, z: bz - .2, sentado: true }, .7); o.cil(X + 4.4, y + .5, bz, 1.4, 2.6, '#fff', { n: 7 }); planta(o, X + 8, y + .6, bz, 6, 'palma', MOR.oscuro); }
    });
    o.cristal.caja(X, y + .5, bz + 3.2, 20, 9, .2, '#8f6bea'); reflejo(o, X - 8 + i * 5, y + .8, bz + 3.4, 8, 1.6); for (const u of [-10, -3.4, 3.4, 10]) o.caja(X + u, y + .5, bz + 3.2, .6, 9.2, .6, MOR.blanco); for (const u of [-10, 10]) o.cristal.caja(X + u, y + .5, bz, .2, 9, 6, '#8f6bea');
  }
  // jardín colgante a media torre
  o.caja(X, 60, Z, 43, 1.6, 39, MOR.blanco); o.caja(X, 60.5, Z, 43.6, .6, 39.6, MOR.neon, { luz: -.6 });
  conLuz(o, 1.6, () => {
    o.caja(X, 61.6, Z, 40, .3, 36, '#caa06a', { mat: M.tabla }); o.caja(X, 61.6, Z - 5, 26, 11.4, 14, '#e9ddff'); cuadro(o, X - 6, 64, Z + 2.3, 7, 5, 1); cuadro(o, X + 5, 64, Z + 2.3, 5, 5, 0);
    for (const u of [-17, -12.4, 12.8, 17]) planta(o, X + u, 61.8, Z + 12 - Math.abs(u) % 3, 8, u % 2 ? 'palma' : 'alta', MOR.cristal);
    sofa(o, X - 4, 61.8, Z + 7.6, 0, 9, '#8f5cf0'); oficinista(o, { x: X - 5.4, y: 61.8, z: Z + 8, sentado: true }); oficinista(o, { x: X + 5, y: 61.8, z: Z + 12, rot: -.8 }); oficinista(o, { x: X + 8.6, y: 61.8, z: Z + 11, rot: -1.6 }); lampara(o, X, 73, Z + 9, 16, 1.8);
  });
  for (const a of [-1, 1]) for (const b of [-1, 1]) o.caja(X + a * 18.5, 61.6, Z + b * 16.5, 2, 11.4, 2, MOR.blanco); for (const u of [-7, 7]) o.caja(X + u, 61.6, Z + 16.5, .9, 11.4, .9, MOR.claro);
  o.cristal.caja(X, 61.6, Z + 18.6, 41, 3.6, .3, '#8f6bea'); for (const s of [-1, 1]) o.cristal.caja(X + s * 20.6, 61.6, Z, .3, 3.6, 37, '#8f6bea'); o.caja(X, 65.1, Z + 18.6, 41.6, .5, .6, MOR.claro);
  for (let i = 0; i < 8; i++) o.bola(X - 19 + i * 5.4, 61.2 - (i % 3) * .8, Z + 19.6, 1.5 + (i % 2) * .5, HOJAS[i % 4], { n: 6, ey: 1.5 });
  o.caja(X, 73, Z, 41, 1.6, 37, MOR.blanco);
  cuerpo(34, 30, 74.6, 23.4, '#8a4df0'); o.caja(X, 98, Z, 36.4, 1.4, 32.4, MOR.blanco); for (const u of [-14, -7, 7, 14]) planta(o, X + u, 99.4, Z + 13.6, 5, 'bola', MOR.oscuro);
  cuerpo(26, 22, 99.4, 15.6, '#9a63ff');
  // núcleo de ascensores, con el nombre de arriba abajo
  const nx = -73.6; o.caja(nx, 0, Z - 2, 10, 121, 20, MOR.oscuro, { mat: M.losa }); o.caja(nx, 121, Z - 2, 11, 1.4, 21, MOR.claro); o.caja(nx - 4.4, 19, Z + 8.3, .6, 100, .4, MOR.neon, { luz: -.9 }); o.caja(nx + 4.4, 19, Z + 8.3, .6, 100, .4, MOR.neon, { luz: -.9 });
  o.girado(nx - 3.3, 84, Z + 8.5, 0, 0, -Math.PI / 2, () => o.texto('ACCENTURE', 0, 0, 0, 1.35, '#ffffff', { luz: -.95, grosor: .9 }));
  for (let y = 24; y < 116; y += 7.5) o.caja(nx + 5.1, y, Z - 2, .3, 3.4, 11, '#c9a6ff', { luz: .9 }); puerta(o, nx, 0, Z + 8.4, 12);
  // azotea: máquinas, antena, parabólica y la grúa de limpiar cristales
  const T = 115; o.caja(X, T, Z, 25, .5, 21, '#5a4a8a', { mat: M.losa }); clima(o, X - 6.5, T + .5, Z - 5, 9, 4.4, 6, 2); clima(o, X + 5, T + .5, Z - 5.4, 7, 5, 5); o.cil(X - 8, T + .5, Z + 4, 2.8, 6, '#cfc4ee', { n: 8 }); o.cil(X - 8, T + 6.5, Z + 4, 2.8, 1.4, MOR.claro, { n: 8, r2: 1 });
  o.caja(X + 1, T + .5, Z + 1, 5, 3, 5, MOR.oscuro); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) o.barra([X + 1 + a * 1.8, T + 3.5, Z + 1 + b * 1.8], [X + 1 + a * .4, T + 26, Z + 1 + b * .4], .5, '#f3ecff');
  for (let i = 0; i < 6; i++) { const w = 3.6 - i * .5, y = T + 5 + i * 3.6; o.caja(X + 1, y, Z + 1, w, .4, w, i % 2 ? '#e0536b' : '#f3ecff'); } o.caja(X + 1, T + 26, Z + 1, .6, 10, .6, '#f3ecff'); o.caja(X + 1, T + 36, Z + 1, 1.6, 1.6, 1.6, '#ff3b4e', { luz: -1 });
  o.barra([X + 8, T + .5, Z + 3], [X + 8, T + 5, Z + 3], .7, '#cfc4ee'); o.girado(X + 8, T + 5.6, Z + 3.4, .9, .5, 0, () => { o.cil(0, 0, 0, .6, 1.4, '#f3ecff', { n: 8, r2: 2.8 }); o.caja(0, 1.2, 0, .3, 2, .3, '#8d95ab'); });
  o.caja(X - 2, T + .5, Z + 8.6, 4, 2.6, 3, '#ffd23f'); for (const s of [-3, 3]) { o.barra([X - 2 + s * .4, T + 3, Z + 8.6], [X - 2 + s, T + 5.4, Z + 13.4], .6, '#ffd23f'); o.barra([X - 2 + s, T + 5.4, Z + 13.4], [X - 2 + s, 101, Z + 13.4], .22, '#dfe5f2'); }
  // mobiliario de la plaza
  for (const s of [-1, 1]) { jardinera(o, X + s * 22, .5, 1.5, 14, 4, MOR.blanco, MOR.neon); banco(o, X + s * 22, 8, 0, .5); }
}
/** Góndola de los limpiacristales, que sube y baja por el último cuerpo de la torre. */
function gondola() { const o = new Obra(); o.caja(0, 0, 0, 8, .6, 2.6, '#8d95ab'); for (const z of [-1.2, 1.2]) for (const y of [2.2, 4]) o.caja(0, y, z, 8, .4, .3, '#ffd23f'); for (const x of [-3.9, 3.9]) for (const z of [-1.2, 1.2]) o.caja(x, .6, z, .4, 3.8, .3, '#ffd23f'); oficinista(o, { x: -1.8, y: .6, z: 0, rot: Math.PI, ropa: '#ff8a3d', pelo: '#ffd23f' }, .68); oficinista(o, { x: 1.9, y: .6, z: 0, rot: 2.6, ropa: '#ff8a3d', pelo: '#ffd23f' }, .68); return o; }
/** Gemelo digital: un submarino de alambre que gira sobre su peana. */
function gemelo() {
  const o = new Obra(), R = (x: number) => x < -5 ? 2.6 * Math.max(.12, 1 - Math.pow((-5 - x) / 9, 1.6)) : x > 6 ? 2.6 * Math.sqrt(Math.max(.02, 1 - Math.pow((x - 6) / 7.2, 2.4))) : 2.6, l: Op = { luz: -.95 }, n = 6, xs = [-14, -11, -8, -5, -1, 3, 6.5, 10, 12.6];
  const p = (x: number, k: number): P3 => [x, Math.sin(k / n * 6.283) * R(x), Math.cos(k / n * 6.283) * R(x)];
  xs.forEach((x, i) => { for (let k = 0; k < n; k++) { o.barra(p(x, k), p(x, k + 1), .22, '#c77dff', l); if (i) o.barra(p(xs[i - 1], k), p(x, k), .22, '#8fd8ff', l); } });
  for (const z of [-.5, .5]) { o.barra([-1, 2.4, z], [-.6, 6, z], .25, '#ff9df5', l); o.barra([4, 2.4, z], [3.4, 6, z], .25, '#ff9df5', l); o.barra([-.6, 6, z], [3.4, 6, z], .25, '#ff9df5', l); } o.barra([1.4, 4.6, -3.4], [1.4, 4.6, 3.4], .5, '#ff9df5', l); o.barra([1, 6, 0], [1, 9, 0], .25, '#ff9df5', l); o.barra([2, 6, 0], [2, 8, 0], .25, '#ff9df5', l); o.barra([-12, 0, 0], [-13, 3, 0], .4, '#ff9df5', l);
  return o;
}

/* ============================ EL SUBMARINO S-81 ============================ */

function submarino(o: Obra) {
  const N = '#232a40', NC = '#38415d', NO = '#161b2b';
  o.en(-98, -9, 124, 0, () => {
    // casco: anillos alrededor del eje x, con la proa roma hacia el este y la popa afilada
    const R = (x: number) => x < -18 ? 7.8 * Math.max(.1, 1 - Math.pow((-18 - x) / 39, 1.9)) : x > 32 ? 7.8 * Math.pow(Math.max(0, 1 - Math.pow((x - 32) / 24, 2.5)), .5) : 7.8, eje = (x: number) => -.4 - Math.max(0, -26 - x) * .045;
    const xs = [-56, -52, -48, -43, -38, -32, -26, -18, -10, -2, 6, 14, 22, 30, 36, 41, 45, 48.5, 51.5, 53.6, 55, 55.9], n = 18, p = (x: number, k: number): P3 => { const a = k / n * 6.283185; return [x, eje(x) + Math.sin(a) * R(x), Math.cos(a) * R(x)]; };
    for (let i = 1; i < xs.length; i++) for (let k = 0; k < n; k++) { const m = (k + .5) / n * 360, c = m > 55 && m < 125 ? NC : m > 180 ? NO : N; if (m > 215 && m < 325) continue; o.cara([p(xs[i - 1], k), p(xs[i], k), p(xs[i], k + 1), p(xs[i - 1], k + 1)], c); }
    // juntas del revestimiento, cubierta antideslizante y marcas de calado
    for (const x of [-34, -14, 20, 38]) for (let k = 1; k < 8; k++) o.barra(p(x, k), p(x, k + 1), .28, NO);
    o.caja(3, 7.2, 0, 68, .35, 4.6, '#353d56'); for (const s of [-1, 1]) for (let x = -28; x < 36; x += 4) o.caja(x, 7.3, s * 2.7, 1.8, .3, .35, '#8b94ad');
    for (const x of [-40, 24, 44]) for (let i = 0; i < 4; i++) { const q = p(x, 1 + i * .8); o.caja(x, q[1] - .2, q[2], 1.1, .5, .5, '#eef2ff'); }
    o.caja(0, 0, 7.75, 84, .5, .4, '#5a2f3c');                                                              // línea de flotación
    // escotillas, bitas y cabrestante
    for (const x of [-12, 25]) { o.cil(x, 7.4, 0, 1.7, .7, '#4a536e', { n: 8 }); o.cil(x, 8.1, 0, 1.2, .2, '#0b0e18', { n: 8 }); } o.girado(22.6, 8, 0, 0, 0, .35, () => o.cil(0, 0, 0, .5, 3.4, '#4a536e', { n: 6 })); o.girado(22.4, 9.6, 0, 0, 0, Math.PI / 2, () => o.cil(0, 0, 0, 1.7, .5, '#4a536e', { n: 8 }));
    for (const x of [-30, -20, 33, 43]) for (const s of [-1, 1]) { const y = eje(x) + Math.sqrt(R(x) ** 2 - 9.6); o.caja(x, y - .4, s * 3.1, 2.4, .5, 1, '#4a536e'); for (const d of [-.7, .7]) o.cil(x + d, y, s * 3.1, .4, 1.3, '#aab2c8', { n: 5 }); }
    // timones de popa
    o.cara([[-54, -1, 0], [-45, 2, 0], [-48, 10, 0], [-54, 10, 0]], N, {}, true); o.caja(-51, 3, 0, 6, 7, .9, N); o.caja(-51, 9.6, 0, 5, .5, 1.1, '#e0536b'); for (const s of [-1, 1]) o.caja(-50, -.4, s * 5.4, 5.6, .8, 9, N);
    // vela
    const V: [number, number][] = [[11.5, 0], [9, 1.9], [4.5, 2.9], [-3.5, 2.8], [-7, 1.6], [-9, 0], [-7, -1.6], [-3.5, -2.8], [4.5, -2.9], [9, -1.9]], cx = 4, y0 = 6.4, y1 = 25, e = .88, vv = (i: number, t: number): P3 => { const q = V[i % V.length], k = 1 - (1 - e) * t; return [cx + q[0] * k, y0 + (y1 - y0) * t, q[1] * k]; };
    for (let i = 0; i < V.length; i++) { o.cara([vv(i + 1, 0), vv(i, 0), vv(i, 1), vv(i + 1, 1)], N); o.cara([vv(i + 1, .94), vv(i, .94), vv(i, 1), vv(i + 1, 1)].map(q => [cx + (q[0] - cx) * 1.012, q[1], q[2] * 1.05]) as P3[], '#4a536e'); }
    o.cara(V.map((_, i) => vv(V.length - i, 1)), NC); for (let i = 0; i < V.length; i++) { const q = V[i], b = V[(i + 1) % V.length]; o.barra([cx + q[0] * 1.16, 6.6, q[1] * 1.3], [cx + b[0] * 1.16, 6.6, b[1] * 1.3], .8, NC); }   // carena de la vela
    o.texto('S-81', cx + .4, 8.4, 2.95, .84, '#f3f6ff', { grosor: .5 }); o.caja(cx + 7, y1 - 4, 0, 5, 1.2, 4.1, '#9fd8ff', { luz: .9, fase: -1 });
    for (const s of [-1, 1]) { o.cara([[cx + .5, 20.6, s * 2.4], [cx + 6.5, 20.6, s * 2.4], [cx + 5, 20.6, s * 14], [cx + 1.5, 20.6, s * 14]], NC, {}, true); o.caja(cx + 3.4, 19.7, s * 8, 4.4, .9, 11.8, N); o.caja(cx + 3.3, 19.8, s * 14, 3.6, .9, .6, '#e0536b'); }   // timones de la vela
    for (let i = 0; i < 6; i++) o.caja(cx - 8.2, 8 + i * 2.6, 1.3, .4, .4, 1.4, '#8b94ad');
    // mástiles y periscopios, moteados
    const palos: [number, number, number][] = [[-3.6, .9, 12], [-1, 1, 17], [1.7, .7, 14], [4, .8, 10]]; palos.forEach(([x, r, h], j) => { o.cil(cx + x, y1, 0, r, h, '#7c86a3', { n: 6 }); for (let i = 0; i < h - 3; i += 2.4) o.caja(cx + x + (i % 2 ? .3 : -.3), y1 + 1.6 + i, r * .85, r, .9, .5, j % 2 ? '#dfe5f2' : '#39415a'); o.cil(cx + x, y1 + h, 0, r * 1.25, 1.8, '#20263a', { n: 6 }); }); o.caja(cx - 1, y1 + 19, 0, .3, 6, .3, '#dfe5f2');
    o.caja(cx - 5.4, y1, 0, .4, 9, .4, '#c3cad9');
    // empavesado: del mástil a proa y a popa
    const COL = ['#ffd23f', '#e0302f', '#3d6be0', '#ffffff', '#ff8a3d', '#1f9d6b'], gal = (a: P3, b: P3, n: number, co: number) => cable(o, a, b, co, .25, '#e6ecff', n, ([x, y, z], i) => { const c = COL[i % 6]; if (i % 3 === 0) o.cara([[x - 1.1, y, z], [x + 1.1, y, z], [x, y - 3.4, z]].reverse() as P3[], c, { mat: M.tela, fase: .35 }, true); else { o.caja(x, y - 2.5, z, 2.2, 2.5, .25, c); o.caja(x, y - 1.7, z, .9, .9, .4, COL[(i + 3) % 6]); } o.caja(x + 1.6, y - .3, z, .7, .7, .7, '#ffe2a0', { luz: -.9 }); });
    gal([cx + 2, y1 + 15, 0], [49, 5.4, 0], 19, 4); gal([cx - 4, y1 + 13, 0], [-44, 4.6, 0], 19, 4);
    // dotación
    for (const [x, r] of [[17.5, .3], [30, -.4], [33.4, 1.6], [-9, 0], [-13, .6], [-24, 2.8], [40, .2]]) oficinista(o, { x, y: 7.5, z: .4, rot: r, ropa: '#f7f9ff', pelo: '#f7f9ff', pantalon: x < 0 ? '#22264f' : '#f7f9ff' }, .58); oficinista(o, { x: cx + 5.4, y: y1 - 1.4, z: 0, ropa: '#22264f', pelo: '#f7f9ff' }, .58);
    // bandera de popa
    o.bandera(-36, 12, 0, 9, 6, '#e0302f', { mastil: 13, franjas: ['#e0302f', '#ffd23f', '#ffd23f', '#e0302f'] });
    // espuma pegada al casco
    for (let i = 0; i < 26; i++) { const x = -46 + i * 3.9, r = azar(i, 3); if (r > .45) for (const s of [1, -1]) o.caja(x, .12, s * (R(x) + .6 + r), 2 + r * 2, .1, .6, '#dff4ff'); }
  });
  // muelle de hormigón, rampa a tierra, pasarela y amarras
  const Y = -3; o.caja(-98, -14, 101, 100, 11 + 0, 15, '#b9b3c4', { mat: M.piedra }); o.caja(-98, Y, 101, 102, 1, 16.4, '#e2dccf', { mat: M.losa }); o.caja(-98, Y + 1, 108.4, 101, .25, 1, '#ffd23f');
  for (let x = -146; x <= -50; x += 8) o.cil(x, -11, 109.4, .9, 7.4, '#20242f', { n: 6 });
  o.girado(-98, Y + 1, 93.4, .125, 0, 0, () => { o.caja(0, -.8, -12.6, 13, 1, 26, '#d8a15c', { mat: M.tabla }); for (const s of [-1, 1]) { o.caja(s * 6.2, 3.6, -12.6, .5, .5, 26, '#fff'); for (let i = 0; i < 6; i++) o.caja(s * 6.2, .2, -1.5 - i * 4.6, .5, 3.6, .5, '#fff'); } });
  const norays = [-142, -124, -70, -54]; for (const x of norays) { o.cil(x, Y + 1, 106, 1.2, 2, '#2b3352', { n: 6 }); o.cil(x, Y + 3, 106, 1.8, .8, '#2b3352', { n: 6 }); }
  for (const [a, b] of [[-142, -128], [-124, -118], [-70, -65], [-54, -55], [-70, -55], [-124, -128]]) cable(o, [a, Y + 3.2, 106], [b, -2, 120.9], 1.6, .4, '#f2ead8', 6);
  // pasarela blanca con el nombre en el costado
  o.caja(-104, Y + 1, 112, 5, .7, 14, '#c3cad9', { mat: M.chapa }); for (const s of [-1, 1]) { o.caja(-104 + s * 2.6, Y + 1.6, 112, .4, 3.4, 14, '#fff'); } o.en(-107, Y + 2, 112, -Math.PI / 2, () => o.texto('S-81', 0, 0, 0, .5, '#20263a', { grosor: .3 }));
  // cajas, bobinas, garita y gente en el muelle
  for (const [x, z, w, c] of [[-134, 98, 5, '#c98d4e'], [-128.6, 98, 4, '#7b3fe4'], [-131, 101.6, 3.4, '#c98d4e'], [-64, 98, 5, '#7b3fe4']] as [number, number, number, string][]) { o.caja(x, Y + 1, z, w, w * .8, w, c, { mat: M.tabla }); o.caja(x, Y + 1 + w * .35, z, w + .2, .5, w + .2, '#fff'); } o.caja(-134, Y + 5, 98, 3.6, 3, 3.6, '#b07a42', { mat: M.tabla });
  for (const x of [-78, -73.6]) o.girado(x, Y + 3.2, 98, 0, 0, Math.PI / 2, () => { o.cil(0, -1.2, 0, 2.2, .4, '#c98d4e', { n: 8 }); o.cil(0, -.8, 0, 1.4, 1.8, '#ff8a3d', { n: 8 }); o.cil(0, 1, 0, 2.2, .4, '#c98d4e', { n: 8 }); });
  for (const [x, z, r, c] of [[-110, 104, .2, '#28305e'], [-88, 103, -.3, '#7b3fe4'], [-85, 104.6, -.8, '#eef2ff'], [-116, 102, .5, '#e0536b']] as [number, number, number, string][]) oficinista(o, { x, y: Y + 1, z, rot: r, ropa: c }, .72);
  oficinista(o, { x: -104, y: Y + 1.7, z: 112, rot: 0, ropa: '#28305e' }, .66);
}

/* ============================ 2 · BCG ============================ */

const V = { verde: '#12845a', oscuro: '#0b5a3f', moqueta: '#0f5c42', claro: '#35c58c', crema: '#f6f0e1', blanco: '#fffdf6', madera: '#d59a55', oro: '#ffd58a' };
const PISO = [0, 20, 35, 50, 65, 80, 95], FONDO = -31, FRENTE = -7;
function oficina(o: Obra) {
  // plaza y moqueta verde que sale a recibirte
  o.caja(0, 0, 6, 88, .5, 27, '#e6e0cf', { mat: M.losa }); o.caja(0, 0, -32, 86, .9, 54, '#cfc8b4', { mat: M.losa }); o.caja(0, .5, 5, 18, .4, 24, V.blanco); o.caja(0, .7, 5, 16, .4, 24, V.moqueta, { mat: M.moqueta });
  // cuerpo de atrás, macizo, con ventanas a los lados y al norte
  o.caja(0, 0, -44, 80, 95, 26, V.crema, { mat: M.piedra });
  for (let p = 0; p < 6; p++) { const y = PISO[p] + 3.5, h = PISO[p + 1] - PISO[p] - 6; for (const s of [-1, 1]) for (const z of [-51, -38]) { o.caja(s * 40.2, y - .6, z, .8, h + 1.2, 9.2, V.verde); o.caja(s * 40.5, y, z, .6, h, 8, '#3f8f86', { mat: M.vidrio }); } for (let i = 0; i < 6; i++) { o.caja(-32.5 + i * 13, y - .6, -57.2, 9.2, h + 1.2, .8, V.verde); o.caja(-32.5 + i * 13, y, -57.5, 8, h, .6, '#3f8f86', { mat: M.vidrio }); } }
  // forjados, con hueco para la escalera (oeste) y el ascensor (este)
  for (let p = 1; p <= 6; p++) {
    const y = PISO[p], g = 1.8, techo = p === 6, trozos: [number, number, number, number][] = techo ? [[-40, 29, FONDO, FRENTE], [29, 40, FONDO, -20], [29, 40, -10, FRENTE]] : [[-31, 29, FONDO, FRENTE], [-40, -31, -12, FRENTE], [29, 40, FONDO, -20], [29, 40, -10, FRENTE]];
    for (const [a, b, c, d] of trozos) o.caja((a + b) / 2, y - g, (c + d) / 2, b - a, g, d - c, '#efe7d4', { luz: 1.35 });
    for (const [w, d, x, z] of [[83, 2, 0, FRENTE + .4]] as [number, number, number, number][]) { o.caja(x, y - 1.5, z, w, 1.8, d, V.crema); o.caja(x, y - 1.7, z + .6, w - 2, .4, 1, V.oro, { luz: -.7 }); o.caja(x, y + .3, z, w + .6, .55, d + .6, V.verde); }
    for (const s of [-1, 1]) { o.caja(s * 40.6, y - 1.5, -32, 1.8, 1.8, 51, V.crema); o.caja(s * 40.6, y + .3, -32, 2.4, .55, 51.6, V.verde); }
  }
  // pilares, montantes y cristal
  for (const x of [-40, -13.5, 13.5, 40]) { o.caja(x, .9, FRENTE - .4, 2, 94, 2, V.verde); o.caja(x, .9, FRENTE + .7, .8, 94, .5, V.claro); }
  for (let p = 0; p < 6; p++) {
    const y = PISO[p] + (p ? 1 : .9), h = PISO[p + 1] - 2 - y; for (const x of [-31.2, -22.4, 22.4, 31.2, ...(p ? [-4.5, 4.5] : [])]) o.caja(x, y, FRENTE - .2, .55, h, .7, V.verde); if (p) o.caja(0, y + 2.8, FRENTE - .1, 79, .35, .5, V.claro);
    // el cristal va por franjas (abajo y arriba) y brillos: a hoja entera teñía todo el interior
    if (p) { o.cristal.caja(0, y, FRENTE - .2, 79, 2.8, .25, '#bfeedd'); o.cristal.caja(0, y + h - 1.6, FRENTE - .2, 79, 1.6, .25, '#bfeedd'); } else for (const s of [-1, 1]) { o.cristal.caja(s * 25.8, y, FRENTE - .2, 27, 3, .25, '#bfeedd'); o.cristal.caja(s * 25.8, y + h - 3, FRENTE - .2, 27, 3, .25, '#bfeedd'); }
    for (const s of [-1, 1]) { o.cristal.caja(s * 39.8, y, -19, .25, h, 23, '#5fae94'); for (const z of [-15, -23]) o.caja(s * 39.9, y, z, .7, h, .55, V.verde); o.caja(s * 39.9, y + 2.8, -19, .5, .35, 23, V.claro); o.caja(s * 39.6, y, FONDO + .6, 1.6, h, 1.4, V.verde); }
  }
  for (let p = 0; p < 6; p++) for (const [x, w] of [[-29 + p * 3 % 6, 2.6], [-8 + p * 7 % 9, 1.4], [15 + p * 5 % 8, 2.2]].filter(([x]) => p || Math.abs(x) > 12)) reflejo(o, x, PISO[p] + 1, FRENTE + .1, PISO[p + 1] - PISO[p] - 3, w);
  conLuz(o, 1.4, () => { for (const [p, a, b] of [[3, -30.6, -14.4], [5, 14.4, 30.6], [1, 14.4, 30.6]]) {                                 // balcones
    const y = PISO[p], w = b - a, x = (a + b) / 2; o.caja(x, y - 1.6, -3.2, w, 1.7, 6, V.verde); o.caja(x, y + .1, -3.2, w - .6, .4, 5.6, V.madera, { mat: M.tabla }); o.caja(x, y - 1.8, -.6, w, .3, .6, V.oro, { luz: -.8 }); o.cristal.caja(x, y + .5, -.4, w, 3.6, .2, '#5fae94'); o.caja(x, y + 4.1, -.4, w + .4, .5, .7, V.blanco);
    for (const u of [a, b]) { o.caja(u, y + .1, -.4, .6, 4, .6, V.verde); o.cristal.caja(u, y + .5, -3.4, .2, 3.6, 5.4, '#5fae94'); o.caja(u, y + 4.1, -3.2, .6, .5, 5.8, V.blanco); } planta(o, a + 2, y + .5, -3, 7, 'palma', V.blanco); planta(o, b - 2, y + .5, -2.6, 5, 'bola', V.blanco); oficinista(o, { x: x + 1, y: y + .5, z: -2.8, rot: .5 }); if (p === 3) oficinista(o, { x: x - 2.6, y: y + .5, z: -3, rot: 1.2, ropa: '#e0536b' });
    for (let i = 0; i < 5; i++) o.bola(a + 2 + i * (w - 4) / 4, y - 1.2 - (i % 3) * .7, 0, 1.2 + (i % 2) * .4, HOJAS[i % 4], { n: 6, ey: 1.4 });
  } });
  conLuz(o, 1.82, () => { for (let p = 0; p < 6; p++) planta0(o, p); });
  // marquesina de cristal: deja ver el vestíbulo
  for (const s of [-1, 1]) { o.caja(s * 12, .5, 4, 1.2, 16.4, 1.2, V.verde); o.barra([s * 12, 16.6, 4], [s * 12, 19, -6], .7, V.verde); } for (const z of [4.4, -5.6]) o.caja(0, 16.6 + (4.4 - z) * .22, z, 27, .7, .8, V.verde); o.cristal.cara([[-13, 17, 5], [13, 17, 5], [13, 19.2, -6], [-13, 19.2, -6]], '#5fae94'); o.caja(0, 16.9, 5, 27.6, 1, .7, V.verde); o.caja(0, 16.7, 5, 26, .3, .9, V.oro, { luz: -.9 });
  // puertas de la calle
  for (const s of [-1, 1]) { o.caja(s * 7, .9, FRENTE - .2, .7, 15.6, .8, V.verde); o.caja(s * 7.8, .9, FRENTE + .4, .5, 12.6, .5, V.claro); o.caja(s * 11.2, .9, FRENTE + .4, .5, 12.6, .5, V.claro); o.caja(s * 9.5, 1.2, FRENTE + .4, 3.4, .8, .4, V.claro); o.cristal.caja(s * 9.5, 1, FRENTE + .4, 3.4, 12.4, .2, '#5fae94'); o.caja(s * 8.4, 5, FRENTE + .8, .4, 3.4, .5, V.oro); } o.caja(0, 14.8, FRENTE - .2, 14, .8, .8, V.verde);
  // jardineras y mobiliario de la entrada
  for (const s of [-1, 1]) { jardinera(o, s * 27, .5, -2, 22, 4, V.blanco, '#ff9db5'); o.caja(s * 14, .5, 13, 4.4, 3, 4.4, V.verde); o.caja(s * 14, 3.5, 13, 3.6, .2, 3.6, '#5b3b1c'); for (let i = 0; i < 3; i++) o.cil(s * 14, 3.4 + i * 3.4, 13, 2.2 - i * .5, 4.4, HOJAS[i], { mat: M.hoja, n: 7, r2: .5 }); banco(o, s * 30, 9, 0, .5); }
  aparcabicis(o, 48.5, 6, 3, ['#e0536b', '#12845a', '#ffd23f']); ponerGente(o, { x: 21, y: .5, z: 14, rot: -.5, ropa: '#28305e' }); o.caja(23.6, .5, 14, 1.4, 2.6, 2.8, '#7a4a22');
  azotea(o);
}
/** Interior de una planta. Lo que importa va cerca de la fachada: la cámara mira desde arriba y el fondo no se ve. */
function planta0(o: Obra, p: number) {
  const y = PISO[p] + (p ? .5 : .9), H = PISO[p + 1] - PISO[p], T = PISO[p + 1] - 1.9, madera = p === 0 || p === 3;
  // suelo y pared del fondo con zócalo
  const S = (a: number, b: number, c: number, d: number, co: string, mat: number, g = .3) => o.caja((a + b) / 2, y - .3, (c + d) / 2, b - a, g, d - c, co, { mat });
  const co = madera ? V.madera : p === 5 ? '#134f3d' : V.moqueta, mt = madera ? M.tabla : M.moqueta; if (p) { S(-31, 29, FONDO, FRENTE - .7, co, mt); S(-39.4, -31, -12, FRENTE - .7, co, mt); S(29, 39.4, FONDO, -20, co, mt); S(29, 39.4, -10, FRENTE - .7, co, mt); } else S(-39.4, 39.4, FONDO, FRENTE + .4, co, mt);
  o.caja(0, y, FONDO + .4, 79, H - 2.4, .5, p % 2 ? '#fbf5e6' : '#f3ead6'); o.caja(0, y, FONDO + .8, 79, 1.3, .4, V.blanco); o.caja(0, T - 1.1, FONDO + .9, 76, .7, .7, V.oro, { luz: -.7 });
  for (const [x, w] of [[-14, 22], [14, 22]]) { o.caja(x, T - .5, -17, w, .6, 11, V.blanco); o.caja(x, T - .65, -17, w - 2, .3, 9, V.oro, { luz: -.65 }); }    // cajón de luz del techo
  // escalera
  if (p < 5) { const n = 12, L = 18.5; for (let i = 0; i < n; i++) { const yy = y + (H - .4) * i / n, z = -12 - (i + .5) * L / n; o.caja(-35.2, yy, z, 7, (H) / n * .55, L / n + .5, V.blanco); o.caja(-35.2, yy + H / n * .55, z, 6.4, .3, L / n + .2, V.madera); } for (const s of [-38.6, -31.8]) { o.barra([s, y + .4, -12], [s, y + H - .4, -30.5], .8, V.verde); o.barra([s, y + 4.6, -12], [s, y + H + 3.6, -30.5], .5, V.claro); for (let i = 0; i < 5; i++) o.caja(s, y + H * i / 5 + 1, -13 - i * 3.7, .35, 3.8, .35, V.claro); } oficinista(o, { x: -35.2, y: y + H * (.2 + (p % 3) * .2), z: -12 - L * (.22 + (p % 3) * .2), rot: p % 2 ? 0 : Math.PI }); }
  else { S(-39.4, -31, FONDO, -12, co, mt); planta(o, -36, y, -14, 9, 'palma'); estanteria(o, -35, y, -29.6, 8, 11, 60); }
  if (p && p < 5) { o.caja(-31.2, y + 3.4, -21.4, .4, .4, 18.4, V.claro); for (let i = 0; i < 5; i++) o.caja(-31.2, y, -13 - i * 4.2, .35, 3.4, .35, V.claro); }
  // rellano del ascensor
  o.caja(34, y, -21.2, 9, .3, 1.6, '#c9a24a'); puerta(o, 34, y, FONDO + 1, Math.min(11, H - 4)); planta(o, 27.4, y, -29, 7, 'alta', V.verde);

  if (p === 0) {
    // recepción: el paño blanco con el nombre, suspendido y con luz detrás, y la moqueta que llega hasta él
    o.caja(0, y, -17, 17, .35, 19, V.moqueta, { mat: M.moqueta }); o.caja(0, y + 1.4, -27, 29, 14, .5, V.oro, { luz: -.8 }); o.caja(0, y + 2, -26, 27, 12.6, 1.2, '#a3957c', { luz: 1.3 }); o.texto('BCG', 0, y + 2.8, -25.1, 1.3, '#ffffff', { grosor: .8, luz: -1 }); for (const s of [-9, 9]) o.caja(s, y + 14.6, -26, .7, 4, .7, '#9aa3ba');
    o.caja(19.6, y, -19, 10, 4.6, 3.2, V.blanco); o.caja(19.6, y + 4.6, -19, 11, .6, 4.2, V.madera, { mat: M.tabla }); o.caja(19.6, y + 1.2, -17.3, 9, .5, .3, V.oro, { luz: -.7 }); oficinista(o, { x: 18, y, z: -22.4, ropa: V.verde }); monitor(o, 21.4, y + 5.2, -19.4, Math.PI, 0); planta(o, 23.6, y + 5.2, -18.6, 2.6);
    sofa(o, -22, y, -22, 0, 13, '#1c7d58'); sofa(o, -29, y, -14, Math.PI / 2 - .1, 8, '#efe3c8'); o.caja(-21.6, y + 2, -14.6, 6, .6, 4, V.madera); for (const s of [-2.4, 2.4]) o.caja(-21.6 + s, y, -14.6, .5, 2, 3.4, '#39415a'); o.caja(-22.6, y + 2.6, -14.4, 2.2, .3, 1.6, '#e0536b'); o.caja(-20, y + 2.6, -15, 1, 1.2, 1, '#fff'); oficinista(o, { x: -24, y, z: -21.4, sentado: true, ropa: '#e0536b' });
    for (let i = 0; i < 3; i++) cuadro(o, -28 + i * 6.4, y + 6.4, FONDO + 1.1, 5.4, 4.6, 0); puerta(o, 20, y, FONDO + 1, 12); planta(o, -16.6, y, -10.4, 8, 'alta', V.verde); planta(o, 16.4, y, -10.4, 8, 'palma', V.verde);
    oficinista(o, { x: 11, y, z: -13, rot: Math.PI + .5 }); o.caja(13.2, y, -12, 1.2, 2.6, 2.4, '#7a4a22'); oficinista(o, { x: 25, y, z: -12.6, rot: .9 }); oficinista(o, { x: 27.6, y, z: -14.4, rot: -2 });
    for (const x of [-22, 22]) lampara(o, x, T, -14, 12, 3.4); for (const x of [-4, 0, 4]) { o.caja(x, T - 3.4 - Math.abs(x) * .3, -12, 1.4, 1.4, 1.4, V.oro, { luz: -1 }); o.caja(x, T - 2, -12, .2, 2, .2, '#6b7284'); }
  }
  if (p === 1) {
    // el equipo: bancadas y, al fondo, la herramienta que recogía miles de productos (una pared de casillas)
    bancada(o, -14, y, -16.4, 3, 0, 3, .62); bancada(o, 14.6, y, -16.4, 3, 0, 8, .62);
    o.caja(-9, y + 1.6, -28.6, 34, 10.4, .8, '#101a2c'); const C = ['#35c58c', '#ffd23f', '#ff7a59', '#6fd3ff', '#c77dff', '#eef2ff']; for (let i = 0; i < 17; i++) for (let j = 0; j < 5; j++) { const r = azar(i * 3 + 1, j * 7 + 2); o.caja(-25 + i * 2, y + 2.2 + j * 1.9, -28.1, 1.5, 1.4, .3, r > .82 ? '#22314e' : C[Math.floor(r * 60) % 6], { luz: r > .82 ? -.1 : -.5 }); }
    cuadro(o, 15, y + 4.4, FONDO + 1.1, 6, 5, 1); cuadro(o, 22, y + 4.4, FONDO + 1.1, 5, 5, 2); oficinista(o, { x: 9, y, z: -27, rot: -2.2 }); for (const x of [-14, 14.6]) lampara(o, x, T, -13, 20, 2);
  }
  if (p === 2) {
    // sala de reuniones acristalada: mesa larga y gráfico de barras
    o.caja(-13, y, -15.6, 30, .2, 17, '#e4dcc8', { mat: M.moqueta }); o.cil(-22, y, -16, 1.6, 4.4, '#39415a', { n: 6 }); o.cil(-4.6, y, -16, 1.6, 4.4, '#39415a', { n: 6 }); o.caja(-13.4, y + 4.4, -16, 25, .8, 6.4, V.madera, { mat: M.tabla });
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const x = -23 + i * 4.9; silla(o, x, y, -16 + s * 5.4, s > 0 ? Math.PI : 0, V.verde); const r = azar(i, s + 9); if (r > (s > 0 ? .6 : .15)) oficinista(o, { x, y, z: -16 + s * 5.2, sentado: true, rot: s > 0 ? Math.PI : 0, ropa: TRAJES[Math.floor(r * 50) % 7] }); o.caja(x, y + 5.2, -16 + s * 1.7, 2, .25, 1.5, r > .5 ? '#fff' : '#39415a'); if (r < .5) o.caja(x, y + 5.3, -16 + s * .9, 2, 1.4, .2, '#6fd3ff', { luz: -.4 }); }
    o.caja(-13.4, y + 5.2, -16, 1.6, .5, 1.6, '#20263a'); o.caja(-14, y + 2.4, -27.6, 22, 10, .6, '#aab2c8'); o.caja(-14, y + 2.9, -27.2, 21, 9, .5, '#ffffff', { luz: 1.8 }); [2.2, 3, 2.8, 4.2, 5, 6.6].forEach((h, i) => o.caja(-22 + i * 2.5, y + 3.8, -26.8, 1.7, h, .3, i === 5 ? V.claro : V.verde, { luz: -.35 })); o.caja(-15.6, y + 3.5, -26.8, 16, .3, .3, '#39415a'); for (let i = 0; i < 4; i++) o.caja(-6 + (i % 2) * .4, y + 9.6 - i * 1.5, -26.8, 3.6 - (i % 2) * .8, .5, .3, i ? '#9aa3ba' : '#39415a');
    oficinista(o, { x: -26.6, y, z: -24.6, rot: .8, ropa: '#eef2ff' }); o.cristal.caja(2.6, y, -18.6, .3, H - 3, 21, '#dff5ec'); o.caja(2.6, y + H - 3, -18.6, .7, .7, 21, V.verde); o.caja(2.6, y, -8.6, .7, H - 3, .7, V.verde); lampara(o, -13.4, T, -16, 22, 2.4);
    // al lado: mesa redonda, cabina de teléfono y rotafolio
    o.cil(12.6, y, -15, .9, 4.4, '#39415a', { n: 6 }); o.cil(12.6, y + 4.4, -15, 4.4, .7, V.blanco, { n: 10 }); for (const [a, s] of [[.5, 1], [2.4, 1], [3.9, 0], [5.4, 1]]) { const x = 12.6 + Math.sin(a) * 6.6, z = -15 + Math.cos(a) * 6; silla(o, x, y, z, a + Math.PI, '#ffb703'); if (s) oficinista(o, { x, y, z, rot: a + Math.PI, sentado: true }); } monitor(o, 11.4, y + 5.1, -15.4, .2, 3, 3.2); o.caja(14, y + 5.1, -13.8, .9, 1.1, .9, '#e0536b');
    o.caja(23, y, -25, 8.4, 11.6, 8, V.verde); o.caja(23, y + .6, -21, 7, 10.4, .3, '#ffe9bd', { luz: 1.9 }); o.caja(23, y + .6, -20.8, .4, 10.4, .4, V.verde); oficinista(o, { x: 21.2, y: y + .5, z: -20.2, rot: .4 }); o.caja(9.6, y + 2.6, -27.4, 8, 8.6, .5, '#fff', { luz: 1.8 }); [[6.6, 4], [8.2, 5.4], [9.8, 5], [11.4, 7.4], [12.8, 9]].reduce((a, b) => { o.barra([a[0], y + a[1], -27], [b[0], y + b[1], -27], .5, '#e0536b'); return b; }); lampara(o, 13, T, -14, 11, 2.2);
  }
  if (p === 3) {
    // la planta de estar: biblioteca, sofás y cocina
    estanteria(o, -20, y, -29.6, 20, 11.6, 5); o.caja(-19, y, -17, 20, .25, 13, V.moqueta, { mat: M.moqueta }); sofa(o, -20, y, -22, 0, 14, '#ffb703'); sofa(o, -10.6, y, -15, -Math.PI / 2, 9, '#1c7d58'); sofa(o, -27.6, y, -14.6, Math.PI / 2, 8, '#e8744f'); o.cil(-19, y + .2, -14.6, 3, 1.9, V.madera, { n: 9 }); o.caja(-19.6, y + 2.1, -14.6, 1.6, .5, 2, '#3d6be0'); o.caja(-17.8, y + 2.1, -14, .9, 1, .9, '#fff');
    oficinista(o, { x: -22.5, y, z: -21.6, sentado: true }); oficinista(o, { x: -17, y, z: -21.6, sentado: true, ropa: '#e0536b' }); oficinista(o, { x: -11, y, z: -14, sentado: true, rot: -Math.PI / 2 }); planta(o, -28.4, y, -25, 8, 'palma'); lampara(o, -19, T, -14, 14, 2); for (const [x, h] of [[-7, 9], [-5, 7]]) planta(o, x, y, -28, h, 'alta');
    // cocina
    o.caja(12, y, -28, 24, 4.6, 4.4, V.verde); o.caja(12, y + 4.6, -28, 24.6, .6, 5, V.blanco); o.caja(12, y + 8.6, -29, 18, 3.2, 3, V.blanco); for (let i = 0; i < 6; i++) o.caja(2.6 + i * 3.9, y + .6, -25.7, 3.4, 3.4, .3, V.oscuro); o.caja(4.4, y + 5.2, -28, 3, 2.8, 2.6, '#39415a'); o.caja(4.4, y + 5.6, -26.6, .6, .6, .3, '#ff3b4e', { luz: -1 }); o.caja(12, y + 5.1, -27.6, 4, .3, 2.6, '#9aa3ba'); o.barra([12, y + 5.2, -29], [12, y + 7, -28.4], .4, '#dfe5f2'); o.caja(24.2, y, -28, 4.4, 11, 4.4, '#dfe5f2'); o.caja(22.6, y + 5, -25.7, .4, 3.4, .4, '#6b7284');
    o.caja(11, y, -17.4, 20, 5.2, 3.4, V.blanco); for (let i = 0; i < 7; i++) o.caja(2.4 + i * 2.9, y + .6, -15.6, 2.4, 4, .3, i % 2 ? '#bfeeda' : '#8edcbb'); o.caja(11, y + 5.2, -17, 21.6, .7, 5.4, V.madera, { mat: M.tabla }); for (let i = 0; i < 5; i++) { const x = 3.4 + i * 3.9; o.cil(x, y, -12.4, .4, 3.4, '#39415a', { n: 5 }); o.cil(x, y + 3.4, -12.4, 1.6, .6, '#ffb703', { n: 7 }); if (i % 2 === 0) o.en(0, .6, 0, 0, () => oficinista(o, { x, y, z: -12.6, rot: Math.PI, sentado: true })); }
    o.caja(6, y + 5.9, -17.4, 1, 1.2, 1, '#fff'); o.cil(15, y + 5.9, -17.6, 1.4, .6, '#8edcbb', { n: 7 }); for (const u of [-.6, .3, .7]) o.caja(15 + u, y + 6.4, -17.6 + u * .5, .9, .9, .9, u > .5 ? '#ff7a59' : '#ffb703'); oficinista(o, { x: 9, y, z: -21.6, ropa: '#eef2ff' }); oficinista(o, { x: 17.4, y, z: -22, rot: 1.4 }); for (const x of [4, 11, 18]) { o.cil(x, T - 4.4, -16.6, 1.5, 1.4, V.verde, { n: 7, r2: .5 }); o.caja(x, T - 4.8, -16.6, 1.4, .5, 1.4, V.oro, { luz: -1 }); o.caja(x, T - 3, -16.6, .2, 3, .2, '#39415a'); }
  }
  if (p === 4) {
    // más mesas, giradas, y la estrategia de precios en la pared
    for (const [i, x] of [-20.5, 0, 20.5].entries()) { bancada(o, x, y, -17.6, 2, Math.PI / 2, 20 + i * 3, .72); lampara(o, x, T, -13, 8, 2); }
    o.caja(-10.2, y + 3, -29, 15, 9, .6, '#fff', { luz: 1.8 }); for (let i = 0; i < 12; i++) o.caja(-16.4 + i % 6 * 2.5, y + 4.4 + Math.floor(i / 6) * 3.6, -28.6, 1.8, 1.8, .3, ['#ffd23f', '#ff9db5', '#8edcbb', '#9fd8ff'][(i * 5 + (i >> 2)) % 4]); o.caja(10.2, y + 3, -29, 15, 9, .6, '#101a2c'); for (let i = 0; i < 6; i++) { o.caja(4.6 + i * 2.2, y + 4, -28.6, 1.2, 1.4 + i * .5, .3, V.claro, { luz: -.6 }); o.caja(4.6 + i * 2.2, y + 6.4 + i * .7, -28.4, .8, .8, .3, '#ffd23f', { luz: -.8 }); }
    oficinista(o, { x: -10.6, y, z: -24.6, rot: Math.PI }); oficinista(o, { x: 9.4, y, z: -23, rot: 2.4 }); planta(o, -10.2, y, -10.4, 6.6, 'bola', V.verde); planta(o, 10.2, y, -10.4, 6.6, 'bola', V.verde);
  }
  if (p === 5) {
    // despachos de cristal y sala grande con pantalla
    for (const x of [-10, 10]) { o.cristal.caja(x, y, -19, .3, H - 3, 22, '#dff5ec'); o.caja(x, y + H - 3, -19, .7, .7, 22, V.verde); o.caja(x, y, -8.6, .7, H - 3, .7, V.verde); }
    for (const [x, k] of [[-20, 1], [19.4, 2]]) { o.caja(x, y, -17, 15, .2, 14, '#e4dcc8', { mat: M.moqueta }); o.caja(x, y + 4.2, -17, 11, .8, 5, V.madera, { mat: M.tabla }); for (const s of [-4.6, 4.6]) o.caja(x + s, y, -17, .8, 4.2, 4.4, '#39415a'); monitor(o, x + 2.6, y + 5, -17, Math.PI, k); o.caja(x - 2.4, y + 5, -16.4, 2.4, .5, 1.8, '#fff'); silla(o, x, y, -21.6, 0, '#7a4a22'); oficinista(o, { x, y, z: -21.4, sentado: true, ropa: k > 1 ? '#eef2ff' : '#28305e' }); silla(o, x - 3, y, -12, Math.PI + .3, V.verde); if (k > 1) oficinista(o, { x: x - 3, y, z: -12, rot: Math.PI + .3, sentado: true }); estanteria(o, x - 2, y, -29.6, 9, 11, 80 + k); cuadro(o, x + 6.4, y + 5, FONDO + 1.1, 5, 4.6, k); planta(o, x + 7, y, -25.6, 7.4, 'alta'); lampara(o, x, T, -15, 9, 2); }
    o.caja(0, y + 4.2, -16.6, 9, .8, 11, V.blanco); o.caja(0, y, -16.6, 2.6, 4.2, 6, '#39415a'); for (const s of [-1, 1]) for (const z of [-20, -16.4, -12.8]) { silla(o, s * 6.4, y, z, -s * Math.PI / 2, V.verde); if ((z * s | 0) % 3) oficinista(o, { x: s * 6.2, y, z, rot: -s * Math.PI / 2, sentado: true }); } o.caja(0, y + 3, -28.4, 15, 9, .7, '#101a2c'); o.caja(0, y + 3.5, -28, 14, 8, .3, '#0f4a3a', { luz: -.4 }); [[-6, 5], [-3.4, 6], [-1, 5.6], [2, 8], [5.6, 10.4]].reduce((a, b) => { o.barra([a[0], y + a[1], -27.6], [b[0], y + b[1], -27.6], .5, '#5ff0a8', { luz: -.9 }); return b; }); lampara(o, 0, T, -16, 7, 2);
  }
}
/** Terraza: pérgola, sombrillas, plantas y, detrás, las máquinas y el rótulo grande. */
function azotea(o: Obra) {
  const y = 95; o.caja(0, y, -44, 80, .4, 26, '#b7b1a2', { mat: M.losa }); o.caja(-5.4, y, -19.4, 69, .5, 24, '#c98d4e', { mat: M.tabla }); o.caja(34.6, y, -26, 10.6, .5, 11, '#c98d4e', { mat: M.tabla }); o.caja(34.6, y, -8.4, 10.6, .5, 2.6, '#c98d4e', { mat: M.tabla });
  // peto de cristal
  o.cristal.caja(0, y + 1, FRENTE + .2, 80, 4, .3, '#5fae94'); o.caja(0, y + 5, FRENTE + .2, 81.4, .6, .9, V.verde); for (let i = 0; i <= 10; i++) o.caja(-40 + i * 8, y + 1, FRENTE + .2, .6, 4, .6, V.verde);
  for (const s of [-1, 1]) { o.cristal.caja(s * 40.4, y + 1, -19, .3, 4, 24, '#5fae94'); o.caja(s * 40.4, y + 5, -19, .9, .6, 25, V.verde); for (let i = 1; i < 4; i++) o.caja(s * 40.4, y + 1, -7 - i * 8, .6, 4, .6, V.verde); o.caja(s * 40, y + .4, -44, 1.4, 4, 26, V.crema); } o.caja(0, y + .4, -56.6, 80, 4, 1.2, V.crema);
  // caja de escalera con el nombre en grande
  o.caja(2, y, -43, 46, 12, 11, V.crema, { mat: M.losa }); o.caja(2, y + 12, -43, 48, 1.2, 13, V.verde); o.caja(2, y + 11.6, -36.6, 46, .5, .6, V.oro, { luz: -.8 }); puerta(o, -15, y + .4, -37.4, 9.6); for (let i = 0; i < 4; i++) { o.caja(-5 + i * 7.6, y + 3, -37.3, 6, 6.4, .6, V.verde); o.caja(-5 + i * 7.6, y + 3.5, -37, 5, 5.4, .5, '#ffdf9e', { luz: 1.7 }); }
  o.texto('BCG', 2, y + 14.2, -38, 2.8, '#ffffff', { luz: -.95, grosor: 1.8 }); o.caja(2, y + 13, -39.8, 37, 16.4, 1, V.oscuro); for (const q of [12.7, 29.4]) o.caja(2, y + q, -39.4, 38, .7, 1.8, V.claro); for (const q of [-18.7, 18.7]) o.caja(2 + q, y + 13, -39.4, .7, 17, 1.8, V.claro); for (const x of [-11, 2, 15]) o.barra([x, y + 22, -39.6], [x, y + 13.2, -46], .6, V.oscuro); for (let i = 0; i < 3; i++) o.caja(-12 + i * 14, y + 13.2, -46, 10, .5, 5, '#28407a', { mat: M.chapa });
  clima(o, -31, y + .4, -50, 12, 6, 8, 2); clima(o, -31, y + .4, -39.6, 12, 5, 7, 2); clima(o, 33.4, y + .4, -51, 9, 7, 7); clima(o, 33.4, y + .4, -41, 9, 5, 7); for (const [a, b] of [[-24.6, -50], [28.4, -51]]) { o.caja(a, y + 1, b, 6, 1.4, 1.4, '#c3cad9'); } clima(o, 4, y + .4, -52.6, 16, 5, 5, 3);
  // pérgola con enredadera y bombillas
  for (const x of [-36, -22, -8]) for (const z of [-28, -13]) o.caja(x, y + .5, z, 1.1, 11, 1.1, V.blanco); for (const z of [-28, -13]) o.caja(-22, y + 11.5, z, 31, 1, 1.2, V.blanco); for (let i = 0; i < 10; i++) o.caja(-36.4 + i * 3.2, y + 12.5, -20.5, .9, .8, 18.4, V.madera);
  for (let i = 0; i < 16; i++) { const r = azar(i, 77), b = azar(i, 78); o.bola(-36.5 + r * 29, y + 13 + b * .4, -28.4 + b * 6 * (i % 3 ? 1 : 2.4), 1.6 + b * .8, HOJAS[i % 4], { n: 6, ey: .7 }); } for (const x of [-36, -8]) for (let i = 0; i < 4; i++) o.bola(x + .4, y + 2.4 + i * 2.8, -27.4, 1.3, HOJAS[i % 4], { n: 6 });
  for (const z of [-24, -17]) cable(o, [-36, y + 11.4, z], [-8, y + 11.4, z], 1.6, .15, '#39415a', 8, ([a, b, c]) => o.caja(a, b - .9, c, .9, .9, .9, '#ffd98a', { luz: -1 }));
  o.caja(-22, y + 4.6, -20, 20, .7, 5, V.madera, { mat: M.tabla }); for (const s of [-8, 8]) o.caja(-22 + s, y + .5, -20, .8, 4.1, 4, '#39415a'); for (const s of [-1, 1]) { o.caja(-22, y + 2.8, -20 + s * 5, 19, .6, 2.4, V.madera); for (const u of [-8, 8]) o.caja(-22 + u, y + .5, -20 + s * 5, .8, 2.3, 2, '#39415a'); } for (const [x, s] of [[-28, 1], [-21, 1], [-25, -1], [-17, -1], [-30, -1]]) { oficinista(o, { x, y: y + .3, z: -20 + s * 5, rot: s > 0 ? Math.PI : 0, sentado: true }); o.caja(x, y + 5.3, -20 + s * 1.4, 1.6, .3, 1.6, '#fff'); o.caja(x + 1.6, y + 5.3, -20 + s * 1.4, .7, 1.2, .7, s > 0 ? '#ffb703' : '#6fd3ff'); }
  // sombrillas y mesas altas
  for (const [x, z, a, b] of [[2, -15, V.claro, '#fff'], [14, -21, '#ffd23f', '#fff'], [23, -13, V.claro, '#fff']] as [number, number, string, string][]) {
    o.cil(x, y + .5, z, 1.4, .5, '#8d95ab', { n: 6 }); o.caja(x, y + .5, z, .6, 13, .6, V.blanco); const n = 8, p = (i: number): P3 => [x + Math.cos(i / n * 6.283) * 6.4, y + 11, z + Math.sin(i / n * 6.283) * 6.4]; for (let i = 0; i < n; i++) { o.cara([p(i + 1), p(i), [x, y + 14.2, z]], i % 2 ? a : b, {}, true); const q = p(i), w = p(i + 1); o.cara([w, q, [q[0], q[1] - 1, q[2]], [w[0], w[1] - 1, w[2]]].reverse() as P3[], i % 2 ? b : a, {}, true); }
    o.cil(x, y + 4.4, z, 2.6, .5, V.blanco, { n: 8 }); for (const [u, w, r] of [[-4, 1, Math.PI / 2 + .2], [3.6, 1.8, -2]]) { silla(o, x + u, y + .5, z + w, r, '#f2ead8'); if (azar(x + 9 | 0, u + 9 | 0) > .3) oficinista(o, { x: x + u, y: y + .5, z: z + w, rot: r, sentado: true }); } o.caja(x + 1, y + 4.9, z + 1, .8, 1.2, .8, '#ff7a59');
  }
  oficinista(o, { x: 8, y: y + .5, z: -10.4, rot: .2 }); oficinista(o, { x: 11, y: y + .5, z: -10.8, rot: -.6, ropa: '#e0536b' });
  jardinera(o, 6, y + .4, -34.4, 32, 3.4, V.blanco, '#ff9db5'); jardinera(o, -38, y + .5, -20.6, 2.8, 14, V.blanco); for (const [x, z] of [[-37.6, -10], [28.6, -29], [37, -29], [-4, -30]]) planta(o, x, y + .5, z, 9, 'palma', V.verde);
  // caseta de cristal del ascensor
  for (const x of [29.6, 38.4]) for (const z of [-19.6, -10.4]) o.caja(x, .9, z, .8, 108, .8, V.verde); o.caja(34, y + 14, -15, 10.6, 1, 10.6, V.verde); o.caja(34, y + 15, -15, 6, 1.6, 6, '#c3cad9'); o.cristal.caja(34, .9, -10.4, 8, 107, .2, '#7cc4ac'); o.cristal.caja(29.6, .9, -15, .2, 107, 8.6, '#7cc4ac'); for (const p of PISO) o.caja(34, p - .3 + (p ? 0 : 1), -10.2, 9.4, .5, .6, V.claro);
}
function cabina() { const o = new Obra(); conLuz(o, 1.8, () => { o.caja(0, 0, 0, 7.6, .7, 7.6, '#c9a24a'); o.caja(0, 11.6, 0, 7.6, .8, 7.6, V.blanco); o.caja(0, 11.2, 0, 6, .4, 6, '#fff1c9', { luz: -1 }); o.caja(0, .7, -3.6, 7.6, 11, .4, V.claro); for (const s of [-1, 1]) for (const z of [-3.6, 3.6]) o.caja(s * 3.6, .7, z, .5, 11, .5, V.blanco); oficinista(o, { x: -1.6, y: .7, z: 0, ropa: '#28305e' }); oficinista(o, { x: 2, y: .7, z: -1, rot: -.4, ropa: '#e0536b' }); }); return o; }

/* ============================ 3 · LABORAI ============================ */

const L = { hierro: '#6a3fb8', claro: '#a98bff', palo: '#8f6bea', blanco: '#f7f2ff', madera: '#d9a868', papel: '#fffbea' };
function invernadero(o: Obra) {
  const X = 98, a0 = 67, a1 = 129, b0 = 85, b1 = 111, zn = -39, zs = 3, hN = 23, hA = 13, hB = 19, cum = 37;
  o.caja(X, 0, -18, 68, .7, 48, '#d8d0e6', { mat: M.losa }); o.caja(X, 0, 11, 66, .5, 16, '#e3dcf0', { mat: M.losa });
  // zócalo de ladrillo claro
  for (const [x, z, w, d] of [[76, zs, 18, 1.6], [120, zs, 18, 1.6], [X, zn, 62, 1.6], [a0, -18, 1.6, 42], [a1, -18, 1.6, 42]]) { o.caja(x, .6, z, w, 3, d, '#cdb8f2', { mat: M.ladrillo }); o.caja(x, 3.6, z, w + .5, .5, d + .5, L.blanco); }
  // costillas de hierro
  const h = (a: P3, b: P3, g = .8, c = L.hierro) => o.barra(a, b, g, c);
  for (let i = 0; i <= 6; i++) { const z = zs - i * 7, g = i % 6 ? .7 : 1.2; h([b0, .7, z], [b0, hN, z], g + .3); h([b1, .7, z], [b1, hN, z], g + .3); h([b0, hN, z], [X, cum, z], g); h([b1, hN, z], [X, cum, z], g); h([a0, 3.6, z], [a0, hA, z], g); h([a1, 3.6, z], [a1, hA, z], g); h([a0, hA, z], [b0, hB, z], g); h([a1, hA, z], [b1, hB, z], g); if (i % 2 === 0) { h([b0, hN, z], [b1, hN, z], .4, L.claro); h([X, hN, z], [X, cum, z], .4, L.claro); } }
  for (const [x, y, g] of [[b0, hN, 1.1], [b1, hN, 1.1], [X, cum, 1.4], [a0, hA, 1.1], [a1, hA, 1.1], [b0, hB, .8], [b1, hB, .8], [(X + b0) / 2, (hN + cum) / 2, .5], [(X + b1) / 2, (hN + cum) / 2, .5], [(a0 + b0) / 2, (hA + hB) / 2, .5], [(a1 + b1) / 2, (hA + hB) / 2, .5], [a0, 8.4, .4], [a1, 8.4, .4]]) o.caja(x, y - g / 2, -18, g, g, 42.6, g > 1 ? L.hierro : L.claro);
  // cresta y pináculos
  for (let i = 0; i <= 12; i++) o.caja(X, cum + .6, zs - i * 3.5, .5, i % 2 ? 1.2 : 2, .5, L.claro); for (const z of [zs, zn]) { o.caja(X, cum, z, 1.4, 4, 1.4, L.hierro); o.bola(X, cum + 5, z, 1.2, '#ffd23f', { n: 6 }); for (const x of [b0, b1]) { o.caja(x, hN, z, 1.4, 2.6, 1.4, L.hierro); o.bola(x, hN + 3.2, z, .9, L.claro, { n: 6 }); } }
  // cristales: cubierta, naves laterales y hastiales
  const c = '#7d63c4', q = o.cristal; for (const s of [-1, 1]) { const b = X + s * 13, a = X + s * 31; q.cara([[b, hN, zs], [b, hN, zn], [X, cum, zn], [X, cum, zs]], c); q.cara([[a, hA, zs], [a, hA, zn], [b, hB, zn], [b, hB, zs]], c); q.cara([[a, 4, zs], [a, 4, zn], [a, hA, zn], [a, hA, zs]], c); q.cara([[a, 4, zs], [b, 4, zs], [b, hB, zs], [a, hA, zs]], c); q.cara([[b, hB, zs], [b, hB, zn], [b, hN, zn], [b, hN, zs]], c); q.cara([[a, 4, zn], [b, 4, zn], [b, hB, zn], [a, hA, zn]], c); }
  for (const z of [zs, zn]) q.cara([[b0, z === zs ? 14 : 1, z], [b1, z === zs ? 14 : 1, z], [b1, hN, z], [X, cum, z], [b0, hN, z]], c);
  // montantes del frente, rosetón y ventilaciones abiertas
  for (const s of [-1, 1]) for (const u of [18.4, 24]) h([X + s * u, 3.6, zs], [X + s * u, hB - (u - 13) / 3, zs], .5, L.claro); for (const u of [-8.6, -4.3, 4.3, 8.6]) h([X + u, hN, zs], [X + u, cum - Math.abs(u) * 1.077, zs], .5, L.claro); o.caja(X, hN - .5, zs, 26, 1.1, 1, L.hierro); o.caja(X, 13.4, zs, 26, 1, 1, L.hierro); for (const s of [-1, 1]) { h([X + s * 31, hA, zs], [X + s * 13, hB, zs], 1.2); h([X + s * 13, hN, zs], [X, cum, zs], 1.3); o.caja(X + s * 22, 8.4, zs, 18, .4, .5, L.claro); }
  for (let i = 0; i < 10; i++) { const t = i / 10 * 6.283, w = (i + 1) / 10 * 6.283; h([X + Math.cos(t) * 2.4, 30.6 + Math.sin(t) * 2.4, zs + .3], [X + Math.cos(w) * 2.4, 30.6 + Math.sin(w) * 2.4, zs + .3], .6, '#c77dff'); }
  for (const z of [-8, -22]) for (const s of [-1, 1]) o.girado(X + s * 5.2, cum - 5.2, z, 0, 0, s * -.55, () => { for (const d of [-2.8, 2.8]) o.caja(0, 0, d, 5, .4, .4, L.hierro); for (const d of [-2.4, 2.4]) o.caja(d, 0, 0, .4, .4, 5.6, L.hierro); o.cristal.caja(0, 0, 0, 4.6, .2, 5.2, '#fff'); });
  // rótulo sobre el frente
  for (const s of [-1, 1]) h([X + s * 13, 18.6, zs + 1.8], [X + s * 13, 14, zs], .8); o.caja(X, 19, zs + 1.9, 33.6, 7.6, .8, '#35196e'); for (const q of [18.4, 26.6]) o.caja(X, q, zs + 1.9, 34.6, .6, 1.2, '#c77dff', { luz: -.8 }); o.texto('LABORAI', X, 19.8, zs + 2.6, 1.2, '#ffffff', { luz: -.9, grosor: .9 });
  // puerta doble abierta
  for (const s of [-1, 1]) { o.caja(X + s * 7.4, .7, zs, .9, 13, .9, L.hierro); o.en(X + s * 7, .7, zs + .4, s * -1.42, () => { o.caja(s * -3, 0, 0, 6, .9, .5, L.palo); o.caja(s * -3, 11.6, 0, 6, .7, .5, L.palo); for (const u of [0, -3, -5.8]) o.caja(s * u, 0, 0, .5, 12, .5, L.palo); o.caja(s * -3, 5, 0, 6, .5, .5, L.palo); o.cristal.caja(s * -3, .9, 0, 5.6, 10.6, .2, c); }); o.cristal.caja(X + s * 10.4, 1, zs, 5, 12.4, .2, c); o.caja(X + s * 10.2, .7, zs, 5, 3, .8, L.palo); }

  conLuz(o, 1.7, () => {
    o.caja(X, .7, -18, 60.4, .3, 40.4, '#e8c690', { mat: M.tabla }); o.caja(X, .9, -3, 12, .25, 11, '#8f6bea', { mat: M.moqueta });
    // arriates con árboles de hoja grande
    for (const [x, z, w, d] of [[70.6, -26, 4, 22], [125.4, -26, 4, 22], [80, -36.4, 12, 3], [116, -36.4, 12, 3]]) jardinera(o, x, .9, z, w, d, '#a57a4e');
    for (const [x, z, H] of [[70.6, -30, 12.5], [70.6, -20, 10], [125.4, -31, 12.5], [125.4, -19, 10.5], [87.6, -35, 18], [108.4, -35, 19]]) { o.barra([x, 3, z], [x + .6, H * .72, z], 1, '#8a6238'); for (let i = 0; i < 8; i++) { const t = i / 8 * 6.283 + x, r = 4.4 + (i % 3) * .7, y = H * .72; o.cara([[x + .6, y, z], [x + Math.cos(t - .28) * r * .6, y + 2.8, z + Math.sin(t - .28) * r * .6], [x + Math.cos(t) * r, y + .4, z + Math.sin(t) * r], [x + Math.cos(t + .28) * r * .6, y + 2.8, z + Math.sin(t + .28) * r * .6]], HOJAS[i % 4], { mat: M.hoja }, true); } }
    // máquina de los trámites: montón revuelto → cinta → escáner con IA → brazo → pilas ordenadas
    for (let i = 0; i < 96; i++) { const r = azar(i, 41), s = azar(i, 42), k = Math.pow(i / 96, .8), R = 6.6 * (1 - k * .9); o.girado(76.6 + (r - .5) * 2 * R, 1.3 + k * 8.4, -8 + (s - .5) * 2 * R, (r - .5) * .9, s * 6, (s - .5) * .9, () => { o.caja(0, 0, 0, 2.6, .18, 3.5, i % 7 === 3 ? '#ffd9a0' : i % 9 === 4 ? '#ffc4d6' : L.papel); if (i % 2) o.caja(-.2, .19, 0, 1.6, .05, .3, '#8b94ad'); }); }
    o.caja(97, 1, -11, 31, .8, 4, '#39415a'); o.caja(97, 4.4, -11, 32, 1, 5.4, L.palo); o.caja(97, 5.4, -11, 31.6, .3, 4.4, '#2b2f45', { mat: M.chapa }); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { if (i % 2 === 0) o.caja(82 + i * 3.75, 1, -11 + s * 2.2, .8, 3.6, .8, '#8d95ab'); o.caja(82 + i * 3.75, 4.7, -11 + s * 2.8, 1, .5, .4, i % 2 ? '#5ff0a8' : '#c77dff', { luz: -.8 }); }
    for (const s of [-1, 1]) o.caja(97, .9, -11 + s * 3.4, 9, 11.4, 1.6, L.hierro); o.caja(97, 9.6, -11, 9, 3.6, 8.4, L.palo); o.caja(97, 13.2, -11, 7.6, .8, 7, L.claro); o.caja(97, 4, -6.6, 11.4, 7.6, .4, '#1a1038'); o.texto('LAIA', 97, 5.8, -6.3, .78, '#ffffff', { luz: -1, grosor: .4 }); o.caja(97, 3.2, -6.4, 7.6, .5, .5, '#5ff0a8', { luz: -1 }); for (const s of [-1, 1]) o.caja(97 + s * 4.6, 6, -11, .3, 3.4, 5, '#c77dff', { luz: -1 }); o.caja(95, 14, -11, 1.4, 1.6, 1.4, '#5ff0a8', { luz: -1 }); o.caja(99, 14, -11, .4, 3, .4, '#dfe5f2');
    // estante de lo ya resuelto
    o.caja(121.4, 1, -7, 4.6, .6, 13, L.blanco); for (let i = 0; i < 3; i++) { const z = -11 + i * 4; o.caja(121.4, 1.6, z, 3, 2 + ((i + 1) % 3) * 1.2, 3.4, L.papel); for (let k = 0; k < 3 + i % 2; k++) o.caja(121.4, 2 + k * .7, z, 3.1, .15, 3.5, '#c3b8dd'); o.caja(121.4, 3.7 + ((i + 1) % 3) * 1.2, z, 1.6, .2, 1.6, '#35c58c', { luz: -.6 }); }
    o.cil(115.6, 1, -7, 2, 1, '#39415a', { n: 8 });
    // mesas compartidas con portátiles
    const mesa = (x: number, z: number, n: number, k: number) => { const w = n * 6.4; o.caja(x, 5, z, w, .7, 7.4, L.madera, { mat: M.tabla }); for (const s of [-1, 1]) { o.barra([x + s * (w / 2 - 1), 1, z - 3], [x + s * (w / 2 - 2), 5, z], .6, L.hierro); o.barra([x + s * (w / 2 - 1), 1, z + 3], [x + s * (w / 2 - 2), 5, z], .6, L.hierro); } for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const u = x + (i - (n - 1) / 2) * 6.4, r = azar(k + i * 5, s + 4), g = s > 0 ? Math.PI : 0; silla(o, u, 1, z + s * 6, g, ['#a98bff', '#ffd23f', '#f7f2ff', '#5ff0a8'][Math.floor(r * 40) % 4]); if (r > .3) ponerGente(o, { x: u, y: 1, z: z + s * 5.8, sentado: true, rot: g, ropa: ['#8f5cf0', '#ffd23f', '#eef2ff', '#ff7a59', '#35c58c'][Math.floor(r * 90) % 5] }); o.en(u, 5.7, z + s * 1.7, s > 0 ? 0 : Math.PI, () => { o.caja(0, 0, 0, 3, .25, 2, '#c3cad9'); o.girado(0, .2, -1, -.25, 0, 0, () => { o.caja(0, 0, 0, 3, 2.1, .25, '#c3cad9'); o.caja(0, .2, .16, 2.6, 1.7, .1, r > .6 ? '#8fd8ff' : '#e6d6ff', { luz: -.5 }); }); }); if (r > .55) o.caja(u + 2.4, 5.7, z + s * 2, .8, 1, .8, '#ff7a59'); } planta(o, x, 5.7, z, 2.6, 'bola', L.palo); };
    mesa(98, -26, 3, 2); mesa(79.6, -26, 2, 11); mesa(117, -23, 2, 17);
    // altillo al fondo con cojines, y su escalera
    o.caja(98, 13, -34.6, 25, .9, 8, L.madera, { mat: M.tabla }); o.caja(98, 13, -30.5, 25.4, 1.1, .5, L.hierro); o.caja(98, 17, -30.5, 25, .4, .4, L.claro); for (let i = 0; i <= 8; i++) o.caja(86 + i * 3, 14, -30.5, .35, 3, .35, L.claro); for (const [x, t] of [[92, '#8f5cf0'], [97, '#ffd23f'], [103, '#ff7a59']] as [number, string][]) o.bola(x, 15.2, -34, 2, t, { n: 7, ey: .7 }); ponerGente(o, { x: 97.4, y: 13.6, z: -33.6, sentado: true, ropa: '#eef2ff' }); ponerGente(o, { x: 105.6, y: 13.9, z: -33, rot: .4, ropa: '#8f5cf0' });
    // pizarra
    o.caja(118, 4.4, -34, 13, 8.4, .6, L.hierro); o.caja(118, 4.9, -33.6, 12, 7.4, .4, '#fff', { luz: 1.8 }); [['#ffd23f', 113.6, 9.6], ['#ff9db5', 116, 10], ['#8fd8ff', 113.8, 7], ['#5ff0a8', 116.2, 7.2]].forEach(([t, x, y]) => o.caja(+x, +y, -33.3, 1.7, 1.7, .2, t as string)); o.barra([118.6, 6.4, -33.2], [120, 8.4, -33.2], .4, '#8f5cf0'); o.barra([120, 8.4, -33.2], [121.4, 7.6, -33.2], .4, '#8f5cf0'); o.barra([121.4, 7.6, -33.2], [123, 11, -33.2], .4, '#8f5cf0'); ponerGente(o, { x: 111.6, y: 1, z: -31.4, rot: 2, ropa: '#35c58c' });
    // plantas colgantes y guirnaldas de bombillas
    for (const [x, y, z] of [[88, 22, -4], [108, 22, -4], [92, 24, -18], [104, 24, -18], [74, 14, -18], [122, 14, -18]]) { o.caja(x, y - 4, z, .15, 4, .15, L.claro); o.cil(x, y - 5.6, z, .9, 1.6, L.blanco, { n: 6, r2: 1.4 }); for (let i = 0; i < 4; i++) o.bola(x + Math.cos(i * 1.6) * 1.1, y - 4.6 - (i % 2) * 1.2, z + Math.sin(i * 1.6) * 1.1, 1.1, HOJAS[i % 4], { mat: M.hoja, n: 6, ey: 1.5 }); }
    for (const z of [-4, -18, -32]) cable(o, [b0, hN - 1, z], [b1, hN - 1, z], 2.6, .15, '#39415a', 9, ([x, y, w]) => o.caja(x, y - .9, w, .9, .9, .9, '#ffd98a', { luz: -1 }));
    oficinista(o, { x: 84.6, y: 1, z: -17, rot: .2, ropa: '#ffd23f' }, .9); oficinista(o, { x: 105, y: 1, z: -17, rot: .5, ropa: '#eef2ff' }, .9);
  });
  // fuera: jardineras, bicis, mesa de pícnic
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = X + s * (15.4 + i * 3); o.bola(x, 1.2, 5.4, 1.3, HOJAS[i % 4], { mat: M.hoja, n: 6 }); o.caja(x, 2, 5.6, .8, 1, .8, s < 0 ? '#c77dff' : '#ff9db5'); }
  aparcabicis(o, 139, 4, 5, ['#8f5cf0', '#ffd23f', '', '#35c58c', '#ff7a59']); banco(o, 72, 12.6, 0, 0); banco(o, 124, 12.6, 0, 0);
}
/** Brazo robot: gira de la cinta al estante. El codo es un grupo aparte. */
function brazo() {
  const base = new THREE.Group(), o = new Obra(); o.cil(0, 0, 0, 1.6, 2, '#ffffff', { n: 8 }); o.bola(0, 2.8, 0, 1.6, '#8f5cf0', { n: 8 }); o.barra([0, 2.8, 0], [0, 10, -1], 1.4, '#ffffff'); o.barra([.8, 3.6, 0], [.8, 9.6, -.9], .3, '#c77dff', { luz: -.8 }); o.bola(0, 10, -1, 1.3, '#8f5cf0', { n: 8 }); base.add(new THREE.Mesh(o.geometria(), matMundo));
  const c = new THREE.Group(), p = new Obra(); c.position.set(0, 10, -1); p.barra([0, 0, 0], [0, -.6, 6.2], 1.1, '#ffffff'); p.barra([0, -.6, 6.2], [0, -3, 6.6], .7, '#39415a'); for (const s of [-.8, .8]) p.caja(s, -4, 6.6, .4, 1.3, .8, '#c77dff'); p.caja(0, -3.1, 6.6, 2.2, .5, 1, '#39415a'); c.add(new THREE.Mesh(p.geometria(), matMundo)); base.add(c);
  return { base, codo: c };
}

/* ============================ LA ISLA ============================ */

export function construir(): IslaHecha {
  const o = new Obra(); torre(o); submarino(o); oficina(o); invernadero(o);
  // peana del gemelo digital
  const GX = -132, GZ = 6; o.cil(GX, 0, GZ, 8, .8, '#c5bbe3', { n: 12 }); o.cil(GX, .8, GZ, 5, 2.2, MOR.oscuro, { n: 10 }); o.cil(GX, 3, GZ, 4, .3, MOR.neon, { n: 10, luz: -.9 }); ponerGente(o, { x: GX + 11, y: 0, z: GZ + 5, rot: -2, ropa: '#eef2ff' }); ponerGente(o, { x: GX - 6, y: 0, z: GZ + 10, rot: 2.6, ropa: '#7b3fe4' });

  // pradera al sur del paseo: bancos que miran al mar y macizos bajos
  for (const [x, z, w] of [[-52, 54, 22], [46, 54, 26], [98, 55, 30]]) { jardinera(o, x, 0, z, w, 3, '#cfc8b4', x > 60 ? '#c77dff' : x > 0 ? '#ffd23f' : '#ff9db5'); banco(o, x - w / 4, z + 6, 0); banco(o, x + w / 4, z + 6, 0); }

  /* --- lo que se mueve --- */
  const malla = (b: Obra) => new THREE.Mesh(b.geometria(), matMundo);
  const asc = malla(cabina()); asc.position.set(34, 1, -15);
  const gon = malla(gondola()); gon.position.set(-100, 104, -14.6);
  const gem = malla(gemelo()); gem.position.set(GX, 13, GZ); gem.scale.setScalar(1.25);
  const rob = brazo(); rob.base.position.set(115.6, 2, -7);
  const hoja = new Obra(); hoja.caja(0, 0, 0, 2.6, .2, 3.4, L.papel); hoja.caja(-.3, .2, -.8, 1.5, .06, .35, '#8b94ad'); hoja.caja(0, .2, .1, 1.9, .06, .35, '#8b94ad'); hoja.caja(0, .2, .9, 1.9, .06, .35, '#8b94ad');
  const NH = 7, X0 = 82, X1 = 112.4, PASO = (X1 - X0) / NH, VEL = 2.2, hojas = new THREE.InstancedMesh(hoja.geometria(), matMundo, NH); hojas.frustumCulled = false; const enMano = malla(hoja); enMano.position.set(0, -4.1, 6.6); rob.codo.add(enMano);
  const m = new THREE.Matrix4(), v = new THREE.Vector3(), qt = new THREE.Quaternion(), eu = new THREE.Euler(), uno = new THREE.Vector3(1, 1, 1), s01 = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
  const ORDEN = [0, 3, 1, 5, 6, 2, 4, 0], altura = (i: number) => i ? PISO[i] + .1 : 1;
  const animar = (t: number) => {
    const c = t / 6, i = Math.floor(c) % (ORDEN.length - 1), k = s01((c % 1) * 1.7 - .35); asc.position.y = altura(ORDEN[i]) + (altura(ORDEN[i + 1]) - altura(ORDEN[i])) * k;
    gon.position.y = 104.5 + Math.sin(t * .16) * 3.6; gem.rotation.y = t * .5; gem.position.y = 13 + Math.sin(t * 1.3) * .5;
    // hojas: llegan torcidas, pasan por el escáner y salen derechas
    const av = t * VEL; for (let j = 0; j < NH; j++) { const u = (av + j * PASO) % (X1 - X0), x = X0 + u, tor = 1 - s01((x - 95) / 3), id = Math.floor((av + j * PASO) / (X1 - X0)) * 7 + j; eu.set((azar(id, 1) - .5) * .35 * tor, (azar(id, 2) - .5) * 2.6 * tor + Math.PI / 2 * (1 - tor), (azar(id, 3) - .5) * .3 * tor); m.compose(v.set(x, 5.8 + tor * .35, -11 + (azar(id, 4) - .5) * 1.4 * tor), qt.setFromEuler(eu), uno); hojas.setMatrixAt(j, m); } hojas.instanceMatrix.needsUpdate = true;
    // brazo: recoge justo cuando una hoja llega al final
    const f = (av % PASO) / PASO, ida = s01(f / .42), vuelta = s01((f - .52) / .4), g = ida - vuelta; rob.base.rotation.y = 3.81 + (1.57 - 3.81) * g; rob.codo.rotation.x = .26 - Math.sin(Math.PI * g) * .5; enMano.visible = f < .5;
  };
  return {
    obra: o,
    zonas: [[-97, -28, 62, 54], [-98, 5, 68, 28], [GX, GZ, 22, 22], [-98, 90, 108, 44], [0, -32, 88, 58], [0, 6, 90, 30], [49, 6, 16, 12], [98, -18, 70, 50], [98, 10, 68, 20], [139, 4, 22, 14], [-52, 57, 28, 16], [46, 57, 32, 16], [98, 58, 36, 16]],
    caminos: [{ p: [[-158, 35], [158, 35]], w: 17, c: '#e9dfc6' }, { p: [[0, 104], [0, 35]], w: 14, c: '#e9dfc6' }, { p: [[0, 35], [0, 14]], w: 20, c: '#e9dfc6' }, { p: [[-98, 35], [-98, 14]], w: 24, c: '#ddd4ee' }, { p: [[-98, 72], [-98, 35]], w: 13, c: '#e9dfc6' }, { p: [[98, 35], [98, 16]], w: 18, c: '#e3dcf0' }, { p: [[139, 30], [139, 8]], w: 9, c: '#e3dcf0' }, { p: [[-132, 34], [-132, 12]], w: 9, c: '#ddd4ee' }],
    farolas: [[-150, 24], [-62, 24], [-46, 47], [-16, 47], [16, 47], [-52, 12], [54, 22], [60, 47], [120, 47], [152, 24]],
    halos: [[-98, 22, -12, 50, '#8a55d8'], [-97, 152, -27, 34, '#ff4a5c'], [-73, 84, -24, 44, '#7a3fd0'], [-98, 67, -14, 46, '#ffc27a'], [GX, 11, GZ, 44, '#c77dff'], [0, 10, -20, 60, '#ffc987'], [2, 116, -42, 44, '#3fae86'], [-22, 105, -20, 44, '#ffcf80'], [98, 23, 0, 56, '#8a55d8'], [98, 20, -14, 56, '#ffcf80'], [97, 9, -5, 26, '#5ff0a8'], [-90, 13, 124, 16, '#9fd8ff']],
    arboles: [['cerezo', -52, -2, 1], ['cerezo', 54, -4, 1], ['roble', -154, -12, 1.1], ['pino', -146, -34, 1.2], ['pino', -54, -62, 1.2], ['pino', -46, -74, 1], ['roble', 56, -52, 1.1], ['roble', 148, -24, 1.1], ['cerezo', 152, 10, .9], ['arbusto', -24, 62, 1], ['arbusto', 24, 64, 1], ['arbusto', 72, 66, 1], ['arbusto', 126, 56, 1]],
    siembra: { tipos: ['roble', 'pino', 'arbusto', 'cerezo', 'roca'], n: 24 },
    focos: [{ o: [-98, 114, 4], pie: [-98, 34], vista: 222, caida: .28, giro: .16 }, { o: [0, 121, -38], pie: [0, 32], vista: 176, caida: .2, giro: .06 }, { o: [98, 48, -18], pie: [98, 32], vista: 84, caida: .38, giro: -.1 }],
    sueltos: [asc, gon, gem, rob.base, hojas], animar,
    paseos: [[[-145, 31], [-20, 31]], [[20, 40], [145, 40]], [[-120, 39], [120, 39]], [[-98, 40], [-98, 68]], [[98, 20], [98, 32]], [[4, 92], [4, 40]]],
  };
}
