# El Archipiélago · sistema y plan de desarrollo

> Borrador de arquitectura (28-nov-2026). Completa a `spec.md`, no lo sustituye. Referencia de UI y de sensación:
> `index.html` (la página publicada; `diseno/prototipo.html` solo redirige a ella); guía de interfaz: `docs/UI.md`; reglas para los agentes: `CLAUDE.md`.

## 1. Decisiones de arquitectura

| Tema | Decisión | Por qué |
|---|---|---|
| Generador | **Astro** (usa Vite por debajo) | La bitácora tiene que funcionar sin JavaScript y salir del mismo `contenido.json` que el juego. Astro da HTML estático, rutas `/` y `/en/`, una página por isla para compartir e imágenes en dos tamaños sin escribir nada a mano. |
| Motor | **Phaser 3.90, versión fijada** | Es lo decidido. `latest` en npm ya es Phaser 4.2: no instalar sin fijar versión. Phaser solo pinta el mundo. |
| Interfaz | **HTML y CSS encima del lienzo**, sin framework | Las cuatro tipografías, el teclado y el lector de pantalla salen gratis. Marcador, ficha, vitrina y minimapa son DOM. |
| Una fuente, un DOM | La ficha de una isla en el juego **es** el `<article>` de esa isla en la bitácora, recolocado en el panel | Juego y bitácora no pueden decir cosas distintas, y no hay plantillas duplicadas. |
| Mar | **Un sombreador** (ruido, tramado Bayer 4×4, rampa de 6 azules, espuma por campo de distancia) | Es el 70 % de la pantalla. El prototipo lo trae funcionando y sirve igual para el horizonte y para la vista cenital. |
| Entrada | El mismo plano de mar visto en perspectiva; la cámara gira 90° y se levanta hasta quedar cenital | Cumple «sin corte» de `spec.md` §6. Con «reducir movimiento», corte directo. |
| Carga | Inicio = HTML + CSS + un lienzo ligero con el mar. Phaser se descarga al pulsar «Zarpar» (y se precarga en reposo) | Los 5 primeros segundos no dependen de 350 kB de motor. |
| Estado | `localStorage` (`archipielago:v1`): islas visitadas, trofeos, idioma, sonido | Sin servidor. |
| En directo | GitHub Actions cada hora: lee la API pública, **reconstruye y publica** solo si cambió | El bloque «Ahora mismo» queda como HTML estático (funciona sin JS) y no se ensucia el historial con un commit por hora. |
| Juegos | Cada máquina es un `iframe` a `cgalvaro.github.io/Games/<juego>/` con un contrato `postMessage` (puntos, salir) | Un juego nuevo es una entrada en el contenido, no código aquí. |
| Alojamiento | GitHub Pages; `base` configurable para pasar a dominio propio | Mismo origen que `Games`. |

## 2. Estructura

```
contenido/contenido.json      única fuente: islas, hitos, trofeos, banderas, textos ES/EN
contenido/esquema.ts          validación (zod): ≤4 hitos por isla, ≤25 palabras, 6 trofeos, ES y EN completos
src/pages/                    index (inicio + bitácora), en/, isla/[id]
src/componentes/              Marcador, Ficha, Vitrina, Instax, Chip… (Astro, sin JS)
src/estilos/tokens.css        los tokens del prototipo, tal cual
src/juego/                    arranque perezoso de Phaser
  mar/ (sombreador)  barco/ (física pura, con tests)  camara/  islas/<id>/  puente.ts
src/juego/puente.ts           eventos tipados juego ↔ DOM: cerca, atracar, trofeo, viajar
scripts/en-directo.ts         genera en_directo.json en el build
publico/arte/                 atlas de sprites y mapas de Tiled
```

Reglas: `src/juego` no escribe textos (los lee del DOM o del contenido); el DOM no conoce Phaser, solo `puente.ts`.

## 3. Lo que fija el prototipo

- Tokens de color, tipografía, sombras duras y transiciones a saltos (`steps`).
- Componentes: chip, botón, marcador, ficha lateral (hoja inferior en móvil), instantánea, tabla de récords, aviso de
  trofeo, etiqueta de isla, minimapa con viaje rápido, brújula hacia «MI STARTUP», línea «en directo».
