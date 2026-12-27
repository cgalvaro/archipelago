// Studies: ICAI en Madrid, la capilla de Boston University, la bandera de la beca y el laboratorio del TFG.
import * as THREE from 'three';
import { M, Obra, type Op } from '../motor/obra';
import { matMundo } from '../motor/materiales';
import { ponerGente as poner, type Figurante } from '../mundo/gente';
import { azar } from '../mundo/mapa';
import type { IslaHecha } from './tipos';

type V3 = [number, number, number];
const TAU = Math.PI * 2;

// ───────────────────────── herramientas ─────────────────────────

/** Hueco en un muro. al: flecha del arco (0 = dintel recto). ap: apuntado. */
interface Hueco { x: number; w: number; y: number; h: number; al?: number; ap?: boolean }
const flecha = (a: Hueco) => a.al ?? (a.ap ? a.w * .85 : a.w / 2);
const altoArco = (a: Hueco, x: number) => { const u = Math.min(1, Math.abs(x - a.x) / (a.w / 2)), f = flecha(a); return a.y + a.h - (a.ap ? f * Math.pow(u, 1.7) : f * (1 - Math.sqrt(1 - u * u))); };

/** Muro que mira al sur con huecos de verdad: cara delantera y el grueso del muro por dentro de cada hueco. */
function muro(o: Obra, x0: number, x1: number, y0: number, arriba: number | ((x: number) => number), z: number, huecos: Hueco[], prof: number, color: string, op: Op = {}, jamba = color, cortes: number[] = []) {
  const T = typeof arriba === 'number' ? () => arriba : arriba, pasos = 8;
  const pano = (a: number, b: number) => { const c = [a, ...cortes.filter(k => k > a + .01 && k < b - .01), b]; for (let i = 0; i + 1 < c.length; i++) o.cara([[c[i], y0, z], [c[i + 1], y0, z], [c[i + 1], T(c[i + 1]), z], [c[i], T(c[i]), z]], color, op); };
  let x = x0;
  for (const h of [...huecos].sort((a, b) => a.x - b.x)) {
    const a = h.x - h.w / 2, b = h.x + h.w / 2, n = flecha(h) ? pasos : 1; if (a > x + .01) pano(x, a);
    if (h.y > y0 + .01) { o.cara([[a, y0, z], [b, y0, z], [b, h.y, z], [a, h.y, z]], color, op); o.cara([[a, h.y, z], [b, h.y, z], [b, h.y, z - prof], [a, h.y, z - prof]], jamba, op); }
    for (let i = 0; i < n; i++) {
      const p = a + h.w * i / n, q = a + h.w * (i + 1) / n, yp = altoArco(h, p), yq = altoArco(h, q);
      o.cara([[p, yp, z], [q, yq, z], [q, T(q), z], [p, T(p), z]], color, op);
      o.cara([[p, yp, z - prof], [q, yq, z - prof], [q, yq, z], [p, yp, z]], jamba, op);
    }
    const ya = altoArco(h, a), yb = altoArco(h, b);
    o.cara([[a, h.y, z], [a, h.y, z - prof], [a, ya, z - prof], [a, ya, z]], jamba, op);
    o.cara([[b, h.y, z - prof], [b, h.y, z], [b, yb, z], [b, yb, z - prof]], jamba, op);
    x = b;
  }
  if (x < x1 - .01) pano(x, x1);
}
/** Fondo plano de un hueco. */
const fondo = (o: Obra, h: Hueco, z: number, color: string, op: Op = {}) => o.cara([[h.x - h.w / 2, h.y, z], [h.x + h.w / 2, h.y, z], [h.x + h.w / 2, h.y + h.h, z], [h.x - h.w / 2, h.y + h.h, z]], color, op);

