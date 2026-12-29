// La bitácora como cuaderno de verdad: una escena aparte, a resolución completa, con luz y papel realistas. Se carga al abrirla.
// La tinta se pinta en la GPU tramo a tramo, así escribir no cuesta casi nada; el papel la lee como color, brillo y surco.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { E } from '../estado';
import { L } from '../contenido/contenido';
import { FORMA, MUNDO, campo } from '../mundo/mapa';
import { ALTO as H, ARRIBA, LETRA, RENGLON, componer, recorrer, type Pagina, type Recorrido } from './cuaderno';

const N = 56, GRUESO = 1.15, V3 = THREE.Vector3, suave = (x: number) => x * x * (3 - 2 * x), lim = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x)), mix = (a: number, b: number, t: number) => a + (b - a) * t;
const QUIETO = matchMedia('(prefers-reduced-motion:reduce)').matches, MOVIL_LIBRO = matchMedia('(pointer:coarse)').matches;
let azar = 7; const rnd = () => { azar = (azar * 16807) % 2147483647; return azar / 2147483647; };
const lienzo = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };

// ───────── curvas del papel ─────────
interface Curva { x: Float32Array; y: Float32Array; a: Float32Array }
const curva = (): Curva => ({ x: new Float32Array(N + 1), y: new Float32Array(N + 1), a: new Float32Array(N + 1) });
/** Inclinación de la hoja en reposo a la distancia s del lomo, con T de papel debajo. */
const caida = (s: number, T: number, W: number) => Math.atan(T / .95 * Math.exp(-s / .95) + .2 * Math.PI / W * Math.cos(Math.PI * Math.min(1, s / W)) * Math.min(1, s / 1.5));
function trazar(c: Curva, W: number, ang: (s: number) => number, y0 = .02) { let x = 0, y = y0; const d = W / N; for (let i = 0; i <= N; i++) { const a = ang(i * d); c.a[i] = a; c.x[i] = x; c.y[i] = y; const m = ang((i + .5) * d); x += Math.cos(m) * d; y += Math.sin(m) * d; } }

// ───────── geometrías que se doblan ─────────
/** Una cara de papel. `izq`: página izquierda (la u crece hacia el lomo y mira hacia arriba con el ángulo cerca de π). */
class Cara {
  g = new THREE.BufferGeometry(); p = new Float32Array((N + 1) * 6); n = new Float32Array((N + 1) * 6);
  constructor(readonly izq: boolean) {
    const uv = new Float32Array((N + 1) * 4), ix: number[] = []; for (let i = 0; i <= N; i++) { const u = izq ? 1 - i / N : i / N; uv.set([u, 1, u, 0], i * 4); if (i < N) { const a = i * 2; izq ? ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) : ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }
    this.g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); this.g.setAttribute('normal', new THREE.BufferAttribute(this.n, 3)); this.g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); this.g.setIndex(ix);
  }
  pon(c: Curva, alza = 0) { const s = this.izq ? -1 : 1; for (let i = 0; i <= N; i++) { const nx = -Math.sin(c.a[i]) * s, ny = Math.cos(c.a[i]) * s, x = c.x[i] + nx * alza, y = c.y[i] + ny * alza; this.p.set([x, y, -H / 2, x, y, H / 2], i * 6); this.n.set([nx, ny, 0, nx, ny, 0], i * 6); } this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true; this.g.computeBoundingSphere(); }
}
/** El canto del taco de hojas: los tres lados que se ven. */
class Canto {
  g = new THREE.BufferGeometry(); p: Float32Array; uv: Float32Array;
  constructor() { const q = N * 2 + 1; this.p = new Float32Array(q * 12); this.uv = new Float32Array(q * 8); const n = new Float32Array(q * 12), ix: number[] = []; for (let k = 0; k < q; k++) { const v = k < N ? [0, 0, 1] : k < N * 2 ? [0, 0, -1] : [1, 0, 0]; for (let j = 0; j < 4; j++) n.set(v, k * 12 + j * 3); const o = k * 4; ix.push(o, o + 1, o + 2, o, o + 2, o + 3); } this.g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); this.g.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2)); this.g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); this.g.setIndex(ix); }
  pon(c: Curva) { let k = 0; const q = (a: number[], b: number[], u0: number, u1: number) => { this.p.set([a[0], 0, a[2], b[0], 0, b[2], ...b, ...a], k * 12); this.uv.set([u0, 0, u1, 0, u1, b[1] * 1.6, u0, a[1] * 1.6], k * 8); k++; }; for (const z of [H / 2, -H / 2]) for (let i = 0; i < N; i++) q([c.x[i], c.y[i], z], [c.x[i + 1], c.y[i + 1], z], i / 9, (i + 1) / 9); q([c.x[N], c.y[N], H / 2], [c.x[N], c.y[N], -H / 2], 0, 9); this.g.attributes.position.needsUpdate = this.g.attributes.uv.needsUpdate = true; this.g.computeBoundingSphere(); }
}

