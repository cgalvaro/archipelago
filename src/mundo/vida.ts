// Lo que se mueve fuera de las islas: estela, gaviotas, delfines, niebla, ruta de luces, muelles, trofeos y paseantes.
import * as THREE from 'three';
import { M, Obra } from '../motor/obra';
import { matBruma, matMundo } from '../motor/materiales';
import { E, QUIETO, SITIOS, sitioDe, type Sitio } from '../estado';
import { RUTA } from '../contenido/contenido';
import { SUELO, altura, azar, campoBarco } from './mapa';
import { geoFigurante } from './gente';

const malla = (o: Obra, sombra = true) => { const m = new THREE.Mesh(o.geometria(), matMundo); m.castShadow = m.receiveShadow = sombra; return m; };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), _c = new THREE.Color();
const sua = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function muelle(s: Sitio) {
  const o = new Obra(), y0 = 4.6, L = s.muelle.z - 21 - s.cabeza.z, z0 = s.cabeza.z - s.z - 6, n = Math.round((L + 8) / 3);
  for (let k = 0; k < n; k++) o.caja(0, y0 - (k % 3) * .12, z0 + k * 3, 14, 1.4, 2.6, ['#b98a5a', '#a9774a', '#c49765'][k % 3], { mat: M.tabla });
  for (const x of [-7.4, 7.4]) { for (let z = 6; z < L + 8; z += 14) { o.cil(x, -9, z0 + z, 1.3, 17, '#5b3b1c', { n: 6 }); o.cil(x, 8, z0 + z, 1.6, .7, '#eef2ff', { n: 6 }); if (z + 14 < L + 8) o.barra([x, 7, z0 + z], [x, 7, z0 + z + 14], .5, '#d9c9a3'); } }
  o.caja(-9.4, y0 + 1, z0 + L - 6, 1.2, 15, 1.2, '#3b2a20'); o.caja(-7.6, y0 + 15, z0 + L - 6, 4, .9, .9, '#3b2a20'); o.caja(-6.4, y0 + 11.4, z0 + L - 6, 2.4, 3.2, 2.4, '#ffcf70', { luz: -.7 });
  o.cil(4.4, y0 + 1.4, z0 + 5, 2, 3.8, '#8a5a2b', { n: 8 }); o.caja(4.2, y0 + 1.4, z0 + 11, 4, 3.4, 4, '#c99a5a', { mat: M.tabla }); o.caja(-4.6, y0 + 1.4, z0 + 7, 3.4, 2.4, 3.4, '#b07f45', { mat: M.tabla });
  o.casco(-19, .2, z0 + L - 8, 19, 7.5, 3, '#3f7fc4', { franja: '#eef2ff' }); o.barra([-8, 5, z0 + L - 12], [-16, 3, z0 + L - 6], .4, '#d9c9a3');                   // bote amarrado
  const m = malla(o); m.position.set(s.x, 0, s.z); return m;
}
function copa() { const o = new Obra(), c = '#ffd23f', l = { luz: -.55 }; o.caja(0, 0, 0, 5, 1.4, 5, '#c98a12', l); o.caja(0, 1.4, 0, 1.6, 3, 1.6, c, l); o.cil(0, 4.4, 0, 1.6, 5, c, { ...l, n: 8, r2: 3.6 }); for (const s of [1, -1]) { o.caja(s * 4.4, 7.6, 0, 2.2, .9, .9, c, l); o.caja(s * 5.2, 5.4, 0, .9, 2.8, .9, c, l); o.caja(s * 3.8, 5, 0, 2, .9, .9, c, l); } return o; }

export class Vida {
  grupo = new THREE.Group(); private est: THREE.InstancedMesh; private gotas: { x: number; z: number; vx: number; vz: number; t: number; e: number }[] = [];
  private gav: { g: THREE.Group; a: THREE.Mesh; b: THREE.Mesh; x: number; z: number; f: number; ox: number; oz: number; dx: number; dz: number }[] = []; private del: { m: THREE.Mesh; t: number; x: number; z: number; a: number }[] = [];
  private nub: THREE.InstancedMesh; private pufs: { x: number; y: number; z: number; r: number; f: number }[] = []; private ruta: THREE.InstancedMesh[] = [];
  private copas: { m: THREE.Mesh; n: number; s: Sitio; k: number }[] = []; private marca: THREE.Mesh; flecha: THREE.Mesh; private pas: { m: THREE.Mesh; s: Sitio; a: [number, number]; b: [number, number]; f: number; v: number }[] = [];
  noReflejar: THREE.Object3D[] = [];

