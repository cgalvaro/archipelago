// La «obra»: con esto se levantan los edificios. Cada pieza (caja, cilindro, tejado…) se va sumando a una sola malla,
// así que una isla entera con miles de piezas se pinta de una vez.
//
// Ejes: x este, z sur (hacia la cámara), y arriba. Una persona mide 12 unidades; una planta, unas 15.
// x y z son el CENTRO de la pieza; y es su BASE.
import * as THREE from 'three';

/** Texturas de píxel que pinta el sombreador (materiales.ts). */
export const M = {
  liso: 0, ladrillo: 1, tabla: 2, teja: 3, piedra: 4, vidrio: 5, hoja: 6, chapa: 7, losa: 8, tela: 9, moqueta: 10,
} as const;

export interface Op {
  /** textura: M.ladrillo, M.tabla… */
  mat?: number;
  /** 0 nada · (0,1] ventana: de noche se enciende en cálido, unas sí y otras no · (1,2] interior: de noche luce con su
   *  propio color · negativo: neón o bombilla, siempre encendido con su color (−1 fuerte, −0.4 suave) */
  luz?: number;
  /** cambia qué ventanas se encienden; −1 = encendida siempre que sea de noche */
  fase?: number;
  /** giro sobre el eje vertical, en radianes */
  rot?: number;
}

const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _c = new THREE.Color(), _q = new THREE.Matrix4();

export class Obra {
  pos: number[] = []; nor: number[] = []; col: number[] = []; dat: number[] = []; idx: number[] = [];
  private m = new THREE.Matrix4();
  private pila: THREE.Matrix4[] = [];
  private _cristal?: Obra;
  /** lo que se dibuja aquí es transparente (cristales de verdad, para ver el interior) */
  get cristal(): Obra { const c = (this._cristal ??= new Obra()); c.m.copy(this.m); return c; }
  get tieneCristal() { return !!this._cristal; }

  /** Dibuja dentro de un sistema de coordenadas movido y girado. */
  en(x: number, y: number, z: number, rot: number, fn: () => void, escala = 1) {
    this.pila.push(this.m.clone());
    this.m.multiply(_q.makeTranslation(x, y, z)).multiply(new THREE.Matrix4().makeRotationY(rot));
    if (escala !== 1) this.m.multiply(new THREE.Matrix4().makeScale(escala, escala, escala));
    fn(); this.m = this.pila.pop()!;
  }
  /** Como en(), pero con giros en los tres ejes. */
  girado(x: number, y: number, z: number, rx: number, ry: number, rz: number, fn: () => void) {
    this.pila.push(this.m.clone());
    this.m.multiply(_q.makeTranslation(x, y, z)).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
    fn(); this.m = this.pila.pop()!;
  }

