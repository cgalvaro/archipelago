// Lo que entrega cada isla. Coordenadas LOCALES: x,z desde el centro de la isla; y=0 es la meseta (el agua está en y=-9).
import type * as THREE from 'three';
import type { Obra } from '../motor/obra';

export type Arbol = 'roble' | 'otono' | 'pino' | 'palmera' | 'cipres' | 'arbusto' | 'roca' | 'cerezo';
/** Un sitio que Álvaro enseña. Van en el MISMO orden que GUIA[isla].temas en contenido.ts. */
export interface Foco {
  /** punto que señala la flecha dorada (encima del objeto) */
  o: [number, number, number];
  /** dónde se paran Álvaro y el visitante para mirarlo: en tierra, delante (al sur) y sin nada en medio */
  pie: [number, number];
  /** alto del encuadre en unidades: 90 muy cerca · 150 un edificio · 220 una torre alta */
  vista: number;
  /** giro de cámara (rad; + gira hacia el oeste) e inclinación (rad; .3 casi a ras de suelo · .7 desde arriba) */
  giro?: number; caida?: number;
  /** cuánto sube la escena para que el cuadro de la charla no la tape (fracción del alto) */
  sube?: number;
}
export interface IslaHecha {
  obra: Obra;
  /** huellas ocupadas [x, z, ancho, fondo]: ahí no crece nada ni pasea nadie */
  zonas: [number, number, number, number][];
  /** caminos pintados en el suelo: puntos y ancho; color opcional */
  caminos: { p: [number, number][]; w: number; c?: string }[];
  farolas: [number, number][];
  /** luces con resplandor de noche: x, y, z, tamaño, color */
  halos: [number, number, number, number, string][];
  /** árboles puestos a mano: tipo, x, z, escala */
  arboles: [Arbol, number, number, number][];
  /** qué se siembra solo en el resto de la isla y cuánto */
  siembra: { tipos: Arbol[]; n: number };
  focos: Foco[];
  /** piezas que se mueven: mallas aparte, ya colocadas en coordenadas locales */
  sueltos: THREE.Object3D[];
  /** cada fotograma, solo si la isla se ve. t en segundos, noche de 0 a 1 */
  animar?: (t: number, dt: number, noche: number) => void;
  /** tramos por los que pasea la gente (ida y vuelta) */
  paseos: [[number, number], [number, number]][];
}
