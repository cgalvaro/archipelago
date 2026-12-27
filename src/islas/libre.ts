// Fun: la pista del maratón, el gimnasio y el faro con la biblioteca dentro.
// Lo que se mueve (corredores, levantadores, gaviotas, humo, fuego, confeti) son cubos de tres mallas repetidas: «Cubos».
import * as THREE from 'three';
import { M, Obra, type Op } from '../motor/obra';
import { matMundo, GLSL_COMUN, U } from '../motor/materiales';
import { FORMA, SUELO, abrir, altura } from '../mundo/mapa';
import type { Arbol, IslaHecha } from './tipos';

type V3 = [number, number, number];
const TAU = Math.PI * 2, F = FORMA.libre;
/** Altura del terreno en coordenadas de la isla. */
const suelo = (x: number, z: number) => altura(F.x + abrir('libre', x), F.z + z) - SUELO;
/** Azar con semilla: la isla sale igual cada vez. */
let semilla = 7; const rnd = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; };
const de = <T,>(l: readonly T[]) => l[Math.floor(rnd() * l.length)];

/* ============================== CUBOS QUE SE MUEVEN ============================== */
const _p = new THREE.Vector3(), _e = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _d = new THREE.Vector3(), _y = new THREE.Vector3(0, 1, 0), _u = new THREE.Euler(), _c = new THREE.Color(), _r = new THREE.Vector3(), _q0 = new THREE.Quaternion();
class Cubos {
  malla: THREE.InstancedMesh; private i = 0; private hecho = false; private P = new THREE.Matrix4();
  constructor(private max: number, luz: number) {
    const o = new Obra(); o.caja(0, 1, 0, 1, 1, 1, '#ffffff', { luz, fase: -1 }); const g = o.geometria(); g.translate(0, -1, 0);
    this.malla = new THREE.InstancedMesh(g, matMundo, max); this.malla.frustumCulled = false; this.malla.setColorAt(0, _c.set('#fff'));
  }
  empezar() { this.i = 0; this.marco(0, 0, 0); }
  terminar() { if (!this.hecho) { this.malla.count = this.i; this.hecho = true; } this.malla.instanceMatrix.needsUpdate = true; this.malla.instanceColor!.needsUpdate = true; }
  marco(x: number, y: number, z: number, rot = 0, inc = 0) { this.P.compose(_p.set(x, y, z), _q.setFromEuler(_u.set(inc, rot, 0, 'YXZ')), _e.set(1, 1, 1)); }
  private pon(c: string) { if (this.i >= this.max) return; _m.premultiply(this.P); this.malla.setMatrixAt(this.i, _m); this.malla.setColorAt(this.i, _c.set(c)); this.i++; }
  caja(x: number, y: number, z: number, w: number, h: number, d: number, c: string) { _m.compose(_p.set(x, y, z), _q0, _e.set(w || 1e-4, h || 1e-4, d || 1e-4)); this.pon(c); }
  palo(a: V3, b: V3, w: number, d: number, c: string) { _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = _d.length() || 1e-4; _d.divideScalar(l); _m.compose(_p.set(a[0], a[1], a[2]), _q.setFromUnitVectors(_y, _d), _e.set(w, l, d)); this.pon(c); }
  /** Brazo o pierna con su articulación: de a hasta b, dos huesos de largo l, doblando hacia «polo». */
  codo(a: V3, b: V3, l: number, polo: V3, g: number, c1: string, c2: string) {
    _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); let L = _d.length(); _d.divideScalar(L || 1); L = Math.min(L, l * 1.98); const h = Math.sqrt(Math.max(0, l * l - L * L / 4));
    _r.set(...polo); _r.addScaledVector(_d, -_r.dot(_d)).normalize();
    const m: V3 = [a[0] + _d.x * L / 2 + _r.x * h, a[1] + _d.y * L / 2 + _r.y * h, a[2] + _d.z * L / 2 + _r.z * h], f: V3 = [a[0] + _d.x * L, a[1] + _d.y * L, a[2] + _d.z * L];
    this.palo(a, m, g, g, c1); this.palo(m, f, g * .86, g * .86, c2);
  }
}
const CIFRAS = ['###/#.#/#.#/#.#/###', '.#./##./.#./.#./###', '###/..#/###/#../###', '###/..#/.##/..#/###', '#.#/#.#/###/..#/..#', '###/#../###/..#/###', '###/#../###/#.#/###', '###/..#/..#/.#./.#.', '###/#.#/###/#.#/###', '###/#.#/###/..#/###'].map(s => s.split('/'));

/** Alguien corriendo, visto por dentro: +z es hacia delante. p es la fase de la zancada. */
interface Corredor { camiseta: string; pantalon: string; piel: string; pelo: string; zapa: string; n: number }
function corredor(t: Cubos, c: Corredor, p: number, paso = 1) {
  const y = 5 + Math.abs(Math.sin(p)) * .9 * paso;
  for (const s of [1, -1]) {
    const f = p + (s > 0 ? 0 : Math.PI), pz = 3.5 * Math.cos(f) * paso - .4, py = .5 + Math.max(0, -Math.sin(f)) * 3 * paso;
    t.codo([s, y, 0], [s, py + .5, pz], 2.75, [0, 0, 1], 1.5, c.piel, c.piel); t.caja(s, py - .4, pz + .5, 1.6, 1.1, 2.8, c.zapa);
    t.codo([s * 2.4, y + 4, .8], [s * 1.9, y + 2.4 - Math.cos(f) * .9, 1.2 - 2.7 * Math.cos(f) * paso], 2, [s * .5, -.6, -1], 1.05, c.piel, c.piel);
  }
  t.caja(0, y - .8, 0, 3.9, 1.9, 2.6, c.pantalon); t.palo([0, y + .6, 0], [0, y + 4.8, .9], 3.8, 2.4, c.camiseta);
  t.caja(0, y + 4.7, 1.2, 3.2, 3, 3, c.piel); t.caja(0, y + 6.8, 1, 3.5, 1.5, 3.4, c.pelo); t.caja(0, y + 5, -.4, 3.4, 2.4, .8, c.pelo);
  t.caja(-.8, y + 5.7, 2.75, .6, .8, .2, '#12122a'); t.caja(.8, y + 5.7, 2.75, .6, .8, .2, '#12122a');
  t.caja(0, y + 1.4, 1.62, 2.7, 2.5, .3, '#ffffff');
  CIFRAS[c.n % 10].forEach((f, j) => { for (let i = 0; i < 3; i++) if (f[i] === '#') { let l = 1; while (f[i + l] === '#') l++; t.caja((i + l / 2 - 1.5) * .42, y + 1.62 + (4 - j) * .42, 1.8, l * .42, .42, .2, '#1b2a6b'); i += l - 1; } });
}

/* ============================== HACES DE LUZ ============================== */
const suma = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } as const;
/** Cono de luz con polvo dentro. Suma luz sobre lo que hay detrás y no toca el alfa (que guarda el brillo). */
const matHaz = (color: string, noche: number, dia: number) => new THREE.ShaderMaterial({
  ...suma, side: THREE.DoubleSide, uniforms: { uNoche: U.uNoche, uT: U.uT, uCol: { value: new THREE.Color(color) }, uF: { value: new THREE.Vector2(dia, noche) } },
  vertexShader: `varying float vL;varying vec3 vN,vP,vO;void main(){vL=1.-uv.y;vO=position;mat4 m=modelViewMatrix;
  #ifdef USE_INSTANCING
  m=m*instanceMatrix;
  #endif
  vN=mat3(m)*normal;vec4 v=m*vec4(position,1.);vP=v.xyz;gl_Position=projectionMatrix*v;}`,
  fragmentShader: `varying float vL;varying vec3 vN,vP,vO;uniform float uNoche,uT;uniform vec3 uCol;uniform vec2 uF;${GLSL_COMUN}
void main(){float b=pow(abs(dot(normalize(vN),normalize(vP))),1.7);float polvo=.78+.44*ruido(vec2(vL*26.-uT*.5,vO.x*.12+vO.z*.12+uT*.2));
 float a=b*pow(1.-vL,1.35)*polvo*mix(uF.x,uF.y,smoothstep(.2,.95,uNoche));gl_FragColor=vec4(uCol*floor(a*14.+bayer(gl_FragCoord.xy))/14.,0.);}`,
});
/** Cono tumbado hacia +x desde el origen. */
const geoHaz = (l: number, r0: number, r1: number) => new THREE.CylinderGeometry(r0, r1, l, 20, 1, true).translate(0, -l / 2, 0).rotateZ(Math.PI / 2);

/* ============================== PIEZAS COMUNES ============================== */
const PIELES = ['#e8b98a', '#c98d5e', '#f3cda4', '#8d5a3a'], PELOS = ['#2a1a12', '#7a4a22', '#c9a24a', '#14121f'], ROPAS = ['#3d6be0', '#e0536b', '#ffd23f', '#58c08a', '#eef2ff', '#ff7a2f'];
const LOMOS = ['#a8322d', '#1f4d8f', '#2f7d4f', '#d9a441', '#6a3d8f', '#e8dcc0', '#c8553d', '#22264f', '#3f8f8a', '#8a5a2b', '#d8637a'];
interface Pers { ropa?: string; pan?: string; pelo?: string; piel?: string; rot?: number; luz?: number; brazos?: 'arriba' | 'abajo' | 'delante'; sentado?: boolean }
function persona(o: Obra, x: number, y: number, z: number, p: Pers = {}) {
  const k: Op = { luz: p.luz ?? 0, fase: -1 }, piel = p.piel ?? de(PIELES), pelo = p.pelo ?? de(PELOS), ropa = p.ropa ?? de(ROPAS), pan = p.pan ?? '#28305e';
  o.en(x, y, z, p.rot ?? 0, () => {
    let b = 4;
    if (p.sentado) { b = 3.6; for (const s of [-1, 1]) { o.caja(s, 3.4, 2, 1.6, 1.6, 4.4, pan, k); o.caja(s, 0, 3.6, 1.5, 3.6, 1.4, pan, k); o.caja(s, 0, 4.2, 1.6, .9, 2.4, '#3a2418', k); } }
    else for (const s of [-1, 1]) { o.caja(s, .8, 0, 1.5, 3.4, 1.8, pan, k); o.caja(s, 0, .3, 1.6, .9, 2.6, '#eef2ff', k); }
    o.caja(0, b, 0, 3.8, 4.5, 2.4, ropa, k);
    for (const s of [-1, 1]) {
      if (p.brazos === 'arriba') { o.barra([s * 2.3, b + 3.8, 0], [s * 3.3, b + 8.4, .4], 1.1, ropa, k); o.caja(s * 3.3, b + 8.2, .4, 1.2, 1.2, 1.2, piel, k); }
      else if (p.brazos === 'delante') { o.barra([s * 2.3, b + 3.6, 0], [s * 1.7, b + 2.2, 3], 1.1, ropa, k); o.caja(s * 1.5, b + 1.8, 3.2, 1.1, 1.1, 1.1, piel, k); }
      else { o.caja(s * 2.4, b + 1.2, 0, 1.1, 3.2, 1.6, ropa, k); o.caja(s * 2.4, b + .2, 0, 1, 1, 1.4, piel, k); }
    }
    o.caja(0, b + 4.5, 0, 3.2, 3, 3, piel, k); o.caja(0, b + 6.6, -.2, 3.5, 1.5, 3.4, pelo, k); o.caja(0, b + 4.8, -1.6, 3.4, 2.4, .8, pelo, k);
    o.caja(-.8, b + 5.5, 1.5, .6, .8, .3, '#12122a', k); o.caja(.8, b + 5.5, 1.5, .6, .8, .3, '#12122a', k);
  });
}
/** Fila de lomos de libro que mira a +z. Solo cara y canto de arriba: es lo que se ve. */
function libros(o: Obra, x0: number, x1: number, y: number, z: number, alto: number, k: Op, hueco = .08) {
  for (let x = x0; x < x1 - .5;) {
    const w = Math.min(.75 + rnd() * .75, x1 - x), h = alto * (.68 + rnd() * .3), c = de(LOMOS), a = x + .06, b = x + w - .06; x += w;
    if (rnd() < hueco) continue;
    o.cara([[a, y, z], [b, y, z], [b, y + h, z], [a, y + h, z]], c, k); o.cara([[a, y + h, z], [b, y + h, z], [b, y + h, z - 1.4], [a, y + h, z - 1.4]], '#f1e6cc', k);
    if (w > 1 && rnd() < .7) o.cara([[a, y + h * .72, z + .12], [b, y + h * .72, z + .12], [b, y + h * .84, z + .12], [a, y + h * .84, z + .12]], '#ffd98a', k);
  }
}
/** Libro gigante tumbado, con el lomo al sur. */
function librote(o: Obra, x: number, y: number, z: number, w: number, h: number, d: number, c: string, rot = 0) {
  o.en(x, y, z, rot, () => {
    o.caja(0, 0, 0, w, h * .2, d, c); o.caja(0, h * .8, 0, w, h * .2, d, c); o.caja(0, h * .2, -.5, w - 1.2, h * .6, d - 1.4, '#f3e7c8', { mat: M.chapa }); o.caja(0, .02, d / 2 - .3, w, h - .04, .8, c);
    for (const s of [-1, 1]) { o.caja(s * w * .36, .1, d / 2 + .12, .9, h - .2, .5, '#ffd98a'); o.caja(s * w * .28, .1, d / 2 + .12, .45, h - .2, .5, '#ffd98a'); }
  });
}
/** Barandilla entre dos puntos, a la misma altura. */
function baranda(o: Obra, x0: number, z0: number, x1: number, z1: number, y: number, c: string, h = 4, paso = 4, g = .8) {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / paso)); for (let i = 0; i <= n; i++) o.caja(x0 + (x1 - x0) * i / n, y, z0 + (z1 - z0) * i / n, g, h, g, c);
  o.barra([x0, y + h, z0], [x1, y + h, z1], g * 1.3, c); if (h > 3) o.barra([x0, y + h * .5, z0], [x1, y + h * .5, z1], g * .6, c);
}

/* ============================== 1 · LA PISTA ============================== */
const PX = -90, PZ = -18, RECTA = 37.5, R0 = 20, R1 = 37.5, CARRIL = (R1 - R0) / 4;
/** Punto del óvalo a radio r. u de 0 a 1, en el sentido de las carreras (contrario al reloj). */
function ovalo(u: number, r: number): [number, number, number] {
  const L = RECTA * 2, C = Math.PI * 29, T = 2 * (L + C); let s = ((u % 1) + 1) % 1 * T;
  if (s < L) return [PX - RECTA + s, PZ + r, Math.PI / 2]; s -= L;
  if (s < C) { const a = s / 29; return [PX + RECTA + r * Math.sin(a), PZ + r * Math.cos(a), Math.PI / 2 + a]; } s -= C;
  if (s < L) return [PX + RECTA - s, PZ - r, -Math.PI / 2]; s -= L;
  const a = s / 29; return [PX - RECTA - r * Math.sin(a), PZ - r * Math.cos(a), -Math.PI / 2 + a];
}
function cinta(o: Obra, r0: number, r1: number, y: number, c: string, k: Op = {}, n = 14) {
  const pts: ((r: number) => V3)[] = [];
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI; pts.push(r => [PX + RECTA + r * Math.sin(a), y, PZ + r * Math.cos(a)]); }
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI; pts.push(r => [PX - RECTA - r * Math.sin(a), y, PZ - r * Math.cos(a)]); }
  pts.forEach((p, i) => { const s = pts[(i + 1) % pts.length]; o.cara([p(r0), p(r1), s(r1), s(r0)], c, k); });
}
const ARCO_X = PX - RECTA - (R0 + R1) / 2, ARCO_Z = PZ;                                 // la meta, en la curva oeste: ahí corren hacia la cámara
const MARCADOR: V3 = [-25, 0, -61];