// ───────── texturas ─────────
const deLienzo = (c: HTMLCanvasElement, rep?: [number, number]) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
function madera() {
  const [c, x] = lienzo(1024, 1024); x.fillStyle = '#5b3a22'; x.fillRect(0, 0, 1024, 1024);
  for (let t = 0; t < 5; t++) {
    const x0 = t * 205, tono = rnd(); x.save(); x.beginPath(); x.rect(x0, 0, 205, 1024); x.clip(); x.fillStyle = `rgba(${tono > .5 ? '150,96,52' : '30,16,8'},${.1 + tono * .14})`; x.fillRect(x0, 0, 205, 1024); const nx = x0 + 40 + rnd() * 120, ny = rnd() * 1024;
    for (let i = 0; i < 130; i++) { const b = x0 + i * 1.7 - 8, k = rnd(); x.strokeStyle = k > .55 ? `rgba(28,14,6,${.06 + rnd() * .2})` : `rgba(196,136,82,${.03 + rnd() * .11})`; x.lineWidth = .5 + rnd() * 1.6; x.beginPath(); for (let y = -10; y <= 1034; y += 22) { const d = (y - ny) / 90, ap = Math.exp(-d * d) * 24 * Math.sign(b - nx) * Math.exp(-Math.abs(b - nx) / 46), w = b + Math.sin(y * .006 + t * 2) * 7 + Math.sin(y * .017 + i * .06) * 2.2 + ap; y < 0 ? x.moveTo(w, y) : x.lineTo(w, y); } x.stroke(); }
    x.restore(); x.fillStyle = 'rgba(12,6,3,.75)'; x.fillRect(x0, 0, 2.4, 1024); x.fillStyle = 'rgba(220,160,100,.16)'; x.fillRect(x0 + 2.4, 0, 1.4, 1024);
  } return deLienzo(c, [3.2, 2.4]);
}
/** La carta náutica del archipiélago, debajo del cuaderno. */
function carta() {
  const w = 1400, h = Math.round(w * MUNDO.h / MUNDO.w), [c, x] = lienzo(w, h), d = x.createImageData(w, h), gw = 200, gh = Math.round(gw * h / w), f = new Float32Array((gw + 2) * (gh + 2)), A = gw + 2, P = w / gw; for (let j = 0; j < gh + 2; j++) for (let i = 0; i < A; i++) f[j * A + i] = campo(i / gw * MUNDO.w, j / gh * MUNDO.h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const a = i / P, b = j / P, ia = a | 0, ib = b | 0, u = a - ia, t = b - ib, o = ib * A + ia, p = f[o], q = f[o + 1], r2 = f[o + A], z = f[o + A + 1], v = mix(mix(p, q, u), mix(r2, z, u), t), gr = Math.max(1e-4, Math.hypot(mix(q - p, z - r2, t), mix(r2 - p, z - q, u)) / P), linea = (n: number, an: number) => lim(an + .5 - Math.abs(v - n) / gr, 0, 1), tierra = lim(v / gr + .5, 0, 1), hondo = lim(-v, 0, 2) / 2, g = (rnd() - .5) * 9;
    const costa = linea(0, 1.5), sonda = Math.max(linea(-.5, .5), linea(-1.3, .4)) * .55; for (let k = 0; k < 3; k++) d.data[(j * w + i) * 4 + k] = mix(mix(mix([188, 200, 184][k], [226, 211, 172][k], hondo), [214, 182, 122][k], tierra), [84, 54, 34][k], Math.max(costa, sonda)) + g; d.data[(j * w + i) * 4 + 3] = 255;
  } x.putImageData(d, 0, 0); x.scale(w / 760, w / 760); const cw = w, ch = h; { const w = 760, h = 760 * ch / cw;
  x.strokeStyle = 'rgba(96,66,42,.35)'; x.lineWidth = 1; for (let i = 0; i <= 12; i++) { x.beginPath(); x.moveTo(i * w / 12, 0); x.lineTo(i * w / 12, h); x.stroke(); } for (let i = 0; i <= 7; i++) { x.beginPath(); x.moveTo(0, i * h / 7); x.lineTo(w, i * h / 7); x.stroke(); }
  x.strokeStyle = '#a8322a'; x.lineWidth = 2; x.setLineDash([9, 7]); x.beginPath(); (['estudios', 'trabajo', 'babyvc', 'startup'] as const).forEach((id, i) => { const q = FORMA[id], a = q.x / MUNDO.w * w, b = (q.z + 150) / MUNDO.h * h; i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.stroke(); x.setLineDash([]); x.strokeStyle = '#6b4a30'; x.lineWidth = 5; x.strokeRect(9, 9, w - 18, h - 18); x.lineWidth = 1.5; x.strokeRect(17, 17, w - 34, h - 34); } return deLienzo(c);
}
let grano: HTMLCanvasElement;
function fibras() { const [c, x] = lienzo(256, 256), d = x.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const v = 128 + (rnd() - .5) * 60; d.data.set([v, v, v, 22], i * 4); } x.putImageData(d, 0, 0); for (let i = 0; i < 90; i++) { x.strokeStyle = rnd() > .5 ? 'rgba(120,96,60,.09)' : 'rgba(255,255,255,.2)'; x.lineWidth = .7; const a = rnd() * 256, b = rnd() * 256, t = rnd() * 6; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + Math.cos(t) * 5, b + Math.sin(t) * 5, a + Math.cos(t + .6) * 11, b + Math.sin(t + .6) * 11); x.stroke(); } return c; }
function telaTapa(w: number, h: number, portada: boolean) {
  const [c, x] = lienzo(w, h); x.fillStyle = '#16245a'; x.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) for (let i = 0; i < w; i += 2) { const v = rnd(); if (v > .45) { x.fillStyle = (i + y) % 4 ? `rgba(120,146,232,${v * .13})` : `rgba(2,5,28,${v * .3})`; x.fillRect(i, y, 2, 2); } }
  const [m, y] = lienzo(w, h); y.fillStyle = '#000'; y.fillRect(0, 0, w, h);
  if (portada) for (const [q, oro] of [[x, '#e9bd55'], [y, '#fff']] as [CanvasRenderingContext2D, string][]) {
    q.strokeStyle = q.fillStyle = oro; q.lineWidth = w * .006; const b = w * .07; q.strokeRect(b, b, w - b * 2, h - b * 2); q.lineWidth = w * .002; q.strokeRect(b * 1.22, b * 1.22, w - b * 2.44, h - b * 2.44);
    q.textAlign = 'center'; const T = L('LOGBOOK'); let e = w * .13; q.font = `700 ${e}px "Bricolage Grotesque",serif`; const a = q.measureText(T).width; if (a > w * .7) { e *= w * .7 / a; q.font = `700 ${e}px "Bricolage Grotesque",serif`; } q.fillText(T, w / 2, h * .27); q.font = `500 ${w * .05}px "Bricolage Grotesque",serif`; q.fillText('Álvaro Casado', w / 2, h * .85);
    const X = w / 2, Y = h * .53, R = w * .23; q.lineWidth = w * .004; for (const r of [1, .9]) { q.beginPath(); q.arc(X, Y, R * r, 0, 7); q.stroke(); } for (let i = 0; i < 32; i++) { const t = i * Math.PI / 16; q.beginPath(); q.moveTo(X + Math.cos(t) * R * .9, Y + Math.sin(t) * R * .9); q.lineTo(X + Math.cos(t) * R * (i % 4 ? .85 : .78), Y + Math.sin(t) * R * (i % 4 ? .85 : .78)); q.stroke(); }
    for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4 - Math.PI / 2, l = R * (i % 2 ? .5 : i ? .82 : 1.16), k = R * .13, lado = (s: number) => { q.beginPath(); q.moveTo(X, Y); q.lineTo(X + Math.cos(t + s * Math.PI / 4) * k, Y + Math.sin(t + s * Math.PI / 4) * k); q.lineTo(X + Math.cos(t) * l, Y + Math.sin(t) * l); q.closePath(); }; lado(1); q.fill(); lado(-1); q.stroke(); }
  } const o = deLienzo(m); o.colorSpace = THREE.NoColorSpace; return [deLienzo(c), o];
}
const imagenes = new Map<string, Promise<HTMLImageElement | null>>(), foto = (s: string) => { let p = imagenes.get(s); if (!p) imagenes.set(s, p = new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = s; })); return p; };