/** Sector de anillo mirando al sur (dovelas, sobrearcos, ruedas). z = cara delantera, g = grueso hacia atrás. */
function aro(o: Obra, x: number, y: number, z: number, r: number, g: number, prof: number, color: string, a0 = 0, a1 = Math.PI, n = 8, op: Op = {}, dentro = false) {
  const p = (a: number, q: number, zz: number): V3 => [x + Math.cos(a) * q, y + Math.sin(a) * q, zz];
  for (let i = 0; i < n; i++) {
    const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n;
    o.cara([p(a, r, z), p(a, r + g, z), p(b, r + g, z), p(b, r, z)], color, op);
    o.cara([p(a, r + g, z), p(a, r + g, z - prof), p(b, r + g, z - prof), p(b, r + g, z)], color, op);
    if (dentro) { o.cara([p(b, r, z), p(b, r, z - prof), p(a, r, z - prof), p(a, r, z)], color, op); o.cara([p(b, r, z - prof), p(b, r + g, z - prof), p(a, r + g, z - prof), p(a, r, z - prof)], color, op); }
  }
}
/** Moldura que sigue un arco apuntado. */
function molduraApuntada(o: Obra, a: Hueco, z: number, g: number, prof: number, color: string, op: Op = {}) {
  const n = 12; let ant: [number, number] | null = null;
  for (let i = 0; i <= n; i++) { const x = a.x - a.w / 2 + a.w * i / n, p: [number, number] = [x, altoArco(a, x)]; if (ant) o.barra([ant[0], ant[1], z], [p[0], p[1], z], g, color, op); ant = p; }
  for (const s of [-1, 1]) o.caja(a.x + s * a.w / 2, a.y, z, g, altoArco(a, a.x + a.w / 2) - a.y, prof, color, op);
}
/** Prisma de planta cualquiera (puntos en sentido horario vistos desde arriba, x este z sur → la cara mira fuera). */
function prisma(o: Obra, pts: [number, number][], y: number, h: number, color: string, op: Op = {}, tapa = color, opTapa: Op = op) {
  const n = pts.length;
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; o.cara([[a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + h, b[1]], [a[0], y + h, a[1]]], color, op); }
  o.cara(pts.map(p => [p[0], y + h, p[1]] as V3), tapa, opTapa);
}
/** Estrella de cinco puntas con facetas, centrada, mirando al sur y al norte. */
function estrella(o: Obra, R: number, g: number, claro: string, oscuro: string, op: Op = {}) {
  const p = (i: number): V3 => { const r = i % 2 ? R * .42 : R, a = Math.PI / 2 + i * Math.PI / 5; return [Math.cos(a) * r, Math.sin(a) * r, 0]; };
  for (let i = 0; i < 10; i++) { const a = p(i), b = p(i + 1), c = i % 2 ? oscuro : claro; o.cara([[0, 0, g], a, b], c, op); o.cara([[0, 0, -g], b, a], c, op); }
}
const suelto = (fn: (o: Obra) => void, x: number, y: number, z: number) => { const o = new Obra(); fn(o); const m = new THREE.Mesh(o.geometria(), matMundo); m.position.set(x, y, z); return m; };
/** Losa fina pegada al suelo. */
const losa = (o: Obra, x0: number, x1: number, z0: number, z1: number, color: string, mat: number = M.losa, alto = .5) => o.caja((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, alto, z1 - z0, color, { mat });
const ojival = (o: Obra, x: number, y: number, z: number, w: number, h: number, piedra: string, vidrio: string, op: Op) => { o.arco(x, y - .6, z, w + 1.8, h + 1.7, piedra, { apuntado: true }); o.arco(x, y, z + .3, w, h, vidrio, { apuntado: true, ...op }); };

// ───────────────────────── mobiliario del campus ─────────────────────────

/** Figurante con ojos: de cerca se le ve la cara. */
function ponerGente(o: Obra, p: Figurante) { if (!poner(o, p)) return; o.en(p.x, p.y, p.z, p.rot ?? 0, () => { for (const s of [-.8, .8]) o.caja(s, p.sentado ? 9.7 : 9.5, 1.55, .6, .8, .2, '#1a1626'); }); }
/** Plátano de paseo sin hojas, como los de la calle de la foto. */
function platano(o: Obra, x: number, z: number, e: number, k0: number) {
  const rama = (a: V3, dx: number, dy: number, dz: number, g: number, n: number, k: number) => { const b: V3 = [a[0] + dx, a[1] + dy, a[2] + dz]; o.barra(a, b, g, k % 3 ? '#a58f7c' : '#8d7768'); if (n) for (const s of [-1, 1]) { const q = azar(k * 13 + s, k0) * .5 + .45; rama(b, dx * .5 + s * dy * q * .7, dy * .72, dz * .5 + (azar(k, k0 + s) - .5) * dy * .8, g * .66, n - 1, k * 2 + s); } };
  o.en(x, 0, z, 0, () => { o.caja(0, .4, 0, 5, .4, 5, '#8a6a52'); rama([0, 0, 0], .3, 15, 0, 1.5, 0, 1); rama([.3, 15, 0], -.8, 9, .5, 1.05, 2, 2); rama([.3, 13, 0], 2.6, 7, -.6, .85, 1, 5); }, e);
}

function moto(o: Obra, x: number, z: number, rot: number, color: string, scooter = false) {
  o.en(x, .5, z, rot, () => {
    for (const s of [-1, 1]) { o.girado(0, 1.9, s * 3.7, 0, 0, Math.PI / 2, () => { o.cil(0, -.55, 0, 1.9, 1.1, '#17182a', { n: 9 }); o.cil(0, -.7, 0, .9, 1.4, '#aab1c8', { n: 6 }); }); }
    o.caja(0, 2, 0, 1.6, 1.8, 3.4, '#3a3d55'); o.caja(0, 3.4, .9, 2, 1.7, 3, color); o.caja(0, 3.6, -2.2, 1.8, 1.1, 3.6, color); o.caja(0, 4.7, -1.6, 1.9, .7, 4, '#20223a');
    o.barra([0, 2, 3.7], [0, 6.4, 2.3], .7, '#aab1c8'); o.caja(0, 6.2, 2.3, 4.4, .6, .6, '#20223a'); o.caja(0, 5, 3, 1.7, 1.5, .8, color); o.caja(0, 5.1, 3.5, 1, .9, .3, '#fff3c4', { luz: .7, fase: -1 }); o.caja(0, 4.2, -4.2, 1.1, .7, .4, '#ff3b4a', { luz: -.3 });
    if (scooter) { o.caja(0, 5.2, -3.6, 2.6, 2.2, 2.4, '#262a44'); o.girado(0, 6.4, 3, -.5, 0, 0, () => o.caja(0, 0, 0, 2.4, 2.6, .3, '#bfe4f2')); o.caja(0, 1.6, 2, 2.4, 3.4, .5, color); }
    else o.barra([.9, 1.6, -3.6], [.9, 2.2, 0], .7, '#d9dced');
  });
}
function bici(o: Obra, x: number, z: number, rot: number, color: string) {
  o.en(x, 0, z, rot, () => {
    for (const s of [-1, 1]) { aro(o, s * 3.1, 2.3, .2, 1.8, .5, .4, '#1b1d30', 0, TAU, 9, {}, true); o.barra([s * 3.1 - 1.8, 2.3, 0], [s * 3.1 + 1.8, 2.3, 0], .2, '#b8bfd6'); o.barra([s * 3.1, .5, 0], [s * 3.1, 4.1, 0], .2, '#b8bfd6'); }
    o.barra([-3.1, 2.3, 0], [-.4, 2, 0], .45, color); o.barra([-.4, 2, 0], [-1.3, 5.2, 0], .45, color); o.barra([-.4, 2, 0], [2.3, 4.9, 0], .5, color); o.barra([-1.1, 4.7, 0], [2.3, 4.9, 0], .45, color); o.barra([-3.1, 2.3, 0], [-1.1, 4.7, 0], .4, color); o.barra([3.1, 2.3, 0], [2.1, 6, 0], .45, color);
    o.caja(-1.4, 5.1, 0, 1.9, .6, 1, '#2a1a12'); o.caja(2.2, 5.9, 0, .6, .5, 3, '#20223a');
  });
}
function banco(o: Obra, x: number, z: number, rot = 0, w = 13) {
  o.en(x, .3, z, rot, () => { for (const s of [-1, 1]) { o.caja(s * (w / 2 - 1.4), 0, 0, .9, 3.3, 3.4, '#2b2f4c'); o.caja(s * (w / 2 - 1.4), 3.2, -1.7, .9, 4, .7, '#2b2f4c'); } for (let k = 0; k < 3; k++) o.caja(0, 3.3, 1 - k * 1.2, w, .6, .95, '#b9793f'); for (let k = 0; k < 2; k++) o.caja(0, 4.9 + k * 1.5, -1.6, w, 1.05, .5, '#b9793f'); });
}
/** Estudiante sentado en la hierba. */
function enHierba(o: Obra, x: number, z: number, rot: number, ropa: string, cosa?: 'libro' | 'portatil') {
  ponerGente(o, { x, y: -3.1, z, rot, ropa, sentado: true });
  o.en(x, 0, z, rot, () => { if (cosa === 'portatil') { o.caja(0, 2, 2.6, 3, .3, 2, '#c3cae0'); o.girado(0, 2.2, 3.6, .3, 0, 0, () => { o.caja(0, 0, 0, 3, 2.1, .3, '#c3cae0'); o.caja(0, .25, -.2, 2.5, 1.6, .15, '#8fe3ff', { luz: 1.7 }); }); } else if (cosa === 'libro') { o.girado(-.8, 3.3, 2.9, -.5, 0, .2, () => o.caja(0, 0, 0, 1.6, .3, 2.1, '#fff6e2')); o.girado(.8, 3.3, 2.9, -.5, 0, -.2, () => o.caja(0, 0, 0, 1.6, .3, 2.1, '#fff6e2')); } });
}
function sombrilla(o: Obra, x: number, y: number, z: number, c: string) {
  o.caja(x, y, z, .6, 17, .6, '#eef2ff'); o.cil(x, y + 14, z, 5.8, 3, c, { n: 8, r2: .3 }); o.cil(x, y + 13.4, z, 5.8, .6, '#fff6e2', { n: 8 }); o.cil(x, y + 4.4, z, 2.3, .5, '#f6ecd6', { n: 8 });
  for (const s of [-1, 1]) { o.caja(x + s * 3.6, y + 1.8, z, 1.7, .5, 1.7, '#c8553d'); o.caja(x + s * 3.6, y, z, .5, 1.8, .5, '#2b2f4c'); o.caja(x + s * 4.3, y + 2.2, z, .3, 2, 1.7, '#c8553d'); }
}
function seto(o: Obra, x: number, z: number, w: number, d: number, h = 3.4) { o.caja(x, 0, z, w, h, d, '#2f8f49', { mat: M.hoja }); o.caja(x, h, z, w - .8, .7, d - .8, '#4bb565', { mat: M.hoja }); }

// ───────────────────────── 1. ICAI ─────────────────────────

const PC = '#eed9b2', PC2 = '#f8ebcd', PCo = '#cfb384', LAD = '#b9472f', LADo = '#96351f', TUR = '#2cbfbd', TURo = '#148a92', AZ = '#1f3f94';

/** Un cuerpo de tres ventanas altas con sus arcos de ladrillo. x = centro; el plano de fachada es z = 0. */
function trio(o: Obra, x: number, w: number, k: number) {
  const P: Op = { mat: M.piedra }, L: Op = { mat: M.ladrillo }, xs = [-4.7, 0, 4.7], a = 3.3;
  const altas = xs.map(q => ({ x: x + q, w: a, y: 5.6, h: 9.6, al: 0 })), bajas = xs.map((q, i) => ({ x: x + q, w: a, y: 16.6, h: i === 1 ? 4.6 : 3.7 }));
  muro(o, x - w / 2, x + w / 2, 4.5, 16, 0, altas, 1.8, PC, P, PCo); muro(o, x - w / 2, x + w / 2, 16, 26, 0, bajas, 1.8, PC, P, PCo);
  altas.forEach((h, i) => {
    fondo(o, h, -1.7, '#2a6c74', { luz: 1, fase: ((k * 3 + i) * .37) % 1 }); o.caja(h.x, 5.6, -1.4, .5, 9.6, .4, '#e8dcc0'); o.caja(h.x, 11.6, -1.4, a, .5, .4, '#e8dcc0');
    for (let b = 0; b < 4; b++) o.caja(h.x - 1.2 + b * .8, 5.8, -.35, .22, 8.6, .22, '#1c1f33'); for (const y of [6.6, 9.8, 13]) o.caja(h.x, y, -.35, a, .28, .3, '#1c1f33');    // reja
    o.caja(h.x, 4.7, .5, a + 1, .9, 1.4, PC2, P); o.caja(h.x, 15.3, .25, a + .5, .8, .7, PC2);
  });
  bajas.forEach((h, i) => {
    fondo(o, h, -1.7, '#2f7f86', { luz: 1, fase: ((k * 5 + i) * .29) % 1 }); o.caja(h.x, 16.6, -1.4, .4, 4.4, .4, '#e8dcc0'); o.caja(h.x, 18.2, -1.4, a, .4, .4, '#e8dcc0');
    const yy = h.y + h.h - a / 2; aro(o, h.x, yy, .75, a / 2, 1.35, .75, LAD, 0, Math.PI, 8, L); for (let d = 0; d < 5; d++) { const t = Math.PI * (d + .5) / 5; o.girado(h.x + Math.cos(t) * (a / 2 + .7), yy + Math.sin(t) * (a / 2 + .7), .5, 0, 0, t, () => o.caja(0, -.16, 0, 1.4, .32, .7, LADo)); }
    o.caja(h.x, h.y - .7, .5, a + .6, .7, 1.2, PC2);
  });
  for (const q of [-7.1, -2.35, 2.35, 7.1]) o.caja(x + q, 16.7, .3, Math.abs(q) > 5 ? 1.7 : 1.3, 2.5, .7, LAD, L);                   // salmeres de ladrillo
  const yc = 10.4; aro(o, x, yc, 1.15, 12.7, 1.9, 1.15, LAD, Math.PI * .315, Math.PI * .47, 5, L); aro(o, x, yc, 1.15, 12.7, 1.9, 1.15, LAD, Math.PI * .53, Math.PI * .685, 5, L);     // el gran sobrearco, partido por la clave
  aro(o, x, yc, 1.4, 14.6, .5, 1.4, PC2, Math.PI * .31, Math.PI * .69, 9); o.caja(x, 22.4, .7, 1.9, 3.1, 1.5, PC2, P);
}
function balaustrada(o: Obra, x0: number, x1: number, y: number, z: number) {
  const w = x1 - x0, c = (x0 + x1) / 2, n = Math.floor(w / 1.7); o.caja(c, y, z, w, .8, 1.6, PC2); o.caja(c, y + 3.3, z, w, .9, 1.7, PC2);
  for (let i = 0; i < n; i++) o.caja(x0 + (i + .5) * w / n, y + .8, z, .85, 2.5, .8, i % 2 ? LAD : '#c9573c');
}
function pinaculo(o: Obra, x: number, y: number, z: number) {
  o.caja(x, y, z, 2.8, 1, 2.8, PC2); o.caja(x, y + 1, z, 2.1, 4, 2.1, LAD, { mat: M.ladrillo }); o.caja(x, y + 5, z, 3, .8, 3, PC2); o.caja(x, y + 5.8, z, 1.7, 1.1, 1.7, LAD); o.cil(x, y + 6.9, z, 1.5, 2.2, PC2, { n: 6, r2: .2 }); o.bola(x, y + 9.3, z, .65, PC2, { n: 6 });
}
function icai(o: Obra, S: THREE.Object3D[]) {
  const P: Op = { mat: M.piedra }, L: Op = { mat: M.ladrillo };
  // ala histórica: fachada en z = -8, de x = -139 a x = -26
  o.en(-82.5, 0, -8, 0, () => {
    o.caja(0, -10, -9.4, 113, 14.5, 15.2, PCo, P); o.caja(-28.5, 4.5, -9.6, 56, 21.6, 14.4, PC, P);                                              // cimiento y cuerpo oeste
    for (const s of [-1, 1]) { o.caja(s * 32.6, 0, .5, 48, 3.4, 1.4, '#c9a58a', P); o.caja(s * 32.6, 3.4, .3, 48, 1.1, 1.1, PC2); }                 // zócalo de granito
    for (let i = 0; i < 12; i++) if (i !== 5 && i !== 6) o.caja(-52 + i * 9.4, 1.2, 1.3, 2.4, .9, .2, '#5b4a48');                                 // respiraderos
    [-48.5, -32.5, -16.5, 16.5, 32.5, 48.5].forEach((x, k) => trio(o, x, 16, k));
    for (const x of [-56.3, -40.5, -24.5, 24.5, 40.5, 56.3]) { o.caja(x, 0, .5, 1.9, 24, 1.3, PC2, P); o.caja(x, 24, .6, 2.7, 2, 1.7, PC2); pinaculo(o, x, 27.6, .1); }
    for (const s of [-1, 1]) { o.caja(s * 32.6, 25.4, .2, 48.6, .8, 1.6, PCo); for (let i = 0; i < 24; i++) o.caja(s * 32.6 - 23.5 + i * 2.04, 24.7, .6, .9, .9, 1, PC2); o.caja(s * 32.6, 26.2, .3, 49.4, 1.4, 2.6, PC2); }     // cornisa con canecillos
    for (const [a, b] of [[-55.2, -41.6], [-39.4, -25.6], [-23.4, -11], [11, 23.4], [25.6, 39.4], [41.6, 55.2]]) balaustrada(o, a, b, 27.6, .1);
    // portada
    o.caja(0, 4.5, -10, 17, 22, 12, PC, P);
    const puerta: Hueco = { x: 0, w: 8, y: 2, h: 15.4 }; muro(o, -10, 10, 0, 27, 2.2, [puerta], 4.6, PC2, P, PCo, [0]); for (const s of [-1, 1]) { o.cara(s > 0 ? [[10, 0, 2.2], [10, 0, -2], [10, 27, -2], [10, 27, 2.2]] : [[-10, 0, -2], [-10, 0, 2.2], [-10, 27, 2.2], [-10, 27, -2]], PC2, P); o.caja(s * 8.2, 0, 2.7, 2.6, 21, 1.4, LAD, L); o.caja(s * 8.2, 0, 2.9, 3.2, 3.4, 2, PCo, P); o.caja(s * 8.2, 21, 2.9, 3.4, 1.2, 2, PC2); }
    aro(o, 0, 13.4, 3, 4, 2.2, .9, LAD, 0, Math.PI, 12, L); aro(o, 0, 13.4, 3.3, 6.2, .6, 1.2, PC2, 0, Math.PI, 12); o.caja(0, 17, 3, 1.8, 3.4, 1.6, PC2);
    fondo(o, { x: 0, w: 8, y: 2, h: 15.4 }, -2.3, '#ffca7a', { luz: 1.6 }); o.caja(0, 2, -2, 4.2, 9.5, .3, '#e8a24a', { luz: 1.6 }); for (const s of [-1, 1]) { o.en(s * 4, 2, 1.4, s * .95, () => { o.caja(-s * 1.9, 0, 0, 3.8, 10, .5, '#6b3f22', { mat: M.tabla }); o.caja(-s * 1.9, 5, .35, 2.6, 3.6, .2, '#ffdf9a', { luz: 1.5 }); }); }
    o.caja(0, 12, -.5, 8, .6, .6, '#3a2417'); o.caja(0, 11, .2, 2, 2.4, 2, '#ffe3a0', { luz: -.5 }); for (let k = 0; k < 3; k++) o.caja(0, 0, 4.2 - k * .9 + .6, 13 - k * 1.6, .8 + k * .6, 2, '#d8c2a0', P);
    o.caja(0, 27, 0, 21.6, 1.4, 6, PC2); o.caja(0, 28.4, -.4, 18, 10.4, 3.6, PC, P); for (const s of [-1, 1]) { o.caja(s * 9.4, 28.4, 0, 2.2, 10.4, 4.6, LAD, L); pinaculo(o, s * 9.4, 39.8, 0); }
    o.caja(0, 38.8, -.2, 22, 1.2, 5.4, PC2); o.caja(0, 29.6, 1.5, 15.6, 8, .5, '#243063'); o.texto('ICAI', 0, 30.7, 2, 1.16, '#ffe08a', { luz: -.55 });
    aro(o, 0, 40, 1.6, 0, 5.2, 3, PC2, 0, Math.PI, 10, P); aro(o, 0, 40, 1.9, 3.4, 1, .4, LAD, 0, Math.PI, 10); o.caja(0, 45, .2, 2, 2.4, 2, LAD, L); o.bola(0, 48.4, .2, 1.4, '#ffd23f', { n: 6 });
    // cubierta oeste: terraza con estudiantes
    o.caja(-28.5, 26, -9.6, 56, .7, 15, '#cf7f55', { mat: M.losa }); balaustrada(o, -56, -11, 26.7, -16.4);
    [[-49, '#c8553d'], [-34, '#ffd23f'], [-19, '#2cbfbd']].forEach(([x, c]) => sombrilla(o, x as number, 26.7, -7, c as string));
    for (const [x, z, r] of [[-52.6, -7, 1.57], [-30.4, -7, -1.57], [-22.6, -7, 1.57]]) ponerGente(o, { x, y: 25.4, z, rot: r, sentado: true }); ponerGente(o, { x: -41, y: 26.7, z: -5, rot: .4 }); ponerGente(o, { x: -26.5, y: 26.7, z: -10, rot: 1 }); ponerGente(o, { x: -43.6, y: 26.7, z: -8.6, rot: 1.2 });
    for (let i = 0; i < 5; i++) { o.caja(-53 + i * 9, 26.7, -14, 6, 2, 2.4, '#a5532f'); o.caja(-53 + i * 9, 28.6, -14, 5.4, 1.8, 1.8, '#3cae59', { mat: M.hoja }); }
    // taller de máquinas bajo cubierta de cristal, al este
    const y0 = 21; o.caja(32.8, 4.5, -9.6, 47.4, y0 - 4.5, 14.4, PC, P); o.caja(32.8, y0, -9.6, 46.4, .6, 14, '#a9713f', { mat: M.tabla, luz: 1.2 }); o.caja(32.8, y0, -16.6, 47, 12, .8, '#33457e', { luz: 1.3 });
    for (const s of [9.6, 56]) o.caja(s, y0, -9.6, .9, 9, 14.6, PC, P); o.caja(32.8, y0, -1.9, 46, 5, .5, PCo);
    const yb = 29, yc = 43; for (let i = 0; i <= 8; i++) { const x = 10 + i * 5.7; o.barra([x, yb, -2.2], [x, yc, -9.6], .7, '#1f7f78'); o.barra([x, yb + 2, -16.4], [x, yc, -9.6], .7, '#1f7f78'); if (i % 2 === 0) o.barra([x, yb + 3.4, -4.6], [x, yb + 3.4, -14.8], .5, '#1f7f78'); }
    o.caja(32.8, yc - .3, -9.6, 47, 1.1, 1.5, '#135f5c'); o.caja(32.8, yb - .4, -2, 47, .9, 1.1, '#135f5c'); o.caja(32.8, yb + 1.6, -16.4, 47, .9, 1, '#135f5c'); for (const t of [.35, .7]) o.caja(32.8, yb + (yc - yb) * t, -2.2 - 7.4 * t, 46, .4, .5, '#1f7f78');
    o.cara([[10, yb + 1.6, -16.6], [55.6, yb + 1.6, -16.6], [55.6, yc, -9.9], [10, yc, -9.9]], '#2f4076', { luz: 1.25 }, true);
    o.cristal.cara([[10, yb, -2], [55.6, yb, -2], [55.6, yc, -9.4], [10, yc, -9.4]], '#d6fbff'); o.cristal.cara([[55.6, yb, -2], [55.6, yb, -16.4], [55.6, yc, -9.6]], '#d6fbff'); o.cristal.cara([[10, yb, -16.4], [10, yb, -2], [10, yc, -9.6]], '#d6fbff');
    for (let i = 0; i < 5; i++) { o.caja(14.5 + i * 9.4, 37.6, -12, 3.6, .7, 1.4, '#fff3c4', { luz: -.6 }); o.barra([14.5 + i * 9.4, 38, -12], [14.5 + i * 9.4, 41, -11], .3, '#2b2f4c'); }
    for (const [x, c] of [[13.4, '#c8553d'], [51.6, '#3d6be0']] as [number, string][]) { o.caja(x, y0 + .6, -13.4, 5, 9.6, 3.4, c); for (let k = 0; k < 3; k++) { o.caja(x, y0 + 2 + k * 2.8, -11.6, 4, 1.8, .3, '#e8edff', { luz: 1.3 }); } }
    // turbina de cara: carcasa azul, corona de álabes que gira y generador al lado
    o.caja(23, y0 + .6, -10, 15, 2, 8, '#3c4468'); for (const q of [17.6, 28.4]) o.caja(q, y0 + 2.6, -10, 2, 5, 5, '#525b86');
    aro(o, 23, y0 + 9.8, -8.4, 6.9, 1.3, 7.2, '#4f7df0', 0, TAU, 18, { luz: 1.2 }, true); aro(o, 23, y0 + 9.8, -8, 6.9, .5, .5, '#ffe08a', 0, TAU, 18, { luz: 1.3 }); o.girado(23, y0 + 9.8, -15.8, Math.PI / 2, 0, 0, () => o.cil(0, 0, 0, 7, .4, '#1b2550', { n: 16 })); for (let k = 0; k < 8; k++) { const t = k / 8 * TAU + .2; o.caja(23 + Math.cos(t) * 7.7, y0 + 9.5 + Math.sin(t) * 7.7, -8, .6, .6, .6, '#eef2ff'); }
    o.girado(31.2, y0 + 5, -10.6, 0, 0, Math.PI / 2, () => { o.cil(0, -3, 0, 2.6, 5, '#e0a23c', { n: 10, luz: 1.2 }); for (let k = 0; k < 4; k++) o.cil(0, -2.6 + k * 1.1, 0, 2.9, .4, '#b8741c', { n: 10 }); });
    // banco del tren de engranajes
    o.caja(43, y0 + .6, -11.4, 14, 2, 3.4, '#3c4468'); for (const x of [38.4, 46.6]) o.caja(x, y0 + 2, -12.6, 1.6, 9, 1.4, '#525b86');
    ponerGente(o, { x: 34.6, y: y0 + .6, z: -5.4, rot: 0, ropa: '#ff9f3a' }); ponerGente(o, { x: 53, y: y0 + .6, z: -6, rot: 0, ropa: '#3d6be0' });
  });
  // piezas del taller que giran (en coordenadas de la isla)
  const rotor = suelto(q => { for (let k = 0; k < 14; k++) q.girado(0, 0, 0, 0, 0, k / 14 * TAU, () => q.girado(3.9, 0, 0, .75, 0, 0, () => q.caja(0, -.7, 0, 5.4, 1.4, .3, k % 2 ? '#fff6dc' : '#b9c8ee', { luz: 1.3 }))); q.girado(0, 0, 0, Math.PI / 2, 0, 0, () => { q.cil(0, -.8, 0, 2, 1.6, '#ffb52e', { n: 10, luz: 1.2 }); q.cil(0, .8, 0, 2, 2, '#e0536b', { n: 10, r2: .3, luz: 1.2 }); }); }, -82.5 + 23, 30.8, -18.2);
  const rueda = (R: number, n: number, c: string, c2: string) => (g: Obra) => { aro(g, 0, 0, .8, R - 1.5, 1.5, 1.6, c, 0, TAU, 16, {}, true); for (let i = 0; i < n; i++) g.girado(0, 0, 0, 0, 0, i / n * TAU, () => g.caja(R + .5, -.55, 0, 1.4, 1.1, 1.5, c)); for (let i = 0; i < 3; i++) g.girado(0, 0, 0, 0, 0, i / 3 * Math.PI, () => g.caja(0, -.5, 0, R * 1.7, 1, .9, c2)); aro(g, 0, 0, 1.1, .5, 1.2, 2.2, c2, 0, TAU, 8, {}, true); };
  const e1 = suelto(rueda(5.2, 16, '#ffb52e', '#c97a1e'), -82.5 + 40.4, 30.6, -18.6), e2 = suelto(rueda(3, 9, '#e0536b', '#a8324b'), -82.5 + 48.4, 34, -18.6);
  S.push(rotor, e1, e2);

  // edificio moderno de cristal turquesa: z de -34 a -62
  const NL: Op = { mat: M.vidrio, luz: .002 }, x0 = -131, x1 = -39, zF = -34, H = 62, cx = (x0 + x1) / 2, W = x1 - x0;
  o.caja(cx, -10, -48, W, H + 10, 28, TUR, NL); o.caja(cx, 0, -20 - 13, W, 26, 1, TURo);
  const vent = (x: number, y: number, f: number) => { o.caja(x, y, zF + .35, 4.5, 5.6, 1, AZ, { luz: .7, fase: f }); o.caja(x - .9, y + .7, zF + .95, 1.5, 4.2, .3, '#3d68c8', { luz: .7, fase: f }); o.caja(x, y + 3.6, zF + .95, 4.5, .35, .4, '#7fe9e4'); };
  for (let f = 0; f < 4; f++) { const y = 25 + f * 9.4; for (let g = 0; g < 5; g++) for (let v = 0; v < 3; v++) vent(x0 + 5.2 + g * 18.2 + v * 4.9, y, azar(g * 7 + v, f * 13)); o.caja(cx, y - 1.4, zF + .3, W, .5, .8, TURo); o.caja(cx, y + 6.4, zF + .3, W, .4, .7, '#7fe9e4'); }
  for (let k = 0; k < 26; k++) o.caja(x0 + 2.5 + Math.floor(azar(k, 3) * 20) * 4.52, 21 + Math.floor(azar(k, 4) * 4) * 9.4 + (k % 2 ? 1 : 2.8), zF + .1, 4.2, k % 2 ? 2.4 : 1.6, .5, ['#5fe0da', '#8ff0e6', '#22a9ac'][k % 3]);
  for (let i = 0; i <= 10; i++) o.caja(x0 + i * W / 10, 20, zF + .3, .45, H - 20, .7, i % 2 ? TURo : '#1ba3a6');
  for (const [xx, s] of [[x1, 1], [x0, -1]] as [number, number][]) for (let f = 0; f < 5; f++) for (let v = 0; v < 4; v++) o.caja(xx + s * .2, 15.6 + f * 9.4, -57 + v * 6, .9, 5.6, 4.6, AZ, { luz: 1, fase: azar(v + 50, f * 3 + s) });
  o.caja(cx, H, -48, W + 1.6, 1.4, 29.6, '#dff3e4'); o.caja(cx, H + 1.4, zF - .2, W + 1, 2.6, 1, '#a9e6d4'); o.caja(cx, H + 1.4, -61.6, W + 1, 2.6, 1, '#a9e6d4'); for (const x of [x0, x1]) o.caja(x, H + 1.4, -48, 1, 2.6, 28, '#a9e6d4');
  // medianera blanca al oeste y torre de escaleras al este, con las escaleras encendidas
  o.caja(-135.6, -10, -45, 8.4, 58, 20, '#f3ecdf', { mat: M.ladrillo }); o.caja(-135.6, 48, -45, 9.4, 1.4, 21, '#d9cdb8'); for (let f = 0; f < 3; f++) o.caja(-135.6, 28 + f * 6.4, -34.8, 2.4, 3.6, .6, '#2c3c66', { luz: 1 });
  o.caja(-32.4, -10, -51, 12.6, 82, 14, LAD, L); for (const s of [-37.9, -26.9]) o.caja(s, -10, -41, 1.6, 82, 7, LAD, L); o.caja(-32.4, 70, -46, 14.4, 2, 19, PC2); o.caja(-32.4, 72, -47, 9, 4, 10, '#8b93ad', { mat: M.chapa });
  o.caja(-32.4, 0, -43.8, 9.6, 70, .6, '#ffe7b8', { luz: 1.45 }); for (let f = 0; f < 7; f++) { const y = f * 9.6 + 2; o.caja(-32.4, y, -41.4, 9.6, .8, 5.2, '#fff6df', { luz: 1.3 }); for (let k = 0; k < 7; k++) o.caja(-36 + (f % 2 ? 6 - k : k) * 1.2, y + 1 + k * 1.2, -41.2, 1.3, .7, 3.2, '#c8553d', { luz: 1.3 }); o.caja(-32.4, y - .3, -37.7, 9.6, .7, .5, '#2b3a5e'); }
  o.cristal.caja(-32.4, 0, -38, 9.6, 70, .3, '#bfe9ff'); o.caja(-32.4, 0, -37.7, .5, 70, .5, '#2b3a5e'); ponerGente(o, { x: -30, y: 41.2, z: -40.4 });
  azotea(o, S, x0, x1, H + 1.4);
}
function azotea(o: Obra, S: THREE.Object3D[], x0: number, x1: number, y: number) {
  o.caja((x0 + x1) / 2, y, -48, x1 - x0 - 1, .4, 26.6, '#b9c4d6', { mat: M.losa });
  // letras grandes
  o.caja(-82, y + 4.6, -37.6, 33, 12.6, .7, '#1c2a5c'); o.caja(-82, y + 17, -37.4, 34, .8, 1.2, '#eef2ff'); o.texto('ICAI', -82, y + 5.2, -36.6, 2.2, '#f2fbff', { luz: -.3, grosor: 1 }); for (const x of [-95, -87.5, -76.5, -69]) { o.barra([x, y, -39.6], [x, y + 9, -37.4], .6, '#3a4262'); } o.caja(-82, y + 4, -36.8, 32, .8, .9, '#3a4262'); for (const x of [-96, -82, -68]) o.caja(x, y, -36.8, .9, 4.4, .9, '#3a4262');
  // placas solares
  for (let f = 0; f < 3; f++) for (let c = 0; c < 3; c++) { const x = -124.5 + c * 8.6, z = -38.5 - f * 7.4; o.girado(x, y + 2.6, z, .55, 0, 0, () => { o.caja(0, 0, 0, 7.8, .5, 5.6, '#e6ecf8'); o.caja(0, .5, 0, 7.3, .15, 5.1, '#22408f'); for (const k of [-1.9, 0, 1.9]) o.caja(k, .62, 0, .22, .1, 5.1, '#7fa6ec'); o.caja(0, .62, 0, 7.3, .1, .22, '#7fa6ec'); }); for (const s of [-3, 3]) { o.caja(x + s, y, z - 1.8, .5, 3.4, .5, '#6c7694'); o.caja(x + s, y, z + 1.8, .5, 1.6, .5, '#6c7694'); } }
  // climatización: dos torres con ventiladores que giran
  for (const x of [-60.5, -47.5]) { o.caja(x, y + .8, -43, 10.5, 6, 9, '#dbe2f0', { mat: M.chapa }); o.caja(x, y, -43, 9.5, .8, 8, '#3a4262'); o.caja(x, y + 2, -38.4, 8.4, 3.4, .3, '#7a85a3', { mat: M.chapa }); o.cil(x, y + 6.8, -43, 3.7, 1, '#8b95b3', { n: 12 }); o.cil(x, y + 7.6, -43, 3.2, .3, '#262b48', { n: 12 }); const v = suelto(q => { for (let k = 0; k < 4; k++) q.en(0, 0, 0, k * Math.PI / 2, () => q.girado(1.6, 0, 0, .4, 0, 0, () => q.caja(0, 0, 0, 2.8, .3, 1.3, '#eef2ff'))); q.caja(0, -.2, 0, .9, .8, .9, '#ff9f3a'); }, x, y + 8.4, -43); v.userData.vel = 5 + x % 3; v.name = 'ventilador'; S.push(v); }
  // conductos, claraboyas, depósito, parabólica
  o.barra([-66, y + 1.6, -52], [-43, y + 1.6, -52], 2.4, '#c2cbdd', { mat: M.chapa }); o.barra([-54, y + 1.6, -47], [-54, y + 1.6, -52], 2, '#c2cbdd'); o.caja(-43, y, -52, 3.4, 5.4, 3.4, '#aab4ca'); o.caja(-43, y + 5.4, -52, 4.4, .8, 4.4, '#8b95b3');
  o.cil(-45, y + 2, -57.4, 3.4, 7, '#e8edff', { n: 10 }); o.cil(-45, y + 9, -57.4, 3.6, 1.8, '#c8553d', { n: 10, r2: .4 }); for (const s of [-2, 2]) o.caja(-45 + s, y, -57.4, .7, 2, .7, '#3a4262');
  for (const x of [-93, -82, -71]) { o.caja(x, y, -53, 8, 1.6, 8, '#eef2ff'); o.tejado(x, y + 1.6, -53, 7.4, 2.8, 7.4, '#8fe6ff', { mat: M.liso, luz: .9, fase: -1, hastial: '#6cc4dd' }); o.caja(x, y + 4.2, -53, .5, .5, 7.6, '#eef2ff'); }
  o.caja(-103, y, -56, 7, 9, 6, '#f3ecdf', { mat: M.ladrillo }); o.caja(-103, y + 9, -56, 8, .9, 7, '#c8553d'); o.caja(-103, y, -52.8, 3.4, 7, .3, '#3a4262'); o.caja(-103, y + 7.4, -52.6, 1.4, .8, .8, '#ffd98a', { luz: -.6 });
  o.barra([-106, y + 9, -57], [-106, y + 25, -57], .6, '#c8553d'); for (let k = 0; k < 4; k++) o.barra([-109 + k * .6, y + 14 + k * 3, -57], [-103 - k * .6, y + 14 + k * 3, -57], .35, '#eef2ff'); o.bola(-106, y + 25.4, -57, .9, '#ff3b4a', { n: 6, luz: -1 });
  o.girado(-100, y + 11.6, -55, -.7, .4, 0, () => { o.cil(0, 0, 0, .8, 1.4, '#eef2ff', { n: 10, r2: 3 }); o.caja(0, 1.4, 0, .3, 2.6, .3, '#3a4262'); });
  // aerogenerador de prácticas
  o.cil(-97, y, -44, 1.6, 1.2, '#3a4262', { n: 8 }); o.cil(-97, y + 1, -44, .9, 21, '#f4f7ff', { n: 8, r2: .55 }); o.caja(-97, y + 21.6, -43.6, 1.8, 1.8, 4.4, '#f4f7ff');
  const pala = suelto(q => { q.bola(0, 0, .5, 1.1, '#c8553d', { n: 7 }); for (let k = 0; k < 3; k++) q.girado(0, 0, 0, 0, 0, k * TAU / 3, () => { q.cara([[-.5, 0, .1], [.9, .8, .1], [.5, 10, .1], [-.1, 10, .1]], '#f4f7ff', {}, true); q.cara([[.1, 7.6, .25], [.62, 7.6, .25], [.5, 10, .25], [-.1, 10, .25]], '#ff5a4a', {}, true); }); }, -97, y + 22.5, -41); pala.name = 'pala'; S.push(pala);
}
function calle(o: Obra) {
  losa(o, -143, -24, -8, 5.5, '#dccbb4'); losa(o, -143, -24, 5.5, 6.6, '#b8ab9f', M.liso, .8); losa(o, -146, -24, 6.6, 20, '#4d5170', M.liso, .3); losa(o, -146, -24, 20, 21.2, '#b8ab9f', M.liso, .7);
  for (let x = -142; x < -28; x += 8) if (Math.abs(x + 82) > 9) o.caja(x, .2, 13, 4.4, .25, .7, '#f4f2ea'); for (let k = 0; k < 7; k++) o.caja(-89.4 + k * 2.5, .2, 13.3, 1.4, .25, 12.6, '#f4f2ea');                       // paso de cebra
  // verja baja con aspas, como la de la foto
  for (const [a, b] of [[-141, -92], [-73, -26]]) { const n = Math.round((b - a) / 6), p = (b - a) / n; o.caja((a + b) / 2, 4.4, 4.6, b - a, .4, .4, '#22263c'); o.caja((a + b) / 2, 1.1, 4.6, b - a, .3, .3, '#22263c'); for (let i = 0; i <= n; i++) { o.caja(a + i * p, .5, 4.6, .6, 4.8, .6, '#22263c'); if (i < n) { o.barra([a + i * p, 1.2, 4.6], [a + (i + 1) * p, 4.4, 4.6], .25, '#22263c'); o.barra([a + (i + 1) * p, 1.2, 4.6], [a + i * p, 4.4, 4.6], .25, '#22263c'); aro(o, a + (i + .5) * p, 2.8, 4.8, .5, .3, .3, '#22263c', 0, TAU, 6); } } }
  const C = ['#eef2ff', '#d8402f', '#2f3352', '#3d6be0', '#ffd23f', '#58c08a']; let k = 0;
  for (const x of [-137, -132.6, -128.2, -121, -116.6, -109, -104.6, -100.2, -68, -63.6, -59.2, -51, -46.6, -42.2, -34.4, -30]) moto(o, x, 10, .5 + azar(k, 9) * .15, C[k++ % 6], k % 3 === 0);
  // taxi de Madrid parado en doble fila, blanco con la franja roja
  o.en(-111, .3, 16.6, 0, () => { o.caja(0, 1.3, 0, 19, 3.4, 6.6, '#f6f7fb'); o.caja(-.8, 4.7, 0, 10.4, 3.1, 5.8, '#f6f7fb'); o.caja(-.8, 5.1, 0, 10.7, 2.1, 5.3, '#2c3c66'); o.caja(-.8, 5.1, 0, 9.6, 2.1, 6, '#2c3c66'); o.caja(-.8, 5, 0, .7, 2.4, 6.1, '#f6f7fb'); o.girado(1.6, 1.5, 3.35, 0, 0, .5, () => o.caja(0, 0, 0, 1.2, 3.1, .1, '#e0303a')); for (const s of [-1, 1]) for (const q of [-5.6, 5.6]) o.girado(q, 1.7, s * 3, Math.PI / 2, 0, 0, () => { o.cil(0, -.5, 0, 1.7, 1, '#17182a', { n: 9 }); o.cil(0, -.6, 0, .8, 1.2, '#c2cbdd', { n: 6 }); }); o.caja(-.8, 7.8, 0, 2.6, .9, 1.4, '#58ff9a', { luz: -.7 }); for (const s of [-2.2, 2.2]) { o.caja(9.5, 2.6, s, .3, 1, 1.3, '#fff3c4', { luz: -.4 }); o.caja(-9.5, 2.6, s, .3, 1, 1.3, '#ff3b4a', { luz: -.4 }); } });
  [[-123, 1], [-42, 3]].forEach(([x, k]) => platano(o, x, 2.8, .92, k));
  // señal, papeleras y el tótem gris
  o.caja(-94, .5, 3, 1, 6, 1, '#6c7694'); o.caja(-94, 6.5, 3, 5, 8.4, 1, '#f3f5fc'); o.caja(-94, 8, 3.6, 3.8, .7, .2, '#8b95b3'); o.caja(-94, 9.6, 3.6, 3.8, .7, .2, '#8b95b3'); o.caja(-94, 11.4, 3.6, 2, 2, .2, '#1ba3a6'); o.cil(-71.5, .5, 1, 1.4, 3.8, '#58708f', { n: 8 }); o.cil(-71.5, 4.2, 1, 1.6, .5, '#2b2f4c', { n: 8 });
  // corrillos en la puerta
  [[-69, -.6, -1.4], [-65.4, 1, -1.9], [-66, -2.8, .4], [-93, 0, 1.6], [-97, .6, 1.5], [-74, 2.4, 2.9], [-55, -1.6, 1.4], [-51.4, -1, -1.6], [-120, -2, 1.4], [-104, 0, .3], [-37, .4, -1.4], [-129, 1, -1.5]].forEach(([x, z, r], i) => { ponerGente(o, { x, y: .5, z, rot: r }); if (i % 2) o.en(x, .5, z, r, () => o.caja(0, 4.4, -1.9, 3, 3.8, 1.4, ['#c8553d', '#2b2f4c', '#58c08a'][i % 3])); });
}

// ───────────────────────── 2. Boston University ─────────────────────────

const B = '#ece0c6', B2 = '#fbf4e2', Bo = '#c8b894', Boo = '#a79877', PIZ = '#67738d';
function aguja(o: Obra, x: number, z: number, y: number, a: number, h: number) {
  // fuste a tramos, gabletes y pirámide con hojarasca
  o.caja(x, y, z, a, h * .3, a, B, { mat: M.piedra }); o.caja(x, y + h * .3, z, a + .9, .8, a + .9, B2); for (const [dx, dz] of [[0, a / 2 + .1], [a / 2 + .1, 0], [-a / 2 - .1, 0]]) o.caja(x + dx, y + .8, z + dz, dz ? a * .34 : .3, h * .2, dz ? .3 : a * .34, Boo);
  for (let k = 0; k < 4; k++) o.en(x, y + h * .3 + .6, z, k * Math.PI / 2, () => { const g = a / 2 + .35; o.cara([[-a / 2, 0, g], [a / 2, 0, g], [0, h * .16, g - .5]], B2); });
  for (const s of [-1, 1]) for (const t of [-1, 1]) o.cil(x + s * a * .46, y + h * .3 + .6, z + t * a * .46, a * .17, h * .17, B2, { n: 4, r2: 0 });
  const y1 = y + h * .3 + .6, hp = h * .68; o.cil(x, y1, z, a * .56, hp, B2, { n: 8, r2: .15 }); for (let k = 1; k < 6; k++) { const t = k / 6.4, r = a * .56 * (1 - t) + .25; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1]]) o.caja(x + dx * r, y1 + hp * t, z + dz * r, .75, .75, .75, Bo); }
  o.caja(x, y1 + hp - .4, z, 1, 1.4, 1, B2); o.caja(x, y1 + hp + .1, z, 2, .5, .6, B2);
}
const VID = ['#4470f0', '#e8334f', '#ffb62e', '#33c98a', '#9a55f0', '#40ccff'];
/** La vidriera: cuatro lancetas y un rosetón de paneles de color. Hueco apuntado, plano z. */
function vidriera(o: Obra, h: Hueco, z: number) {
  const c = 15, w = h.w / c, a = 1.05, n = Math.ceil(h.h / a), yr = h.y + h.h - 7.4;
  for (let i = 0; i < c; i++) for (let j = 0; j < n; j++) {
    const x = h.x - h.w / 2 + (i + .5) * w, y = h.y + (j + .5) * a; if (y - a * .2 > altoArco(h, x)) continue;
    const dr = Math.hypot(x - h.x, y - yr), an = Math.atan2(y - yr, x - h.x); let col: string;
    if (dr < 4.4) col = dr < 1.1 ? '#fff0a8' : dr < 2.6 ? (Math.floor((an + 9.42) / TAU * 8) % 2 ? '#c92f4c' : '#ffb62e') : (Math.floor((an + 9.42) / TAU * 12) % 2 ? '#2f55d8' : '#38b6e8');
    else if (y > yr - 4.6) col = (i + j) % 2 ? '#4470f0' : '#9a62ee';
    else { const l = Math.min(3, Math.floor(i / 3.75)), u = i - l * 3.75, m = j % 6, centro = u > .8 && u < 2.9; col = centro ? (m === 0 ? '#ffb62e' : m === 5 ? '#fff0a8' : m < 3 ? VID[(l * 2 + Math.floor(j / 6)) % 6] : VID[(l + 1 + Math.floor(j / 6)) % 6]) : (j % 2 ? '#3a62e8' : '#5a94ff'); }
    o.cara([[x - w / 2, y - a / 2, z], [x + w / 2, y - a / 2, z], [x + w / 2, y + a / 2, z], [x - w / 2, y + a / 2, z]], col, { luz: -.62 });
  }
  const g: Op = {}; for (const s of [-1, 0, 1]) o.caja(h.x + s * h.w / 4, h.y, z + .5, .55, yr - 4.6 - h.y + (s ? 1.6 : 0), .8, B2, g); for (let k = 1; k < 3; k++) o.caja(h.x, h.y + k * 6.1, z + .4, h.w, .35, .5, B2);
  for (let k = 0; k < 4; k++) molduraApuntada(o, { x: h.x - h.w * 3 / 8 + k * h.w / 4, w: h.w / 4 - .3, y: yr - 7.6, h: 4.2, ap: true }, z + .5, .4, .7, B2);
  aro(o, h.x, yr, z + .8, 4.2, .6, .7, B2, 0, TAU, 16, {}, true); aro(o, h.x, yr, z + .8, 1.1, .4, .6, B2, 0, TAU, 8, {}, true); for (let k = 0; k < 8; k++) { const t = k / 8 * TAU; o.barra([h.x + Math.cos(t) * 1.3, yr + Math.sin(t) * 1.3, z + .5], [h.x + Math.cos(t) * 4.3, yr + Math.sin(t) * 4.3, z + .5], .32, B2); }
}
function capilla(o: Obra) {
  const P: Op = { mat: M.piedra }, gab = (x: number) => 63 - Math.abs(x) * .62;
  o.en(48, 0, -24, 0, () => {
    // nave, naves laterales y tejados
    o.caja(0, -10, -31, 34, 58, 46, B, P); o.tejado(0, 48, -31, 37, 13, 47, PIZ, { hastial: B, matHastial: M.piedra }); for (let k = 0; k < 15; k++) { o.caja(0, 60.6, -9 - k * 3.1, .7, 2, 1.2, B2); } o.caja(0, 60.3, -31, 1.3, .8, 47, B2);
    for (const s of [-1, 1]) {
      o.caja(s * 21, -10, -32, 9, 36, 42, B, P); o.cara(s > 0 ? [[25.8, 26, -11], [25.8, 26, -53], [17, 32, -53], [17, 32, -11]] : [[-25.8, 26, -53], [-25.8, 26, -11], [-17, 32, -11], [-17, 32, -53]], PIZ, { mat: M.teja }); o.caja(s * 25.6, 25.4, -32, 1.2, 1.6, 42, B2);
      for (let k = 0; k < 4; k++) { const z = -17 - k * 9.6; o.caja(s * 26.8, -8, z, 3.4, 30, 2.6, B2, P); o.caja(s * 26.2, 22, z, 2, 6, 2, B2, P); o.cil(s * 26.2, 28, z, 1.4, 5, B2, { n: 4, r2: 0 }); o.barra([s * 26, 25, z], [s * 17, 42, z], 1.4, B2, P); o.cil(s * 17.4, 48.6, z, 1.3, 5, B2, { n: 4, r2: 0 }); }
      for (let k = 0; k < 4; k++) o.en(s * 17.3, 0, -21.8 - k * 9.6, s * Math.PI / 2, () => ojival(o, 0, 33, 0, 4.4, 12, B2, ['#3f74ea', '#c92f4c', '#ffb62e', '#2fae7a'][k], { luz: 1.8 }));
      for (let k = 0; k < 4; k++) o.en(s * 25.55, 0, -21.8 - k * 9.6, s * Math.PI / 2, () => ojival(o, 0, 9, 0, 3.4, 12, B2, '#5c4fb8', { luz: 1.7 }));
      // cuerpos laterales escalonados de la fachada
      o.caja(s * 25.5, -8, -8, 11, 41, 13, B, P); o.caja(s * 25.5, 33, -8, 12, 1.2, 14, B2); o.caja(s * 24.6, 34.2, -8.4, 9, 9, 11, B, P); o.caja(s * 24.6, 43.2, -8.4, 10, 1.2, 12, B2); for (let k = 0; k < 4; k++) o.caja(s * 24.6 - 3.7 + k * 2.5, 44.4, -3, 1.4, 1.6, 1, B2);
      o.caja(s * 25.5, 0, -1.2, 11.6, 3.4, 1.4, Bo, P); ojival(o, s * 25.6, 10, -1.3, 3, 14, B2, '#4b57c0', { luz: 1.75 }); o.caja(s * 25.6, 10, -.8, .4, 12, .3, B2); o.caja(s * 25.5, 27.4, -1.2, 11.4, .7, .8, B2);
      // contrafuertes que rematan en las agujas
      o.caja(s * 18.4, -6, -1.4, 6, 24, 8, B2, P); o.caja(s * 18.4, 18, -1.4, 6.6, .9, 8.4, Bo); o.caja(s * 18.4, 18.9, -1.7, 5.2, 18, 7, B2, P); o.caja(s * 18.4, 36.9, -1.7, 5.8, .8, 7.4, Bo); o.caja(s * 18.4, 37.7, -2, 4.6, 15, 6, B2, P); for (const y of [21, 40]) { o.arco(s * 18.4, y, 1.95 - (y > 30 ? .8 : 0), 1.8, 11, Bo, { apuntado: true }); }
      aguja(o, s * 18.4, -2, 52.7, 4.6, 27);
    }
    // gran muro del hastial: arco apuntado abocinado en tres planos
    const g1: Hueco = { x: 0, w: 24, y: 0, h: 50.5, ap: true, al: 15 }, g2: Hueco = { x: 0, w: 21, y: 0, h: 48.4, ap: true, al: 13.6 }, g3: Hueco = { x: 0, w: 18, y: 0, h: 46.4, ap: true, al: 12.2 };
    muro(o, -16, 16, 0, gab, .6, [g1], 2, B, P, B2, [0]); molduraApuntada(o, g1, .9, .9, .9, B2); muro(o, -12.4, 12.4, 0, 51, -1.4, [g2], 1.8, B2, {}, Bo); muro(o, -10.8, 10.8, 0, 49, -3.2, [g3], 2.6, B, {}, Bo); o.caja(0, 0, -8, 34, 48, 1, B, P);
    o.cara([[-16, 53, -7.5], [16, 53, -7.5], [0, 63, -7.5]].reverse() as V3[], B, P); o.cara([[16.3, gab(16), .6], [16.3, gab(16), -8], [0, 63.1, -8], [0, 63.1, .6]], Bo); o.cara([[-16.3, gab(16), -8], [-16.3, gab(16), .6], [0, 63.1, .6], [0, 63.1, -8]], Bo);
    const gv: Hueco = { x: 0, w: 14.4, y: 22.6, h: 22.6, ap: true, al: 10.4 };
    muro(o, -9.2, 9.2, 21.4, 47, -5.6, [gv], 1.2, B2, P, Bo); vidriera(o, gv, -6.6);
    muro(o, -9.2, 9.2, 4, 21.4, -5, [{ x: -4.4, w: 6, y: 4, h: 13.2, ap: true, al: 4 }, { x: 4.4, w: 6, y: 4, h: 13.2, ap: true, al: 4 }], 1.6, B2, P, Bo); o.caja(0, 20.8, -5, 18.4, .9, 1.6, B2);
    for (const s of [-1, 1]) { o.caja(s * 4.4, 4, -6.5, 6, 13.2, .4, '#ffbe63', { luz: 1.65 }); o.caja(s * 4.4, 13.4, -6, 6, .7, .8, B2); o.arco(s * 4.4, 14, -5.9, 5.6, 3, Bo, { apuntado: true }); o.caja(s * 4.4, 14.4, -5.7, 1.6, 1.6, .3, '#cc2a36'); for (const t of [-1, 1]) o.en(s * 4.4 + t * 3, 4, -5, t * 1.05, () => { o.caja(-t * 1.4, 0, 0, 2.8, 9.4, .5, '#7a4320', { mat: M.tabla }); for (let k = 0; k < 3; k++) o.caja(-t * 1.4, 1.4 + k * 2.8, .3, 1.8, 1.8, .2, '#c98a3a'); }); for (let k = 0; k < 3; k++) o.arco(s * 4.4 - 2 + k * 2, 18, -4.8, 1.3, 2.5, '#4b57c0', { apuntado: true, luz: 1.8 }); }
    o.caja(0, 4, -4.4, 1.9, 9, 1.6, B2); o.caja(0, 13, -4, 1.7, 1, 1.7, Bo); o.caja(0, 14, -4, 1.5, 3.4, 1.2, '#d8caa6'); o.caja(0, 17.4, -4, 1, 1.1, 1, '#e8dcbc'); o.cil(0, 18.8, -4, 1.3, 1.8, B2, { n: 6, r2: 0 });
    // crestería del hastial: dos molduras y escudos entre ellas
    for (const s of [-1, 1]) { o.barra([s * 16.4, gab(16.4) - .4, .9], [0, 63, .9], 1, B2); o.barra([s * 16.4, gab(16.4) - 4.6, .9], [0, 58.8, .9], .7, B2); for (let k = 0; k < 7; k++) { const x = s * (1.9 + k * 2.2), y = gab(x) - 2.7; o.girado(x, y, .95, 0, 0, Math.PI / 4, () => o.caja(0, -.95, 0, 1.9, 1.9, .35, k % 2 ? Boo : Bo)); o.caja(x, y - .5, 1.2, .9, 1, .3, B2); o.caja(s * (1.1 + k * 2.2), gab(1.1 + k * 2.2) - 4.4, .8, .45, 3.8, .7, B2); } }
    o.caja(0, 57, .8, 2, 8.4, 2, B2, P); o.cil(0, 65.4, .8, 1.3, 3.4, B2, { n: 4, r2: .5 }); o.caja(0, 68, .8, .95, 7, .95, B2); o.caja(0, 71.4, .8, 4.6, 1, .95, B2); for (const s of [-1, 1]) o.caja(s * 2.2, 71, .8, .9, 1.8, 1, B2); aro(o, 0, 71.9, 1.3, 1.2, .5, .6, B2, 0, TAU, 10, {}, true);
    // escalinata con barandilla central y faroles
    for (let k = 0; k < 7; k++) o.caja(0, 0, 9.4 - k * 1.5 - 4, 20, .6 + k * .57, 3.4 + (k ? 0 : .2), k % 2 ? '#d9cbad' : '#e6d9bd', {}); o.caja(0, 0, -3.4, 20.2, 4, 4.6, '#e0d3b6', P);
    for (const s of [-1, 1]) { o.caja(s * 11.6, 0, 4, 3.4, 5.6, 7.4, B2, P); o.caja(s * 11.6, 5.6, 4, 4, .7, 8, Bo); o.caja(s * 11.6, 6.3, 6, .7, 8, .7, '#20243c'); o.caja(s * 11.6, 14.3, 6, 3.4, 2.2, 3.4, '#ffdc92', { luz: -.6 }); o.cil(s * 11.6, 16.5, 6, 2.6, 1.3, '#20243c', { n: 4, r2: .3 }); seto(o, s * 18.6, 6.6, 9, 4); seto(o, s * 26.6, 4, 7, 4, 2.8); }
    for (const s of [-.8, .8]) { o.barra([s, 4.2 + 3, -2.4], [s, 3.8, 7], .4, '#20243c'); for (let k = 0; k < 4; k++) o.caja(s, .8 + (3 - k) * 1, -2 + k * 2.8, .35, 3.4, .35, '#20243c'); }
    // arquerías a los dos lados
    for (const [s, n] of [[-1, 2], [1, 2]] as [number, number][]) { const w = 8, x0 = s > 0 ? 31.2 : -31.2 - n * w, x1 = x0 + n * w, hu = Array.from({ length: n }, (_, i) => ({ x: x0 + w * (i + .5), w: 5.8, y: .6, h: 12.4, ap: true, al: 4 })); muro(o, x0, x1, 0, 17, -1, hu, 1.5, B, P, B2); muro(o, x0, x1, 0, 17, -9.5, hu, 1.2, B, P, B2); o.caja((x0 + x1) / 2, 0, -6, n * w, .6, 11, '#d5b9a4', { mat: M.losa }); o.caja((x0 + x1) / 2, 15.6, -6, n * w, .9, 9, Bo); o.caja((x0 + x1) / 2, 17, -6, n * w + .6, 1, 11.4, B2); for (let k = 0; k <= n * 3; k++) o.caja(x0 + k * w / 3, 18, -.8, 1.4, 1.5, 1.2, B2); for (let k = 0; k <= n; k++) { o.caja(x0 + k * w, 0, -.4, 1.7, 13, 1.5, B2, P); o.caja(x0 + k * w, 13, -.5, 1.2, 3, 1.2, Bo); } const e = s > 0 ? x1 : x0; o.caja(e, 0, -6, 2.6, 19, 11.6, B2, P); o.cil(e, 19, -6, 2, 5, B2, { n: 4, r2: 0 }); hu.forEach(h => { molduraApuntada(o, h, -.7, .5, .7, B2); o.caja(h.x, 11.4, -6, 1.4, 1.8, 1.4, '#ffd98a', { luz: -.5 }); }); }
  });
}
function plaza(o: Obra) {
  losa(o, 8, 98, -22, 20.6, '#dfb6a2'); for (const x of [18, 78]) losa(o, x - .8, x + .8, -14, 20.4, '#8d5f66', M.liso, .65); o.caja(53, 0, 20.2, 90, .65, 1.4, '#8d5f66');
  o.cil(48, .1, 4, 12.5, .5, '#8d5f66', { n: 28 }); o.cil(48, .1, 4, 11.6, .65, '#eacdb8', { n: 28, mat: M.losa }); o.cil(48, .1, 4, 5.8, .8, '#8d5f66', { n: 20 }); o.cil(48, .1, 4, 5.2, .95, '#4f6f6c', { n: 20 }); for (let k = 0; k < 8; k++) o.en(48, 1.05, 4, k * Math.PI / 4, () => o.cara([[-.8, 0, 0], [0, 0, 4.7], [.8, 0, 0]].map(p => p as V3), k % 2 ? '#86a89f' : '#c7dccd')); o.cil(48, .2, 4, 1.1, 1.05, '#ffd23f', { n: 10 });
  for (let k = 0; k < 9; k++) { const x = 12 + k * 9; if (x > 54 && x < 95) continue; o.caja(x, .5, 19.6, 2.6, 4, 2.6, '#e2a99a', P1); o.cil(x, 4.5, 19.6, 1.84, 1.2, '#f0c4b4', { n: 4, r2: .1 }); }
  // la escultura: una llama de cintas de acero sobre su bloque de granito
  o.en(21, .5, 1, 0, () => {
    o.caja(0, 0, 0, 10.4, 1, 10.4, '#8d5f66'); o.caja(0, 1, 0, 8.4, 11, 8.4, '#86606a', { mat: M.piedra }); o.caja(0, 12, 0, 8.8, .5, 8.8, '#a57c84'); const Ac = ['#46536e', '#6d7fa3', '#323c58', '#93a5c8'];
    for (const s of [-1, 1]) o.barra([s * 2, 12.3, s], [s * .7, 32, 0], .7, Ac[2]);
    // cada cinta sube girando, se abre y acaba en punta hacia fuera; entre unas y otras se ve el aire
    const cinta = (y: number, a: number, l: number, r0: number, sale: number, giro: number, g: number, c: number) => { let ant: V3 | null = null, va: V3 = [0, 0, 0]; const n = 9;
      for (let i = 0; i <= n; i++) { const u = i / n, aa = a + giro * u, R = r0 + sale * (Math.sin(u * 2.5) * .55 + Math.pow(u, 5) * .8), q: V3 = [Math.cos(aa) * R - u * u * 1.2, y + l * u, Math.sin(aa) * R], w = g * Math.pow(Math.sin(Math.PI * (.1 + u * .9)), .7) + .06, v: V3 = [-Math.sin(aa) * w, -w * .5, Math.cos(aa) * w];
        if (ant) o.cara([[ant[0] - va[0], ant[1] - va[1], ant[2] - va[2]], [q[0] - v[0], q[1] - v[1], q[2] - v[2]], [q[0] + v[0], q[1] + v[1], q[2] + v[2]], [ant[0] + va[0], ant[1] + va[1], ant[2] + va[2]]], Ac[(c + (i > 5 ? 1 : 0)) % 4], {}, true); ant = q; va = v; } };
    for (let k = 0; k < 6; k++) cinta(12.4, k * 1.05, [35, 24, 30, 21, 33, 27][k], .7, 2 + (k % 3) * .7, 2.2, .62, k);
    for (let k = 0; k < 24; k++) { const t = k / 23, R = .8 + 3.4 * Math.sin(Math.pow(t, .8) * Math.PI); cinta(14.5 + t * 23, k * 2.4, 8.6 - t * 2.6, R * .7, 3.2 - t * 1.6, 1.7, .72 - t * .2, k + 1); }
    for (const s of [-1, 1]) o.caja(s * 3.4, 12.5, 3.4, 1.2, .8, 1.2, '#fff0c0', { luz: -.8 });
  });
  ponerGente(o, { x: 19.4, y: -2.6, z: 7.4, sentado: true, ropa: '#4f7fa8', pelo: '#2a1a12' }); o.caja(19.4, 3.2, 10, 2.6, .3, 2, '#fff6e2');
  // rótulo de la universidad
  o.caja(75, .5, 16, 39, 1.6, 4, Bo, P1); o.caja(75, 2.1, 16, 37.6, 12.2, 2.6, '#c8232f'); o.caja(75, 14.3, 16, 39, 1, 3.6, B2); for (const s of [-1, 1]) { o.caja(75 + s * 19, 2, 16, 1.4, 12.6, 3.4, B2); o.cil(75 + s * 19, 14.6, 16, 1.6, 2.6, B2, { n: 4, r2: 0 }); } o.texto('BOSTON', 75, 8.6, 17.4, 1, '#ffffff', { luz: -.35, grosor: .5 }); o.texto('UNIVERSITY', 75, 3, 17.4, .92, '#ffffff', { luz: -.35, grosor: .5 }); seto(o, 75, 19, 36, 1.6, 1.2);
  // las tres casetas de los clubes de estudiantes
  [['#c8232f', '#ffffff'], ['#2f55d8', '#ffffff'], ['#2fae7a', '#ffffff']].forEach(([c, d], i) => o.en(68 + i * 13, .5, -5, 0, () => {
    for (const x of [-4.6, 4.6]) for (const z of [-3, 3]) o.caja(x, 0, z, .6, 10, .6, '#eef2ff'); for (let k = 0; k < 6; k++) { const a = -5.4 + k * 1.8, q = k % 2 ? d : c; o.cara([[a, 9.6, 4.2], [a + 1.8, 9.6, 4.2], [a + 1.8, 13.4, 0], [a, 13.4, 0]], q); o.cara([[a + 1.8, 9.6, -4.2], [a, 9.6, -4.2], [a, 13.4, 0], [a + 1.8, 13.4, 0]], q); o.cara([[a, 8.4, 4.25], [a + 1.8, 8.4, 4.25], [a + 1.8, 9.6, 4.2], [a, 9.6, 4.2]], q, {}, true); }
    o.caja(0, 0, 2.6, 9, 4.6, 2.4, c); o.caja(0, 4.6, 2.6, 9.8, .6, 3, '#f6ecd6'); o.caja(0, 5.4, -2.8, 8.6, 4, .3, '#fff6e2', { luz: 1.3 });
    if (i === 0) [1.2, 2, 1.6, 3].forEach((h, k) => o.caja(-2.6 + k * 1.7, 5.6, -2.5, 1.1, h, .3, '#c8232f')); else if (i === 1) { const p = [[-3.4, 6], [-1.6, 7], [.2, 6.5], [3.2, 8.8]]; p.slice(1).forEach((q, k) => o.barra([p[k][0], p[k][1], -2.4], [q[0], q[1], -2.4], .45, '#2f55d8')); } else { o.caja(0, 5.8, -2.5, 4.4, 2.6, .3, '#2fae7a'); o.caja(0, 8.4, -2.5, 1.6, .7, .3, '#2fae7a'); o.caja(0, 6.9, -2.3, 4.4, .4, .3, '#fff6e2'); }
    for (let k = 0; k < 3; k++) o.caja(-3 + k * 2.6, 5.2, 2.8, 1.5, .3 + k * .3, 1.2, ['#ffd23f', '#ffffff', c][k]); ponerGente(o, { x: -1.8, y: 0, z: -.4, ropa: c }); if (i !== 1) ponerGente(o, { x: 2.2, y: 0, z: -.4 }); ponerGente(o, { x: 1.4 - i, y: 0, z: 6.6, rot: 3 }); o.caja(0, 7.6, 0, 1.2, 1.2, 1.2, '#ffe3a0', { luz: -.6 });
  }));
  [[38, -4, 2.2], [35.4, -3, -1.2], [50.4, 9, -.6], [53, 12.4, 2.4], [54, -7, 3.1], [28, 11, .8], [63, 1, 1]].forEach(([x, z, r]) => ponerGente(o, { x, y: .5, z, rot: r })); ponerGente(o, { x: 82, y: .6, z: -30, rot: 1.2 }); ponerGente(o, { x: 11.5, y: .6, z: -31, rot: -.6 });
  banco(o, 33, 16, 0); ponerGente(o, { x: 35.5, y: .8, z: 16, sentado: true });
  for (let k = 0; k < 4; k++) { bici(o, 91.5, -2 + k * 3.4 + 4, .12, ['#e0303a', '#3d6be0', '#ffd23f', '#2fae7a'][k]); } for (let k = 0; k < 3; k++) aro(o, 91.5, 3, 3.8 + k * 3.4 + .2, 1.6, .5, .5, '#8b95b3', 0, Math.PI, 8, {}, true);
}
const P1: Op = { mat: M.piedra };
/** Tres casas de ladrillo de Boston: escalinata, mirador curvo, cornisa y mansarda. */
function casas(o: Obra) {
  const R = [['#a63f2c', '#7e2c20'], ['#8e4a3a', '#6a3226'], ['#b9543a', '#8d3a28']], an = 14.4;
  R.forEach(([c, c2], i) => o.en(104 + i * an, 0, -40, 0, () => {
    const L: Op = { mat: M.ladrillo }, h = 43 + (i === 1 ? 3 : 0), m = i === 1 ? 1 : -1, pi = '#d9b58f', w = 5.6, xb = m * 3.1, xp = -m * 4;
    o.caja(0, -10, -12, an - .3, h + 10, 24, c, L); o.caja(0, 0, .3, an - .3, 5.4, .9, '#8d6a56', P1); o.caja(0, 5.4, .3, an - .3, .7, 1.2, pi);
    // mirador poligonal
    const pts = (g: number): [number, number][] => [[xb - w / 2 - 1.6 - g, 0], [xb - w / 2 + .4, 3.4 + g], [xb + w / 2 - .4, 3.4 + g], [xb + w / 2 + 1.6 + g, 0]];
    prisma(o, pts(0), 0, h - 6, c, L); prisma(o, pts(.35), 0, 5.4, '#8d6a56', P1, pi); for (const y of [17.6, 29.8, h - 6]) prisma(o, pts(.4), y, .9, pi, {}); prisma(o, pts(.8), h - 5.1, 1, '#5b3b33'); for (let k = 0; k < 5; k++) o.caja(xb - 2.4 + k * 1.2, h - 4.1, 3.4, .35, 2.6, .35, '#22263c'); o.caja(xb, h - 1.7, 3.4, 5.6, .4, .5, '#22263c');
    for (let f = 0; f < 3; f++) { const y = 7.8 + f * 12.1, al = f === 2 ? 6.6 : 8, ff = azar(i * 9 + f, 71); o.caja(xb, y, 3.3, 3.6, al, .5, '#2f4d80', { luz: 1, fase: ff }); o.caja(xb, y + al / 2, 3.5, 3.6, .4, .4, '#f6ecd6'); o.caja(xb, y, 3.5, .4, al, .4, '#f6ecd6'); o.caja(xb, y + al, 3.4, 4.8, 1, .8, pi); o.caja(xb, y - .8, 3.4, 4.6, .8, .9, pi);
      for (const s of [-1, 1]) { const x1 = xb + s * (w / 2 + .6), rr = s * .96; o.en(x1, y, 1.75, rr, () => { o.caja(0, 0, .15, 2.1, al, .4, '#2f4d80', { luz: 1, fase: ff }); o.caja(0, al, .2, 2.6, .9, .6, pi); o.caja(0, al / 2, .3, 2.1, .35, .4, '#f6ecd6'); }); }
      if (f) { o.caja(xp, y + .4, .1, 3.4, al - .6, .5, '#2f4d80', { luz: 1, fase: azar(i * 3 + f, 72) }); o.caja(xp, y + al / 2, .3, 3.4, .4, .4, '#f6ecd6'); o.caja(xp, y + .4, .3, .35, al - .6, .4, '#f6ecd6'); o.caja(xp, y + al - .2, .3, 4.6, 1.2, .8, pi); o.caja(xp, y - .4, .4, 4.4, .8, 1, pi); } }
    // puerta y escalinata
    o.caja(xp, 5.4, .4, 5.4, 12, 1, pi, P1); o.caja(xp, 6, .9, 3.4, 8, .3, ['#1f5a4a', '#22356e', '#5c1f2c'][i]); o.caja(xp, 7, 1.1, 2.4, 2.6, .2, ['#2d7a64', '#33509c', '#7d2d3d'][i]); o.caja(xp, 10.4, 1.1, 2.4, 2.6, .2, '#ffd98a', { luz: 1, fase: -1 }); o.caja(xp, 14.4, 1, 3.4, 1.8, .3, '#ffd98a', { luz: 1, fase: -1 }); o.caja(xp + 1, 9.8, 1.2, .4, .5, .4, '#ffd23f'); o.tejado(xp, 17.4, .9, 6.4, 2, 1.6, pi, { mat: M.liso });
    for (let k = 0; k < 6; k++) o.caja(xp, 0, 1.4 + k * 1.35 + .6, 4.6, 5.9 - k * .98, 1.4, k % 2 ? '#a57c66' : '#b58a72'); for (const s of [-1, 1]) { o.caja(xp + s * 2.7, 0, 9.6, 1.2, 4, 1.4, '#8d6a56', P1); o.bola(xp + s * 2.7, 4.5, 9.6, .8, pi, { n: 6 }); o.barra([xp + s * 2.6, 9.4, 1.6], [xp + s * 2.6, 4.2, 9.4], .45, '#22263c'); for (let k = 0; k < 4; k++) o.caja(xp + s * 2.6, 5 - k * 1.1, 2.6 + k * 1.9, .3, 3.6, .3, '#22263c'); }
    seto(o, xb, 6.4, 6.4, 3, 2.2); for (let k = 0; k < 6; k++) o.caja(xb - 3.2 + k * 1.28, 0, 8.4, .4, 3.6, .4, '#22263c'); o.caja(xb, 3, 8.4, 6.8, .3, .4, '#22263c');
    // cornisa, mansarda de pizarra y chimeneas
    o.caja(0, h, -11.6, an, 1, 25.6, pi); for (let k = 0; k < 9; k++) o.caja(-6.2 + k * 1.55, h - 1.2, .7, .7, 1.3, 1.2, pi); o.caja(0, h + 1, -11.4, an + .2, .7, 26.6, c2);
    o.cara([[-an / 2 + .3, h + 1.7, .8], [an / 2 - .3, h + 1.7, .8], [an / 2 - .3, h + 10, -2.6], [-an / 2 + .3, h + 10, -2.6]], '#5a6480', { mat: M.teja }); o.caja(0, h + 1.7, -13.6, an - .6, 8.3, 21.8, '#5a6480', { mat: M.teja }); o.caja(0, h + 10, -13, an - .2, .8, 22, '#3f4860');
    for (const x of [-3.4, 3.4]) { o.caja(x, h + 2.4, -.4, 3.8, 6, 3.6, B2); o.caja(x, h + 3.2, 1.5, 2.4, 4, .3, '#2f4d80', { luz: 1, fase: azar(i + 40, x * 3) }); o.caja(x, h + 5, 1.6, 2.4, .35, .3, B2); o.tejado(x, h + 8.4, -.4, 4.8, 2.4, 4.4, '#46506a', { hastial: B2 }); }
    o.caja(m * 5.4, h + 8, -14, 3, 9, 5.4, c2, L); o.caja(m * 5.4, h + 17, -14, 3.8, 1, 6.2, pi); for (const z of [-15.4, -12.6]) o.cil(m * 5.4, h + 18, z, .9, 2, '#c8553d', { n: 6 });
    if (i === 0) { o.caja(-1.4, h + 10.8, -14, 8, .5, 12, '#b9793f', { mat: M.tabla }); for (const [x, z] of [[-5, -8.4], [2.2, -8.4], [-5, -19.6]]) o.caja(x, h + 11, z, .5, 3.6, .5, '#eef2ff'); o.caja(-1.4, h + 14.4, -8.4, 7.6, .4, .5, '#eef2ff'); ponerGente(o, { x: -2.6, y: h + 11.3, z: -11.6, rot: .3 }); o.caja(1, h + 11.3, -13, 2.4, 3, 2.4, '#3cae59', { mat: M.hoja }); }
    if (i === 1) { o.caja(-3, h + 10.8, -12, 5, 2.4, 6, '#8fe6ff', { luz: .8, fase: -1 }); o.caja(-3, h + 13.2, -12, .5, .4, 6.4, B2); o.caja(-3, h + 13.2, -12, 5.4, .4, .5, B2); }
    if (i === 2) { o.cil(-2, h + 12.4, -13, 2.8, 5, '#8a5a34', { n: 9, mat: M.tabla }); o.cil(-2, h + 17.4, -13, 3.1, 2.2, '#5b3b33', { n: 9, r2: .2 }); for (const s of [-1.6, 1.6]) o.caja(-2 + s, h + 10.8, -13, .5, 1.8, .5, '#22263c'); }
  }));
  losa(o, 96, 141, -31, -26, '#c98f78', M.ladrillo); for (const x of [108, 134]) { o.caja(x, .5, -28, 2.6, 4.2, 2, '#2f55d8'); }
}

