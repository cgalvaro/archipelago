import type { IslaId } from '../mundo/mapa';
import type { IslaHecha } from './tipos';
import { construir as estudios } from './estudios';
import { construir as trabajo } from './trabajo';
import { construir as babyvc } from './babyvc';
import { construir as startup } from './startup';
import { construir as proyectos } from './proyectos';
import { construir as libre } from './libre';
export const CONSTRUIR: Record<IslaId, () => IslaHecha> = { estudios, trabajo, babyvc, startup, proyectos, libre };
