// BABY VC: un cohete a medio montar, una plaza con guirnaldas de bombillas y el escenario del Founders Day.
// Guiños: la torre de servicio tiene diez niveles numerados, uno por semana del bootcamp, y al cohete le falta la punta.
import * as THREE from 'three';
import { M, Obra, type Op } from '../motor/obra';
import { GLSL_COMUN, U, matHalo, matMundo } from '../motor/materiales';
import { geoFigurante, ponerGente } from '../mundo/gente';
import { azar } from '../mundo/mapa';
import type { IslaHecha } from './tipos';

type P3 = [number, number, number];
const ROSA = '#ff3fa4', ROSA2 = '#d42a86', CIAN = '#35d6f5', ORO = '#ffd23f', BLANCO = '#f6f2fb', NOCHE = '#1b1f4a', ACERO = '#8f96c4', ACERO2 = '#5d6398', CALIDA = '#ffc766', HORMIGON = '#c3bfd2';
const CX = 70, CZ = -34, PLA = 9;          // eje del cohete y altura de la plataforma
const EX = -55;                            // eje del escenario
const GORDO = 1.27,                          // cuánto engorda el cohete
  TX = 97, TZ = -36, NIVEL = 11.4;     // torre de servicio
const GX = 13, GZ = -8;                    // plaza de las bombillas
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
/** Cable en catenaria; cada ciertos tramos cuelga una bombilla. */
function colgante(o: Obra, a: P3, b: P3, caida: number, n: number, g: number, c: string, bombilla?: (x: number, y: number, z: number, i: number) => void) {
  const p = (i: number): P3 => { const t = i / n; return [mezcla(a[0], b[0], t), mezcla(a[1], b[1], t) - caida * 4 * t * (1 - t), mezcla(a[2], b[2], t)]; };
  for (let i = 0; i < n; i++) { o.barra(p(i), p(i + 1), g, c); if (bombilla && i) bombilla(...p(i), i); }
}
interface Fila { h: number; r: number; r2?: number; c: string | ((i: number) => string); luz?: number; hueco?: (i: number) => boolean; mat?: number }
/** Fuste hueco por filas: chapa por fuera y por dentro, con huecos que dejan ver el interior. Devuelve la altura final. */
function fuste(o: Obra, x: number, y: number, z: number, n: number, filas: Fila[], dentro = '#6a5f9a') {
  const p = (i: number, r: number, yy: number): P3 => [x + Math.cos(i / n * Math.PI * 2) * r, yy, z + Math.sin(i / n * Math.PI * 2) * r];
  for (const f of filas) {
    const r2 = f.r2 ?? f.r, e = y + f.h, k = { luz: f.luz, mat: f.mat, fase: -1 };
    for (let i = 0; i < n; i++) {
      if (f.hueco?.(i)) continue; const c = typeof f.c === 'string' ? f.c : f.c(i);
      o.cara(r2 < .05 ? [p(i + 1, f.r, y), p(i, f.r, y), [x, e, z]] : [p(i + 1, f.r, y), p(i, f.r, y), p(i, r2, e), p(i + 1, r2, e)], c, k);
      if (f.hueco) o.cara([p(i, f.r - .5, y), p(i + 1, f.r - .5, y), p(i + 1, r2 - .5, e), p(i, r2 - .5, e)], dentro, { luz: 1.35 });
    }
    y = e;
  }
  return y;
}
const anillo = (o: Obra, x: number, y: number, z: number, r: number, h: number, c: string, n = 20, op: Op = {}) => { for (let i = 0; i < n; i++) { const p = (k: number, q: number, yy: number): P3 => [x + Math.cos(k / n * Math.PI * 2) * q, yy, z + Math.sin(k / n * Math.PI * 2) * q]; o.cara([p(i + 1, r, y), p(i, r, y), p(i, r, y + h), p(i + 1, r, y + h)], c, op); o.cara([p(i, r, y + h), p(i, r - 1.2, y + h), p(i + 1, r - 1.2, y + h), p(i + 1, r, y + h)], c, op); } };
/** Barandilla a lo largo de una línea quebrada. */
function baranda(o: Obra, ps: P3[], c: string, h = 4.6, paso = 5) {
  for (let i = 0; i + 1 < ps.length; i++) { const [a, b] = [ps[i], ps[i + 1]], l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(l / paso));
    o.barra([a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], .5, c); o.barra([a[0], a[1] + h * .5, a[2]], [b[0], b[1] + h * .5, b[2]], .35, c);
    for (let k = 0; k <= n; k++) { const x = mezcla(a[0], b[0], k / n), z = mezcla(a[2], b[2], k / n); o.caja(x, mezcla(a[1], b[1], k / n), z, .5, h, .5, c); } }
}
/** Ensancha en planta, alrededor de un eje, todo lo dibujado desde el vértice i0: el cohete se dibuja con radio 9 y engorda después. */
function ensancha(o: Obra, i0: number, x: number, z: number, k: number) { for (let i = i0; i < o.pos.length; i += 3) { o.pos[i] = x + (o.pos[i] - x) * k; o.pos[i + 2] = z + (o.pos[i + 2] - z) * k; } }
function tecnico(o: Obra, x: number, y: number, z: number, rot = 0, casco = ORO, mono = '#ff8a3d') {
  ponerGente(o, { x, y, z, rot, ropa: mono, pantalon: '#2f3568' });
  o.en(x, y, z, rot, () => { o.caja(0, 11, 0, 4.4, 1, 4.6, casco); o.caja(0, 12, -.2, 3.4, 1, 3.4, casco); o.caja(0, 6, 0, 4, .7, 2.7, '#fff6c2'); });
}