// ───────────────────────── 3. La bandera dorada ─────────────────────────

const OR = '#ffd23f', ORc = '#fff0a0', ORo = '#e59a16', ORoo = '#b86f12';
function monumento(o: Obra, S: THREE.Object3D[]) {
  const G: Op = { luz: -.16 }; o.en(-8, 0, 7.5, 0, () => {
    o.cil(0, 0, 0, 13, 1.2, '#cdd3ea', { n: 16, mat: M.losa }); o.cil(0, 1.2, 0, 10.4, 1.3, '#e6eafa', { n: 16 }); o.cil(0, 2.5, 0, 8.2, 1.3, '#cdd3ea', { n: 16 });
    o.caja(0, 3.8, 0, 11, 1.6, 9, '#f7f4ff'); o.caja(0, 5.4, 0, 9, 7.6, 7, '#27305f'); o.caja(0, 13, 0, 11, 1.2, 9, OR, G); o.caja(0, 14.2, 0, 7.4, 1.4, 5.8, '#f7f4ff'); for (const s of [-1, 1]) { o.caja(s * 4.4, 5.4, 3.4, 1.2, 7.6, 1, ORo); o.caja(s * 4.4, 5.4, -3.4, 1.2, 7.6, 1, ORo); } o.caja(0, 5.4, 3.5, 9, .7, .6, ORo);
    // corona de laurel
    const yc = 26, R = 8.4; for (const s of [-1, 1]) { let ant: V3 | null = null; for (let k = 0; k <= 13; k++) { const t = -Math.PI / 2 + s * (.1 + k / 13 * 2.55), p: V3 = [Math.cos(t) * R, yc + Math.sin(t) * R, 2]; if (ant) o.barra(ant, p, .8, ORo, G); ant = p; if (k > 0) for (const q of [-1, 1]) { const inc = t + s * (Math.PI / 2 - q * s * .62) , l = 4.3 - k * .1; o.girado(p[0], p[1], 2 + (q > 0 ? .4 : 0), 0, 0, inc, () => { o.cara([[0, 0, 0], [l * .45, -1.05, .2], [l, 0, .1], [l * .45, 0, .8]], k % 2 ? OR : '#ffc42e', G, true); o.cara([[0, 0, 0], [l * .45, 0, .8], [l, 0, .1], [l * .45, 1.05, .2]], ORc, G, true); }); } if (k % 3 === 2) o.bola(p[0] * .86, yc + (p[1] - yc) * .86, 2.8, .7, '#fff6cf', { n: 6, luz: -.4 }); } }
    o.caja(0, yc - R - 1.4, 2.6, 2.4, 2.4, 1.6, '#d8402f'); for (const s of [-1, 1]) o.girado(s * 1.6, yc - R - 1.2, 2.6, 0, 0, s * .6, () => o.caja(0, -3.6, 0, 1.8, 4, .5, '#d8402f'));
    // mástil
    o.cil(0, 15.6, 0, 1.6, 2.4, ORo, { n: 8 }); o.cil(0, 18, 0, .85, 56, '#f7f4ff', { n: 8, r2: .6 }); for (const y of [30, 44]) o.cil(0, y, 0, 1.15, .9, OR, { n: 8 }); o.cil(0, 74, 0, 1.5, .8, ORo, { n: 8 }); o.bola(0, 76.4, 0, 2, OR, { n: 8, luz: -.4 });
    bandera(o, .9, 53, 0);
    // tres pilares, tres cursos: el último, delante
    ([[-10.6, '2024', 0], [10.6, '2025', 0], [0, '2026', 3.6]] as [number, string, number][]).forEach(([q, t, dz]) => o.en(0, 0, dz, 0, () => { o.caja(q, 0, 7.4, 9.6, 1.6, 4.6, '#cdd3ea'); o.caja(q, 1.6, 7.4, 8.6, 5.4, 3.4, '#27305f'); o.caja(q, 7, 7.4, 9.4, .9, 4.2, OR, G); o.texto(t, q, 2.9, 9.2, .5, ORc, { luz: -.7, grosor: .4 }); o.cil(q, 7.9, 7.4, .5, 1.4, ORo, { n: 6 }); }));
    for (const s of [-1, 1]) { seto(o, s * 7.5, -8.6, 7, 2.4, 2.4); o.caja(s * 5, 3.8, 7, 1.4, 1, 1.4, '#fff0c0', { luz: -.9 }); }
    for (let k = 0; k < 16; k++) { const t = k / 16 * TAU; if (Math.sin(t) > .5) continue; o.caja(Math.cos(t) * 11.7, 1.2, Math.sin(t) * 11.7, 1.7, 1.5, 1.7, k % 2 ? '#ffd23f' : '#ff9f3a', { mat: M.hoja }); }
  });
  for (const [q, dz] of [[-10.6, 0], [10.6, 0], [0, 3.6]]) { const e = suelto(r => estrella(r, 4, 1.1, ORc, ORo, { luz: -.35 }), -8 + q, 13, 14.9 + dz); e.name = 'estrella'; S.push(e); }
}
/** Bandera a píxeles: cada columna lleva su fase para que la tela ondee entera. */
function bandera(o: Obra, x: number, y: number, z: number) {
  const E = ['..............................', '.............o................', '............ooo...............', '......l.....ooo.....l.........', '.....ll..ooooooooo..ll........', '....ll....ooooooo....ll.......', '....l..l...ooooo...l..l.......', '....ll.l...ooooo...l.ll.......', '.....lll..ooo.ooo..lll........', '....l.ll..o.....o..ll.l.......', '.....l..l.........l..l........', '......lll.l.....l.lll.........', '........lll.....lll...........', '..........ll...ll.............', '............lll...............', '..............................'];
  const F = E.length, C = 27, u = 1.12, base = ['#ffdf5a', '#ffd23f', '#ffc930', '#f9b821'];
  for (let i = 0; i < C; i++) { const lz: Op = { mat: M.tela, luz: -.18, fase: (i + .5) / C }; let j = 0; while (j < F) { const cc = (q: number) => { const e = E[q][i + 1] ?? '.'; return q === 0 || q === F - 1 || i === C - 1 ? ORo : e === 'o' ? '#fffbe0' : e === 'l' ? '#a35e10' : base[Math.min(3, Math.floor((q + (i % 9 > 5 ? 2 : 0)) / 4.6))]; }; let k = j + 1; while (k < F && cc(k) === cc(j)) k++; const y1 = y + (F - j) * u, y0 = y + (F - k) * u - .12, x0 = x + i * u, x1 = x0 + u + .16; o.cara([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], cc(j), lz, true); j = k; } }
}