// ───────── la tinta ─────────
const matTinta = new THREE.ShaderMaterial({
  uniforms: { uT: { value: new THREE.Vector3() } }, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  vertexShader: 'attribute vec4 ab;attribute vec3 rd;attribute vec2 q;uniform vec3 uT;varying vec2 vP;varying vec4 vAb;varying vec3 vR;void main(){vec2 d=ab.zw-ab.xy;float l=max(length(d),1e-5);d/=l;vec2 n=vec2(-d.y,d.x);float m=max(rd.x,rd.y)+2./uT.z;vec2 p=mix(ab.xy,ab.zw,q.x)+d*(q.x*2.-1.)*m+n*q.y*m;vP=p;vAb=ab;vR=rd;gl_Position=vec4(p.x/uT.x*2.-1.,1.-p.y/uT.y*2.,0.,1.);}',
  fragmentShader: 'uniform vec3 uT;varying vec2 vP;varying vec4 vAb;varying vec3 vR;void main(){vec2 d=vAb.zw-vAb.xy,w=vP-vAb.xy;float t=clamp(dot(w,d)/max(dot(d,d),1e-8),0.,1.),r=mix(vR.x,vR.y,t),a=.9/uT.z,c=1.-smoothstep(r-a,r+a,length(w-d*t));gl_FragColor=vec4(c,c*vR.z,0.,1.);}',
});
const VACIA = new THREE.PlaneGeometry(); const escTinta = new THREE.Scene(), camTinta = new THREE.OrthographicCamera(), mTinta = new THREE.Mesh(new THREE.BufferGeometry(), matTinta); mTinta.frustumCulled = false; escTinta.add(mTinta);
function geoTinta(r: Recorrido) {
  const n = r.n, ab = new Float32Array(n * 16), rd = new Float32Array(n * 12), q = new Int8Array(n * 8), ix = new Uint32Array(n * 6), s = r.tramos; for (let k = 0; k < n; k++) { const o = k * 7; for (let j = 0; j < 4; j++) { ab.set([s[o], s[o + 1], s[o + 2], s[o + 3]], k * 16 + j * 4); rd.set([s[o + 4], s[o + 5], s[o + 6]], k * 12 + j * 3); } q.set([0, -1, 1, -1, 1, 1, 0, 1], k * 8); const b = k * 4; ix.set([b, b + 1, b + 2, b, b + 2, b + 3], k * 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 12), 3)); g.setAttribute('ab', new THREE.BufferAttribute(ab, 4)); g.setAttribute('rd', new THREE.BufferAttribute(rd, 3)); g.setAttribute('q', new THREE.BufferAttribute(q, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1)); return g;
}
interface Hoja { n: number; pag: Pagina | null; rec: Recorrido | null; geo: THREE.BufferGeometry | null; papel: THREE.CanvasTexture; tinta: THREE.WebGLRenderTarget; i: number; uso: number }

// ───────── estado ─────────
let r: THREE.WebGLRenderer, esc: THREE.Scene, cam: THREE.PerspectiveCamera, raiz: HTMLElement, cv: HTMLCanvasElement, W = 14.4, PX = 1400, paginas: Pagina[] = [], hojas = new Map<number, Hoja>(), escritas = new Map<number, number>();
let k = 0, lado = 0, una = false, abierto = false, listo = false, escribe = -1, tEsc = 0, vuelta: { d: number; p: number; dura: number; de: number } | null = null, tapa = 0, sucio = true, antes = 0, usos = 0, alCerrar = () => { }, mirar = 7, tiempo = 0, idiomaPuesto = '', ultimoRoce = 0;
let mI: THREE.Mesh, mD: THREE.Mesh, mF: THREE.Mesh, mT: THREE.Mesh, cI: Canto, cD: Canto, mcI: THREE.Mesh, mcD: THREE.Mesh, cara: Record<'I' | 'D' | 'F' | 'T', Cara>, gTapa: THREE.Group, gBajo: THREE.Mesh, lomo: THREE.Mesh, boli: THREE.Group, luz: THREE.DirectionalLight;
const zI = curva(), zD = curva(), zH = curva(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), punta = new V3(), reposo = new V3(), ARRIBA_Y = new V3(0, 1, 0), dirEsc = new V3(-.6, .5, .56).normalize(), dirRep = new V3(-.3, .035, .95).normalize(), rayo = new THREE.Raycaster(), v2 = new THREE.Vector2();