function pista(o: Obra, halos: IslaHecha['halos']) {
  const G: Op = { luz: 1.3, fase: -1 }, tar: Op = { ...G, mat: M.moqueta };
  // — suelo: bordillo, cuatro calles en dos tonos, líneas y césped segado a franjas
  cinta(o, R0 - 1.4, R1 + 2.6, .35, '#c9ccd6', G); for (let i = 0; i < 4; i++) cinta(o, R0 + i * CARRIL, R0 + (i + 1) * CARRIL, .7, i % 2 ? '#ea6a2c' : '#dc5a24', tar);
  for (let i = 0; i <= 4; i++) cinta(o, R0 + i * CARRIL - .38, R0 + i * CARRIL + .38, .98, '#fff6e6', G);
  const rc = R0 - 1.6, nf = 15, an = (RECTA + rc) * 2 / nf;
  for (let i = 0; i < nf; i++) { // cada franja, recortada por la curva
    const x0 = -(RECTA + rc) + i * an, p = (x: number) => { const e = Math.abs(x) - RECTA; return e > 0 ? Math.sqrt(Math.max(0, rc * rc - e * e)) : rc; }, N = 3, a: V3[] = [], b: V3[] = [];
    for (let j = 0; j <= N; j++) { const x = x0 + an * j / N; a.push([PX + x, .5, PZ + p(x)]); b.push([PX + x, .5, PZ - p(x)]); }
    for (let j = 0; j < N; j++) o.cara([a[j], a[j + 1], b[j + 1], b[j]], i % 2 ? '#4fae4c' : '#62c257', { ...G, mat: M.hoja });
  }
  // — línea de salida, marcas de relevo y números de calle
  for (let i = 0; i < 4; i++) { const z = PZ + R0 + (i + .5) * CARRIL; o.caja(PX + 26 - i * 5, .98, z, .8, .12, CARRIL - .8, '#ffffff', G); o.caja(PX - 24, .98, z, 1.6, .12, .9, '#3f7bff', G); o.caja(PX - 20, .98, z, 1.6, .12, .9, '#3f7bff', G); o.en(PX + 32 - i * 5, 1, z + 1.2, 0, () => o.girado(0, 0, 0, -Math.PI / 2, 0, 0, () => o.texto(String(i + 1), 0, 0, 0, .5, '#fff6e6', { ...G, grosor: .15 }))); }
  // — meta: damero y alfombra azul de cronometraje
  for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) o.caja(ARCO_X - 8 + i * 1.46, .98, ARCO_Z - 1.5 + j * 1.46, 1.46, .1, 1.46, (i + j) % 2 ? '#14162e' : '#ffffff', G);
  o.caja(ARCO_X, .98, ARCO_Z + 5, 17, .3, 3, '#2f6bff', G); o.caja(ARCO_X, .98, ARCO_Z - 5, 17, .3, 3, '#2f6bff', G);
  // — arco hinchable
  o.en(ARCO_X, 0, ARCO_Z, 0, () => {
    const HI: Op = { luz: 1.3, fase: -1 }, co = ['#ff3d5a', '#ffb703'];
    for (const s of [-1, 1]) {
      o.caja(s * 12.6, 0, 0, 8.4, 1, 8.4, '#22264f'); for (let i = 0; i < 7; i++) { o.cil(s * 12.6, 1 + i * 2.7, 0, 3.3, 1.35, co[i % 2], { ...HI, n: 10, r2: 3.8 }); o.cil(s * 12.6, 2.35 + i * 2.7, 0, 3.8, 1.35, co[i % 2], { ...HI, n: 10, r2: 3.3 }); }
      o.barra([s * 15.6, 18, 0], [s * 20, .2, 5], .4, '#eef2ff'); o.barra([s * 15.6, 18, 0], [s * 20, .2, -5], .4, '#eef2ff'); o.caja(s * 20, 0, 5, 1.4, 1, 1.4, '#22264f'); o.caja(s * 20, 0, -5, 1.4, 1, 1.4, '#22264f');
      o.bola(s * 12.6, 21.5, 0, 5.2, co[0], { ...HI, n: 10 });
    }
    o.girado(-15.5, 23.2, 0, 0, 0, -Math.PI / 2, () => { for (let i = 0; i < 8; i++) o.cil(0, 1 + i * 3.7, 0, 4.7, 3.7, i % 2 ? '#ff3d5a' : '#f0304f', { ...HI, n: 10 }); });
    o.caja(0, 19.2, 4.2, 31.4, 8.4, 1.2, '#1b2a6b', HI); o.caja(0, 18.6, 4.3, 32.4, .8, 1.6, '#ffd23f', HI); o.caja(0, 27.4, 4.3, 32.4, .8, 1.6, '#ffd23f', HI);
    o.texto('MADRID', 0, 20.3, 5.1, 1.26, '#ffffff', { luz: -.75, grosor: .7 });
    o.caja(0, 29, 1.6, 24, 7.6, 3, '#14162e'); o.caja(0, 28.2, 1.6, 25.4, 1, 3.6, '#ffb703', HI); o.caja(0, 36.4, 1.6, 25.4, .8, 3.6, '#ffb703', HI);
    for (let i = 0; i < 14; i++) o.caja(-9.1 + i * 1.4, 17.2, 4.2, 1.4, 1.4, .6, i % 2 ? '#14162e' : '#ffffff', HI), o.caja(-9.1 + i * 1.4, 15.8, 4.2, 1.4, 1.4, .6, i % 2 ? '#ffffff' : '#14162e', HI);
    for (const s of [-1, 1]) o.bandera(s * 12.6 + .6, 31, 0, 9, 5.4, '#ff3d5a', { mastil: 10, franjas: s > 0 ? ['#ff3d5a', '#ffffff', '#ff3d5a'] : ['#ffb703', '#ffffff', '#ffb703'] });
  });
  halos.push([ARCO_X, 24, ARCO_Z + 7, 30, '#a03048']);
  // — grada con marquesina
  o.en(PX, 0, -58, 0, () => {
    const an = 76, FN = 7; o.caja(0, 0, 1.6, an, 2.4, .8, '#ff7a2f'); for (let i = 0; i < 13; i++) o.caja(-an / 2 + 3 + i * 5.85, .5, 2.1, 5.2, 1.6, .4, ['#ffffff', '#1b2a6b', '#ffd23f'][i % 3]);
    for (let k = 0; k < FN; k++) {
      const z = -1.4 - k * 2.5, y = 1.4 + k * 2.15; o.caja(0, 0, z, an, y, 2.5, '#d6d3dc', { mat: M.losa });
      for (let i = 0; i < 24; i++) { const x = -34.5 + i * 3; if (Math.abs(Math.abs(x) - 13.5) < 1.6) { if (k < 6) o.caja(x, y, z + .9, 2.4, 1.05, .9, '#f4f1f8'); continue; } o.caja(x, y, z - .6, 2.4, .8, 1.3, (Math.floor(i / 4) + (k > 3 ? 1 : 0)) % 2 ? '#2f6bff' : '#ff7a2f', G); o.caja(x, y + .8, z - 1.05, 2.4, 1.2, .4, (Math.floor(i / 4) + (k > 3 ? 1 : 0)) % 2 ? '#2458d8' : '#e2622b', G); }
    }
    const zf = -1.4 - FN * 2.5; o.caja(0, 0, zf + .4, an, 20, 1.2, '#b9b4c4', { mat: M.chapa }); for (const s of [-1, 1]) { for (let k = 0; k < FN; k++) o.caja(s * (an / 2 + .5), 0, -1.4 - k * 2.5, 1, 3.6 + k * 2.15, 2.5, '#ff7a2f', { mat: M.chapa }); }
    // marquesina: cerchas y lona a franjas, alta para no tapar al público
    for (let i = 0; i <= 6; i++) { const x = -an / 2 + 1 + i * (an - 2) / 6; o.barra([x, 0, zf], [x, 32, zf], 1.4, '#eef2ff'); o.barra([x, 31, zf], [x, 35.5, zf + 15], 1.1, '#eef2ff'); o.barra([x, 20, zf], [x, 33.6, zf + 9], .8, '#eef2ff'); }
    for (let i = 0; i < 19; i++) { const a = -an / 2 + i * 4, b = a + 4; o.cara([[a, 36.3, zf + 16], [b, 36.3, zf + 16], [b, 32, zf - 1], [a, 32, zf - 1]], i % 2 ? '#ffffff' : '#ff7a2f', { luz: 1.12, fase: -1 }, true); o.caja((a + b) / 2, 34.6, zf + 16.1, 3.6, 1.8, .5, i % 2 ? '#ffffff' : '#e2622b'); }
    for (let i = 0; i < 6; i++) { const x = -32 + i * 12.8; o.caja(x, 34.2, zf + 13.4, 5, .7, 1.4, '#fff6d8', { luz: -.7 }); }
    for (let i = 0; i < 5; i++) o.bandera(-36 + i * 18, 40, zf, 9, 5.5, '#fff', { mastil: 9, franjas: [['#ff3d5a', '#ffffff', '#ff3d5a'], ['#ffb703', '#ff7a2f'], ['#2f6bff', '#ffffff', '#2f6bff']][i % 3] });
  });
  // — videomarcador
  o.en(...MARCADOR, 0, () => {
    for (const s of [-1, 1]) { o.barra([s * 11, 0, 0], [s * 11, 14, 0], 2, '#3a4170'); o.barra([s * 11, 0, -5], [s * 11, 13, 0], 1.2, '#3a4170'); o.caja(s * 11, 0, -2, 5, 1.2, 9, '#8d8fa8'); } o.barra([-11, 2, 0], [11, 13, 0], .8, '#3a4170'); o.barra([11, 2, 0], [-11, 13, 0], .8, '#3a4170');
    o.caja(0, 14, 0, 38, 25, 3.4, '#1b1f4a'); o.caja(0, 15.2, 1.9, 35.6, 22.6, .3, '#0c0f2a', { luz: -.35 }); o.caja(0, 39, 0, 39.4, 1.4, 4.2, '#ff7a2f');
    o.texto('MARATHON', 0, 32, 2.2, .92, '#ffd23f', { luz: -1, grosor: .3 }); o.texto('MADRID 2026', 0, 26.4, 2.2, .8, '#ffffff', { luz: -.8, grosor: .3 }); o.caja(0, 25, 2.2, 33, .5, .3, '#ff3d5a', { luz: -1 });
    for (let i = 0; i < 5; i++) o.caja(-14 + i * 7, 40.4, .4, 4, 1.6, 2, '#fff6d8', { luz: 1, fase: -1 });
  });
  // — podio con medalla gigante detrás
  o.en(PX, .5, PZ, 0, () => {
    o.caja(0, 0, 1, 34, .5, 17, '#ff7a2f', { ...G, mat: M.moqueta }); o.caja(0, .5, 1, 31, .3, 14.4, '#22264f', { ...G, mat: M.moqueta });
    ([[0, 6, '#ffd23f', '1'], [-8.4, 4, '#d5dbea', '2'], [8.4, 2.8, '#e0915a', '3']] as [number, number, string, string][]).forEach(([x, h, c, n]) => {
      o.caja(x, .8, 3, 8, h, 7, '#f6f3ff', G); o.caja(x, .8 + h, 3, 8.4, .7, 7.4, c, G); o.texto(n, x, 1 + h / 2 - 1.4, 6.6, .56, '#22264f', { ...G, grosor: .3 });
      persona(o, x, 1.5 + h, 3, { brazos: 'arriba', luz: 1.16, ropa: x ? undefined : '#ff7a2f', pan: '#22264f' }); o.caja(x, 1.5 + h + 5.4, 3 + 1.4, 1.5, 1.5, .4, c, { luz: 1.5 }); o.caja(x, 1.5 + h + 6.9, 3 + 1.35, .6, 1.5, .3, '#ff3d5a', G);
    });
    // la medalla: disco de oro con laureles, colgada de una cinta entre dos mástiles
    const O: Op = { luz: 1.4, fase: -1 }; for (const s of [-1, 1]) { o.cil(s * 11, .5, -5.5, 1, 29, '#eef2ff', { ...G, n: 8 }); o.bola(s * 11, 30, -5.5, 1.6, '#ffd23f', { ...O, n: 8 }); }
    o.barra([-11, 28.6, -5.5], [11, 28.6, -5.5], 1.2, '#eef2ff', G);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) o.cara([[s * (9 - i * 1.6), 28.2, -5.4 + i * .02], [s * (7.4 - i * 1.6), 28.2, -5.4], [s * (.4 - i * .35), 21.5, -5.4], [s * (2 - i * .5), 21.5, -5.4]], ['#ff3d5a', '#ffffff', '#ff3d5a'][i], { ...G, luz: 1.25 }, true);
    o.girado(0, 14.2, -6.4, Math.PI / 2, 0, 0, () => { o.cil(0, .5, 0, 7.6, 1.6, '#e0a21c', { ...O, n: 20 }); o.cil(0, 2.1, 0, 6.3, .3, '#ffd23f', { ...O, n: 20 }); });
    o.caja(0, 21.2, -5.4, 3.4, 1.4, 1.6, '#e0a21c', O);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = -1.15 + i * .42; o.girado(s * Math.cos(a) * 5, 14.2 + Math.sin(a) * 5, -3.8, 0, 0, s * (a + .5), () => o.caja(0, -.8, 0, .8, 1.8, .4, '#a86f0c', O)); }
    o.texto('2026', 0, 12.6, -3.8, .52, '#8a5606', { ...O, grosor: .5 });
  });
  // — en el césped: colchoneta de altura, foso de longitud y conos
  o.en(PX + 38, .5, PZ - 2, 0, () => { o.caja(0, 0, 0, 12, 3, 8, '#2f6bff', G); o.caja(0, 3, 0, 12.4, .5, 8.4, '#ffd23f', G); for (const s of [-1, 1]) { o.caja(s * 6.6, 0, 4.6, 1, 9, 1, '#eef2ff', G); o.caja(s * 6.6, 0, 4.6, 2.4, .5, 2.4, '#22264f'); } for (let i = 0; i < 7; i++) o.caja(-6 + i * 2, 7.4, 4.6, 2, .6, .6, i % 2 ? '#ffffff' : '#ff3d5a', G); });
  o.en(PX - 38, .5, PZ, 0, () => { o.caja(0, 0, 0, 7, .5, 20, '#ffffff', G); o.caja(0, .3, 0, 5.8, .5, 18.8, '#f3dfa6', { ...G, mat: M.moqueta }); o.barra([2, .9, 5], [4.6, 2.4, 9], .5, '#7a4a22'); });
  for (let i = 0; i < 7; i++) { const x = PX - 22 + i * 7.3, z = PZ + 15.6; o.cil(x, .6, z, 1, 2.2, '#ff7a2f', { ...G, n: 6, r2: .2 }); o.caja(x, .5, z, 2, .3, 2, '#ff7a2f', G); }
  // — valla sur con lonas y banderines (por delante queda libre el paseo)
  for (let i = 0; i < 12; i++) { const x = PX - 41 + i * 7.45; o.caja(x, .4, PZ + R1 + 2.4, 7.1, 2.9, .7, ['#ff7a2f', '#ffffff', '#1b2a6b', '#ffd23f'][i % 4]); o.caja(x, 1.5, PZ + R1 + 2.8, 5.4, .7, .2, ['#ffffff', '#ff7a2f', '#ffd23f', '#1b2a6b'][i % 4]); o.caja(x - 3.7, 0, PZ + R1 + 2.4, .6, 4, 1.6, '#8d8fa8'); }
  const palo = (x: number, z: number) => { o.caja(x, 0, z, .8, 11, .8, '#eef2ff'); o.caja(x, 11, z, 1.5, 1.2, 1.5, '#ffd23f'); };
  const guirnalda = (a: V3, b: V3, n = 9, baja = 2.6) => { let p: V3 = a; const co = ['#ff3d5a', '#ffd23f', '#2f6bff', '#58c08a', '#ffffff']; for (let i = 1; i <= n; i++) { const t = i / n, q: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * baja, a[2] + (b[2] - a[2]) * t]; o.barra(p, q, .22, '#eef2ff'); const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, mz = (p[2] + q[2]) / 2, dx = (q[0] - p[0]) * .3, dz = (q[2] - p[2]) * .3; o.cara([[mx - dx, my, mz - dz], [mx, my - 2.1, mz], [mx + dx, my, mz + dz]], co[i % 5], { mat: 0 }, true); p = q; } };
  for (let i = 0; i <= 4; i++) palo(PX - 44 + i * 22, PZ + R1 + 3); for (let i = 0; i < 4; i++) guirnalda([PX - 44 + i * 22, 11, PZ + R1 + 3], [PX - 22 + i * 22, 11, PZ + R1 + 3]);
  // valla de tubo alrededor de las curvas
  for (const s of [-1, 1]) for (let i = 1; i < 15; i++) { const a = i / 16 * Math.PI, b = (i + 1) / 16 * Math.PI, r = R1 + 4.4, p = (t: number, y: number): V3 => [PX + s * (RECTA + r * Math.sin(t)), y, PZ + r * Math.cos(t)]; if (s < 0 && i > 5 && i < 10) continue; o.barra(p(a, 0), p(a, 3.6), .6, '#eef2ff'); o.barra(p(a, 3.6), p(b, 3.6), .6, '#eef2ff'); if (i % 2) o.cara([p(a, .8), p(b, .8), p(b, 3.2), p(a, 3.2)], i % 4 === 1 ? '#ff7a2f' : '#2f6bff', {}, true); }
  // — torres de focos
  for (const [x, z] of TORRES) {
    o.caja(x, -.5, z, 7, 2, 7, '#8d8fa8'); const h = 54, w = (y: number) => 2.6 - y / h * 1.2;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) o.barra([x + a * w(0), 1, z + b * w(0)], [x + a * w(h), h, z + b * w(h)], .8, '#dfe4f5');
    for (let k = 0; k < 7; k++) { const y = 1 + k * 7.6, y2 = y + 7.6, s = k % 2 ? 1 : -1; o.barra([x - s * w(y), y, z + w(y)], [x + s * w(y2), y2, z + w(y2)], .5, '#b9c2de'); o.barra([x + w(y), y, z - s * w(y)], [x + w(y2), y2, z + s * w(y2)], .5, '#b9c2de'); o.barra([x - w(y2), y2, z + w(y2)], [x + w(y2), y2, z + w(y2)], .5, '#b9c2de'); }
    o.caja(x, h, z, 8, .8, 6, '#3a4170'); const n = z > PZ ? -1 : 1;
    o.en(x, h + 1, z, 0, () => o.girado(0, 0, 0, n * .3, 0, 0, () => { o.caja(0, 0, 0, 15, 10.4, 1.4, '#22264f'); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { o.caja(-5.4 + i * 3.6, .8 + j * 3.2, .9, 2.8, 2.6, 1, '#fffbe6', { luz: 1, fase: -1 }); o.caja(-5.4 + i * 3.6, .8 + j * 3.2, -.9, 2.8, 2.6, 1, '#fffbe6', { luz: 1, fase: -1 }); } }));
    halos.push([x, h + 6, z + 2, 34, '#8f9cc0']);
  }
  // — avituallamiento: carpa a franjas, mesas con vasos, cajas de fruta y bidones
  o.en(-3, 0, -24, 0, () => {
    const an = 20, fo = 14; for (const sx of [-1, 1]) for (const sz of [-1, 1]) o.caja(sx * an / 2, 0, sz * fo / 2, 1, 13, 1, '#eef2ff');
    for (let i = 0; i < 10; i++) { const a = -an / 2 - 1 + i * 2.2, b = a + 2.2, c = i % 2 ? '#ffffff' : '#2f9be0'; o.cara([[a, 13, fo / 2 + 1], [b, 13, fo / 2 + 1], [b, 18.5, 0], [a, 18.5, 0]], c, { mat: 0 }, true); o.cara([[b, 13, -fo / 2 - 1], [a, 13, -fo / 2 - 1], [a, 18.5, 0], [b, 18.5, 0]], c, {}, true); o.cara([[a, 11.4, fo / 2 + 1], [b, 11.4, fo / 2 + 1], [b, 13, fo / 2 + 1], [a, 13, fo / 2 + 1]], c, {}, true); }
    persona(o, -5, 0, -2.6, { ropa: '#ffd23f' }); persona(o, 1.5, 0, -2.8, { ropa: '#ffd23f', brazos: 'delante' }); persona(o, 7, 0, -2.4, { ropa: '#ffd23f', brazos: 'arriba' });
    const mesa = (x: number, z: number, w: number) => { o.caja(x, 0, z, w, 5, 4, '#ffffff', { mat: M.chapa }); o.caja(x, 5, z, w + .8, .7, 4.8, '#2f9be0'); };
    mesa(0, 3, 18); for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) if ((i * 5 + j * 3) % 7) o.cil(-8 + i * 1.35, 5.7, 1.6 + j * 1.3, .42, 1.2, (i + j) % 3 ? '#ffffff' : '#8fd8ff', { n: 5, r2: .55 });
    mesa(4, 16, 11); for (const [x, c] of [[0, '#ff9f1c'], [3.6, '#ffd23f'], [7.2, '#58c08a']] as [number, string][]) { o.caja(x, 5.7, 16, 3, 1.2, 3.4, '#b57b45', { mat: M.tabla }); for (let i = 0; i < 6; i++) o.bola(x - .8 + (i % 3) * .8, 7.1, 15.2 + Math.floor(i / 3) * 1.4, .62, c, { n: 5 }); }
    for (let i = 0; i < 3; i++) { o.cil(-8.4 + i * 3.4, 0, 16, 1.4, 4.4, '#6fc4f7', { n: 8 }); o.cil(-8.4 + i * 3.4, 4.4, 16, .7, 1, '#2f6bff', { n: 6 }); }
    o.cil(12, 0, 14, 1.8, 4.6, '#2f7d4f', { n: 8, r2: 2.1 }); for (let i = 0; i < 9; i++) o.caja(-9 + rnd() * 20, .1, 8 + rnd() * 6, .9, .8, .9, i % 2 ? '#ffffff' : '#8fd8ff', { rot: rnd() * 3 });
  });
  // — la línea azul del maratón, pintada desde el muelle hasta la meta
  for (let z = 84; z > 40; z -= 6) if (suelo(0, z) > -.2) o.caja(3.4, .05, z, .9, .3, 3.8, '#2f6bff'); for (let x = 0; x > -150; x -= 7) o.caja(x, .05, 38.6, 4.4, .3, .9, '#2f6bff');
}
const TORRES: [number, number][] = [[-146, -62], [-34, -46.5 - 27], [-174, 12], [-10, 14]];