// ───────────────────────── 4. El laboratorio ─────────────────────────

/** Celosía cúbica con poros, como los scaffolds impresos: barras en los tres ejes y nudos en los cruces. */
function celosia(o: Obra, n: number, p: number, g: number, nudo: number, color: string, op: Op = {}, alma?: string) {
  const m = n * p / 2; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const a = i * p - m, b = j * p - m; o.caja(a, -m, b, g, n * p, g, color, op); o.caja(0, a - g / 2, b, n * p, g, g, color, op); o.caja(b, a - g / 2, 0, g, g, n * p, color, op); for (let k = 0; k <= n; k++) { if (i > 0 && i < n && j > 0 && j < n && k > 0 && k < n) continue; o.bola(a, k * p - m, b, nudo, color, { ...op, n: 6 }); } }
  if (alma) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) if ((i + j + k) % 2 === 0) o.bola((i + .5) * p - m, (j + .5) * p - m, (k + .5) * p - m, p * .2, alma, { n: 6, luz: -.55 });
}
function laboratorio(o: Obra, S: THREE.Object3D[]) {
  const LX = 125, LZ = 0, W = 44, D = 28, BL = '#eef4ff', GR = '#8f9bbb', H = 24, li: Op = { luz: 1.2 };
  const bata = (x: number, z: number, rot: number) => { ponerGente(o, { x, y: 1.4, z, rot, ropa: '#f7faff', pantalon: '#5a6a9a' }); o.en(x, 1.4, z, rot, () => { o.caja(0, 2.4, 0, 4, 2.4, 2.7, '#f7faff'); o.caja(-2.4, 4, .3, 1.1, 1, 1.7, '#3f8fe8'); o.caja(2.4, 4, .3, 1.1, 1, 1.7, '#3f8fe8'); }); };
  o.en(LX, 0, LZ, 0, () => {
    o.caja(0, -8, 0, W + 4, 8.8, D + 4, '#c7cfe4', { mat: M.losa }); o.caja(0, .8, 0, W, .6, D, '#7f93bd', { mat: M.losa, luz: 1.1 });
    o.caja(0, 1.4, -D / 2 + .5, W, H - 1.4, 1, '#2c4478', { luz: 1.25 }); o.caja(0, 1.4, -D / 2 + 1.1, W, 3, .4, '#38c8e8', { luz: 1.3 }); for (const s of [-1, 1]) o.caja(s * (W / 2 - .4), 1.4, -D / 2 + 3, .8, H - 1.4, 6, BL);
    for (const x of [-22, -7.4, 7.4, 22]) { o.caja(x, .8, D / 2, 1, H - .8, 1, BL); if (Math.abs(x) > 20) for (const z of [0, -13.6]) o.caja(x, .8, z, 1, H - .8, 1, BL); } for (const y of [H - 5]) o.caja(0, y, D / 2, W, .4, .5, BL); o.caja(0, .8, D / 2, W, .9, .8, GR);
    o.cristal.cara([[-W / 2, 1.4, D / 2], [W / 2, 1.4, D / 2], [W / 2, H, D / 2], [-W / 2, H, D / 2]], '#6fc8ee'); for (const s of [-1, 1]) o.cristal.caja(s * W / 2, 1.4, 2, .3, H - 1.6, D - 6, '#6fc8ee');
    // puerta corredera
    o.caja(7.4 - 6.4, 1.4, D / 2 + .5, .5, 12, .4, GR); o.caja(-5.6, 1.4, D / 2 + .5, .5, 12, .4, GR); o.caja(-2.3, 13.2, D / 2 + .7, 7.4, .7, .8, GR); o.caja(-2.3, 14.1, D / 2 + .8, 2, .6, .5, '#58ff9a', { luz: -.8 }); o.caja(-2.3, 0, D / 2 + 3.4, 9, .8, 3.6, '#c7cfe4');
    // cubierta: mitad oeste maciza con la escultura, mitad este de cristal
    const c0 = (a: number, b: number, z0: number, z1: number, h = 1.6, y = H, c = BL) => o.caja((a + b) / 2, y, (z0 + z1) / 2, b - a, h, z1 - z0, c);
    c0(-23, 23, 12, 15.4); c0(-23, 23, -15, -12); c0(-23, 1.4, -12, 12); c0(21, 23, -12, 12); c0(1.4, 21, -.5, .5, 1.2); c0(10.8, 11.6, -12, 12, 1.2); o.cristal.cara([[1.4, H + .6, 12], [21, H + .6, 12], [21, H + .6, -12], [1.4, H + .6, -12]], '#6fc8ee');
    o.caja(0, H + .2, 15.5, 46, .9, .4, '#38c8e8', { luz: -.6 }); o.caja(-10.8, H + 1.6, 0, 23, .3, 28, '#b9c6de', { mat: M.losa });
    for (let k = 0; k < 6; k++) o.caja(3.4 + k * 3.4, H - 1, 8.5, 2.2, .5, .9, '#ffffff', { luz: -.7 }); for (let k = 0; k < 6; k++) o.caja(-20 + k * 3.8, H - .6, 6, 2.4, .5, 1, '#ffffff', { luz: -.7 });
    o.caja(18, H + 1.6, -13.4, 6, 5, 4, '#cdd6ea', { mat: M.chapa }); for (const x of [6, 11]) { o.cil(x, H + 1.6, -13.4, 1.3, 7, '#dfe6f5', { n: 8 }); o.cil(x, H + 8.6, -13.4, 1.9, 1.2, '#8f9bbb', { n: 8, r2: .4 }); }
    // plinto de la escultura
    o.cil(-10.8, H + 1.8, 0, 10.6, 1.2, '#dbe4f6', { n: 18 }); o.cil(-10.8, H + 3, 0, 9.8, .6, '#38c8e8', { n: 18, luz: -.7 }); o.cil(-10.8, H + 3.6, 0, 9.2, .6, '#f7faff', { n: 18 }); o.cil(-10.8, H + 4.2, 0, 1.4, 2.2, GR, { n: 8 });
    for (const [x, z] of [[-21, 11], [-1, 11], [-21, -10], [-1, -10]]) { o.caja(x, H + 1.8, z, 1.8, 1.4, 1.8, '#2b3354'); o.caja(x, H + 3.2, z, 1.2, .5, 1.2, '#dffaff', { luz: -1 }); }
    // ── impresora de resina: tapa naranja, plataforma que sube y cabezal que barre
    const xi = -15.4, zi = 1; o.caja(xi, 1.4, zi, 12.4, 4.2, 9, '#b9c6de', li); o.caja(xi, 5.6, zi, 13, .6, 9.6, BL, li); o.caja(xi, 6.2, zi, 11.6, 2.4, 8, '#f4f7ff', li); o.caja(xi + 5, 8.6, zi, 1.8, 7.4, 8, '#f4f7ff', li); o.caja(xi + 5, 10.6, zi + 4.1, 1.5, 3.6, .3, '#1c2c6a'); o.caja(xi + 5, 11.2, zi + 4.3, 1, 1.8, .2, '#5ad0ff', { luz: -.8 }); o.caja(xi - .9, 16, zi, 10, .5, 8, '#c25a12', li); o.caja(xi - 1, 8.6, zi - 3.6, 9.6, 7.4, .5, '#7a2f0c', { luz: 1.3 }); o.caja(xi - 1, 8.6, zi - 2.8, 1.6, 7, 1, '#3a2a2a'); o.caja(xi - 1, 8.6, zi + .3, 7.4, .9, 5.6, '#ff8a1e', { luz: 1.6 });
    for (const [a, b] of [[-5.7, 3.9], [-5.7, -4]]) { void b; o.caja(xi + a, 8.6, zi + 3.8, .4, 7.4, .4, '#e8741c', li); } o.cristal.caja(xi - .9, 8.6, zi + .1, 9.7, 7.4, 8, '#ff7a14');
    // ── máquina de fatiga: bancada, dos columnas, cabeza, célula de carga y seta de emergencia
    const xf = 0, zf = 0; o.caja(xf, 1.4, zf, 12, 3.6, 9, '#5c647c', li); o.caja(xf, 2.2, zf + 4.6, 7, 1.6, .3, '#eef2ff', li); o.caja(xf - 2.4, 2.5, zf + 4.8, 1.2, 1, .2, '#d8402f', li); o.caja(xf, 5, zf, 12.6, .7, 9.6, '#848da8', li); for (const s of [-1, 1]) { o.cil(xf + s * 4.6, 5.6, zf - 2, .9, 13, '#dfe6f5', { n: 8, ...li }); } o.caja(xf, 13.4, zf - .8, 12.6, 5, 7.4, '#dfe4ef', li); o.caja(xf, 12.6, zf - .8, 13, .9, 7.8, '#7f889f', li); o.caja(xf - 3.6, 15.6, zf + 3, 3, 1.4, .3, '#d8402f', li); o.caja(xf + 3.6, 16, zf + 3, 1.2, .8, .3, '#58ff9a', { luz: -1 }); o.cil(xf, 5.7, zf + .4, 1.9, .9, '#3c4458', { n: 10, ...li }); o.cil(xf, 6.6, zf + .4, 1.4, 1, '#7f889f', { n: 10, ...li });
    o.caja(xf - 7.6, 5.4, zf + 3.4, 2.4, 3.6, 1.6, '#c7cfe0', li); o.caja(xf - 7.6, 1.4, zf + 3.4, .7, 4, .7, GR); o.caja(xf - 7.6, 7.4, zf + 4.3, 1.5, 1.2, .2, '#ffd23f', li); o.cil(xf - 7.6, 9, zf + 3.4, .8, .7, '#ff3040', { n: 8, luz: -.5 });
    // onda de carga en la pantalla de la pared
    o.caja(xf + .5, 14, -D / 2 + 1.2, .1, .1, .1, BL); const scr = (x: number, y: number, z: number, w: number, h: number) => { o.caja(x, y, z, w + .8, h + .8, .5, '#1b2140'); o.caja(x, y + .4, z + .3, w, h, .2, '#0f2a4c', { luz: 1.4 }); };
    // ── microscopio con su monitor: los poros, redondos y negros en rejilla
    const xm = 13.8, zm = -3; o.caja(xm, 1.4, zm, 15, 4.4, 7, '#b9c6de', li); o.caja(xm, 5.8, zm, 15.6, .6, 7.6, BL, li); o.caja(xm - 4.4, 6.4, zm + .6, 4, .8, 4.6, '#3c4458', li); o.caja(xm - 4.4, 7.2, zm - 1.2, 1.4, 6.4, 1.4, '#eef2ff', li); o.caja(xm - 4.4, 9, zm + .8, 3, .5, 3, '#20243c', li); o.caja(xm - 4.4, 12.4, zm + .4, 1.8, 1.6, 4.4, '#eef2ff', li); o.cil(xm - 4.4, 10, zm + 1.6, .6, 2.6, '#3c4458', { n: 8, r2: .9, ...li }); o.girado(xm - 4.4, 13.6, zm + 1.8, .6, 0, 0, () => o.cil(0, 0, 0, .6, 2.6, '#3c4458', { n: 8 })); o.caja(xm - 4.4, 9.5, zm + 1.2, 1, .5, 1, '#8affef', { luz: -1 });
    scr(xm + 2.6, 8, zm - 1, 8.4, 6.4); o.caja(xm + 2.6, 6.4, zm - 1, 1.2, 1.8, .8, '#1b2140'); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const px = xm - .6 + i * 2.1, py = 9 + j * 2; o.caja(px, py - .2, zm - .6, 1.9, 1.8, .15, '#bfeee6', { luz: 1.7 }); o.caja(px, py + .2, zm - .45, .9, .9, .15, '#0b1420'); }
    // ── estufa con los botes de tapa roja
    const xe = 18, ze = -11.2; o.caja(xe, 5, ze, 7, 9.6, 4, '#f0ead8', li); o.caja(xe, 1.4, ze, 7, 3.6, 4, GR); o.caja(xe + .6, 6, ze + 2.1, 4.6, 7, .3, '#6a5a3c', li); o.caja(xe + .6, 6.4, ze + 2.3, 4, 6.2, .2, '#ffb347', { luz: 1.7 }); for (const y of [8.4, 10.6]) o.caja(xe + .6, y, ze + 2.5, 4, .25, .3, '#8a7a5a'); for (const x of [-.6, 1.6]) { o.caja(xe + x, 8.7, ze + 2.6, 1, 1.3, .4, '#eef2ff', { luz: 1.5 }); o.caja(xe + x, 9.9, ze + 2.6, 1.2, .5, .5, '#e0303a', li); } o.caja(xe - 2.7, 11, ze + 2.1, 1, 1, .3, '#b6ff5a', { luz: -.8 });
    // estantería y panel de la pared del fondo
    scr(-14, 9.6, -12.6, 9, 6); for (let k = 0; k < 13; k++) o.caja(-18 + k * .66, 12.8 + Math.sin(k * 1.1) * 1.9, -12.2, .7, .55, .2, '#58ff9a', { luz: -.8 }); for (const y of [9.6, 14]) { o.caja(7, y, -12.4, 11, .5, 2.4, GR, li); for (let k = 0; k < 7; k++) o.cil(2.6 + k * 1.45, y + .5, -12.4, .5, 1.6 + (k % 3) * .6, ['#38c8e8', '#ff8a1e', '#e8f0ff', '#e0536b', '#58c08a'][k % 5], { n: 6, luz: 1.5 }); }
    // mesa delantera con probetas y scaffolds pequeños
    o.caja(14.6, 1.4, 8.6, 9.4, 3.4, 4.4, '#cfd9ec', li); o.caja(14.6, 4.8, 8.6, 10.4, .5, 5, '#ffffff', li); for (let k = 0; k < 3; k++) o.en(11 + k * 2.6, 6.4, 8.6, .3 * k, () => celosia(o, 2, 1, .32, .3, '#ffffff', { luz: 1.6 })); o.cil(17.6, 5.3, 8.4, .8, 2, '#8affef', { n: 7, luz: 1.8 }); o.cil(19, 5.3, 9, .6, 1.4, '#ff8a1e', { n: 7, luz: 1.8 });
    bata(-8, -7.6, .3); bata(8.4, 8.6, -2.2); bata(-20.2, 9.6, 2.7); bata(18.8, 3.6, 3.4);
    // fuera: botellas de gas, banco y muestra
    for (let k = 0; k < 3; k++) { o.cil(24.6, .8, -8 + k * 3, 1.2, 8, ['#3d6be0', '#c8553d', '#58c08a'][k], { n: 8 }); o.cil(24.6, 8.8, -8 + k * 3, 1.2, 1.4, '#eef2ff', { n: 8, r2: .4 }); } o.caja(24.2, 4.6, -5, .4, .6, 8.6, GR);
  });
  // piezas en marcha
  const escultura = suelto(q => celosia(q, 3, 6, 1.5, 1.75, '#ffffff', { luz: 1.3 }, '#5fe6ff'), LX - 10.8, H + 16.4, LZ); escultura.name = 'escultura';
  const piston = suelto(q => { q.cil(0, 1.8, 0, .7, 4.6, '#dfe6f5', { n: 8, ...li }); q.cil(0, 1.4, 0, 1.9, .9, '#e0303a', { n: 10, luz: 1.4 }); q.cil(0, .3, 0, 1.2, 1.1, '#7f889f', { n: 10, ...li }); }, LX, 9.4, LZ + .4); piston.name = 'piston';
  const probeta = suelto(q => q.en(0, .9, 0, 0, () => celosia(q, 2, .9, .3, .28, '#ffffff', { luz: 1.7 })), LX, 7.7, LZ + .4); probeta.name = 'probeta';
  const plataforma = suelto(q => { q.caja(0, 0, 0, 5.4, .8, 4.6, '#aab4ca', li); q.caja(0, .8, -1.6, 1.4, 1.6, 2, '#5c647c', li); for (const x of [-1.6, 0, 1.6]) for (const z of [-1, 1]) q.en(x, -.75, z, 0, () => celosia(q, 1, 1, .3, .3, '#ffe2b8', { luz: 1.7 })); }, LX - 16.4, 11, LZ + 1.3); plataforma.name = 'plataforma';
  const cabezal = suelto(q => { q.caja(0, 0, 0, 1.3, 1, 5.4, '#2b3354', li); q.caja(0, -.35, 0, .5, .4, 5, '#c08aff', { luz: -1 }); }, LX - 16.4, 9.9, LZ + 1.3); cabezal.name = 'cabezal';
  S.push(escultura, piston, probeta, plataforma, cabezal);
}