function matPapel() {
  const m = new THREE.MeshStandardMaterial({ roughness: .93, metalness: 0, envMapIntensity: .5 }), u = { value: null as THREE.Texture | null }; m.userData.tinta = u;
  m.onBeforeCompile = s => {
    s.uniforms.tTinta = u; s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tTinta;float gz(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float gr(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gz(i),gz(i+vec2(1,0)),f.x),mix(gz(i+vec2(0,1)),gz(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
vec2 tk=texture2D(tTinta,vMapUv).rg;float gp=gr(vMapUv*vec2(620.,900.));float tc=smoothstep(.1,.74,tk.r*.62+tk.g*.5-gp*.2);diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.09,.15,.66),vec3(.025,.05,.42),tk.g),tc*.97);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.4,tc);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{float fb=gr(vMapUv*vec2(310.,450.))*.5+gp*.5;vec2 hn=vec2(dFdx(fb),dFdy(fb))*.12+vec2(dFdx(tc),dFdy(tc))*.2;normal=normalize(normal+vec3(hn,0.));}');
  }; m.customProgramCacheKey = () => 'papel'; return m;
}
const viste = (m: THREE.Mesh, h: Hoja) => { const a = m.material as THREE.MeshStandardMaterial; if (!a.map) a.needsUpdate = true; a.map = h.papel; a.userData.tinta.value = h.tinta.texture; };

function hacerPapel(c: HTMLCanvasElement, pg: Pagina | null, izq: boolean, avisa: () => void) {
  const x = c.getContext('2d')!, e = PX / H, w = c.width; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#f7f3e6'; x.fillRect(0, 0, w, PX); grano ??= fibras(); x.fillStyle = x.createPattern(grano, 'repeat')!; x.fillRect(0, 0, w, PX);
  for (let i = 0; i < 5; i++) { const a = rnd() * w, b = rnd() * PX, q = PX * (.15 + rnd() * .25), g = x.createRadialGradient(a, b, 0, a, b, q); g.addColorStop(0, `rgba(196,160,96,${.03 + rnd() * .04})`); g.addColorStop(1, 'rgba(196,160,96,0)'); x.fillStyle = g; x.fillRect(0, 0, w, PX); }
  const bo = x.createLinearGradient(0, 0, w, 0), t = 'rgba(170,128,66,.17)', o = 'rgba(170,128,66,0)'; bo.addColorStop(0, izq ? t : o); bo.addColorStop(.06, o); bo.addColorStop(.94, o); bo.addColorStop(1, izq ? o : t); x.fillStyle = bo; x.fillRect(0, 0, w, PX);
  const lo = x.createLinearGradient(izq ? w : 0, 0, izq ? 0 : w, 0); lo.addColorStop(0, 'rgba(58,36,14,.6)'); lo.addColorStop(.02, 'rgba(66,42,18,.34)'); lo.addColorStop(.07, 'rgba(80,54,26,.13)'); lo.addColorStop(.17, 'rgba(90,60,30,0)'); x.fillStyle = lo; x.fillRect(0, 0, w, PX);
  x.scale(e, e); x.lineWidth = .032; x.strokeStyle = 'rgba(70,116,196,.5)'; for (let y = ARRIBA; y < H - .6; y += RENGLON) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); } x.strokeStyle = 'rgba(214,70,82,.62)'; x.beginPath(); x.moveTo(1.45, 0); x.lineTo(1.45, H); x.stroke();
  if (!pg) return; for (const f of pg.fotos) void foto(f.src).then(im => {
    if (!im) return; x.save(); x.translate(f.x + f.w / 2, f.y + f.h / 2); x.rotate(f.giro); x.shadowColor = 'rgba(40,24,8,.5)'; x.shadowBlur = .28 * e; x.shadowOffsetX = .06 * e; x.shadowOffsetY = .1 * e; x.fillStyle = '#fdfcf8'; x.fillRect(-f.w / 2, -f.h / 2, f.w, f.h); x.shadowColor = 'transparent';
    const m = f.w * .06, l = f.w - m * 2, a = -f.w / 2 + m, b = -f.h / 2 + m; x.save(); x.beginPath(); x.rect(a, b, l, l); x.clip(); const z = f.recorte?.match(/width:([\d.]+)%.*margin:(-?[\d.]+)% 0 0 (-?[\d.]+)%/);
    if (z) { const an = l * +z[1] / 100; x.drawImage(im, a + l * +z[3] / 100, b + l * +z[2] / 100, an, an * im.height / im.width); } else { const q = Math.min(im.width, im.height); x.drawImage(im, (im.width - q) / 2, (im.height - q) / 2, q, q, a, b, l, l); }
    const br = x.createLinearGradient(a, b, a + l, b + l); br.addColorStop(0, 'rgba(255,255,255,.2)'); br.addColorStop(.4, 'rgba(255,255,255,0)'); br.addColorStop(1, 'rgba(60,30,0,.12)'); x.fillStyle = br; x.fillRect(a, b, l, l); x.restore();
    x.rotate(-.05 + f.giro); x.translate(0, -f.h / 2 + .02); x.fillStyle = 'rgba(238,222,164,.62)'; x.beginPath(); const cw = f.w * .19; x.moveTo(-cw, -.27); for (let i = 0; i < 6; i++) x.lineTo(cw + (i % 2) * .06, -.27 + i * .108); for (let i = 5; i >= 0; i--) x.lineTo(-cw - (i % 2) * .06, -.27 + i * .108); x.fill(); x.fillStyle = 'rgba(255,255,255,.22)'; x.fillRect(-cw, -.18, cw * 2, .09); x.restore(); avisa();
  });
}
/** Dibuja en la textura los tramos [i, j) de una página. */
function entintar(h: Hoja, j: number, limpia = false) { if (!h.geo && !limpia) return; const a = r.autoClear; r.autoClear = false; r.setRenderTarget(h.tinta); if (limpia) { r.setClearColor(0, 0); r.clear(); h.i = 0; VACIA.setDrawRange(0, 0); mTinta.geometry = VACIA; r.render(escTinta, camTinta); /* sin esto quedan los mipmaps de la página anterior */ } if (h.geo && j > h.i) { matTinta.uniforms.uT.value.set(W, H, PX / H); mTinta.geometry = h.geo; h.geo.setDrawRange(h.i * 6, (j - h.i) * 6); r.render(escTinta, camTinta); h.i = j; } r.setRenderTarget(null); r.autoClear = a; sucio = true; }
function hoja(n: number): Hoja {
  let h = hojas.get(n); if (h) { h.uso = ++usos; return h; }
  if (hojas.size >= 7) { h = [...hojas.values()].reduce((a, b) => a.uso < b.uso ? a : b); hojas.delete(h.n); h.geo?.dispose(); }
  else { const [c] = lienzo(Math.round(PX * W / H), PX), tinta = new THREE.WebGLRenderTarget(c.width, PX, { format: THREE.RGFormat, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 8 }); h = { n, pag: null, rec: null, geo: null, papel: deLienzo(c), tinta, i: 0, uso: 0 }; }
  const pg = paginas[n] ?? null; h.n = n; h.uso = ++usos; h.pag = pg; h.rec = pg ? recorrer(pg) : null; h.geo = h.rec ? geoTinta(h.rec) : null; const yo = h; hacerPapel(h.papel.image as HTMLCanvasElement, pg, n % 2 === 0, () => { if (yo.n === n) { yo.papel.needsUpdate = true; sucio = true; } }); h.papel.needsUpdate = true; hojas.set(n, h);
  entintar(h, escritas.has(n) ? h.rec?.n ?? 0 : 0, true); return h;
}