// ─── Luces que se mueven ─────────────────────────────────────────────────────
const SUMA = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } as const;
/** Haz de foco: cono de luz suave que se suma a lo que hay detrás. */
const matHaz = () => new THREE.ShaderMaterial({
  ...SUMA, side: THREE.DoubleSide, uniforms: { uNoche: U.uNoche, uT: U.uT, uF: { value: 1 } },
  vertexShader: `varying vec3 vC,vN,vV;varying float vL;void main(){vL=-position.y;vC=vec3(1.);
#ifdef USE_INSTANCING_COLOR
vC=instanceColor;
#endif
mat4 m=modelViewMatrix;
#ifdef USE_INSTANCING
m=m*instanceMatrix;
#endif
vec4 p=m*vec4(position,1.);vN=normalize(mat3(m)*vec3(normal.x,0.,normal.z));vV=normalize(-p.xyz);gl_Position=projectionMatrix*p;}`,
  fragmentShader: `varying vec3 vC,vN,vV;varying float vL;uniform float uNoche,uF;${GLSL_COMUN}
void main(){float f=pow(abs(dot(normalize(vN),vV)),1.6);float a=f*pow(max(0.,1.-vL),1.25)*(.1+.9*uNoche)*uF;a=floor(a*9.+bayer(gl_FragCoord.xy))/9.;gl_FragColor=vec4(vC*a*.42,0.);}`,
});
const geoHaz = () => { const n = 14, p: number[] = [], q: number[] = [], f = (i: number, r: number, y: number) => { const a = i / n * Math.PI * 2; p.push(Math.cos(a) * r, y, Math.sin(a) * r); q.push(Math.cos(a), 0, Math.sin(a)); }; for (let i = 0; i < n; i++) { f(i, .05, 0); f(i + 1, .05, 0); f(i + 1, 1, -1); f(i, .05, 0); f(i + 1, 1, -1); f(i, 1, -1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); return g; };
/** Resplandores cuya fuerza cambia: color por punto, se escribe en cada fotograma. */
function destellos(l: [number, number, number, number, string][]) {
  const g = new THREE.BufferGeometry(), c = l.map(q => new THREE.Color(q[4])); g.setAttribute('position', new THREE.Float32BufferAttribute(l.flatMap(q => [q[0], q[1], q[2]]), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(l.flatMap(() => [0, 0, 0]), 3)); g.setAttribute('tam', new THREE.Float32BufferAttribute(l.map(q => q[3]), 1));
  const p = new THREE.Points(g, matHalo), a = g.getAttribute('color') as THREE.BufferAttribute; p.renderOrder = 5;
  return { malla: p, pon: (i: number, f: number) => { a.setXYZ(i, c[i].r * f, c[i].g * f, c[i].b * f); a.needsUpdate = true; } };
}
/** Pantalla de LED: barras, ondas, crecimiento y anillos, por turnos y a cuadros gordos. */
const matLed = (w: number, h: number) => new THREE.ShaderMaterial({
  uniforms: { uT: U.uT, uNoche: U.uNoche, res: { value: new THREE.Vector2(w, h) } },
  vertexShader: `varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec2 vU;uniform float uT,uNoche;uniform vec2 res;${GLSL_COMUN}
const vec3 R=vec3(1.,.05,.37),C=vec3(.036,.68,.92),O=vec3(1.,.62,.05),N=vec3(.022,.012,.09);
void main(){vec2 p=floor(vU*res),u=(p+.5)/res;float t=floor(uT*10.)/10.,e=mod(t,24.);vec3 c=N+vec3(.05,0.,.09)*u.y;
 if(e<8.){float k=floor(p.x/3.),v=.12+.72*pow(ruido(vec2(k*.55,t*2.1)),1.3)*(.55+.45*sin(k*.8+t*3.));if(mod(p.x,3.)<2.&&u.y<v)c=mix(R,O,smoothstep(.1,.75,u.y));if(mod(p.x,3.)<2.&&abs(u.y-v-.05)<.022)c=vec3(1.);}
 else if(e<15.){for(int i=0;i<4;i++){float f=float(i),y=.5+(.12+.07*f)*sin(u.x*(6.+f*1.7)+t*(2.2-f*.35)+f*1.4);float d=abs(u.y-y);if(d<.035)c=i<2?R*(1.+.4*f):C;else if(d<.085)c+=(i<2?R:C)*.16;}}
 else if(e<20.){float g=(e-15.)/3.5;float k=floor(p.x/5.),v=.08+.8*pow(k/(res.x/5.),2.6);if(mod(p.x,5.)<4.&&u.y<v*min(1.,g*1.4-k*.03))c=mix(C,R,u.x);vec2 q=(u-vec2(.07+.86*min(1.,g),.13+.8*pow(min(1.,g),2.6)))*res;if(abs(q.x)<2.&&abs(q.y)<2.)c=O*1.3;}
 else{vec2 q=(p-res*.5);float d=abs(q.x)+abs(q.y)*1.2;float s=mod(floor(d/3.)-floor(t*7.),6.);c=s<1.?R:s<2.?mix(R,O,.6):s<3.?C*.8:N;}
 vec2 f=fract(vU*res);if(f.x<.16||f.y<.16)c*=.72;
 gl_FragColor=vec4(c*(.8+.35*uNoche),.35+.4*uNoche);}`,
});

export function construir(): IslaHecha {
  const o = new Obra(), halos: IslaHecha['halos'] = [], sueltos: THREE.Object3D[] = [], anima: ((t: number, dt: number, noche: number) => void)[] = [];
  const suelta = (f: (q: Obra) => void, x = 0, y = 0, z = 0) => { const q = new Obra(); f(q); const m = new THREE.Mesh(q.geometria(), matMundo); m.position.set(x, y, z); sueltos.push(m); return m; };
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), eu = new THREE.Euler(), ABAJO = new THREE.Vector3(0, -1, 0);
  const lote = (g: THREE.BufferGeometry, m: THREE.Material, n: number) => { const im = new THREE.InstancedMesh(g, m, n); im.frustumCulled = false; sueltos.push(im); return im; };

  cohete(o); torre(o); instalaciones(o); plaza(o, halos); escenario(o);
  // rótulo bajo, al sur del paseo
  o.caja(52, 0, 58, 42, 1.4, 5, NOCHE, { mat: M.losa }); o.texto('BABY VC', 52, 1.4, 58, 1.3, ROSA, { luz: -.75, grosor: 1.6 });
  for (const x of [34, 70]) o.caja(x, 0, 61, 1.6, 2, 1.6, '#fff2cf', { luz: 1, fase: -1 });

  // fellows en el césped, con sus portátiles, alrededor de una manta
  for (const [x, z, c1, c2] of [[-46, 62, ROSA, '#ffd6ea'], [-88, 55, CIAN, '#dff8ff'], [92, 57, ORO, '#fff3c9']] as [number, number, string, string][]) {
    for (let i = 0; i < 5; i++) o.caja(x - 8 + i * 4, 0, z, 4, .4, 13, i % 2 ? c2 : c1, { mat: M.moqueta });
    for (let i = 0; i < 4; i++) { const a = .5 + i * 1.57, px = x + Math.cos(a) * 6.4, pz = z + Math.sin(a) * 4.4, ro = -a - Math.PI / 2; ponerGente(o, { x: px, y: -3, z: pz, rot: ro, ropa: i % 3 ? BLANCO : c1, sentado: true }); if (i % 2) o.en(px, 1.2, pz, ro, () => { o.caja(0, 0, 3.6, 3.4, .4, 2.4, '#c7ccdf'); o.girado(0, .3, 4.8, .3, 0, 0, () => { o.caja(0, 0, 0, 3.4, 2.4, .3, '#c7ccdf'); o.caja(0, .2, -.2, 3, 2, .2, '#8fe4ff', { luz: 1.7 }); }); }); }
    o.cil(x, .4, z, 1.6, .5, '#fff', { n: 8 }); o.bola(x, 1.3, z, .9, '#ff5a6f', { n: 5 });
  }

  // ─── el cohete: lo que se mueve ───
  // la punta, colgada de la grúa
  const punta = suelta(q => {
        fuste(q, 0, -46, 0, 20, [{ h: 1.4, r: 9.2, c: ORO, luz: 1.1 }, { h: 6, r: 9, r2: 8.7, c: BLANCO, luz: 1.12 }, { h: 2.4, r: 8.7, r2: 8.4, c: ROSA, luz: 1.12 }, { h: 6, r: 8.4, r2: 6.9, c: BLANCO, luz: 1.1 }, { h: 5, r: 6.9, r2: 4.9, c: ROSA, luz: 1.1 }, { h: 4, r: 4.9, r2: 2.6, c: ROSA2, luz: 1.1 }, { h: 3.4, r: 2.6, r2: .9, c: ROSA2, luz: 1.1 }]);
    q.cil(0, -46.2, 0, 8.4, .4, '#37305f', { n: 16 }); q.caja(0, -18, 0, .8, 4, .8, ORO, { luz: -.3 });
    for (const a of [-.75, 0, .75]) q.en(Math.sin(a) * 8.7, -41.4, Math.cos(a) * 8.7, a, () => { q.girado(0, 0, 0, Math.PI / 2, 0, 0, () => { q.cil(0, -.4, 0, 2.1, 1, ORO, { n: 8 }); q.cil(0, .2, 0, 1.4, .7, '#7fe9ff', { n: 8, luz: -.35 }); }); });
    ensancha(q, 0, 0, 0, GORDO);
    q.caja(0, -11, 0, 22, 1.4, 1.4, ORO, { mat: M.chapa });
    for (const s of [-1, 1]) { q.barra([s * 10.4, -11, 0], [s * 11, -39, 0], .4, '#2b2550'); q.barra([s * 10.4, -10, 0], [0, -4, 0], .4, '#2b2550'); q.caja(s * 11.4, -40, 0, 1.4, 2, 2, ORO); }
    q.caja(0, -5, 0, 2.6, 3, 2.6, ORO); q.barra([-.6, -3, 0], [-.6, 0, 0], .4, '#2b2550'); q.barra([.6, -3, 0], [.6, 0, 0], .4, '#2b2550');
  }, CX, 137, CZ);
  anima.push(t => { punta.rotation.set(Math.sin(t * .7) * .012, Math.sin(t * .31) * .3, Math.sin(t * .9 + 1) * .016); punta.position.y = 137 + Math.sin(t * .4) * .8; });
  // el ascensor de la torre
  const cabina = suelta(q => { q.caja(0, 0, 0, 5, 8, 5, ROSA, { mat: M.chapa }); q.caja(0, 2, 2.6, 3.6, 4, .4, '#fff0c4', { luz: 1, fase: -1 }); q.caja(0, 8, 0, 5.6, .8, 5.6, NOCHE); }, TX, 0, TZ);
  anima.push(t => { const k = frac(t / 26) * 2, u = k < 1 ? k : 2 - k; cabina.position.y = PLA + 1 + 96 * u * u * (3 - 2 * u); });
  // antena parabólica
  const plato = suelta(q => { q.girado(0, 0, 0, .9, 0, 0, () => { q.cil(0, 0, 0, 1.2, 1.4, ACERO2, { n: 8, r2: 5.6 }); q.cil(0, 1.45, 0, 5, .2, '#dfe2f8', { n: 10 }); q.barra([0, 1.5, 0], [0, 6, 0], .5, ACERO); q.caja(0, 5.6, 0, 1.2, 1.2, 1.2, ROSA, { luz: -.6 }); }); }, 128, 24, -40);
  anima.push(t => { plato.rotation.y = Math.sin(t * .23) * 1.1 - .3; });
  // luces rojas de aviso
  const rojos: P3[] = [[TX, 145, TZ], [54, 134.5, CZ], [116, 134.5, TZ], [TX + 6.4, 66, TZ + 6.4], [41, 49, -64], [134, 25, -30]];
  const pilotos = suelta(q => rojos.forEach(p => q.caja(p[0], p[1], p[2], 2.2, 2.2, 2.2, '#ff2b3d', { luz: -1 }))), dR = destellos(rojos.map(p => [p[0], p[1] + 1, p[2], 15, '#ff2b3d'])); sueltos.push(dR.malla);
  anima.push(t => { const on = frac(t * .55) < .5; pilotos.visible = on; rojos.forEach((_, i) => dR.pon(i, on ? 1 : 0)); });
  // vapor: del foso, de las válvulas del cohete y del depósito esférico
  const boca: [number, number, number, number, number, number, number, number, number][] = [   // x y z · vx vy vz · vida · tamaño · bocanadas
    [CX, 3, -9, 0, 1.2, 3.6, 6, 4.4, 14], [CX - 4, 4, -20, -.4, 2.2, 2.2, 5, 3.4, 8], [CX + 12, 57, CZ + 5, 1, -1.4, 3, 3, 1.8, 7], [CX - 11.6, 88, CZ + 2, -3.4, 1.2, 1.4, 3.6, 1.8, 8], [28, 27, -50, .8, 4, .4, 4, 2.2, 8], [47, 13, -44, -1, 2.6, 2, 3, 1.5, 6]];
  const humo = (() => { const q = new Obra(); q.bola(0, 0, 0, 1, '#fbf4ff', { n: 7, luz: 1.12 }); return lote(q.geometria(), matMundo, boca.reduce((a, b) => a + b[8], 0)); })();
  anima.push(t => { let i = 0; for (const b of boca) for (let k = 0; k < b[8]; k++, i++) { const p = frac(t / b[6] + k / b[8]), d = p * b[6], s = b[7] * Math.pow(Math.sin(Math.PI * Math.min(1, p * .92 + .08)), .7) * (.5 + p * .8), g = azar(k, i); m4.makeScale(s, s * .85, s).setPosition(b[0] + b[3] * d + (g - .5) * 6 * p, b[1] + b[4] * d * (.5 + p * .6), b[2] + b[5] * d + (azar(i, k) - .5) * 5 * p); humo.setMatrixAt(i, m4); } humo.instanceMatrix.needsUpdate = true; });
  // proyectores que bañan el cohete
  const PROY: [P3, P3][] = [[[39, 34, -6], [68, 50, CZ]], [[130, 38, -12], [76, 62, CZ]], [[41, 44, -64], [68, 88, CZ]], [[116, 44, -62], [74, 100, CZ]]];
  const hz = lote(geoHaz(), matHaz(), PROY.length); hz.renderOrder = 6;
  PROY.forEach(([a, b], i) => { v1.set(...a); v2.set(...b).sub(v1); const l = v2.length(); q4.setFromUnitVectors(ABAJO, v2.normalize()); hz.setMatrixAt(i, m4.compose(v1, q4, v3.set(15, l * 1.25, 15))); hz.setColorAt(i, new THREE.Color(i % 2 ? '#ffd9f0' : '#e9f0ff')); });
  halos.push([39, 34, -6, 24, '#fff0d8'], [130, 38, -12, 24, '#fff0d8'], [CX, 7, -16, 40, '#ff7a3f']);

  // ─── el escenario: lo que se mueve ───
  const led = new THREE.Mesh(new THREE.PlaneGeometry(46, 26), matLed(69, 39)); led.position.set(EX, 24, -52.4); sueltos.push(led);
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(5, 30), matLed(9, 45)); l.position.set(EX + s * 26.6, 23, -51.6); sueltos.push(l); }
  // cabezas móviles: carcasa y haz se mueven juntos
  const COL = [ROSA, '#5fe3ff', '#ffd98a', '#c06bff'], cabezas: [number, number, number, number, number][] = [];   // x y z · color · tipo (0 cuelga, 1 suelo)
  for (let i = 0; i < 8; i++) cabezas.push([EX - 28 + i * 8, 51.4, -29, i % 4, 0]);
  for (let i = 0; i < 6; i++) cabezas.push([EX - 27.5 + i * 11, 9.4, -49, (i + 1) % 2, 1]);
  const hc = (() => { const q = new Obra(); q.cil(0, -2.4, 0, 1.6, 3, '#20244f', { n: 8, r2: 1.2 }); q.cil(0, -2.7, 0, 1.3, .4, '#ffffff', { n: 8, luz: -.9 }); return lote(q.geometria(), matMundo, cabezas.length); })();
  const mh = matHaz(), hb = lote(geoHaz(), mh, cabezas.length); hb.renderOrder = 6; cabezas.forEach((c, i) => { hb.setColorAt(i, new THREE.Color(COL[c[3]])); hc.setColorAt(i, new THREE.Color(COL[c[3]]).lerp(new THREE.Color('#fff'), .45)); });
  anima.push(t => {
    const b = Math.floor(t / 12) % 2; mh.uniforms.uF.value = .85 + .25 * Math.sin(t * 6.2) * b;
    cabezas.forEach((c, i) => {
      const s = i - 3.5; if (c[4]) v2.set(Math.sin(t * .8 + i * 1.05) * .55, 1, .28 + Math.cos(t * .6 + i) * .2); else v2.set(Math.sin(t * .9 + s * .55) * .7, -1, .75 + Math.sin(t * .7 + i * .9) * .55);
      q4.setFromUnitVectors(ABAJO, v2.normalize()); v1.set(c[0], c[1], c[2]); hc.setMatrixAt(i, m4.compose(v1, q4, v3.set(1, 1, 1))); const l = c[4] ? 92 : 66; hb.setMatrixAt(i, m4.compose(v1, q4, v3.set(c[4] ? 7 : 8, l, c[4] ? 7 : 8)));
    }); hc.instanceMatrix.needsUpdate = hb.instanceMatrix.needsUpdate = true;
  });
  // cañón de seguimiento sobre la ponente
  const mc = matHaz(), cañon = new THREE.Mesh(geoHaz(), mc); mc.uniforms.uF.value = .5; cañon.renderOrder = 6; sueltos.push(cañon);
  // la ponente anda por la pasarela
  const ponente = suelta(q => { ponerGente(q, { x: 0, y: 0, z: 0, ropa: BLANCO, pelo: '#5a2f1c', pantalon: '#23284f' }); q.caja(0, 5.4, 1.35, 1.6, 1.6, .3, ROSA, { luz: 1.3 }); q.barra([2.6, 8, 0], [5, 11.6, .8], 1.1, BLANCO); q.caja(5.2, 11.4, .9, 1.2, 1.2, 1.2, '#e8b98a'); q.barra([-2.6, 7, .4], [-1.2, 8.6, 2.4], 1, BLANCO); q.caja(-.9, 8, 2.6, .8, 2, .8, '#14121f'); }, EX, 7, -14);
  anima.push(t => { const z = -19 + 7.5 * Math.sin(t * .35), x = EX + Math.sin(t * .5) * 2.4; ponente.position.set(x, 7 + Math.abs(Math.sin(t * 3.4)) * .5, z); ponente.rotation.y = Math.sin(t * .6) * .6; v1.set(EX, 51, -29); v2.set(x, 9, z).sub(v1); const l = v2.length(); cañon.position.copy(v1); cañon.quaternion.setFromUnitVectors(ABAJO, v2.normalize()); cañon.scale.set(5.4, l * 1.6, 5.4); });
  // el público, casi todos de blanco
  const PELO = ['#2a1a12', '#7a4a22', '#c9a24a', '#14121f'], clases: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 4; k++) clases.push(geoFigurante(BLANCO, [PELO[0], PELO[1], BLANCO, ROSA][k], k > 0));
  clases.push(geoFigurante(ROSA, PELO[0], true), geoFigurante('#23284f', PELO[1]));
  { const q = new Obra(); ponerGente(q, { x: 0, y: 0, z: 0, ropa: BLANCO, pelo: PELO[3] }); q.barra([2.4, 7.6, 0], [2.8, 12.4, 1], 1, BLANCO); q.caja(2.9, 12.2, 1.2, 1.6, 2.6, .6, '#bdf3ff', { luz: -.8 }); clases.push(q.geometria()); }
  const gente: { x: number; z: number; c: number; f: number; m: number; r: number }[] = [];
  for (let j = 0; j < 9; j++) for (let i = 0; i < 16; i++) { const x = EX - 36.5 + i * 4.86 + (azar(i, j * 3) - .5) * 2, z = -20 + j * 4.55 + (azar(j, i * 5) - .5) * 1.6, d = Math.abs(x - EX); if ((z < -1 && d < 10) || (z > 6 && d < 9) || azar(i * 13 + 3, j * 17) < .42) continue; const a = azar(i * 7, j * 11); gente.push({ x, z: Math.min(17.4, z), c: a < .74 ? Math.floor(a / .185) : a < .82 ? 4 : a < .9 ? 5 : 6, f: azar(i, j) * 6.28, m: azar(i * 3, j) < .42 ? 1 : 0, r: Math.PI + Math.atan2(x - EX, 30) * .5 + (azar(j, i) - .5) * .4 }); }
  clases.forEach((g, c) => { const l = gente.filter(p => p.c === c), im = lote(g, matMundo, l.length); anima.push(t => { l.forEach((p, i) => { const s = t * 4.6 + p.f * .5 + p.x * .05; m4.compose(v1.set(p.x, p.m ? Math.pow(Math.max(0, Math.sin(s)), .8) * 2.6 : 0, p.z), q4.setFromEuler(eu.set(0, p.r, Math.sin(t * 2.3 + p.x * .09 + p.f * .15) * (p.m ? .03 : .09))), v2.set(1, .94 + azar(i, c) * .14, 1)); im.setMatrixAt(i, m4); }); im.instanceMatrix.needsUpdate = true; }); });
  // confeti
  const conf = (() => { const q = new Obra(); q.cara([[-.7, 0, -.5], [.7, 0, -.5], [.7, 0, .5], [-.7, 0, .5]], '#ffffff', { luz: 1.3 }, true); return lote(q.geometria(), matMundo, 150); })(), CC = [ROSA, CIAN, ORO, '#ffffff', '#ff9fd0'].map(c => new THREE.Color(c));
  for (let i = 0; i < 150; i++) conf.setColorAt(i, CC[i % 5]);
  anima.push(t => { for (let i = 0; i < 150; i++) { const p = frac(t / (9 + azar(i, 1) * 5) + azar(i, 2)); m4.compose(v1.set(EX - 38 + azar(i, 3) * 76 + Math.sin(t * 1.3 + i) * 2.5, 58 * (1 - p) + 1, -24 + azar(i, 4) * 42 + Math.cos(t + i) * 2), q4.setFromEuler(eu.set(t * 2.4 + i, i, t * 1.7 + i * 2)), v2.setScalar(Math.min(1, (1 - p) * 8))); conf.setMatrixAt(i, m4); } conf.instanceMatrix.needsUpdate = true; });
  halos.push([EX - 20, 62, -27, 30, '#b02a74'], [EX + 20, 62, -27, 30, '#b02a74'], [EX, 24, -50, 54, '#6a2070'], [EX, 7, -5, 20, ROSA]);

  // banderines de la plaza y globos de la entrada
  const globos = suelta(q => { ([[0, 0, 0, ROSA], [2.6, 2.4, 1, BLANCO], [-2.4, 2, -.6, CIAN], [.4, 4.6, 0, ORO]] as [number, number, number, string][]).forEach(([x, y, z, c]) => { q.bola(x, y + 14, z, 2, c, { n: 7, ey: 1.15 }); q.barra([x, y + 12, z], [0, 0, 0], .25, '#eef2ff'); }); }, GX + 23, 5, GZ + 17);
  anima.push(t => { globos.rotation.set(Math.sin(t * .8) * .08, 0, Math.sin(t * .6) * .1); });

  return {
    obra: o,
    zonas: [[74, -34, 66, 50], [CX, 0, 22, 26], [TX + 12, 3, 48, 18], [27, -50, 28, 30], [123, -35, 26, 26], [39, -6, 8, 8], [130, -12, 8, 8], [41, -64, 8, 8], [116, -62, 8, 8], [GX, GZ, 54, 52], [EX, -44, 84, 36], [EX, -4, 82, 46], [EX, -62, 50, 10], [52, 58, 46, 10], [-46, 62, 24, 18], [-88, 55, 24, 18], [92, 57, 24, 18], [0, 35, 260, 26]],
    caminos: [
      { p: [[0, 100], [0, 36]], w: 13, c: '#f4d9e6' }, { p: [[-118, 34], [-40, 35], [40, 35], [122, 32]], w: 17, c: '#f4d9e6' },
      { p: [[GX, 34], [GX, 14]], w: 11, c: '#f4d9e6' }, { p: [[-80, 0], [-30, 0]], w: 40, c: '#b9a3c9' }, { p: [[-86, -34], [-24, -34]], w: 14, c: '#b9a3c9' },
      { p: [[52, 4], [122, 6]], w: 24, c: '#b7b3c8' }, { p: [[112, 6], [112, -56]], w: 16, c: '#b7b3c8' }, { p: [[42, 2], [38, -64]], w: 10, c: '#b7b3c8' },
    ],
    farolas: [[-96, 45], [-28, 46], [28, 46], [94, 44], [-12, 72], [12, 72]],
    halos, arboles: [['cerezo', -112, 6, 1.2], ['cerezo', -108, -18, 1.1], ['cerezo', -108, 44, 1], ['cerezo', -68, 64, .9], ['cerezo', 4, -56, 1.2], ['cerezo', -8, -46, 1], ['roble', 6, -74, 1.3], ['roble', -14, -72, 1.1], ['cerezo', 124, 40, 1.1], ['cerezo', 84, -74, 1.1], ['pino', 60, -76, 1.2], ['pino', 40, -80, 1]],
    siembra: { tipos: ['cerezo', 'arbusto', 'arbusto', 'roca'], n: 20 },
    focos: [
      { o: [CX, 150, CZ], pie: [CX - 14, 30], vista: 205, giro: .12, caida: .3 },
      { o: [GX, 38, GZ], pie: [GX, 28], vista: 100, giro: -.12, caida: .48 },
      { o: [EX, 72, -30], pie: [EX + 4, 30], vista: 135, giro: .1, caida: .38 },
    ],
    sueltos, animar: (t, dt, noche) => { for (const f of anima) f(t, dt, noche); },
    paseos: [[[-110, 34], [-20, 36]], [[20, 38], [116, 33]], [[-60, 30], [60, 31]], [[0, 78], [0, 42]]],
  };
}