  private vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, d: [number, number, number]) {
    _v.set(x, y, z).applyMatrix4(this.m); _n.set(nx, ny, nz).transformDirection(this.m);
    this.pos.push(_v.x, _v.y, _v.z); this.nor.push(_n.x, _n.y, _n.z); this.col.push(_c.r, _c.g, _c.b); this.dat.push(...d);
    return this.pos.length / 3 - 1;
  }
  private dato(o: Op): [number, number, number] { return [o.mat ?? 0, o.luz ?? 0, o.fase ?? Math.random()]; }

  /** Cara plana de 3 o más vértices, en sentido antihorario vista desde fuera. */
  cara(p: [number, number, number][], color: string, o: Op = {}, doble = false) {
    _c.set(color); const d = this.dato(o);
    const [a, b, c] = p, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz); if (l < 1e-6) return; nx /= l; ny /= l; nz /= l;
    for (const s of doble ? [1, -1] : [1]) {
      const i = p.map(q => this.vert(q[0], q[1], q[2], nx * s, ny * s, nz * s, d));
      for (let k = 1; k < i.length - 1; k++) s > 0 ? this.idx.push(i[0], i[k], i[k + 1]) : this.idx.push(i[0], i[k + 1], i[k]);
    }
  }

  /** Caja: x,z centro; y base; w ancho (x), h alto (y), d fondo (z). */
  caja(x: number, y: number, z: number, w: number, h: number, d: number, color: string, o: Op = {}) {
    if (o.rot) { const { rot, ...r } = o; return this.en(x, y, z, rot, () => this.caja(0, 0, 0, w, h, d, color, r)); }
    const a = x - w / 2, b = x + w / 2, e = y + h, f = z - d / 2, g = z + d / 2, k = { ...o, fase: o.fase ?? Math.random() };
    this.cara([[a, y, g], [b, y, g], [b, e, g], [a, e, g]], color, k);
    this.cara([[b, y, f], [a, y, f], [a, e, f], [b, e, f]], color, k);
    this.cara([[b, y, g], [b, y, f], [b, e, f], [b, e, g]], color, k);
    this.cara([[a, y, f], [a, y, g], [a, e, g], [a, e, f]], color, k);
    this.cara([[a, e, g], [b, e, g], [b, e, f], [a, e, f]], color, k);
    if (y > .5) this.cara([[a, y, f], [b, y, f], [b, y, g], [a, y, g]], color, k);
  }

  /** Cilindro o tronco de cono vertical. r2 = radio de arriba (0 = cono). n = lados. */
  cil(x: number, y: number, z: number, r: number, h: number, color: string, o: Op & { n?: number; r2?: number } = {}) {
    const n = o.n ?? 10, r2 = o.r2 ?? r, k = { ...o, fase: o.fase ?? Math.random() }, p = (a: number, q: number, yy: number): [number, number, number] => [x + Math.cos(a) * q, yy, z + Math.sin(a) * q];
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2;
      if (r2 > .01) this.cara([p(b, r, y), p(a, r, y), p(a, r2, y + h), p(b, r2, y + h)], color, k);
      else this.cara([p(b, r, y), p(a, r, y), [x, y + h, z]], color, k);
    }
    if (r2 > .01) this.cara(Array.from({ length: n }, (_, i) => p(-i / n * Math.PI * 2, r2, y + h)), color, k);
    if (y > .5) this.cara(Array.from({ length: n }, (_, i) => p(i / n * Math.PI * 2, r, y)), color, k);
  }

  /** Barra entre dos puntos (vigas, cables, barandillas, grúas). */
  barra(a: [number, number, number], b: [number, number, number], g: number, color: string, o: Op = {}) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz); if (l < .01) return;
    this.pila.push(this.m.clone());
    const qt = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / l, dy / l, dz / l));
    this.m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(...a), qt, new THREE.Vector3(1, 1, 1)));
    this.caja(0, 0, 0, g, l, g, color, o); this.m = this.pila.pop()!;
  }

  /** Bola facetada (copas de árbol, globos, cúpulas con media=true). */
  bola(x: number, y: number, z: number, r: number, color: string, o: Op & { n?: number; media?: boolean; ey?: number } = {}) {
    const n = o.n ?? 8, m = Math.max(3, Math.round(n / 2)), ey = o.ey ?? 1, k = { ...o, fase: o.fase ?? Math.random() }, i0 = o.media ? m / 2 : 0;
    const p = (i: number, j: number): [number, number, number] => { const t = Math.PI * (i / m) - Math.PI / 2, a = j / n * Math.PI * 2; return [x + Math.cos(t) * Math.cos(a) * r, y + Math.sin(t) * r * ey, z + Math.cos(t) * Math.sin(a) * r]; };
    for (let i = i0; i < m; i++) for (let j = 0; j < n; j++) {
      const i2 = Math.min(m, i + 1);
      if (i2 >= m) this.cara([p(i, j + 1), p(i, j), p(m, j)], color, k);
      else if (i <= 0) this.cara([p(0, j), p(i2, j), p(i2, j + 1)], color, k);
      else this.cara([p(i, j + 1), p(i, j), p(i2, j), p(i2, j + 1)], color, k);
    }
  }

  /** Tejado a dos aguas. eje 'z': la cumbrera va de norte a sur y el triángulo mira a la cámara; 'x': de este a oeste. */
  tejado(x: number, y: number, z: number, w: number, h: number, d: number, color: string, o: Op & { eje?: 'x' | 'z'; hastial?: string; matHastial?: number } = {}) {
    if (o.eje === 'x') { const r = { ...o, eje: 'z' as const }; return this.en(x, y, z, Math.PI / 2, () => this.tejado(0, 0, 0, d, h, w, color, r)); }
    const a = x - w / 2, b = x + w / 2, f = z - d / 2, g = z + d / 2, e = y + h, k = { mat: M.teja, ...o }, hc = o.hastial ?? color, hk = { mat: o.matHastial ?? 0, luz: 0 };
    this.cara([[b, y, g], [b, y, f], [x, e, f], [x, e, g]], color, k); this.cara([[a, y, f], [a, y, g], [x, e, g], [x, e, f]], color, k);
    this.cara([[a, y, g], [b, y, g], [x, e, g]], hc, hk); this.cara([[b, y, f], [a, y, f], [x, e, f]], hc, hk);
    this.cara([[a, y, f], [b, y, f], [b, y, g], [a, y, g]], hc, hk);
  }

  /** Pared que mira al sur con forma de arco: relleno plano (puerta, ventana, vidriera). base y ancho w, alto total h. */
  arco(x: number, y: number, z: number, w: number, h: number, color: string, o: Op & { apuntado?: boolean } = {}) {
    const r = w / 2, p: [number, number, number][] = [[x - r, y, z], [x + r, y, z]], alto = o.apuntado ? w * .85 : r;
    for (let i = 0; i <= 8; i++) { const t = i / 8; if (o.apuntado) { const u = t * 2 - 1; p.push([x + r * -u * 1, y + h - alto * Math.pow(Math.abs(u), 1.7), z]); } else p.push([x + Math.cos(t * Math.PI) * r, y + h - alto + Math.sin(t * Math.PI) * alto, z]); }
    this.cara(p, color, o);
  }

  /** Bandera o lona que ondea. Sale del mástil (x,y,z) hacia +x. */
  bandera(x: number, y: number, z: number, w: number, h: number, color: string, o: { mastil?: number; colorMastil?: string; franjas?: string[]; luz?: number } = {}) {
    const n = Math.max(4, Math.round(w / 2)), fr = o.franjas ?? [color];
    if (o.mastil) { this.caja(x, y - o.mastil + h, z, 1.2, o.mastil + 1, 1.2, o.colorMastil ?? '#eef2ff'); this.caja(x, y + h + 1, z, 2, 2, 2, '#ffd23f'); }
    for (let i = 0; i < n; i++) for (let j = 0; j < fr.length; j++) {
      const a = x + w * i / n, b = x + w * (i + 1) / n, y0 = y + h * (1 - (j + 1) / fr.length), y1 = y + h * (1 - j / fr.length);
      _c.set(fr[j]);
      for (const s of [1, -1]) {
        const d0: [number, number, number] = [M.tela, o.luz ?? 0, i / n], d1: [number, number, number] = [M.tela, o.luz ?? 0, (i + 1) / n];
        const q = [this.vert(a, y0, z, 0, 0, s, d0), this.vert(b, y0, z, 0, 0, s, d1), this.vert(b, y1, z, 0, 0, s, d1), this.vert(a, y1, z, 0, 0, s, d0)];
        s > 0 ? this.idx.push(q[0], q[1], q[2], q[0], q[2], q[3]) : this.idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
      }
    }
  }

  /** Rótulo con letra de píxel de 3×5 mirando al sur. x es el centro; e, el tamaño de cada píxel. Devuelve el ancho. */
  texto(t: string, x: number, y: number, z: number, e: number, color: string, o: Op & { grosor?: number } = {}) {
    const an = anchoTexto(t) * e; let cx = x - an / 2;
    for (const ch of t.toUpperCase()) {
      const g = LETRAS[ch] ?? LETRAS['?'], w = ch === ' ' ? 2 : g[0].length;
      if (ch !== ' ') g.forEach((f, j) => { for (let i = 0; i < f.length; i++) if (f[i] === '#') { let l = 1; while (f[i + l] === '#') l++; this.caja(cx + (i + l / 2) * e, y + (4 - j) * e, z, l * e, e, o.grosor ?? e, color, o); i += l - 1; } });
      cx += (w + 1) * e;
    }
    return an;
  }

  /** Casco de barco a lo largo de z, con la proa hacia +z. L eslora, W manga, H puntal; y = línea de flotación. */
  casco(x: number, y: number, z: number, L: number, W: number, H: number, color: string, o: { cubierta?: string; franja?: string; calado?: number; borda?: string; popa?: number } = {}) {
    const n = 12, cal = o.calado ?? H * .5, an = (t: number) => (t < .5 ? .5 * (o.popa ?? .74) + .5 * (1 - (o.popa ?? .74)) * Math.sin(t * Math.PI) : .5 * Math.pow(Math.max(0, 1 - Math.pow((t - .5) * 2, 2.4)), .75)) * W;
    const alto = (t: number) => y + H * (1 + .38 * Math.pow(Math.abs(t - .42) * 1.7, 2.2)), zz = (t: number) => z - L / 2 + L * t;
    for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 1) / n;
      for (const s of [1, -1]) {
        const niv = (t: number, k: number): [number, number, number] => k === 0 ? [x + s * an(t) * .45, y - cal, zz(t) - (t > .9 ? L * .05 : 0)] : k === 1 ? [x + s * an(t) * .92, y + H * .15, zz(t)] : k === 2 ? [x + s * an(t) * .98, y + (alto(t) - y) * .7, zz(t)] : [x + s * an(t), alto(t), zz(t)];
        [color, color, o.franja ?? color].forEach((c, k) => { const q = [niv(a, k), niv(b, k), niv(b, k + 1), niv(a, k + 1)]; this.cara(s > 0 ? [q[1], q[0], q[3], q[2]] : q, c, { mat: M.tabla }); });
        const q = [niv(a, 3), niv(b, 3)], g = 1.1, bo = o.borda ?? '#5b3b1c';                 // regala
        this.barra(q[0], q[1], g, bo);
        const c0: [number, number, number] = [x, alto(a) - H * .3, zz(a)], c1: [number, number, number] = [x, alto(b) - H * .3, zz(b)], e0: [number, number, number] = [x + s * an(a) * .97, c0[1], c0[2]], e1: [number, number, number] = [x + s * an(b) * .97, c1[1], c1[2]];
        this.cara(s > 0 ? [c0, c1, e1, e0] : [c1, c0, e0, e1], o.cubierta ?? '#d8a15c', { mat: M.tabla });
        const i0 = niv(a, 3), i1 = niv(b, 3); this.cara(s > 0 ? [e0, e1, i1, i0] : [e1, e0, i0, i1], o.borda ?? '#5b3b1c');   // interior de la borda
      }
    }
    const t0 = an(0), h0 = alto(0); this.cara([[x + t0 * .45, y - cal, zz(0)], [x - t0 * .45, y - cal, zz(0)], [x - t0 * .92, y + H * .15, zz(0)], [x - t0, h0, zz(0)], [x + t0, h0, zz(0)], [x + t0 * .92, y + H * .15, zz(0)]], color, { mat: M.tabla });
  }

  /** Vela hinchada, transversal al barco (mira a proa, +z). x centro, y base. arriba = proporción del ancho de arriba. */
  vela(x: number, y: number, z: number, w: number, h: number, color: string, o: { panza?: number; arriba?: number; franjas?: string[] } = {}) {
    const n = 4, m = 6, pz = o.panza ?? w * .22, ar = o.arriba ?? .8, p = (i: number, j: number): [number, number, number] => { const u = i / n * 2 - 1, v = j / m; return [x + u * w / 2 * (1 - (1 - ar) * v), y + h * v, z + pz * (1 - u * u) * Math.sin(Math.PI * (.18 + v * .72))]; };
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) this.cara([p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)], o.franjas ? o.franjas[j % o.franjas.length] : color, {}, true);
  }

  geometria() {
    const g = new THREE.BufferGeometry(), f = (a: number[], n: number) => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', f(this.pos, 3)); g.setAttribute('normal', f(this.nor, 3)); g.setAttribute('color', f(this.col, 3)); g.setAttribute('dato', f(this.dat, 3));
    g.setIndex(this.pos.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.idx), 1) : new THREE.BufferAttribute(new Uint16Array(this.idx), 1));
    return g;
  }
}

