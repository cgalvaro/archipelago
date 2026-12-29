# El Archipiélago

Página pública «sobre mí» de Álvaro Casado: un mar pixelado en 3D (Three.js) que se recorre en barco. Sitio estático: TypeScript y Vite.

## Leer antes de tocar nada

1. `README.md`: el encargo y lo que ya está decidido (no se reabre).
2. `spec.md`: el diseño completo. Solo existe en local; **no se sube**.
3. `docs/SISTEMA.md`: arquitectura, esquema de contenido, contrato juego-interfaz y plan por olas.
4. `docs/UI.md`: la interfaz. `docs/EDIFICIOS.md`: cómo se construye una isla en 3D.

## Reglas

- **El repositorio es público.** Nunca se sube `spec.md`, `fotos/tfg/sin_clasificar/`, `privado/` ni nada con
  nombres de clientes, herramientas internas de Laborai, familia, pareja, amigos, salud, correo, teléfono o dirección.
  Laia (Laborai) sí es pública y se puede nombrar (Álvaro, 27-dic-2026).
  Antes de cada commit: `git status` y revisar que solo entra lo previsto.
- **No se inventa contenido.** Lo que falta de Álvaro se marca con `pendiente` y se ve en pantalla.
- **Una sola fuente**: todo texto visible sale de `src/contenido/contenido.ts`. El juego no lleva textos propios.
- **Regla de contenido**: como mucho 4 hitos por isla (Projects, uno por proyecto), 25 palabras cada uno, 5 trofeos, 2 o 3 fotos por isla (Projects, una por proyecto).
- **Los proyectos llevan solo la fecha**: nada de «en marcha», «live» ni otros estados. Los repositorios privados no se
  nombran sin permiso de Álvaro.
- **El barco ni choca ni se queda pillado**: llega a la orilla, la isla queda visitada y sigue navegando
  (`docs/SISTEMA.md` §8).
- **Seis islas, sin relleno** (`docs/SISTEMA.md` §11, que manda sobre todo lo anterior): Studies, Work, Baby VC y
  My startup en orden cronológico y unidas por una ruta; Projects y Fun al sur. Cada objeto de una isla representa
  un hito.
- **La página va en inglés**; el español es el segundo idioma.
- **Toda foto se apunta en `fotos/fuentes.md`** con origen, autor y licencia antes de usarla.
- La bitácora funciona sin JavaScript. Primera carga por debajo de 2 MB. 60 fotogramas en un móvil medio.
- Motor: Three.js, sin Phaser (decisión de Álvaro, 27-dic-2026). El mundo se pinta a baja resolución y se amplía: el
  aspecto pixelado no se pierde.
- Sin logotipos ni arte de terceros. Fotos con más gente, solo con permiso.
- Nombres de ficheros, variables y comentarios en español, como en el prototipo.

## Trabajo con subagentes

- Cada subagente recibe un paquete de `docs/SISTEMA.md` §5 y solo toca sus carpetas.
- Los contratos (`src/islas/tipos.ts`, `src/motor/`, `src/mundo/mapa.ts`, `src/contenido/`) los cambia solo el agente
  principal.
- Un paquete está hecho cuando cumple su columna «Hecho cuando» y se ha visto funcionar en el navegador, en
  escritorio y a 390 px de ancho.
- Parar al acabar cada fase y enseñarla.