// ───────── montaje ─────────
function hacerBoli() {
  const g = new THREE.Group(), pon = (geo: THREE.BufferGeometry, m: THREE.Material, y: number, s = true) => { const q = new THREE.Mesh(geo, m); q.position.y = y; q.castShadow = s; g.add(q); return q; }, metal = new THREE.MeshStandardMaterial({ color: '#d9c48e', metalness: 1, roughness: .24 }), azul = new THREE.MeshStandardMaterial({ color: '#142f9e', roughness: .28 }), claro = new THREE.MeshPhysicalMaterial({ color: '#eef4fb', roughness: .06, transparent: true, opacity: .34, clearcoat: 1, clearcoatRoughness: .05, side: THREE.DoubleSide, depthWrite: false });
  pon(new THREE.SphereGeometry(.045, 12, 10), new THREE.MeshStandardMaterial({ color: '#8d97ac', metalness: 1, roughness: .2 }), .04); pon(new THREE.CylinderGeometry(.11, .045, .5, 20), metal, .29); pon(new THREE.CylinderGeometry(.2, .115, .42, 20), metal, .74); pon(new THREE.CylinderGeometry(.4, .21, 1.15, 24), azul, 1.5); pon(new THREE.CylinderGeometry(.13, .13, 10.4, 14), new THREE.MeshStandardMaterial({ color: '#17258a', roughness: .35 }), 6.7); pon(new THREE.CylinderGeometry(.42, .42, 10.6, 6, 1), claro, 7.3); pon(new THREE.CylinderGeometry(.36, .4, .55, 20), azul, 12.8); return g;
}
function montar() {
  r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1;
  esc = new THREE.Scene(); esc.background = new THREE.Color('#120b07'); const pm = new THREE.PMREMGenerator(r); esc.environment = pm.fromScene(new RoomEnvironment(), .04).texture; esc.environmentIntensity = .3; pm.dispose(); cam = new THREE.PerspectiveCamera(27, 1, 5, 260);
  luz = new THREE.DirectionalLight('#fff0db', 2.8); luz.position.set(20, 31, -17); luz.castShadow = true; luz.shadow.mapSize.setScalar(MOVIL_LIBRO ? 1024 : 2048); const s = luz.shadow.camera; s.left = s.bottom = -26; s.right = s.top = 26; s.near = 5; s.far = 90; luz.shadow.bias = -.0006; luz.shadow.normalBias = .035; luz.shadow.radius = 4.5; esc.add(luz, luz.target); const relleno = new THREE.DirectionalLight('#a9c2ff', .34); relleno.position.set(-20, 24, 22); esc.add(relleno);
  const mesa = new THREE.Mesh(new THREE.PlaneGeometry(130, 100), new THREE.MeshStandardMaterial({ map: madera(), roughness: .5, envMapIntensity: .55 })); mesa.rotation.x = -Math.PI / 2; mesa.position.y = -.24; mesa.receiveShadow = true; esc.add(mesa);
  const mapa = new THREE.Mesh(new THREE.PlaneGeometry(50, 50 * MUNDO.h / MUNDO.w), new THREE.MeshStandardMaterial({ map: carta(), color: '#c9bfae', roughness: .95, envMapIntensity: .4 })); mapa.rotation.set(-Math.PI / 2, 0, .1); mapa.position.set(3, -.225, -1.4); mapa.receiveShadow = true; esc.add(mapa);
  cara = { I: new Cara(true), D: new Cara(false), F: new Cara(false), T: new Cara(true) }; const pagina = (c: Cara) => { const m = new THREE.Mesh(c.g, matPapel()); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; esc.add(m); return m; }; mI = pagina(cara.I); mD = pagina(cara.D); mF = pagina(cara.F); mT = pagina(cara.T);
  const [cc, x] = lienzo(64, 128); x.fillStyle = '#efe5cb'; x.fillRect(0, 0, 64, 128); for (let y = 0; y < 128; y += 2) { x.fillStyle = `rgba(110,82,44,${.1 + rnd() * .35})`; x.fillRect(0, y, 64, 1); } const mc = new THREE.MeshStandardMaterial({ map: deLienzo(cc, [1, 1]), roughness: .95, side: THREE.DoubleSide }); cI = new Canto(); cD = new Canto(); mcI = new THREE.Mesh(cI.g, mc); mcD = new THREE.Mesh(cD.g, mc); for (const m of [mcI, mcD]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; esc.add(m); }
  boli = hacerBoli(); esc.add(boli); gTapa = new THREE.Group(); esc.add(gTapa);
}
function tapas() {
  gTapa.clear(); gBajo?.removeFromParent(); lomo?.removeFromParent(); const A = W + .42, B = H + .7, tela = new THREE.MeshStandardMaterial({ color: '#1b2b66', roughness: .82, envMapIntensity: .5 }), [c, o] = telaTapa(720, Math.round(720 * B / A), true), cu = new THREE.MeshStandardMaterial({ map: c, metalnessMap: o, metalness: 1, roughness: .62, envMapIntensity: 1.7, bumpMap: c, bumpScale: 1.2 });
  const g = new THREE.BoxGeometry(A, .2, B), t = new THREE.Mesh(g, [tela, tela, cu, tela, tela, tela]); t.position.set(A / 2, .1, 0); t.castShadow = t.receiveShadow = true; gTapa.add(t); gBajo = new THREE.Mesh(g, tela); gBajo.position.set(A / 2, -.12, 0); gBajo.castShadow = gBajo.receiveShadow = true; lomo = new THREE.Mesh(new THREE.BoxGeometry(1, 1, B), tela); lomo.castShadow = lomo.receiveShadow = true; esc.add(gBajo, lomo);
}

