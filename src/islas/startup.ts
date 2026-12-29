// LO QUE VIENE: una isla sin construir. Una bandera en blanco, un campamento de pionero y una obra que empieza.
// Guiños: las plantas del edificio van en curva exponencial (1, 2, 4, 7); en oro se dibuja, de noche, lo que falta por levantar;
// los arcos de arenisca del primer tramo miran a Stanford; un puente colgante rojo y unas casitas victorianas, todo a medias,
// miran a San Francisco; y un sendero de faroles sube hasta la luz de la cima.
import * as THREE from 'three';
import { M, Obra, type Op } from '../motor/obra';
import { GLSL_COMUN, U, matHalo, matMundo } from '../motor/materiales';
import { FORMA, SUELO, altura, azar } from '../mundo/mapa';
import type { IslaHecha } from './tipos';

type P3 = [number, number, number];
const ORO = '#ffd23f', LUZ = '#ffc45e', LILA = '#a9a4e6', LILA2 = '#7d78c4', ACERO = '#5a5f9c', AZUL = '#5f6fd0', NOCHE = '#23265a', TUBO = '#cfd6ff', MADERA = '#c8955a', MADERA2 = '#9a6a3c', HORMIGON = '#b8b6dc', PIEDRA = '#8f90bd', BLANCO = '#f4f6ff', ARENISCA = '#e6c48c';
const F = FORMA.startup, suelo = (x: number, z: number) => altura(F.x + x, F.z + z) - SUELO;
const BX = -52, BZ = 11;                       // la bandera
const EX0 = 9, EZ0 = -9, V = 13, PL = 13, Y0 = 2;   // el edificio: esquina, vano, planta y altura de la losa
const HECHAS = [1, 2, 3, 4], FUTURAS = [1, 2, 4, 7];
const GX = 75, GZ = -6, GY = 104;              // la grúa torre
const FX = -73, FZ = 14;                       // la hoguera
const HX = 0, HZ = 11;                         // la hormigonera
// el puente: eje en z, altura del tablero, torres, dónde se corta el tablero y altura de los cables
const PZ0 = -3, PY = 17, T1 = 127, T2 = 179, CORTE = 148, ALTO = 74, ROJO = '#e8512f', ROJO2 = '#c23c22', ROJO3 = '#ff7a50';
const PX0 = 110, PG = .73;                     // el puente se dibuja recto y luego gira hacia el sureste desde el estribo: así se ven los pórticos
const CIMA = (() => { let m = { x: 0, z: 0, y: -9 }; for (let x = -34; x <= -8; x += 2) for (let z = -72; z <= -46; z += 2) { let y = 0; for (const [a, b] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]]) y += suelo(x + a, z + b) / 5; if (y > m.y) m = { x, z, y }; } return m; })();
const mezcla = (a: number, b: number, t: number) => a + (b - a) * t;
const frac = (x: number) => x - Math.floor(x);

/** Viga de celosía de sección cuadrada entre dos puntos. */
function celosia(o: Obra, a: P3, b: P3, w: number, paso: number, g: number, c: string, op: Op = {}) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length(), n = Math.max(1, Math.round(l / paso)); d.normalize();
  const u = Math.abs(d.y) > .9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), v = d.clone().cross(u).normalize(); u.copy(v).cross(d).normalize();
  const p = (k: number, i: number): P3 => { const s = i === 0 || i === 3 ? -1 : 1, r = i < 2 ? -1 : 1, q = A.clone().addScaledVector(d, l * k / n).addScaledVector(u, s * w / 2).addScaledVector(v, r * w / 2); return [q.x, q.y, q.z]; };
  for (let i = 0; i < 4; i++) o.barra(p(0, i), p(n, i), g, c, op);
  for (let k = 0; k <= n; k++) for (let i = 0; i < 4; i++) { o.barra(p(k, i), p(k, (i + 1) % 4), g * .7, c, op); if (k < n) o.barra(p(k, (i + k) % 2 ? i : (i + 1) % 4), p(k + 1, (i + k) % 2 ? (i + 1) % 4 : i), g * .6, c, op); }
}
function colgante(o: Obra, a: P3, b: P3, caida: number, n: number, g: number, c: string, bombilla?: (x: number, y: number, z: number, i: number) => void) {
  const p = (i: number): P3 => { const t = i / n; return [mezcla(a[0], b[0], t), mezcla(a[1], b[1], t) - caida * 4 * t * (1 - t), mezcla(a[2], b[2], t)]; };
  for (let i = 0; i < n; i++) { o.barra(p(i), p(i + 1), g, c); if (bombilla && i) bombilla(...p(i), i); }
}
const anillo = (o: Obra, x: number, y: number, z: number, r: number, h: number, c: string, n = 12, op: Op = {}) => { for (let i = 0; i < n; i++) { const p = (k: number, q: number, yy: number): P3 => [x + Math.cos(k / n * Math.PI * 2) * q, yy, z + Math.sin(k / n * Math.PI * 2) * q]; o.cara([p(i + 1, r, y), p(i, r, y), p(i, r, y + h), p(i + 1, r, y + h)], c, op); o.cara([p(i, r, y + h), p(i, r - .8, y + h), p(i + 1, r - .8, y + h), p(i + 1, r, y + h)], c, op); } };
const bombilla = (o: Obra) => (x: number, y: number, z: number) => { o.caja(x, y - .8, z, .4, .8, .4, NOCHE); o.bola(x, y - 1.5, z, .9, LUZ, { n: 5, luz: -1 }); };
/** Farol de camino: poste de madera con su luz colgada. */
function farol(o: Obra, x: number, y: number, z: number, h = 7) { o.caja(x, y, z, .8, h, .8, MADERA2); o.caja(x, y + h, z, 2.4, .5, 2.4, NOCHE); o.caja(x, y + h - 2, z, 1.7, 2, 1.7, LUZ, { luz: -1 }); o.cil(x, y + h + .5, z, 1.4, 1, NOCHE, { n: 4, r2: 0 }); }
/** Lona que cuelga de su borde de arriba y ondea por abajo. */
const lona = (o: Obra, x: number, y: number, z: number, w: number, h: number, c: string, franjas?: string[]) => o.girado(x - w / 2, y, z, 0, 0, -Math.PI / 2, () => o.bandera(0, 0, 0, h, w, c, { franjas }));
function cristales(o: Obra, x: number, z: number, e: number, s: number) {
  const y = suelo(x, z) - 1.5; for (let k = 0; k < 5; k++) { const a = k * 1.7 + s, d = k ? 2.4 * e : 0, h = (k ? 5 + azar(k, s * 10) * 5 : 13) * e; o.girado(x + Math.cos(a) * d, y, z + Math.sin(a) * d, Math.sin(a) * (k ? .4 : .06), 0, -Math.cos(a) * (k ? .4 : .06), () => { const c = ['#c9b8ff', '#9d92ff', '#b7d3ff'][k % 3]; o.cil(0, 0, 0, 1.1 * e, h * .72, c, { n: 5, r2: 1.5 * e, luz: 1.45 }); o.cil(0, h * .72, 0, 1.5 * e, h * .28, '#efe8ff', { n: 5, r2: 0, luz: 1.5 }); }); }
}

const SUMA = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } as const;
const matHaz = (c: string, fuerza: number) => new THREE.ShaderMaterial({
  ...SUMA, side: THREE.DoubleSide, uniforms: { uNoche: U.uNoche, uC: { value: new THREE.Color(c) }, uF: { value: fuerza } },
  vertexShader: `varying vec3 vN,vV;varying float vL;void main(){vL=-position.y;vec4 p=modelViewMatrix*vec4(position,1.);vN=normalize(mat3(modelViewMatrix)*vec3(normal.x,0.,normal.z));vV=normalize(-p.xyz);gl_Position=projectionMatrix*p;}`,
  fragmentShader: `varying vec3 vN,vV;varying float vL;uniform float uNoche,uF;uniform vec3 uC;${GLSL_COMUN}
void main(){float f=pow(abs(dot(normalize(vN),vV)),1.6);float a=f*pow(max(0.,1.-vL),1.2)*(.22+.78*uNoche)*uF;a=floor(a*9.+bayer(gl_FragCoord.xy))/9.;gl_FragColor=vec4(uC*a*.5,0.);}`,
});
const geoHaz = (r0: number) => { const n = 14, p: number[] = [], q: number[] = [], f = (i: number, r: number, y: number) => { const a = i / n * Math.PI * 2; p.push(Math.cos(a) * r, y, Math.sin(a) * r); q.push(Math.cos(a), 0, Math.sin(a)); }; for (let i = 0; i < n; i++) { f(i, r0, 0); f(i + 1, r0, 0); f(i + 1, 1, -1); f(i, r0, 0); f(i + 1, 1, -1); f(i, 1, -1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); return g; };
/** Lo que falta por construir, dibujado en luz: aparece de abajo arriba, se queda y se desvanece. */
const matFuturo = new THREE.ShaderMaterial({
  ...SUMA, uniforms: { uNoche: U.uNoche, uT: U.uT },
  vertexShader: `varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec3 vP;uniform float uNoche,uT;${GLSL_COMUN}
void main(){float c=mod(uT,22.),y=c*13.;float a=smoothstep(y,y-10.,vP.y)*(1.-smoothstep(17.,22.,c));float frente=smoothstep(7.,0.,abs(vP.y-y+4.));float p=.72+.28*sin(uT*2.-vP.y*.16+vP.x*.1);
 a=(a*p+frente*.9)*(.38+.72*uNoche);a*=step(bayer(gl_FragCoord.xy)*.8,a+.15);gl_FragColor=vec4(vec3(1.,.5,.08)*a,0.);}`,
});
/** Jirones de niebla baja: transparentes, tramados y sin tocar el canal del brillo. */
const matNiebla = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uNoche: U.uNoche },
  vertexShader: `varying vec3 vN,vV;void main(){mat4 m=modelViewMatrix*instanceMatrix;vec4 p=m*vec4(position,1.);vN=normalize(mat3(m)*normal);vV=normalize(-p.xyz);gl_Position=projectionMatrix*p;}`,
  fragmentShader: `varying vec3 vN,vV;uniform float uNoche;${GLSL_COMUN}
void main(){float f=pow(max(0.,dot(normalize(vN),vV)),1.4);float a=floor(f*5.+bayer(gl_FragCoord.xy))/5.;gl_FragColor=vec4(mix(vec3(.78,.8,1.),vec3(.2,.24,.62),uNoche),a*.42);}`,
});
function destello(l: [number, number, number, number, string][]) {
  const g = new THREE.BufferGeometry(), c = l.map(q => new THREE.Color(q[4])); g.setAttribute('position', new THREE.Float32BufferAttribute(l.flatMap(q => [q[0], q[1], q[2]]), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c.flatMap(q => [q.r, q.g, q.b]), 3)); g.setAttribute('tam', new THREE.Float32BufferAttribute(l.map(q => q[3]), 1));
  const p = new THREE.Points(g, matHalo), a = g.getAttribute('color') as THREE.BufferAttribute; p.renderOrder = 5; p.frustumCulled = false;
  return { malla: p, pon: (i: number, f: number) => { a.setXYZ(i, c[i].r * f, c[i].g * f, c[i].b * f); a.needsUpdate = true; } };
}

