// Junta todo lo de una isla: suelo, edificios, cristales, plantas, luces y piezas que se mueven.
import * as THREE from 'three';
import { FORMA, SUELO, abrir, altura, medioAncho, type IslaId } from '../mundo/mapa';
import { terreno } from '../mundo/terreno';
import { flora } from '../mundo/flora';
import { matCharco, matCristal, matHalo, matMundo } from '../motor/materiales';
import { M, Obra } from '../motor/obra';
import type { IslaHecha } from './tipos';

/** Caminos: losas que siguen el terreno, con bordillo. En la arena se vuelven tablones. */
function caminos(id: IslaId, hecha: IslaHecha) {
  const F = FORMA[id], o = new Obra(), H = (x: number, z: number) => altura(F.x + x, F.z + z);
  hecha.caminos.forEach((k, q) => { for (let i = 0; i + 1 < k.p.length; i++) {
    const [a, b] = [k.p[i], k.p[i + 1]], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), n = Math.max(1, Math.round(L / 4)), an = -Math.atan2(dz, dx), c = k.c ?? '#e8d3a0';
    for (let j = 0; j < n; j++) { const t = (j + .5) / n, x = a[0] + dx * t, z = a[1] + dz * t, l = L / n, y = H(x, z), nx = -dz / L * k.w * .42, nz = dx / L * k.w * .42, alto = Math.max(y, H(x + nx, z + nz), H(x - nx, z - nz)); if (y < 1) continue; const arena = alto < SUELO - 1.5;
      if (arena) { o.caja(x, alto + .1, z, l * .8, .9, k.w * .8, j % 2 ? '#b98a5a' : '#a9774a', { mat: M.tabla, rot: an }); continue; } const alza = .3 + (q % 3) * .07 + (i % 2) * .03;
      o.caja(x, alto - 1.5, z, l + .1, 1.5 + alza, k.w, c, { mat: M.losa, rot: an }); o.en(x, alto - 1.5, z, an, () => { for (const s of [1, -1]) o.caja(0, 0, s * k.w / 2, l + .1, 2 + alza, 1.1, '#c9b48c'); }); } } });
  const m = new THREE.Mesh(o.geometria(), matMundo); m.position.set(F.x, 0, F.z); m.receiveShadow = true; return m;
}

const ancho = (m: THREE.InstancedMesh) => { m.computeBoundingBox(); const b = m.boundingBox!; return b.max.x - b.min.x; };
/** Mueve cada pieza ENTERA. Primero junta los triángulos que comparten vértice (una caja, un cilindro) y luego las piezas que se
 *  tocan (rejilla de 3 unidades). Un conjunto pequeño viaja unido; uno grande (edificios atados por una guirnalda) se reparte
 *  pieza a pieza. Lo que cae en una zona viaja con ella. Solo se estira lo largo: losas, calles y cables. */
