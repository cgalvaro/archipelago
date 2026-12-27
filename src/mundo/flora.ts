// Árboles, arbustos, rocas, hierba y flores. Cada clase es una sola malla repetida.
import * as THREE from 'three';
import { M, Obra } from '../motor/obra';
import { matMundo } from '../motor/materiales';
import { FORMA, SUELO, altura, azar, campo, campoVisto, type IslaId } from './mapa';
import type { Arbol, IslaHecha } from '../islas/tipos';

const H = { mat: M.hoja, luz: 0, fase: .5 }, T = '#6b4526';
function copa(o: Obra, c: string[], n: number, y: number, r: number) { for (let k = 0; k < n; k++) { const a = k * 2.4, d = k ? r * .62 : 0; o.bola(Math.cos(a) * d, y + (k ? (k % 3) * r * .22 - r * .1 : r * .45), Math.sin(a) * d, r * (k ? .62 : .8), c[k % c.length], { ...H, n: 7 }); } }
const HACER: Record<Arbol | 'hierba' | 'flor' | 'farola', (o: Obra) => void> = {
  roble: o => { o.cil(0, -1, 0, 1.7, 11, T, { n: 6, r2: 1.1 }); o.barra([0, 7, 0], [4, 12, 1], 1, T); copa(o, ['#2f9a4d', '#3cae59', '#278743'], 6, 14, 7.5); },
  otono: o => { o.cil(0, -1, 0, 1.6, 11, T, { n: 6, r2: 1.1 }); copa(o, ['#f0862a', '#e4602a', '#f7b035', '#cf4526'], 6, 14, 7.2); },
  cerezo: o => { o.cil(0, -1, 0, 1.4, 10, '#5a3a35', { n: 6, r2: .9 }); copa(o, ['#ff9fd0', '#ffb9dd', '#f285bd'], 6, 13, 6.8); },
  pino: o => { o.cil(0, -1, 0, 1.5, 8, T, { n: 6 }); [[8.5, 11], [7, 10], [5.2, 9], [3.2, 8]].forEach(([r, h], k) => o.cil(0, 5 + k * 5.6, 0, r, h, k % 2 ? '#2c8a5b' : '#227550', { ...H, n: 8, r2: 0 })); },
  cipres: o => { o.cil(0, -1, 0, 1, 4, T, { n: 5 }); o.cil(0, 2, 0, 3.4, 9, '#2c7d47', { ...H, n: 7, r2: 3.6 }); o.cil(0, 11, 0, 3.6, 15, '#33894f', { ...H, n: 7, r2: 0 }); },
  palmera: o => { let x = 0; for (let k = 0; k < 7; k++) { o.cil(x, k * 3.4 - 1, 0, 1.35 - k * .07, 3.7, k % 2 ? '#a9794a' : '#946539', { n: 6 }); x += .28 * k * .5; } const y = 22.5; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283, c = Math.cos(a), s = Math.sin(a); let p: [number, number, number] = [x, y, 0]; for (let i = 1; i <= 4; i++) { const d = i * 3.1, q: [number, number, number] = [x + c * d, y + 2.2 * Math.sin(i * .75) - i * i * .34, s * d]; o.barra(p, q, 2.5 - i * .38, k % 2 ? '#3aa655' : '#2e9150', H); p = q; } } o.bola(x + 1, y - .6, 1, 1.1, '#6b4526', { n: 5 }); o.bola(x - 1, y - .8, .4, 1.1, '#7d5230', { n: 5 }); },
  arbusto: o => { o.bola(0, 1.6, 0, 3, '#3da356', { ...H, n: 7 }); o.bola(2.4, 1, 1, 2.1, '#2f8f49', { ...H, n: 6 }); o.bola(-2, 1.1, -.6, 2.3, '#4bb565', { ...H, n: 6 }); },
  roca: o => { o.bola(0, .6, 0, 3.2, '#9c98a8', { n: 6, ey: .8 }); o.bola(2.6, .1, 1.2, 1.9, '#86829a', { n: 5 }); },
  hierba: o => { for (let k = 0; k < 3; k++) o.caja((k - 1) * 1, 0, (k % 2) * .7, .8, 1.6 + (k % 2) * .9, .8, k % 2 ? '#7fdc7c' : '#3f9f52', { mat: M.hoja }); },
  flor: o => { o.caja(0, 0, 0, .6, 1.7, .6, '#3f9f52'); o.caja(0, 1.6, 0, 1.6, 1.2, 1.6, '#ffffff'); },
  farola: o => { o.caja(0, 0, 0, 2.4, 1.2, 2.4, '#1b1f4a'); o.caja(0, 1, 0, 1, 14, 1, '#2a2f66'); o.caja(0, 14.4, 0, 3, .8, 3, '#1b1f4a'); o.caja(0, 15.2, 0, 2.2, 2.8, 2.2, '#ffd98a', { luz: 1, fase: -1 }); o.cil(0, 18, 0, 2.2, 1.6, '#1b1f4a', { n: 4, r2: 0 }); },
};
const geo: Partial<Record<string, THREE.BufferGeometry>> = {};
const dame = (k: keyof typeof HACER) => geo[k] ??= (() => { const o = new Obra(); HACER[k](o); return o.geometria(); })();