export function construir(): IslaHecha {
  const o = new Obra(), halos: IslaHecha['halos'] = [], sueltos: THREE.Object3D[] = [], anima: ((t: number, dt: number, noche: number) => void)[] = [];
  const malla = (f: (q: Obra) => void) => { const q = new Obra(); f(q); return new THREE.Mesh(q.geometria(), matMundo); };
  const suelta = (f: (q: Obra) => void, x = 0, y = 0, z = 0) => { const m = malla(f); m.position.set(x, y, z); sueltos.push(m); return m; };
  const lote = (g: THREE.BufferGeometry, n: number) => { const im = new THREE.InstancedMesh(g, matMundo, n); im.frustumCulled = false; sueltos.push(im); return im; };
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), eu = new THREE.Euler(), col = new THREE.Color();

  hito(o); campamento(o); edificio(o); acopio(o); parcelas(o); const faroles = sendero(o); cima(o); base(o); o.en(PX0, 0, PZ0, -PG, () => o.en(-PX0, 0, -PZ0, 0, () => puente(o))); rampa(o); victorianas(o);
  for (const [x, z, e, s] of [[-66, -22, 1, 1], [-74, -40, .8, 2], [-44, -20, .7, 3], [6, -44, 1, 4], [30, -40, .8, 5], [44, -30, .7, 6], [-104, 14, .8, 7], [-34, 62, .6, 9], [84, 42, .6, 10]] as [number, number, number, number][]) cristales(o, x, z, e, s);

  // faroles bajos en el paseo y en el camino del muelle
  for (const [x, z] of [[-76, 44], [-30, 45], [30, 45], [76, 43], [-9, 58], [9, 58], [-9, 76], [9, 76]] as [number, number][]) { farol(o, x, 0, z, 6.4); halos.push([x, 5.4, z, 15, '#ffb24d']); }

  // ─── la bandera en blanco: tela de verdad, con pliegues ───
  {
    const nx = 20, ny = 8, W = 40, H = 25, n = (nx + 1) * (ny + 1), pos = new Float32Array(n * 6), nor = new Float32Array(n * 6), c = new Float32Array(n * 6), dat = new Float32Array(n * 6), idx: number[] = [], g = new THREE.BufferGeometry(); col.set('#ffffff');
    for (let i = 0; i < n * 2; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; dat[i * 3 + 1] = 1.22; }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, d = a + nx + 1, e = d + 1; idx.push(a, b, e, a, e, d, n + a, n + e, n + b, n + a, n + d, n + e); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('dato', new THREE.BufferAttribute(dat, 3)); g.setIndex(idx);
    const tela = new THREE.Mesh(g, matMundo); tela.frustumCulled = false; tela.position.set(BX + 1, 38, BZ); sueltos.push(tela);
    const CLARO = new THREE.Color('#ffffff'), HONDO = new THREE.Color('#8f97dc');
    const onda = (u: number, v: number, t: number) => Math.sin(u * 8.5 - t * 3.1 + v * 1.1) * 4.4 * Math.pow(u, .7) + Math.sin(u * 15 - t * 4.7 - v * 2.4) * 1.1 * u;
    anima.push(t0 => {
      const t = Math.floor(t0 * 14) / 14;                                                   // a catorce dibujos por segundo, como un sprite
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, k = j * (nx + 1) + i, z = onda(u, v, t), dx = (onda(u + .02, v, t) - onda(Math.max(0, u - .02), v, t)) / (.04 * W), dy = (onda(u, v + .04, t) - onda(u, v - .04, t)) / (.08 * H), l = Math.hypot(dx, dy, 1), y = H * v - u * u * 4.4 + Math.sin(u * 5 - t * 2.4) * u * 1.1;
        for (const s of [0, 1]) { const q = (k + s * n) * 3, f = s ? -1 : 1; pos[q] = W * u * .96; pos[q + 1] = y; pos[q + 2] = z; nor[q] = -dx / l * f; nor[q + 1] = -dy / l * f; nor[q + 2] = f / l; const o1 = Math.floor(Math.max(0, Math.min(1, .3 - dx * .62)) * 5) / 5; col.copy(CLARO).lerp(HONDO, o1); c[q] = col.r; c[q + 1] = col.g; c[q + 2] = col.b; } }
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = g.attributes.color.needsUpdate = true;
    });
  }

  // ─── la hoguera ───
  {
    const q = new Obra(); q.cil(0, 0, 0, 1, .55, '#ffffff', { n: 5, r2: .82, luz: -1 }); q.cil(0, .55, 0, .82, .75, '#ffffff', { n: 5, r2: 0, luz: -1 }); const ll = lote(q.geometria(), 15), C = ['#ff5a1f', '#ff8a2a', '#ffc23f', '#fff0a8'].map(c => new THREE.Color(c));
    for (let i = 0; i < 15; i++) ll.setColorAt(i, C[i < 6 ? 0 : i < 10 ? 1 : i < 13 ? 2 : 3]);
    const b = new Obra(); b.caja(0, -.5, 0, 1, 1, 1, '#ffb648', { luz: -1 }); const ch = lote(b.geometria(), 34), d = destello([[FX, 7, FZ, 60, '#ff8a35'], [FX, 4, FZ + 2, 26, '#ffd98a']]); sueltos.push(d.malla);
    anima.push(t => {
      const s = Math.floor(t * 12) / 12;
      for (let i = 0; i < 15; i++) { const cap = i < 6 ? 0 : i < 10 ? 1 : i < 13 ? 2 : 3, a = i * 2.4, r = [2, 1.2, .8, 0][cap], h = [6, 7.4, 6, 4][cap] * (.7 + .5 * Math.abs(Math.sin(s * (5 + i % 4) + i * 1.9))), w = [1.5, 1.3, 1, .8][cap]; m4.compose(v1.set(FX + Math.cos(a) * r + Math.sin(s * 6 + i) * .3, 1.4, FZ + Math.sin(a) * r + cap * .3), q4.setFromEuler(eu.set(Math.sin(s * 4 + i) * .14, s * 2 + i, Math.cos(s * 5 + i) * .14)), v2.set(w, h, w)); ll.setMatrixAt(i, m4); }
      for (let i = 0; i < 34; i++) { const p = frac(t / (3 + azar(i, 1) * 2.4) + azar(i, 2)), e = (1 - p) * .9; m4.makeScale(e, e, e).setPosition(FX + (azar(i, 3) - .5) * 4 + Math.sin(t * 2 + i) * 3 * p + p * 5, 4 + p * 34, FZ + (azar(i, 4) - .5) * 4 + Math.cos(t * 1.6 + i) * 3 * p); ch.setMatrixAt(i, m4); }
      ll.instanceMatrix.needsUpdate = ch.instanceMatrix.needsUpdate = true; d.pon(0, .75 + .25 * Math.sin(s * 9) * Math.sin(s * 5.3)); d.pon(1, .8 + .2 * Math.sin(s * 13));
    });
  }

  // ─── la grúa: gira despacio con la estrella colgada ───
  {
    const g = new THREE.Group(); g.position.set(GX, GY, GZ); sueltos.push(g);
    g.add(malla(q => {
      q.cil(0, 0, 0, 5, 2, NOCHE, { n: 10 }); q.caja(0, 2, 0, 8, 1.4, 8, AZUL, { mat: M.chapa }); q.caja(-4.6, -3, 6, 6, 7, 6, BLANCO); q.caja(-4.6, -.6, 9.1, 5, 3.8, .3, LUZ, { luz: 1, fase: -1 }); q.caja(-7.7, -.6, 6, .3, 3.8, 5, LUZ, { luz: 1, fase: -1 }); q.caja(-4.6, 4, 6, 6.6, .7, 6.6, ORO);
      celosia(q, [0, 3, 0], [0, 19, 0], 4, 4, .8, ORO); q.caja(0, 19, 0, 3, 1, 3, NOCHE);
      celosia(q, [-3, 5.4, 0], [-60, 5.4, 0], 4, 4.2, .75, ORO); celosia(q, [3, 5.4, 0], [24, 5.4, 0], 4, 4.2, .75, ORO); q.caja(14, 7.6, 0, 18, .4, 5, LILA2, { mat: M.chapa });
      for (const x of [-26, -52]) q.barra([0, 19, 0], [x, 7.6, 0], .5, TUBO); q.barra([0, 19, 0], [20, 7.6, 0], .5, TUBO);
      for (let k = 0; k < 3; k++) q.caja(15.4 + k * 3.2, -3.6, 0, 2.8, 8, 6, k % 2 ? PIEDRA : '#7d7fae', { mat: M.losa }); q.caja(9, 7.8, 0, 5, 4, 4, NOCHE); q.girado(9, 9.8, -2.4, Math.PI / 2, 0, 0, () => q.cil(0, 0, 0, 1.8, 4.8, ORO, { n: 8 }));
      q.caja(-40, 2, 0, 5, 1.6, 5, NOCHE); for (let k = 0; k < 6; k++) q.bola(-10 - k * 9.6, 2.6, 0, .8, LUZ, { n: 5, luz: -1 });
    }));
    const rojo = malla(q => { q.caja(0, 20, 0, 2.2, 2.2, 2.2, '#ff2b3d', { luz: -1 }); q.caja(-60.6, 7.4, 0, 1.8, 1.8, 1.8, '#ff2b3d', { luz: -1 }); q.caja(24.6, 7.4, 0, 1.8, 1.8, 1.8, '#ff2b3d', { luz: -1 }); }); g.add(rojo);
    const cuelga = new THREE.Group(); cuelga.position.set(-40, 2, 0); g.add(cuelga);
    cuelga.add(malla(q => { q.barra([-1, 0, 0], [-1, -15, 0], .4, NOCHE); q.barra([1, 0, 0], [1, -15, 0], .4, NOCHE); q.caja(0, -17.4, 0, 3, 2.8, 2, ORO); q.barra([0, -17, 0], [0, -20.5, 0], .5, NOCHE); }));
    const est = malla(q => { const pt = (i: number, r: number): [number, number] => { const a = Math.PI / 2 + i * Math.PI / 5; return [Math.cos(a) * r, Math.sin(a) * r]; }, R = 7.4, r = 3.3; for (let i = 0; i < 10; i++) { const [a, b] = pt(i, i % 2 ? r : R), [c, d] = pt(i + 1, i % 2 ? R : r), k = i % 2 ? '#ffd65a' : '#ffbf38'; q.cara([[0, 0, 2.4], [a, b, 0], [c, d, 0]], k, { luz: -.95 }); q.cara([[0, 0, -2.4], [c, d, 0], [a, b, 0]], k, { luz: -.95 }); } }); est.position.y = -28; cuelga.add(est);
    const d = destello([[0, -28, 0, 46, '#ffb940']]); cuelga.add(d.malla);
    anima.push(t => { const a = .42 + .62 * Math.sin(t * .07 + .4); g.rotation.y = a; est.rotation.y = -a + Math.sin(t * .6) * .55; cuelga.rotation.set(Math.sin(t * .8) * .025, 0, Math.sin(t * .55) * .03); rojo.visible = frac(t * .5) < .5; d.pon(0, .85 + .15 * Math.sin(t * 2.2)); });
  }

  // ─── lo que falta del edificio y del puente, en luz ───
  {
    const q = new Obra(), g = .55;
    for (let i = 0; i < 4; i++) { const a = EX0 + i * V, b = a + V, h0 = Y0 + HECHAS[i] * PL, h1 = Y0 + FUTURAS[i] * PL; if (h1 <= h0) continue;
      for (const x of [a, b]) for (const z of [EZ0, EZ0 + 13, EZ0 + 26]) q.barra([x, h0, z], [x, h1, z], g, ORO);
      for (let y = h0 + PL; y <= h1 + .1; y += PL) { for (const z of [EZ0, EZ0 + 26]) q.barra([a, y, z], [b, y, z], g, ORO); for (const x of [a, b]) q.barra([x, y, EZ0], [x, y, EZ0 + 26], g, ORO); for (let k = 1; k < 4; k++) q.barra([a + k * V / 4, y - PL, EZ0 + 26], [a + k * V / 4, y, EZ0 + 26], g * .5, ORO); q.barra([a, y - PL / 2, EZ0 + 26], [b, y - PL / 2, EZ0 + 26], g * .5, ORO); } }
    // la curva: cada vano dobla al anterior
    const y = (x: number) => 12 + 9 * (Math.pow(2, (x - EX0) / 15.4) - 1); for (let x = EX0 - 6; x < EX0 + 54; x += 2.4) q.barra([x, y(x), EZ0 + 30], [x + 1.4, y(x + 1.4), EZ0 + 30], 1.1, ORO);
    const m = new THREE.Mesh(q.geometria(), matFuturo); m.renderOrder = 6; sueltos.push(m);
  }
  const obraPuente = new THREE.Group(), giro = new THREE.Group(); giro.position.set(PX0, 0, PZ0); giro.rotation.y = -PG; obraPuente.position.set(-PX0, 0, -PZ0); giro.add(obraPuente); sueltos.push(giro);
  const alPuente = <T extends THREE.Object3D>(m: T) => { const i = sueltos.indexOf(m); if (i >= 0) sueltos.splice(i, 1); obraPuente.add(m); return m; };
  { const q = new Obra(); for (const s of [-5, 5]) { for (const h of [PY - 4.4, PY]) q.barra([CORTE + 2, h, PZ0 + s], [T2 + 12, h, PZ0 + s], .6, ORO); for (let x = CORTE + 4; x < T2 + 12; x += 4) { q.barra([x, PY - 4.4, PZ0 + s], [x + 4, PY, PZ0 + s], .4, ORO); if (x < T2 - 2) q.barra([x, PY, PZ0 + s], [x, cable(x), PZ0 + s], .35, ORO); } } const m = new THREE.Mesh(q.geometria(), matFuturo); m.renderOrder = 6; alPuente(m); }
  // la próxima dovela del puente, subiendo desde su barcaza; luces de las torres y jirones de niebla baja
  const dovela = alPuente(suelta(q => { tablero(q, -5, 5, 0, 0); for (const x of [-4, 4]) for (const s of [-5, 5]) q.barra([x, 0, s], [x, 60, s], .3, '#ffd9c4'); }, CORTE + 10, 4, PZ0));
  { const p = dovela.geometry.getAttribute('position') as THREE.BufferAttribute, alto: number[] = []; for (let i = 0; i < p.count; i++) if (p.getY(i) > 40) alto.push(i); anima.push(t => { const k = frac(t / 40) * 2, u = k < 1 ? k : 2 - k, y = 1.5 + 11 * u * u * (3 - 2 * u); dovela.position.y = y; dovela.rotation.z = Math.sin(t * .7) * .012; for (const i of alto) p.setY(i, cable(CORTE + 10) - y); p.needsUpdate = true; }); }
  const rojoP = alPuente(suelta(q => { for (const x of [T1, T2]) for (const s of [-8, 8]) q.caja(x, ALTO + 5, PZ0 + s, 1.8, 1.8, 1.8, '#ff2b3d', { luz: -1 }); })), dP = destello([T1, T2].map(x => [x, ALTO + 6, PZ0, 13, '#ff2b3d'])); alPuente(dP.malla); anima.push(t => { const on = frac(t * .4) < .55; rojoP.visible = on; dP.pon(0, on ? 1 : 0); dP.pon(1, on ? 1 : 0); });
  { const q = new Obra(); q.bola(0, 0, 0, 1, '#ffffff', { n: 9, ey: .4 }); const im = new THREE.InstancedMesh(q.geometria(), matNiebla, 18); im.frustumCulled = false; im.renderOrder = 5; sueltos.push(im);
    anima.push(t => { for (let i = 0; i < 18; i++) { const p = frac(t / 80 + i / 18), s = (7 + azar(i, 3) * 7) * Math.sqrt(Math.sin(p * Math.PI)) + .01, l = 22 + p * 84, d = (azar(i, 7) - .5) * 44; m4.makeScale(s * 1.6, s, s).setPosition(PX0 + Math.cos(PG) * l - Math.sin(PG) * d, -4 + azar(i, 5) * 13 + Math.sin(t * .3 + i), PZ0 + Math.sin(PG) * l + Math.cos(PG) * d); im.setMatrixAt(i, m4); } im.instanceMatrix.needsUpdate = true; }); }

  // hormigonera, polea y luciérnagas
  const bombo = suelta(q => { q.cil(0, -3, 0, 2.2, 3, '#e0a21f', { n: 8, r2: 4 }); q.cil(0, 0, 0, 4, 2.4, ORO, { n: 8 }); q.cil(0, 2.4, 0, 4, 3.4, '#e0a21f', { n: 8, r2: 2.2 }); q.cil(0, 5.9, 0, 1.9, .1, '#4b4e86', { n: 8 }); for (let k = 0; k < 4; k++) q.caja(Math.cos(k * 1.571) * 4, .4, Math.sin(k * 1.571) * 4, 1, 1.6, 1, NOCHE); }, HX, 8.4, HZ + 2);
  anima.push(t => { bombo.rotation.set(.75, 0, .35, 'XZY'); bombo.rotateY(t * 1.6); });
  const CXP = EX0 + 2.5 * V, CZP = EZ0 + 34.4, cubo = suelta(q => { q.barra([0, 5, 0], [0, 60, 0], .35, '#e9ddc4'); q.cil(0, 0, 0, 1.6, 3.4, MADERA, { n: 7, r2: 2 }); q.cil(0, 1.6, 0, 1.95, .5, NOCHE, { n: 7 }); q.barra([-1.9, 3.2, 0], [0, 5.4, 0], .3, NOCHE); q.barra([1.9, 3.2, 0], [0, 5.4, 0], .3, NOCHE); q.bola(0, 3.6, 0, 1.4, ARENISCA, { n: 5 }); }, CXP, 0, CZP);
  { // la soga se recorta: se estira hasta la polea
    const y1 = Y0 + 3 * PL + 11.4, p = cubo.geometry.getAttribute('position') as THREE.BufferAttribute, alto: number[] = []; for (let i = 0; i < p.count; i++) if (p.getY(i) > 20) alto.push(i);
    anima.push(t => { const k = frac(t / 16) * 2, u = k < 1 ? k : 2 - k, y = 1 + 36 * u * u * (3 - 2 * u); cubo.position.y = y; for (const i of alto) p.setY(i, y1 - y); p.needsUpdate = true; });
  }
  {
    const q = new Obra(); q.caja(0, -.5, 0, 1, 1, 1, '#ffd98a', { luz: -1 }); const im = lote(q.geometria(), 46);
    anima.push((t, _d, noche) => { for (let i = 0; i < 46; i++) { const s = i % 2, p = frac(t / (9 + azar(i, 6) * 7) + azar(i, 7)), x = s ? CIMA.x + Math.cos(i * 2.4 + t * .3) * (6 + 12 * azar(i, 1)) : EX0 + azar(i, 2) * 56, z = s ? CIMA.z + Math.sin(i * 2.4 + t * .3) * (6 + 12 * azar(i, 1)) : EZ0 + azar(i, 3) * 30, e = Math.sin(p * Math.PI) * (.55 + noche * .5); m4.makeScale(e, e, e).setPosition(x + Math.sin(t + i) * 2, (s ? CIMA.y - 4 : 12) + p * (s ? 44 : 78), z); im.setMatrixAt(i, m4); } im.instanceMatrix.needsUpdate = true; });
  }

  // ─── la luz de la cima ───
  {
    const y = CIMA.y + 21, nucleo = suelta(q => { q.bola(0, 0, 0, 4.4, '#ffe08a', { n: 6, luz: -1 }); }, CIMA.x, y, CIMA.z);
    const aros = [8.4, 10.6].map((r, k) => suelta(q => { for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832, b = (i + 1) / 20 * 6.2832; q.barra([Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(b) * r, 0, Math.sin(b) * r], k ? .8 : 1.1, k ? LILA : ORO, { luz: k ? 1.5 : -.55 }); if (i % 5 === 0) q.bola(Math.cos(a) * r, 0, Math.sin(a) * r, 1.2, ORO, { n: 5, luz: -.9 }); } }, CIMA.x, y, CIMA.z));
    const cielo = new THREE.Mesh(geoHaz(.5), matHaz('#ffc860', .95)); cielo.position.set(CIMA.x, y, CIMA.z); cielo.rotation.x = Math.PI; cielo.scale.set(6.5, 150, 6.5); cielo.renderOrder = 6; sueltos.push(cielo);
    const mh = matHaz('#ffd27a', .8), giran = [0, 1].map(k => { const m = new THREE.Mesh(geoHaz(.08), mh); m.position.set(CIMA.x, y, CIMA.z); m.scale.set(11, 120, 11); m.renderOrder = 6; sueltos.push(m); return { m, k }; }), ab = new THREE.Vector3(0, -1, 0);
    const d = destello([[CIMA.x, y, CIMA.z, 90, '#d98a2a'], [CIMA.x, y, CIMA.z, 40, '#fff0b8']]); sueltos.push(d.malla);
    anima.push(t => { nucleo.position.y = y + Math.sin(t * 1.1) * .8; nucleo.rotation.y = t * .8; aros[0].rotation.set(.5 + Math.sin(t * .4) * .3, t * .5, .4); aros[1].rotation.set(-.6, -t * .35, Math.cos(t * .3) * .4 + .5); for (const { m, k } of giran) { const a = t * .35 + k * Math.PI; m.quaternion.setFromUnitVectors(ab, v1.set(Math.cos(a), -.16, Math.sin(a)).normalize()); } d.pon(0, .8 + .2 * Math.sin(t * 1.4)); d.pon(1, .9 + .1 * Math.sin(t * 3)); });
  }

  faroles.forEach((p, i) => { if (i % 4 === 0) halos.push([p[0], p[1], p[2], 15, '#ffb24d']); });
  halos.push([-36, 15, 13, 22, '#ffc46a'], [-90, 8, -2, 34, '#c98440'], [EX0 + 20, 11, 10, 34, '#a8682a'], [EX0 + 44, 24, 10, 34, '#a8682a'], [EX0 + 44, 50, 10, 30, '#a8682a']);

  return {
    obra: o,
    zonas: [[BX, BZ, 26, 22], [-88, -6, 30, 32], [FX, FZ, 24, 20], [-36, 14, 24, 16], [EX0 + 27, 5, 66, 44], [GX, GZ, 18, 18], [86, 13, 40, 22], [110, -3, 28, 26], [95, -17, 30, 12], [86, -32, 20, 16], [HX, HZ, 14, 18], [CIMA.x, CIMA.z, 40, 40], [-22, -22, 104, 72], [62, 60, 42, 26], [-58, 60, 42, 26], [0, 35, 260, 26]],
    caminos: [{ p: [[0, 100], [0, 36]], w: 12, c: '#cfc8ea' }, { p: [[-100, 33], [-40, 35], [40, 35], [104, 32]], w: 15, c: '#cfc8ea' }, { p: [[-8, 34], [-7, 15]], w: 8, c: '#cfc8ea' }, { p: [[-88, 32], [-86, 12]], w: 8, c: '#cfc8ea' }, { p: [[70, 24], [102, 24]], w: 8, c: '#b9b2d6' }],
    farolas: [], halos,
    arboles: [['pino', -104, -14, 1], ['pino', -100, -30, 1.2], ['pino', 54, -42, 1.1], ['pino', 66, -36, .9], ['pino', 44, -52, 1], ['pino', -70, -58, .9], ['roca', -30, 44, 1.2], ['roca', 24, 66, 1.4], ['roca', -96, 24, 1.1]],
    siembra: { tipos: ['pino', 'roca', 'roca'], n: 9 },
    focos: [
      { o: [EX0 + 40, 66, 8], pie: [EX0 + 22, 32], vista: 165, giro: .1, caida: .34 },
      { o: [EX0 + 6, 16, EZ0 + 28], pie: [EX0 + 6, 34], vista: 84, giro: -.06, caida: .3 },   // los arcos de arenisca
      { o: [BX + 8, 72, BZ], pie: [BX + 8, 30], vista: 118, giro: -.1, caida: .32 },
    ],
    sueltos, animar: (t, dt, noche) => { for (const f of anima) f(t, dt, noche); }, paseos: [],
  };
}