// ═══ EL COHETE ══════════════════════════════════════════════════════════════
function cohete(o: Obra) {
  const y0 = CZ + 23, HO = { mat: M.losa };
  // plataforma de hormigón partida por el foso de llama
  o.caja(52.5, 0, CZ, 21, PLA, 46, HORMIGON, HO); o.caja(91.5, 0, CZ, 29, PLA, 46, HORMIGON, HO); o.caja(CX, 0, -50.5, 14, PLA, 13, HORMIGON, HO);
  o.caja(52.5, PLA, CZ, 19, .5, 44, '#d9d5e6', HO); o.caja(91.5, PLA, CZ, 27, .5, 44, '#d9d5e6', HO);
  o.caja(CX, 0, -21, 14, .7, 46, '#3a3354');
  for (let i = 0; i < 7; i++) o.caja(CX, .7, -43.6 + i * 1.8, 13.8, 6.6 - i, 1.8, i % 2 ? '#4a3f63' : '#3f3557');       // deflector
  for (const s of [-1, 1]) {                                                                                          // paredes tiznadas y brasas
    o.caja(CX + s * 6.9, .7, -27, .5, PLA - 1.6, 32, '#4b4160', { mat: M.ladrillo }); o.caja(CX + s * 8, 0, 0, 2, 5, 22, HORMIGON, HO); o.caja(CX + s * 8, 5, 0, 2.6, .8, 22, '#8c88a6');
    for (let k = 0; k < 9; k++) o.caja(CX + s * 8.2, PLA + .5, -55 + k * 5, 2, .4, 2.6, k % 2 ? ORO : '#28264a'); o.caja(CX + s * 6.5, 1.6, -26, .4, .7, 28, '#ff7a3f', { luz: -.5 }); o.caja(CX + s * 6.8, 1.4, 0, .3, .6, 21, '#ff7a3f', { luz: -.35 });
  }
  for (let k = 0; k < 6; k++) o.caja(CX, .75, 9 - k * 3.4, 12, .5, 1, '#6b6288');
  o.caja(44.5, PLA + .5, CZ, 3, .35, 43, ORO); o.caja(103.6, PLA + .5, CZ, 3, .35, 43, ORO);
  for (let k = 0; k < 11; k++) { o.caja(44.5, PLA + .8, -54 + k * 4, 3.1, .15, 1.8, '#28264a'); o.caja(103.6, PLA + .8, -54 + k * 4, 3.1, .15, 1.8, '#28264a'); }
  // escaleras y rampa al sur; luces de borde
  for (let k = 0; k < 6; k++) { o.caja(50, 0, y0 + 9 - k * 1.6, 10, 1.5 * (k + 1), 1.6, '#b2aec6', { mat: M.piedra }); }
  baranda(o, [[44.6, 0, y0 + 9.6], [44.6, PLA, y0]], ORO, 4.4, 5); baranda(o, [[55.4, 0, y0 + 9.6], [55.4, PLA, y0]], ORO, 4.4, 5);
  o.cara([[84, .2, y0 + 15], [98, .2, y0 + 15], [98, PLA + .3, y0], [84, PLA + .3, y0]], '#a9a5c0', HO); o.cara([[98, .2, y0 + 15], [98, 0, y0], [98, PLA + .3, y0]], '#9490ae'); o.cara([[84, .2, y0 + 15], [84, PLA + .3, y0], [84, 0, y0]], '#9490ae');
  baranda(o, [[57, PLA, y0 - .6], [62, PLA, y0 - .6]], ORO); baranda(o, [[79, PLA, y0 - .6], [83, PLA, y0 - .6]], ORO); baranda(o, [[99, PLA, y0 - .6], [105, PLA, y0 - .6], [105, PLA, -56]], ORO); baranda(o, [[43, PLA, y0 - .6], [43, PLA, -56]], ORO);
  for (let k = 0; k < 6; k++) { const x = [46, 58, 61, 80, 82, 102][k]; o.caja(x, 5.4, y0 + .2, 1.4, 1.4, .6, k % 2 ? CIAN : ROSA, { luz: -.8 }); }
  o.caja(52.5, 1.6, y0 + .15, 1, 1, .3, NOCHE); for (const x of [44, 60, 79.6, 82.6, 100, 104]) o.caja(x, 0, y0 + .4, 1.6, PLA, .8, '#a6a2bc');
  // mesa de lanzamiento
  for (const s of [-1, 1]) { o.caja(CX + s * 9, PLA + .5, CZ, 5, 4, 26, ACERO2, { mat: M.chapa }); o.caja(CX, PLA + .5, CZ + s * 11, 14, 4, 4, ACERO2, { mat: M.chapa }); o.caja(CX + s * 9, PLA + 4.5, CZ, 5.6, .6, 26.6, ACERO); o.caja(CX, PLA + 4.5, CZ + s * 11, 13, .6, 4.6, ACERO); for (const r of [-1, 1]) { o.barra([CX + s * 11, PLA + 4, CZ + r * 9], [CX + s * 8, PLA + 12, CZ + r * 5], 1.4, ORO); o.caja(CX + s * 11, PLA + 5, CZ + r * 9, 3, 3, 3, ROSA2, { mat: M.chapa }); } }

  const i0 = o.pos.length;
  // toberas
  const tob = (x: number, y: number, z: number, e: number) => { o.cil(x, y, z, 3.1 * e, 4.6 * e, '#4c4668', { n: 10, r2: 1.5 * e, mat: M.chapa }); anillo(o, x, y, z, 3.4 * e, .7 * e, ORO, 10); o.cil(x, y - .1, z, 2.6 * e, .3, '#ff8a4a', { n: 10, luz: -.6 }); o.cil(x, y + 4.6 * e, z, 1.7 * e, 1.6 * e, ACERO, { n: 8 }); };
  tob(CX, 9.6, CZ, 1.05); for (let k = 0; k < 4; k++) tob(CX + Math.cos(k * 1.571 + .785) * 5.4, 10, CZ + Math.sin(k * 1.571 + .785) * 5.4, .85);

  // primer cuerpo: chapa blanca, franjas rosas y un panel abierto al suroeste. 20 lados; el 5 mira al sur
  const lu = (y: number) => 1.46 - .3 * Math.min(1, y / 90), panel = (i: number) => i >= 5 && i <= 7, chapa = (i: number) => i % 5 === 2 ? '#e7e0f1' : BLANCO;
  fuste(o, CX, 14.6, CZ, 20, [
    { h: 3, r: 10, r2: 9.4, c: '#3a3364' }, { h: 3.4, r: 9.4, r2: 9, c: ROSA, luz: lu(20) }, { h: 7, r: 9, c: chapa, luz: lu(24) }, { h: .8, r: 9.1, c: '#bdb6d2', luz: lu(28) }]);
  fuste(o, CX, 28.8, CZ, 20, [{ h: 10, r: 9, c: chapa, luz: lu(34), hueco: panel }, { h: .8, r: 9.05, c: '#bdb6d2', hueco: panel }, { h: 10, r: 9, c: chapa, luz: lu(44), hueco: panel }], '#7b6bb0');
  fuste(o, CX, 49.6, CZ, 20, [{ h: .8, r: 9.1, c: '#bdb6d2' }, { h: 2.6, r: 9, c: ROSA, luz: lu(52) }, { h: 1.6, r: 9, c: BLANCO, luz: lu(54) }, { h: 1.4, r: 9, c: CIAN, luz: lu(56) }, { h: 1.6, r: 9, c: BLANCO, luz: lu(57) }, { h: 3, r: 9.3, c: '#2f2958' }, { h: .8, r: 9.6, c: ORO, luz: 1.2 }]);
  // interior del panel: depósito, cuadernas, tuberías y luces de trabajo
  o.cil(CX, 29, CZ, 5.6, 8, '#ffb02e', { n: 12, luz: 1.4 }); o.bola(CX, 37, CZ, 5.6, '#ffc55a', { n: 12, media: true, ey: .55, luz: 1.4 }); o.cil(CX, 41.6, CZ, 5.2, 8, '#57dcf0', { n: 12, luz: 1.35 }); anillo(o, CX, 33, CZ, 5.9, .8, '#8c5a12', 12); anillo(o, CX, 45, CZ, 5.5, .8, '#1a7f98', 12);
  for (let i = 5; i <= 8; i++) { const a = i / 20 * Math.PI * 2, x = CX + Math.cos(a) * 8.7, z = CZ + Math.sin(a) * 8.7; o.barra([x, 28.8, z], [x, 49.6, z], .8, i === 5 || i === 8 ? ROSA : '#d8d2ea'); if (i < 8) { const b = (i + 1) / 20 * Math.PI * 2; for (const y of [28.8, 34, 39.2, 44.4, 49.4]) o.barra([x, y, z], [CX + Math.cos(b) * 8.7, y, CZ + Math.sin(b) * 8.7], .6, i % 4 && y > 29 && y < 49 ? '#b9b2d4' : ROSA); } }
  for (const [a, c] of [[1.7, '#ff5a6f'], [1.95, '#eef2ff'], [2.2, ORO]] as [number, string][]) { const x = CX + Math.cos(a) * 6.8, z = CZ + Math.sin(a) * 6.8; o.barra([x, 29, z], [x, 49, z], .9, c, { luz: 1.3 }); o.caja(x, 38.6, z, 1.6, 1.6, 1.6, '#3a3364'); }
  o.caja(CX - 3, 48.4, CZ + 7.4, 1.4, 1, 1, '#fff1c0', { luz: -1 }); o.caja(CX - 5.6, 29.2, CZ + 5.6, 1.4, 1, 1, '#fff1c0', { luz: -1 });
  // BABY VC en vertical
  const ang = 1.2; o.en(CX + Math.cos(ang) * 9.05, 0, CZ + Math.sin(ang) * 9.05, Math.PI / 2 - ang, () => [...'BABYVC'].forEach((l, i) => o.texto(l, 0, 44.6 - i * 4.6 - (i > 3 ? 1.2 : 0), 0, .8, ROSA, { luz: 1.5, grosor: .7 })));
  // aletas a 45°
  for (let k = 0; k < 4; k++) o.en(CX, 0, CZ, k * Math.PI / 2 + Math.PI / 4, () => { const p: [number, number][] = [[8.8, 15], [17, 11], [18, 13], [17.4, 22], [8.8, 38]], g = .7; for (const s of [1, -1]) { const q = p.map(([r, y]) => [r, y, s * g] as P3); o.cara(s > 0 ? q : q.reverse(), ROSA, { luz: 1.22 }); } p.forEach((a, i) => { const b = p[(i + 1) % 5]; o.cara([[a[0], a[1], g], [a[0], a[1], -g], [b[0], b[1], -g], [b[0], b[1], g]], i === 2 || i === 1 ? ORO : ROSA2); }); o.barra([9, 34, 0], [16.6, 21.6, 0], 1.7, BLANCO, { luz: 1.2 }); });
  // conductos exteriores
  for (const a of [.35, .55]) o.barra([CX + Math.cos(a) * 9.5, 16, CZ + Math.sin(a) * 9.5], [CX + Math.cos(a) * 9.5, 60, CZ + Math.sin(a) * 9.5], .9, '#cfc8e2');
  // propulsor lateral puesto al oeste; al este, los herrajes esperan al otro
  propulsor(o, CX - 13.6, 11, CZ); for (const y of [22, 50]) { o.caja(CX - 9.6, y, CZ, 2, 1.6, 4, ORO); o.caja(CX + 10, y, CZ, 3, 1.6, 4, ORO); o.caja(CX + 11.6, y - 1, CZ, .8, 3.6, 5, ACERO2); }
  // segundo cuerpo: la mitad sin chapa, con las cuadernas a la vista
  const pelado = (i: number) => i >= 4 && i <= 12;
  fuste(o, CX, 62.4, CZ, 20, [{ h: 3.4, r: 9, c: BLANCO, luz: lu(64) }, { h: 1.2, r: 9.05, c: ROSA, luz: lu(66) }]);
  fuste(o, CX, 67, CZ, 20, [{ h: 8, r: 9, c: chapa, luz: lu(70), hueco: pelado }, { h: 8, r: 9, c: i => i === 13 || i === 3 ? '#e7e0f1' : BLANCO, luz: lu(78), hueco: i => i >= 3 && i <= 13 }], '#8a78c0');
  fuste(o, CX, 83, CZ, 20, [{ h: 1.6, r: 9.2, c: ROSA, luz: lu(84) }, { h: 1.8, r: 9, c: '#3a3364', luz: 1.1 }]);
  o.cil(CX, 86.4, CZ, 8.9, .5, '#4c447c', { n: 20 }); anillo(o, CX, 86.8, CZ, 7.6, 1.4, ORO, 16, { luz: 1.2 }); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; o.caja(CX + Math.cos(a) * 7.8, 87.4, CZ + Math.sin(a) * 7.8, .8, 2.4, .8, '#eef2ff'); } o.cil(CX, 86.9, CZ, 3.4, 3, '#58508c', { n: 8 }); o.caja(CX - 3, 86.9, CZ + 4, 2, 2, 2, CIAN, { luz: -.5 }); o.caja(CX + 3.4, 86.9, CZ + 4, 2, 1.4, 2, ROSA, { luz: -.5 });
  for (let i = 3; i <= 14; i++) { const p = (k: number, y: number): P3 => [CX + Math.cos(k / 20 * Math.PI * 2) * 8.8, y, CZ + Math.sin(k / 20 * Math.PI * 2) * 8.8]; o.barra(p(i, 67), p(i, 83), .7, ROSA, { luz: 1.2 }); if (i < 14) for (const y of [71, 75, 79]) o.barra(p(i, y), p(i + 1, y), .6, '#e4dcf4', { luz: 1.15 }); }
  o.bola(CX, 73.5, CZ, 6.2, '#ffc93c', { n: 12, luz: 1.45, ey: .95 }); anillo(o, CX, 73, CZ, 6.7, 1, '#b7791f', 14); o.cil(CX, 79.4, CZ, 4, 3.4, '#ff7ec0', { n: 10, luz: 1.4 }); for (const a of [1.2, 2, 2.8]) o.barra([CX + Math.cos(a) * 6.6, 67, CZ + Math.sin(a) * 6.6], [CX + Math.cos(a) * 5, 82, CZ + Math.sin(a) * 5], .7, a === 2 ? CIAN : '#eef2ff', { luz: 1.3 });
  o.caja(CX - 6, 82, CZ + 5.4, 1.4, .9, 1, '#fff1c0', { luz: -1 }); o.caja(CX + 1, 82, CZ + 7.6, 1.4, .9, 1, '#fff1c0', { luz: -1 });

  // plataformas de trabajo colgadas alrededor (por el oeste y el norte, para no tapar)
  for (const [y, i0, i1] of [[64.6, 6, 15], [83.6, 8, 16]] as [number, number, number][]) for (let i = i0; i < i1; i++) {
    const p = (k: number, r: number, yy: number): P3 => [CX + Math.cos(k / 20 * Math.PI * 2) * r, yy, CZ + Math.sin(k / 20 * Math.PI * 2) * r], re = 14.4;
    o.cara([p(i + 1, 9.6, y + .6), p(i + 1, re, y + .6), p(i, re, y + .6), p(i, 9.6, y + .6)], i % 2 ? '#a7a0cc' : '#978fc0', { mat: M.chapa }); o.cara([p(i, 9.6, y), p(i, re, y), p(i + 1, re, y), p(i + 1, 9.6, y)], '#5a5288'); o.cara([p(i + 1, re, y), p(i, re, y), p(i, re, y + .6), p(i + 1, re, y + .6)], ORO);
    for (const h of [2.4, 4.6]) o.barra(p(i, re - .3, y + h), p(i + 1, re - .3, y + h), .4, ORO); o.barra(p(i, re - .3, y + .6), p(i, re - .3, y + 5), .5, ORO); o.barra(p(i, 9.4, y - 4), p(i, re - 1, y), .5, ACERO2);
  }
  ensancha(o, i0, CX, CZ, GORDO);
  tecnico(o, CX - 15, 65.2, CZ + 6, 2.2); tecnico(o, CX - 15.6, 84.2, CZ + 1, 1.7, BLANCO, '#4aa8ff');
  // la chapa del panel, apoyada en su caballete
  o.en(49, PLA + .5, -22, .5, () => o.girado(0, 0, 0, -.35, 0, 0, () => { o.caja(0, 0, 0, 9, 13, .8, BLANCO, { luz: 1.15 }); o.caja(0, 5, .2, 9.1, 2, .8, ROSA); o.caja(0, .8, .6, 7.6, .5, .3, '#bdb6d2'); o.caja(0, 11.4, .6, 7.6, .5, .3, '#bdb6d2'); }));
  tecnico(o, 56, PLA + .5, -17, -2.2); tecnico(o, 98, PLA + .5, -15, -2.4, BLANCO, '#4aa8ff'); tecnico(o, 102.6, PLA + .5, -17, -1.9);
}
/** Propulsor lateral de pie; y = suelo de su tobera. */
function propulsor(o: Obra, x: number, y: number, z: number) {
  o.cil(x, y, z, 2.8, 3.6, '#4c4668', { n: 10, r2: 1.6, mat: M.chapa });
  fuste(o, x, y + 3.6, z, 12, [{ h: 2, r: 4.6, c: '#3a3364' }, { h: 9, r: 4.4, c: BLANCO, luz: 1.28 }, { h: 3, r: 4.4, c: ROSA, luz: 1.25 }, { h: 16, r: 4.4, c: i => i % 4 === 1 ? '#e7e0f1' : BLANCO, luz: 1.2 }, { h: 3, r: 4.4, c: ROSA, luz: 1.18 }, { h: 6, r: 4.4, c: BLANCO, luz: 1.18 }, { h: 1, r: 4.6, c: ORO, luz: 1.2 }, { h: 5, r: 4.4, r2: 3, c: ROSA, luz: 1.18 }, { h: 4, r: 3, r2: 1, c: ROSA2, luz: 1.15 }, { h: 1.4, r: 1, r2: 0, c: ROSA2 }]);
}