export function flora(id: IslaId, isla: IslaHecha, sobra: number) {
  const F = FORMA[id], g = new THREE.Group(), lote: Partial<Record<keyof typeof HACER, [number, number, number, number, string?][]>> = {}, pon = (k: keyof typeof HACER, x: number, z: number, e: number, r: number, c?: string) => (lote[k] ??= []).push([x, z, e, r, c]);
  const libre = (x: number, z: number, m: number) => { for (const q of isla.zonas) if (Math.abs(x - q[0]) < q[2] / 2 + m && Math.abs(z - q[1]) < q[3] / 2 + m) return false;
    for (const k of isla.caminos) for (let i = 0; i + 1 < k.p.length; i++) { const [a, b] = [k.p[i], k.p[i + 1]], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < k.w / 2 + m * .7) return false; } return true; };
  isla.arboles.forEach(([t, x, z, e], k) => pon(t, x, z, e, k * 1.7)); isla.farolas.forEach(([x, z]) => pon('farola', x, z, 1, 0));
  const R = 340; let puestos = 0; const ya: [number, number][] = [];
  for (let k = 0; k < 5000 && puestos < isla.siembra.n; k++) { const x = (azar(k, F.x) * 2 - 1) * R, z = (azar(k, F.z + 7) * 2 - 1) * 130, t = isla.siembra.tipos[Math.floor(azar(k, 5) * isla.siembra.tipos.length)], playa = t === 'palmera', f = campoVisto(F.x + x, F.z + z);
    if (campo(F.x + x, F.z + z) < .1 || (playa ? f < .1 : f < .27) || !libre(x, z, t === 'roca' || t === 'arbusto' ? 5 : 9) || ya.some(q => Math.hypot(q[0] - x, q[1] - z) < 11)) continue;
    if (z > 14 && !['arbusto', 'roca', 'palmera'].includes(t)) continue;      // al sur nada alto: taparía el paseo
    if (t === 'palmera' && Math.abs(x) < 34 && z > 0) continue;
    ya.push([x, z]); puestos++; pon(t, x, z, .75 + azar(k, 9) * .45, azar(k, 3) * 6.28); }
  const COL = ['#ff6fd0', '#ffd23f', '#ffffff', '#ff6a6f', '#b58cff'];
  for (let k = 0; k < 1150 * sobra; k++) { const x = (azar(k, F.x + 31) * 2 - 1) * R, z = (azar(k, F.z + 57) * 2 - 1) * 130, f = campoVisto(F.x + x, F.z + z); if (f < .24 || !libre(x, z, 1.5)) continue; const flor = azar(k, 4) > .7 && azar(Math.floor(x / 26), Math.floor(z / 26)) > .4; pon(flor ? 'flor' : 'hierba', x, z, .8 + azar(k, 8) * .6, azar(k, 2) * 6, flor ? COL[Math.floor(azar(Math.floor(x / 26), 3 + Math.floor(z / 26)) * 5)] : undefined); }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  for (const k in lote) { const l = lote[k as keyof typeof HACER]!, im = new THREE.InstancedMesh(dame(k as keyof typeof HACER), matMundo, l.length), menudo = k === 'hierba' || k === 'flor';
    l.forEach(([x, z, e, r, col], i) => { m.compose(new THREE.Vector3(x, altura(F.x + x, F.z + z) - SUELO, z), q.setFromAxisAngle(Y, r), new THREE.Vector3(e, e, e)); im.setMatrixAt(i, m); im.setColorAt(i, col ? c.set(col) : c.setScalar(.9 + azar(i, 6) * .2)); });
    im.castShadow = !menudo; im.receiveShadow = true; im.computeBoundingSphere(); g.add(im); }
  return g;
}