// ═══ LA BANDERA Y SU HITO ═══════════════════════════════════════════════════
function hito(o: Obra) {
  const pil: [number, number, number, number, number, string][] = [[0, 1, 0, 9.5, .5, '#8385b4'], [-6.5, .8, 3, 4.6, .8, '#9a9bca'], [6.4, .8, 3.4, 4.4, .8, '#7f82b2'], [2, .8, 6.8, 4.2, .75, '#a7a8d6'], [-4, .6, 6.6, 3, .8, '#777aa9'], [-7.6, .6, -3, 4, .8, '#8889b8'], [7.6, .6, -2.6, 4, .8, '#9a9bca'], [0, 5, .4, 6.6, .55, '#a3a4d2'], [-3.4, 5.4, 3, 2.8, .8, '#8d8fbf'], [3.6, 5.6, 2.6, 2.6, .8, '#b4b5df'], [0, 8.6, 0, 4.2, .6, '#9899c8'], [1.8, 9, 2, 1.8, .8, '#bdbee6']];
  for (const [x, y, z, r, ey, c] of pil) o.bola(BX + x, y, BZ + z, r, c, { n: 7, ey });
  // losa lisa, todavía sin grabar
  o.girado(BX, 1, BZ + 11.4, -.42, 0, 0, () => { o.caja(0, 0, 0, 10, 6.4, 1.2, '#c9cbf0', { mat: M.losa }); o.caja(0, .8, .7, 8.4, 4.8, .3, '#e3e5ff'); });
  o.cil(BX, 9, BZ, 1.1, 30, '#e9ebff', { n: 8, r2: .9 }); o.cil(BX, 39, BZ, .9, 27, '#e9ebff', { n: 8, r2: .7 }); o.cil(BX, 37, BZ, 1.4, 1, ORO, { n: 8 }); o.cil(BX, 12, BZ, 1.7, 1.4, ORO, { n: 8 }); o.bola(BX, 67.4, BZ, 1.9, ORO, { n: 8, luz: -.45 });
  o.barra([BX + 1.4, 14, BZ + .6], [BX + 1.2, 65, BZ + .4], .25, '#d8c9a4'); o.caja(BX + 1.4, 14, BZ + 1, 1.4, .5, .7, ORO); for (let k = 0; k < 3; k++) anillo(o, BX + 2, 13.4 - k * .6, BZ + 1.4, 1.3, .4, '#d8c9a4', 8);
  for (const [x, z] of [[-19, 6], [-13, -11], [17, -9]]) { o.barra([BX, 46, BZ], [BX + x, 1.2, BZ + z], .25, '#cfd3f4'); o.girado(BX + x, 0, BZ + z, 0, 0, x > 0 ? -.4 : .4, () => o.caja(0, 0, 0, .8, 2.6, .8, MADERA2)); }
  farol(o, BX - 11, 0, BZ + 9.6, 8); farol(o, BX + 11, 0, BZ + 9.6, 8);
  // pala y pico: acaba de plantarse
  o.barra([BX + 14, 0, BZ + 4], [BX + 12.4, 10.6, BZ + 2.4], .6, MADERA); o.caja(BX + 14, 0, BZ + 4, 2.6, 3, .6, '#aeb6e8'); o.caja(BX + 12.3, 10.4, BZ + 2.4, 2.2, .7, .7, MADERA2);
  o.barra([BX - 14, 0, BZ + 3], [BX - 12.6, 9.6, BZ + 1.6], .7, MADERA); o.barra([BX - 16, 8.6, BZ + 1.8], [BX - 9.4, 9.6, BZ + 1.4], 1, '#aeb6e8');
}

