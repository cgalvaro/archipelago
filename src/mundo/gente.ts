// La gente: los mismos muñecos de 8×12 píxeles de siempre, ahora con volumen. Un píxel, un cubo.
import * as THREE from 'three';
import { Obra } from '../motor/obra';
import { matMundo } from '../motor/materiales';
import { FIGURAS, PIEL } from './figuras';
import { azar } from './mapa';

export type Pose = 'quieto' | 'paso' | 'saluda' | 'habla' | 'parpadea';
const cache: Record<string, THREE.BufferGeometry> = {};
function figura(id: string, pose: Pose) {
  return cache[id + pose] ??= (() => {
    const f = FIGURAS[id], o = new Obra(), col = (ch: string) => f.c[ch] || PIEL[ch] || '#f0f', pelo = f.c.h ?? f.c.w;
    for (let r = 0; r < 12; r++) for (let q = 0; q < 8; q++) {
      let ch = r === 11 && pose === 'paso' ? '.kk...k.'[q] : f.px[r][q];
      if (pose === 'saluda' && q === 0) { if (r === 7 || r === 8) ch = '.'; if (r === 5) ch = 's'; if (r === 6) ch = f.px[6][1]; }
      if (ch === '.') continue; const x = q - 3.5, y = 11 - r, cara = r >= 3 && r <= 5;
      if (cara && (ch === 'k' || ch === 'm')) { o.caja(x, y, .1, 1, 1, 3.6, col('s')); if (!(ch === 'k' && r === 3 && pose === 'parpadea')) o.caja(x, y, 2.05, 1, 1, .5, col(ch === 'm' && pose === 'habla' ? 'k' : ch)); continue; }
      const brazo = (q === 0 || q === 7) && r > 5, cab = r < 5;
      o.caja(x, y, 0, 1, 1, brazo ? 2 : cab ? 4.4 : r === 11 ? 3.6 : 3.2, col(ch));
    }
    for (let r = 1; r < 5; r++) for (let q = 1; q < 7; q++) if (f.px[r][q] !== '.') o.caja(q - 3.5, 11 - r, -2.4, 1, 1, 1, pelo);
    return o.geometria();
  })();
}
export class Persona {
  malla: THREE.Mesh; private pose: Pose = 'quieto';
  constructor(public id: string) { this.malla = new THREE.Mesh(figura(id, 'quieto'), matMundo); this.malla.castShadow = this.malla.receiveShadow = true; }
  poner(p: Pose) { if (p !== this.pose) { this.pose = p; this.malla.geometry = figura(this.id, p); } }
}

/** Figurantes: gente sin cara propia, todos en una sola malla. Los usan las islas para llenar de vida plazas y oficinas. */
export interface Figurante { x: number; y: number; z: number; rot?: number; ropa?: string; pelo?: string; pantalon?: string; sentado?: boolean }
export function ponerGente(o: Obra, p: Figurante): boolean {
  if (p.y >= 0 && p.y < 1 && !p.sentado && (p.x || p.z) && azar(Math.round(p.x * 13) + 5, Math.round(p.z * 11)) < .6) return false;   // en la calle, poca gente: que respire
  const r = azar(Math.round(p.x * 7), Math.round(p.z * 7)), piel = ['#e8b98a', '#c98d5e', '#f3cda4', '#8d5a3a'][Math.floor(r * 4)], pelo = p.pelo ?? ['#2a1a12', '#7a4a22', '#c9a24a', '#14121f'][Math.floor(r * 40) % 4], ropa = p.ropa ?? ['#3d6be0', '#e0536b', '#ffd23f', '#58c08a', '#eef2ff'][Math.floor(r * 400) % 5], pan = p.pantalon ?? '#28305e';
  o.en(p.x, p.y, p.z, p.rot ?? 0, () => {
    if (p.sentado) { o.caja(0, 3.4, 1, 3.4, 1.6, 4, pan); o.caja(0, 0, 2.6, 3, 3.4, 1.2, pan); o.caja(0, 4.4, 0, 3.8, 4.2, 2.4, ropa); o.caja(0, 6.2, 2, 4.6, 1.2, 2.6, ropa); o.caja(0, 8.6, 0, 3.2, 3, 3, piel); o.caja(0, 10.6, -.4, 3.6, 1.6, 3.4, pelo); o.caja(0, 8.8, -1.7, 3.4, 2.4, .8, pelo); }
    else { o.caja(-.9, 0, 0, 1.4, 4, 1.8, pan); o.caja(.9, 0, 0, 1.4, 4, 1.8, pan); o.caja(0, 4, 0, 3.8, 4.4, 2.4, ropa); o.caja(-2.4, 4.4, 0, 1, 3.8, 1.6, ropa); o.caja(2.4, 4.4, 0, 1, 3.8, 1.6, ropa); o.caja(0, 8.4, 0, 3.2, 3, 3, piel); o.caja(0, 10.4, -.4, 3.6, 1.6, 3.4, pelo); o.caja(0, 8.6, -1.7, 3.4, 2.4, .8, pelo); }
  });
  return true;
}
export function geoFigurante(ropa: string, pelo: string, brazos = false) { const o = new Obra(); ponerGente(o, { x: 0, y: 0, z: 0, ropa, pelo }); if (brazos) { o.caja(-2.6, 8, 0, 1, 4.4, 1.4, ropa); o.caja(2.6, 8, 0, 1, 4.4, 1.4, ropa); } return o.geometria(); }