/* ============================== 2 · EL GIMNASIO ============================== */
const GX = 45, GZ = -32, GY = .5, SACO: V3 = [24, 20, 3];
/** Disco tumbado de canto: el eje va en x. */
const disco = (o: Obra, x: number, y: number, z: number, r: number, g: number, c: string, k: Op = {}) => o.girado(x - g / 2, y, z, 0, 0, -Math.PI / 2, () => { o.cil(0, .6, 0, r, g, c, { ...k, n: 12 }); o.cil(0, .55, 0, r * .55, g + .1, '#14162e', { ...k, n: 8 }); });
/** Barra olímpica con sus discos, centrada en el origen. */
function barraDiscos(o: Obra, discos: [number, number, string][], k: Op) {
  o.barra([-9, 0, 0], [9, 0, 0], .5, '#dfe4f5', k); for (const s of [-1, 1]) { let x = 5.2; o.caja(s * 5, -.5, 0, .5, 1, 1, '#b9c2de', k); for (const [r, g, c] of discos) { disco(o, s * (x + g / 2) - .55, 0, 0, r, g, c, k); x += g + .15; } o.caja(s * (x + .3), -.5, 0, .5, 1, 1, '#ffd23f', k); }
}
function gimnasio(o: Obra, halos: IslaHecha['halos']) {
  const L: Op = { luz: 1.52, fase: -1 }, L2: Op = { luz: 1.6, fase: -1 }, LD = '#b04a32', AC = '#2a2f52';
  o.en(GX, 0, GZ, 0, () => {
    const W = 66, D = 40, H = 25;
    // — zócalo, suelo de goma con motas y tarimas
    o.caja(0, -.6, 0, W + 2, .9, D + 2, '#8d8fa8', { mat: M.losa }); o.caja(0, .3, 0, W - 1, .25, D - 1, '#343a5e', { ...L, mat: M.moqueta });
    for (let i = 0; i < 90; i++) o.caja(-31 + rnd() * 62, .55, -18 + rnd() * 36, .7, .06, .7, de(['#5c6596', '#ff7a2f', '#6fc4f7', '#5c6596']), L);
    for (const x of [-9.8, 9.8]) o.caja(x, .55, 0, .5, .08, D - 2, '#ffd23f', L);
    // — muros de ladrillo, forro interior y espejos
    const lad: Op = { mat: M.ladrillo }; o.caja(0, 0, -D / 2, W, H + 5, 1.6, LD, lad); for (const s of [-1, 1]) { o.caja(s * W / 2, 0, -9.5, 1.6, H + 5, 20.6, LD, lad); o.caja(s * W / 2, 0, 10.4, 1.6, H, 19.2, LD, lad); for (const z of [-19.5, .6, 19.4]) o.caja(s * W / 2, 0, z, 2.8, H + (z < 10 ? 6 : 1), 2.8, '#8f3a28', lad); for (const z of [-13, -6, 7, 13]) { o.caja(s * (W / 2 + .5), 8.4, z, 1.2, 10.4, 5.8, '#e9e4ea'); o.caja(s * (W / 2 + .8), 9.2, z, 1.2, 8.8, 4.6, '#4f9fc8', { mat: M.vidrio, fase: .3 }); o.caja(s * (W / 2 + 1), 7.6, z, 2.2, .8, 6.6, '#8d8fa8'); } }
    o.caja(0, .5, -18.9, W - 1.8, H + 3, .5, '#3d4470', L); for (const s of [-1, 1]) o.caja(s * 32, .5, 0, .4, H - 1, D - 2, '#4a5182', L);
    for (let i = 0; i < 5; i++) { const x = -25.6 + i * 12.8; if (i === 2) continue; o.caja(x, 3, -18.5, 11.6, 11, .3, '#dfe4f5', L); o.caja(x, 3.5, -18.4, 10.8, 10, .4, '#9fd6ee', L2); for (const [d, g] of [[-2, 1.4], [.6, .6]]) o.cara([[x + d - 2.6, 3.6, -18.1], [x + d - 2.6 + g, 3.6, -18.1], [x + d + 1.8 + g, 13.4, -18.1], [x + d + 1.8, 13.4, -18.1]], '#e6fbff', L2); }
    // — marcador de 92 kg con su barra de progreso hasta 100
    o.caja(0, 14.6, -18.4, 32, 12.6, 1, '#14162e', L); o.caja(0, 14.2, -18.2, 33, .7, 1.4, '#ff3fa4', { luz: -.9 }); o.caja(0, 27, -18.2, 33, .7, 1.4, '#ff3fa4', { luz: -.9 });
    o.texto('92 KG', 0, 18.4, -17.7, 1.5, '#ff4a4a', { luz: -1, grosor: .5 }); for (let i = 0; i < 25; i++) o.caja(-14.4 + i * 1.02, 15.8, -17.7, .8, 1.5, .4, i < 23 ? (i > 18 ? '#ffd23f' : '#58e08a') : '#3a4170', { luz: i < 23 ? -.9 : 0 }); o.texto('100', 13.6, 15.6, -17.7, .42, '#ffffff', { luz: -.8, grosor: .4 });
    // — neones: una barra con discos a cada lado del marcador
    for (const s of [-1, 1]) { const x = s * 24.5, y = 20.6, n = (a: V3, b: V3, c: string) => o.barra(a, b, .55, c, { luz: -1 }), c1 = s < 0 ? '#38f2ff' : '#ff3fa4', c2 = s < 0 ? '#ff3fa4' : '#38f2ff'; n([x - 5.6, y, -18.2], [x + 5.6, y, -18.2], c1); for (const t of [-1, 1]) { const q = x + t * 3; n([q, y - 3.4, -18.2], [q, y + 3.4, -18.2], c2); n([q + t * 1.6, y - 3.4, -18.2], [q + t * 1.6, y + 3.4, -18.2], c2); n([q, y + 3.4, -18.2], [q + t * 1.6, y + 3.4, -18.2], c2); n([q, y - 3.4, -18.2], [q + t * 1.6, y - 3.4, -18.2], c2); n([q + t * 2.6, y - 1.8, -18.2], [q + t * 2.6, y + 1.8, -18.2], c1); } }
    // — tarima central y banco de press
    o.caja(0, .5, 5, 25, .5, 17, '#15172e', { ...L, mat: M.moqueta }); o.caja(0, .8, 5, 13, .5, 16, '#d8a15c', { ...L, mat: M.tabla }); for (const s of [-1, 1]) o.caja(s * 9.2, .8, 5, 5.2, .5, 16, '#e0536b', { ...L, mat: M.moqueta });
    o.en(0, 1.3, 5, 0, () => { o.caja(0, 0, -5, 1.4, 3, 1.4, AC, L); o.caja(0, 0, 3.4, 1.4, 3, 1.4, AC, L); o.caja(0, 0, -5, 5, .6, 1.4, AC, L); o.caja(0, 0, 3.4, 5, .6, 1.4, AC, L); o.caja(0, 2.8, -1, 1.6, .7, 12, '#ff3d5a', L); o.caja(0, 3.4, -1, 3, 1, 12.4, '#1b1f3a', L);
      for (const s of [-1, 1]) { o.caja(s * 4.4, 0, -5.6, 1, 10, 1, '#ff3d5a', L); o.caja(s * 4.4, 0, -4.4, 1.4, .6, 5.6, '#ff3d5a', L); o.caja(s * 4.4, 9, -4.7, 1, .7, 1.8, '#dfe4f5', L); } o.barra([-4.4, 1.4, -5.6], [4.4, 1.4, -5.6], .7, '#ff3d5a', L); });
    // — jaula de sentadillas
    const jaula = (x: number, z: number, c: string) => { o.caja(x, .5, z, 14, .4, 12, '#d8a15c', { ...L, mat: M.tabla }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) o.caja(x + sx * 5.2, .9, z + sz * 4.4 - 1, 1, 17, 1, c, L); for (const sz of [-1, 1]) o.barra([x - 5.2, 17.5, z + sz * 4.4 - 1], [x + 5.2, 17.5, z + sz * 4.4 - 1], .9, c, L); for (const sx of [-1, 1]) { o.barra([x + sx * 5.2, 17.5, z - 5.4], [x + sx * 5.2, 17.5, z + 3.4], .9, c, L); o.barra([x + sx * 5.2, 5, z - 5.4], [x + sx * 5.2, 5, z + 3.4], .7, '#ffd23f', L); for (let i = 0; i < 3; i++) disco(o, x + sx * 6.4, 3 + i * 4.6, z - 5.4, 1.9, 1, ['#2f6bff', '#ffd23f', '#58c08a'][i], L); } };
    jaula(-20, -6, '#ff7a2f');
    // — mancuernero de tres pisos, con pesas de menor a mayor
    o.en(19, .5, -13.6, 0, () => { for (const s of [-1, 1]) { o.barra([s * 10.6, 0, 1.6], [s * 10.6, 8.6, -2], 1, AC, L); o.caja(s * 10.6, 0, 0, 1.2, .8, 6, AC, L); } for (let k = 0; k < 3; k++) { const y = 1.6 + k * 2.9, z = 1.6 - k * 1.4; o.caja(0, y - .5, z, 21.4, .5, 2.6, '#565d8c', L); for (let i = 0; i < 9; i++) { const x = -9.2 + i * 2.3, r = .55 + i * .06 + (2 - k) * .16, c = ['#dfe4f5', '#ff7a2f', '#38c8e8'][k]; o.caja(x, y, z + 1, r * 1.6, r * 1.8, 1, c, L); o.caja(x, y, z - 1, r * 1.6, r * 1.8, 1, c, L); o.caja(x, y + r * .5, z, .5, .5, 1.6, '#b9c2de', L); } } });
    // — sacos colgados de su viga (el rojo se mueve: va en los cubos)
    o.barra([15, 21.5, 3], [32, 21.5, 3], 1.2, AC, L); o.barra([24, 21.5, 3], [24, 24.6, 3], .6, '#dfe4f5', L); for (const x of [17.4, 29.8]) { o.barra([x, 21.5, 3], [x, 16.4, 3], .4, '#dfe4f5', L); o.cil(x, 6.6, 3, 1.9, 10, x < 20 ? '#2b2f4d' : '#2f6bff', { ...L, n: 9 }); o.cil(x, 12.6, 3, 2, 1, '#ffffff', { ...L, n: 9 }); }
    // — cuerda de trepar, espaldera y colchonetas
    o.barra([-29, 24, 3], [-29, 2, 3], .8, '#d9b47a', L); for (let i = 0; i < 5; i++) o.caja(-29, 4 + i * 4, 3, 1.6, 1.1, 1.6, '#b98f55', L); o.cil(-29, .6, 3, 3.6, 1, '#2f6bff', { ...L, n: 10 });
    for (let i = 0; i < 9; i++) o.barra([-31.2, 2 + i * 2, -3], [-31.2, 2 + i * 2, -14], .6, '#d8a15c', L); for (const z of [-3, -8.5, -14]) o.caja(-31.3, .5, z, .8, 19, .8, '#b57b45', L);
    // — cintas de correr mirando al ventanal
    for (const x of [-24.5, -16]) { o.caja(x, .5, 13, 5.6, 1.2, 10, AC, L); o.caja(x, 1.7, 12.6, 4, .2, 9, '#14162e', { ...L, mat: M.chapa }); for (const s of [-1, 1]) { o.barra([x + s * 2.6, 1.6, 16.6], [x + s * 2.6, 9, 17.4], .6, '#dfe4f5', L); o.barra([x + s * 2.6, 7.4, 17], [x + s * 2.6, 7.4, 13], .6, '#dfe4f5', L); } o.caja(x, 8.4, 17.2, 5.4, 2.6, .8, '#22264f', L); o.caja(x, 9, 16.7, 4, 1.4, .3, '#58e08a', { luz: -.8 }); }
    // — discos de colores en su árbol, pesas rusas, balones y magnesio
    for (const [x, z] of [[-10.6, -8], [11, -5]]) { o.barra([x, .5, z], [x, 10, z], .9, AC, L); o.caja(x, .5, z, 5, .6, 4, AC, L); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) for (let j = 0; j < 2; j++) disco(o, x + s * (1.5 + j * .9), 2.8 + i * 3, z, 2 - i * .45, .7, ['#ff3d5a', '#2f6bff', '#ffd23f', '#58c08a', '#ffffff'][(i * 2 + j) % 5], L); }
    for (let i = 0; i < 6; i++) { const x = 14 + i * 2.7, r = .8 + i * .09; o.bola(x, 1.4, 15.6, r, ['#ff3fa4', '#ffd23f', '#2f6bff', '#58c08a', '#ff7a2f', '#ff3d5a'][i], { ...L, n: 7 }); o.caja(x, 2 + r * .5, 15.6, 1.2, .4, .4, '#dfe4f5', L); }
    for (let i = 0; i < 4; i++) o.bola(30.4, 2 + i * 2.7, -4 - (i % 2) * .6, 1.3, ['#c8553d', '#2f6bff', '#58c08a', '#ffd23f'][i], { ...L, n: 8 }); o.caja(30.6, .5, -4, 3, .5, 3.4, AC, L); o.cil(11, .5, 9, 1, 4, AC, { ...L, n: 6 }); o.cil(11, 4.5, 9, 1.8, 1, '#ffffff', { ...L, n: 8 });
    o.caja(29.5, .5, 13.4, 3, 3.4, 9, '#d8a15c', { ...L, mat: M.tabla }); o.caja(29.5, 3.9, 11, 2.6, .8, 2.4, '#ffffff', L); o.cil(29.5, 3.9, 15, .6, 2.2, '#38c8e8', { ...L, n: 6 });
    // — tubos de luz del techo
    for (const [x, c] of [[-22, '#38f2ff'], [0, '#fff6d8'], [22, '#ff3fa4']] as [number, string][]) { o.caja(x, 23.2, 6, .9, .7, 24, c, { luz: -.8 }); o.caja(x, 23.2, -11, .9, .7, 8, c, { luz: -.8 }); }
    // — fachada de cristal con perfiles de acero y puerta abierta
    const zf = D / 2; for (let i = 0; i <= 6; i++) if (i !== 3) o.caja(-W / 2 + 1 + i * (W - 2) / 6, .3, zf, 1, H, 1.2, AC); o.caja(0, H - .4, zf, W + 1.6, 2.2, 2, AC); for (const s of [-1, 1]) { o.caja(s * 21.3, 14, zf, 21, .9, 1.2, AC); o.caja(s * 21.3, 5, zf, 21, .5, .8, AC); }
    for (const s of [-1, 1]) { o.barra([s * 10.4, .4, zf + 5.4], [s * 10.4, 13.6, zf + 5.4], .6, '#6f7bb0'); o.barra([s * 10.4, 13.6, zf + .4], [s * 10.4, 13.6, zf + 5.4], .6, '#6f7bb0'); o.cristal.caja(s * 10.4, .5, zf + 3, .3, 13, 5, '#2f7fa8'); } for (const s of [-1, 1]) o.cristal.caja(s * 21.3, .6, zf, 21, 24, .3, '#25587a');
    o.caja(0, .35, zf + 4, 19, .25, 6, '#ff7a2f', { mat: M.moqueta });
    // — cubierta de cristal delante: vigas en celosía; detrás, chapa con máquinas
    for (let i = 0; i <= 6; i++) { const x = -W / 2 + 1 + i * (W - 2) / 6; o.barra([x, H + 1, zf], [x, H + 4.4, .5], .9, AC); o.barra([x, H - 2, 1], [x, H + 1, zf - 1], .5, AC); for (let j = 0; j < 4; j++) o.barra([x, H + 1.3 + j * .8, zf - 2.6 - j * 4.6], [x, H - .9 - j * .4, zf - 5 - j * 4.6], .45, AC); }
    for (let j = 1; j < 4; j++) o.barra([-W / 2, H + 1 + j * .85, zf - j * 4.9], [W / 2, H + 1 + j * .85, zf - j * 4.9], .6, AC);
    o.cristal.cara([[-W / 2 + 1, H + 1.6, zf], [W / 2 - 1, H + 1.6, zf], [W / 2 - 1, H + 4.9, .5], [-W / 2 + 1, H + 4.9, .5]], '#25587a');
    o.caja(0, H + 4.4, -9.8, W + 2, 1.4, 21.4, '#7b86b4', { mat: M.chapa }); o.caja(0, H + 5.8, .4, W + 2.4, 1.8, 1.6, '#ff7a2f'); o.caja(0, H + 5.8, -20, W + 2.4, 1.8, 1.4, '#ff7a2f'); for (const s of [-1, 1]) o.caja(s * (W / 2 + .5), H + 5.8, -9.8, 1.4, 1.8, 21, '#ff7a2f');
    
    const yt = H + 5.8; for (const x of [-25, -13]) { o.caja(x, yt, -12, 8.6, 4.6, 7.4, '#dfe4f5', { mat: M.chapa }); o.cil(x, yt + 4.6, -12, 2.8, .8, '#3a4170', { n: 10 }); o.cil(x, yt + 5.4, -12, 2, .2, '#8d8fa8', { n: 10 }); } o.barra([-20.6, yt + 2, -12], [-17.4, yt + 2, -12], 1.4, '#b9c2de');
    for (const x of [2, 11]) { o.cil(x, yt, -14, 1.8, 3.6, '#b9c2de', { n: 9 }); o.cil(x, yt + 3.6, -14, 2.8, 1.6, '#dfe4f5', { n: 9, r2: 1 }); } o.caja(21, yt, -11, 13, 1, 9, '#eef2ff'); o.caja(21, yt + 1, -11, 11, .8, 7, '#8fe0ff', { luz: 1, fase: -1 }); o.caja(21, yt + 1.4, -11, .7, .8, 7.4, '#eef2ff');
    // — GYM: letras de tres metros en su bastidor
    const zl = -3.4; for (let i = 0; i < 7; i++) { const x = -21 + i * 7; o.barra([x, yt, zl - 1], [x, yt + 17, zl - 1], .8, '#3a4170'); o.barra([x, yt, zl - 5.5], [x, yt + 12, zl - 1], .7, '#3a4170'); } for (const y of [3, 9.5, 16]) o.barra([-22, yt + y, zl - 1], [22, yt + y, zl - 1], .7, '#3a4170');
    o.texto('GYM', 0, yt + 2, zl, 3, '#ff3d5a', { luz: 1.25, grosor: 2.2 }); o.texto('GYM', 0, yt + 2.0, zl + 1.25, 3, '#ffd23f', { luz: -.75, grosor: .4 });
    // — banderola de 92 kg junto a la puerta
    o.caja(22, H + 1.6, zf + 1.4, 20, 8, 1.2, '#14162e'); o.caja(22, H + 1, zf + 1.4, 21, .7, 1.8, '#38f2ff', { luz: -.9 }); o.caja(22, H + 9.4, zf + 1.4, 21, .7, 1.8, '#38f2ff', { luz: -.9 }); o.texto('92 KG', 22, H + 2.9, zf + 2.2, 1, '#ff4a4a', { luz: -1, grosor: .5 }); for (const s of [-1, 1]) o.barra([22 + s * 8, H + 2, zf + .8], [22 + s * 8, H - .5, zf], .8, AC);
    // — gente de más: quien vigila la barra y quien descansa
    persona(o, 26, .5, 11, { ropa: '#ff7a2f', luz: 1.32, rot: -1.2, brazos: 'delante' }); persona(o, 13, .5, -8.6, { ropa: '#58c08a', luz: 1.32, rot: Math.PI });
  });
  halos.push([GX, 41, GZ - 1, 44, '#7a5a20'], [GX - 24, 20, GZ - 14, 20, '#1c7a80'], [GX + 24, 20, GZ - 14, 20, '#801f52']);
  // — terraza de dominadas
  o.en(92, 0, GZ, 0, () => {
    o.caja(0, -.6, 0, 24, 1, 38, '#8d8fa8', { mat: M.losa }); o.caja(0, .4, 0, 22.6, .25, 36.6, '#e2622b', { mat: M.moqueta }); o.caja(0, .65, 0, 19, .1, 33, '#ea7a3c', { mat: M.moqueta });
    const AZ = '#1b2a6b', barraFija = (x0: number, x1: number, z: number, h: number) => { for (const x of [x0, x1]) { o.caja(x, .6, z, 1.3, h, 1.3, AZ); o.caja(x, h + .6, z, 1.7, .8, 1.7, '#ffd23f'); } o.barra([x0, h - .4, z], [x1, h - .4, z], .6, '#dfe4f5'); };
    barraFija(-9, 0, -12, 18.6); barraFija(0, 9, -12, 15); barraFija(-9, 0, -4, 21); for (const [x, z] of [[-9, -12], [0, -12]]) o.barra([x, z < 0 ? 17 : 17, z], [x, 17, -4], .6, '#dfe4f5'); for (let i = 1; i < 6; i++) o.barra([-9, 17, -12 + i * 1.33], [0, 17, -12 + i * 1.33], .5, '#dfe4f5');
    for (const x of [3.5, 7.5]) { for (const z of [-4, 3]) o.caja(x, .6, z, .9, 7, .9, AZ); o.barra([x, 7.4, -5], [x, 7.4, 4], .8, '#dfe4f5'); }
    for (const x of [-6, -2.5]) { o.barra([x, 19.4, -4], [x, 12, -4], .25, '#eef2ff'); o.caja(x, 11, -4, .5, .6, 2, '#d8a15c'); o.caja(x, 9.4, -4, .5, .6, 2, '#d8a15c'); o.caja(x, 9.6, -5, .5, 1.8, .5, '#d8a15c'); o.caja(x, 9.6, -3, .5, 1.8, .5, '#d8a15c'); }
    o.caja(-5, .6, 9, 6, 6, 5, '#d8a15c', { mat: M.tabla }); o.caja(1, .6, 9, 5, 3.6, 5, '#d8a15c', { mat: M.tabla }); o.girado(7, 1.6, 10, 0, .3, 0, () => { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; o.en(Math.cos(a) * 2.8, -1, Math.sin(a) * 2.8, -a, () => o.caja(0, 0, 0, 2, 2.2, 1.7, i % 2 ? '#22264f' : '#2b305c')); } });
    baranda(o, 12, -19, 12, 19, .4, '#eef2ff', 5, 4.5); baranda(o, -12, -19, 12, -19, .4, '#eef2ff', 5, 4.8); for (const [x, z] of [[12, 19], [12, -19]]) { o.caja(x, .4, z, 1, 16, 1, '#22264f'); o.caja(x, 16, z, 2.4, 1.4, 2.4, '#ffd98a', { luz: -.7 }); } for (let i = 0; i < 9; i++) { const z = 19 - i * 4.6; o.caja(12, 15 - Math.sin((i + .5) / 9 * Math.PI) * 2.4, z - 1, .9, .9, .9, ['#ffd23f', '#ff3fa4', '#38f2ff'][i % 3], { luz: -.9 }); }
    persona(o, 6.4, .7, 1.6, { ropa: '#38c8e8', rot: 2.6, brazos: 'arriba' });
  });
  halos.push([104, 17, GZ + 19, 14, '#c0904a'], [104, 17, GZ - 19, 14, '#c0904a']);
}