// ═══ EL CAMPAMENTO ══════════════════════════════════════════════════════════
function campamento(o: Obra) {
  // tienda abierta al sur, encendida por dentro
  o.en(-90, 0, -5, .22, () => {
    const w = 11, h = 17, d = 13, L = { luz: 1.32 }, A = '#f6ecd6', B = '#b9b2ee';
    o.caja(0, 0, 0, w * 2, .5, d * 2, '#8d86c9', { mat: M.tabla }); for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { const z0 = -d + k * d / 3, z1 = z0 + d / 3, c = k % 2 ? A : B, ys = 5; o.cara([[s * w, 0, z0], [s * w, 0, z1], [s * (w - .6), ys, z1], [s * (w - .6), ys, z0]], c, L, true); o.cara([[s * (w + 1.4), ys - .9, z0], [s * (w + 1.4), ys - .9, z1], [0, h, z1], [0, h, z0]], c, L, true); }
    o.cara([[-w, 0, -d], [w, 0, -d], [w, 5, -d], [0, h, -d], [-w, 5, -d]], A, L, true);
    for (const s of [-1, 1]) { o.cara([[s * w, 0, d], [s * 6.4, 0, d + 2.6], [s * 3, h * .72, d + .2], [s * w, 5, d]], A, { luz: 1.2 }, true); o.caja(s * 6, 3.4, d + 2.2, 1.2, 1, 1.2, ORO); }
    o.barra([0, h, -d - 2], [0, h, d + 3], .8, MADERA2); for (const z of [-d - .4, d + .4]) o.barra([0, 0, z], [0, h, z], .8, MADERA2); o.bandera(0, h + .8, d + 2.6, 6, 3.4, BLANCO, { mastil: 5, colorMastil: MADERA2 });
    for (const s of [-1, 1]) for (const z of [-9, 0, 9]) { o.barra([s * (w + 1.4), 4.2, z], [s * (w + 7), .4, z], .25, '#efe3c4'); o.caja(s * (w + 7), 0, z, .7, 1.8, .7, MADERA2); }
    // dentro: jergón, baúl, libros y farol
    o.caja(-5.4, .5, -2, 7, 1.6, 17, '#7f8df0', { luz: 1.4 }); o.caja(-5.4, 2.1, 1, 7.2, .8, 10, '#ffd98a', { luz: 1.45 }); o.caja(-5.4, 2.1, -8, 6, 1.6, 3, BLANCO, { luz: 1.4 }); o.caja(5.4, .5, -7, 7, 5, 5, MADERA, { mat: M.tabla, luz: 1.4 }); o.caja(5.4, 5.5, -7, 7.4, .7, 5.4, ORO, { luz: 1.3 }); for (let k = 0; k < 4; k++) o.caja(4 + (k % 2) * .4, 6.2 + k * .8, -7, 3.6, .8, 2.6, ['#e0536b', '#5fd0f0', '#ffd23f', '#a78bff'][k], { luz: 1.4 });
    o.barra([0, h, 2], [0, 12.4, 2], .3, NOCHE); o.caja(0, 9.8, 2, 2, 2.6, 2, LUZ, { luz: -1 }); o.caja(0, 12.4, 2, 2.6, .5, 2.6, NOCHE);
    o.caja(5, .5, 6, 5.4, 4, 4, MADERA2, { mat: M.tabla }); o.cil(5, 4.5, 6, 1, 1.6, '#eef2ff', { n: 6 });
  });
  // hoguera: corro de piedras, leña, trébede con olla y troncos para sentarse
  for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; o.bola(FX + Math.cos(a) * 5, .5, FZ + Math.sin(a) * 5, 1.5, k % 2 ? '#8f90bd' : '#74769f', { n: 5, ey: .8 }); } o.cil(FX, 0, FZ, 4.4, .5, '#33284a', { n: 10 });
  for (let k = 0; k < 6; k++) { const a = k * 1.05; o.barra([FX + Math.cos(a) * 3.8, .6, FZ + Math.sin(a) * 3.8], [FX - Math.cos(a) * .5, 3.4, FZ - Math.sin(a) * .5], 1.1, k % 2 ? '#6b4526' : '#87552e'); } o.cil(FX, .5, FZ, 2.6, .5, '#ff6a2a', { n: 8, luz: -.9 });
  for (const [x, z] of [[-6.4, -3], [6.4, -3], [0, 6.6]]) o.barra([FX + x, 0, FZ + z - 2], [FX, 16.4, FZ - 2], .6, MADERA2); o.barra([FX, 16, FZ - 2], [FX, 12, FZ - 2], .3, NOCHE); o.bola(FX, 10.4, FZ - 2, 2.1, '#2c2d5c', { n: 8, ey: .85 }); o.cil(FX, 11.4, FZ - 2, 1.9, .6, '#4a4c86', { n: 8 });
  for (const [x, z, r] of [[-11, 1, 1.4], [10.6, 2, -1.3], [-4, -9.6, .25]] as [number, number, number][]) o.en(FX + x, 1.6, FZ + z, r, () => o.girado(-5, 0, 0, 0, 0, -Math.PI / 2, () => { o.cil(0, 0, 0, 1.8, 10, '#8a5a36', { n: 7, mat: M.tabla }); o.cil(0, 10, 0, 1.4, .2, '#e2b67c', { n: 7 }); }));
  o.cil(FX - 12, 0, FZ + 9, 2.4, 3.4, '#8a5a36', { n: 8 }); o.cil(FX - 12, 3.4, FZ + 9, 2.1, .2, '#e2b67c', { n: 8 }); o.barra([FX - 12, 3.4, FZ + 9], [FX - 8.6, 8, FZ + 9], .6, MADERA); o.caja(FX - 12, 3.2, FZ + 9, 2.4, 2, .7, '#c3caf5');
  for (let j = 0; j < 3; j++) for (let k = 0; k < 4 - j; k++) o.girado(-106 + k * 2.3 + j * 1.15, 1 + j * 2, 6, Math.PI / 2, 0, 0, () => { o.cil(0, 0, 0, 1.1, 7, '#7a4d2c', { n: 6 }); o.cil(0, 7, 0, .8, .15, '#e2b67c', { n: 6 }); });
  // mesa de dibujo con el plano desplegado y el flexo
  o.en(-36, 0, 14, -.12, () => {
    for (const s of [-1, 1]) { o.barra([s * 7, 0, 3], [s * 7, 7, -1], .9, MADERA2); o.barra([s * 7, 0, -3.4], [s * 7, 8, .6], .9, MADERA2); } o.barra([-7, 3, 0], [7, 3, 0], .7, MADERA2);
    o.girado(0, 7, 0, .42, 0, 0, () => {
      o.caja(0, 0, 0, 19, .9, 11.6, MADERA, { mat: M.tabla }); o.caja(0, .9, 5.4, 19, .9, .7, MADERA2); o.caja(0, .9, -.2, 16.4, .25, 9.4, '#2f55d8', { luz: 1.25 }); const W = { luz: 1.7 }, li = '#eaf2ff';
      for (const s of [-1, 1]) { o.caja(s * 7.8, 1.1, -.2, .22, .16, 8.8, li, W); o.caja(0, 1.1, -.2 + s * 4.3, 15.6, .16, .22, li, W); }
      [1, 2, 4, 7].forEach((n, i) => { const x = -5.2 + i * 3; for (const s of [-1.3, 1.3]) o.caja(x + s, 1.1, 3.2 - n * .48, .22, .16, n * .96, li, W); for (let k = 1; k <= n; k++) o.caja(x, 1.1, 3.2 - k * .96, 2.7, .16, .2, li, W); }); o.caja(0, 1.1, 3.3, 14, .16, .25, li, W);
      for (let k = 0; k < 12; k++) { const t = k / 11; o.caja(-6.6 + t * 11.6, 1.15, 2 - Math.pow(t, 2.6) * 5.6, .5, .2, .5, ORO, { luz: -.8 }); }
      o.girado(-4.6, 1.2, -1.4, -Math.PI / 2, 0, 0, () => o.texto('SF', 0, 0, 0, .42, li, { luz: 1.7, grosor: .16 }));
      o.caja(6.2, 1.1, 1.6, 2.2, .16, 2.4, li, W); o.barra([5.4, 1.5, 4], [8, 1.8, 2.4], .4, ORO); for (const [x, z] of [[-7.6, -4], [7.6, -4]]) o.bola(x, 1.6, z, .9, '#9a9bca', { n: 5 });
    });
    o.barra([-8.6, 9.6, -4], [-9.6, 17, -4.6], .6, NOCHE); o.barra([-9.6, 17, -4.6], [-4, 19.6, -2], .6, NOCHE); o.bola(-9.6, 17, -4.6, .9, ORO, { n: 6 }); o.cil(-3.6, 16.8, -1.8, 2.4, 2.4, ORO, { n: 8, r2: .8 }); o.cil(-3.6, 16.4, -1.8, 1.9, .4, '#fff2c0', { n: 8, luz: -1 });
    o.cil(12, 0, -1, 2.2, 5.4, MADERA2, { n: 8, r2: 2.5, mat: M.tabla }); for (const [a, b, h] of [[-.6, 0, 10], [.7, .5, 11.4], [0, -.9, 9]] as [number, number, number][]) { o.barra([12 + a, 3, -1 + b], [12 + a * 2.4, h, -1 + b * 2], 1, '#eaf0ff'); o.caja(12 + a * 2.1, h - 1.6, -1 + b * 1.8, 1.2, .7, 1.2, '#5f7cf0'); }
    o.cil(2, 0, 9.4, 2, .7, MADERA, { n: 8 }); o.caja(2, .7, 9.4, 1, 3, 1, MADERA2); o.cil(2, 3.6, 9.4, 2.3, .8, MADERA, { n: 8 });
  });
  // catalejo apuntando a la luz de la cima
  o.en(-19, 0, 19, 0, () => { for (const a of [0, 2.1, 4.2]) o.barra([Math.cos(a) * 2.6, 0, Math.sin(a) * 2.6], [0, 7, 0], .5, MADERA2); o.girado(0, 7.6, 0, -1.05, 0, 0, () => { o.cil(0, -4, 0, .8, 5, ORO, { n: 8 }); o.cil(0, 1, 0, 1.15, 5, AZUL, { n: 8 }); o.cil(0, 5.6, 0, 1.5, 1, ORO, { n: 8 }); }); });
  // provisiones
  for (const [x, z, w, h] of [[-104, -16, 6, 5], [-105, -9.6, 5, 4], [-104.4, -15.6, 4, 9]] as [number, number, number, number][]) o.caja(x, h > 8 ? 5 : 0, z, w, h > 8 ? 4 : h, w, MADERA, { mat: M.tabla });
}