- El panel nunca tapa el barco: la cámara desplaza su ancla.
- Constantes de barco y cámara (objeto `B`): empuje 150, roce de proa 1,5, roce de banda 5, giro 2,9 rad/s,
  adelanto 0,55 s, seguimiento 3,2. Pasan tal cual a `src/juego/barco`.
- Resolución lógica: escala entera `max(2, floor(min(ancho/400, alto/225)))`.
- **No** fija el arte: islas y edificios son de relleno.

## 4. Avisos encontrados al revisar la base

1. **El repositorio es público y `spec.md` no debe subirse tal cual**: nombra herramientas internas de Laborai y
   habla del cliente de Accenture. `.gitignore` ya lo excluye, junto con `fotos/tfg/sin_clasificar/`.
2. **Trofeos: 11 en la lista, 12 marcados en las islas** (baby vc lleva dos copas en §4.6 y una en §2). El prototipo
   los trata como un solo trofeo con dos hitos.
3. Node local es 20; comprobar la versión mínima de Astro antes de montar el proyecto.
4. Lista de palabras prohibidas (clientes) para el control automático: fuera del repositorio, como secreto de CI.

## 5. Plan para Opus con subagentes

Cada paquete toca carpetas distintas; los de una misma ola van en paralelo.

| Ola | Paquete | Carpetas | Hecho cuando |
|---|---|---|---|
| 0 | Andamiaje: Astro, tokens, esquema, `puente.ts`, CI | raíz, `src/estilos`, `contenido/esquema.ts` | `npm run build` y los tests pasan en vacío |
| 0 | `contenido.json` ES/EN desde `spec.md` | `contenido/` | Pasa el esquema; lo marcado con ⚠ queda como pendiente visible |
| 1 | Bitácora y componentes | `src/pages`, `src/componentes` | Sin JS, en móvil y en una hoja impresa |
| 1 | Mar y pantalla de inicio (portar el sombreador) | `src/juego/mar` | Igual que el prototipo, 60 fps |
| 1 | Barco, cámara y llegada a isla (§8), con tests | `src/juego/barco`, `camara` | Mismas constantes; llega, resbala y rodea en las diez islas |
| 2 | Interfaz de mar: ficha, vitrina, minimapa, avisos | `src/juego/ui` | Flujo completo con una isla |
| 2 | Isla de los estudios completa, de punta a punta | `src/juego/islas/estudios` | Alguien llega, ve los hitos y sigue sin ayuda |
| 3 | Las otras seis islas, una por subagente | `src/juego/islas/<id>` | Recorrido entero; primera carga < 2 MB |
| 3 | En directo | `scripts/`, `.github/` | Fichero viejo o ausente → muelle en calma |
| 4 | Día y noche, sonido, isla secreta, Lola, imagen para compartir | varios | Cinco personas no se atascan |

## 6. Esquema de `contenido.json`

Se valida con zod en `contenido/esquema.ts`; el build falla si no pasa.

```ts
type Texto = { es: string; en: string };
type Pendiente = string;              // nota de lo que falta de Álvaro; nunca se inventa el dato

interface Contenido {
  meta: { actualizado: string;        // AAAA-MM-DD
          titular: Texto; entrada: Texto; rumbo: Texto;
          contacto: { x: string; github: string; linkedin: string } };
  trofeos: Trofeo[];                  // 6 (§11), en el orden de la vitrina
  islas: Isla[];                      // 6 (§11); una lleva futuro: true
  ruta: IslaId[];                     // las cinco con fecha, en orden cronológico
  banderas:{ id: string; nombre: string; periodo: Texto; isla: IslaId; linea: Texto; color: string; pendiente?: Pendiente }[];
  queHago: { texto: Texto; pie: Texto }[];
  comoSoy: { gustos: Texto[]; idiomas: Texto[]; libros: Libro[]; manual: Texto[]; pendiente?: Pendiente };
  juegos:  { id: string; titulo: Texto; estado: 'jugable' | 'proximamente'; url?: string }[];
  enDirecto: { ocultar: string[] };   // repositorios que no se enseñan
}
interface Isla   { id: IslaId; nombre: Texto; corto: Texto; fase: Texto; sub: Texto; acento: string;
                   mapa: Punto; hitos: Hito[]; fotos: Foto[]; interaccion: Texto }   // 2 o 3 fotos por isla
interface Hito   { id: string; texto: Texto; pie: Texto; trofeo?: TrofeoId; enlace?: string;
                   pendiente?: Pendiente }
interface Trofeo { id: TrofeoId; texto: Texto; isla: IslaId }
interface Foto   { src: string; alt: Texto; pie: Texto; origen: 'propia' | 'encontrada' | 'recurso';
                   credito?: string; recorte?: { x: number; y: number; ancho: number; alto: number } }
interface Libro  { titulo: string; autor: string; linea: Texto; favorito?: true; color: string }
type Punto = { x: number; y: number };   // píxeles de mundo (1680 × 800)
```