/* ============================== 3 · EL FARO-BIBLIOTECA ============================== */
const FX = 164, FZ = -38, FY = 25.4, AX = 129, AZ = -39, AY = 20.4;                      // faro y anexo: centro y suelo
const radio = (y: number) => 13.6 - y * .056, ALTO = 86;                                // fuste: radio a cada altura
function faro(o: Obra, halos: IslaHecha['halos']) {
  const PI: Op = { mat: M.piedra }, PC = '#d9cdb8', PO = '#b9a98f', ROJO = '#e02f3c', BL = '#fbf6ea', LU: Op = { luz: 1.5, fase: -1 }, MAD: Op = { luz: 1.3, fase: -1, mat: M.tabla }, ORO = '#e9b949';
  // — basamento de piedra y rellano
  o.cil(FX, 6, FZ, 18.5, FY - 7, PC, { ...PI, n: 20, r2: 17.4 }); o.cil(FX, FY - 1, FZ, 18.2, 1, PO, { n: 20 });
  o.caja(FX, 8, -17.5, 30, FY - 9, 8, PC, PI); o.caja(FX, FY - 1, -17.5, 31.2, 1.02, 9, PO, { mat: M.losa });
  o.en(FX, FY, FZ, 0, () => {
    const N = 24, sect = (i: number, r: number, y: number): V3 => { const a = i / N * TAU; return [Math.cos(a) * r, y, Math.sin(a) * r]; }, abierto = (i: number) => i >= 4 && i < 8, Y0 = 20, Y1 = 80;      // cuatro gajos al sur, de cristal
    // zócalo octogonal y fuste a franjas
    o.cil(0, 0, 0, 15.4, 3, PO, { n: N, r2: 14.6 }); const B = 8, hb = ALTO / B;
    for (let b = 0; b < B; b++) for (let i = 0; i < N; i++) {
      let trozos: [number, number][] = [[b * hb, (b + 1) * hb]]; if (abierto(i)) trozos = trozos.flatMap(([a, c]) => [[a, Math.min(c, Y0)], [Math.max(a, Y1), c]] as [number, number][]).filter(([a, c]) => c - a > .05);
      for (const [a, c] of trozos) o.cara([sect(i + 1, radio(a), a), sect(i, radio(a), a), sect(i, radio(c), c), sect(i + 1, radio(c), c)], b % 2 ? BL : ROJO, { mat: 0, luz: 0 });
    }
    // jambas y parteluces de la vidriera
    for (let i = 4; i <= 8; i++) { const g = i === 4 || i === 8 ? 1.5 : .5; o.barra(sect(i, radio(Y0) + .1, Y0), sect(i, radio(Y1) + .1, Y1), g, BL); }
    for (let k = 0; k <= 8; k++) { const y = Y0 + k * 7.5, g = k === 0 || k === 8 ? 1.8 : .6; for (let i = 4; i < 8; i++) o.barra(sect(i, radio(y) + .1, y), sect(i + 1, radio(y) + .1, y), g, g < 1 ? ORO : BL); }
    for (let i = 4; i < 8; i++) o.cristal.cara([sect(i + 1, radio(Y0), Y0), sect(i, radio(Y0), Y0), sect(i, radio(Y1), Y1), sect(i + 1, radio(Y1), Y1)], '#7a4a18');
    // dentro: pared de madera, estanterías en espiral y escalera de caracol
    for (let i = 0; i < N; i++) { if (abierto(i)) continue; o.cara([sect(i, radio(Y0) - 1, Y0 - 1), sect(i + 1, radio(Y0) - 1, Y0 - 1), sect(i + 1, radio(Y1) - 1, Y1 + 1), sect(i, radio(Y1) - 1, Y1 + 1)], '#43251a', MAD); }
    o.cil(0, Y0 - 1.2, 0, radio(Y0) - .8, 1.2, '#b57b45', { ...MAD, n: 20 }); o.cil(0, Y1, 0, radio(Y1) - .8, 1, '#b57b45', { ...MAD, n: 20 });
    const PASO = 5, VUELTA = 20;                                                          // cada balda sube una vuelta de caracol
    for (let i = 0; i < N; i++) { if (abierto(i)) continue; const j = (i - 8 + N) % N, a = (i + .5) / N * TAU; for (let k = -4; k < 14; k++) { const y = Y0 + k * PASO + j / N * VUELTA; if (y < Y0 - .2 || y > Y1 - 4) continue; const r = radio(y) - 1.2, an = r * TAU / N; o.en(Math.cos(a) * r, y, Math.sin(a) * r, Math.atan2(-Math.cos(a), -Math.sin(a)), () => { o.caja(0, -.5, .7, an + .2, .5, 2.2, '#8a5228', LU); libros(o, -an / 2, an / 2, 0, 1.2, PASO - .9, LU); }); } }
    o.cil(0, Y0, 0, .8, Y1 - Y0, '#5b3218', { ...LU, n: 8 }); let pr: V3 | null = null;
    for (let k = 0; k < 44; k++) { const a = Math.PI * .75 + k / 15 * TAU, y = Y0 + k * 1.33, R = 4.1; o.en(0, y, 0, -a, () => o.caja(R / 2 + .3, 0, 0, R - .6, .45, 1.7, '#c8553d', LU)); const p: V3 = [Math.cos(a) * R, y + 3.4, Math.sin(a) * R]; o.barra([p[0], y, p[2]], p, .25, '#e9b949', LU); if (pr) o.barra(pr, p, .5, '#ffc94a', { luz: -.7 }); pr = p; }
    for (let k = 0; k < 4; k++) { const a = 2.2 + k * 2.1, y = Y0 + 8 + k * 14; o.bola(Math.cos(a) * 3, y, Math.sin(a) * 3, 1.1, '#fff0b0', { luz: -1, n: 6 }); }
    
    // puerta con arco de piedra, farol y marquesina
    const zp = radio(0) + .9; o.caja(0, 0, zp - 1.4, 14, 15.4, 4.2, PC, PI); o.caja(0, 15.4, zp - 1.2, 15.4, 1.2, 5, PO); o.tejado(0, 16.4, zp - 1.2, 15.4, 4.6, 5, '#37598a', { hastial: PC }); o.arco(0, 0, zp + .85, 10.4, 14, ORO); o.arco(0, 0, zp + 1.15, 9, 13.2, '#1f4d8f', { mat: M.tabla }); o.caja(0, 0, zp + 1.3, .4, 9, .3, ORO); for (const s of [-1, 1]) { o.caja(s * 1.4, 5.6, zp + 1.5, .7, 1.4, .5, ORO); o.caja(s * 2.4, 8.2, zp + 1.35, 2.2, 2.6, .3, '#ffd98a', { luz: 1.6, fase: -1 }); o.caja(s * 6, 8.6, zp + 1.4, 1.6, 3, 1.6, '#ffd98a', { luz: -.7 }); o.caja(s * 6, 11.6, zp + 1.4, 2.2, .7, 2.2, '#22264f'); }
    // ventanucos en los costados
    for (const [a, y] of [[.12, 34], [3.0, 26], [.1, 56], [3.02, 50], [.14, 74], [3.0, 70]]) { const r = radio(y); o.en(Math.cos(a) * r, y, Math.sin(a) * r, Math.PI / 2 - a, () => { o.caja(0, -.6, 0, 4.4, 7, 1, PC); o.caja(0, 0, .4, 3, 5.6, .8, '#ffd98a', { luz: 1, fase: -1 }); }); }
    // galería: ménsulas, piso, barandilla
    const yg = ALTO; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, c = Math.cos(a), s = Math.sin(a), r = radio(yg); o.barra([c * r, yg - 5, s * r], [c * (r + 5), yg, s * (r + 5)], 1.1, BL); } o.cil(0, yg - 1.6, 0, radio(yg) + 1.4, 1.6, BL, { n: N, r2: 14.4 }); o.cil(0, yg, 0, 14.8, 1.3, PO, { n: N }); o.cil(0, yg + 1.3, 0, 14.9, .5, ROJO, { n: N });
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, b = (i + 1) / 24 * TAU, p = (t: number, y: number): V3 => [Math.cos(t) * 14, yg + 1.6 + y, Math.sin(t) * 14]; o.barra(p(a, 0), p(a, 4.6), .5, BL); o.barra(p(a, 4.6), p(b, 4.6), .8, ROJO); o.barra(p(a, 2.4), p(b, 2.4), .4, BL); }
    // cuarto de la linterna
    o.cil(0, yg + 1.6, 0, 8, 4, ROJO, { n: 12 }); o.cil(0, yg + 5.6, 0, 8.6, .9, BL, { n: 12 }); const yl = yg + 6.5, hl = 13; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, b = (i + 1) / 12 * TAU, p = (t: number, y: number): V3 => [Math.cos(t) * 7.6, yl + y, Math.sin(t) * 7.6]; o.barra(p(a, 0), p(a, hl), .6, BL); o.barra(p(a, 0), p(b, hl / 2), .35, BL); o.barra(p(b, hl / 2), p(a, hl), .35, BL); o.cristal.cara([p(b, 0), p(a, 0), p(a, hl), p(b, hl)], '#fff0b8'); }
    o.cil(0, yl + hl, 0, 9.4, 1.3, BL, { n: 16 }); let r = 8.8, y = yl + hl + 1.3; for (const [r2, h] of [[8, 2.4], [6.2, 2.4], [3.6, 2], [1.5, 1.4]]) { o.cil(0, y, 0, r, h, ROJO, { n: 16, r2 }); r = r2; y += h; } o.cil(0, y, 0, 1.6, 1.4, ORO, { n: 8 }); o.bola(0, y + 2.6, 0, 1.7, ORO, { n: 8 }); o.barra([0, y + 3, 0], [0, y + 11, 0], .5, '#22264f'); o.barra([-3, y + 7, 0], [4, y + 7, 0], .5, '#22264f'); o.cara([[4, y + 5.6, 0], [6.6, y + 7.2, 0], [4, y + 8.8, 0]], ORO, {}, true); o.cara([[-3, y + 7.2, 0], [-5, y + 8.8, 0], [-5, y + 5.8, 0]], ORO, {}, true);
    persona(o, -9.4, yg + 1.8, 7.6, { ropa: '#ffd23f', pan: '#22264f', pelo: '#22264f', rot: -.5, brazos: 'delante' }); o.barra([9, yg + 1.8, 8], [9, yg + 6.4, 8], .5, '#22264f'); o.barra([8, yg + 6, 6.8], [10.6, yg + 7.6, 10], 1.1, ORO);
  });
  halos.push([FX, FY + ALTO + 13, FZ, 78, '#b89a58'], [FX - 6, FY + 10, FZ + 17, 12, '#c0904a'], [FX + 6, FY + 10, FZ + 17, 12, '#c0904a']);

  // — escalinata de libros gigantes
  const hz = FY / 10; for (let j = 1; j <= 10; j++) { const z1 = 19 - 3 * j, d = Math.min(12.5, z1 + 13.6), c = ['#a8322d', '#1f4d8f', '#2f7d4f', '#d9a441', '#6a3d8f', '#c8553d', '#3f8f8a'][(j * 3) % 7]; librote(o, FX + Math.sin(j * 2.3) * .9, (j - 1) * hz, z1 - d / 2, 21 + Math.cos(j * 1.7) * 1.4, hz, d, c, Math.sin(j * 4.1) * .018); }
  for (const s of [-1, 1]) { const x = FX + s * 14.4; for (let k = 0; k < 4; k++) librote(o, x, k * 2.1, 17 + (k % 2) * .4, 7 - k * .3, 2.1, 5.4, LOMOS[(k * 2 + (s > 0 ? 1 : 0)) % 7], (k % 2 ? .12 : -.1) * s); o.caja(x, 8.4, 17, 1, 3, 1, '#22264f'); o.caja(x, 11.4, 17, 2.4, 3, 2.4, '#ffd98a', { luz: -.75 }); o.cil(x, 14.4, 17, 2.2, 1.6, '#22264f', { n: 4, r2: 0 }); halos.push([x, 13, 17, 16, '#c0904a']); }
  baranda(o, FX - 15, -13.6, FX - 11, -13.6, FY, BL, 4, 2); baranda(o, FX + 11, -13.6, FX + 15, -13.6, FY, BL, 4, 2); baranda(o, FX + 15, -13.6, FX + 15, -21, FY, BL, 4, 2.4);

  // — anexo: bastión de piedra
  const an = 38, z0 = -57, z1 = -12, xb = AX - 1; o.caja(xb, -2, (z0 + z1) / 2, an, AY + 1.4, z1 - z0, PC, PI); o.caja(xb, AY - .6, (z0 + z1) / 2, an + 1.4, 1, z1 - z0 + 1.4, PO, { mat: M.losa });
  for (let i = 0; i < 4; i++) { const x = xb - an / 2 + 1.6 + i * 11.6; o.caja(x, -1, z1 + .8, 2.6, 12.4, 3, PO, PI); o.caja(x, 11.4, z1 + .6, 3.2, 1, 3.4, PC); if (i < 3) { o.arco(x + 5.8, 1.5, z1 + .35, 6.6, 9.4, PO); o.arco(x + 5.8, 1.5, z1 + .65, 5, 8.2, '#ffd98a', { luz: 1, fase: -1 }); o.caja(x + 5.8, 1.5, z1 + .9, .5, 8, .3, '#5b3b1c'); o.caja(x + 5.8, 5, z1 + .9, 5, .5, .3, '#5b3b1c'); } }
  o.texto('LIBRARY', xb, AY - 6.6, z1 + .4, 1, '#7a4d2b', { grosor: .7 }); o.texto('LIBRARY', xb, AY - 6.5, z1 + .85, 1, '#ffe2a0', { grosor: .3, luz: -.35 });
  for (let i = 0; i < 4; i++) for (const z of [-20, -32, -44]) if (i === 0) { o.caja(xb - an / 2 - .4, 6, z, .6, 7, 4, '#ffd98a', { luz: 1, fase: -1 }); }
  for (const [x, y, z, r] of [[xb - 19.4, AY - 1, -14, 2.6], [xb - 19.6, AY - 4, -16, 2.2], [xb - 19.6, AY - 7, -14.4, 1.7], [xb + 17, AY - 2, -11.6, 2.2], [xb - 19.6, AY - 2, -38, 2.8], [xb - 19.8, AY - 6, -40, 2]]) o.bola(x, y, z, r, '#3da356', { mat: M.hoja, n: 7, fase: .5 });
  baranda(o, xb - an / 2 + .6, z1 - .4, xb + an / 2 - .6, z1 - .4, AY + .4, BL, 4, 3); baranda(o, xb - an / 2 + .6, z1 - .4, xb - an / 2 + .6, -24, AY + .4, BL, 4, 3);
  for (let k = 0; k < 2; k++) librote(o, 148.6 + k * 1.6, AY + .4 + k * 2.3, -18, 7 - k * 1.6, 2.3, 7, k ? '#d9a441' : '#1f4d8f');
  // — anexo: nave de piedra con ventanal
  o.en(AX, AY + .4, AZ, 0, () => {
    const W = 34, D = 31, H = 20, C = 15, zf = D / 2, R = 12.2, yb = .6, yr = yb + 12, techo = (x: number) => H + C * (1 - Math.abs(x) / (W / 2)), arcoY = (x: number) => Math.abs(x) >= R ? yb : yr + Math.sqrt(Math.max(0, R * R - x * x));
    const E: Op = { luz: 1.5, fase: -1 }, MA: Op = { ...E, mat: M.tabla };
    // fachada con el hueco del arco: dos caras y el canto
    const xs: number[] = [-W / 2, -R - .001]; for (let i = 0; i <= 14; i++) xs.push(-R * Math.cos(i / 14 * Math.PI)); xs.push(R + .001, W / 2);
    for (let i = 0; i + 1 < xs.length; i++) { const a = xs[i], b = xs[i + 1]; if (b - a < .01) continue; const hueco = (a + b) / 2 > -R && (a + b) / 2 < R, ya = hueco ? arcoY(a === -R ? -R + 1e-6 : a) : 0, yb2 = hueco ? arcoY(b) : 0, p = (s: number, inv: boolean, c: string, k: Op) => { const q: V3[] = a < 0 && b > 0 ? [[a, ya, s], [b, yb2, s], [b, techo(b), s], [0, techo(0), s], [a, techo(a), s]] : [[a, ya, s], [b, yb2, s], [b, techo(b), s], [a, techo(a), s]]; o.cara(inv ? q.reverse() : q, c, k); };
      p(zf, false, PC, PI); p(zf - 1.6, true, '#c9a87a', E); if (hueco) o.cara([[a, ya, zf], [a, ya, zf - 1.6], [b, yb2, zf - 1.6], [b, yb2, zf]], PO, {}, true); }
    for (const s of [-1, 1]) o.caja(s * (R + .3), 0, zf + .3, 1.6, yr, 1, PO); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI, b = (i + 1) / 12 * Math.PI, r = R + .4; o.barra([Math.cos(a) * r, yr + Math.sin(a) * r, zf + .3], [Math.cos(b) * r, yr + Math.sin(b) * r, zf + .3], 1.5, i % 2 ? PO : '#e8dcc6'); }
    o.caja(0, 0, zf + .3, R * 2 + 3, yb, 2, PO);
    // carpintería del ventanal
    for (const x of [-6.6, 6.6]) o.caja(x, yb, zf - .5, .6, arcoY(x) - yb, .6, '#5b3b1c'); o.caja(0, yr + 1.4, zf - .5, R * 2 - .3, .5, .6, '#5b3b1c'); for (let i = 1; i < 6; i++) { const a = i / 6 * Math.PI; if (i === 1 || i === 5) continue; o.barra([Math.cos(a) * 5, yr + 1.4 + Math.sin(a) * 4, zf - .5], [Math.cos(a) * R, yr + Math.sin(a) * R, zf - .5], .45, '#5b3b1c'); } for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI, b = (i + 1) / 8 * Math.PI; o.barra([Math.cos(a) * 5, yr + 1.4 + Math.sin(a) * 4, zf - .5], [Math.cos(b) * 5, yr + 1.4 + Math.sin(b) * 4, zf - .5], .5, '#5b3b1c'); }
    o.cristal.arco(0, yb, zf - .7, R * 2, 12 + R, '#6a4a28');
    // muros, techo a dos aguas (por fuera pizarra, por dentro madera) y remates
    for (const s of [-1, 1]) {
      o.caja(s * (W / 2 - .7), 0, 0, 1.4, H, D - .2, PC, PI); o.caja(s * (W / 2 - 1.6), 0, 0, .4, H, D - 3, '#6b4526', MA); for (const z of [-10, 0, 10]) o.caja(s * (W / 2 + .5), 0, z, 2, H - 4, 2.4, PO, PI);
      const e = s * (W / 2 + 1.6), ye = H - 1.4, q = (y: number): V3[] => [[e, ye + y, zf + 1.2], [e, ye + y, -zf - 1], [0, H + C + y, -zf - 1], [0, H + C + y, zf + 1.2]]; o.cara(s > 0 ? q(1.2) : q(1.2).reverse(), '#37598a', { mat: M.teja }); o.cara(s > 0 ? q(0).reverse() : q(0), '#a06a3a', MA);
      o.barra([e, ye + .6, zf + 1.2], [0, H + C + .6, zf + 1.2], 1.5, BL); o.barra([e, ye + .6, -zf - 1], [e, ye + .6, zf + 1.4], 1.4, '#22264f');
      for (const z of [-6, 5]) { const x = s * 9.4, y = techo(9.4) + 1.6; o.girado(x, y, z, 0, 0, -s * Math.atan(C / (W / 2)), () => { o.caja(0, -.2, 0, 6.4, 1, 6, BL); o.caja(0, .5, 0, 5, .6, 4.6, '#ffe2a0', { luz: 1, fase: -1 }); }); }
      for (let k = 0; k < 4; k++) o.barra([s * (W / 2 - 1.6), H - 2, -12 + k * 7.6], [0, H + C - 2.4, -12 + k * 7.6], .9, '#5b3b1c', E);
    }
    for (let i = 0; i < 8; i++) o.caja(0, H + C + .8, -zf + 1 + i * 4.3, 1.8, 1.3, 3.2, i % 2 ? '#37598a' : '#2c4870'); o.caja(0, 0, -zf + .7, W, H, 1.4, PC, PI); o.cara([[W / 2, H, -zf], [-W / 2, H, -zf], [0, H + C, -zf]], PC, PI); o.cara([[-W / 2, H, -zf + 1.4], [W / 2, H, -zf + 1.4], [0, H + C, -zf + 1.4]], '#8a5a34', MA); o.caja(0, .01, -zf + 1.7, W - 3, H, .6, '#6b4526', MA);
    // suelo y alfombra
    o.caja(0, 0, 0, W - 3, .4, D - 3, '#b57b45', MA); o.caja(0, .4, 2, 17, .2, 13, '#a8322d', { ...E, mat: M.moqueta }); o.caja(0, .6, 2, 14.6, .1, 10.6, '#d9a441', { ...E, mat: M.moqueta }); o.caja(0, .7, 2, 13.6, .1, 9.6, '#a8322d', { ...E, mat: M.moqueta });
    // estanterías hasta el techo: al fondo y en los costados
    const estante = (x0: number, x1: number, n: number, alto: number, k: Op = E) => { for (let i = 0; i <= n; i++) o.caja((x0 + x1) / 2, .4 + i * alto - .25, .9, x1 - x0, .5, 2.2, '#d8a15c', k); for (const x of [x0, (x0 + x1) / 2, x1]) o.caja(x, .4, .9, .5, n * alto, 2.2, '#c08a4c', k); for (let i = 0; i < n; i++) { libros(o, x0 + .4, (x0 + x1) / 2 - .3, .65 + i * alto, 1.6, alto - .9, k); libros(o, (x0 + x1) / 2 + .4, x1 - .3, .65 + i * alto, 1.6, alto - .9, k); } };
    o.en(0, 0, -zf + 1.9, 0, () => { estante(-15, -10.6, 4, 4.6); estante(-10.4, -5.6, 5, 4.6); estante(5.6, 10.4, 5, 4.6); estante(10.6, 15, 4, 4.6); }); for (const s of [-1, 1]) o.en(s * (W / 2 - 1.8), 0, 0, -s * Math.PI / 2, () => estante(-11.4, 12.6, 4, 4.6));
    // chimenea de piedra
    o.en(0, 0, -zf + 3.4, 0, () => { o.caja(0, .4, 0, 11, 3, 3.4, '#8d8490', { ...E, mat: M.piedra }); for (const s of [-1, 1]) o.caja(s * 4.2, .4, 0, 2.8, 8.6, 3.6, '#9d94a0', { ...E, mat: M.piedra }); o.caja(0, 8.6, 0, 11.4, 1.2, 4.6, '#5b3b1c', E); o.caja(0, 9.8, -.4, 8.6, 16, 2.8, '#9d94a0', { ...E, mat: M.piedra }); o.caja(0, 3.4, .1, 5.6, 5.2, 3, '#1a1016'); o.caja(0, .5, 2.6, 9, .5, 3.4, '#6f6672', { ...E, mat: M.piedra }); for (const s of [-1, 1]) o.barra([-s * 2, 3.7 + (s > 0 ? .5 : 0), 1.9], [s * 2, 4, 2.2], .8, '#5b3b1c'); o.caja(0, 13, 1.2, 5.4, 6, .5, ORO, E); o.caja(0, 13.6, 1.5, 4.2, 4.8, .3, '#4a8fc0', E); o.caja(0, 13.6, 1.7, 4.2, 1.6, .2, '#2c5f8a', E); o.caja(.4, 15, 1.8, 1, 2.4, .2, '#ffffff', E); for (const x of [-3.6, 3.4]) { o.caja(x, 9.8, 1, .8, 1.8, .8, '#fff6d8', E); o.caja(x, 11.6, 1, .6, .8, .6, '#ffb03a', { luz: -1 }); } });
    o.caja(0, H + C - 6, -zf + 3, 6, 15, 5, '#a89a8c', PI); o.caja(0, H + C + 8.6, -zf + 3, 7.2, 1.2, 6.2, PO); for (const s of [-1, 1]) o.cil(s * 1.6, H + C + 9.8, -zf + 3, 1.1, 2, '#c8553d', { n: 7 });
    // escalera de mano con su raíl
    o.barra([-15, 19.4, -zf + 5], [-5, 19.4, -zf + 5], .5, ORO, E); for (const x of [-11.6, -8.6]) o.barra([x, .4, -zf + 9], [x, 19.6, -zf + 5], .6, '#e8b768', E); for (let i = 1; i < 9; i++) { const t = i / 9; o.barra([-11.6, .4 + 19.2 * t, -zf + 9 - 4 * t], [-8.6, .4 + 19.2 * t, -zf + 9 - 4 * t], .5, '#e8b768', E); }
    persona(o, -10.1, 6.2, -zf + 9.6, { luz: 1.42, ropa: '#58c08a', rot: Math.PI, brazos: 'delante' });
    // sillón con alguien leyendo, lámpara de pie, mesa y globo terráqueo
    o.en(3.4, .7, 5.4, -.42, () => { const V = '#2f7d4f'; o.caja(0, .8, 0, 7.4, 2.6, 6, V, E); o.caja(0, .8, -2.8, 7.4, 9.6, 1.8, V, E); for (const s of [-1, 1]) { o.caja(s * 3.4, .8, .4, 1.6, 5, 6.4, '#38925e', E); o.caja(s * 3, 0, 2.6, .8, .9, .8, '#5b3b1c', E); o.caja(s * 3, 7.6, -2, 1.6, 2.8, 1.6, '#38925e', E); } persona(o, 0, .1, -.6, { sentado: true, luz: 1.45, ropa: '#1b2a6b', pan: '#3d5a8a', pelo: '#2a1a12', piel: '#e8b98a', brazos: 'delante' }); o.girado(0, 6.2, 3.6, -.5, 0, 0, () => { o.caja(-1.2, 0, 0, 2.3, .3, 3, '#f6ecd2', LU); o.caja(1.2, 0, 0, 2.3, .3, 3, '#f6ecd2', LU); o.caja(0, -.3, 0, 5, .3, 3.3, '#a8322d', E); }); });
    o.barra([9.6, .7, 1], [9.6, 12.6, 1], .5, ORO, E); o.cil(9.6, 12, 1, 2.6, 2.8, '#ffe2a0', { luz: -.8, n: 8, r2: 1.5 }); o.cil(9.6, .6, 1, 1.6, .5, ORO, { ...E, n: 8 });
    o.cil(-5, .7, 5, .7, 4, '#7a4d2b', { ...E, n: 6 }); o.cil(-5, 4.7, 5, 3.4, .7, '#b57b45', { ...E, n: 10 }); for (let k = 0; k < 4; k++) o.caja(-5.6 + (k % 2) * .4, 5.4 + k * .75, 4.6, 2.8, .7, 2, LOMOS[k * 2], { ...E, rot: k * .3 }); o.cil(-3.4, 5.4, 6, .5, 1, '#ffffff', { ...E, n: 6 });
    o.cil(-11, .4, 7.4, 1.6, .8, '#5b3b1c', { ...E, n: 8 }); o.barra([-11, 1, 7.4], [-11, 5, 7.4], .6, '#5b3b1c', E); o.bola(-11, 7.4, 7.4, 2.5, '#3f8fd0', { ...E, n: 10 }); o.bola(-10.6, 7.9, 8, 2.1, '#58c08a', { ...E, n: 6 }); for (const [x, z, n] of [[-14, 11.6, 5], [12.6, 11.4, 7], [13.6, -8, 4]]) for (let k = 0; k < n; k++) o.caja(x + Math.sin(k * 3) * .4, .4 + k * .9, z, 3.4, .85, 2.6, LOMOS[(k * 3 + n) % 11], { ...E, rot: Math.sin(k * 5) * .3 });
    // araña del techo
    o.barra([0, H + C - 3, 1], [0, 22, 1], .3, ORO, E); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, b = (i + 1) / 8 * TAU, p = (t: number): V3 => [Math.cos(t) * 5, 21.4, 1 + Math.sin(t) * 5]; o.barra(p(a), p(b), .5, ORO, E); o.caja(p(a)[0], 21.8, p(a)[2], .8, 1.4, .8, '#fff0b0', { luz: -1 }); } for (const s of [-1, 1]) o.barra([0, 25, 1], [s * 5, 21.6, 1], .25, ORO, E);
  });
  halos.push([AX, AY + 6, AZ - 8, 24, '#a05018']);
  // — pasadizo al faro
  o.caja(149, AY - 4, FZ, 9, 20, 9, PC, PI); o.tejado(149, AY + 16, FZ, 10, 4, 11, '#37598a', { eje: 'x', hastial: PC }); o.arco(149, AY + 5, FZ + 4.8, 5, 8, '#ffd98a', { luz: 1, fase: -1 });
  // — en la terraza: banco-libro, mesita y farol
  librote(o, AX - 14.6, AY + .4, -17, 7, 2.2, 4.4, '#6a3d8f'); librote(o, AX - 14.6, AY + 2.6, -17.2, 6.4, 1.8, 4, '#d9a441', .04);
  for (let k = 0; k < 6; k++) if (k < 4) o.caja(AX + 14.4 + Math.sin(k * 2) * .5, AY + .4 + k * 1.3, -17, 4.6, 1.25, 3.8, LOMOS[(k * 4 + 1) % 11], { rot: Math.sin(k * 3) * .25 });
  // — libros gigantes por el jardín: bancos, un dintel y uno abierto como tejadillo
  const pila = (x: number, z: number, n: number, w: number) => { const y = Math.min(suelo(x - w / 2, z), suelo(x + w / 2, z), suelo(x, z + 2)); for (let k = 0; k < n; k++) librote(o, x + Math.sin(k * 2.1) * .5, y + k * 2.2, z, w - k * .7, 2.2, 6 - k * .3, LOMOS[(k * 3 + Math.round(x)) % 10], Math.sin(k * 3 + x) * .14); };
  pila(140, 12, 2, 11); pila(111, -2, 5, 8); pila(116, 13, 2, 10); persona(o, 115, 4.4, 13, { sentado: true, brazos: 'delante', ropa: '#58c08a' }); o.caja(115, 8.6, 16.6, 2.8, .5, 2, '#a8322d');
  o.en(188, 0, 12, -.12, () => { const c = '#1f4d8f'; for (const s of [-1, 1]) { o.girado(0, 12, 0, 0, 0, s * .62, () => { o.caja(0, -13.6, 0, .9, 14, 11, c); o.caja(-s * .9, -13.2, 0, 1, 13, 10, '#f3e7c8', { mat: M.chapa }); }); } o.caja(0, 11.4, 0, 2.2, 1.6, 11.4, c); });
  // — acantilado: peñas en la loma, al pie y en el agua
  const PE = ['#8a7f86', '#a98a63', '#75696f', '#97806b'];
  for (const [x, z, r] of [[182, -20, 5], [186, -30, 6], [184, -42, 5.4], [178, -54, 5], [192, -22, 5], [194, -38, 6.5], [190, -50, 5.6], [200, -30, 5], [204, -42, 6], [201, -54, 5], [176, -2, 4.4], [184, 2, 4], [147, -8, 3.6], [142, -4, 3], [168, -64, 5], [152, -68, 5], [210, -30, 6.5], [215, -40, 5], [213, -18, 5.4], [209, 0, 5], [212, -56, 6], [206, -66, 5], [221, -26, 4], [204, 14, 5], [213, 10, 3.6], [196, -72, 5.4], [186, -80, 4]]) { const y = Math.max(-10, suelo(x, z)); const g = rnd() * 6, k: Op = { mat: 0, luz: 0 }; o.girado(x, y + r * .1, z, rnd() * .5 - .25, g, rnd() * .5 - .25, () => { o.cil(0, -r * .6, 0, r * 1.05, r * (.9 + rnd() * .5), de(PE), { ...k, n: 6, r2: r * .8 }); o.cil(r * .1, r * .28, 0, r * .84, r * (.4 + rnd() * .5), de(PE), { ...k, n: 5, r2: r * .5 }); }); o.en(x + r * .9, y, z + r * .6, g * 2, () => o.cil(0, -1, 0, r * .6, r * .7 + 1, de(PE), { ...k, n: 5, r2: r * .4 })); if (y > 2 && rnd() < .5) o.bola(x, y + r * .95, z, r * .5, '#6fae48', { mat: M.hoja, n: 6, ey: .4 }); }
}

