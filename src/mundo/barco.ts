// El barco del visitante: cómo se ve y cómo navega. Las constantes de B son la «sensación» y vienen del prototipo.
import * as THREE from 'three';
import { M, Obra } from '../motor/obra';
import { matMundo } from '../motor/materiales';
import { E, QUIETO } from '../estado';
import { MUNDO, campoBarco, normal } from './mapa';

export const B = { empuje: 158, roceProa: 1.45, roceBanda: 5, giro: 2.9 }, COSTA = -.3;
const lim = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function hacerBarco() {
  const g = new THREE.Group(), o = new Obra(), W = '#eef2ff';
  o.casco(0, 0, 0, 34, 12.5, 6.4, '#a5552f', { franja: '#f4ead2', cubierta: '#dca768', borda: '#4a2a16' });
  o.caja(0, 4.6, -10.5, 8.4, 5.4, 8, '#e9d3a4', { mat: M.tabla }); o.caja(0, 10, -10.5, 9.8, 1.2, 9.4, '#7a3324', { mat: M.tabla });                 // camarote
  for (const x of [-2.4, 2.4]) o.caja(x, 6.6, -6.3, 2, 2, .5, '#8fd8ff', { luz: 1, fase: -1 }); for (const s of [1, -1]) for (const z of [-12.6, -8.6]) o.caja(s * 4.3, 6.6, z, .5, 2, 2, '#8fd8ff', { luz: 1, fase: -1 });
  o.caja(0, 11.2, -13.5, 1.2, 5, 1.2, '#4a2a16'); o.caja(0, 16, -13.5, 2.6, 3, 2.6, '#ffd98a', { luz: -.9 }); o.caja(0, 19, -13.5, 3.2, .8, 3.2, '#4a2a16');                      // farol de popa
  o.cil(0, 3, 1.5, 1, 39, '#6b4022', { n: 6, r2: .7 }); o.barra([-9, 15.6, 2.2], [9, 15.6, 2.2], .9, '#5b3b1c'); o.barra([-7, 34, 2.2], [7, 34, 2.2], .8, '#5b3b1c');              // palo y vergas
  o.barra([0, 7, 15], [0, 13, 25], .9, '#6b4022'); o.barra([0, 40, 1.5], [0, 12.6, 24.4], .35, '#3b2a20');
  for (const s of [1, -1]) for (const z of [-1, 2.5]) o.barra([s * 5.6, 6, z], [s * .8, 35, 1.6], .35, '#3b2a20');
  o.cil(0, 41.5, 1.5, .9, 1, '#ffd23f', { n: 6 }); o.cil(-2.6, 4.6, 8, 1.4, 2.8, '#8a5a2b', { n: 7 }); o.caja(2.6, 4.6, 7.4, 3, 2.4, 2.4, '#c99a5a', { mat: M.tabla }); o.caja(5.9, 5.2, 9, .8, 2.4, 2.4, '#e2574c'); o.caja(-5.9, 5.2, -2, .8, 2.4, 2.4, '#e2574c');
  const casco = new THREE.Mesh(o.geometria(), matMundo); g.add(casco);
  const v = new Obra(); v.vela(0, 0, 0, 17.5, 18, W, { panza: 5, arriba: .8, franjas: [W, W, W, '#ffd23f', W, W] }); const vela = new THREE.Mesh(v.geometria(), matMundo); vela.position.set(0, 15.8, 2.6); g.add(vela);
  const f = new Obra(); f.cara([[0, 13.6, 23.4], [0, 38, 2.6], [1.8, 15, 5]], W, {}, true); g.add(new THREE.Mesh(f.geometria(), matMundo));
  const b = new Obra(); b.bandera(0, 0, 0, 8, 4, '#3df2ff'); const ban = new THREE.Mesh(b.geometria(), matMundo); ban.position.set(0, 38.4, 1.5); g.add(ban);
  g.traverse(x => { if ((x as THREE.Mesh).isMesh) x.castShadow = x.receiveShadow = true; });
  return { grupo: g, vela, bandera: ban };
}