Reglas que comprueba el esquema:

- 1 a 4 hitos por isla (5 en Estudios y Fun, §10); cada `texto` con 25 palabras como mucho en los dos idiomas.
- Todo `trofeo` de un hito existe en `trofeos`, y cada trofeo lo lleva al menos un hito de su isla.
- ES y EN rellenos en todo; solo se admite EN vacío si el elemento lleva `pendiente`.
- `origen: 'recurso'` obliga a que el pie lo diga («imagen de recurso»); `'encontrada'` obliga a `credito`.
- Un elemento con `pendiente` se pinta con la etiqueta amarilla en desarrollo y da aviso (no error) al publicar.
- Control de privacidad en CI: lista de términos prohibidos leída de un secreto, nunca del repositorio.

La foto de los poros al microscopio (`fotos/tfg/02_microscopio_poros.jpeg`) es una captura con la interfaz del
programa del microscopio alrededor: lleva `recorte` para quedarse solo con la micrografía.

## 7. Contrato entre juego e interfaz (`puente.ts`)

```ts
type DelJuego =
  | { tipo: 'listo' }
  | { tipo: 'posicion'; x: number; y: number; rumbo: number }   // 10 veces por segundo: minimapa y brújula
  | { tipo: 'cerca'; isla: IslaId | null }                      // abre o cierra la ficha
  | { tipo: 'descubierta'; isla: IslaId }
  | { tipo: 'llegada'; isla: IslaId }                           // tocó la orilla: la interfaz marca la visita y da los trofeos
  | { tipo: 'objeto'; isla: IslaId; objeto: string };           // interacción propia de la isla

type AlJuego =
  | { tipo: 'zarpar' }
  | { tipo: 'rumbo'; isla: IslaId }                             // botón «Atracar» y tecla E
  | { tipo: 'viajar'; isla: IslaId }                            // viaje rápido del minimapa
  | { tipo: 'panel'; lado: 'derecha' | 'abajo' | null; px: number }  // para correr el ancla de la cámara
  | { tipo: 'pausa'; si: boolean } | { tipo: 'sonido'; si: boolean };
```

El progreso (islas visitadas y trofeos) vive en el lado de la interfaz (`progreso.ts` sobre `localStorage`); el juego
lo consulta, no lo guarda.

## 8. Llegada a una isla (decisión de Álvaro, 28-nov-2026)

El barco **ni choca ni se queda pillado**: no hay rebote, ni amarra, ni cuerda. Al llegar a la orilla deja de avanzar
hacia tierra y resbala a lo largo de la costa; con cualquier otro rumbo sigue navegando al instante (parado vira
más rápido). **Llegar a la orilla ya es visitar la isla**: se dan los trofeos y la ficha sin pulsar nada. Tocar una
isla, el botón «Ir a la isla» o la tecla E ponen rumbo a ella. Si el destino tocado queda detrás de una isla, el
barco la rodea siguiendo la orilla. Sustituye al aviso «Atracar» de `spec.md` §6. Simulado en el prototipo: 40
llegadas (diez islas, cuatro lados) y 40 rodeos, sin entrar en tierra ni atascarse.

## 9. Más decisiones de Álvaro (28-nov-2026)

