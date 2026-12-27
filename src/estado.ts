// Lo que comparten el juego y la interfaz.
import type { Persona, Pose } from './mundo/gente';
import { ISLAS, TROFEOS, type Isla } from './contenido/contenido';
import { FORMA, campo, medioAncho, type IslaId } from './mundo/mapa';
import type { IslaViva } from './islas/ensamblar';

export const QUIETO = matchMedia('(prefers-reduced-motion:reduce)').matches;
export interface Punto { x: number; z: number }
export interface Andante extends Punto { ruta: Punto[]; dir: number; anda: number; mira: number }
export interface Sitio extends Isla { x: number; z: number; rx: number; rz: number; muelle: Punto; cabeza: Punto; tr: number[]; k: number }
export const SITIOS: Sitio[] = ISLAS.map((i, k) => {
  const F = FORMA[i.id]; let z = F.lob[0][3] * .5; while (campo(F.x, F.z + z) > .12) z += 1; let m = z; while (campo(F.x, F.z + m) > -.34) m += 1; if (i.id === 'proyectos') m = 128;
  return { ...i, k, x: F.x, z: F.z, rx: medioAncho(i.id), rz: F.lob[0][3], cabeza: { x: F.x, z: F.z + z }, muelle: { x: F.x, z: F.z + m + 21 }, tr: [...new Set(i.h.map(h => h[2]).filter(Boolean))] };
});
export const sitioDe = (id: IslaId) => SITIOS.find(s => s.id === id)!;
export interface Frase { t: () => string; h?: number | null; fin?: boolean }
export interface Charla { isla: Sitio; cola: Frase[]; vistos: Set<number>; sel: number; foco: number | null; focoAlLlegar: number | null; andando: boolean; luego: Frase[]; texto: string; n: number; pausa: number; escribiendo: boolean; listo: number; menu: boolean; menuEn: number; ops: { q: string; k: number | 'adios'; visto?: boolean }[]; ultima: number }
const andante = (): Andante => ({ x: 0, z: 0, ruta: [], dir: 1, anda: 0, mira: 0 });
export const E = {
  fase: 'inicio' as 'inicio' | 'bajando' | 'mar', reloj: 0, movil: false, S: 2, W: 1, H: 1,
  barco: { x: 30, z: 645, vx: 0, vz: 0, a: 0, escora: 0, roce: 0, lado: 0 }, destino: null as Punto | null,
  cerca: null as Sitio | null, descartada: null as Sitio | null, panel: null as null | { tipo: 'ficha' | 'vitrina'; isla?: Sitio },
  visitadas: new Set<string>(), ganados: new Set<number>(), oidos: new Set<string>(), hablados: {} as Record<string, Set<number>>,
  tecla: {} as Record<string, number>, charla: null as Charla | null, alvaro: { ...andante(), isla: null as Sitio | null }, yo: { ...andante(), ve: false },
  vivas: {} as Partial<Record<IslaId, IslaViva>>, giro: 0, zoom: 1, hora: .44, reproducir: (_: string) => {},
};
try { const g = JSON.parse(localStorage.getItem('archipielago:v2') ?? '{}'); (g.v ?? []).forEach((x: string) => E.visitadas.add(x)); (g.t ?? []).forEach((x: number) => x <= TROFEOS.length && E.ganados.add(x)); } catch { /* sin memoria */ }
export const guardar = () => { try { localStorage.setItem('archipielago:v2', JSON.stringify({ v: [...E.visitadas], t: [...E.ganados] })); } catch { /* sin memoria */ } };
export type { Persona, Pose };
