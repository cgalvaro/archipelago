# El Archipiélago · encargo

Página pública «sobre mí» de Álvaro Casado: un mapa de islas en pixel art, estilo máquina recreativa, por el que se
navega en barco. Cada isla enseña en pocas frases algo que hace o de lo que está orgulloso.

## Arrancar

```
npm install
npm run dev        http://localhost:5178 · taller.html?isla=trabajo para ver una isla suelta
npm run build      comprueba tipos y deja la web en dist/
```

Cómo está hecho: `docs/SISTEMA.md` §12. Lo que sigue es el encargo original; en lo técnico manda §12.

## Qué hay aquí

| Fichero | Qué es |
|---|---|
| `spec.md` | El diseño completo: idea, regla de contenido, mapa, las diez islas con sus hitos, trofeos, comunidades, navegación, estilo, qué es público, fases y lo que falta de Álvaro. **Es la fuente de verdad.** |
| `fotos/tfg/` | Siete fotos del TFG de Álvaro ya elegidas y con nombre (el scaffold en la mano, poros al microscopio, impresora, ensayo de fatiga, estufa, preparación, postcurado). En `sin_clasificar/`, el resto de imágenes del documento (gráficas y otras máquinas; una tiene a una persona al fondo: no usar). |
| `mockup.html` | Maqueta estática de cinco pantallas (inicio, mapa, islas, vitrina, faro). Ábrela en el navegador. Marca el **aspecto**: paleta, tipografías, marcos, tono de los textos. |

## Qué es el mockup y qué no

- **Sí**: la referencia de estilo. Azul noche, mar con tramado, neones, marcador de juego, las cuatro tipografías y
  la longitud de las frases.
- **No**: el arte final ni la arquitectura. Las islas se pintan con fórmulas para dar la idea; el arte definitivo son
  sprites y mapas de baldosas hechos a mano. No reutilices su código de dibujo.
- Nada en él funciona: no hay barco que se mueva ni botones que hagan algo.

## Lo que ya está decidido (no reabrir)

1. **Resumen, no historias**: como mucho 4 hitos por isla, una frase cada uno (25 palabras), unos 30 en total.
2. **Once trofeos** que destacan sobre el resto (`spec.md` §2). Álvaro puede reordenarlos.
3. **Súper arcade con tipografía cuidada**: la letra de píxel solo en rótulos cortos; los textos, en Inter.
4. **Se entiende sin jugar**: el «Cuaderno de bitácora» da lo mismo en HTML plano y funciona sin JavaScript.
5. **Un solo fichero de contenido** (`contenido.json`) del que salen el juego y la bitácora, en español e inglés.
6. **Sitio estático**: Three.js, TypeScript y Vite; sin servidor ni base de datos.
7. **Proyecto y repositorio propios**, fuera de Daro. La página no lee nada de Daro.
8. **Navegar es una experiencia inmersiva** (`spec.md` §6): barco con peso, cámara que acompaña, mar vivo, islas que
   se descubren y nada que tape el mar. El mockup es estático y no lo enseña; el spec manda.
9. **Enlaces de contacto** siempre visibles: X [@alvarocasadog](https://x.com/alvarocasadog), GitHub
   [cgalvaro](https://github.com/cgalvaro) y LinkedIn. Sin correo ni teléfono.

10. **En directo** (`spec.md` §6 bis): la página enseña en qué anda hoy, leyendo solo su GitHub público mediante
    una tarea programada que guarda `en_directo.json`. Va en la fase 3; en la fase 1 la bitácora ya puede llevar el
    bloque «Ahora mismo».

11. **Quiere fundar una startup y la página lo dice** (`spec.md` §4.12): la isla mayor de la niebla, la grada vacía
    del Astillero y una línea en la bitácora. El mockup no lo enseña.
12. **Vienen más juegos**: los subirá al repositorio público `Games`; la Isla Arcade deja máquinas reservadas.

13. **Todo lleva foto** (`spec.md` §6 ter): propia si la hay, real encontrada con permiso si no, y genérica de banco
    libre como último recurso, diciéndolo en el pie. Buscar las fotos es tarea de la fase 0 y cada una se apunta en
    `fotos/fuentes.md` con su origen y su permiso. El mockup no las enseña.

## Privacidad (no negociable)

- Solo se publica lo que aparece en `spec.md` §4 y §5.
- Nunca: familia, pareja, nombres de amigos, salud, horarios, dirección, correo, teléfono, clientes de BCG.
- El cliente de Accenture y los nombres internos de Laborai no se nombran hasta que Álvaro lo diga. Laia ya es pública y se nombra.
- No uses logotipos de empresas; nombre en texto y color. Fotos con más gente, solo con permiso.

## Qué tienes que hacer

Por fases; cada una termina en algo que se puede enseñar. Para al acabar cada fase y enséñala.

| Fase | Entregable | Hecho cuando |
|---|---|---|
| 0 · Contenido | `contenido.json` con islas, hitos, trofeos y banderas de `spec.md`, en ES y EN | Cada dato coincide con el spec; lo marcado con ⚠ queda como pendiente visible, no inventado |
| 1 · Bitácora | Página HTML de resumen (qué hago · de qué estoy orgulloso · cómo soy) con el estilo del mockup | Se lee en un móvil, cabe impresa en una hoja y funciona sin JavaScript |
| 2 · Mar y una isla | Pantalla de inicio, mar navegable, minimapa e Isla Arcade con la máquina de marcianitos jugable | Alguien que no lo ha visto llega a la isla y juega sin ayuda, en ordenador y en iPhone |
| 3 · Todas las islas | Las diez islas, banderas, islotes y niebla | Recorrido entero a 60 fotogramas en un móvil medio; primera carga por debajo de 2 MB |
| 4 · Pulido | Día y noche, sonido (apagado por defecto), vitrina, isla secreta, Lola | Cinco personas lo prueban y no se atascan |

## Pendiente de Álvaro

Lo que falta está en `spec.md` §11. No lo inventes: deja el hueco señalado y sigue con lo demás.

- Brawl Stars: equipo o liga y qué decidió. Marcianitos: lenguaje y si conserva el código (si lo hay, pórtalo).
- Maratón: fecha y marca. Triatlón: cuál y distancia.
- Qué proyectos van al Astillero y una frase de cada uno.
- Los libros de la estantería del Faro y las seis frases de su «manual».
- Arte: propio, pack con licencia o generado y retocado. Dominio.

## Referencias de estilo

- boat.dev: mar pixelado con tramado y un titular limpio encima. Es el tono.
- gulipad.com: saludo de entrada, «manual» sobre cómo es, proyectos abandonados a la vista.
- cgalvaro.github.io/Finales_ICAI_122026: solo como ejemplo de tipografías cuidadas; su minimalismo no es el objetivo.