- **Sin islas pequeñas.** Fuera los islotes de viajes (Cabo Verde, Florencia, costa oeste) y las siluetas menores de
  la niebla (Asia, MBA, paracaídas). La página es para que alguien que no le conoce vea lo que ha hecho. En la niebla
  queda una sola silueta con el rótulo «NEXT TRAIL» (antes «MI STARTUP · POR FUNDAR»); la brújula apunta a ella
  con el mismo nombre. Que quiere fundar una startup lo siguen diciendo la pantalla de inicio y la bitácora. Sustituye a `spec.md` §4.11 y al final de §4.12; en el esquema desaparece
  `islotes` y `niebla` tiene un único elemento.
- **Lo que hay en cada isla representa lo que cuenta.** Cada hito tiene su objeto reconocible sobre la isla: en la
  del deporte, dos judokas en un tatami, el banco del gimnasio, la pista de tenis y la de atletismo con un corredor
  y arco de meta. Nada de relleno genérico: si un edificio no corresponde a un hito, sobra.
- **Sin marcianitos**: fuera el hito y su trofeo. Quedan **10 trofeos** y la isla Arcade con dos hitos (Brawl Stars
  y Olimpiada de Economía); tampoco hay ya máquina jugable obligatoria en la fase 2.
- **Astillero sin icai-deck ni TailorIt**: quedan Daro y Finales ICAI, más la grada vacía «AQUÍ VA LA MÍA». No hay
  barco hundido.
- **Isla del deporte, cinco hitos**: maratón de Madrid, triatlón sprint en la Casa de Campo (2025), judo (subcampeón
  de Madrid de pequeño), tenis de toda la vida y gimnasio. Judo y tenis van separados; pádel y windsurf, fuera. Es
  la única isla que pasa de cuatro hitos: el esquema admite hasta cinco.
- **Fotos**: las de baby vc salen de sus publicaciones de LinkedIn; lo demás, de bancos con licencia libre mientras
  no haya foto propia. Cada una está apuntada en `fotos/fuentes.md`.
- **Brawl Stars con imagen oficial y crédito**: la página no es comercial, así que la isla Arcade usa la imagen de
  Supercell (una captura de dentro del juego, sin rótulos) con el pie «Brawl Stars · © Supercell»; el aviso «material
  no oficial, no respaldado por Supercell» va en la página de créditos. Es la única excepción a «sin arte de terceros».
- **Pies de foto sin referencia**: las imágenes de recurso son provisionales y su pie no cita autor ni licencia. Los
  créditos se guardan en `fotos/fuentes.md` y, si alguna llega a publicarse, salen en la página de créditos.

## 10. Mapa definitivo: siete islas (decisión de Álvaro, 28-nov-2026)

Sustituye al mapa de diez islas de `spec.md` §3 y §4 y a lo que digan en contra las secciones anteriores.

| # | Isla | Qué reúne | Hitos |
|---|---|---|---|
| 1 | **Puerto de origen** · 2003 | Madrid y bachillerato | 2 |
| 2 | **Estudios** · 2021 | ICAI y Boston juntos: grado doble, año en BU, beca de excelencia, TFG, máster | 5 |
| 3 | **Trabajo** · 2025 | Accenture, BCG (con la oferta) y Laborai | 3 |
| 4 | **Baby VC** · 2026 | Fellow, Community Lead, evento del 21-nov | 3 |
| 5 | **Mi startup · por fundar** | Lo que viene. Isla de verdad, entre la niebla, y se puede visitar | 2 |
| — | **Projects** | Daro, Finales ICAI y la grada vacía (antes «Astillero») | 2 |
| — | **Fun** | Deporte y tiempo libre juntos: tenis, maratón de Madrid, gimnasio, leer y el Manual | 5 |

- **El orden cronológico se ve.** Las cinco primeras van de oeste a este y las une una **ruta punteada** que acaba
  en la niebla; cada etiqueta lleva su año delante («2021 ESTUDIOS»). La ruta sale también en el minimapa. Las dos (Projects y Fun)
  sin fecha quedan al sur, fuera de la ruta. Dentro de cada ficha los hitos van de más antiguo a más reciente.
- **Mapa más pequeño**: 1680 × 800 px de mundo (antes 2400 × 900); de punta a punta, unos 20 segundos.
- **La niebla es pequeña y solo envuelve la isla de la startup.** El rótulo vuelve a ser «MI STARTUP · POR FUNDAR»;
  al llegar, la niebla se abre y la isla enseña andamios vacíos y una bandera en blanco. La brújula apunta a ella.
