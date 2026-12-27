// Los seis barcos de Projects, uno por proyecto. Cada barco es una malla suelta que se mece en su amarre.
// Coordenadas del barco: x babor-estribor, z hacia proa (+z, la cámara), y=0 la línea de flotación.
import * as THREE from 'three';
import { M, Obra, type Op } from '../motor/obra';
import { matCristal, matMundo } from '../motor/materiales';
import { ponerGente } from '../mundo/gente';

type P3 = [number, number, number];
const { PI, sin, cos, hypot, abs, floor, max, min } = Math;
export interface Barco { nombre: string[]; grupo: THREE.Group; tinta: string; fondo: string; halos: [number, number, number, number, string][]; L: number; W: number; H: number; animar?: (t: number, noche: number) => void }
export const malla = (o: Obra) => {
  const m = new THREE.Mesh(o.geometria(), matMundo);
  if (o.tieneCristal) { const c = new THREE.Mesh(o.cristal.geometria(), matCristal); c.renderOrder = 3; m.add(c); }
  return m;
};
const ORO = '#f2b632', PAPEL = '#f7f1de', CUERDA = '#cdb487';

/* ───────────── piezas sueltas que usan los barcos y el puerto ───────────── */
/** Pieza de torno: perfil [radio, altura] de abajo arriba. */
export function torno(o: Obra, x: number, y: number, z: number, perfil: [number, number][], color: string, n = 8, op: Op = {}) {
  const p = (a: number, r: number, h: number): P3 => [x + cos(a) * r, y + h, z + sin(a) * r];
  for (let k = 0; k + 1 < perfil.length; k++) { const [r, h] = perfil[k], [s, g] = perfil[k + 1];
    for (let i = 0; i < n; i++) { const a = i / n * PI * 2, b = (i + 1) / n * PI * 2; s > .01 ? r > .01 ? o.cara([p(b, r, h), p(a, r, h), p(a, s, g), p(b, s, g)], color, op) : o.cara([[x, y + h, z], p(a, s, g), p(b, s, g)], color, op) : o.cara([p(b, r, h), p(a, r, h), [x, y + g, z]], color, op); } }
}
/** Dibujo de píxeles con grosor: cada fila es un texto y cada letra un color (el punto es vacío). Mira a +z. */
export function perfil(o: Obra, filas: string[], pal: Record<string, string>, e: number, g: number | Record<string, number>, op: Op = {}) {
  filas.forEach((f, j) => { for (let i = 0; i < f.length; i++) { const ch = f[i]; if (ch === '.') continue; let l = 1; while (f[i + l] === ch) l++;
    o.caja((i + l / 2 - f.length / 2) * e, (filas.length - 1 - j) * e, 0, l * e, e, typeof g === 'number' ? g : g[ch] ?? g._, pal[ch], op); i += l - 1; } });
}
/** Rótulo plano: solo la cara que se ve. Gasta seis veces menos que texto(), para letreros largos. */
export function letras(o: Obra, t: string, x: number, y: number, z: number, e: number, c: string, op: Op = {}) {
  const p = new Obra(); p.caja = (a, b, d, w, h, _g, col) => o.cara([[a - w / 2, b, d], [a + w / 2, b, d], [a + w / 2, b + h, d], [a - w / 2, b + h, d]], col, op); p.texto(t, x, y, z, e, c);
}
export function barril(o: Obra, x: number, y: number, z: number, c = '#a5682f', e = 1) { torno(o, x, y, z, [[1.5 * e, 0], [1.95 * e, 2 * e], [1.5 * e, 4 * e], [0, 4 * e]], c, 8, { mat: M.tabla }); torno(o, x, y, z, [[1.8 * e, .9 * e], [1.95 * e, 1.4 * e]], '#3a4156', 8); torno(o, x, y, z, [[1.95 * e, 2.6 * e], [1.8 * e, 3.1 * e]], '#3a4156', 8); }
export function cajon(o: Obra, x: number, y: number, z: number, w: number, h: number, d: number, c = '#c08a4a', rot = 0) {
  o.en(x, y, z, rot, () => { o.caja(0, 0, 0, w, h, d, c, { mat: M.tabla }); const m = '#8a5a2b', g = .5; for (const s of [-1, 1]) { o.caja(s * (w / 2 - g / 2), 0, d / 2 + .15, g, h, .4, m); o.caja(0, s > 0 ? h - g : 0, d / 2 + .15, w, g, .5, m); o.caja(s * (w / 2 - .4), h, 0, .8, .3, d, m); } o.barra([-w / 2 + .5, .4, d / 2 + .2], [w / 2 - .5, h - .4, d / 2 + .2], .45, m); });
}
export function rollo(o: Obra, x: number, y: number, z: number, r = 1.8, c = CUERDA) { torno(o, x, y, z, [[r, 0], [r * 1.05, .5], [r * .95, .55], [r, 1.1], [r * .6, 1.2], [r * .55, .3]], c, 9); }
export function libro(o: Obra, x: number, y: number, z: number, w: number, h: number, d: number, c: string, rot = 0) {
  o.en(x, y, z, rot, () => { const g = h * .16; o.caja(0, 0, 0, w, g, d, c); o.caja(0, h - g, 0, w, g, d, c); o.caja(.2, g, 0, w - .8, h - 2 * g, d - .8, PAPEL); o.caja(-w / 2 + .3, 0, 0, .6, h, d, c); o.caja(w * .12, g * .8, d / 2 - .1, w * .3, h - g * 1.6, .5, ORO); });
}
export function maleta(o: Obra, x: number, y: number, z: number, w: number, h: number, d: number, c: string, rot = 0, pegas: string[] = []) {
  o.en(x, y, z, rot, () => {
    o.caja(0, 0, 0, w, h, d, c); o.caja(0, h * .62, 0, w + .3, .5, d + .3, '#4a2c18'); const cinta = '#4a2c18';
    for (const s of [-1, 1]) { o.caja(s * w * .29, 0, 0, w * .08, h + .25, d + .35, cinta); o.caja(s * w * .29, h * .5, d / 2 + .3, w * .12, 1, .4, ORO); for (const t of [0, 1]) o.caja(s * (w / 2 - .5), t * (h - 1), d / 2 - .4, 1.4, 1.1, 1.2, ORO); }
    o.caja(-w * .1, h, 0, .6, 1, .8, cinta); o.caja(w * .1, h, 0, .6, 1, .8, cinta); o.caja(0, h + .8, 0, w * .2 + .6, .6, .8, cinta);
    pegas.forEach((p, i) => o.caja((i % 3 - 1) * w * .16 + (i > 2 ? w * .4 : 0), h * (.12 + (i % 2) * .26), d / 2 + .1, w * .13, h * .2, .3, p, { rot: 0 }));
  });
}
/** Birrete visto desde abajo: casquete, tabla y borla. e = medio lado de la tabla. */
export function birrete(o: Obra, x: number, y: number, z: number, e: number, c: string, borla = ORO, rot = .5) {
  o.en(x, y, z, rot, () => { torno(o, 0, 0, 0, [[e * .55, 0], [e * .6, e * .5]], c, 8); o.caja(0, e * .5, 0, e * 2, e * .16, e * 2, c); o.caja(0, e * .66, 0, e * .3, e * .12, e * .3, borla); o.barra([0, e * .7, 0], [e * .95, e * .68, e * .95], e * .1, borla); o.barra([e * .95, e * .7, e * .97], [e * .95, -e * .25, e * 1.02], e * .1, borla); o.caja(e * .95, -e * .55, e * 1.02, e * .24, e * .4, e * .24, borla); });
}
export function gallina(o: Obra, c = '#fbf7ee', som = '#e2d8c4') {                      // 8 de alto, mira a +z
  o.caja(0, 1.6, 0, 4.4, 3.4, 5.6, c); o.caja(0, 2.4, 0, 5.2, 2, 4.4, c); o.caja(0, 1.1, 0, 3.4, .8, 4.2, som);
  o.caja(0, 4.4, 2, 2.8, 3.6, 2.6, c); o.caja(0, 4.6, -3, 2.6, 2.4, 1.2, c); o.caja(0, 5.6, -3.7, 1.6, 2.2, 1, som); o.caja(0, 6.4, -4.3, .8, 1.6, .8, c);
  o.caja(0, 8, 1.6, .8, 1.1, 2.4, '#e2362f'); o.caja(0, 8.8, 2.3, .8, .7, .7, '#e2362f'); o.caja(0, 8.8, 1, .8, .7, .7, '#e2362f');
  o.caja(0, 5.8, 3.7, 1.2, .8, 1.3, '#ffae1f'); o.caja(0, 4.7, 3.4, .9, 1.1, .5, '#e2362f');
  for (const s of [-1, 1]) { o.caja(s * 1.42, 6.4, 2.5, .3, .8, .8, '#1b1a26'); o.caja(s * 2.65, 2.5, -.4, .7, 1.8, 3.2, som); o.caja(s * 2.65, 3, -2.2, .6, 1, 1.2, som); o.caja(s * 1, 0, .2, .6, 1.4, .6, '#ffae1f'); o.caja(s * 1, 0, .7, 1.4, .35, 1.6, '#ffae1f'); }
}
/** Cuerda colgada entre dos puntos, con lo que haga falta cada cierto tramo. */
export function cuerda(o: Obra, a: P3, b: P3, caida: number, g = .4, c = CUERDA, n = 6, cada?: (p: P3, i: number) => void) {
  const q = (t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - caida * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  for (let i = 0; i < n; i++) { o.barra(q(i / n), q((i + 1) / n), g, c); if (cada) cada(q((i + .5) / n), i); }
}
const banderines = (o: Obra, a: P3, b: P3, n: number, cs: string[], caida = 1.5, e = 1.5) => { const l = hypot(b[0] - a[0], b[2] - a[2]) || 1, ux = (b[0] - a[0]) / l * e, uz = (b[2] - a[2]) / l * e; cuerda(o, a, b, caida, .25, '#f4ead2', n, (p, i) => { const vx = abs(ux) < .35 ? e * .8 : ux, vz = abs(ux) < .35 ? 0 : uz; o.cara([[p[0] - vx, p[1], p[2] - vz], [p[0], p[1] - e * 1.7, p[2]], [p[0] + vx, p[1], p[2] + vz]], cs[i % cs.length], {}, true); }); };
const farol = (o: Obra, x: number, y: number, z: number, c = '#ffd98a', e = 1) => { o.caja(x, y, z, 1.7 * e, .4 * e, 1.7 * e, '#2a2233'); o.caja(x, y + .4 * e, z, 1.3 * e, 1.8 * e, 1.3 * e, c, { luz: -.7 }); o.cil(x, y + 2.2 * e, z, 1.2 * e, .9 * e, '#2a2233', { n: 4, r2: 0 }); };

/* ───────────── el casco y la arboladura ───────────── */
class Nave {
  o = new Obra(); halos: Barco['halos'] = []; piezas: THREE.Object3D[] = [];
  constructor(public L: number, public W: number, public H: number, public popa = .74) {}
  t(z: number) { return max(0, min(1, (z + this.L / 2) / this.L)); }
  /** media manga en z, a la altura k (0 agua · 1 borda) */
  semi(z: number, k = 1) { const t = this.t(z), p = this.popa, a = (t < .5 ? .5 * p + .5 * (1 - p) * sin(t * PI) : .5 * Math.pow(max(0, 1 - Math.pow((t - .5) * 2, 2.4)), .75)) * this.W; return a * (k < .7 ? .92 + .06 * (k - .15) / .55 : .98 + .02 * (k - .7) / .3); }
  borda(z: number) { return this.H * (1 + .38 * Math.pow(abs(this.t(z) - .42) * 1.7, 2.2)); }
  cub(z: number) { return this.borda(z) - this.H * .3; }
  casco(color: string, franja: string, cubierta: string, borda: string) {
    const { o, L, W, H } = this; o.casco(0, 0, 0, L, W, H, color, { cubierta, franja, borda, popa: this.popa });
    o.barra([0, -3, L / 2 - 2.6], [0, H * .15, L / 2 + .3], 1.7, borda); o.barra([0, H * .1, L / 2 + .3], [0, this.borda(L / 2) + 1.4, L / 2 + .3], 1.7, borda);      // la roda
    o.caja(0, -2, -L / 2 - .9, 1, H * .8, 2.2, borda);                                                                                                             // el timón
  }
  /** moldura que sigue el costado a la altura k */
  cinta(k: number, g: number, color: string, op: Op = {}, desde = 0, hasta = 12, sale = .2) {
    const p = (i: number, s: number): P3 => { const z = -this.L / 2 + this.L * i / 12; return [s * (this.semi(z, k) + sale), this.borda(z) * k, z]; };
    for (let i = desde; i < hasta; i++) for (const s of [1, -1]) this.o.barra(p(i, s), p(i + 1, s), g, color, op);
  }
  /** dibuja sobre el costado: dentro, x va a lo largo del casco y +z sale hacia fuera */
  costa(z: number, k: number, fn: (s: number) => void, lados = [1, -1]) {
    const d = (this.semi(z + .5, k) - this.semi(z - .5, k)); for (const s of lados) this.o.en(s * this.semi(z, k), this.borda(z) * k, z, Math.atan2(s, -d), () => fn(s));
  }
  /** barandilla sobre la borda */
  baranda(z0: number, z1: number, paso: number, h: number, poste: (x: number, y: number, z: number) => void, liston?: [number, number, string][]) {
    const n = max(1, Math.round((z1 - z0) / paso));
    for (const s of [1, -1]) for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n, x = s * max(0, this.semi(z) - .1); poste(x, this.borda(z), z);
      if (i < n && liston) { const z2 = z0 + (z1 - z0) * (i + 1) / n, x2 = s * max(0, this.semi(z2) - .1); for (const [f, g, c] of liston) this.o.barra([x, this.borda(z) + h * f, z], [x2, this.borda(z2) + h * f, z2], g, c); } }
  }
  ojos(zs: number[], k: number, aro: string, luz = '#ffd98a', r = 1.15) { for (const z of zs) this.costa(z, k, () => { this.o.girado(0, 0, -.2, PI / 2, 0, 0, () => { this.o.cil(0, 0, 0, r + .45, .55, aro, { n: 8 }); this.o.cil(0, .3, 0, r, .5, luz, { n: 8, luz: .9, fase: -1 }); }); }); }
  ancla(z: number, k = .8, c = '#3a4156') { this.costa(z, k, () => { const o = this.o; o.caja(0, -.3, .5, 1.5, 1.5, .9, '#20242f'); o.caja(0, -5.6, 1, .8, 5.4, .8, c); o.caja(0, -1.6, 1, 3, .7, .7, c); o.caja(0, -6.2, 1, 4.6, .9, .9, c); for (const s of [1, -1]) { o.caja(s * 2.3, -5.6, 1, .9, 1.7, .9, c); } o.caja(0, -7, 1, 1.2, .9, 1, c); }); }
  mastil(z: number, h: number, r = 1, c = '#8a5a2b', aros = ORO) { const y = this.cub(z) - 1; this.o.cil(0, y, z, r, h - y, c, { n: 7, r2: r * .6 }); for (const k of [.2, .5, .8]) this.o.cil(0, y + (h - y) * k, z, r * 1.12, .8, aros, { n: 7 }); }
  verga(y: number, z: number, w: number, c = '#6e4522', punta = ORO) { this.o.barra([-w / 2, y, z], [w / 2, y, z], 1, c); for (const s of [1, -1]) this.o.caja(s * w / 2, y - .7, z, 1, 1.4, 1.4, punta); }
  /** obenques con flechastes a los dos lados del palo */
  obenques(z: number, yt: number, c = '#3b2c22', n = 3, sep = 3.2, zc = z) {
    for (const s of [1, -1]) { const pie = (i: number): P3 => { const q = zc + (i - (n - 1) / 2) * sep; return [s * (this.semi(q) + .2), this.borda(q) + .3, q]; }, ci: P3 = [s * .5, yt, z], a = pie(0), b = pie(n - 1);
      for (let i = 0; i < n; i++) this.o.barra(pie(i), ci, .34, c);
      for (let k = 1; k < 6; k++) { const f = k / 7, m = (p: P3): P3 => [p[0] + (ci[0] - p[0]) * f, p[1] + (ci[1] - p[1]) * f, p[2] + (ci[2] - p[2]) * f]; this.o.barra(m(a), m(b), .26, c); } }
  }
  cofa(y: number, z: number, c = '#8a5a2b') { torno(this.o, 0, y, z, [[1, 0], [2.6, .8], [2.9, 2.8], [2.5, 2.8], [2.3, 1], [0, 1]], c, 8, { mat: M.tabla }); }
  /** vela hinchada con un dibujo de píxeles; la primera fila es la de arriba */
  vela(y: number, z: number, w: number, h: number, filas: string[], pal: Record<string, string>, q: { panza?: number; arriba?: number; luz?: number; x?: number } = {}) {
    const m = filas.length, n = filas[0].length, pz = q.panza ?? w * .16, ar = q.arriba ?? .84, X = q.x ?? 0;
    const p = (i: number, j: number): P3 => { const u = i / n * 2 - 1, v = 1 - j / m; return [X + u * w / 2 * (1 - (1 - ar) * v), y + h * v + (1 - v) * u * u * 1.2, z + .7 + pz * (1 - u * u) * sin(PI * (.1 + v * .8))]; };
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) if (filas[j][i] !== '.') this.o.cara([p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j)], pal[filas[j][i]], q.luz ? { luz: q.luz } : {}, true);
    for (const s of [0, n]) for (let j = 0; j < m; j++) this.o.barra(p(s, j), p(s, j + 1), .4, CUERDA);
    for (const s of [1, -1]) this.o.barra([X + s * w / 2, y + 1.2, z + .7], [s * this.semi(z - 3), this.borda(z - 3), z - 3], .3, CUERDA);      // las escotas
  }
  /** banderines por fuera de la silueta: del tope a las vergas y de las vergas a la borda */
  engalanar(yt: number, y1: number, w1: number, y2: number, w2: number, z: number, cs: string[]) { for (const s of [1, -1]) { if (yt > y1 + 4) banderines(this.o, [s * .8, yt, z], [s * w1 / 2, y1, z + .8], 4, cs, .9, 1.1); banderines(this.o, [s * w2 / 2, y2, z + .8], [s * (this.semi(9) + .3), this.borda(9) + .8, 9], 7, cs, 2.4, 1.2); } }
  rueda(y: number, z: number, r = 2.4, c = '#7a4a22') { const o = this.o; o.caja(0, y, z - .8, 1.4, r + .8, 1.2, c); o.en(0, y + r + .8, z, 0, () => { for (let i = 0; i < 8; i++) { const a = i * PI / 4, b = a + PI / 4; o.barra([cos(a) * r, sin(a) * r, 0], [cos(b) * r, sin(b) * r, 0], .55, c); o.barra([0, 0, 0], [cos(a) * (r + 1), sin(a) * (r + 1), 0], .4, ORO); } o.caja(0, -.6, 0, 1.2, 1.2, 1, ORO); }); }
  /** remate de popa: suelo alto a la altura y, entre z0 y z1, que cierra el castillo por delante */
  castillo(z0: number, z1: number, y: number, c: string, suelo: string, mat: number = M.tabla) { const o = this.o, n = 4; for (let i = 0; i < n; i++) { const a = z0 + (z1 - z0) * i / n, b = z0 + (z1 - z0) * (i + 1) / n, w = min(this.semi(a), this.semi(b)) * 2 - .6, y0 = this.cub((a + b) / 2) - .5; o.caja(0, y0, (a + b) / 2, w, y - y0, b - a, i === n - 1 ? c : c, { mat }); o.caja(0, y, (a + b) / 2, w + .4, .5, b - a, suelo, { mat: M.tabla }); } }
  pieza(o: Obra, x: number, y: number, z: number) { const m = malla(o); m.position.set(x, y, z); this.piezas.push(m); return m; }
  fin(nombre: string[], fondo: string, tinta: string, animar?: Barco['animar']): Barco { const g = new THREE.Group(); g.add(malla(this.o), ...this.piezas); return { nombre, grupo: g, fondo, tinta, halos: this.halos, L: this.L, W: this.W, H: this.H, animar }; }
}