/* ============================== PRADO DEL SUR: todo bajo, para no tapar ============================== */
function prado(o: Obra, zonas: IslaHecha['zonas']) {
  // — zapatilla gigante, a un lado del camino del muelle
  zonas.push([-30, 62, 28, 16], [31, 62, 28, 16], [-80, 62, 34, 16], [84, 60, 34, 16]);
  o.en(-30, 0, 62, .12, () => {
    o.caja(0, 0, 0, 25, .7, 12, '#e8d3a0', { mat: M.losa }); const Z = '#ff5a2f', ZO = '#d9431f', B = '#fff8ec';
    for (let i = 0; i < 22; i++) { const x = -10.5 + i, t = i / 21, an = 5.4 + Math.sin(t * 2.6 + .5) * 1.6 - (i < 2 || i > 19 ? 1.4 : 0) - (i === 0 || i === 21 ? 1 : 0), sube = t > .8 ? (t - .8) * 4 : 0; o.caja(x, .7 + sube, 0, 1.02, 1.5, an + 1.2, B); o.caja(x, 2.2 + sube, 0, 1.02, .5, an + .9, i % 2 ? '#2f6bff' : '#38c8e8'); const h = t < .12 ? 5 : t < .42 ? 4.4 - Math.sin((t - .12) / .3 * Math.PI) * 1.1 : 4.4 - (t - .42) * 5.4; o.caja(x, 2.7 + sube, 0, 1.02, Math.max(1.1, h), an, t > .86 || t < .1 ? ZO : Z); }
    o.caja(-6, 6.2, 0, 6, .8, 3.4, '#22264f'); o.girado(-1.6, 6.4, 0, 0, 0, -.5, () => o.caja(0, 0, 0, 1.2, 2.8, 3.4, ZO)); for (let i = 0; i < 5; i++) o.caja(-.6 + i * 1.5, 6.75 - i * .62, 0, .7, .6, 5.2, B); for (const s of [-1, 1]) { o.barra([-4, 3.2, s * 3.7], [2.6, 5.6, s * 3.6], .9, B); o.caja(-8.6, 4.4, s * 3.3, 2, 1.4, .5, '#ffd23f'); }
  });
  // — mancuerna gigante, al otro lado
  o.en(31, 0, 62, -.12, () => { o.caja(0, 0, 0, 25, .7, 11, '#e8d3a0', { mat: M.losa }); o.barra([-6, 3.9, 0], [6, 3.9, 0], 1.7, '#dfe4f5'); for (let i = 0; i < 7; i++) o.caja(-3.6 + i * 1.2, 3, 0, .5, 1.9, 1.9, '#8d94b0'); for (const s of [-1, 1]) { disco(o, s * 5.6, 3.9, 0, 3.2, 1.6, '#ff3d5a'); disco(o, s * 7.4, 3.9, 0, 3.2, 1.6, '#2f6bff'); disco(o, s * 9, 3.9, 0, 2.4, 1.2, '#ffd23f'); o.caja(s * 10, 3.3, 0, 1, 1.2, 1.2, '#dfe4f5'); } });
  // — estiramientos antes de correr: esterillas y monitora
  o.en(-80, 0, 62, 0, () => { ['#2f9be0', '#ff7ac0', '#58c08a', '#ffb703'].forEach((c, i) => { const x = -12 + i * 8; o.caja(x, .05, 1, 5.4, .4, 9, c); o.en(x, .45, 1, i % 2 ? .3 : -.2, () => { const p = PIELES[i], r = ROPAS[(i * 2 + 1) % 6]; o.caja(0, .2, -1.6, 3.6, 1.6, 2.4, '#22264f'); for (const s of [-1, 1]) { o.barra([s, 1, -.8], [s * 2.2, .8, 4], 1.3, p); o.caja(s * 2.3, .1, 4.4, 1.3, 2, 1, ['#38f2ff', '#ff3fa4', '#ffd23f', '#ff7a2f'][i]); o.barra([s * 1.9, 4.8, -1.4], [s * 2, 2.4, 2], .9, p); o.caja(s * .7, 6.3, .5, .5, .7, .3, '#12122a'); } o.barra([0, 1.4, -2.2], [0, 5.4, -1.2], 3.4, r); o.caja(0, 5.2, -.9, 2.9, 2.6, 2.7, p); o.caja(0, 7, -1.1, 3.2, 1.2, 3.1, PELOS[i]); }); }); });
  // — rincón de lectura: manta, cesta, hamaca entre dos palmeras bajas y libros enormes
  o.en(84, 0, 60, 0, () => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) o.caja(-12 + i * 3, .05, -2 + j * 3, 3, .3, 3, (i + j) % 2 ? '#ffffff' : '#e0364f'); persona(o, -9.4, -2.9, 0, { sentado: true, ropa: '#ffd23f', brazos: 'delante', rot: .5 }); o.caja(-8.2, 3, 3.2, 2.8, .4, 2, '#1f4d8f', { rot: .5 }); o.caja(-4.4, .35, 2.4, 3, 1.8, 2.2, '#b57b45', { mat: M.tabla }); for (let k = 0; k < 4; k++) o.caja(-4.6 + Math.sin(k * 2) * .3, .35 + k * .8, -1.4, 2.8, .75, 2, LOMOS[k * 2 + 1], { rot: k * .4 });
    const H = (t: number): V3 => [2 + t * 13, 5.6 - Math.sin(t * Math.PI) * 3, 0]; for (let i = 1; i < 9; i++) { const a = H(i / 10), b = H((i + 1) / 10); o.cara([[a[0], a[1] + .7, 2], [b[0], b[1] + .7, 2], [b[0], b[1], 0], [a[0], a[1], 0]], i % 2 ? '#ff7a2f' : '#fff6e6', {}, true); o.cara([[a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1] + .9, -2], [a[0], a[1] + .9, -2]], i % 2 ? '#ff7a2f' : '#fff6e6', {}, true); } for (const s of [-1, 1]) { const x = 8.5 + s * 7.6; o.caja(x, 0, 0, 1.4, .8, 6, '#7a4a22'); o.barra([x, .4, -2.4], [x + s * .4, 6.6, 0], .8, '#a9794a'); o.barra([x, .4, 2.4], [x + s * .4, 6.6, 0], .8, '#a9794a'); } o.barra([1.2, .5, 0], [15.8, .5, 0], .8, '#7a4a22'); o.barra([.8, 6.2, 0], H(.1), .3, '#fff6e6'); o.barra(H(.9), [16.2, 6.2, 0], .3, '#fff6e6');
    o.caja(8, 2.9, 0, 5, 1.7, 2.2, '#38c8e8'); o.caja(11.6, 3.4, 0, 3.4, 1.4, 2, '#22264f'); o.caja(4.6, 3.9, 0, 2.4, 2.4, 2.5, '#c98d5e'); o.caja(3.6, 4.2, 0, 1.2, 2.6, 2.7, '#14121f'); o.girado(7.4, 5.4, 0, 0, 0, .5, () => { o.caja(0, 0, -.8, .3, 2.2, 1.6, '#a8322d'); o.caja(0, 0, .8, .3, 2.2, 1.6, '#a8322d'); });
  });
}