function mudar(gs: THREE.BufferGeometry[], A: (x: number) => number, M: (x: number, z: number) => number | null) {
  const C = 3, X0 = -300, Y0 = 1.6, Z0 = -170, NX = 200, NY = 70, NZ = 114, celda = new Int32Array(NX * NY * NZ).fill(-1), c = (v: number, o: number, n: number) => Math.max(0, Math.min(n - 1, Math.floor((v - o) / C)));
  const raiz = (p: number[], i: number) => { while (p[i] !== i) i = p[i] = p[p[i]]; return i; };
  const pieza: number[] = [], caja: number[][] = [], une = (p: number[], q: number[][], i: number, j: number) => { i = raiz(p, i); j = raiz(p, j); if (i === j) return; p[j] = i; const u = q[i], v = q[j]; for (let k = 0; k < 3; k++) { u[k] = Math.min(u[k], v[k]); u[k + 3] = Math.max(u[k + 3], v[k + 3]); } };
  const de = gs.map(g => { const p = g.attributes.position as THREE.BufferAttribute, ix = g.index, base = pieza.length, visto = new Map<string, number>();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), id = base + i; pieza.push(id); caja.push([x, y, z, x, y, z]); const k = `${Math.round(x * 50)},${Math.round(y * 50)},${Math.round(z * 50)}`, o = visto.get(k); if (o === undefined) visto.set(k, id); else une(pieza, caja, o, id); }
    const n = (ix ? ix.count : p.count) / 3, v = (i: number) => base + (ix ? ix.getX(i) : i); for (let t = 0; t < n; t++) { une(pieza, caja, v(t * 3), v(t * 3 + 1)); une(pieza, caja, v(t * 3), v(t * 3 + 2)); } return base; });
  const junto = pieza.map((_, i) => i), gran = caja.map(q => [...q]);
  for (let i = 0; i < pieza.length; i++) { if (pieza[i] !== i) continue; const q = caja[i]; if (q[4] < Y0 || q[3] - q[0] > 60) continue;
    for (let x = c(q[0], X0, NX); x <= c(q[3], X0, NX); x++) for (let y = c(Math.max(Y0, q[1]), Y0, NY); y <= c(q[4], Y0, NY); y++) for (let z = c(q[2], Z0, NZ); z <= c(q[5], Z0, NZ); z++) { const k = (x * NY + y) * NZ + z; if (celda[k] < 0) celda[k] = i; else une(junto, gran, celda[k], i); } }
  const salto = new Map<number, number | null>(), centro = (q: number[]) => { const x = (q[0] + q[3]) / 2; return M(x, (q[2] + q[5]) / 2) ?? A(x) - x; };
  gs.forEach((g, w) => { const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const r = raiz(pieza, de[w] + i); let d = salto.get(r);
    if (d === undefined) { const q = caja[r], t = gran[raiz(junto, r)], l = q[3] - q[0], suelo = q[4] < Y0; d = !suelo && t[3] - t[0] <= 70 ? centro(t) : suelo ? (l < 60 ? M((q[0] + q[3]) / 2, (q[2] + q[5]) / 2) : null) : l <= 60 ? centro(q) : null; salto.set(r, d); }
    const x = p.getX(i); p.setX(i, d === null ? A(x) : x + d); } p.needsUpdate = true; g.computeBoundingSphere(); });
}
/** Pasa la isla de su plano compacto al mundo, separando los edificios (`abrir`, en mapa.ts). */
function separar(id: IslaId, h: IslaHecha) {
  const A = (x: number) => abrir(id, x); if (A(500) === 500 && A(-500) === -500) return;
  const zs = h.zonas.filter(q => q[2] <= 125).sort((a, b) => a[2] * a[3] - b[2] * b[3]);
  const M = (x: number, z: number) => { const q = zs.find(q => Math.abs(x - q[0]) <= q[2] / 2 && Math.abs(z - q[1]) <= q[3] / 2); return q ? A(q[0]) - q[0] : null; }, P = (x: number, z: number) => { const d = M(x, z); return d === null ? A(x) : x + d; };
  const o = h.obra, solida = o.geometria(), vidrio = o.tieneCristal ? o.cristal.geometria() : null;
  mudar(vidrio ? [solida, vidrio] : [solida], A, M); o.geometria = () => solida; if (vidrio) o.cristal.geometria = () => vidrio;
  h.zonas = h.zonas.map(([x, z, w, d]) => { if (w <= 125) return [A(x), z, w, d]; const a = A(x - w / 2), b = A(x + w / 2); return [(a + b) / 2, z, b - a, d]; });
  h.caminos = h.caminos.map(k => ({ ...k, p: k.p.map(([x, z]) => [A(x), z] as [number, number]) })); h.farolas = h.farolas.map(([x, z]) => [A(x), z]);
  h.halos = h.halos.map(([x, y, z, t, col]) => [P(x, z), y, z, t, col]); h.arboles = h.arboles.map(([t, x, z, e]) => [t, P(x, z), z, e]);
  h.focos = h.focos.map(f => ({ ...f, o: [P(f.o[0], f.o[2]), f.o[1], f.o[2]], pie: [A(f.pie[0]), f.pie[1]] })); h.paseos = h.paseos.map(([a, b]) => [[A(a[0]), a[1]], [A(b[0]), b[1]]]);
  h.animar?.(0, 0, 0); h.sueltos = h.sueltos.map(s => {
    if (s instanceof THREE.InstancedMesh && ancho(s) > 60) { const pon = s.setMatrixAt.bind(s), m = new THREE.Matrix4(); s.setMatrixAt = (i, q) => { m.copy(q); m.elements[12] = A(m.elements[12]); pon(i, m); return s; }; for (let i = 0; i < s.count; i++) { const q = new THREE.Matrix4(); s.getMatrixAt(i, q); s.setMatrixAt(i, q); } s.instanceMatrix.needsUpdate = true; return s; }
    s.updateMatrixWorld(true); if (s instanceof THREE.InstancedMesh) s.computeBoundingBox(); const x = (s instanceof THREE.InstancedMesh ? s.boundingBox! : new THREE.Box3().setFromObject(s)).getCenter(new THREE.Vector3()), g = new THREE.Group(); g.position.x = P(x.x, x.z) - x.x; g.add(s); return g; });
}