// ═══ LA TORRE DE SERVICIO ═══════════════════════════════════════════════════
function torre(o: Obra) {
  const L = 6, y0 = PLA + .5, c = ACERO, c2 = ACERO2, H = NIVEL * 10; const esq: [number, number][] = [[-L, L], [L, L], [L, -L], [-L, -L]];
  for (const [a, b] of esq) { o.caja(TX + a, y0, TZ + b, 1.5, H + 2, 1.5, c); o.caja(TX + a, y0, TZ + b, 3, 1.4, 3, '#6b6790'); }
  for (let k = 0; k < 10; k++) {
    const y = y0 + k * NIVEL, e = y + NIVEL;
    for (let i = 0; i < 4; i++) { const [a, b] = esq[i], [d, f] = esq[(i + 1) % 4]; o.barra([TX + a, e, TZ + b], [TX + d, e, TZ + f], 1.1, c); if (i !== 0) { o.barra([TX + a, y, TZ + b], [TX + d, e, TZ + f], .6, c2); o.barra([TX + d, y, TZ + f], [TX + a, e, TZ + b], .6, c2); } }
    // forjado de rejilla con hueco de ascensor, barandilla y tramo de escalera por el este
    o.caja(TX, e - .5, TZ - 4.6, 12, .5, 3.2, '#7a80b2', { mat: M.chapa }); o.caja(TX, e - .5, TZ + 4.6, 12, .5, 3.2, '#7a80b2', { mat: M.chapa });
    o.caja(TX + 9, e - .5, TZ, 5.6, .5, 12, '#7a80b2', { mat: M.chapa }); o.barra([TX + 11.6, e + 4, TZ - 6], [TX + 11.6, e + 4, TZ + 6], .45, ORO); for (const s of [-6, 0, 6]) o.caja(TX + 11.6, e, TZ + s, .45, 4, .45, ORO);
    const s = k % 2 ? 1 : -1; for (const q of [-1.3, 1.3]) o.barra([TX + 9 + q, y, TZ + s * 5.4], [TX + 9 + q, e, TZ - s * 5.4], .5, ORO); for (let j = 1; j < 6; j++) o.caja(TX + 9, y + j * NIVEL / 6, TZ + s * (5.4 - 10.8 * j / 6), 2.6, .4, 1.3, '#dcd9f0');
    o.barra([TX - 6, e + 4, TZ + 6.2], [TX + 6, e + 4, TZ + 6.2], .45, ORO); o.barra([TX - 6, e + 2, TZ + 6.2], [TX + 6, e + 2, TZ + 6.2], .35, ORO);
    // semana 1 … semana 10
    o.caja(TX, y + 2.6, TZ + 6.6, 7.4, 6.4, .6, k % 2 ? '#2a2560' : '#332c70'); o.texto(String(k + 1), TX, y + 3.6, TZ + 7.1, .9, k < 9 ? ROSA : ORO, { luz: -.6, grosor: .5 });
    o.caja(TX - 5, e - 1.6, TZ + 5.4, 1.2, 1, 1.2, '#fff0c4', { luz: -.7 }); if (k % 2) o.caja(TX + 10.6, e - 1.4, TZ - 5, 1, .9, 1, '#fff0c4', { luz: -.6 });
  }
  for (const s of [-1, 1]) o.barra([TX + s * 2.8, y0, TZ - 2.8], [TX + s * 2.8, y0 + H, TZ - 2.8], .5, ROSA2);
  // brazos: carga, acceso con sala blanca y trabajo
  for (const [y, tipo] of [[38, 0], [57.5, 1], [80, 0]] as [number, number][]) {
    celosia(o, [TX - 6, y, TZ + 1.4], [CX + 11.8, y, TZ + 1.4], 3.6, 3.2, .6, tipo ? ORO : ROSA);
    o.caja((TX + CX + 6) / 2, y + 2, TZ + 1.4, 9.4, .4, 4.4, '#b7b1d8', { mat: M.chapa });
    if (tipo) { o.caja(86, y + 2.4, TZ + 1.4, 8, .6, 6.4, '#d9d5ea'); o.caja(86, y + 11, TZ + 1.4, 8.6, .8, 7, BLANCO); o.caja(86, y + 3, TZ - 1.8, 8, 8, .5, BLANCO); for (const x of [82.2, 89.8]) o.caja(x, y + 3, TZ + 4.4, .6, 8, .6, BLANCO); o.caja(86, y + 10, TZ + 1.4, 5, .6, 1, '#fff7da', { luz: -1 }); o.caja(86, y + 3, TZ + 4.6, 7.4, 2.4, .4, ROSA, { mat: M.chapa }); o.cristal.caja(86, y + 5.4, TZ + 4.6, 7.4, 5.4, .2, '#9fe8ff'); tecnico(o, 85.4, y + 3, TZ + 1.2, -1.2, BLANCO, BLANCO); }
    else { for (let k = 0; k < 3; k++) colgante(o, [TX - 6, y - 1 + k * .4, TZ + 3 + k * 1.1], [CX + 11, y - 2, TZ + 3 + k * 1.1], 4.4 + k, 8, .8, [CIAN, '#2b2550', ORO][k]); o.caja(CX + 12.2, y - 3, TZ + 3.6, 1.6, 4, 5, ORO, { mat: M.chapa }); baranda(o, [[TX - 6, y + 2, TZ + 3.6], [CX + 12, y + 2, TZ + 3.6]], ORO, 3.8, 4); }
  }
  tecnico(o, 87, 82.3, TZ + 1.4, -1.6, ORO, '#4aa8ff'); tecnico(o, TX - 2, y0 + NIVEL * 3, TZ + 4.4, .2); tecnico(o, TX + 9, y0 + NIVEL * 6, TZ + 3, .4, BLANCO);
  // grúa de cabeza: pluma hacia el cohete, contrapeso al este
  const yt = y0 + H + 1.5; o.caja(TX, yt, TZ, 14, 1, 14, '#6b72a8', { mat: M.chapa }); baranda(o, [[TX - 7, yt + 1, TZ + 7], [TX + 7, yt + 1, TZ + 7], [TX + 7, yt + 1, TZ - 7]], ORO);
  celosia(o, [TX, yt + 1, TZ], [TX, 144, TZ], 5, 5, .8, ROSA); o.caja(TX, 144, TZ, 3, .8, 3, ROSA2);
  celosia(o, [TX - 2.5, 135.6, CZ], [53, 135.6, CZ], 4, 4, .75, ROSA); celosia(o, [TX + 2.5, 135.6, TZ], [115, 135.6, TZ], 4, 4, .75, ROSA);
  o.barra([TX, 144, TZ], [60, 137.6, CZ], .5, '#eef2ff'); o.barra([TX, 144, TZ], [78, 137.6, CZ], .5, '#eef2ff'); o.barra([TX, 144, TZ], [113, 137.6, TZ], .5, '#eef2ff'); o.caja(110, 126.6, TZ, 7, 7, 6, '#6b6790', { mat: M.losa }); o.caja(110, 129, TZ, 7.2, 1.6, 6.2, ORO);
  o.caja(CX, 137.2, CZ, 5, 1.6, 5.4, NOCHE); o.caja(TX - 5, 126, TZ + 4.4, 5, 6.4, 5, BLANCO); o.caja(TX - 5, 128, TZ + 7, 4, 3.4, .3, '#7fe9ff', { luz: 1, fase: -1 }); o.caja(TX - 5, 132.4, TZ + 4.4, 5.6, .7, 5.6, ROSA);
}

