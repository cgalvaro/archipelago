// El cuaderno por dentro: reparte el texto en las páginas, renglón a renglón, y lo convierte en el recorrido de un boli.
// Medidas en centímetros, con el origen arriba a la izquierda de cada página.
import { cuaderno, type Bloque } from '../contenido/bitacora';
import { L } from '../contenido/contenido';
import { glifo, type Punto2 } from './letra';

export const LETRA = '"Mynerve"', ALTO = 21, RENGLON = .84, ARRIBA = 2.55;
export interface Enlace { x: number; y: number; w: number; h: number; href: string }
export interface Foto { src: string; x: number; y: number; w: number; h: number; giro: number; recorte?: string }
/** Un trazo listo para escribirse: puntos y velocidad en cm/s. */
interface Trazo { p: Punto2[]; v: number; r: number }
export interface Pagina { trazos: Trazo[]; enlaces: Enlace[]; fotos: Foto[]; izq: boolean }
/** El recorrido: en el instante t[i] la punta está en (x[i], y[i]); hay dibujados seg[i] tramos. */
export interface Recorrido { t: Float32Array; x: Float32Array; y: Float32Array; aire: Uint8Array; seg: Uint32Array; tramos: Float32Array; n: number; dura: number }

let s0 = 1; const rnd = () => { s0 = (s0 * 16807) % 2147483647; return s0 / 2147483647; }, de = (a: number) => (rnd() - .5) * 2 * a;
let cx: CanvasRenderingContext2D; // letra a letra: así no entran las ligaduras de la tipografía, que descolocarían los trazos
const anchos = new Map<string, number>(), ancho = (t: string, em: number) => { let s = 0; for (const c of t) { let a = anchos.get(c); if (a == null) { cx ??= document.createElement('canvas').getContext('2d')!; cx.font = `100px ${LETRA}`; anchos.set(c, a = cx.measureText(c).width / 100 * (c === ' ' ? 1.15 : 1)); } s += a; } return s * em; };