export interface IslaViva { id: IslaId; hecha: IslaHecha; grupo: THREE.Group; radio: number; centro: THREE.Vector3; noReflejar: THREE.Object3D[] }
export function ensamblar(id: IslaId, hecha: IslaHecha, sobra = 1): IslaViva {
  separar(id, hecha); const F = FORMA[id], grupo = new THREE.Group(), alto = new THREE.Group(); alto.position.set(F.x, SUELO, F.z); grupo.add(terreno(id, hecha), caminos(id, hecha), alto);
  const m = new THREE.Mesh(hecha.obra.geometria(), matMundo); m.castShadow = m.receiveShadow = true; alto.add(m);
  const noReflejar: THREE.Object3D[] = [];
  if (hecha.obra.tieneCristal) { const c = new THREE.Mesh(hecha.obra.cristal.geometria(), matCristal); c.renderOrder = 3; alto.add(c); }
  const fl = flora(id, hecha, sobra); alto.add(fl);
  for (const s of hecha.sueltos) { s.traverse(o => { if ((o as THREE.Mesh).isMesh && (o as THREE.Mesh).material === matMundo) o.castShadow = o.receiveShadow = true; }); alto.add(s); }
  const luces: [number, number, number, number, string][] = [...hecha.halos, ...hecha.farolas.map(([x, z]) => [x, altura(F.x + x, F.z + z) - SUELO + 16.5, z, 30, '#ffb45c'] as [number, number, number, number, string])];
  if (luces.length) {
    const g = new THREE.BufferGeometry(), c = new THREE.Color(); g.setAttribute('position', new THREE.Float32BufferAttribute(luces.flatMap(l => [l[0], l[1], l[2]]), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(luces.flatMap(l => { c.set(l[4]); return [c.r, c.g, c.b]; }), 3)); g.setAttribute('tam', new THREE.Float32BufferAttribute(luces.map(l => l[3]), 1));
    const p = new THREE.Points(g, matHalo); p.renderOrder = 5; alto.add(p);
    const ch = new THREE.InstancedMesh(new THREE.CircleGeometry(.5, 16).rotateX(-Math.PI / 2), matCharco, hecha.farolas.length || 1); ch.count = hecha.farolas.length;
    hecha.farolas.forEach(([x, z], i) => { ch.setMatrixAt(i, new THREE.Matrix4().makeScale(56, 1, 44).setPosition(x, altura(F.x + x, F.z + z) - SUELO + .35, z)); }); ch.renderOrder = 4; ch.computeBoundingSphere(); alto.add(ch); noReflejar.push(ch);
  }
  return { id, hecha, grupo, radio: medioAncho(id) + 60, centro: new THREE.Vector3(F.x, 20, F.z), noReflejar };
}