// ═══ DEPÓSITOS, CONTROL Y EL PROPULSOR QUE FALTA ════════════════════════════
function instalaciones(o: Obra) {
  // esfera de oxígeno líquido
  const ex = 28, ez = -50; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; o.barra([ex + Math.cos(a) * 9.4, 0, ez + Math.sin(a) * 9.4], [ex + Math.cos(a) * 9, 15, ez + Math.sin(a) * 9], 1.2, ACERO); const b = (k + 1) / 8 * 6.283; o.barra([ex + Math.cos(a) * 9.4, 1, ez + Math.sin(a) * 9.4], [ex + Math.cos(b) * 9.1, 11, ez + Math.sin(b) * 9.1], .5, ACERO2); }
  o.caja(ex, 0, ez, 25, .8, 25, HORMIGON, { mat: M.losa }); o.bola(ex, 16, ez, 9.8, BLANCO, { n: 14, luz: 1.12 }); anillo(o, ex, 15.2, ez, 10.2, 1.7, ROSA, 18); o.cil(ex, 25.4, ez, 2.2, 1.4, ACERO, { n: 8 }); baranda(o, [[ex - 2, 25.6, ez + 2], [ex + 2, 25.6, ez + 2]], ORO, 3, 2);
  for (let k = 0; k < 9; k++) o.caja(ex + 11.4 - k * .2, 1 + k * 2.7, ez + 6 - k * .6, 3, .4, 1.6, ORO); o.barra([ex + 13, 1, ez + 6.4], [ex + 3, 26, ez + 1.4], .5, ORO); o.texto('10', ex, 9.4, ez + 9.2, .01, ROSA);
  // botellas verticales y tuberías hasta la plataforma
  for (let k = 0; k < 3; k++) { const x = 19 + k * 6.6, z = -36; o.cil(x, 0, z, 2.9, 1, HORMIGON, { n: 8 }); o.cil(x, 1, z, 2.6, 15, k === 1 ? '#7fe3f3' : BLANCO, { n: 10, luz: 1.08 }); o.bola(x, 16, z, 2.6, k === 1 ? '#a6eef8' : '#fff', { n: 10, media: true, ey: .7 }); anillo(o, x, 11, z, 2.8, 1.2, ROSA, 10); o.barra([x, 17, z], [x, 19.4, z], .5, ACERO); }
  for (let k = 0; k < 3; k++) { const z = -44 - k * 2.2, y = 4 + k * .2; o.barra([ex + 8, y, z], [44, y, z], 1.3, ['#f7f3ff', ROSA, CIAN][k]); for (const x of [38, 41]) o.caja(x, y - .5, z, .8, 2.3, 2, ACERO2); o.barra([44, y, z], [44, PLA + 3, z], 1.3, ['#f7f3ff', ROSA, CIAN][k]); o.barra([44, PLA + 3, z], [58, PLA + 3, z], 1.3, ['#f7f3ff', ROSA, CIAN][k]); }
  for (const x of [38.6, 42]) { o.caja(x, 0, -46, .9, 4, 6, ACERO2); } o.cil(47, PLA + .5, -44, 1.8, 3, '#ff5a6f', { n: 8 }); o.caja(47, PLA + 3.5, -44, 3.4, .5, .7, ORO); o.caja(47, PLA + 3.5, -44, .7, .5, 3.4, ORO);
  colgante(o, [58, PLA + 3, -44], [CX - 8, 20, CZ - 5], -1.6, 8, 1.4, '#2b2550'); colgante(o, [58, PLA + 3, -46], [CX - 6, 24, CZ - 7], -1.6, 8, 1.2, CIAN);
  // torres de focos
  for (const [x, z, r, h] of [[39, -6, 2.25, 30], [130, -12, -1.9, 34], [41, -64, .85, 40], [116, -62, -.95, 40]] as [number, number, number, number][]) { o.caja(x, 0, z, 6, 1.4, 6, HORMIGON); celosia(o, [x, 1, z], [x, h, z], 2.6, 4.4, .6, ACERO); o.en(x, h, z, r, () => { o.caja(0, 0, 0, 13, 8, 1, NOCHE); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { o.caja(-4.6 + i * 3.1, .8 + j * 3.7, .9, 2.6, 2.8, .9, '#fff8e2', { luz: -1 }); } o.caja(0, -1, -.4, 15, 1, 4, ACERO2, { mat: M.chapa }); }); }
  // sala de control: fachada abierta, consolas y gente
  const bx = 122, bz = -35, w = 20, d = 16; o.caja(bx, 0, bz, w + 2, 1, d + 2, '#a9a5c0', { mat: M.losa }); o.caja(bx, 1, bz - d / 2 + .5, w, 15, 1, '#3b3676'); o.caja(bx, 1, bz - d / 2 + 1.2, w - 2, 14, .3, '#4a4390', { luz: 1.3 }); for (const s of [-1, 1]) o.caja(bx + s * (w / 2 - .5), 1, bz, 1, 15, d, BLANCO); o.caja(bx, 1, bz, w - 1, .4, d - 1, '#6d64a8', { mat: M.moqueta, luz: 1.3 });
  o.caja(bx, 16, bz, w + 1.4, 1.4, d + 1.4, BLANCO); o.caja(bx, 17.4, bz, w - 1, .4, d - 1, '#bdb8d4', { mat: M.losa }); o.caja(bx, 14.4, bz + d / 2 - .4, w - 2, 1.6, .8, BLANCO); o.texto('BOOTCAMP', bx, 17.8, bz + d / 2 - .4, .56, ROSA, { luz: -.7, grosor: .8 });
  o.cristal.caja(bx, 1.4, bz + d / 2 - .4, w - 2, 13, .3, '#8fe4ff'); for (const x of [-5, 0, 5]) o.caja(bx + x, 1, bz + d / 2 - .3, .5, 13.6, .5, '#d9d5ea');
  o.caja(bx, 6.4, bz - d / 2 + 1.6, 15, 7.4, .4, '#120f33'); for (let k = 0; k < 7; k++) o.caja(bx - 6 + k * 2, 7, bz - d / 2 + 2, 1.2, 1 + k * k * .13, .2, k === 6 ? ORO : CIAN, { luz: -.7 });
  for (let j = 0; j < 2; j++) for (const x of [-5, 5]) { const z = bz - 2 + j * 5; o.caja(bx + x, 1.4, z, 8, 4, 2.4, '#524a92', { luz: 1.3 }); for (const s of [-2, 1.8]) o.caja(bx + x + s, 5.4, z - .4, 2.8, 2, .3, j ? ROSA : CIAN, { luz: -.6 }); ponerGente(o, { x: bx + x + (j ? 1 : -1), y: 1.4, z: z + 2, rot: Math.PI, ropa: j ? BLANCO : ROSA, sentado: true }); }
  o.caja(128, 17.6, -40, 3, 6, 3, ACERO2, { mat: M.chapa }); o.caja(134 - 6, 17.8, -31, 2, 7, 2, ACERO); o.barra([134, 0, -30], [134, 25, -30], .8, ACERO); o.caja(116, 17.8, -39, 5, 3, 4, '#a49fc2', { mat: M.chapa }); o.caja(116.4, 17.8, -33, 3.4, 2, 3.4, '#8f89b4', { mat: M.chapa });
  // el segundo propulsor, tumbado en su carretón y esperando su sitio
  const px = 110, pz = 4; o.caja(px, 3, pz, 44, 2, 7.4, ORO, { mat: M.chapa }); o.caja(px, 2.2, pz, 45, .8, 5, NOCHE); for (let k = 0; k < 7; k++) for (const s of [-1, 1]) o.girado(px - 19 + k * 6.3, 1.9, pz + s * 3.9 - .7, Math.PI / 2, 0, 0, () => { o.cil(0, 0, 0, 1.9, 1.4, '#1d1b38', { n: 8 }); o.cil(0, 1.4, 0, .8, .2, ORO, { n: 6 }); });
  for (const x of [-15, 0, 13]) { o.caja(px + x, 5, pz, 2.4, 2.4, 8, ROSA2); } o.girado(px + 27, 10.4, pz, 0, 0, Math.PI / 2, () => propulsor(o, 0, 0, 0)); for (const x of [-10, 8]) anillo(o, 0, 0, 0, .01, .01, ORO, 3);
  o.caja(px - 25.6, 2.6, pz, 6, 6.4, 7, BLANCO); o.caja(px - 28.7, 5.4, pz, .3, 2.6, 5.6, '#8fe4ff', { luz: 1, fase: -1 }); o.caja(px - 25.6, 5.4, pz + 3.6, 4, 2.6, .3, '#8fe4ff', { luz: 1, fase: -1 }); o.caja(px - 25.6, 9, pz, 6.4, .7, 7.4, ROSA); o.caja(px - 25.6, 9.7, pz, 1.6, 1.2, 1.6, ORO, { luz: -.8 }); for (const s of [-1, 1]) o.girado(px - 26, 1.9, pz + s * 3.4 - .7, Math.PI / 2, 0, 0, () => o.cil(0, 0, 0, 1.9, 1.4, '#1d1b38', { n: 8 }));
  tecnico(o, 96, 0, 11, 2.6); tecnico(o, 114, 0, 12, 3, BLANCO, '#4aa8ff'); tecnico(o, 119, 0, 11.4, -2.6);
  // cajas de piezas, bobinas y conos
  for (const [x, z, c, h] of [[47, 6, ROSA2, 5], [47, 6.2, CIAN, 0], [53, 8, '#d8a15c', 6], [100, -4, '#d8a15c', 5], [106, -5, '#c78f4c', 6.6]] as [number, number, string, number][]) if (h) { o.caja(x, 0, z, 6, h, 5, c, { mat: M.tabla }); o.caja(x, h, z, 6.4, .5, 5.4, '#7a5530'); }
  for (const [x, z] of [[58, 5], [58, 12], [82, 5], [82, 12], [88, 13]] as [number, number][]) { o.cil(x, 0, z, 1.3, 3.2, '#ff7a2e', { n: 6, r2: .3 }); o.cil(x, 1.2, z, 1.1, .8, '#fff', { n: 6, r2: .9 }); }
  // fellows mirando hacia arriba
  for (const [x, z, r] of [[50, 18, 2.8], [54.6, 17, 3], [60, 18.6, 3.3], [90, 19, 3.5]] as [number, number, number][]) ponerGente(o, { x, y: 0, z, rot: r, ropa: BLANCO });
}