- **Seis trofeos**: oferta de BCG, baby vc, maratón de Madrid, año en Boston, Beca de Excelencia y Daro.
- **Fuera del todo**: Olimpiada de Economía, Atrévete Academy, triatlón, judo y Brawl Stars. Con Brawl Stars se va
  también su imagen: ya no hay ninguna excepción a «sin arte de terceros».
- **Hitos por isla**: cuatro como norma; Estudios y Fun llegan a cinco.
- En el esquema: `islas` tiene 7 elementos, una de ellas con `futuro: true`; `ruta` es la lista ordenada de las
  cinco islas con fecha; desaparecen `niebla` e `islotes`.

## 11. Estado vigente (decisiones de Álvaro, 28-nov-2026, tarde)

**Esta sección manda sobre todas las anteriores y sobre `spec.md` y `README.md`.** El prototipo ya la refleja.

- **La página va en inglés.** El inglés es el idioma por defecto; el español queda como segundo idioma.
  El botón «EN · ES» cambia todo en caliente y recuerda la elección; en el prototipo el español es un diccionario
  con el texto inglés como clave, y en el sitio real serán los dos campos (es, en) de cada texto.
- **Seis islas.** Sin Puerto de origen.

| # | Isla | Hitos |
|---|---|---|
| 1 | **Studies** · 2021 | ICAI (las dos carreras y el máster, en un solo hito) · año en Boston University · Excellence Scholarship · investigación con scaffolds |
| 2 | **Work** · 2025 | Accenture · BCG, Visiting Associate en Private Equity · Laborai, Founder's Associate |
| 3 | **Baby VC** · 2026 | Fellow · Community Lead · Founders Day |
| 4 | **My startup** · NEXT | Tres líneas, en este orden y sin más detalle: «The Exponential Fellowship ;)» (el guiño va tal cual), «Stanford MBA» y «I want to start a company.». Entre la niebla, visitable |
| — | **Projects** | Finales ICAI · Black Swan (ampliado en §12) |
| — | **Fun** | Maratón de Madrid · gimnasio · lectura |

- **Fuera**: notas y medias, la fecha de graduación, el «proyecto de pricing» de BCG, el detalle de lo que hace en
  Laborai, tenis, idiomas (ninguno), Lola, el Manual («cómo pienso y cómo trabajo»), y todo lo retirado en §10.
- **Vocabulario**: «scaffolds», no «andamios». El evento de baby vc se llama «Founders Day».
- **Cinco trofeos**: oferta de BCG, baby vc, maratón, año en Boston University, Excellence Scholarship.
- **Dos o tres fotos por isla, en collage**: instantáneas montadas una sobre otra en la ficha, sin scroll. Al pulsarlo
  (o Intro), **explotan**: salen volando a pantalla completa, grandes y en color, con chispas de píxel; al pulsar otra
  vez (o Esc) vuelven a su sitio. En el esquema, `fotos: Foto[]`. Una foto que no carga se quita sola.
- **Mapa**: 1440 × 800 px. La ruta une Studies → Work → Baby VC → My startup.
- **Black Swan** es un repositorio público suyo (`cgalvaro/black-swan`): juego diario de palabras.
- **Sin datos de actividad de ejemplo**: fuera de la bitácora «Right now», «This week» (con su tira de cuadraditos)
  y «Updated», y fuera del mapa el chip «NOW · FINALES ICAI · 3 H AGO». Lo de §1 y §6 bis sobre el bloque «Ahora mismo» de la bitácora queda sin efecto.
- **Enlaces**: Finales ICAI y Black Swan llevan enlace a su web (`enlace` del hito).
- **BCG**: «designed a 100K+ product web scraper end to end and helped with the pricing strategy». El scraper lo hizo él
  entero; en la estrategia ayudó. Work lleva dos fotos: el submarino y la oficina de BCG.
- **Lectura**: novela histórica (Posteguillo, Pérez-Reverte, Sánchez-Garnica, Chicot); ahora lee *Nexus* y *No One
  Works Here*. La foto es un montaje con las siete portadas.