/* ============================== PLAYA ============================== */
function playa(o: Obra, zonas: IslaHecha['zonas'], arboles: IslaHecha['arboles']) {
  const co = ['#ff3d5a', '#ffb703', '#2f9be0', '#58c08a', '#ff7ac0', '#ff7a2f'];
  const orilla = (x: number) => { for (let z = 60; z < 110; z++) if (suelo(x, z) < -4.6) return z + 1.6; return 90; };
  let k = 0; for (const x of [-134, -117, -101, -84, -67, -50, -33, -18, 16, 32, 48, 64, 79]) {
    const z = orilla(x), y = Math.min(suelo(x, z), suelo(x + 4, z)) - .1, c = co[k % 6]; zonas.push([x, z, 12, 10]);
    if (k % 3 !== 2) { o.barra([x, y - 1, z], [x + .6, y + 7.4, z], .5, '#eef2ff'); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, b = (i + 1) / 8 * TAU, p = (t: number): V3 => [x + .6 + Math.cos(t) * 5, y + 5.8, z + Math.sin(t) * 5]; o.cara([p(b), p(a), [x + .6, y + 8, z]], i % 2 ? '#ffffff' : c, {}, true); } o.caja(x + .6, y + 7.8, z, .8, .9, .8, c); }
    for (const [dx, e] of [[5.6, 0], [10, 1]] as [number, number][]) { if (e && k % 2) continue; const zt = orilla(x + dx) + .4, yt = suelo(x + dx, zt); o.girado(x + dx, yt + .5, zt, .1, 0, 0, () => { const t = co[(k + 2 + e) % 6]; o.caja(0, 0, 0, 3.4, .35, 7, t); for (let i = 0; i < 3; i++) o.caja(0, .3, -2.2 + i * 2.2, 3.4, .12, .8, '#ffffff'); if ((k + e) % 2 === 0) { const pi = de(PIELES), b = de(co); o.caja(0, .4, -.2, 2.4, 1, 2.8, pi); o.caja(0, .4, 1, 2.5, 1.1, 1, b); o.caja(.7, .4, 2.6, .8, .8, 2.6, pi); o.caja(-.7, .4, 2.6, .8, .8, 2.6, pi); o.caja(0, .4, -2.6, 1.8, 1.4, 1.8, pi); o.caja(0, .5, -3.4, 2, 1.3, .8, de(PELOS)); o.caja(0, 1.6, -2.2, 1.6, .3, .6, '#12122a'); } }); }
    if (k % 4 === 1) { o.caja(x - 3.4, y + .2, z + 1, 2.6, 2, 1.8, '#2f9be0'); o.caja(x - 3.4, y + 2.2, z + 1, 2.8, .6, 2, '#ffffff'); } if (k % 4 === 3) { o.bola(x - 3, y + 1.3, z + 1.4, 1.3, '#ff3d5a', { n: 8 }); o.bola(x - 3, y + 1.7, z + 1.4, 1.1, '#ffffff', { n: 8 }); }
    k++;
  }
  for (const [x, e] of [[-140, .62], [-112, .7], [-56, .62], [-11, .6], [55, .66], [110, .7]] as [number, number][]) arboles.push(['palmera', x, orilla(x) - 4, e]);
  // palmeras y pinos detrás y a los lados, donde no tapan nada
  arboles.push(['palmera', 6, -62, 1.05], ['palmera', 14, -70, .9], ['pino', 86, -66, 1], ['pino', 98, -62, 1.2], ['pino', 108, -58, .95], ['palmera', 74, -64, 1.1], ['palmera', -178, 6, .9], ['palmera', -176, 30, .8], ['palmera', 196, 4, .85], ['pino', 172, -62, .7], ['pino', 108, -30, .9], ['palmera', -150, -66, .9], ['arbusto', 58, 14, 1], ['arbusto', 30, 14, 1.1], ['arbusto', 76, 16, .9], ['arbusto', 12, 16, .8]);
}