// ═══ LA PLAZA DE LAS BOMBILLAS ══════════════════════════════════════════════
function plaza(o: Obra, halos: IslaHecha['halos']) {
  const R = 25, n = 24, p = (i: number, r: number, y: number): P3 => [GX + Math.cos(i / n * 6.2832) * r, y, GZ + Math.sin(i / n * 6.2832) * r];
  const radios: [number, number, string, string][] = [[0, 6, '#ffd6ea', '#ffc2df'], [6, 7, ORO, ORO], [7, 14, '#efe3f0', '#e3d2e8'], [14, 15, ROSA, ROSA], [15, 24, '#efe3f0', '#dccbe3'], [24, R, '#b39cc4', '#a78fba']];
  for (const [a, b, c1, c2] of radios) for (let i = 0; i < n; i++) o.cara(a ? [p(i, a, .6), p(i + 1, a, .6), p(i + 1, b, .6), p(i, b, .6)] : [[GX, .6, GZ], p(i + 1, b, .6), p(i, b, .6)], i % 2 ? c1 : c2, { mat: a > 5 && b - a > 2 ? M.losa : 0 });
  for (let i = 0; i < n; i++) { o.cara([p(i + 1, R, 0), p(i, R, 0), p(i, R, .6), p(i + 1, R, .6)], '#8f7aa6'); }
  // postes y guirnaldas en catenaria, del mástil al corro y de poste a poste
  const N = 10, H = 19, post = Array.from({ length: N }, (_, k) => { const a = k / N * 6.2832; return [GX + Math.cos(a) * 24, H, GZ + Math.sin(a) * 23] as P3; }), cima: P3 = [GX, 38, GZ];
  const bomba = (x: number, y: number, z: number, i: number) => { o.caja(x, y - .9, z, .5, .9, .5, '#2b2550'); o.bola(x, y - 1.6, z, .95, i % 5 === 2 ? '#ffe9b0' : i % 5 === 4 ? '#ffae5a' : CALIDA, { n: 5, luz: -1 }); };
  for (const [k, q] of post.entries()) {
    o.cil(q[0], .6, q[2], 1.6, 1.6, NOCHE, { n: 6 }); o.caja(q[0], 1, q[2], .9, H - .4, .9, '#3a2f5e'); o.caja(q[0], H + .4, q[2], 1.8, 1, 1.8, ORO); o.cil(q[0], 3.4, q[2], 1.3, 1, ROSA, { n: 6 });
    colgante(o, cima, q, 5.6, 11, .3, '#2b2550', bomba); const r = post[(k + 1) % N]; colgante(o, q, r, 2.6, 7, .3, '#2b2550', bomba);
  }
  // mástil central con banco redondo, flores y estrella
  o.cil(GX, .6, GZ, 5.4, 2.6, '#8a5a33', { n: 12, mat: M.tabla }); o.cil(GX, 3.2, GZ, 5.8, .6, '#d59a5c', { n: 12 }); o.cil(GX, 3.2, GZ, 3.6, 2, '#efe3f0', { n: 10 }); o.cil(GX, 5.2, GZ, 3.2, .5, '#4a9c55', { n: 10, mat: M.hoja });
  for (let k = 0; k < 9; k++) { const a = k * .7; o.bola(GX + Math.cos(a) * 2.4, 6, GZ + Math.sin(a) * 2.4, .9, [ROSA, '#fff', ORO][k % 3], { n: 5 }); }
  o.caja(GX, 5, GZ, 1.3, 33, 1.3, '#3a2f5e'); for (const y of [12, 20, 28]) o.caja(GX, y, GZ, 1.9, .8, 1.9, ORO); o.en(GX, 38.2, GZ, .4, () => { o.cil(0, 0, 0, 0.1, 2.6, CALIDA, { n: 4, r2: 2.4, luz: -1 }); o.cil(0, 2.6, 0, 2.4, 2.6, '#ffe9b0', { n: 4, r2: 0, luz: -1 }); });
  // tres puestos, uno por fondo del próximo bootcamp
  const PUESTOS: [number, string, string, string][] = [[-9, 'KFUND', ROSA, '#fff'], [4, 'ADARA', '#1fb6d6', '#fff'], [31, 'ENZO', '#f0a818', '#fff']];
  PUESTOS.forEach(([x, t, c1, c2], k) => o.en(x, .4, [-25, -33.5, -27][k], [.5, .12, -.4][k], () => {
    o.caja(0, 0, 0, 13, 5, 3.4, '#a86a3a', { mat: M.tabla }); o.caja(0, 5, 0, 14, .7, 4.4, '#f0c27e'); o.caja(0, 1, 1.9, 12, 3, .3, c1); o.caja(0, 0, -5, 13, 14, .7, '#7d4c2c', { mat: M.tabla, luz: 1.25 }); for (const s of [-1, 1]) { o.caja(s * 6.4, 0, 2, .8, 13, .8, '#5b3b1c'); o.caja(s * 6.4, 0, -4.6, .8, 15, .8, '#5b3b1c'); }
    for (let i = 0; i < 7; i++) { const a = -7 + i * 2, c = i % 2 ? c2 : c1; o.cara([[a, 12.4, 4], [a + 2, 12.4, 4], [a + 2, 16, -5.4], [a, 16, -5.4]], c, {}, true); o.cara([[a, 10.8, 4.05], [a + 2, 10.8, 4.05], [a + 2, 12.4, 4], [a, 12.4, 4]], c, {}, true); }
    o.caja(0, 16.4, -4.6, 15, 5.8, .8, NOCHE); o.texto(t, 0, 17.3, -4, .82, c1 === '#1fb6d6' ? '#7fe9ff' : c1, { luz: -.75, grosor: .6 });
    for (let i = 0; i < 4; i++) o.caja(-4.6 + i * 3, 9.8, -4.5, 2, .4 + (i % 2) * .3, .6, CALIDA, { luz: -.8 });
    if (k === 0) { for (let i = 0; i < 6; i++) o.caja(-5 + i * 1.1, 5.7, .6, .8, 2 + (i % 3) * .5, 1.8, [ROSA, CIAN, ORO, '#fff', '#8a6bff', '#58c08a'][i]); o.caja(3.6, 5.7, .4, 4, .4, 2.6, '#eef2ff'); o.caja(3.6, 6.1, -.8, 4, 2.6, .3, '#7fe9ff', { luz: 1.6 }); }
    if (k === 1) { o.caja(-3.6, 5.7, 0, 4, 4, 2.6, '#c7ccdf', { mat: M.chapa }); o.caja(-3.6, 9.7, 0, 3, .8, 2, '#e0536b'); for (let i = 0; i < 5; i++) o.cil(1 + i * 1.3, 5.7, .8 - (i % 2), .5, 1.2, '#fff', { n: 6 }); }
    if (k === 2) { for (let i = 0; i < 3; i++) { o.cil(-3.8 + i * 3.8, 5.7, .2, 1.4, .6, '#d59a5c', { n: 8 }); for (let j = 0; j < 4; j++) o.bola(-3.8 + i * 3.8 + (j % 2) - .5, 6.7, .2 + (j >> 1) * .9 - .5, .65, ['#ff5a6f', '#ffd23f', '#7fdc7c'][i], { n: 5 }); } }
    ponerGente(o, { x: -1.6, y: 0, z: -2.4, ropa: c1 }); if (k !== 1) ponerGente(o, { x: 2, y: 0, z: -2.6, ropa: BLANCO });
  }));
  halos.push([GX, 41, GZ, 22, '#ffc46a'], [GX - 14, 15, GZ + 6, 34, '#c9762f'], [GX + 14, 15, GZ + 6, 34, '#c9762f'], [GX, 14, GZ - 18, 34, '#c9762f']);
  // mesas altas con su corro
  const ROPA = [BLANCO, BLANCO, '#ff7ec0', '#4aa8ff', ORO, '#58c08a', '#8a6bff'];
  ([[-3, -12, 3, .4], [28, -13, 3, 1.4], [1, 6, 3, .2], [25, 6, 3, .9], [34, -3, 2, .1]] as [number, number, number, number][]).forEach(([x, z, m, a0], k) => {
    o.cil(x, .6, z, 1.6, .5, NOCHE, { n: 8 }); o.cil(x, 1, z, .5, 6.2, '#cfc8e2', { n: 6 }); o.cil(x, 7, z, 3, .7, k % 2 ? '#ff9fd0' : '#fff', { n: 10 }); o.cil(x + 1.2, 7.7, z + .4, .5, 1.3, CIAN, { n: 5 }); o.cil(x - 1, 7.7, z - .8, .5, 1.3, ORO, { n: 5 }); o.caja(x - .3, 7.7, z + 1, .9, 1.1, .9, CALIDA, { luz: -1 });
    for (let i = 0; i < m; i++) { const a = a0 + i / m * 6.283; ponerGente(o, { x: x + Math.cos(a) * 5.4, y: .6, z: z + Math.sin(a) * 5.4, rot: -a - Math.PI / 2, ropa: ROPA[(k * 3 + i * 2) % 7] }); }
  });
  // bancos con gente sentada, mirando al centro
  for (const [a, m] of [[.02, 1], [3.12, 2], [2.42, 2], [.72, 1]] as [number, number][]) o.en(GX + Math.cos(a) * 20.5, .6, GZ + Math.sin(a) * 20.5, -a - Math.PI / 2, () => { o.caja(0, 2.6, 0, 9, .8, 3, '#c98a4c', { mat: M.tabla }); o.caja(0, 4.4, -1.6, 9, 2.6, .6, '#c98a4c', { mat: M.tabla }); for (const s of [-3.6, 3.6]) o.caja(s, 0, 0, .8, 2.6, 2.6, NOCHE); for (let i = 0; i < m; i++) ponerGente(o, { x: -2 + i * 4, y: 0, z: -.4, ropa: ROPA[(i * 3 + m) % 7], sentado: true }); });
  // pizarra de la sesión, con la curva que todos quieren
  o.en(GX + 19, .6, GZ + 14, -.75, () => { for (const s of [-1, 1]) o.barra([s * 4.4, 0, 1], [s * 3.6, 11, 0], .6, '#8a5a33'); o.caja(0, 4, .4, 10, 7, .5, '#fff'); o.caja(0, 3.7, .5, 10.6, .5, 1, '#8a5a33'); for (let i = 0; i < 6; i++) o.caja(-3.6 + i * 1.4, 4.8, .8, 1, .5 + i * i * .19, .2, i === 5 ? ROSA : '#9fb0ff'); });
  // macetas y cuerda de banderines en la entrada
  for (const s of [-1, 1]) { o.cil(GX + s * 8, .6, GZ + 24, 2, 3, '#d59a5c', { n: 8, r2: 2.5 }); o.bola(GX + s * 8, 5, GZ + 24, 2.7, '#ff8cc6', { n: 7, mat: M.hoja }); }
}