// ═══ EL EDIFICIO QUE EMPIEZA ════════════════════════════════════════════════
function edificio(o: Obra) {
  const X = (i: number) => EX0 + i * V, Z = [EZ0, EZ0 + 13, EZ0 + 26], B = bombilla(o), OXIDO = '#d0764a', H = { mat: M.losa };
  // zanja, zapatas y losa
  o.caja(EX0 + 26, 0, EZ0 + 13, 60, .6, 33, '#6c68a0', { mat: M.piedra }); o.caja(EX0 + 26, .6, EZ0 + 13, 56, Y0 - .6, 29.6, HORMIGON, H);
  // pilares: suben lo que sube el vano más alto que tocan; arriba, las esperas de hierro
  for (let i = 0; i <= 4; i++) { const n = Math.max(HECHAS[i - 1] ?? 0, HECHAS[i] ?? 0); for (const z of Z) { for (let k = 0; k < n; k++) { const y = Y0 + k * PL, viga = k >= 2; o.caja(X(i), y, z, viga ? 1.8 : 2.6, PL, viga ? 1.8 : 2.6, viga ? AZUL : HORMIGON, viga ? {} : H); if (viga) { o.caja(X(i), y, z, 3, .8, 3, '#8f9cf0'); o.caja(X(i), y + PL - 1.4, z, 2.8, 1.4, 2.8, '#8f9cf0'); } } const y = Y0 + n * PL; for (const [a, b] of [[-.8, -.8], [.8, -.8], [.8, .8], [-.8, .8]]) o.barra([X(i) + a, y, z + b], [X(i) + a * (1 + azar(i, a * 9) * .5), y + 4.4, z + b], .35, OXIDO); o.caja(X(i), y + 2.2, z, 2, .3, 2, OXIDO); } }
  // forjados: losa abajo, chapa y vigas arriba; los de más arriba, a medias
  for (let i = 0; i < 4; i++) for (let k = 1; k <= HECHAS[i]; k++) {
    const y = Y0 + k * PL, ult = k === HECHAS[i], a = X(i), acero = k > 2;
    for (const z of Z) o.caja(a + V / 2, y - 1.8, z, V - (acero ? 1.8 : 2.6), 1.6, 1.5, acero ? AZUL : '#a4a1cf'); for (const x of [a, a + V]) for (const z of [EZ0 + 6.5, EZ0 + 19.5]) o.caja(x, y - 1.8, z, 1.4, 1.6, 10.6, acero ? AZUL : '#a4a1cf');
    if (ult && i > 1) { for (let j = 0; j < 5; j++) o.caja(a + 1.4 + j * 2.6, y - .4, EZ0 + 13, .8, .7, 26, '#8f9cf0'); o.caja(a + V / 2, y + .3, EZ0 + 5, V, .5, 10, '#aab2e6', { mat: M.chapa }); for (let j = 0; j < 3; j++) o.caja(a + 3 + j * 3.4, y + .3, EZ0 + 19, 2.6, .5, 13, MADERA, { mat: M.tabla }); }
    else o.caja(a + V / 2, y - .2, EZ0 + 13, V + .6, 1.1, 28, k > 1 ? '#c6c4e8' : HORMIGON, { ...H, luz: 1.08 });
    if (ult && i < 2) { for (let j = 0; j < 4; j++) o.barra([a + 2 + j * 1.6, y + 1.1, EZ0 + 14], [a + 2 + j * 1.6, y + 1.1, EZ0 + 24], .5, OXIDO); o.caja(a + V / 2, y + .9, EZ0 + 26.6, V, 2.6, .5, MADERA, { mat: M.tabla }); }
    // puntales bajo el forjado y luces de obra
    for (let j = 0; j < 3; j++) for (const z of [EZ0 + 18, EZ0 + 23]) { const x = a + 3 + j * 3.6; if ((i + k + j) % 3 === 0) continue; o.caja(x, y - PL + 1, z, .6, PL - 2.6, .6, ORO); o.caja(x, y - 2.2, z, 2, .5, 2, MADERA2); }
    colgante(o, [a + 1, y - 2, EZ0 + 25.6], [a + V - 1, y - 2, EZ0 + 25.6], 1.6, 4, .25, NOCHE, B); o.caja(a + V / 2, y - 2.6, EZ0 + 8, 5, .6, 1, '#fff0c4', { luz: -.8 });
  }
  // núcleo de escaleras al fondo del tramo alto, y tabiques de ladrillo a medio levantar
  o.caja(X(3) + 6.5, Y0, EZ0 + 3, 10, PL * 4 + 7, 5, '#a9a6d6', { ...H, luz: 1.1 }); for (let k = 0; k < 4; k++) o.caja(X(3) + 6.5, Y0 + k * PL + 1, EZ0 + 5.7, 4.6, 8.6, .3, '#3a3a78');
  for (let k = 0; k < 6; k++) o.caja(X(2) + 3 + k, Y0 + 1 + k * 1.3, EZ0 + 12, 9 - k * 1.5, 1.3, 1.6, '#c98a78', { mat: M.ladrillo, luz: 1.2 }); o.caja(X(1) + 7, Y0 + PL + 1, EZ0 + 9, 11, 7, 1.4, '#c98a78', { mat: M.ladrillo, luz: 1.2 });
  // primer tramo: tres arcos de arenisca; al tercero aún lo sostiene la cimbra
  { const z = EZ0 + 28.2, w = 4.3, y = Y0; for (let k = 0; k < 4; k++) { const x = X(0) - .1 + k * w; o.caja(x, y, z, 1.3, 5.6, 2, ARENISCA, { mat: M.piedra }); o.caja(x, y + 5.6, z, 1.8, .7, 2.4, '#f3dcae'); }
    for (let k = 0; k < 3; k++) { const x = X(0) - .1 + (k + .5) * w; for (let j = 0; j < 7; j++) { if (k === 2 && (j === 3 || j === 4)) continue; const a = (j + .5) / 7 * Math.PI; o.girado(x + Math.cos(a) * 1.9, y + 6.3 + Math.sin(a) * 1.9, z, 0, 0, a, () => o.caja(0, -.45, 0, 1.1, .95, 2.1, j % 2 ? ARENISCA : '#d9ac70')); } if (k < 2) o.caja(x, y + 9, z, w, 1.4, 1.8, ARENISCA, { mat: M.piedra }); }
    const x = X(0) - .1 + 2.5 * w; for (const s of [-1, 1]) o.caja(x + s * 1.2, y, z, .5, 6.2, 1.4, MADERA2); for (let j = 0; j < 5; j++) { const a = (j + .5) / 5 * Math.PI; o.caja(x + Math.cos(a) * 1.1, y + 6 + Math.sin(a) * 1.1, z, .9, .6, 1.6, MADERA); } o.barra([x - 1.2, y + 1, z], [x + 1.2, y + 5, z], .4, MADERA2);
    for (let j = 0; j < 3; j++) o.caja(X(0) + .8 + j * 2.9, y + 10.4, z, 2.8, .9, 2.6, '#cf6a45', { mat: M.teja }); }
  // andamio de tubo: fachada sur y costado este
  const za = EZ0 + 29.6, zb = za + 3.6, paso = 6.5, piso = 8.2, nivel = [0, 0, 3, 4, 5, 6, 7, 8]; // pisos por módulo
  const mod = (a: P3, b: P3, d: [number, number], n: number, k0: number) => {        // de a a b, fondo d hacia fuera
    for (let k = 0; k < n; k++) { const y = Y0 - 1.4 + k * piso, e = y + piso;
      for (const p of [a, b]) for (const s of [0, 1]) { const x = p[0] + d[0] * s, z = p[2] + d[1] * s; o.barra([x, y, z], [x, e + (k === n - 1 ? 4.6 : 0), z], .65, TUBO); if (!k) o.caja(x, 0, z, 1.8, .7, 1.8, MADERA2); o.caja(x, e - .5, z, 1.1, 1.1, 1.1, ORO); }
      for (const s of [0, 1]) { const A: P3 = [a[0] + d[0] * s, e, a[2] + d[1] * s], C: P3 = [b[0] + d[0] * s, e, b[2] + d[1] * s]; o.barra(A, C, .5, TUBO); if (s) { o.barra([A[0], e + 3.8, A[2]], [C[0], e + 3.8, C[2]], .45, k === n - 1 ? ORO : TUBO); if ((k + k0) % 2) o.barra([A[0], y, A[2]], C, .4, LILA); else o.barra([C[0], y, C[2]], A, .4, LILA); } }
      o.barra([a[0], e, a[2]], [a[0] + d[0], e, a[2] + d[1]], .5, TUBO); const w = Math.abs(b[0] - a[0]) || Math.abs(d[0]), f = Math.abs(b[2] - a[2]) || Math.abs(d[1]); o.caja((a[0] + b[0] + d[0]) / 2, e + .2, (a[2] + b[2] + d[1]) / 2, w - .4, .6, f - .4, (k + k0) % 3 ? MADERA : '#b37f47', { mat: M.tabla });
    } };
  nivel.forEach((n, i) => { if (n) mod([EX0 + i * paso, 0, za], [EX0 + (i + 1) * paso, 0, za], [0, zb - za], n, i); });
  for (let k = 0; k < 3; k++) mod([X(4) + 2, 0, EZ0 + 26 - k * 8], [X(4) + 2, 0, EZ0 + 18 - k * 8], [3.4, 0], [8, 7, 5][k], k);
  // escaleras de mano entre pisos
  for (let k = 0; k < 7; k++) { const i = Math.min(7, Math.max(3, k + 1)), x = EX0 + i * paso + 1.8 + (k % 2) * 2.6, y = Y0 - 1.4 + k * piso + .8; if (nivel[i] <= k) continue; for (const s of [-.8, .8]) o.barra([x + s, y, zb + .5], [x + s, y + piso + 2.6, zb - .2], .35, ORO); for (let j = 0; j < 5; j++) o.caja(x, y + 1 + j * 1.9, zb + .4 - j * .12, 1.7, .35, .35, ORO); }
  // lonas que ondean
  lona(o, EX0 + 3.5 * paso, Y0 + 3.6 * piso, zb + .7, 11.6, 13, '#8f9dff'); lona(o, EX0 + 5.5 * paso, Y0 + 5.8 * piso, zb + .7, 12, 15, LILA, ['#cfcbff', LILA, LILA]); lona(o, EX0 + 7.5 * paso, Y0 + 7.8 * piso, zb + .7, 6, 21, '#6f82f2'); lona(o, EX0 + 7 * paso, Y0 + 3 * piso, zb + .7, 12, 11, BLANCO); lona(o, EX0 + 2.5 * paso, Y0 + 2 * piso, zb + .7, 6, 9, LILA);
  // polea en voladizo
  const px = EX0 + 2.5 * V, py = Y0 + 3 * PL + 12; o.barra([px, py - 11.6, EZ0 + 22], [px, py, EZ0 + 22], 1.1, MADERA2); o.barra([px, py, EZ0 + 20], [px, py, zb + 2], 1.1, MADERA2); o.barra([px, py - 6, EZ0 + 22], [px, py, EZ0 + 29], .7, MADERA2); o.girado(px - .4, py - .8, EZ0 + 34.4, 0, 0, -Math.PI / 2, () => o.cil(0, 0, 0, 1.4, .8, ORO, { n: 8 }));
  // encima de cada forjado, algo a medias
  const pal = (x: number, y: number, z: number) => { o.caja(x, y, z, 5, .8, 4, MADERA2); for (let k = 0; k < 3; k++) o.caja(x, y + .8 + k * 1.3, z, 4.6 - (k === 2 ? 1.4 : 0), 1.3, 3.6, k % 2 ? '#c47f6c' : '#d99583', { mat: M.ladrillo }); };
  pal(X(0) + 8, Y0 + PL + 1.4, EZ0 + 8); pal(X(1) + 5, Y0 + 2 * PL + 1.4, EZ0 + 19); pal(X(2) + 4, Y0 + 3 * PL + .8, EZ0 + 5); o.caja(X(1) + 9, Y0 + 2 * PL + 1.4, EZ0 + 9, 3, 3, 3, MADERA, { mat: M.tabla }); for (let k = 0; k < 4; k++) o.barra([X(3) + 1, Y0 + 4 * PL + 1, EZ0 + 12 + k * 1.4], [X(3) + 12, Y0 + 4 * PL + 1, EZ0 + 13 + k * 1.4], .9, '#8f9cf0');
  farol(o, X(0) + 2, Y0 + PL + 1, EZ0 + 25, 6); farol(o, X(1) + 10.6, Y0 + 2 * PL + 1, EZ0 + 25, 6); farol(o, X(2) + 6, Y0 + 3 * PL + .8, EZ0 + 24, 6); farol(o, X(3) + 6, Y0 + 4 * PL + .8, EZ0 + 24, 6);
}