/* ============================== MONTAJE ============================== */
export function construir(): IslaHecha {
  semilla = 7; const o = new Obra(), halos: IslaHecha['halos'] = [], arboles: [Arbol, number, number, number][] = [], sueltos: THREE.Object3D[] = [];
  const zonas: IslaHecha['zonas'] = [[PX, -28, 172, 102], [GX, GZ, 72, 50], [92, GZ, 30, 44], [-3, -18, 28, 40], [AX, -34, 46, 56], [FX, -26, 44, 90], [128, 6, 50, 34], [188, 12, 24, 22], [60, 4, 150, 30], [MARCADOR[0], MARCADOR[2], 42, 14]];
  pista(o, halos); gimnasio(o, halos); faro(o, halos); prado(o, zonas); playa(o, zonas, arboles);

  // — público: cuatro clases de hincha repetidas por la grada
  const gente: { m: THREE.InstancedMesh; p: [number, number, number, number][] }[] = [['#ff7a2f', '#2a1a12'], ['#2f6bff', '#c9a24a'], ['#ffffff', '#14121f'], ['#ff3d5a', '#7a4a22']].map(([ropa, pelo], i) => {
    const h = new Obra(), k: Op = { luz: 1.28, fase: -1 }, piel = PIELES[i]; h.caja(0, .2, .6, 2.6, 1.6, 2.6, '#28305e', k); h.caja(0, 1.4, 0, 2.8, 3, 1.8, ropa, k); h.caja(0, 4.4, 0, 2.3, 2.1, 2.1, piel, k); h.caja(0, 5.9, -.2, 2.5, 1.1, 2.5, pelo, k); for (const s of [-1, 1]) { h.caja(s * .6, 5, 1.05, .45, .6, .2, '#12122a', k); h.barra([s * 1.6, 3.9, 0], i === 2 && s < 0 ? [s * 2, 1.6, .8] : [s * 2.1, 7, .5], .8, ropa, k); } if (i === 0) { h.caja(0, 7, .6, 5, 1.7, .3, '#1b2a6b', k); h.caja(0, 7.5, .75, 3.6, .6, .2, '#ffd23f', k); } if (i === 3) for (const s of [-1, 1]) h.caja(s * 2.2, 6.9, .6, 1.4, 1.4, 1.4, i % 2 ? '#ff3d5a' : ropa, k);
    return { m: new THREE.InstancedMesh(h.geometria(), matMundo, 44), p: [] };
  });
  for (let k = 0; k < 7; k++) for (let i = 0; i < 24; i++) { const x = -34.5 + i * 3; if (Math.abs(Math.abs(x) - 13.5) < 1.6 || rnd() < .14) continue; const g = gente[Math.floor(rnd() * 4)]; if (g.p.length < 44) { g.p.push([PX + x, 1.7 + k * 2.15, -58.9 - k * 2.5, rnd() * 6]); } }
  for (const g of gente) { g.m.count = g.p.length; g.m.frustumCulled = false; sueltos.push(g.m); }

  // — corredores
  const pelo: (Corredor & { u: number; r: number; v: number })[] = ['#ff3d5a', '#2f6bff', '#ffd23f', '#58c08a', '#ffffff', '#ff7ac0', '#38c8e8', '#ff9f1c', '#8a5cf0', '#e0536b'].map((camiseta, i) => ({ camiseta, pantalon: i % 2 ? '#22264f' : '#14162e', piel: PIELES[i % 4], pelo: PELOS[(i * 3) % 4], zapa: ['#38f2ff', '#ff3fa4', '#ffffff'][i % 3], n: (i + 1) % 10, u: .71 - i * .0165 - (i > 6 ? .11 : 0), r: R0 + (.5 + (i * 7 % 4)) * CARRIL, v: 1 }));
  const vivos = new Cubos(900, 1.28), dentro = new Cubos(260, 1.5), fuego = new Cubos(260, -1); sueltos.push(vivos.malla, dentro.malla, fuego.malla);
  const barra1 = new THREE.Mesh((() => { const b = new Obra(); barraDiscos(b, [[3.1, 1.1, '#ff3d5a'], [3.1, .9, '#58c08a'], [1.7, .6, '#ffffff']], { luz: 1.4, fase: -1 }); return b.geometria(); })(), matMundo), barra2 = new THREE.Mesh((() => { const b = new Obra(); barraDiscos(b, [[3.1, 1.1, '#2f6bff'], [2.5, .9, '#ffd23f']], { luz: 1.36, fase: -1 }); return b.geometria(); })(), matMundo);
  sueltos.push(barra1, barra2); const bx = GX, bz = GZ + 5, by = 1.3, jx = GX - 20, jz = GZ - 6;

  // — cronómetros: el del arco y el del marcador
  const reloj = new THREE.InstancedMesh((() => { const b = new Obra(); b.caja(0, 0, 0, 1, 1, 1, '#ffb703', { luz: -1 }); return b.geometria(); })(), matMundo, 180); reloj.frustumCulled = false; sueltos.push(reloj);
  let segundo = -1; const ponerHora = (s: number) => { if (s === segundo) return; segundo = s; const t = [Math.floor(s / 3600) % 10, Math.floor(s / 600) % 6, Math.floor(s / 60) % 10, Math.floor(s / 10) % 6, s % 10]; let i = 0;
    for (const [cx, y0, z, e] of [[ARCO_X, 30.6, ARCO_Z + 3.3, .92], [MARCADOR[0], 17, MARCADOR[2] + 2.3, 1.3]]) { let x = cx - 11.5 * e; t.forEach((c, k) => { for (let f = 0; f < 5; f++) for (let q = 0; q < 3; q++) { const v = CIFRAS[c][f][q] === '#' ? e * .94 : 1e-4; reloj.setMatrixAt(i++, _m.makeScale(v, v, v < .01 ? v : .5).setPosition(x + (q + .5) * e, y0 + (4 - f) * e, z)); } x += 4 * e; if (k === 0 || k === 2) { for (const f of [1, 3]) reloj.setMatrixAt(i++, _m.makeScale(e * .94, e * .94, .5).setPosition(x + .5 * e, y0 + f * e, z)); x += 2 * e; } }); } reloj.count = i; reloj.instanceMatrix.needsUpdate = true; };

  // — óptica del faro y su haz doble
  const YL = FY + ALTO + 13, optica = new THREE.Group(), lente = new Obra(); lente.cil(0, 0, 0, 2.2, 1.4, '#e9b949', { n: 8 }); for (let k = 0; k < 7; k++) { const r = 2.4 + Math.sin((k + .5) / 7 * Math.PI) * 1.9; lente.cil(0, 1.6 + k * 1.2, 0, r, .7, k % 2 ? '#fff0b0' : '#ffe08a', { n: 8, luz: -.9 }); } for (const s of [-1, 1]) { lente.girado(s * 3.6, 5.6, 0, 0, 0, -s * Math.PI / 2, () => { lente.cil(0, .6, 0, 3.4, .8, '#e9b949', { n: 12 }); lente.cil(0, 1.3, 0, 2.8, .5, '#ffffff', { n: 12, luz: -1 }); }); }
  const mLente = new THREE.Mesh(lente.geometria(), matMundo); mLente.position.y = -6; const haz = new THREE.Mesh(geoHaz(330, 2.4, 34), matHaz('#ffe6a0', .62, .035)), haz2 = haz.clone(); haz2.rotation.y = Math.PI; haz.renderOrder = haz2.renderOrder = 6; haz.frustumCulled = haz2.frustumCulled = false; optica.add(mLente, haz, haz2); optica.position.set(FX, YL, FZ); sueltos.push(optica);

  // — conos de los focos del estadio
  const conos = new THREE.InstancedMesh(geoHaz(76, 5, 24), matHaz('#cfe0ff', .17, 0), 4); TORRES.forEach(([x, z], i) => { const a = new THREE.Vector3(x, 60, z), b = new THREE.Vector3(PX + (x - PX) * .42, 0, PZ + (z > PZ ? 8 : -4)); conos.setMatrixAt(i, new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), b.sub(a).normalize()), new THREE.Vector3(1, 1, 1))); }); conos.renderOrder = 6; conos.frustumCulled = false; sueltos.push(conos);

  const confeti = Array.from({ length: 46 }, (_, i) => ({ x: (rnd() - .5) * 34, z: (rnd() - .5) * 16, f: rnd(), v: .12 + rnd() * .1, c: ['#ff3d5a', '#ffd23f', '#2f6bff', '#58c08a', '#ffffff', '#ff7ac0'][i % 6] }));
  const atleta = (t: Cubos, y: number, z: number, piel: string, pelo: string) => { t.caja(0, y, z, 3.2, 3, 3, piel); t.caja(0, y + 2.1, z - .2, 3.5, 1.5, 3.4, pelo); t.caja(-.8, y + 1, z + 1.55, .6, .8, .2, '#12122a'); t.caja(.8, y + 1, z + 1.55, .6, .8, .2, '#12122a'); };

  function animar(t: number, _dt: number, noche: number) {
    // público: la ola recorre la grada
    for (const g of gente) { g.p.forEach(([x, y, z, f], i) => { const ola = Math.max(0, Math.sin(t * 1.5 - (x - PX) * .07)) ** 6, b = Math.abs(Math.sin(t * 5 + f)) * .7 + ola * 2.6; _m.makeRotationZ(Math.sin(t * 3 + f) * .07).setPosition(x, y + b, z); g.m.setMatrixAt(i, _m); }); g.m.instanceMatrix.needsUpdate = true; }
    ponerHora(Math.floor(t));
    vivos.empezar(); dentro.empezar(); fuego.empezar();
    // pelotón
    pelo.forEach((c, i) => { const u = c.u + t * .0625 + Math.sin(t * .23 + i * 1.9) * .006, [x, z, r] = ovalo(u, c.r + .5 + Math.sin(t * .31 + i) * .5); vivos.marco(x, .8, z, r); corredor(vivos, c, t * 9.4 + i * 1.7); });
    // confeti sobre la meta
    vivos.marco(ARCO_X, 0, ARCO_Z + 3); for (const c of confeti) { const k = (t * c.v + c.f) % 1, y = 40 * (1 - k) + 1; vivos.palo([c.x + Math.sin(t * 2 + c.f * 20) * 1.6, y, c.z], [c.x + Math.sin(t * 2 + c.f * 20) * 1.6 + Math.cos(t * 5 + c.f * 30), y + Math.sin(t * 5 + c.f * 30), c.z + .5], .9, .2, c.c); }
    // gaviotas alrededor del faro
    for (let i = 0; i < 6; i++) { const v = .22 + i * .02, a = t * v + i * 1.6, r = 26 + i * 6, y = FY + 62 + Math.sin(t * .5 + i * 2) * 5 + i * 7, al = Math.sin(t * 7 + i * 2) * (Math.sin(t * .6 + i) > 0 ? 1.7 : .3); vivos.marco(FX + Math.cos(a) * r, y, FZ + Math.sin(a) * r, -a); vivos.caja(0, 0, 0, 1.4, 1.3, 4, '#ffffff'); vivos.caja(0, .3, 2.4, 1.1, 1.1, 1.2, '#ffffff'); vivos.caja(0, .4, 3.2, .5, .5, .8, '#ff9f1c'); vivos.caja(0, .4, -2.4, 1, .5, 1.4, '#c9ccd6'); for (const s of [-1, 1]) { vivos.palo([s * .6, .9, 0], [s * 3, .9 + al * .7, -.1], 1.7, .4, '#ffffff'); vivos.palo([s * 3, .9 + al * .7, -.1], [s * 5.4, .9 + al * 1.5, -.6], 1.3, .4, '#8d94b0'); } }
    // humo de la chimenea
    vivos.marco(AX, AY + 47.6, AZ - 12.5); for (let i = 0; i < 12; i++) { const k = (t * .11 + i / 12) % 1, s = (1.4 + k * 4.4) * Math.min(1, k * 8) * (k > .8 ? (1 - k) * 5 : 1); vivos.caja((i % 2 ? 1.6 : -1.6) * (1 - k) + k * k * 15 + Math.sin(t + i) * k * 1.6, k * 30, Math.cos(i * 2.4) * k * 3, s, s, s, i % 3 ? '#eef0f8' : '#d3d7e6'); }
    // dominadas en la terraza
    { const k = .5 - .5 * Math.cos(t * 1.9), y = 10.6 + k * 3.6; vivos.marco(92 - 4.5, 0, GZ - 12, 0); const P = '#c98d5e'; for (const s of [-1, 1]) { vivos.codo([s * 2.3, y, .3], [s * 3, 18.2, 0], 3.9, [s, -.2, .2], 1.2, P, P); vivos.codo([s, y - 4.4, 0], [s, y - 8 + k, -2], 2.5, [0, 0, 1], 1.5, '#22264f', P); vivos.caja(s, y - 8.6 + k, -2, 1.6, 1.1, 2.4, '#ffffff'); } vivos.caja(0, y - 4.2, .2, 3.8, 4.8, 2.4, '#ff3d5a'); vivos.caja(0, y - 5, .2, 3.9, 1.6, 2.5, '#22264f'); vivos.marco(92 - 4.5, y + .7, GZ - 11.6, 0, -.15 - k * .2); atleta(vivos, 0, 0, P, '#14121f'); }
    // press de banca: baja despacio, sube con ganas
    { const f = (t * .34) % 1, k = f < .12 ? 1 : f < .5 ? 1 - (f - .12) / .38 : f < .56 ? 0 : f < .84 ? ((f - .56) / .28) ** .7 : 1, tiembla = f > .6 && f < .8 ? Math.sin(t * 46) * .07 : 0, y = 7.3 + k * 3.9; barra1.position.set(bx, by + y, bz - 3.2 + k * .2); barra1.rotation.z = tiembla * .3; const P = '#e8b98a';
      dentro.marco(bx, by, bz); dentro.caja(0, 4.4, -.6, 4, 2.4 + (1 - k) * .25, 6, '#1b2a6b'); dentro.caja(0, 4.4, 3, 3.8, 2, 2.4, '#14162e'); dentro.caja(0, 4.5, -5.3, 3, 2.8, 3, P); dentro.caja(0, 4.5, -6.9, 3.3, 3, 1.4, '#2a1a12'); dentro.caja(-.8, 7.2, -5.2, .6, .25, .7, '#12122a'); dentro.caja(.8, 7.2, -5.2, .6, .25, .7, '#12122a');
      for (const s of [-1, 1]) { dentro.codo([s * 2.4, 6, -2.9], [s * 3.8, y + tiembla, -3.1], 2.75, [s, -.9, .2], 1.35, P, P); dentro.caja(s * 3.8, y - .5, -3.1, 1.2, 1.2, 1.2, P); dentro.codo([s * 1.3, 5, 3.6], [s * 4.4, .9, 3.4], 2.9, [s * .8, .5, .5], 1.6, P, P); dentro.caja(s * 4.5, -.1, 4, 1.7, 1.1, 2.8, '#ff3fa4'); }
      // quien ayuda, detrás, con las manos cerca de la barra
      const yb = Math.sin(t * 2) * .12; for (const s of [-1, 1]) { dentro.caja(s, .8, -10.4, 1.5, 4, 1.8, '#22264f'); dentro.caja(s, 0, -10.1, 1.6, .9, 2.6, '#ffffff'); dentro.codo([s * 2.3, 8.6 + yb, -10], [s * 1.6, Math.min(y + .3, 10.6), -4.6], 3.3, [s, -.8, 0], 1.1, '#ffb703', P); } dentro.caja(0, 4.7 + yb, -10.4, 3.8, 4.6, 2.4, '#ffb703'); dentro.marco(bx, by + 9.3 + yb, bz - 10, 0, .25); atleta(dentro, 0, 0, '#8d5a3a', '#14121f'); }
    // sentadilla en la jaula
    { const k = .5 - .5 * Math.cos(t * 1.35), h = 5.6 - k * 2.6, zc = -k * 1.8, P = '#8d5a3a', hy = h + 4.4 - k * .5, hz = zc + .3 + k * 1.7; barra2.position.set(jx, .9 + hy + .4, jz + hz - 1.6); dentro.marco(jx, .9, jz); for (const s of [-1, 1]) { dentro.codo([s * 1.2, h, zc], [s * 1.9, .9, 0], 2.7, [s * .3, 0, 1], 1.7, '#22264f', P); dentro.caja(s * 1.9, 0, .5, 1.7, 1, 2.8, '#38f2ff'); dentro.codo([s * 2.3, hy - .2, hz], [s * 3.6, hy + .3, hz - 1.4], 2, [s * .4, -1, 0], 1.1, P, P); } dentro.palo([0, h - .6, zc], [0, hy + .2, hz], 3.9, 2.5, '#38c8e8'); dentro.caja(0, h - .9, zc, 4, 1.7, 2.8, '#22264f'); dentro.marco(jx, .9 + hy + .1, jz + hz + .4); atleta(dentro, 0, 0, P, '#2a1a12'); }
    // quien corre en la cinta
    dentro.marco(GX - 24.5, 2, GZ + 12.4, 0); corredor(dentro, { camiseta: '#ff7ac0', pantalon: '#22264f', piel: '#f3cda4', pelo: '#c9a24a', zapa: '#ffd23f', n: 0 }, t * 8.5, .8);
    // el saco y quien lo golpea
    { const g = Math.sin(t * 6.2), gol = Math.max(0, Math.sin(t * 3.1)) ** 8, gol2 = Math.max(0, -Math.sin(t * 3.1)) ** 8, a = -(gol + gol2) * .1 + Math.sin(t * 3.1 - .8) * .06, P = '#c98d5e'; dentro.marco(GX + SACO[0], .5 + SACO[1], GZ + SACO[2], 0, a); dentro.caja(0, -4, 0, .4, 5, .4, '#dfe4f5'); dentro.caja(0, -14.4, 0, 4, 10.6, 4, '#ff3d5a'); dentro.caja(0, -8.4, 0, 4.2, 1.2, 4.2, '#ffffff'); dentro.caja(0, -13.6, 0, 4.2, 1, 4.2, '#a8203a');
      dentro.marco(GX + SACO[0] + .6, .5 + Math.abs(g) * .4, GZ + SACO[2] + 8, Math.PI); for (const s of [-1, 1]) { dentro.codo([s, 4.6, 0], [s * 1.5, .8, s * 1.2], 2.4, [0, 0, 1], 1.6, '#2f6bff', P); dentro.caja(s * 1.5, 0, s * 1.2 + .4, 1.6, 1, 2.6, '#ffffff'); const e = s > 0 ? gol : gol2; dentro.codo([s * 2.3, 8, .4], [s * 1.3, 8 + e * .6, 2.6 + e * 3.2], 3.1, [s * .5, -1, 0], 1.1, P, P); dentro.caja(s * 1.3, 7.2 + e * .6, 3 + e * 3.2, 1.9, 1.9, 2, '#ffd23f'); } dentro.caja(0, 4.4, 0, 3.8, 4.6, 2.4, '#eef2ff'); dentro.caja(0, 3.8, 0, 3.9, 1.6, 2.5, '#2f6bff'); atleta(dentro, 9, .4, P, '#7a4a22'); }
    // ventiladores
    for (let i = 0; i < 3; i++) { const z = GZ + 10 - i * 9.5; dentro.marco(GX + [-11, 11, -11][i], 21.6, z, t * (3 + i * .4)); dentro.caja(0, 0, 0, 1.6, 1.6, 1.6, '#dfe4f5'); dentro.caja(0, 1.6, 0, .5, 3, .5, '#dfe4f5'); dentro.caja(0, .5, 0, 13, .4, 1.6, '#b9c2de'); dentro.caja(0, .5, 0, 1.6, .4, 13, '#b9c2de'); }
    // fuego de la chimenea y chispas
    fuego.marco(AX, AY + 4, AZ - 10.4); for (let i = 0; i < 9; i++) { const h = 1.4 + (1 - Math.abs(i - 4) / 5) * 2.2 + Math.sin(t * 9 + i * 2.3) * .9; fuego.caja(-2.2 + i * .55, 0, (i % 3) * .35, .7, Math.max(.4, h), .7, i % 3 === 0 ? '#ffd23f' : i % 3 === 1 ? '#ff7a2f' : '#ff4a2f'); }
    // bombillas que corren por el bastidor de GYM
    fuego.marco(GX, 30.8 + 19.4, GZ - 3.6); for (let i = 0; i < 15; i++) { const s = (i + Math.floor(t * 5)) % 3 ? .6 : 1.3; fuego.caja(-21 + i * 3, -s / 2, 0, s, s, s, i % 2 ? '#38f2ff' : '#ff3fa4'); }
    // destellos de cámara en la grada
    fuego.marco(PX, 0, -58); for (let i = 0; i < 8; i++) { const c = Math.floor(t * 1.7 + i * .37), k = (t * 1.7 + i * .37) % 1, a = Math.abs(Math.sin(c * 12.9 + i * 78.2) * 43758.5) % 1, b = Math.floor(a * 97) % 7, s = k < .07 ? 1.9 : 0; fuego.caja(-32 + a * 64, 9 + b * 2.15, -b * 2.5 + .6, s, s, s, '#ffffff'); }
    // fuegos artificiales sobre el estadio: solo de noche
    fuego.marco(0, 0, 0); for (let c = 0; c < 5; c++) { const v = t * .3 + c * .41, k = v % 1, n = Math.floor(v), al = (m: number) => Math.abs(Math.sin(n * 12.99 + c * 41.3 + m * 7.7) * 4375.85) % 1, x = -160 + al(1) * 150, y = 84 + al(2) * 34, z = -70 - al(3) * 30, cl = ['#ff3d5a', '#ffd23f', '#38f2ff', '#ff7ac0', '#7dff9a'][(n + c) % 5], sube = k < .22;
      for (let i = 0; i < 26; i++) { const h = 1 - 2 * (i + .5) / 26, a = i * 2.4, q = Math.sqrt(1 - h * h), e = sube ? 0 : 1 - (1 - (k - .22) / .78) ** 3, r = e * 25, s = noche < .6 ? 0 : sube ? (i < 4 ? 1.5 - i * .3 : 0) : 2.3 * (1 - (k - .22) / .78), yy = sube ? 20 + (y - 20) * (k / .22) - i * 2.4 : y + h * r - e * e * 9; fuego.caja(x + (sube ? 0 : Math.cos(a) * q * r), yy, z + (sube ? 0 : Math.sin(a) * q * r), s, s, s, i % 3 ? cl : '#ffffff'); } }
    vivos.terminar(); dentro.terminar(); fuego.terminar();
    optica.rotation.y = -t * .42;
  }
  return {
    obra: o, zonas,
    caminos: [{ p: [[0, 104], [0, 35]], w: 13 }, { p: [[-158, 34], [152, 34]], w: 15 }, { p: [[150, 33], [164, 24], [164, 14]], w: 13 }, { p: [[45, 34], [45, -10]], w: 13 }, { p: [[-3, 34], [-3, -8]], w: 12 }, { p: [[92, 34], [92, -12]], w: 9 }, { p: [[ARCO_X, 34], [ARCO_X, 14]], w: 12 }],
    farolas: [[-146, 45], [-104, 45], [-62, 45], [-20, 45], [20, 45], [62, 45], [104, 43], [140, 40]],
    halos, arboles, siembra: { tipos: ['arbusto', 'roca', 'arbusto'], n: 26 },
    focos: [
      { o: [PX, 38, PZ], pie: [-96, 32], vista: 150, giro: -.12, caida: .5 },
      { o: [GX, 52, GZ], pie: [45, 28], vista: 105, giro: .1, caida: .34 },
      { o: [FX, FY + ALTO + 34, FZ], pie: [146, 30], vista: 210, giro: -.1, caida: .4 },
    ],
    sueltos, animar, paseos: [[[-150, 30], [-10, 30]], [[10, 38], [140, 36]], [[-120, 42], [90, 42]], [[0, 80], [0, 40]]],
  };
}
