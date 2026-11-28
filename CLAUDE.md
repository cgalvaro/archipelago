# El Archipiélago

Página pública «sobre mí» de Álvaro Casado: un mar en pixel art que se recorre en barco. Sitio estático.

## Leer antes de tocar nada

1. `README.md`: el encargo y lo que ya está decidido (no se reabre).
2. `spec.md`: el diseño completo. Solo existe en local; **no se sube**.
3. `docs/SISTEMA.md`: arquitectura, esquema de contenido, contrato juego-interfaz y plan por olas.
4. `docs/UI.md` y `diseno/prototipo.html`: la interfaz y la sensación. El prototipo manda.

## Reglas

- **El repositorio es público.** Nunca se sube `spec.md`, `fotos/tfg/sin_clasificar/`, `privado/` ni nada con
  nombres de clientes, herramientas internas de Laborai, familia, pareja, amigos, salud, correo, teléfono o dirección.
  Antes de cada commit: `git status` y revisar que solo entra lo previsto.
- **No se inventa contenido.** Lo que falta de Álvaro se marca con `pendiente` y se ve en pantalla.
- **Una sola fuente**: todo texto visible sale de `contenido/contenido.json`. El juego no lleva textos propios.
- **Regla de contenido**: como mucho 4 hitos por isla (5 en Estudios y Deporte), 25 palabras cada uno, 10 trofeos.
- **El barco ni choca ni se queda pillado**: llega a la orilla, la isla queda visitada y sigue navegando
  (`docs/SISTEMA.md` §8).
- **Ocho islas, sin relleno** (`docs/SISTEMA.md` §10): Origen, Estudios, Trabajo, Baby VC y Mi startup en orden
  cronológico y unidas por una ruta; Deporte, Projects y Free time al sur. Cada objeto de una isla representa un hito.
- **Toda foto se apunta en `fotos/fuentes.md`** con origen, autor y licencia antes de usarla.
- La bitácora funciona sin JavaScript. Primera carga por debajo de 2 MB. 60 fotogramas en un móvil medio.
- Phaser fijado en 3.90; no subir de versión mayor sin preguntarlo.
- Sin logotipos ni arte de terceros, con una excepción: la imagen oficial de Brawl Stars, siempre con su pie de
  crédito (`fotos/fuentes.md`). Fotos con más gente, solo con permiso.
- Nombres de ficheros, variables y comentarios en español, como en el prototipo.

## Trabajo con subagentes

- Cada subagente recibe un paquete de `docs/SISTEMA.md` §5 y solo toca sus carpetas.
- Los contratos (`contenido/esquema.ts`, `src/juego/puente.ts`, `src/estilos/tokens.css`) los cambia solo el agente
  principal.
- Un paquete está hecho cuando cumple su columna «Hecho cuando» y se ha visto funcionar en el navegador, en
  escritorio y a 390 px de ancho.
- Parar al acabar cada fase y enseñarla.
