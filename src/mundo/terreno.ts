// El suelo de cada isla: una malla de triángulos con un color por cara (hierba, roca, arena, camino).
import * as THREE from 'three';
import { FORMA, medioAncho, SUELO, altura, azar, campoVisto, ruido, type IslaId } from './mapa';
import { matMundo } from '../motor/materiales';
import type { IslaHecha } from '../islas/tipos';

const C = 3;
const alSegmento = (x: number, z: number, a: [number, number], b: [number, number]) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };

export function terreno(id: IslaId, isla: IslaHecha) {
  const F = FORMA[id], x0 = -medioAncho(id) - 30, x1 = medioAncho(id) + 30, z0 = Math.min(...F.lob.map(l => l[1] - l[3])) - 30, z1 = Math.max(...F.lob.map(l => l[1] + l[3])) + 30;
  const nx = Math.ceil((x1 - x0) / C), nz = Math.ceil((z1 - z0) / C), h = new Float32Array((nx + 1) * (nz + 1)), X = (i: number) => x0 + i * C, Z = (j: number) => z0 + j * C;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) h[j * (nx + 1) + i] = altura(F.x + X(i), F.z + Z(j));
  const pos: number[] = [], nor: number[] = [], col: number[] = [], dat: number[] = [], c = new THREE.Color(), A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3();
  const tri = (a: [number, number], b: [number, number], d: [number, number]) => {
    const H = (p: [number, number]) => h[p[1] * (nx + 1) + p[0]]; if (H(a) < -5 && H(b) < -5 && H(d) < -5) return;
    A.set(X(a[0]), H(a), Z(a[1])); B.set(X(b[0]), H(b), Z(b[1])); D.set(X(d[0]), H(d), Z(d[1])); n.subVectors(B, A).cross(e.subVectors(D, A)).normalize();
    const mx = (A.x + B.x + D.x) / 3, mz = (A.z + B.z + D.z) / 3, my = (A.y + B.y + D.y) / 3, r = azar(Math.round(mx * 3), Math.round(mz * 3)), g = ruido((mx + F.x) / 17, (mz + F.z) / 17); let mat = 0, s = 1;
    if (n.y < .72 && my > 3.5) { c.set(F.pal.roca); s = .88 + r * .24; n.y *= .8; n.normalize(); }
    else if (my < .9) c.set(F.pal.mojada);
    else if (my < 5) { c.set(F.pal.arena); s = .96 + r * .07; if (r > .985) c.set('#b9a98c'); }
    else {
      c.set(F.pal.hierba[g > .52 ? 0 : 1]); s = .95 + r * .1; if (g > .78) s *= 1.08;
      if (id === 'startup' && my > 62) { c.set('#eef2ff'); s = 1; } else if (id === 'startup' && my > 30) c.set(g > .5 ? '#8d8fc0' : '#7a7db2');
      const bord = campoVisto(F.x + mx, F.z + mz); if (bord < .235 && my < SUELO + 1) s *= .9;
    }
    if (my > 2 && my < SUELO + 2) for (const k of isla.caminos) for (let i = 0; i + 1 < k.p.length; i++) if (alSegmento(mx, mz, k.p[i], k.p[i + 1]) < k.w / 2 - 2.5) { c.set(k.c ?? '#e8d3a0'); mat = my > SUELO - 1 ? 8 : 0; s = .97 + r * .06; }
    c.multiplyScalar(s);
    for (const p of [A, B, D]) { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); col.push(c.r, c.g, c.b); dat.push(mat, 0, r); }
  };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) (i + j) & 1 ? (tri([i, j], [i, j + 1], [i + 1, j]), tri([i + 1, j], [i, j + 1], [i + 1, j + 1])) : (tri([i, j], [i, j + 1], [i + 1, j + 1]), tri([i, j], [i + 1, j + 1], [i + 1, j]));
  const g = new THREE.BufferGeometry(), f = (a: number[]) => new THREE.BufferAttribute(new Float32Array(a), 3);
  g.setAttribute('position', f(pos)); g.setAttribute('normal', f(nor)); g.setAttribute('color', f(col)); g.setAttribute('dato', f(dat));
  const m = new THREE.Mesh(g, matMundo); m.position.set(F.x, 0, F.z); m.receiveShadow = m.castShadow = true; return m;
}