// ═══ EL PUENTE ROJO, A MEDIO CONSTRUIR ══════════════════════════════════════
/** Altura del cable principal en x: sube del anclaje a la primera torre y cuelga entre las dos. */
function cable(x: number) { if (x < T1) { const t = (x - 106) / (T1 - 106); return mezcla(PY + 5, ALTO + 3, t) - 5 * 4 * t * (1 - t) * .5; } const u = (x - (T1 + T2) / 2) / ((T2 - T1) / 2); return PY + 8 + (ALTO - PY - 5) * u * u; }
/** Un trozo de tablero con su celosía, su calzada y sus barandillas. y = calzada. */
function tablero(o: Obra, x0: number, x1: number, y: number, z: number) {
  const n = Math.max(1, Math.round((x1 - x0) / 5)), g = (x1 - x0) / n, m = (x0 + x1) / 2, l = x1 - x0;
  o.caja(m, y - 1, z, l, 1, 11, ROJO2); o.caja(m, y, z, l, .4, 7.6, '#565a92', { mat: M.losa }); for (const s of [-1, 1]) { o.caja(m, y, z + s * 4.7, l, .9, 1.7, '#c9c6e6', { mat: M.losa }); o.caja(m, y - 5, z + s * 5.2, l, .9, .9, ROJO2); o.caja(m, y - .8, z + s * 5.6, l, 1.2, .8, ROJO3); o.caja(m, y + 3, z + s * 5.4, l, .5, .5, ROJO); }
  for (let k = 0; k <= n; k++) { const x = x0 + g * k; for (const s of [-1, 1]) { o.barra([x, y - 4.6, z + s * 5.2], [x, y + 3, z + s * 5.4], .6, ROJO); if (k < n) o.barra([x, y - (k % 2 ? 1 : 4.6), z + s * 5.2], [x + g, y - (k % 2 ? 4.6 : 1), z + s * 5.2], .6, ROJO); } o.barra([x, y - 4.6, z - 5.2], [x, y - 4.6, z + 5.2], .5, ROJO2); if (k < n) o.caja(x + g / 2, y + .4, z, 2, .12, .5, '#ffe9b0'); }
}
const rampa = (o: Obra) => { for (let k = 0; k < 8; k++) o.caja(103 - k * 1.7, 0, PZ0 - 1, 1.8, PY - 1.4 - k * 2, 8, k % 2 ? '#aeabd6' : HORMIGON, { mat: M.losa });
  for (const x of [103.4, 107, 110.6]) { o.caja(x, PY, PZ0 - 1, .8, 12, .8, ACERO); o.barra([x, PY + 10, PZ0 - 1], [x, PY + 1, PZ0 - 6], .6, ACERO); } o.caja(107, PY + 10.6, PZ0 - .6, 13, 1, 2, ACERO); o.texto('SF', 107, PY + 11.6, PZ0 - .4, 1.7, ORO, { luz: -.85, grosor: 1.4 }); };