// ───────────────────────── pradera ─────────────────────────

function pradera(o: Obra) {
  const manta = (x: number, z: number, c: string, c2: string) => { o.caja(x, 0, z, 13, .35, 9, c); for (let k = 0; k < 3; k++) { o.caja(x - 4.4 + k * 4.4, .3, z, 1.5, .15, 9, c2); o.caja(x, .32, z - 3 + k * 3, 13, .15, 1.1, c2); } };
  manta(-62, 64, '#e0536b', '#ffd9d9'); enHierba(o, -65, 62.6, .5, '#3d6be0', 'portatil'); enHierba(o, -58.6, 63.4, -.6, '#ffd23f', 'libro'); o.caja(-61.6, .4, 66.4, 2.2, 1.8, 1.6, '#c98a3a'); o.caja(-59, .4, 66.6, 1, 1.4, 1, '#58c08a');
  manta(56, 66, '#2f55d8', '#cfe0ff'); enHierba(o, 53, 65, .4, '#c8232f', 'libro'); enHierba(o, 59, 65.4, -.5, '#eef2ff', 'portatil');
  enHierba(o, -98, 60, .2, '#58c08a', 'libro'); enHierba(o, -92.6, 62, -.9, '#eef2ff'); enHierba(o, 92, 60, -.3, '#ffd23f', 'portatil'); enHierba(o, 28, 64, .7, '#ff9f3a'); enHierba(o, 33.6, 65, -.8, '#7a48d0', 'libro');
  banco(o, -36, 54, 0); ponerGente(o, { x: -38.4, y: .8, z: 54, sentado: true, ropa: '#e0536b' }); banco(o, -116, 54, 0); banco(o, 76, 54, 0); ponerGente(o, { x: 78, y: .8, z: 54, sentado: true, ropa: '#3d6be0' }); banco(o, 138, 48, 0); ponerGente(o, { x: 135.6, y: .8, z: 48, sentado: true });
  bici(o, -47, 55, .2, '#2cbfbd'); bici(o, 41, 57, -.3, '#e0303a'); bici(o, -84, 57, .1, '#ffd23f'); bici(o, 100, 54, .3, '#7a48d0'); o.caja(-70, .1, 68, 2.4, 3, 1.6, '#c8553d'); o.caja(63, .1, 70, 2.4, 3, 1.6, '#2b2f4c');
}