// Garabatos de la cabecera: líneas en una caja de 1 × 1.
const arco = (x: number, y: number, r: number, a: number, b: number, n = 16, ry = r): Punto2[] => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI; return [x + Math.cos(t) * r, y + Math.sin(t) * ry]; });
const DIBUJOS: Record<string, Punto2[][]> = {
  birrete: [[[.5, .22], [.98, .42], [.5, .62], [.02, .42], [.5, .22]], [[.22, .52], [.23, .76], [.36, .84], [.5, .86], [.65, .84], [.77, .76], [.78, .52]], [[.5, .42], [.88, .47], [.88, .78]], [[.84, .78], [.83, .93]], [[.88, .78], [.89, .95]], [[.92, .78], [.95, .92]]],
  edificio: [[[.25, .97], [.25, .08], [.68, .08], [.68, .97]], [[.68, .34], [.92, .34], [.92, .97]], ...[.2, .34, .48, .62].flatMap(y => [.33, .46, .58].map(x => [[x, y], [x, y + .07], [x + .05, y + .07], [x + .05, y], [x, y]] as Punto2[])), [[.4, .97], [.4, .8], [.53, .8], [.53, .97]], ...[.46, .6, .74].map(y => [[.75, y], [.86, y]] as Punto2[]), [[.04, .97], [1, .97]]],
  cohete: [[[.5, .02], [.38, .16], [.33, .34], [.34, .7], [.66, .7], [.67, .34], [.62, .16], [.5, .02]], arco(.5, .34, .075, 0, 2.05, 14), [[.34, .52], [.17, .72], [.18, .84], [.34, .72]], [[.66, .52], [.83, .72], [.82, .84], [.66, .72]], [[.42, .73], [.4, .86], [.45, .82], [.5, .99], [.55, .82], [.6, .86], [.58, .73]], [[.1, .2], [.1, .3]], [[.05, .25], [.15, .25]], [[.88, .1], [.88, .2]], [[.83, .15], [.93, .15]]],
  bandera: [[[0, .97], [.2, .7], [.28, .74], [.52, .34], [.68, .6], [.75, .55], [1, .97]], [[.52, .34], [.52, .02]], [[.52, .03], [.65, .07], [.75, .02], [.87, .06], [.86, .23], [.75, .19], [.65, .24], [.52, .2]], [[.41, .53], [.48, .58], [.53, .51], [.6, .57]]],
  barco: [[[.1, .7], [.2, .88], [.78, .88], [.93, .68], [.1, .7]], [[.5, .7], [.5, .05]], [[.47, .12], [.16, .6], [.47, .6]], [[.54, .16], [.82, .58], [.54, .6]], [[.5, .05], [.64, .09], [.5, .13]], [[0, .95], [.12, .91], [.24, .96], [.36, .92], [.48, .97], [.6, .92], [.74, .97], [.88, .92], [1, .96]]],
  faro: [[[.36, .92], [.42, .34], [.6, .34], [.66, .92], [.36, .92]], [[.38, .34], [.64, .34]], [[.43, .34], [.43, .2], [.59, .2], [.59, .34]], [[.4, .2], [.51, .08], [.62, .2], [.4, .2]], [[.41, .5], [.62, .46]], [[.39, .66], [.64, .61]], [[.37, .82], [.65, .77]], [[.68, .25], [.95, .16]], [[.68, .28], [.97, .3]], [[.34, .25], [.06, .16]], [[.34, .28], [.04, .3]], [[.12, .95], [.3, .91], [.5, .95], [.7, .91], [.9, .95]]],
  copa: [[[.27, .08], [.29, .34], [.38, .5], [.5, .55], [.62, .5], [.71, .34], [.73, .08], [.27, .08]], [[.27, .14], [.12, .14], [.13, .3], [.22, .38], [.31, .39]], [[.73, .14], [.88, .14], [.87, .3], [.78, .38], [.69, .39]], [[.5, .55], [.5, .76]], [[.35, .92], [.38, .77], [.62, .77], [.65, .92], [.35, .92]], [[.5, .17], [.53, .26], [.61, .26], [.55, .32], [.57, .41], [.5, .36], [.43, .41], [.45, .32], [.39, .26], [.47, .26], [.5, .17]]],
  libro: [[[.5, .28], [.36, .2], [.18, .19], [.04, .24], [.04, .8], [.18, .75], [.36, .76], [.5, .84], [.64, .76], [.82, .75], [.96, .8], [.96, .24], [.82, .19], [.64, .2], [.5, .28]], [[.5, .28], [.5, .84]], ...[.36, .48, .6].flatMap(y => [[[.13, y], [.28, y - .02], [.41, y + .03]], [[.59, y + .03], [.73, y - .02], [.87, y]]] as Punto2[][])],
  boli: [[[.08, .92], [.13, .74], [.74, .1], [.9, .25], [.27, .88], [.08, .92]], [[.13, .74], [.27, .88]], [[.64, .2], [.8, .35]], [[.36, .96], [.5, .91], [.62, .96], [.76, .91], [.95, .95]]],
  timon: [arco(.5, .5, .33, -.5, 1.55, 30), arco(.5, .5, .22, -.5, 1.55, 24), arco(.5, .5, .06, 0, 2.1, 12), ...Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return [[.5 + Math.cos(a) * .07, .5 + Math.sin(a) * .07], [.5 + Math.cos(a) * .48, .5 + Math.sin(a) * .48]] as Punto2[]; })],
};
/** Da pulso a unas líneas rectas: las parte en tramos cortos y las hace temblar un poco. */
function pulso(p: Punto2[], paso: number, tiembla: number): Punto2[] {
  const o: Punto2[] = []; for (let i = 0; i + 1 < p.length; i++) { const [a, b] = [p[i], p[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / paso)); for (let k = 0; k < n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } o.push(p[p.length - 1]);
  const f = rnd() * 9, g = rnd() * 9; return o.map(([x, y], i) => [x + Math.sin(i * .5 + f) * tiembla, y + Math.sin(i * .43 + g) * tiembla]);
}

export function componer(W: number): Pagina[] {
  s0 = 4711; const P: Pagina[] = [], IZQ = 1.75, DER = .85, filas = Math.floor((ALTO - ARRIBA - .75) / RENGLON), X1 = W - DER; let em = .81;
  let pg!: Pagina, fila = 0; const nueva = () => { pg = { trazos: [], enlaces: [], fotos: [], izq: P.length % 2 === 0 }; P.push(pg); fila = 0; }, Y = (f = fila) => ARRIBA + f * RENGLON - .07;
  const letra = (ch: string, x: number, y: number, e: number, v: number, r: number) => {
    const g = glifo(ch, LETRA), a = de(.022), c = Math.cos(a), s = Math.sin(a), k = e * (1 + de(.035)), inc = de(.03), sube = de(.018) * e, f = rnd() * 9;
    for (const t of g) pg.trazos.push({ v, r: t.length === 3 ? r * 1.3 : r, p: t.map(([px, py], i) => { const qx = (px - py * inc) * k, qy = py * k; return [x + qx * c - qy * s + Math.sin(i * .37 + f) * .0045 * e, y + sube + qx * s + qy * c + Math.sin(i * .31 + f * 2) * .0045 * e]; }) });
  };
  /** Pie de foto en el hueco blanco de la instantánea, en una o dos líneas. */
  const pieDe = (pie: string, xc: number, y: number, lado: number) => { let l = [L(pie)]; const an = lado - .35, cabe = (q: string[]) => Math.min(.6, lado * .115, ...q.map(t => an / ancho(t, 1))); if (cabe(l) < Math.min(.6, lado * .115) * .8) { const p = l[0].split(' '), m = p.map((_, i) => [p.slice(0, i + 1).join(' '), p.slice(i + 1).join(' ')]).slice(0, -1); if (m.length) l = m.reduce((a, b) => cabe(b) > cabe(a) ? b : a); } const e = l.length > 1 ? Math.min(cabe(l), lado * .085) : cabe(l); if (e < .29) return;   // tan pequeño no se lee
    l.forEach((t, i) => { let x = xc - ancho(t, e) / 2; const yb = y + lado * (l.length > 1 ? 1.055 + i * .09 : 1.1); for (const ch of t) { letra(ch, x, yb, e, 50, Math.min(.022, e * .045)); x += ancho(ch, e); } }); };
  const raya = (xa: number, xb: number, y: number, v = 60, r = .025) => pg.trazos.push({ v, r, p: pulso([[xa, y + de(.03)], [(xa + xb) / 2, y + .02 + de(.03)], [xb, y + de(.04)]], .16, .008) });
  /** Escribe un texto a partir de x; devuelve dónde se queda. `sub` subraya entero (enlaces). */
  const escribe = (html: string, x: number, x0: number, e: number, v: number, r: number, sub?: string) => {
    let marca = !!sub, ini = x, y = Y(), fin = x; const cierra = () => { if (marca && fin > ini + .1) { raya(ini, fin, y + .17); if (sub) pg.enlaces.push({ x: ini - .1, y: y - .62, w: fin - ini + .2, h: .88, href: sub }); } };
    for (const tr of html.split(/(<[^>]+>)/)) {
      if (tr[0] === '<') { if (!sub) { cierra(); marca = tr[1] !== '/'; ini = x; } continue; }
      for (const pal of tr.match(/\S+\s*|\s+/g) ?? []) {
        const limpia = pal.trimEnd(), w = ancho(limpia, e); if (limpia && x + w > X1 && x > x0 + .1) { cierra(); fila++; if (fila >= filas) nueva(); x = ini = fin = x0; y = Y(); }
        for (let i = 0; i < limpia.length; i++) letra(limpia[i], x + ancho(limpia.slice(0, i), e), y, e, v, r); if (limpia) fin = x + w; x += ancho(pal, e) + de(.012);
        if (limpia && tr[0] !== '<' && x === ini) ini = x;
      }
    } cierra(); return x;
  };
  let apretado = false; const puestas = new Set<string>();
  const seccion = (pag: Bloque[]) => {
    nueva();
    for (const b of pag) {
      if (b.t === 'titulo') {
        fila = 1; const e = Math.min(1.72, (X1 - IZQ - 2.5) / ancho(b.x, 1)); const x = escribe(b.x, IZQ, IZQ, e, 30, .036); raya(IZQ - .05, x + .1, Y() + .27, 46, .031); raya(x - .05, IZQ + .35, Y() + .39, 52, .029);
        const d = DIBUJOS[b.dibujo ?? '']; if (d) for (const l of d) pg.trazos.push({ v: 44, r: .025, p: pulso(l.map(([x, y]) => [X1 - 1.95 + x * 1.95, .75 + y * 1.95]), .1, .007) }); fila = 3;
      } else if (b.t === 'parrafo') { escribe(b.x, IZQ, IZQ, em, 58, .027); fila += 2; }
      else if (b.t === 'enlaces') { for (const [t, h] of b.l) { escribe(t, IZQ, IZQ, em, 54, .027, h); fila += 1.5; } fila = Math.ceil(fila); }
      else if (b.t === 'punto') {
        const x0 = IZQ + (b.n ? .78 : .62); const lineas = Math.ceil(ancho(b.x + '  ' + (b.nota ?? '') + (b.href ? '            ' : ''), em) / (X1 - x0) * 1.1); if (fila >= filas - 1 || (fila > 6 && fila + lineas > filas)) nueva();
        if (b.n) letra(String(b.n), IZQ - .02, Y(), em, 50, .028), letra('.', IZQ + .02 + ancho(String(b.n), em), Y(), em, 50, .028); else pg.trazos.push({ v: 40, r: .029, p: pulso([[IZQ + .02, Y() - .19], [IZQ + .33, Y() - .22]], .08, .004) });
        const x = escribe(b.x, x0, x0, em, 58, .027), nota = b.nota ? '(' + b.nota + ')' : ''; let q = x + .12; const en = em * .8;
        if (nota) { if (q + ancho(nota, en) > X1) { fila++; if (fila >= filas) nueva(); q = x0; } q = escribe(nota, q, x0, en, 58, .023) + .3; }
        if (b.href) { const t = b.href.replace('https://', '').replace('cgalvaro.github.io', '').replace(/\//g, '').toLowerCase().replace(/_/g, ' '), u = t; if (q + ancho(u, en) > X1) { fila++; if (fila >= filas) nueva(); q = x0; } escribe(u, q, x0, en, 52, .025, b.href); }
        fila += 1.5; if (fila % 1) fila = apretado ? Math.floor(fila) : Math.ceil(fila);
      } else if (b.t === 'rodeados') {
        let x = IZQ + .3; for (const t of b.l) { const w = ancho(t, em * .92); if (x + w + .3 > X1) { fila += 2; x = IZQ + .3; } escribe(t, x, x, em * .92, 52, .028); const cy = Y() - .22; pg.trazos.push({ v: 52, r: .025, p: arco(x + w / 2, cy, w / 2 + .34, -.62 + de(.1), 1.5, 40, .6).map(([a, c], i) => [a + i * .004, c + Math.sin(i * .2) * .02 + i * .0015]) }); x += w + 1.05; } fila += 2;
      } else if (b.t === 'fotos') {
        // en lo que quede de página, pegadas con celo
        const libre = ALTO - .8 - (Y() - .45), n = Math.min(b.l.length, W > 13 ? 3 : 2), hueco = X1 - IZQ + .7; if (libre < 3.1) continue; const lado = Math.min((hueco - .35 * (n - 1)) / n, libre / 1.24, 5.4), sob = Math.min(hueco - lado * n, 1.1 * (n - 1)), xi = IZQ - .35 + (hueco - lado * n - sob) / 2, y = Y() - .4 + Math.max(0, (libre - lado * 1.22) * .4);
        b.l.slice(0, n).forEach(([src, pie, recorte], i) => { const x = xi + i * (lado + sob / Math.max(1, n - 1)), giro = [-.035, .028, -.02][i] + de(.012); puestas.add(src); pg.fotos.push({ src, recorte, x, y: y + (i % 2) * .16, w: lado, h: lado * 1.2, giro }); pieDe(pie, x + lado / 2, y + (i % 2) * .16, lado); });
      }
    }
  };
  // cada apartado, en las menos páginas posibles: si no cabe por poco, la letra se aprieta
  const todo = cuaderno(); for (const pag of todo) {
    const n = P.length, prueba = ([e, a]: [number, boolean]) => { P.length = n; s0 = 4711 + n * 97; em = e; apretado = a; for (const f of pag) if (f.t === 'fotos') f.l.forEach(q => puestas.delete(q[0])); seccion(pag); return P.length - n + (pag.some(f => f.t === 'fotos') && !P[P.length - 1].fotos.length ? .5 : 0); };
    const T: [number, boolean][] = [[.81, false], [.77, false], [.81, true], [.74, true], [.7, true]], c = T.map(prueba), m = Math.min(...c); prueba(T[c.indexOf(m)]);
  }
  // las fotos que no han cabido junto a su texto, en un álbum al final
  const album = todo.flatMap(p => p.flatMap(b => b.t === 'fotos' ? b.l : [])).filter(f => !puestas.has(f[0])), porPag = album.length > 6 ? Math.ceil(album.length / 2) : 6;
  for (let i = 0; i < album.length; i += porPag) {
    const l = album.slice(i, i + porPag), fl = Math.ceil(l.length / 2), alto = (ALTO - 1.7) / fl, lado = Math.min((W - 2.6) / 2, (alto - .75) / 1.2, 6); nueva(); em = .6;
    l.forEach(([src, pie, recorte], k) => { const sola = k === l.length - 1 && k % 2 === 0, cxx = sola ? W / 2 : W * (k % 2 ? .735 : .265), y = .95 + Math.floor(k / 2) * alto + (k % 2) * .3; pg.fotos.push({ src, recorte, x: cxx - lado / 2, y, w: lado, h: lado * 1.2, giro: de(.045) });
      pieDe(pie, cxx, y, lado); });
  }
  return P;
}

/** Pasa los trazos al tiempo: cuándo toca cada punto, con qué presión, y los saltos del boli en el aire. */
export function recorrer(pg: Pagina): Recorrido {
  const n = pg.trazos.reduce((s, t) => s + t.p.length + 2, 0), t = new Float32Array(n), X = new Float32Array(n), Yy = new Float32Array(n), aire = new Uint8Array(n), seg = new Uint32Array(n), tr = new Float32Array(n * 7); let i = 0, k = 0, T = 0, ux = NaN, uy = NaN;
  const pon = (x: number, y: number, a: number) => { t[i] = T; X[i] = x; Yy[i] = y; aire[i] = a; seg[i] = k; i++; };
  for (const { p, v, r } of pg.trazos) {
    if (!isNaN(ux)) { const d = Math.hypot(p[0][0] - ux, p[0][1] - uy); if (d > .04) { T += .007 + Math.min(.32, d / 95); } }
    pon(p[0][0], p[0][1], 1); const f = rnd() * 30, N = p.length;
    for (let j = 1; j < N; j++) {
      const [a, b] = [p[j - 1], p[j]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), u = j / N; T += d / (v * (.62 + .62 * Math.sin(Math.PI * u)));
      const pr = (h: number) => r * (.93 + .13 * Math.sin(h * .21 + f) + .05 * Math.sin(h * .9 + f * 3)) * (h < 1 || h > N - 2 ? .86 : 1), o = k * 7;
      tr[o] = a[0]; tr[o + 1] = a[1]; tr[o + 2] = b[0]; tr[o + 3] = b[1]; tr[o + 4] = pr(j - 1); tr[o + 5] = pr(j); tr[o + 6] = .8 + .2 * Math.sin(j * .16 + f * 2) * Math.sin(f + j * .07) - (j < 2 && rnd() < .2 ? .35 : 0); k++; pon(b[0], b[1], 0);
    } [ux, uy] = p[N - 1];
  }
  // ninguna página tarda más de unos 13 s: las densas se escriben con más prisa
  const prisa = Math.min(1, 13 / T); for (let q = 0; q < i; q++) t[q] *= prisa; T *= prisa;
  return { t: t.subarray(0, i), x: X.subarray(0, i), y: Yy.subarray(0, i), aire: aire.subarray(0, i), seg: seg.subarray(0, i), tramos: tr.subarray(0, k * 7), n: k, dura: T };
}
