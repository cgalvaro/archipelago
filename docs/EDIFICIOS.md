# Cómo se construye una isla

Cada isla es `src/islas/<id>.ts` y exporta `construir(): IslaHecha` (contrato comentado en `src/islas/tipos.ts`).
Las piezas salen de `src/motor/obra.ts` (léelo entero: caja, cil, barra, bola, tejado, arco, bandera, texto, casco,
vela, cara, en, girado, cristal). La forma de cada isla está en `src/mundo/mapa.ts` (`FORMA`).

## Medidas

- Coordenadas locales: x este, z sur (hacia la cámara), y=0 la meseta. El agua está en **y=-9**; la playa, entre -9 y -5.
- Persona, 12 de alto. Planta, 15. Puerta, 9 × 13. Mesa, 5 de alto. Farola, 18.
- Al navegar, un píxel son unas 0,9 unidades y la cámara mira desde el sur, a unos 40° de caída. Se ven la **fachada
  sur** y la **cubierta**: ahí va el detalle (azoteas con máquinas, claraboyas, terrazas, depósitos, antenas). En la
  charla la cámara se acerca mucho (encuadre de 90–200 unidades) y baja: entonces se ve el interior y el detalle fino.
  Trabaja en las dos escalas: silueta reconocible de lejos, sorpresas de cerca.
- Paralelo a los ejes siempre que se pueda: las texturas (`M.*`) se calculan en coordenadas del mundo.

## Reglas de composición

- **Edificios en la mitad norte** (z negativo). Entre z=+22 y z=+48 queda un **paseo despejado** de lado a lado: por
  ahí andan Álvaro y el visitante, y ahí van los `pie` de los focos. Al sur del paseo, solo cosas bajas (<8).
- El **muelle de atraque está en x=0**, al sur, y lo pone el juego. Un camino va de (0, borde sur) al paseo.
- Nada sin apoyar ni dos caras en el mismo plano (parpadean): sepáralas 0,3.
- Todo lo que ocupa suelo va en `zonas`, o saldrán árboles dentro.
- Cada objeto representa un hito (`contenido.ts`); nada de relleno genérico. El detalle de cada objeto, todo el que quepa.
- Sin logotipos: nombres con `texto()` en letra de píxel. No se inventan datos ni textos: rótulos solo con palabras que
  ya estén en `contenido.ts`.

## Luz

- `luz` en (0,1]: ventana que se enciende de noche. (1,2]: interior que luce con su color (1.5 va bien). Negativo: neón o
  bombilla, siempre encendido. `M.vidrio` se enciende solo por paneles: no le pongas luz.
- Interiores de verdad: deja la fachada abierta, amuebla dentro con luz 1.3–1.6 y ciérrala con `o.cristal.caja(...)`.
- `halos` para las bombillas y neones importantes (tamaño 20–60), sin abusar: 6–14 por isla.

## Presupuesto

Hasta 90.000 triángulos por isla (una caja son 10–12). `animar` mueve unas pocas mallas sueltas (`new THREE.Mesh(obra.geometria(), matMundo)`); nada de crear
geometría en cada fotograma. Multitudes: `InstancedMesh` con `geoFigurante()` de `src/mundo/gente.ts`.
Gente fija dentro de edificios: `ponerGente(o, {...})`.

## Separación entre edificios

Cada isla se construye en su plano compacto. `HUECOS` (`src/mundo/mapa.ts`) dice entre qué x se abre terreno y cuánto;
`separar()` (`src/islas/ensamblar.ts`) lo aplica al montar la isla y el terreno crece igual. Nada se deforma: cada pieza viaja
entera, y lo que cae dentro de una `zona` (de hasta 125 de ancho) viaja con ella. Un hueco va donde no haya edificio; lo que
forme un mismo puesto (letrero, carpa) necesita su `zona`. Poca gente en la calle: `ponerGente` descarta a más de la mitad de
los que están de pie a ras de suelo.

## Verlo

`http://localhost:5178/taller.html?isla=<id>&hora=.4&x=0&y=20&z=0&vista=300&caida=.7&giro=0&s=2`
`hora`: .25 mediodía · .45 atardecer · .75 noche. `vista`: alto del encuadre. `caida` y `giro` en radianes. `fov=30&bruma=.4` para vista
de cerca. `fijo=1` pinta un solo fotograma (útil en pestañas de fondo; `t=5` elige el momento).
El título de la pestaña dice los triángulos. Tipos: `npx tsc --noEmit`.

Se da por hecha cuando se ha mirado de lejos (vista 330, caida .7), de cerca cada foco, de noche y desde los dos lados, y
se ha hecho **una segunda vuelta entera** mejorando lo más flojo.