// ───────── colocar todo según el momento ─────────
const total = () => Math.ceil(paginas.length / 2), capa = (q: number) => GRUESO * (.1 + .62 * q / Math.max(1, total() - 1));
function colocar() {
  const v = vuelta, e = v ? suave(v.p) : 0, q = v ? mix(v.de, v.de + v.d, e) : k, ap = tapa, TI = ap < 1 ? capa(0) * lim(ap * 2 - 1, 0, 1) : capa(q), TD = GRUESO - TI;
  trazar(zD, W, s => caida(s, TD, W)); trazar(zI, W, s => Math.PI - caida(s, TI, W)); cara.D.pon(zD); cara.I.pon(zI); cD.pon(zD); cI.pon(zI); const abre = ap > .5; mI.visible = mcI.visible = abre && !(v && v.de < 0 && v.p < .5) || (ap >= 1 && !v);
  mF.visible = mT.visible = !!v || ap < 1; if (mF.visible) { const p = v ? (v.d > 0 ? v.p : 1 - v.p) : 0; trazar(zH, W, s => { const l = .5, w = suave(lim(p * (1 + l) - l * (1 - s / W), 0, 1)); return mix(caida(s, TD, W), Math.PI - caida(s, TI, W), w); }, .03); cara.F.pon(zH, .012); cara.T.pon(zH, .012); }
  const g = suave(ap), c = gTapa; c.rotation.z = Math.PI * g; c.position.set(-.12 * (1 - g), mix(GRUESO + .16, -.02, g), 0); lomo.scale.set(mix(.2, .5, g), mix(GRUESO + .56, .2, g), 1); lomo.position.set(mix(-.12, 0, g), mix(GRUESO / 2 - .02, -.12, g), 0);
}
function encuadrar() {
  const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 2); r.setPixelRatio(d); r.setSize(w, h, false); cam.aspect = w / h; const t = Math.tan(cam.fov * Math.PI / 360), barra = una ? 118 : 96, an = una ? W * 1.05 : W * 2 + 1.7; mirar = Math.max((H + .5) / (2 * t * (1 - barra / h)), an / (2 * t * cam.aspect)); cam.updateProjectionMatrix(); sucio = true;
}
let camX = 0; const destinoX = () => tapa < 1 ? mix(W / 2, una ? -W / 2 : 0, suave(tapa)) : una ? (lado ? W / 2 : -W / 2) : 0;
function camara() { const i = una ? .06 : .16, z = una ? .15 : .35; cam.position.set(camX, mirar * Math.cos(i), mirar * Math.sin(i) + z); cam.lookAt(camX, .4, z); }
/** Un punto de la página n, en el mundo. */
function enPagina(n: number, x: number, y: number, o: THREE.Vector3) { const izq = n % 2 === 0, c = izq ? zI : zD, f = lim((izq ? W - x : x) / W * N, 0, N - .001), i = Math.floor(f), t = f - i; return o.set(mix(c.x[i], c.x[i + 1], t), mix(c.y[i], c.y[i + 1], t), y - H / 2); }