// ═══ EL ESCENARIO DEL FOUNDERS DAY ══════════════════════════════════════════
function escenario(o: Obra) {
  const x0 = EX - 37, x1 = EX + 37, zf = -29, zb = -55, D = 7, TR = '#8b90b8';
  // tarima, pasarela que entra en el público y faldón con tiras de neón
  o.caja(EX, 0, (zf + zb) / 2, 74, D - .6, 26, '#2a2450', { mat: M.chapa }); o.caja(EX, D - .6, (zf + zb) / 2, 75, .6, 27, '#4b3f7d', { mat: M.tabla, luz: 1.12 });
  o.caja(EX, 0, -19, 10, D - .6, 19, '#2a2450', { mat: M.chapa }); o.caja(EX, D - .6, -19, 11, .6, 19.6, '#4b3f7d', { mat: M.tabla, luz: 1.12 }); o.caja(EX, 0, -10, 15, D - .6, 7, '#2a2450', { mat: M.chapa }); o.caja(EX, D - .55, -10, 16, .6, 8, '#5a4a94', { mat: M.tabla, luz: 1.15 });
  o.caja(EX - 21.6, D - 1.6, zf + .7, 31.4, .7, .4, ROSA, { luz: -.9 }); o.caja(EX + 21.6, D - 1.6, zf + .7, 31.4, .7, .4, ROSA, { luz: -.9 }); o.caja(EX, D - 1.6, -5.8, 16, .7, .4, ROSA, { luz: -.9 }); for (const s of [-1, 1]) { o.caja(EX + s * 5.6, D - 1.6, -20, .4, .7, 13, ROSA, { luz: -.9 }); o.caja(EX + s * 8.1, D - 1.6, -10, .4, .7, 8, ROSA, { luz: -.9 }); }
  for (let k = 0; k < 9; k++) for (const s of [-1, 1]) if (k < 7) o.caja(EX + s * (9 + k * 4.4), 1, zf + .4, 3.4, 3.6, .3, k % 2 ? '#3a3270' : '#332b63');
  for (let k = 0; k < 5; k++) for (const s of [-1, 1]) o.caja(EX + s * (39.4 - 0), 0, -44 + k * 2, 4, D - 1.2 - k * 1.2, 2, '#5a5290', { mat: M.chapa });
  o.caja(EX, D, -40, 26, .25, 12, '#ff9fd0', { mat: M.moqueta, luz: 1.2 });
  // pórtico: delantera alta, trasera baja y correas inclinadas, como un techo abierto
  const yf = 55, yb = 42; for (const x of [x0 + 1, x1 - 1]) {
    celosia(o, [x, 0, zf + 1], [x, yf - 2, zf + 1], 3.6, 4.4, .75, TR); celosia(o, [x, D, zb + 1], [x, yb - 2, zb + 1], 3.6, 4.4, .75, TR); celosia(o, [x, yf, zf - 1], [x, yb, zb + 2], 3, 4.4, .65, TR); o.caja(x, 0, zf + 1, 7, 1.6, 7, NOCHE); o.caja(x, 1.6, zf + 1, 5, 2, 5, '#6b6790', { mat: M.losa });
  }
  celosia(o, [x0 - 1, yf, zf + 1], [x1 + 1, yf, zf + 1], 3.8, 4.2, .75, TR); celosia(o, [x0, yb, zb + 1], [x1, yb, zb + 1], 3.6, 4.4, .7, TR); celosia(o, [x0 + 2, 48.6, -42], [x1 - 2, 48.6, -42], 2.8, 4.4, .6, TR);
  for (const s of [-1, 1]) { o.barra([EX + s * 37, yf, zf], [EX + s * 45, 0, zf - 12], .4, '#cfc8e2'); o.caja(EX + s * 45, 0, zf - 12, 4, 3, 4, '#6b6790', { mat: M.losa }); }
  // rótulos: arriba el día, debajo las tres ciudades
  o.caja(EX, yf + 2, zf + .6, 72, 1, 2, NOCHE); for (let k = -3; k <= 3; k++) o.barra([EX + k * 11, yf + 2, zf], [EX + k * 11, yf + 12, zf - .4], .6, TR);
  o.texto('FOUNDERS DAY', EX, yf + 4.2, zf + 1, 1.46, '#ff62b4', { luz: -1, grosor: 1.5 }); o.texto('FOUNDERS DAY', EX + .5, yf + 3.8, zf - .1, 1.46, '#7a1550', { grosor: .8 });
  ([[-24, 'MADRID', 18.4], [0, 'BARCELONA', 26.6], [24, 'LISBON', 18.4]] as [number, string, number][]).forEach(([x, t, w]) => { o.caja(EX + x, yf - 2.6, zf + 3.1, w, 5, .4, '#171335'); o.caja(EX + x, yf - 3, zf + 3.2, w + .6, .5, .7, CIAN, { luz: -.4 }); o.caja(EX + x, yf + 2.3, zf + 3.2, w + .6, .5, .7, CIAN, { luz: -.4 }); o.texto(t, EX + x, yf - 1.8, zf + 3.5, .68, '#7fe9ff', { luz: -.65, grosor: .4 }); });
  // pantalla y marcos
  o.caja(EX, 10, -53.2, 49, 28, 1.2, '#14112e'); for (const s of [-1, 1]) o.caja(EX + s * 26.6, 7.4, -52.4, 6, 31.4, 1.2, '#14112e'); o.caja(EX, 38, -53, 49, .8, 1.8, ORO, { luz: 1.3 }); o.caja(EX, 9.4, -52.6, 49, .7, 1.8, ORO, { luz: 1.3 });
  // telón de terciopelo con pliegues y bambalina
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) o.caja(EX + s * (30.6 + k * 1.15), D, -52.6 + (k % 2) * .9, 1.2, 33.4, 1.4, k % 2 ? '#c42a80' : '#8d1c5e', { luz: 1.18 });
  for (let k = 0; k < 24; k++) o.caja(EX - 34.5 + k * 3, 38.8 - (k % 2) * 1, zb + 3.2, 3, 3 + (k % 2), .9, k % 2 ? '#c42a80' : '#8d1c5e', { luz: 1.18 });
  // altavoces en racimo curvo, subgraves y monitores
  for (const s of [-1, 1]) {
    for (let k = 0; k < 7; k++) o.girado(EX + s * 32.6, 48 - k * 3.5, zf + 3 - k * k * .07, k * .06, -s * .12, 0, () => { o.caja(0, -1.6, 0, 7, 3.2, 4.4, '#1c1a38'); o.caja(0, -1.2, 2.3, 6.2, 2.4, .3, '#34305e', { mat: M.chapa }); o.caja(0, -.5, 2.6, 1, 1, .2, k % 2 ? CIAN : ROSA, { luz: -.4 }); });
    o.barra([EX + s * 32.6, 50, zf + 2], [EX + s * 32.6, yf - 2, zf + 1], .6, '#cfc8e2');
    for (let k = 0; k < 4; k++) { const x = EX + s * (13 + k * 6.6); o.caja(x, 0, zf + 3.4, 6, 5, 4, '#1c1a38'); o.girado(x, 2.5, zf + 5.4, Math.PI / 2, 0, 0, () => { o.cil(0, 0, 0, 2, .4, '#3b3768', { n: 10 }); o.cil(0, .4, 0, .8, .2, ROSA, { n: 6 }); }); }
    for (const x of [12, 24]) o.girado(EX + s * x, D, zf - 2.4, -.5, 0, 0, () => o.caja(0, 0, 0, 5, 2.6, 3, '#1c1a38'));
  }
  for (let k = 0; k < 8; k++) { o.caja(EX - 28 + k * 8, 51.6, zf, 2.4, 1.8, 2.4, NOCHE); if (k < 6) o.caja(EX - 27.5 + k * 11, D, -49, 3, 2, 3, NOCHE); }
  for (let k = 0; k < 9; k++) { const x = EX - 32 + k * 8; o.caja(x, 45.6, -42, 1.8, 2, 1.8, NOCHE); o.caja(x, 45.2, -42, 1.4, .5, 1.4, k % 2 ? CIAN : ORO, { luz: -.9 }); }
  // charla en el escenario: tres butacas, mesita, atril y monitores
  for (let k = 0; k < 3; k++) o.en(EX - 9 + k * 9, D + .25, -42 + (k === 1 ? -1.4 : 0), (1 - k) * .4, () => { o.caja(0, 0, 0, 6, 2.8, 5, [CIAN, ROSA, ORO][k], { luz: 1.15 }); o.caja(0, 2.8, -2.4, 6, 5, 1.2, [CIAN, ROSA, ORO][k], { luz: 1.15 }); for (const s of [-1, 1]) o.caja(s * 2.9, 2.4, .2, 1, 2.4, 4.6, [CIAN, ROSA, ORO][k], { luz: 1.1 }); ponerGente(o, { x: 0, y: -.2, z: .2, ropa: [BLANCO, '#23284f', BLANCO][k], sentado: true }); });
  o.cil(EX + 4.6, D + .2, -37, 1.8, 2.6, '#fff', { n: 8 }); o.cil(EX + 4.6, D + 2.8, -37, .5, 1.2, CIAN, { n: 5 });
  o.en(EX - 22, D, -37, .35, () => { o.caja(0, 0, 0, 5, 7.4, 3, '#f3e6f4'); o.caja(0, 7.4, .2, 6, .7, 4, ROSA); o.caja(0, 2.4, 1.6, 3, 2.6, .3, ROSA, { luz: -.5 }); o.barra([1.4, 8, 0], [.8, 10.6, 1.2], .3, '#14121f'); }); ponerGente(o, { x: EX - 22.8, y: D, z: -40.4, rot: .35, ropa: BLANCO, pantalon: '#23284f' });
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { o.cil(EX + s * (19 + k * 3.4), D, -45 + k * 1.6, 1.4, 2, '#fff', { n: 7 }); o.bola(EX + s * (19 + k * 3.4), D + 3.6, -45 + k * 1.6, 2.1, k % 2 ? '#ff9fd0' : '#58c08a', { n: 6, mat: M.hoja }); }
  // vallas del foso y mesa de mezclas
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const x = EX + s * (11.8 + k * 5.4); for (let i = 0; i < 4; i++) o.caja(x - 2 + i * 1.35, .6, -22.8, .3, 4.4, .3, '#cfd3ee'); o.caja(x, 4.8, -22.8, 5.2, .5, .5, '#cfd3ee'); o.caja(x, .5, -22.8, 5.2, .4, .5, '#cfd3ee'); }
  const mz = 12.4; o.caja(EX, 0, mz, 15, 1.4, 9, '#2a2450', { mat: M.chapa }); o.caja(EX, 1.4, mz - 2, 12, 4.4, 3, '#1c1a38'); o.girado(EX, 5.9, mz - 2, .25, 0, 0, () => { o.caja(0, 0, 0, 12, .5, 3.6, '#34305e'); for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) o.caja(-5.2 + i * .95, .5, -1.1 + j * 1.05, .45, .35, .5, [ROSA, CIAN, ORO, '#7fdc7c'][(i + j) % 4], { luz: -.7 }); });
  for (const s of [-3, 3]) { o.caja(EX + s, 6.6, mz - 3.6, 4, 2.8, .4, '#14112e'); o.caja(EX + s, 6.9, mz - 3.3, 3.4, 2.2, .2, '#7fe9ff', { luz: 1.7 }); ponerGente(o, { x: EX + s, y: 1.4, z: mz + 1.2, rot: Math.PI, ropa: '#23284f' }); }
  // detrás: cajas de gira y generador
  for (let k = 0; k < 6; k++) o.caja(EX - 20 + k * 7, 0, -60.4, 6, 4 + (k * 5 % 3) * 2, 5, k % 2 ? '#2a2450' : '#3a3270', { mat: M.chapa }); for (let k = 0; k < 4; k++) o.barra([EX - 21 + k * 14, 0, -60], [EX - 21 + k * 14, 34, zb], .7, TR);
}