function puente(o: Obra) {
  const z = PZ0, H = { mat: M.losa };
  // estribo y anclaje de hormigón en tierra, con sus escalones art déco
  o.caja(110, -8, z, 15, PY + 7, 17, HORMIGON, H); o.caja(110, PY - 1, z, 13, 1.2, 11, '#565a92', H); for (const s of [-1, 1]) { o.caja(110, PY - 1, z + s * 7, 15, 4, 3, '#cfcdec', H); o.caja(106.5, PY + 3, z + s * 7, 8, 4, 4, HORMIGON, H); o.caja(106.5, PY + 7, z + s * 7, 5, 2, 3, '#cfcdec'); } for (let k = 0; k < 5; k++) { if (k === 2) continue; o.caja(104.4 + k * 2.8, -4, z + 8.7, 1.2, PY + 2, .5, '#d9d7f2'); }
  // torres
  for (const x of [T1, T2]) {
    o.cil(x, -16, z, 13, 9, '#9391c0', { n: 12, mat: M.losa }); o.cil(x, -7, z, 11.6, 3.4, HORMIGON, { n: 12, mat: M.losa }); anillo(o, x, -7.6, z, 13.4, 1.4, ORO, 12);
    const tr: [number, number, number][] = [[-3.6, 18, 5.6], [18, 37, 4.8], [37, 53, 4.1], [53, 67, 3.4], [67, ALTO, 2.8]];
    for (const s of [-1, 1]) { for (const [a, b, w] of tr) { o.caja(x, a, z + s * 8, w, b - a, w * .9, ROJO, { luz: 1.1 }); for (const q of [-.28, .28]) o.caja(x + q * w, a + .6, z + s * 8 + w * .46, w * .2, b - a - 1.6, .5, ROJO3, { luz: 1.12 }); o.caja(x, b - .8, z + s * 8, w + .8, .9, w * .9 + .8, ROJO2); } o.caja(x, ALTO, z + s * 8, 3.6, 1.4, 3.4, ROJO3); o.caja(x, ALTO + 1.4, z + s * 8, 2.2, 2.6, 2.2, ROJO); o.caja(x, ALTO + 4, z + s * 8, 1.2, 1, 1.2, ROJO2); }
    for (const [y, h, w] of [[34, 5, 3.6], [50.4, 4.4, 3], [64.6, 4, 2.6], [ALTO - 3.4, 3.4, 2.4]]) { o.caja(x, y, z, w, h, 13, ROJO, { luz: 1.1 }); o.caja(x, y - 1.2, z, w * .7, 1.2, 10, ROJO2); for (const s of [-1, 1]) { o.caja(x, y - 2.6, z + s * 5, w * .8, 2.6, 2.4, ROJO2); for (let k = 0; k < 5; k++) o.caja(x + s * w * .52, y + .6, z - 4 + k * 2, .3, h - 1.2, .8, ROJO3); } }
    for (const s of [-1, 1]) { o.barra([x, -3, z - s * 6], [x, 11, z + s * 6], 1.1, ROJO2); } o.caja(x, 10.6, z, 3.6, 2, 13, ROJO2);
  }
  // tablero: del estribo al corte, y la punta deshecha en el aire
  tablero(o, 116, CORTE, PY, z); for (let k = 0; k < 5; k++) o.caja(CORTE + 1.4 + (k * 7 % 3) * .9, PY - .9, z - 4.4 + k * 2.2, 3 + (k * 5 % 3) * 1.6, .7, .7, k % 2 ? ROJO : '#ff9a72'); for (const s of [-1, 1]) { o.barra([CORTE, PY - 4.6, z + s * 5.2], [CORTE + 5, PY - 1, z + s * 5.2], .6, ROJO); o.caja(CORTE + 2, PY - .8, z + s * 5.6, 4, 1.1, .7, ROJO3); }
  // carro de avance con sus luces, valla y conos
  for (const s of [-1, 1]) { o.caja(CORTE - 5, PY, z + s * 4.4, 1, 9, 1, ORO); o.barra([CORTE - 5, PY + 9, z + s * 4.4], [CORTE + 6, PY + 9, z + s * 4.4], 1, ORO); o.barra([CORTE - 5, PY + 3, z + s * 4.4], [CORTE + 2, PY + 9, z + s * 4.4], .7, ORO); } o.barra([CORTE + 6, PY + 9, z - 4.4], [CORTE + 6, PY + 9, z + 4.4], 1, ORO); o.caja(CORTE - 5, PY + 9, z, 2, 1.4, 9.8, ORO); o.caja(CORTE - 4, PY + 8, z, 1.2, 1, 5, '#fff0c4', { luz: -1 }); o.caja(CORTE - 1, PY + .4, z, .6, 3.4, 7, BLANCO); for (let k = 0; k < 3; k++) o.caja(CORTE - .8, PY + 1, z - 2.4 + k * 2.4, .6, 2.2, 1, ROJO);
  // cables principales y péndolas; donde aún no hay tablero, las péndolas cuelgan sueltas
  for (const s of [-1, 1]) { const zc = z + s * 7.6, p = (x: number): P3 => [x, cable(x), zc]; for (let x = 106; x < T1 - .1; x += 3) o.barra(p(x), p(Math.min(T1, x + 3)), 1.1, ROJO3, { luz: 1.15 }); for (let x = T1; x < T2 - .1; x += 4) o.barra(p(x), p(Math.min(T2, x + 4)), 1.1, ROJO3, { luz: 1.15 });
    for (let x = 118; x < T2 - 2; x += 4) { if (Math.abs(x - T1) < 3) continue; const y = cable(x), e = x < CORTE + 1 ? PY : y - 3 - azar(x, s * 5) * 9; o.barra([x, y, zc], [x, Math.min(e, y - 1), z + s * 5.7], .32, '#ffb698'); if ((x - 118) % 12 === 0) o.bola(x, y + 1, zc, .75, LUZ, { n: 5, luz: -1 }); }
    o.barra([T2, ALTO + 3, zc], [T2 + 17, -7, zc], .6, '#ffd9c4'); }
  for (let x = 120; x < CORTE - 6; x += 9) for (const s of [-1, 1]) { o.caja(x, PY + .8, z + s * 4.6, .5, 6.4, .5, ROJO2); o.caja(x, PY + 7.2, z + s * 3.8, .9, .9, 2.2, LUZ, { luz: -1 }); }
  // andamio en lo alto de la segunda torre, y barcazas: una trae la dovela y la otra sujeta los cables
  for (const s of [-1, 1]) for (const y of [55, 62, 69]) { o.caja(T2 + s * 3.6, y, z, 2.6, .5, 21, MADERA, { mat: M.tabla }); for (const q of [-9, 0, 9]) o.barra([T2 + s * 4.8, y - 7, z + q], [T2 + s * 4.8, y + 4, z + q], .5, TUBO); o.barra([T2 + s * 4.8, y + 3.6, z - 9], [T2 + s * 4.8, y + 3.6, z + 9], .45, ORO); }
  for (const [x, w] of [[CORTE + 10, 20], [T2 + 17, 9]] as [number, number][]) { o.caja(x, -10.4, z, w, 4, 17, '#4c5290', { mat: M.chapa }); o.caja(x, -6.4, z, w + 1, .7, 18, ORO); o.caja(x, -6, z, w - 1.4, .6, 15.6, MADERA2, { mat: M.tabla }); for (const s of [-1, 1]) for (const q of [-1, 1]) o.cil(x + s * (w / 2 - 1.4), -5.6, z + q * 7.2, .8, 1.8, NOCHE, { n: 6 }); }
  o.caja(CORTE + 2.6, -5.4, z + 5, 4, 5, 5, BLANCO); o.caja(CORTE + 2.6, -2.6, z + 7.6, 3, 1.6, .3, LUZ, { luz: 1, fase: -1 }); o.caja(CORTE + 2.6, -.4, z + 5, 4.6, .6, 5.6, ROJO);
}

// ═══ LAS CASITAS VICTORIANAS ════════════════════════════════════════════════
/** Cuatro en fila, de la casi acabada a la que solo tiene cimientos: la obra se lee de izquierda a derecha. */
function victorianas(o: Obra) {
  const W = 8.8, z0 = 6.4, z1 = 17, P = 11.5, zc = (z0 + z1) / 2, d = z1 - z0, TR = '#fff6ea';
  const casa = (x: number, c: string, c2: string, tej: string, n: number) => {              // n: 3 acabada · 2 sin pintar arriba · 1 armazón · 0 cimientos
    o.caja(x, -4, zc, W - .2, 7, d, '#a5a2cc', { mat: M.piedra }); const y = 3, w = W - .5, y2 = y + 2 * P;
    for (let k = 0; k < 4; k++) o.caja(x + 2.3, 0, z1 + 3.4 - k * .9, 3.4, .75 * (k + 1), .9, '#d5d2ee');
    if (n >= 2) {
      const alto = n === 3 ? c : '#d8a86a', ma = n === 3 ? 0 : M.tabla;
      o.caja(x, y, zc, w, P, d - .4, c, { mat: M.tabla }); o.caja(x, y + P, zc, w, P, d - .4, alto, { mat: M.tabla }); for (const h of [y + P - .5, y2 - .7]) { o.caja(x, h, zc + .3, w + .6, 1, d, TR); for (let k = 0; k < 6; k++) o.caja(x - 3.6 + k * 1.45, h - .7, z1 + .2, .6, .8, .5, c2); }
      // mirador de tres caras, en las dos plantas
      for (const k of [0, 1]) { const b = y + k * P + .6, cc = k ? alto : c; o.cara([[x - 3.9, b, z1 - .1], [x - 2.9, b, z1 + 2], [x - 2.9, b + 9.6, z1 + 2], [x - 3.9, b + 9.6, z1 - .1]], cc, { mat: ma }); o.cara([[x - 2.9, b, z1 + 2], [x + .1, b, z1 + 2], [x + .1, b + 9.6, z1 + 2], [x - 2.9, b + 9.6, z1 + 2]], cc, { mat: ma }); o.cara([[x + .1, b, z1 + 2], [x + 1.1, b, z1 - .1], [x + 1.1, b + 9.6, z1 - .1], [x + .1, b + 9.6, z1 + 2]], cc, { mat: ma });
        o.caja(x - 1.4, b + 2.4, z1 + 2.1, 2.3, 5.4, .3, '#7fa6e8', { luz: 1, fase: k ? -1 : .4 }); o.caja(x - 1.4, b + 5, z1 + 2.3, 2.3, .4, .3, TR); o.caja(x - 1.4, b + 1.7, z1 + 2.3, 3.4, .7, .5, TR); o.caja(x - 1.4, b + 7.8, z1 + 2.3, 3.4, .8, .5, c2); o.caja(x - 1.4, b + 9.4, z1 + 1, 5.6, .8, 2.8, TR); o.caja(x - 1.4, b - .7, z1 + 1, 5, .8, 2.4, c2); }
      o.caja(x + 2.6, y, z1 + .1, 2.8, 8.6, .4, c2); o.caja(x + 2.6, y + .3, z1 + .4, 2, 7.2, .3, '#5a3a6a'); o.caja(x + 2.6, y + 5.2, z1 + .6, 1.4, 1.7, .2, LUZ, { luz: 1, fase: -1 }); o.caja(x + 2.6, y + 8.4, z1 + .8, 3.6, .7, 1.8, TR); for (const s of [-1.5, 1.5]) o.caja(x + 2.6 + s, y - .4, z1 + 1.4, .4, 9, .4, TR); o.arco(x + 2.7, y + P + 2.4, z1 + .12, 2, 5.6, '#7fa6e8', { luz: 1, fase: -1 });
      if (n === 3) { o.tejado(x, y2 + .3, zc + .4, w + 1, 9, d + 1.4, tej, { hastial: c }); for (let k = 0; k < 4; k++) o.caja(x, y2 + 1 + k * 1.5, z1 + .75, 5.8 - k * 1.6, .7, .3, k % 2 ? TR : c2); for (const s of [-1, 1]) o.barra([x + s * 4.9, y2 + .2, z1 + 1.3], [x, y2 + 9.6, z1 + 1.3], .8, TR); o.arco(x, y2 + 1, z1 + 1.12, 1.9, 3.6, LUZ, { luz: 1, fase: -1 }); o.barra([x, y2 + 9, z1 + 1.2], [x, y2 + 12.6, z1 + 1.2], .5, c2); o.caja(x + 2.6, y2 + 3, z0 + 3, 1.8, 8, 1.8, '#c47f6c', { mat: M.ladrillo }); }
      else for (let k = 0; k < 4; k++) { const z = z0 + .6 + k * 3.3; for (const s of [-1, 1]) o.barra([x + s * 4.4, y2, z], [x, y2 + 9, z], .6, MADERA); o.barra([x - 2.4, y2 + 4, z], [x + 2.4, y2 + 4, z], .5, MADERA2); if (k < 3) { for (const s of [-1, 1]) o.barra([x + s * 2.2, y2 + 4.6, z], [x + s * 2.2, y2 + 4.6, z + 3.3], .4, MADERA2); o.barra([x, y2 + 9, z], [x, y2 + 9, z + 3.3], .6, MADERA); } }
    } else if (n === 1) {
      o.caja(x, y, zc, w, .6, d - .4, MADERA, { mat: M.tabla }); for (let k = 0; k < 2; k++) { const b = y + k * P, h = k ? P * .8 : P; for (let i = 0; i < 5; i++) for (const z of [z0 + .6, z1 - .5]) o.barra([x - 3.9 + i * 1.95, b, z], [x - 3.9 + i * 1.95, b + h - (k ? (i * 7 % 3) * 1.6 : 0), z], .6, i % 2 ? MADERA : '#dbab6e'); for (let i = 1; i < 4; i++) for (const s of [-3.9, 3.9]) o.barra([x + s, b, z0 + i * 2.6], [x + s, b + h, z0 + i * 2.6], .6, MADERA); o.barra([x - 3.9, b, z1 - .5], [x + .1, b + P, z1 - .5], .5, MADERA2); if (!k) for (const z of [z0 + .6, zc, z1 - .5]) o.caja(x, b + P - .4, z, w, .8, .8, '#dbab6e'); }
      o.caja(x - 2, y + P + .4, zc - 1, 4, .5, d - 2, MADERA, { mat: M.tabla }); bombilla(o)(x, y + P - .4, zc);
    } else { o.caja(x, y, zc, w - 1.4, .3, d - 2, '#6c68a0', { mat: M.losa }); for (let i = 0; i < 4; i++) for (const z of [z0 + .8, z1 - .8]) o.barra([x - 3.6 + i * 2.4, y, z], [x - 3.6 + i * 2.4, y + 3 + (i % 2), z], .35, '#d0764a'); for (let k = 0; k < 3; k++) o.caja(x - .6, y + .3 + k * .9, zc, 6.4, .8, 3 - k * .7, k % 2 ? '#dbab6e' : MADERA, { mat: M.tabla }); }
    // andamio propio por delante, bajo para no tapar la fachada
    if (n === 2) for (const h of [P + 2, P * 2 + 3]) { o.caja(x, h, z1 + 4, W - .4, .5, 2.4, MADERA, { mat: M.tabla }); o.barra([x - 4.2, h + 3.6, z1 + 5.1], [x + 4.2, h + 3.6, z1 + 5.1], .4, ORO); } if (n === 2) for (const s of [-4.1, 4.1]) for (const q of [2.9, 5.1]) o.barra([x + s, 0, z1 + q], [x + s, P * 2 + 7, z1 + q], .55, TUBO); if (n === 2) { o.barra([x - 4.1, 1, z1 + 5.1], [x + 4.1, P + 1.6, z1 + 5.1], .4, LILA); o.cil(x + 2.4, P + 2.5, z1 + 4, .9, 1.5, c, { n: 6 }); }
  };
  casa(72.6, '#ff9db5', '#a8436e', '#6a6ab8', 3); casa(81.4, '#8fe3c4', '#2f8d7c', '#5a62b0', 3); casa(90.2, '#ffe08a', '#d08a2a', '#6a6ab8', 2); casa(99, '#9ecbff', '#4668c8', '#5a62b0', 1);
}