// ───────── escribir ─────────
const visibles = () => una ? [k * 2 + lado] : [k * 2, k * 2 + 1];
function toca() { escribe = visibles().find(n => paginas[n] && !escritas.has(n)) ?? -1; tEsc = -.22; if (escribe >= 0 && (QUIETO || pendiente)) acabar(); pendiente = false; mandos(); }
function acabar() { for (const n of visibles()) if (paginas[n] && !escritas.has(n)) { const h = hoja(n); entintar(h, h.rec!.n); escritas.set(n, 1); } escribe = -1; mandos(); }
let nodo = 0; const objetivo = new V3(), dirO = new V3();
function avanzar(dt: number) {
  if (escribe >= 0 && tapa >= 1 && !vuelta) {
    const h = hoja(escribe), q = h.rec!; tEsc += dt; if (tEsc <= 0) nodo = 0; while (nodo < q.t.length - 1 && q.t[nodo + 1] <= tEsc) nodo++; if (tEsc > 0) entintar(h, q.seg[nodo]);
    const j = Math.min(nodo + 1, q.t.length - 1), f = q.t[j] > q.t[nodo] ? lim((tEsc - q.t[nodo]) / (q.t[j] - q.t[nodo]), 0, 1) : 0, x = mix(q.x[nodo], q.x[j], f), y = mix(q.y[nodo], q.y[j], f); enPagina(escribe, x, y, objetivo); if (q.aire[j] && tEsc > 0) objetivo.y += Math.sin(Math.PI * f) * Math.min(.5, Math.hypot(q.x[j] - q.x[nodo], q.y[j] - q.y[nodo]) * .22); if (tEsc < 0) objetivo.y += -tEsc * 5;
    const u = tEsc < 0 ? 1 - Math.exp(-dt * 17) : tEsc < .08 ? 1 - Math.exp(-dt * 60) : 1; punta.lerp(objetivo, u); if (tEsc > 0 && !q.aire[j]) punta.y = objetivo.y; dirO.copy(dirEsc); dirO.x += Math.sin(tiempo * 2.1) * .035 + (x / W - .5) * .1; dirO.z += Math.sin(tiempo * 1.7) * .03; dirO.normalize(); qb.setFromUnitVectors(ARRIBA_Y, dirO); qa.slerp(qb, 1 - Math.exp(-dt * 9));
    if (tiempo - ultimoRoce > .085 && !q.aire[j] && tEsc > 0) { ultimoRoce = tiempo; E.reproducir('trazo'); }
    if (tEsc > q.dura + .08) { entintar(h, q.n); escritas.set(escribe, 1); toca(); } sucio = true;
  } else { reposo.set(tapa > 0 ? -W - 1.9 : -2.1, .22, -6.4); if (una && tapa >= 1) reposo.set((lado ? 0 : -1) * W - 3.4, 1.8, 0); /* el boli es de zurdo: descansa a la izquierda */ const d = punta.distanceTo(reposo); if (d > .01) { const u = 1 - Math.exp(-dt * 5); punta.lerp(reposo, u); if (d > 2) punta.y = Math.max(punta.y, Math.min(3.2, d * .3)); qb.setFromUnitVectors(ARRIBA_Y, dirRep); qa.slerp(qb, u); sucio = true; } }
  boli.position.copy(punta); boli.quaternion.copy(qa);
}
function vestir() { const v = vuelta; if (tapa < 1 || !v) { const a = Math.max(0, k); viste(mI, hoja(a * 2)); viste(mD, hoja(a * 2 + 1)); if (tapa < 1) { viste(mF, hoja(-1)); viste(mT, hoja(a * 2)); viste(mD, hoja(tapa ? a * 2 + 1 : -1)); } return; }
  const a = v.d > 0 ? v.de : v.de - 1; viste(mI, a < 0 ? hoja(-1) : hoja(a * 2)); viste(mF, hoja(a < 0 ? -1 : a * 2 + 1)); viste(mT, hoja(a * 2 + 2)); viste(mD, hoja(a * 2 + 3)); }
function pasar(d: number) {
  if (!listo || vuelta || tapa < 1) return; if (una && lado + d >= 0 && lado + d <= 1 && paginas[k * 2 + lado + d]) { if (escribe >= 0) acabar(); lado += d; return toca(); }
  if (k + d < 0 || k + d >= total()) return; if (escribe >= 0) acabar(); vuelta = { d, p: 0, dura: QUIETO ? .01 : .8, de: k }; if (una) lado = d > 0 ? 0 : 1; vestir(); E.reproducir('hoja'); mandos();
}
function cuadro(ahora: number) {
  if (!abierto) return; requestAnimationFrame(cuadro); const dt = Math.min(.05, (ahora - antes) / 1000); antes = ahora; tiempo += dt; if (!listo) return;
  if (tapa < 1) { if (esperaTapa > 0) esperaTapa -= dt; else { const a = tapa; tapa = QUIETO ? 1 : Math.min(1, tapa + dt / .9); if (a === 0) E.reproducir('hoja'); } sucio = true; if (tapa >= 1) { k = 0; vuelta = { d: 1, p: 0, dura: QUIETO ? .01 : .7, de: -1 }; vestir(); E.reproducir('hoja'); } }
  else if (vuelta) { vuelta.p = Math.min(1, vuelta.p + dt / vuelta.dura); sucio = true; if (vuelta.p >= 1) { k = vuelta.de + vuelta.d; vuelta = null; vestir(); toca(); } }
  const x = destinoX(); if (Math.abs(x - camX) > .002) { camX += (x - camX) * (1 - Math.exp(-dt * 4.2)); sucio = true; } avanzar(dt); if (!sucio) return; sucio = false; colocar(); camara(); r.render(esc, cam);
}
let esperaTapa = .5, pendiente = false, volver: HTMLElement | null = null;   // pendiente: Enter pulsado mientras gira la hoja; volver: a quién devolver el foco