/* ───────────── 0 · FINALES ICAI: biblioteca flotante ───────────── */
function finales(): Barco {
  const n = new Nave(48, 17.5, 13.5), o = n.o, V = '#2f6b4f', C = ['#d8483e', '#2f73c9', '#f2b632', '#4aa36a', '#8a4fb8', '#e8794a', '#3aa6b0'];
  n.casco('#9a5b2c', V, '#d9a563', '#4a2c18'); n.cinta(.7, .7, PAPEL); n.cinta(.35, .7, '#4a2c18'); n.ojos([-14, -6, 2, 10], .52, '#4a2c18'); n.ancla(17);
  // la biblioteca: estanterías abiertas a proa, con tejadillo
  n.castillo(-24, -8, 11.4, '#6d3f1e', '#b67c3f'); o.caja(0, 11.9, -20.6, 13, 13, 1, '#5a3216', { mat: M.tabla }); for (const s of [1, -1]) { o.caja(s * 6.6, 11.9, -14.4, 1, 13, 12.6, '#7a4622', { mat: M.tabla }); o.caja(s * 6.6, 11.9, -8, 1.5, 13, 1.5, V); }
  for (let e = 0; e < 3; e++) { const y = 12 + e * 4.2; o.caja(0, y, -18.4, 12.2, .6, 3.6, '#8a5528'); let x = -5.7; for (let i = 0; x < 5.4; i++) { const w = .8 + ((i * 7 + e * 3) % 4) * .22, h = 2.5 + ((i * 5 + e) % 3) * .4; o.caja(x + w / 2, y + .6, -17.6, w - .12, h, 2, C[(i * 3 + e * 2) % 7], { luz: 1.4 }); x += w; } }
  for (const s of [1, -1]) for (let e = 0; e < 3; e++) for (let i = 0; i < 6; i++) o.caja(s * 5.4, 12.6 + e * 4.2, -15.6 + i * 1.15, 1.5, 2.7 + ((i + e) % 2) * .5, .95, C[(i * 2 + e + (s > 0 ? 3 : 0)) % 7], { luz: 1.4 });
  o.caja(0, 12, -12.6, 5, 3, 2.6, '#a5682f'); o.caja(0, 15, -12.6, 6, .5, 3.2, '#c98f52', { luz: 1.3 }); libro(o, -1, 15.5, -12.6, 2.6, .7, 2, C[0], .3); o.caja(2, 15.5, -12.6, .5, 1.6, .5, V); o.caja(2, 17, -12.4, 1.8, .7, 1.3, '#7dff9a', { luz: -.7 });
  o.tejado(0, 24.9, -14.6, 17, 5, 15.4, '#2f6b4f', { hastial: '#7a4622', matHastial: M.tabla }); o.cil(0, 26.2, -6.9, 1.5, .1, ORO, { n: 8 }); o.girado(0, 27, -7, PI / 2, 0, 0, () => { o.cil(0, 0, 0, 1.6, .5, ORO, { n: 8 }); o.cil(0, .4, 0, 1.2, .3, PAPEL, { n: 8 }); }); o.barra([0, 27, -6.3], [0, 27.9, -6.3], .3, '#2a2233'); o.barra([0, 27, -6.3], [.7, 27, -6.3], .3, '#2a2233');
  // velas: papel cuadriculado con una función dibujada, y arriba papel de rayas
  n.mastil(-15, 63, 1.1, '#7a4622', V); n.obenques(-15, 54, '#3b2c22', 3, 3.2, -13); n.verga(49.4, -14.6, 25); n.verga(31.2, -14.6, 29); n.verga(61, -14.6, 17);
  const N = 21, F = 15, cuad = Array.from({ length: F }, (_, j) => Array.from({ length: N }, (_, i) => { const y = F - 1 - j, f = Math.round(6.4 + 4.6 * sin((i - 2) * .42)); return i === 3 || y === 2 ? 'k' : i > 3 && (f === y || (abs(4.6 * .42 * cos((i - 2) * .42)) > 1.1 && f === y + 1)) ? 'r' : i % 3 === 0 || y % 3 === 2 ? 'a' : 'b'; }).join(''));
  n.vela(31.6, -14.4, 27.5, 17.4, cuad, { a: '#a9cdf0', b: '#fdfbf2', k: '#33406b', r: '#e2362f' });
  n.vela(50, -14.4, 18, 10.4, Array.from({ length: 9 }, (_, j) => Array.from({ length: 12 }, (_, i) => i === 2 ? 'r' : j % 2 ? 'a' : 'b').join('')), { a: '#a9cdf0', b: '#fdfbf2', r: '#f0808a' });
  birrete(o, 0, 63, -15, 5.6, '#20253f', ORO, .45);
  // pilas de libros gigantes en cubierta
  const pila = (x: number, z: number, l: [number, number, number, number, number][]) => { let y = n.cub(z) - .2; for (const [w, h, d, c, r] of l) { libro(o, x, y, z, w, h, d, C[c], r); y += h; } return y; };
  pila(-4.6, 1.5, [[6.4, 2, 8, 0, .08], [6, 1.7, 7.4, 1, -.1], [5.6, 2.2, 7, 2, .12], [5, 1.6, 6.4, 3, -.2], [4.4, 1.5, 5.4, 4, .15], [3.6, 1.2, 4.6, 5, -.1]]);
  const y2 = pila(4.8, 3.5, [[6, 1.8, 7.6, 4, -.1], [5.8, 2.1, 7, 5, .1], [5.2, 1.5, 6.4, 6, -.15], [4.6, 1.8, 5.6, 0, .2]]);
  o.en(4.8, y2, 3.5, .3, () => { o.cil(0, 0, 0, 1.2, .3, '#4a2c18', { n: 8 }); torno(o, 0, .3, 0, [[.4, 0], [.4, 2.4], [1.7, 3], [1.7, 5.6], [0, 5.9]], '#5fb4e8', 9); o.caja(.6, 3.6, 1.2, 1, 1.2, .9, '#4aa36a'); });
  const y3 = pila(-1.6, 11.4, [[7, 1.6, 6, 6, 1.5], [6, 1.5, 5.4, 2, 1.7]]); o.en(-1.6, y3, 11.4, .2, () => { const b = o;                       // el búho de guardia
    b.caja(0, 0, 0, 3.4, 4.6, 3, '#9a6a3c'); b.caja(0, .4, 1.4, 2.2, 3, .6, '#e8cf9d'); b.caja(0, 4.2, .1, 3.8, 3, 3.2, '#8a5a30'); for (const s of [1, -1]) { b.caja(s * .95, 4.9, 1.7, 1.6, 1.6, .5, '#fff3c9'); b.caja(s * .95, 5.2, 2, .8, .9, .4, '#1b1a26'); b.caja(s * 1.5, 7.1, .1, .8, 1, .9, '#6d4522'); b.caja(s * 1.9, .8, 0, .6, 3, 2.2, '#6d4522'); b.caja(s * .7, -.1, 1.6, .9, .5, .9, '#ffae1f'); } b.caja(0, 4.6, 2, .7, .9, .6, '#ffae1f'); birrete(b, 0, 7, .1, 2, '#20253f', ORO, .2); });
  // el lápiz por bauprés y un libro abierto por mascarón
  o.girado(0, 16.5, 14, 1.27, 0, 0, () => { const g = 1.25; o.cil(0, -4, 0, g, 1.6, '#ff8fa5', { n: 6 }); o.cil(0, -2.4, 0, g * 1.05, 1.2, '#c9d2e8', { n: 6 }); o.cil(0, -1.2, 0, g, 17, '#ffc62e', { n: 6 }); o.cil(0, 15.8, 0, g, 2.8, '#f0cf9a', { n: 6, r2: .5 }); o.cil(0, 18.6, 0, .5, 1.2, '#2a2233', { n: 6, r2: 0 }); });
  o.en(0, 9.4, 25, 0, () => { for (const s of [1, -1]) o.girado(0, 0, 0, .62, s * .32, s * .16, () => { o.caja(s * 4, 0, -.5, 8, 10, .9, '#d8483e'); o.caja(s * 3.8, .6, .2, 7.2, 8.9, .9, PAPEL); for (let i = 0; i < 5; i++) o.caja(s * 3.9, 1.8 + i * 1.5, .7, i % 2 ? 4.2 : 5.4, .5, .15, i === 4 ? '#d8483e' : '#7a86b8'); }); o.caja(0, -.6, .2, 1.4, 10.6, 1.4, '#a83028'); });
  for (const s of [1, -1]) { farol(o, s * 6.6, 22.4, -6.6);} n.engalanar(63, 49.4, 25, 31, 29, -14.6, C);
  n.halos.push([0, 20, -6, 34, '#ffc870']); ponerGente(o, { x: 1.4, y: n.cub(8) + .1, z: 8.6, ropa: '#eef2ff', pelo: '#7a4a22', rot: -.5 });
  return n.fin(['FINALES', 'ICAI'], V, PAPEL);
}