const G = (s: string) => s.split('/').map(f => f.replace(/\./g, ' '));
const LETRAS: Record<string, string[]> = {
  A: G('###/#.#/###/#.#/#.#'), B: G('##./#.#/##./#.#/##.'), C: G('###/#../#../#../###'), D: G('##./#.#/#.#/#.#/##.'), E: G('###/#../##./#../###'),
  F: G('###/#../##./#../#..'), G: G('###/#../#.#/#.#/###'), H: G('#.#/#.#/###/#.#/#.#'), I: G('#/#/#/#/#'), J: G('..#/..#/..#/#.#/###'), K: G('#.#/#.#/##./#.#/#.#'),
  L: G('#../#../#../#../###'), M: G('#...#/##.##/#.#.#/#...#/#...#'), N: G('#..#/##.#/#.##/#..#/#..#'), 'Ñ': G('####/##.#/#.##/#..#/#..#'), O: G('###/#.#/#.#/#.#/###'), P: G('###/#.#/###/#../#..'),
  Q: G('###/#.#/#.#/###/..#'), R: G('###/#.#/##./#.#/#.#'), S: G('###/#../###/..#/###'), T: G('###/.#./.#./.#./.#.'), U: G('#.#/#.#/#.#/#.#/###'), V: G('#.#/#.#/#.#/#.#/.#.'),
  W: G('#...#/#...#/#.#.#/##.##/#...#'), X: G('#.#/#.#/.#./#.#/#.#'), Y: G('#.#/#.#/.#./.#./.#.'), Z: G('###/..#/.#./#../###'),
  0: G('###/#.#/#.#/#.#/###'), 1: G('.#/##/.#/.#/.#'), 2: G('###/..#/###/#../###'), 3: G('###/..#/.##/..#/###'), 4: G('#.#/#.#/###/..#/..#'), 5: G('###/#../###/..#/###'),
  6: G('###/#../###/#.#/###'), 7: G('###/..#/..#/.#./.#.'), 8: G('###/#.#/###/#.#/###'), 9: G('###/#.#/###/..#/###'),
  '-': G('.../.../###/.../...'), '·': G('././#/./.'), '.': G('./././././#').slice(0, 5), '!': G('#/#/#/./#'), '?': G('###/..#/.#./.../.#.'), '+': G('.../.#./###/.#./...'), ':': G('./#/./#/.'), '%': G('#.#/..#/.#./#../#.#'), '$': G('###/##./###/.##/###'), '&': G('##./##./###/#.#/###'), '/': G('..#/..#/.#./#../#..'), "'": G('#/#/./././.').slice(0, 5), ' ': G('../../../../..'),
};
export const anchoTexto = (t: string) => [...t.toUpperCase()].reduce((a, c) => a + (c === ' ' ? 2 : (LETRAS[c] ?? LETRAS['?'])[0].length) + 1, -1);