let aparte = 0;
export function posar(b: ReturnType<typeof hacerBarco>) {
  // en pantallas estrechas el barco se aparta un poco mientras miráis un edificio: si no, os taparía
  const f = E.movil && E.charla?.foco != null; aparte += ((f ? 74 : 0) - aparte) * .035;
  const { barco: p, reloj: t } = E, ola = QUIETO ? 0 : 1, v = Math.hypot(p.vx, p.vz);
  b.grupo.position.set(p.x + aparte, .2 + ola * Math.sin(t * 1.9) * .55, p.z); b.grupo.rotation.set(0, Math.PI / 2 - p.a, 0, 'YXZ');
  b.grupo.rotation.z = p.escora * .26 + ola * Math.sin(t * 1.35) * .03; b.grupo.rotation.x = -v * .0009 + ola * Math.sin(t * 1.7 + 1) * .022;
  b.vela.scale.set(1, 1, .45 + Math.min(1, v / 70) * .85 + Math.sin(t * 3) * .05); b.vela.rotation.y = -p.escora * .45; b.bandera.rotation.y = Math.PI / 2 + p.a * .2 + Math.sin(t) * .2;
}

/** Un paso de navegación. Ni choca ni se queda pillado: resbala por la orilla y, si hay una isla en medio, la rodea. */
export function mover(dt: number, alMoverse: () => void) {
  const p = E.barco, k = E.tecla, c = Math.cos(-E.giro), s = Math.sin(-E.giro); let dx = (k.d ? 1 : 0) - (k.i ? 1 : 0), dz = (k.b ? 1 : 0) - (k.a ? 1 : 0), quiero: number | null = null, gas = 0;
  if (dx || dz) { [dx, dz] = [dx * c - dz * s, dx * s + dz * c]; quiero = Math.atan2(dz, dx); gas = 1; E.destino = null; }
  else if (E.destino) {
    const ex = E.destino.x - p.x, ez = E.destino.z - p.z, d = Math.hypot(ex, ez);
    if (d < 9) E.destino = null; else {
      quiero = Math.atan2(ez, ex); gas = Math.min(1, d / 60 + .2);
      if (p.roce > 0) { const n = normal(p.x, p.z); if ((ex * n.x + ez * n.z) / d > .05) { if (!p.lado) p.lado = (-n.z * ex + n.x * ez) >= 0 ? 1 : -1; quiero = Math.atan2(n.x * p.lado, -n.z * p.lado); gas = 1; } else p.lado = 0; } else p.lado = 0;
    }
  }
  p.roce = Math.max(0, p.roce - dt); if (E.charla && quiero === null) { p.vx *= Math.exp(-3 * dt); p.vz *= Math.exp(-3 * dt); }
  const vel = Math.hypot(p.vx, p.vz);
  if (quiero !== null) {
    const da = ((quiero - p.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; p.a += Math.sign(da) * Math.min(Math.abs(da), B.giro * (vel < 25 ? 1.8 : 1) * dt);
    p.escora += (lim(da, -1, 1) * Math.min(1, vel / 40) - p.escora) * Math.min(1, dt * 5);
    const ac = B.empuje * gas * (.35 + .65 * Math.max(0, Math.cos(da))); p.vx += Math.cos(p.a) * ac * dt; p.vz += Math.sin(p.a) * ac * dt; alMoverse();
  } else p.escora -= p.escora * Math.min(1, dt * 4);
  const fx = Math.cos(p.a), fz = Math.sin(p.a); let vp = p.vx * fx + p.vz * fz, vb = -p.vx * fz + p.vz * fx; vp *= Math.exp(-B.roceProa * dt); vb *= Math.exp(-B.roceBanda * dt); p.vx = fx * vp - fz * vb; p.vz = fz * vp + fx * vb;
  let nx = p.x + p.vx * dt, nz = p.z + p.vz * dt;
  if (campoBarco(nx, nz) > COSTA) {
    const n = normal(nx, nz), vn = p.vx * n.x + p.vz * n.z; if (vn > 0) { p.vx -= n.x * vn; p.vz -= n.z * vn; } p.roce = .3; nx = p.x + p.vx * dt; nz = p.z + p.vz * dt;
    for (let i = 0; i < 8 && campoBarco(nx, nz) > COSTA; i++) { nx -= n.x * .5; nz -= n.z * .5; } if (campoBarco(nx, nz) > COSTA) { nx = p.x; nz = p.z; }
    if (E.destino && campoBarco(E.destino.x, E.destino.z) > COSTA) E.destino = null;
  }
  p.x = lim(nx, 20, MUNDO.w - 20); p.z = lim(nz, 20, MUNDO.h - 20);
}