/* ───────────── 1 · BLACK SWAN: tinta y papel ───────────── */
function cisne(): Barco {
  const n = new Nave(50, 16.5, 13.5, .66), o = n.o, N = '#1a1826', N2 = '#2d2a40', B = '#f7f4ec', R = '#e5322d';
  n.casco(N, N2, '#bdb6cc', '#0f0e17'); n.cinta(.7, .6, B); n.cinta(.96, .5, B); n.ojos([-15, -8.5, -2, 4.5], .5, B, '#ffe9b8'); 
  // las alas: plumas superpuestas a los dos lados de la proa
  for (let c = 0; c < 3; c++) for (let i = 0; i < 6 - c; i++) n.costa(17 - i * 3.6 - c * 1.2, .92, s => o.girado(0, c * 1.4 - 1.5, .5 + (2 - c) * .55, -.25, 0, s * (.5 + i * .06), () => { o.caja(0, 0, 0, 3.2, 6.6 + i * .9 + c * 1.2, .7, [N2, '#3b3752', '#4c4768'][c]); o.caja(0, 6.4 + i * .9 + c * 1.2, 0, 2.2, 1.2, .8, i % 2 ? B : '#4c4768'); }));
  // el cisne: pecho, cuello en ese y pico rojo
  o.bola(0, 12, 22.5, 5.4, N, { n: 9, ey: 1.15 }); o.bola(0, 10.5, 24.6, 4, N2, { n: 8 });
  o.en(0, 14, 24, -.82, () => { const cv: [number, number][] = [[0, 0], [2.2, 2.4], [3.6, 5], [3.6, 7.6], [2.2, 10], [0, 12], [-1.6, 14.4], [-1.6, 17], [-.2, 19.2], [2, 20.2]]; for (let i = 0; i < 9; i++) for (const f of [0, .5]) { const a = cv[i], b = cv[i + 1], r = 2.9 - (i + f) * .13; o.bola(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, 0, r, N, { n: 7 }); }
    o.bola(3, 20.2, 0, 2.6, N, { n: 8 }); o.caja(5.6, 18.7, 0, 2.2, 2, 2, N); o.caja(8, 18.4, 0, 3.6, 1.6, 1.9, R); o.caja(10.2, 18.2, 0, 1.4, 1, 1.4, '#ff6a4d'); o.caja(6.4, 20.3, 0, 1.6, .8, 1.4, R); for (const s of [1, -1]) { o.caja(3.9, 20.4, s * 2.2, 1.2, 1.2, .5, B); o.caja(4.1, 20.6, s * 2.45, .6, .7, .3, R, { luz: -.8 }); } });
  // cámara de popa con ventanales
  n.castillo(-25, -10, 11.4, N, N2); o.caja(0, 11.9, -17, 11.4, 10.4, 12.4, N2); o.caja(0, 22.3, -17, 12.8, .9, 13.8, B); o.caja(0, 23.2, -17, 11, 1.4, 12, N); for (const x of [-3.6, 0, 3.6]) { o.arco(x, 12.6, -10.55, 2.9, 8.6, B, { apuntado: true }); o.arco(x, 13.2, -10.3, 1.9, 7.2, '#ffe2a0', { apuntado: true, luz: .95, fase: -1 }); o.caja(x, 13.2, -10.2, .3, 6.4, .2, B); o.caja(x, 15.8, -10.2, 1.9, .3, .2, B); }
  // tintero y pluma, y pliegos de papel
  o.en(-4.6, n.cub(0), -.5, 0, () => { torno(o, 0, 0, 0, [[2.6, 0], [2.9, .8], [2.9, 3.6], [1.5, 5], [1.5, 6.2], [2, 6.3], [2, 7.2], [1.3, 7.3], [1.3, 6.8], [0, 6.8]], '#3b5b9c', 9); o.caja(0, 1.4, 2.8, 3, 1.8, .4, B); o.girado(.3, 5, 0, .18, 0, -.28, () => { o.caja(0, 0, 0, .5, 15, .5, B); for (let i = 0; i < 9; i++) { const w = 1.6 + sin(i / 8 * PI) * 1.9; o.caja(.9, 5 + i * 1.25, 0, w, 1.15, .35, i % 3 ? B : '#ddd6ea'); o.caja(-.7, 5.4 + i * 1.15, 0, w * .6, 1, .35, B); } }); });
  for (let i = 0; i < 4; i++) o.caja(4.4 + (i % 2) * .4, n.cub(1) + i * .55, .6, 5, .5, 6.4, i % 2 ? B : '#e4dfd0', { rot: i * .13 - .2 }); o.caja(4.4, n.cub(1) + 2.3, 1, 3, .15, .5, N); o.caja(4.2, n.cub(1) + 2.3, 2, 2.4, .15, .5, N); o.girado(5, n.cub(7) + 1.3, 7.4, 0, .2, PI / 2, () => { o.cil(0, -3, 0, 1.3, 6, B, { n: 8 }); o.cil(0, -1, 0, 1.4, 1.6, R, { n: 8 }); });
  // velas negras con el cisne en blanco
  n.mastil(-12, 64, 1, N, B); n.obenques(-12, 56, '#4c4768', 3, 3, -9); n.verga(50.4, -11.6, 26, N, B); n.verga(29.6, -11.6, 30, N, B); n.verga(62, -11.6, 17, N, B);
  n.vela(30, -11.4, 28, 19.6, ['wwwwwwwwwwwwwwwwww', '##################', '#####ww###########', '####wwww##########', '###rrw#ww#########', '#######ww#########', '######ww######w###', '#####ww####wwww###', '#####ww##wwwwww###', '#####wwwwwwwww####', '######wwwwwww#####', '#######wwwww######', '##################', 'wwwwwwwwwwwwwwwwww'], { '#': '#211f30', w: B, r: R });
  n.vela(51, -11.4, 18, 10.6, ['############', '############', '############', '############', '############', 'wwwwwwwwwwww'], { '#': '#262338', w: B });
  o.bandera(0, 65, -12, 14, 4, B, { mastil: 6, colorMastil: N, franjas: [B, R] });
  // las siete preguntas del día, tendidas del palo a la proa
  cuerda(o, [14.6, 29.4, -10.8], [5, n.borda(17) + 1, 17], 2.4, .3, B, 7, (p, i) => { o.caja(p[0], p[1] - 3.6, p[2], 2.8, 3.4, .4, i === 4 ? R : B); letras(o, '?', p[0], p[1] - 3, p[2] + .5, .45, i === 4 ? B : N); });
  n.halos.push([0, 17, -8, 34, '#ffe2a0']); for (const s of [1, -1]) farol(o, s * 5.6, 24.6, -11.5, '#fff1cf');
  ponerGente(o, { x: -.8, y: n.cub(8) + .1, z: 7.6, ropa: R, pelo: '#c9a24a', pantalon: N });
  return n.fin(['BLACK', 'SWAN'], N, B);
}