// ───────────────────────── montaje ─────────────────────────

/** Hojas de otoño que caen sobre la plaza. */
const HOJAS = 54, CHISPAS = 16;
function lluvia(n: number, geo: (o: Obra) => void, colores: string[]) { const g = new Obra(); geo(g); const m = new THREE.InstancedMesh(g.geometria(), matMundo, n), c = new THREE.Color(); for (let i = 0; i < n; i++) m.setColorAt(i, c.set(colores[i % colores.length])); m.frustumCulled = false; return m; }
function palomas() {
  return suelto(o => { for (let k = 0; k < 9; k++) { const a = k * .19 + (k % 2) * .06, R = 27 + (k % 3) * 3.4; o.en(Math.cos(a) * R, (k % 4) * .5, Math.sin(a) * R, -a, () => { o.caja(0, -.4, 0, .9, .8, 2.6, '#eef2ff'); o.caja(0, 0, -1.6, .7, .7, .8, '#cdd6ea'); for (const s of [-1, 1]) o.cara([[s * .4, .1, -.9], [s * .4, .1, .8], [s * 3.4, 2.2, .7]], '#ffffff', {}, true); }); } }, 48, 74, -34);
}

export function construir(): IslaHecha {
  const o = new Obra(), S: THREE.Object3D[] = [];
  icai(o, S); calle(o); capilla(o); plaza(o); casas(o); monumento(o, S); laboratorio(o, S); pradera(o);
  const hojas = lluvia(HOJAS, q => q.caja(0, 0, 0, 1.3, .25, 1, '#ffffff'), ['#f0862a', '#e4602a', '#f7b035', '#cf4526']), chispas = lluvia(CHISPAS, q => q.caja(0, 0, 0, .8, .8, .8, '#ffffff', { luz: -.9 }), [ORc, OR]), aves = palomas(); S.push(hojas, chispas, aves);
  const mt = new THREE.Matrix4(), po = new THREE.Vector3(), gi = new THREE.Quaternion(), eu = new THREE.Euler(), es = new THREE.Vector3();
  const [rotor, e1, e2] = S, de = (n: string) => S.filter(s => s.name === n), vent = de('ventilador'), est = de('estrella'), [pala] = de('pala'), [esc] = de('escultura'), [pis] = de('piston'), [pro] = de('probeta'), [pla] = de('plataforma'), [cab] = de('cabezal'), yPis = pis.position.y, yPla = pla.position.y, xCab = cab.position.x;
  return {
    obra: o, sueltos: S,
    zonas: [[-83, -30, 122, 72], [-84, 7, 124, 30], [48, -46, 60, 62], [53, -2, 92, 48], [118, -46, 46, 48], [-8, 7.5, 32, 28], [125, 1, 54, 40], [-62, 64, 18, 14], [56, 66, 18, 14], [0, 35, 330, 26], [30, 64, 14, 10], [-95, 61, 14, 10], [92, 60, 9, 9]],
    caminos: [{ p: [[0, 110], [0, 44]], w: 13 }, { p: [[-148, 34], [150, 34]], w: 19 }, { p: [[122.6, 24.2], [122.6, 18.4]], w: 11 }, { p: [[-8, 24.2], [-8, 19.6]], w: 18 }],
    farolas: [[-112, 46], [-60, 46], [-22, 46], [22, 46], [52, 46], [98, 46], [-138, 2], [-97, 2], [-68, 2], [-28, 2], [31, 6], [97, -22]],
    halos: [[-82.5, 33, -4, 24, '#ffd27a'], [-82.5, 12, -2, 24, '#ffb45c'], [-82, 74, -34, 26, '#9fc4ff'], [-49, 36, -14, 28, '#ffe2a0'], [48, 40, -26, 34, '#7a8cff'], [48, 10, -24, 24, '#ffb45c'], [36.4, 15, -18, 16, '#ffc870'], [59.6, 15, -18, 16, '#ffc870'], [-8, 76, 8, 22, '#ffcf4a'], [-8, 26, 11, 26, '#ffcf4a'], [114, 37, 0, 34, '#8fe9ff'], [21, 14, 6, 18, '#ffe2a0']],
    arboles: [['otono', 31, -11, .74], ['otono', 66, -12, .7], ['roble', 7, -13, .8], ['otono', 8, -40, 1.1], ['pino', -5, -31, 1.25], ['pino', -15, -40, 1.3], ['pino', 1, -56, 1.3], ['roble', -17, -19, .85], ['cipres', -21, -62, 1.2], ['otono', 90, -21, .8], ['otono', 92, -52, 1.2], ['otono', 90, -70, 1.1], ['otono', 146, -30, 1], ['otono', 148, -52, 1.1], ['otono', 20, -74, 1.1], ['roble', 153, -8, .9], ['roble', -147, -6, .85], ['otono', 128, -21, .7], ['otono', 108, -21, .66]],
    siembra: { tipos: ['roble', 'otono', 'otono', 'pino', 'arbusto', 'roca'], n: 34 },
    focos: [
      { o: [-82, 84, -30], pie: [-70, 31], vista: 140, giro: .08, caida: .5 },
      { o: [48, 82, -24], pie: [42, 30], vista: 125, giro: -.06, caida: .42 },
      { o: [-8, 88, 7.5], pie: [15, 32], vista: 110, caida: .38 },
      { o: [125, 52, 0], pie: [116, 32], vista: 84, caida: .32 },
    ],
    paseos: [[[-130, 28], [-20, 28]], [[-120, 41], [110, 41]], [[14, 28], [136, 28]], [[12, 24], [92, 24]], [[0, 80], [0, 42]]],
    animar(t, dt) {
      rotor.rotation.z -= dt * 1.8; aves.castShadow = false; e1.rotation.z += dt * .7; e2.rotation.z -= dt * .7 * 16 / 9; for (const v of vent) v.rotation.y += dt * v.userData.vel; pala.rotation.z -= dt * 1.5;
      est.forEach((e, i) => { e.rotation.y = Math.sin(t * .9 + i * 1.7) * .9; e.position.y = 13 + Math.sin(t * 1.6 + i) * .35; }); esc.rotation.y = t * .16 + .5;
      const c = Math.sin(t * 9) * .5 + .5; pis.position.y = yPis - c * .8; pro.scale.y = 1 - c * .28; pla.position.y = yPla + (t * .05 % 1) * 2.6; cab.position.x = xCab + Math.sin(t * 1.4) * 2.6;
      aves.rotation.y = -t * .32; aves.position.y = 74 + Math.sin(t * .5) * 4; aves.scale.y = Math.sin(t * 11) * .9 + .15;
      for (let i = 0; i < HOJAS; i++) { const v = (t * (.045 + azar(i, 1) * .04) + azar(i, 2)) % 1, y = 27 * (1 - v); hojas.setMatrixAt(i, mt.compose(po.set(4 + azar(i, 3) * 90 + Math.sin(t * 1.3 + i) * 3, y + .7, -34 + azar(i, 4) * 52 + Math.cos(t + i * 2) * 2), gi.setFromEuler(eu.set(t * 1.7 + i, i, Math.sin(t * 2 + i))), es.setScalar(Math.min(1, v * 8, (1 - v) * 12)))); } hojas.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < CHISPAS; i++) { const v = (t * .16 + i / CHISPAS) % 1, a = i * 2.4 + t * .4; chispas.setMatrixAt(i, mt.compose(po.set(-8 + Math.cos(a) * (11 - v * 4), 8 + v * 40, 7.5 + Math.sin(a) * (11 - v * 4)), gi.setFromEuler(eu.set(t * 2, t * 3 + i, 0)), es.setScalar(Math.sin(v * Math.PI) * (.6 + .4 * Math.sin(t * 8 + i * 3))))); } chispas.instanceMatrix.needsUpdate = true;
    },
  };
}