// ═══ ACOPIO, GRÚA Y PARCELAS ════════════════════════════════════════════════
function base(o: Obra) {
  o.caja(GX, 0, GZ, 15, 2.4, 15, HORMIGON, { mat: M.losa }); o.caja(GX, 2.4, GZ, 10, 1, 10, '#8f8dbd'); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) o.caja(GX + a * 5.6, 2.4, GZ + b * 5.6, 3.4, 4, 3.4, '#8385b4', { mat: M.losa });
  celosia(o, [GX, 3, GZ], [GX, GY, GZ], 6, 6.1, 1, ORO); for (let k = 0; k < 6; k++) { const y = 18 + k * 16; o.caja(GX, y, GZ, 8, .5, 8, LILA2, { mat: M.chapa }); if (k % 2) o.bola(GX + 3.6, y - 1.2, GZ + 3.6, .9, LUZ, { n: 5, luz: -1 }); } for (const s of [-.8, .8]) o.barra([GX + s, 3, GZ + 2], [GX + s, GY, GZ + 2], .35, TUBO);
}
function acopio(o: Obra) {
  // hormigonera (el bombo gira aparte), arena, sacos y carretilla
  o.en(HX, 0, HZ, 0, () => { o.caja(0, 0, 0, 7, 1.4, 5, NOCHE); for (const s of [-1, 1]) { o.barra([s * 4.6, 1, 0], [s * 4.4, 8.4, 2], 1, AZUL); o.girado(s * 3.4, 1.8, -2, 0, 0, Math.PI / 2, () => o.cil(0, -.5, 0, 1.9, 1, '#2c2d5c', { n: 8 })); } o.caja(1, 1.4, -3.6, 4, 4.6, 3, AZUL, { mat: M.chapa }); });
  o.en(-1, 0, 20, .4, () => { o.caja(0, 2.4, 0, 5, 2.2, 3.8, AZUL); o.caja(0, 4.2, 0, 4.2, .8, 3, '#e8d6b0'); o.girado(-3.6, 1.5, .5, Math.PI / 2, 0, 0, () => o.cil(0, -1, 0, 1.5, 1, '#2c2d5c', { n: 8 })); for (const s of [-1.4, 1.4]) { o.barra([-3.4, 2, s * .4], [6, 4.2, s], .5, MADERA); o.caja(2, 0, s, .5, 2.6, .5, NOCHE); } });
  o.cil(94, 0, 0, 5, 5, '#e8d6b0', { n: 9, r2: .8 }); o.barra([92, 1, 3], [95, 9, -1], .5, MADERA); for (let k = 0; k < 7; k++) o.caja(85 + (k % 3) * 3.4, Math.floor(k / 3) * 1.7, -6 + (k % 2) * .4, 3.2, 1.7, 4.4, k % 2 ? '#e3e2f6' : '#cfcdec');
  // vigas y ladrillos
  for (let j = 0; j < 3; j++) for (let k = 0; k < 4 - j; k++) { const y = 1 + j * 2.4, z = -21.4 + k * 2.8 + j * 1.4; for (const e of [0, 1.7]) o.caja(95, y + e, z, 24, .5, 2.2, j % 2 ? '#8f9cf0' : AZUL); o.caja(95, y + .5, z, 24, 1.2, .6, '#4c5ab8'); } for (const x of [86, 95, 104]) o.caja(x, 0, -17.4, 1.4, 1, 12, MADERA2);
  farol(o, 67.4, 0, 21.4, 9); farol(o, 104.4, 0, 20, 9); farol(o, EX0 - 4, 0, 20.6, 9);
}
/** Solares marcados con estacas y cordel: aún no se sabe qué irá ahí. */
function parcelas(o: Obra) {
  for (const [x, z, w, d] of [[86, -32, 16, 11], [62, 60, 34, 17], [-58, 60, 34, 17]] as [number, number, number, number][]) {
    const e: [number, number][] = [[-1, 1], [1, 1], [1, -1], [-1, -1]]; o.caja(x, 0, z, w - 3, .35, d - 3, '#8a86c0', { mat: M.losa });
    e.forEach(([a, b], i) => { const [c, f] = e[(i + 1) % 4], A: P3 = [x + a * w / 2, 3.4, z + b * d / 2], C: P3 = [x + c * w / 2, 3.4, z + f * d / 2]; o.caja(A[0], 0, A[2], 1, 4.8, 1, MADERA); o.caja(A[0], 4.8, A[2], 1.2, .7, 1.2, ORO, { luz: -.4 }); o.barra(A, C, .35, BLANCO); for (let k = 1; k < 5; k++) { const t = k / 5; o.caja(mezcla(A[0], C[0], t), 2.2, mezcla(A[2], C[2], t), .9, 1.4, .3, k % 2 ? BLANCO : ORO); } });
    o.caja(x, .35, z, .6, 4.4, .6, MADERA2); o.caja(x, 3.4, z + .4, 5, 2.6, .4, BLANCO, { luz: 1.1 });
  }
}

// ═══ EL SENDERO Y LA CIMA ═══════════════════════════════════════════════════
/** Zigzag de tablas pegado a la ladera sur. Para cada ángulo busca a qué distancia de la cima el monte tiene la altura que toca. */
function sendero(o: Obra) {
  const G = Math.PI / 180, tramos: [number, number, number, number][] = [[12, -46, 0, 21], [-46, 34, 21, 41], [34, -40, 41, 59], [-40, 38, 59, 76], [38, -36, 76, 91], [-36, 20, 91, CIMA.y - 2]], fs: P3[] = [];
  const radio = (a: number, y: number) => { let r = 0; for (let q = 4; q < 88; q += .75) if (suelo(CIMA.x + Math.sin(a) * q, CIMA.z + Math.cos(a) * q) >= y - 1.2) r = q; else if (q > r + 14) break; return Math.max(6, r); };
  let ant: { x: number; y: number; z: number } | null = null, n = 0, desde = 9;
  for (const [a0, a1, y0, y1] of tramos) {
    // radios suavizados: el terreno va a saltos y el camino no
    const m = 60, rs = Array.from({ length: m + 1 }, (_, i) => radio(mezcla(a0, a1, i / m) * G, Math.max(.5, mezcla(y0, y1, i / m)))), su = rs.map((_, i) => { let s = 0, c = 0; for (let k = -4; k <= 4; k++) if (rs[i + k] !== undefined) { s += rs[i + k]; c++; } return s / c + 1.6; });
    let largo = 0, prox = 0; const pts = su.map((r, i) => { const a = mezcla(a0, a1, i / m) * G; return { x: CIMA.x + Math.sin(a) * r, z: CIMA.z + Math.cos(a) * r, y: mezcla(y0, y1, i / m), a }; });
    pts.forEach((p, i) => { if (i) largo += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z); if (largo < prox) return; prox += 3; const rx = Math.sin(p.a), rz = Math.cos(p.a), rot = Math.atan2(-rz, rx), g = suelo(p.x, p.z), ex = p.x + rx * 3, ez = p.z + rz * 3, y = Math.max(p.y, .4);
      o.caja(p.x, y, p.z, 7, .9, 2.7, n % 3 ? MADERA : '#d8a86a', { mat: M.tabla, rot });
      if (n % 2 === 0) { const ge = suelo(ex, ez); if (y - ge > 1 && y - ge < 9) o.barra([ex, ge - 1, ez], [ex, y, ez], .8, MADERA2); if (y - ge > 5) o.barra([p.x - rx * 3, Math.min(g, y) - 5, p.z - rz * 3], [ex, y, ez], .8, MADERA2); o.caja(ex, y, ez, .6, 4, .6, MADERA2); if (ant) o.barra([ant.x, ant.y + 3.8, ant.z], [ex, y + 3.8, ez], .35, '#efe3c4'); ant = { x: ex, y, z: ez }; }
      if (++desde >= 6) { desde = 0; farol(o, p.x + rx * 3.6, y, p.z + rz * 3.6, 7); fs.push([p.x + rx * 3.6, y + 6, p.z + rz * 3.6]); } n++; });
  }
  return fs;
}
function cima(o: Obra) {
  const { x, z, y } = CIMA; o.cil(x, y - 16, z, 14, 17, '#8385b4', { n: 12, r2: 11, mat: M.piedra }); o.cil(x, y + 1, z, 11.6, 1, '#c9cbf0', { n: 12, mat: M.losa }); o.cil(x, y + 2, z, 7, 1.4, '#a9abda', { n: 10, mat: M.losa }); o.cil(x, y + 3.4, z, 4.6, 1.6, '#c9cbf0', { n: 10 }); o.cil(x, y + 5, z, 2.8, 5, '#8f90c4', { n: 8, r2: 2.2 }); o.cil(x, y + 10, z, 2.4, 2.4, ORO, { n: 8, r2: 4, luz: 1.4 });
  anillo(o, x, y + 1.3, z, 11.9, .5, ORO, 16, { luz: -.6 });
  for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283 + .22, h = [15, 19, 14, 11, 7, 12, 17][k]; o.girado(x + Math.cos(a) * 9.8, y + 1.6, z + Math.sin(a) * 9.8, Math.sin(a) * -.1, -a, Math.cos(a) * .1, () => { o.caja(0, 0, 0, 2.2, h, 3.4, '#9b9dd0', { mat: M.piedra, luz: 1.15 }); o.caja(-1.2, h * .3, 0, .3, h * .45, .7, LUZ, { luz: -.9 }); o.caja(1.2, h * .3, 0, .3, h * .45, .7, LUZ, { luz: -.9 }); }); }
}