/* ───────────── 2 · FOWL PLAY: granja flotante ───────────── */
function corral(): Barco {
  const n = new Nave(47, 18, 13, .84), o = n.o, R = '#c23b2e', B = '#fbf7ee', V = '#69bd4c';
  n.casco('#b97a3e', R, V, '#8a5325'); n.cinta(.7, .7, B); n.cinta(.36, .7, '#8a5325'); n.ojos([-13, -5, 3], .52, B); n.ancla(16.4);
  n.baranda(-21, 18.5, 2.5, 4.4, (x, y, z) => { o.caja(x, y, z, .7, 4.2, 1.1, B); o.caja(x, y + 4.2, z, .7, .6, .6, B); }, [[.28, .5, B], [.72, .5, B]]);
  // el gallinero
  n.castillo(-23, -9, 11, '#8a5325', '#b67c3f'); o.caja(0, 11.4, -16, 12.4, 9.4, 11, R, { mat: M.tabla }); o.tejado(0, 20.8, -16, 16, 7.4, 14, '#6b4a3a', { hastial: R, matHastial: M.tabla }); for (const s of [1, -1]) { o.barra([s * 8, 20.6, -8.8], [0, 28.4, -8.8], .9, B); o.caja(s * 5.9, 11.4, -10.3, .9, 9.4, .5, B); } o.caja(0, 20.3, -10.3, 12.6, .8, .5, B);
  o.arco(0, 11.5, -10.25, 5, 7, B); o.arco(0, 11.5, -10, 3.8, 6.2, '#3a2016', { luz: 1.2 }); o.en(0, 11.6, -10.6, 0, () => gallina(o, '#d9803a', '#b8622a'), .62); for (const s of [1, -1]) { o.caja(s * 4.4, 14, -10.2, 2, 2.6, .5, B); o.caja(s * 4.4, 14.3, -10, 1.4, 2, .5, '#ffd98a', { luz: 1, fase: -1 }); } o.girado(0, 23.6, -8.9, PI / 2, 0, 0, () => o.cil(0, 0, 0, 1.5, .5, B, { n: 8 }));
  for (let i = 0; i < 5; i++) o.caja(0, 10.6 - i * .28, -8.4 + i * 1.3, 3.2, .6, 1, '#d9a563');
  // vela de mantel de cuadros y velacho con la gallina
  n.mastil(-15, 62, 1.1, '#8a5a2b', B); n.obenques(-15, 54, '#5b4a3a', 3, 3.2, -14); n.verga(48.4, -14.6, 25); n.verga(31, -14.6, 29); n.verga(60, -14.6, 18);
  n.vela(31.4, -14.4, 27.6, 16.8, Array.from({ length: 10 }, (_, j) => Array.from({ length: 15 }, (_, i) => (i % 2 ? 1 : 0) + (j % 2 ? 1 : 0) === 2 ? 'b' : (i + j) % 2 ? 'p' : 'r').join('')), { r: '#d8362e', p: '#f08a80', b: B });
  n.vela(49, -14.4, 18.4, 10.6, ['cccccccccccccc', 'cccccccccrrccc', 'cccccccccwwccc', 'cwcccccccwwycc', 'cwwccccwwwwccc', 'ccwwwwwwwwwccc', 'cccwwwwwwwcccc', 'ccccwwwwwccccc', 'cccccycyyccccc', 'cccccccccccccc'], { c: '#5fb4e8', w: B, r: '#e2362f', y: '#ffb52e' });
  o.caja(0, 62, -15, .8, 4, .8, '#2a2233'); o.barra([-3.4, 64, -15], [3.4, 64, -15], .5, '#2a2233'); o.barra([0, 64, -18], [0, 64, -12], .5, '#2a2233'); o.en(0, 65.6, -15, 0, () => perfil(o, ['.r....', 'ww...w', 'ywww.w', '.wwwww', '..www.', '...y..'], { r: '#e2362f', w: ORO, y: '#ffb52e' }, .95, .9)); o.barra([-4.6, 65, -15], [5.4, 65, -15], .5, ORO);
  // paja, comedero, huevos, girasoles y gallinas
  const paja = (x: number, y: number, z: number, r = 0) => o.en(x, y, z, r, () => { o.caja(0, 0, 0, 5, 3, 3.2, '#edc24d', { mat: M.tabla }); for (const s of [1, -1]) o.caja(s * 1.4, -.02, 0, .4, 3.1, 3.4, '#a5682f'); });
  paja(-5.4, n.cub(-4), -4, .1); paja(-5.2, n.cub(1), .6, -.1); paja(-5.4, n.cub(-1) + 3, -1.8, .06); o.caja(5.8, n.cub(-2), -2, 2.6, 1.4, 7, '#a5682f', { mat: M.tabla }); o.caja(5.8, n.cub(-2) + 1.2, -2, 1.7, .4, 6.2, '#ffd86b');
  o.en(4.6, n.cub(6), 6.6, 0, () => { torno(o, 0, 0, 0, [[1.8, 0], [2.6, 1.4], [2.2, 1.5], [1.4, .8], [0, .8]], '#b67c3f', 9); for (const [x, z] of [[-.7, 0], [.8, .5], [.2, -.9]]) o.bola(x, 1.7, z, .9, '#fff4e0', { n: 6, ey: 1.25 }); });
  for (const [x, z, h] of [[-7, 5.4, 8], [-6.2, 8, 6.4], [6.9, 3, 7]]) { const y = n.cub(z); o.caja(x, y, z, .5, h, .5, '#3f9f52'); o.caja(x + .8, y + h * .5, z, 1.4, .4, .8, '#3f9f52'); o.girado(x, y + h, z + .3, 1.2, 0, 0, () => { o.cil(0, 0, 0, 2, .5, '#ffcb2e', { n: 8 }); o.cil(0, .4, 0, 1, .4, '#6b4526', { n: 7 }); }); }
  for (const [x, z, c] of [[-3, 5, '#ff6fd0'], [2, 1, '#ffffff'], [-1.5, 9, '#ffd23f'], [3, 10.6, '#ff6fd0'], [-4.4, 11.4, '#ffffff'], [1, -5, '#ffd23f'], [-2, -3, '#ffffff']] as [number, number, string][]) { const y = n.cub(z); o.caja(x, y, z, .4, 1, .4, '#3f9f52'); o.caja(x, y + 1, z, 1.2, .9, 1.2, c); }
  o.en(2.6, n.cub(-5), -5.2, 1.1, () => gallina(o, '#d9803a', '#b8622a'), .55); o.en(-1.8, n.cub(3), 2, -.6, () => gallina(o, '#5b4a57', '#433644'), .5);
  const suelta = new Obra(); suelta.en(0, 0, 0, 0, () => gallina(suelta), .72); const mS = n.pieza(suelta, 0, n.cub(6), 6);
  // el mascarón: la gallina gigante
  o.en(0, 9.6, 20.2, .32, () => gallina(o), 1.95); for (const s of [1, -1]) o.barra([s * 3, 6, 19], [s * 3.4, 12, 22], 1.4, '#8a5325');
  ponerGente(o, { x: 5.6, y: n.cub(-6), z: -6.4, ropa: '#3d6be0', pelo: '#edc24d', pantalon: '#3d6be0' });
  for (const s of [1, -1]) { farol(o, s * 7.2, 17.6, -8.6);} n.engalanar(61, 48.4, 25, 30.8, 29, -14.6, [B, R, '#ffd23f', V]);
  n.halos.push([0, 16, -7, 32, '#ffc870']);
  return n.fin(['FOWL', 'PLAY'], R, B, t => { const T = 7.2, p = t % T, k = floor(p / .6), f = (p % .6) / .6, pts = [[-3, 9], [-1, 11], [1.6, 9.4], [3.4, 7], [1.4, 4.4], [-1, 5.6], [-3, 9]], quieta = k >= 6, a = pts[min(k, 6)], b = pts[min(k + 1, 6)], u = quieta ? 0 : f; const x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u; mS.position.set(x, n.cub(z) + (quieta ? (floor(t * 5) % 7 === 0 ? .5 : 0) : sin(f * PI) * 3.6), z); mS.rotation.y = quieta ? sin(t * 1.6) * .8 : Math.atan2(b[0] - a[0], b[1] - a[1]); mS.rotation.x = quieta && floor(t * 3) % 4 === 0 ? .35 : 0; });
}