  constructor(private sobra: number) {
    const e = new Obra(); e.caja(0, 0, 0, 1, .25, 1, '#ffffff'); this.est = new THREE.InstancedMesh(e.geometria(), matMundo, 260); this.est.frustumCulled = false; this.est.count = 0; this.grupo.add(this.est); this.noReflejar.push(this.est);
    for (let k = 0; k < 9; k++) { const g = new THREE.Group(), c = new Obra(); c.caja(0, 0, 0, 1.4, 1.2, 5, '#ffffff'); c.caja(0, .4, 2.8, 1.1, 1.1, 1.3, '#ffffff'); c.caja(0, .4, 3.8, .6, .5, 1, '#ff9f1c'); g.add(malla(c));
      const ala = (s: number) => { const w = new Obra(); w.caja(s * 2.2, 0, .3, 4.4, .4, 2, '#ffffff'); w.caja(s * 5.2, .1, 0, 2.4, .4, 1.4, '#8b94b8'); const m = malla(w); g.add(m); return m; }; const x = 200 + azar(k, 3) * 1800, z = 150 + azar(k, 4) * 1000; this.gav.push({ g, a: ala(-1), b: ala(1), x, z, ox: x, oz: z, f: k * 1.7, dx: 0, dz: 0 }); this.grupo.add(g); }
    for (let k = 0; k < 3; k++) { const o = new Obra(), c = '#5f7fb8', p = '#dfe9ff'; for (let i = 0; i < 9; i++) { const t = i / 8, r = 2.5 * Math.sin(Math.PI * (.12 + t * .8)), y = -Math.pow(t - .5, 2) * 9; o.caja(0, y, (t - .5) * 17, r * 1.7, r * 1.5, 2.4, c); o.caja(0, y - .5, (t - .5) * 17, r * 1.2, r * .7, 2.3, p); } o.caja(0, 2.6, -1, .7, 2.8, 2.6, c); o.caja(0, -2, -9, 7, .7, 2.4, c); o.caja(0, -1.4, 9.4, 1.3, .9, 2.6, c); const m = malla(o); m.visible = false; this.del.push({ m, t: -4 - k * .45, x: 0, z: 0, a: 0 }); this.grupo.add(m); }
    // la niebla de «My startup»: bolas de nube que se apartan cuando te acercas
    const F = sitioDe('startup'), n = Math.round(120 * (.5 + sobra * .5));
    this.nub = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), matBruma, n); this.nub.frustumCulled = false; this.nub.renderOrder = 6; this.grupo.add(this.nub);
    for (let k = 0; k < n; k++) { const a = k * 2.399, d = Math.sqrt((k + .5) / n) * 1.12; this.pufs.push({ x: F.x + Math.cos(a) * d * 178, z: F.z - 8 + Math.sin(a) * d * 138, y: 5 + azar(k, 1) * 26 * (1.3 - d) + (d < .7 ? 22 : 0), r: 24 + azar(k, 2) * 24, f: azar(k, 9) * 6.28 }); }
    const r = [new Obra(), new Obra()]; r[0].caja(0, 0, 0, 7, .5, 1.7, '#ffffff', { luz: -.25 }); r[1].cil(0, -.4, 0, 2.6, 2.4, '#e2574c', { n: 8, r2: 1.9 }); r[1].caja(0, 2, 0, .9, 4, .9, '#eef2ff'); r[1].caja(0, 6, 0, 1.8, 1.8, 1.8, '#ffd23f', { luz: -1 });
    const pt: [number, number, number][][] = [[], [], [], []];
    for (let k = 0; k + 1 < RUTA.length; k++) { const a = sitioDe(RUTA[k]), b = sitioDe(RUTA[k + 1]), d = Math.hypot(b.x - a.x, b.z - a.z), c = 60, nx = -(b.z - a.z) / d, nz = (b.x - a.x) / d; for (let s = 0, j = 0; s < d; s += 13, j++) { const t = s / d, w = Math.sin(t * Math.PI) * c, x = a.x + (b.x - a.x) * t + nx * w, z = a.z + (b.z - a.z) * t + nz * w; if (campoBarco(x, z) > -.5) continue; const an = -Math.atan2(b.z - a.z + nz * Math.cos(t * Math.PI) * Math.PI * c / d * d * .33, b.x - a.x + nx * Math.cos(t * Math.PI) * Math.PI * c * .33); pt[j % 9 === 4 ? 3 : j % 3].push([x, z, an]); } }
    pt.forEach((l, i) => { const m = new THREE.InstancedMesh(r[i === 3 ? 1 : 0].geometria(), matMundo, Math.max(1, l.length)); m.count = l.length; l.forEach(([x, z, a], j) => m.setMatrixAt(j, _m.compose(_p.set(x, .35, z), _q.setFromAxisAngle(Y, a), _s.set(1, 1, 1)))); m.frustumCulled = false; this.ruta.push(m); this.grupo.add(m); if (i < 3) this.noReflejar.push(m); });
    for (const s of SITIOS) { this.grupo.add(muelle(s)); s.tr.forEach((t, k) => { const m = malla(copa()); this.copas.push({ m, n: t, s, k }); this.grupo.add(m); }); }
    const mk = new Obra(); for (let k = 0; k < 4; k++) mk.en(0, 0, 0, k * Math.PI / 2, () => mk.caja(6, 0, 0, 5, .6, 1.6, '#ffd23f', { luz: -.8 })); this.marca = malla(mk, false); this.grupo.add(this.marca); this.noReflejar.push(this.marca);
    const fl = new Obra(); for (let k = 0; k < 5; k++) fl.caja(0, k * 1.5, 0, 1.6 + k * 1.9, 1.5, 1.6 + k * 1.9, '#ffd23f', { luz: -.75 }); fl.caja(0, 7.5, 0, 3.4, 6, 3.4, '#ffd23f', { luz: -.75 }); this.flecha = malla(fl, false); this.flecha.visible = false; this.grupo.add(this.flecha);
  }
  /** Paseantes de una isla, cuando ya está construida. */
  poblar(s: Sitio) { const v = E.vivas[s.id]; if (!v || s.id === 'startup') return; const R = ['#3d6be0', '#e0536b', '#ffd23f', '#58c08a', '#eef2ff'], P = ['#2a1a12', '#7a4a22', '#c9a24a']; let n = 0;
    for (const [a, b] of v.hecha.paseos.slice(0, this.sobra > .6 ? 3 : 2)) { const m = new THREE.Mesh(geoFigurante(R[(n + s.k) % 5], P[n % 3]), matMundo); m.castShadow = true; v.grupo.add(m); this.pas.push({ m, s, a, b, f: azar(n, s.k) * 2, v: .8 + azar(n, 4) * .5 }); n++; } }

  animar(t: number, dt: number) {
    const p = E.barco, v = Math.hypot(p.vx, p.vz), fx = Math.cos(p.a), fz = Math.sin(p.a);
    if (E.fase !== 'inicio' && v > 14) for (const l of [-1, 1]) if (Math.random() < v / 105 * dt * 60 && this.gotas.length < 250) { const q = Math.random() < .55; this.gotas.push(q ? { x: p.x - fx * 15 - fz * l * 3.5, z: p.z - fz * 15 + fx * l * 3.5, vx: -fz * l * 4, vz: fx * l * 4, t: 0, e: 3.4 } : { x: p.x + fx * 13 - fz * l * 4, z: p.z + fz * 13 + fx * l * 4, vx: -fz * l * 16 + p.vx * .2, vz: fx * l * 16 + p.vz * .2, t: .25, e: 2.6 }); }
    this.gotas = this.gotas.filter(g => (g.t += dt) < 2.1); this.gotas.forEach((g, i) => { g.x += g.vx * dt; g.z += g.vz * dt; const e = g.e * (g.t < .2 ? .5 + g.t * 2.5 : 1 - (g.t - .2) / 2.1); this.est.setMatrixAt(i, _m.compose(_p.set(Math.round(g.x), .3, Math.round(g.z)), _q.identity(), _s.set(e, 1, e))); this.est.setColorAt(i, _c.setRGB(1, 1, 1).lerp(_c2, Math.min(1, g.t / 2))); }); this.est.count = this.gotas.length; this.est.instanceMatrix.needsUpdate = true; if (this.est.instanceColor) this.est.instanceColor.needsUpdate = true;
    for (const g of this.gav) { const dx = g.x - p.x, dz = g.z - p.z, d = Math.hypot(dx, dz) || 1, x0 = g.x, z0 = g.z; if (d < 60) { g.x += dx / d * 95 * dt; g.z += dz / d * 95 * dt; } else { g.f += dt * .4; g.x += (g.ox + Math.cos(g.f) * 70 - g.x) * dt * .6; g.z += (g.oz + Math.sin(g.f * 1.3) * 40 - g.z) * dt * .6; }
      g.g.position.set(g.x, 62 + Math.sin(g.f * 2) * 8, g.z); if (Math.hypot(g.x - x0, g.z - z0) > .01) g.g.rotation.y = Math.atan2(g.x - x0, g.z - z0); const w = Math.sin(t * 7 + g.f * 3) * (Math.sin(t * .6 + g.f) > .2 ? .2 : .6); g.a.rotation.z = -w; g.b.rotation.z = w; }
    if (!QUIETO && E.fase === 'mar' && !E.charla) for (const d of this.del) { d.t += dt; if (d.t > 1.5) { d.t = -9 - Math.random() * 9; d.m.visible = false; } if (d.t < 0) continue; if (!d.m.visible) { const l = this.del[0].x && d !== this.del[0] && this.del[0].t > 0 ? this.del[0] : null; d.a = p.a + (Math.random() - .5) * .4; d.x = l ? l.x + (Math.random() - .5) * 30 : p.x + fx * 90 - fz * (Math.random() < .5 ? 70 : -70); d.z = l ? l.z + 16 : p.z + fz * 90 + fx * (Math.random() < .5 ? 70 : -70); if (campoBarco(d.x, d.z) > -1.1) { d.t = -3; continue; } d.m.visible = true; for (let k = 0; k < 8; k++) this.gotas.push({ x: d.x, z: d.z, vx: (Math.random() - .5) * 30, vz: (Math.random() - .5) * 30, t: 0, e: 2.6 }); }
      const u = d.t / 1.5; d.m.position.set(d.x + Math.cos(d.a) * u * 52, -7 + Math.sin(u * Math.PI) * 24, d.z + Math.sin(d.a) * u * 52); d.m.rotation.set(-Math.cos(u * Math.PI) * 1.05, Math.PI / 2 - d.a, 0, 'YXZ'); }
    const cerca = E.fase === 'mar'; this.pufs.forEach((n, i) => { const d = cerca ? Math.hypot(n.x - p.x, n.z - p.z) : 999, F = sitioDe('startup'), dentro = E.cerca === F ? 0 : 1, a = Math.min(sua(80, 210, d), dentro ? 1 : sua(150, 215, Math.hypot(n.x - F.x, (n.z - F.z) * 1.25))); const e = (n as any).e = ((n as any).e ?? 1) + (a - ((n as any).e ?? 1)) * Math.min(1, dt * 2.2); this.nub.setMatrixAt(i, _m.compose(_p.set(n.x + Math.sin(t * .13 + n.f) * 14, n.y, n.z + Math.cos(t * .1 + n.f) * 6), _q.identity(), _s.set(n.r, n.r * e + .001, n.r))); }); this.nub.instanceMatrix.needsUpdate = true;
    const f = Math.floor(t * 3) % 3; for (let k = 0; k < 3; k++) this.ruta[k].visible = E.fase !== 'inicio' && k !== f; this.ruta[3].visible = E.fase !== 'inicio';
    for (const c of this.copas) { c.m.visible = !E.ganados.has(c.n) && E.fase === 'mar'; if (!c.m.visible) continue; const x = c.s.x + (c.k - (c.s.tr.length - 1) / 2) * 24, z = c.s.cabeza.z - 16; c.m.position.set(x, altura(x, z) + 15 + Math.sin(t * 2.4 + c.k) * 1.6, z); c.m.rotation.y = t * 1.8 + c.k; c.m.scale.setScalar(1.25); }
    const d = E.destino; this.marca.visible = !!d && E.fase === 'mar'; if (d) { this.marca.position.set(d.x, Math.max(.4, altura(d.x, d.z) + .6), d.z); this.marca.scale.setScalar(1 + Math.sin(t * 8) * .18); this.marca.rotation.y = t; }
    for (const a of this.pas) { const v2 = E.vivas[a.s.id]; if (!v2?.grupo.visible) continue; a.f += dt * a.v * 11 / Math.max(20, Math.hypot(a.b[0] - a.a[0], a.b[1] - a.a[1])); const u = a.f % 2, w = u < 1 ? u : 2 - u, sg = u < 1 ? 1 : -1; let x = a.s.x + a.a[0] + (a.b[0] - a.a[0]) * w, z = a.s.z + a.a[1] + (a.b[1] - a.a[1]) * w + Math.sin(a.v * 90) * 5;
      // cuando charlas, los paseantes rodean al grupo en vez de cruzarlo
      if (E.charla?.isla.id === a.s.id) for (const q of [E.alvaro, E.yo]) { const ex = x - q.x + (a.v > 1 ? 3 : -3), ez = (z - q.z) * .8, d = Math.hypot(ex, ez) || 1; if (d < 24) { x += ex / d * (24 - d); z += ez / d * (24 - d) * .5; } }
      a.m.position.set(x, altura(x, z) + Math.abs(Math.sin(t * 7 * a.v)) * .9, z); a.m.rotation.set(0, Math.atan2((a.b[0] - a.a[0]) * sg, (a.b[1] - a.a[1]) * sg), Math.sin(t * 7 * a.v) * .09); }
  }
}
const _c2 = new THREE.Color('#6f93f0');
export { SUELO };