// ───────── mandos ─────────
const $l = <T extends HTMLElement>(s: string) => raiz.querySelector<T>(s)!;
function mandos() { const n = una ? k * 2 + lado + 1 : k + 1, t = una ? paginas.length : total(); $l('.lb-n').textContent = `${Math.max(1, n)} / ${t}`; $l<HTMLButtonElement>('.lb-a').disabled = n <= 1; $l<HTMLButtonElement>('.lb-s').disabled = n >= t; $l('.lb-salta').style.visibility = escribe >= 0 ? 'visible' : 'hidden'; const a = document.activeElement as HTMLButtonElement | null; if (a && a !== raiz && raiz.contains(a) && (a.disabled || a.style.visibility === 'hidden')) raiz.focus({ preventScroll: true }); }
const enlaceEn = (cx: number, cy: number) => { if (!listo || vuelta || tapa < 1) return null; v2.set(cx / innerWidth * 2 - 1, 1 - cy / innerHeight * 2); rayo.setFromCamera(v2, cam); const q = rayo.intersectObjects([mI, mD])[0]; if (!q?.uv) return null; const n = k * 2 + (q.object === mD ? 1 : 0), x = q.uv.x * W, y = (1 - q.uv.y) * H; return { n, x, y, l: paginas[n]?.enlaces.find(l => escritas.has(n) && x > l.x && x < l.x + l.w && y > l.y && y < l.y + l.h) }; };
function textos() { $l('.lb-cierra').innerHTML = L('▶ BACK TO SEA'); $l('.lb-salta').textContent = L(una ? 'SKIP' : 'SKIP [SPACE]'); $l('.lb-idioma').innerHTML = document.getElementById('bIdioma')!.innerHTML; }
function componerTodo() { una = innerWidth / innerHeight < 1; W = una ? 12.2 : 14.4; PX = Math.min(2048, Math.max(1100, Math.round(innerHeight * Math.min(devicePixelRatio || 1, 2) * 1.12))); for (const h of hojas.values()) { h.geo?.dispose(); h.papel.dispose(); h.tinta.dispose(); } hojas.clear(); escritas.clear(); azar = 7; paginas = componer(W); idiomaPuesto = document.documentElement.lang; tapas(); }

export async function abrirLibro(el: HTMLElement, cerrar: () => void) {
  alCerrar = cerrar; abierto = true;
  if (!raiz) {
    raiz = el; el.tabIndex = -1; el.addEventListener('mousedown', e => { if ((e.target as HTMLElement).closest('button')) e.preventDefault(); });   // un clic no deja el foco en el botón: si no, Enter lo repetiría
    el.innerHTML = '<canvas aria-hidden="true"></canvas><p class="lb-carga"></p><div class="lb-arriba"><button class="chip lb-cierra"></button><span></span><button class="chip lb-idioma" title="English / Español"></button></div><div class="lb-abajo"><button class="chip lb-a" aria-label="Previous page">◀</button><span class="chip lb-n" aria-live="polite"></span><button class="chip lb-s" aria-label="Next page">▶</button><button class="chip lb-salta"></button></div>'; cv = el.querySelector('canvas')!;
    $l('.lb-cierra').onclick = () => alCerrar(); $l('.lb-a').onclick = () => pasar(-1); $l('.lb-s').onclick = () => pasar(1); $l('.lb-salta').onclick = acabar; $l('.lb-idioma').onclick = () => { document.getElementById('bIdioma')!.click(); };
    let x0 = 0, y0 = 0; cv.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; }); cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') cv.style.cursor = enlaceEn(e.clientX, e.clientY)?.l ? 'pointer' : 'default'; });
    cv.addEventListener('pointerup', e => { const dx = e.clientX - x0; if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(e.clientY - y0)) return pasar(dx < 0 ? 1 : -1); if (Math.abs(dx) > 9) return; const q = enlaceEn(e.clientX, e.clientY); if (q?.l) return void window.open(q.l.href, '_blank', 'noopener'); if (escribe >= 0) return acabar(); if (q) pasar(una ? (e.clientX > innerWidth / 2 ? 1 : -1) : q.n % 2 ? 1 : -1); });
    addEventListener('resize', () => { if (!abierto || !listo) return; const u = innerWidth / innerHeight < 1; if (u !== una) rehacer(); else encuadrar(); });
  }
  const act = document.activeElement as HTMLElement | null; volver = act?.matches(':focus-visible') ? act : null; act?.blur(); el.focus({ preventScroll: true }); pendiente = false;
  $l('.lb-carga').textContent = L('OPENING THE LOGBOOK...'); el.classList.add('abierto');
  if (!r) { const T = 'ABCabc ÁÉñ¿ “’—0123'; await Promise.all([document.fonts.load(`100px ${LETRA}`, T), document.fonts.load('700 60px "Bricolage Grotesque"', T)]); await new Promise(q => requestAnimationFrame(() => setTimeout(q, 30))); montar(); componerTodo(); punta.set(-2.1, .22, -6.4); qa.setFromUnitVectors(ARRIBA_Y, dirRep); }
  else if (idiomaPuesto !== document.documentElement.lang || (innerWidth / innerHeight < 1) !== una) componerTodo();
  k = 0; lado = 0; tapa = 0; vuelta = null; escribe = -1; punta.set(-2.1, .22, -6.4); esperaTapa = .3; camX = W / 2; textos(); encuadrar(); hoja(-1); hoja(0); hoja(1); vestir(); colocar(); camara(); await r.compileAsync(esc, cam); r.render(esc, cam); el.classList.add('listo'); mandos(); if (!abierto) return; listo = true; antes = performance.now(); sucio = true; requestAnimationFrame(cuadro);
}
export function rehacer() { if (!abierto || !listo) return; const q = una ? k * 2 + lado : k * 2; componerTodo(); k = Math.min(total() - 1, q >> 1); lado = una ? q & 1 : 0; vuelta = null; tapa = 1; camX = destinoX(); textos(); encuadrar(); vestir(); toca(); }
export function cerrarLibro() { if (!raiz) return; abierto = listo = false; raiz.classList.remove('abierto', 'listo'); raiz.blur(); volver?.focus({ preventScroll: true }); volver = null; }
export function teclaLibro(t: string, repetida = false) { const sigue = t === ' ' || t === 'enter' || t === 'e'; if (sigue && repetida) return true; if (t === 'arrowright' || t === 'd' || t === 'pagedown') pasar(1); else if (t === 'arrowleft' || t === 'a' || t === 'pageup') pasar(-1); else if (sigue) { if (!listo || vuelta || tapa < 1) pendiente = true; else escribe >= 0 ? acabar() : pasar(1); } else return false; return true; }
export const estadoLibro = () => ({ k, lado, una, escribe, tEsc, tapa, vuelta: !!vuelta, paginas: paginas.length, hojas: hojas.size, dura: hojas.get(escribe)?.rec?.dura, nodo });