/* ───────────── 3 · NOMAD: la mudanza ───────────── */
function nomada(): Barco {
  const n = new Nave(48, 17.5, 13.5), o = n.o, T = '#12807f', NA = '#ff8a3c', C = ['#ff8a3c', '#ffd23f', '#e0536b', '#3d8be0', '#58c08a', '#f7f1de', '#8a5fd0'];
  n.casco(T, NA, '#d9a563', '#5b3b1c'); n.cinta(.7, .7, PAPEL); n.cinta(.35, .6, '#0b5556'); n.ojos([-14, -6.5, 1, 8.5], .52, PAPEL); n.ancla(16.6);
  // equipaje por castillo de popa
  n.castillo(-24, -9, 11.4, '#0f6b6b', '#b67c3f'); maleta(o, 0, 11.9, -16.5, 14.6, 9.4, 11, '#a5582c', 0, ['#ffd23f', '#58c08a', '#e0536b', '#3d8be0', '#f7f1de']); maleta(o, -2.2, 21.4, -16.4, 9.6, 5.8, 8, '#2f73c9', .1, ['#ffd23f', '#f7f1de']); maleta(o, 5.6, 21.4, -16, 4.6, 4.4, 6.6, '#e0536b', -.12); maleta(o, -2, 27.3, -16.4, 6.4, 3.4, 5.6, '#ffd23f', -.2);
  o.arco(-.1, 12, -10.75, 3.4, 6, '#4a2c18'); o.arco(-.1, 12.2, -10.6, 2.6, 5.4, '#ffd98a', { luz: .95, fase: -1 });
  // velas de retales
  n.mastil(-12, 62, 1.1, '#8a5a2b', NA); n.obenques(-12, 56, '#3b2c22', 3, 3.2, -10); n.verga(51.4, -11.6, 25); n.verga(33.6, -11.6, 29); n.verga(61, -11.6, 17);
  const reta = (f: number, c: number, q: number) => Array.from({ length: f }, (_, j) => Array.from({ length: c }, (_, i) => { const a = floor(i / 4), b = floor(j / 4), k = (a * 3 + b * 5 + q + a * b) % 7; return i % 4 === 0 && j % 4 === 0 ? 'x' : 'abcdefg'[k]; }).join(''));
  const pal: Record<string, string> = { x: '#fff8e6' }; C.forEach((c, i) => pal['abcdefg'[i]] = c); n.vela(34, -11.4, 27.6, 17, reta(12, 20, 1), pal); n.vela(52, -11.4, 18, 9, reta(8, 12, 4), pal);
  // globo terráqueo que gira
  const gy = n.cub(8); torno(o, 0, gy, 8, [[3.2, 0], [3.2, .8], [1, 1.4], [.7, 3.2]], '#7a4a22', 9); o.en(0, gy + 8.6, 8, .7, () => { for (let i = 0; i < 9; i++) { const a = -1.9 + i * .42, b = a + .42; o.barra([cos(a) * 6.2, sin(a) * 6.2, 0], [cos(b) * 6.2, sin(b) * 6.2, 0], .7, ORO); } });
  const gl = new Obra(); gl.bola(0, 0, 0, 5.4, '#3f9be8', { n: 12 }); const tierra = (la: number, lo: number, w: number, h: number, c = '#5fbf57') => { const p: P3 = [cos(la) * sin(lo) * 5.05, sin(la) * 5.05, cos(la) * cos(lo) * 5.05]; gl.girado(p[0], p[1], p[2], 0, lo, 0, () => gl.girado(0, 0, 0, -la, 0, 0, () => gl.caja(0, -h / 2, 0, w, h, .9, c))); };
  for (const [a, b, w, h] of [[.55, 0, 3, 2], [.75, .5, 3.6, 1.8], [.1, .15, 2.6, 3], [-.3, .25, 1.8, 2.2], [.5, 1.1, 3.6, 2.4], [-.45, 2, 2.4, 1.6], [.6, 3.7, 3.4, 2.4], [.3, 4, 2, 1.6], [-.15, 4.4, 2.4, 2.8], [-.5, 4.5, 1.4, 2]]) tierra(a, b, w, h); tierra(1.35, 0, 3, 2, '#ffffff'); tierra(-1.35, 0, 3, 2, '#ffffff'); tierra(.7, .1, .9, .9, '#e2362f'); const mG = n.pieza(gl, 0, gy + 8.6, 8); mG.rotation.z = -.38;
  // pasaporte, sello y papeles
  o.en(-6, n.cub(-2), -1.6, .38, () => o.girado(0, 0, 0, -.12, 0, 0, () => { o.caja(0, 0, 0, 7.6, 10.6, 1.4, '#8c2138'); o.caja(.3, .4, .1, 7.2, 9.8, 1, PAPEL); o.caja(0, 0, .8, 7.6, 10.6, .5, '#a1273f'); for (let i = 0; i < 8; i++) { const a = i * PI / 4; o.barra([cos(a) * 2, 6 + sin(a) * 2, 1.2], [cos(a + PI / 4) * 2, 6 + sin(a + PI / 4) * 2, 1.2], .45, ORO); } o.caja(0, 5.8, 1.1, 4, .4, .3, ORO); o.caja(0, 4, 1.1, .4, 4, .3, ORO); o.caja(0, 1.8, 1.1, 4.8, .6, .3, ORO); o.caja(0, 9.1, 1.1, 3.6, .5, .3, ORO); }));
  o.en(5.8, n.cub(-1), -.4, -.3, () => { for (let i = 0; i < 5; i++) o.caja((i % 2) * .4 - .2, i * .42, 0, 6, .4, 6.6, i % 2 ? PAPEL : '#ddd6c4'); o.caja(0, 2.12, -1.6, 4.4, .12, .5, '#7a86b8'); o.caja(0, 2.12, -.4, 4.4, .12, .5, '#7a86b8'); o.caja(-1, 2.12, 1.9, 2.6, .12, 2, '#58c08a'); o.caja(1.2, 2.2, 1.4, 3.4, 1.2, 2.8, '#3a4156'); torno(o, 1.2, 3.4, 1.4, [[1.2, 0], [.7, 1.2], [.7, 2.8], [1.5, 4], [1.3, 5.4], [0, 5.9]], '#e0536b', 8); });
  maleta(o, 4.8, n.cub(12), 12.4, 4, 3, 2.4, '#58c08a', .9); rollo(o, -5.6, n.cub(9), 9);
  // mascarón: avión de papel
  o.girado(0, 18.5, 25.5, -.24, .3, .12, () => { const p: P3 = [0, 0, 9]; o.cara([p, [8.6, 1.6, -7], [1.1, .6, -6]], '#ffffff', {}, true); o.cara([p, [-1.1, .6, -6], [-8.6, 1.6, -7]], '#ffffff', {}, true); o.cara([p, [1.1, .6, -6], [0, -4.4, -6]], '#c8d4ea', {}, true); o.cara([p, [0, -4.4, -6], [-1.1, .6, -6]], '#dfe7f6', {}, true); o.barra([8.4, 1.7, -7], [1.2, .8, -6], .4, NA); o.barra([-8.4, 1.7, -7], [-1.2, .8, -6], .4, NA); }); o.barra([0, 12, 22], [0, 15.6, 22.6], 1.2, '#5b3b1c');
  for (const s of [1, -1]) { farol(o, s * 7.8, 21.4, -11.4);} n.engalanar(61, 51.4, 25, 33.4, 29, -11.6, C); o.bandera(0, 63, -12, 12, 5, NA, { mastil: 7, colorMastil: '#8a5a2b', franjas: [NA, PAPEL, T] });
  n.halos.push([0, 17, -8, 32, '#ffc870']); ponerGente(o, { x: -4.6, y: n.cub(5), z: 5.4, ropa: NA, pelo: '#2a1a12', rot: .4 });
  return n.fin(['NOMAD'], T, '#ffe9b8', t => { mG.rotation.y = t * .5; });
}