- **Fotos aportadas por Álvaro**: ICAI, el submarino S-81 (Accenture), la oficina de BCG y las de baby vc, que ya
  se publican. Detalle y pendientes de licencia en `fotos/fuentes.md`.

## Pendiente

- Canal de arte (propio, pack con licencia o generado y retocado): decisión de Álvaro (`spec.md` §11.8).
- Bajar a tierra y andar por la isla (`spec.md` §6): el prototipo se queda en el amarre.

## 12. Versión en 3D (decisión de Álvaro, 27-dic-2026)

**Manda sobre todo lo anterior en lo técnico.** La página pasa a Three.js con TypeScript y Vite; ni Phaser ni Astro.

| Carpeta | Qué hace |
|---|---|
| `src/contenido/` | Los textos en los dos idiomas y la bitácora. La compilación escribe la bitácora en el HTML: se lee sin JavaScript |
| `src/motor/` | `obra.ts` (piezas para construir), `materiales.ts` (luz a escalones y texturas de píxel), `pixelado.ts` (contornos, resplandor, tramado), `mar.ts`, `cielo.ts` (hora del día) |
| `src/mundo/` | `mapa.ts` (forma y altura de las islas), terreno, flora, gente, barco y vida |
| `src/islas/` | Una por fichero. Contrato en `tipos.ts`, guía en `docs/EDIFICIOS.md` |
| `src/interfaz/` | Ficha, charla, fotos, minimapa y sonido, en HTML sobre el lienzo |
| `src/principal.ts` | Cámara, controles y bucle |

- **Pixelado**: el mundo se pinta a 1/2–1/4 de la pantalla y se amplía sin suavizar. La cámara avanza de píxel en píxel.
- **Projects** es un puerto con un barco por proyecto, del más antiguo al más nuevo, y solo con su fecha: sin estados.
- **Mapa**: 2200 × 1300. Controles nuevos: rueda (acercar), botón derecho o Q/R (girar), N (hora del día).
- **Publicación**: `.github/workflows/publicar.yml` compila y sube `dist/`. En los ajustes del repositorio, Pages > Source
  tiene que estar en «GitHub Actions».
- **Daro, fuera** de la página, con su barco y su trofeo (Álvaro, 27-dic-2026): cinco barcos y cinco trofeos.
- **Beca de Excelencia**: 2024, 2025 y 2026. **My startup**, también en la charla: Exponential, Stanford y startup (Álvaro, 27-dic-2026).
- **Bitácora en cuaderno** (Álvaro, 27-dic-2026): `src/interfaz/letra.ts` saca de cada letra de Mynerve su esqueleto y lo ordena en
  trazos; `cuaderno.ts` reparte el texto en páginas y le pone tiempo; `libro.ts` es la escena (se carga al abrirla, 37 kB). El
  contenido llega de `cuaderno()` en `src/contenido/bitacora.ts`. El boli escribe y descansa a la izquierda: es de zurdo.
- **Música** (Álvaro, 27-dic-2026: la anterior, de notas al azar, sonaba mal): vals lento de piano con sordina y olas, escrito nota a
  nota en `src/interfaz/sonido.ts`. Lleva su propio reloj y no acumula notas si la pestaña se para.
- **Finales ICAI, fuera** de la página, con su barco y su foto (Álvaro, 27-dic-2026): quedan cuatro barcos.
- **Rumbo**: «A startup in SF» sustituye a «I want to start a company» en toda la página (Álvaro, 27-dic-2026).
- **Detalles**: ni cuadro «AC» ni puntos «·» en pantalla; las teclas van entre corchetes, «TALK [E]» (Álvaro, 27-dic-2026).
- **Un porqué corto en cada sitio** (Álvaro, 29-dic-2026): en la charla, lo que hace o quiere lleva su motivo en una frase corta. En
  My startup son tres sitios: los andamios (Exponential), los arcos de arenisca (Stanford) y la bandera (la startup). Si el motivo
  no lo ha dicho Álvaro, no se pone.
- **Projects lleva cuatro fotos**, una por proyecto (Álvaro, 29-dic-2026): excepción a las dos o tres por isla.