/* ───────────── 4 · OPEN CHESS: el tablero ───────────── */
const PIEZA: Record<string, [number, number][]> = {
  peon: [[1.9, 0], [1.9, .8], [1.2, 1.4], [.8, 3.4], [1.4, 3.7], [1, 4.1], [1.35, 5], [1, 6.1], [0, 6.5]],
  torre: [[2.2, 0], [2.2, 1], [1.5, 1.7], [1.3, 5], [2, 5.6], [2, 7.6], [1.2, 7.6], [1.2, 6.8], [0, 6.8]],
  alfil: [[2, 0], [2, .9], [1.2, 1.7], [.8, 5], [1.6, 5.4], [.9, 5.9], [1.5, 7.4], [.9, 9], [.3, 9.7], [.5, 10.1], [0, 10.6]],
  dama: [[2.3, 0], [2.3, 1], [1.4, 1.9], [.9, 7], [1.9, 7.5], [1.1, 8], [1.9, 10.4], [1.2, 10.2], [.5, 11], [.7, 11.6], [0, 12.1]],
  rey: [[2.4, 0], [2.4, 1], [1.5, 1.9], [1, 7.8], [2, 8.3], [1.2, 8.8], [1.8, 11], [1.3, 11.6], [0, 12]],
};
function pieza(o: Obra, que: string, x: number, y: number, z: number, c: string, e = 1) {
  o.en(x, y, z, 0, () => { torno(o, 0, 0, 0, PIEZA[que], c, 9); if (que === 'rey') { o.caja(0, 11.8, 0, .7, 3, .7, c); o.caja(0, 13, 0, 2.2, .7, .7, c); } if (que === 'torre') for (let i = 0; i < 5; i++) { const a = i * PI * 2 / 5 + .3; o.caja(cos(a) * 1.6, 7.6, sin(a) * 1.6, .9, .9, .9, c, { rot: -a }); } }, e);
}
function ajedrez(): Barco {
  const n = new Nave(49, 19, 13, .84), o = n.o, B = '#f5ead2', N = '#33251f', NO = '#7a4622';
  n.casco(NO, '#4a2a18', '#a5682f', N); n.cinta(.7, .7, B); n.cinta(.34, .6, B); for (let i = 0; i < 17; i++) { const z = -21.5 + i * 2.4; n.costa(z, .85, () => o.caja(0, -1.2, 0, 2.3, 2.4, .5, i % 2 ? B : N)); } n.ancla(18, .55);
  // el tablero
  const q = 3.1; for (let j = 0; j < 8; j++) for (let i = 0; i < 6; i++) { const x = (i - 2.5) * q, z = -8.4 + (j + .5) * q; if (abs(x) + q / 2 > n.semi(z + q / 2) - .3) continue; o.caja(x, 9.4, z, q, 1.7 + max(0, n.cub(z + 1) - 10.4), q, (i + j) % 2 ? B : '#3f2d25'); }
  const pon = (que: string, i: number, j: number, c: string, e = 1) => pieza(o, que, (i - 2.5) * q, 11.1 + max(0, n.cub(-8.4 + (j + .5) * q + 1) - 10.4), -8.4 + (j + .5) * q, c, e);
  const bl = '#fff6e0', ne = '#2b2230'; pon('torre', 0, 0, ne, 1.05); pon('dama', 3, 0, ne, 1.05); pon('rey', 1.9, .1, ne); pon('torre', 5, 0, ne, 1.05); pon('peon', 1, 2, ne); pon('alfil', 4, 2, ne); pon('peon', 5, 4, ne); pon('dama', 0, 3, bl, 1.05); pon('rey', 3, 5, bl, 1.05); pon('peon', 1, 5, bl); pon('peon', 4, 6, bl);
  // la torre de popa
  n.castillo(-24, -11, 11.4, N, '#a5682f'); torno(o, 0, 11.5, -18, [[7.2, 0], [7.2, 1.6], [6.2, 2.4], [5.8, 13], [7.4, 14.6], [7.4, 17.4], [6.2, 17.4], [6.2, 15.6], [0, 15.6]], B, 12, { mat: M.piedra }); for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8; o.caja(cos(a) * 6.8, 28.8, -18 + sin(a) * 6.8, 2.7, 2.4, 1.6, B, { rot: PI / 2 - a }); } torno(o, 0, 13, -18, [[6.4, 0], [6.3, .9]], ORO, 12); torno(o, 0, 24, -18, [[6, 0], [6.4, .8]], ORO, 12);
  o.arco(0, 12, -11.55, 4.2, 7.4, N); o.arco(0, 12.2, -11.4, 3, 6.6, '#ffd98a', { luz: .95, fase: -1 }); for (const s of [1, -1]) o.en(0, 20, -18, s * .85, () => { o.arco(0, 0, 6.25, 1.7, 3, N); o.arco(0, .3, 6.4, 1, 2.4, '#ffd98a', { luz: .95, fase: -1 }); });
  // velas a cuadros
  n.mastil(-18, 66, 1.1, N, B); n.obenques(-18, 58, '#3b2c22', 3, 3, -16); n.verga(53.4, -17.4, 25, N, B); n.verga(34, -17.4, 29, N, B); n.verga(64.6, -17.4, 17, N, B);
  const cu = (f: number, c: number) => Array.from({ length: f }, (_, j) => Array.from({ length: c }, (_, i) => (floor(i / 2) + floor(j / 2)) % 2 ? 'n' : 'b').join('')); n.vela(34.4, -17.2, 27.6, 18.6, cu(12, 16), { b: '#fff6e0', n: '#2b2230' }); n.vela(54, -17.2, 18, 10.4, cu(6, 12), { b: '#fff6e0', n: '#2b2230' }); o.bandera(0, 68, -18, 12, 5, N, { mastil: 7, colorMastil: N, franjas: [B, N] });
  // mascarón: el caballo blanco
  torno(o, 0, 6.6, 25.4, [[2.4, 0], [4, 2.2], [4.6, 3.2], [3.6, 3.8]], ORO, 10);
  o.girado(2.4, 9.8, 26, -.42, -.3, 0, () => perfil(o, ['......w.w.........', '......wwww........', '....nwwwwwww......', '...nnwwwwwwwww....', '..nnwwwwkwwwgww...', '..nnwwwwwwwwgwwww.', '.nnwwwwwwwwwgwwwww', '.nnwwwwwwwwwgwwwkw', '.nnwwwwwgg..gwwwww', 'nnwwwwwg.....wwww.', 'nnwwwww...........', 'nnwwwwww..........', '.nnwwwwww.........', '.nnwwwwwww........', '..nwwwwwwww.......', '..wwwwwwwwww......', '.gggggggggggg.....'], { w: '#4a3d5e', n: '#fff3d8', k: '#fff8e8', g: ORO }, 1, { w: 3, n: 2, k: 3.4, g: 3.6 }));
  for (const s of [1, -1]) farol(o, s * 6.8, 24, -11); n.engalanar(65, 53.4, 25, 34, 29, -17.4, [B, N, '#c23b2e']); n.halos.push([0, 17, -9, 32, '#ffc870']);
  return n.fin(['OPEN', 'CHESS'], N, B);
}

/** Los cinco, de oeste a este, en el orden de AMARRES. */
export const flota = (): Barco[] => [finales(), cisne(), corral(), nomada(), ajedrez()];
