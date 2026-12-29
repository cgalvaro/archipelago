# El Archipiélago · guía de interfaz

La referencia viva es `index.html`, en la raíz (hay que servir la carpeta: `python -m http.server 4173`). Esta guía
dice qué de ese fichero es norma. Si la guía y el prototipo no coinciden, manda el prototipo y se corrige la guía.

## 1. Principio

Una máquina recreativa con tipografía de revista. El mundo es de píxel; el texto, nunca. Todo lo que se lee va en
HTML encima del lienzo, a la resolución de la pantalla.

## 2. Tokens

| Grupo | Token | Valor | Uso |
|---|---|---|---|
| Fondo | `--noche` / `--noche-2` / `--panel` | `#070b2e` / `#0b1242` / `#0f1856` | Página, cajas, panel lateral |
| Línea | `--linea` / `--linea-2` | `#2a3aa8` / `#4a5fe0` | Bordes en reposo / bordes de pieza activa |
| Texto | `--texto` / `--suave` / `--tenue` | `#eef2ff` / `#a9b6f5` / `#6f7fd6` | Principal, secundario, datos de pie |
| Neón | `--oro` `--cian` `--rosa` `--verde` `--rojo` | `#ffd23f` `#3df2ff` `#ff4fd8` `#58e08a` `#ff5a5f` | Ver «Color con significado» |
| Mar | rampa de 6 | `#0a1560 #12228f #1b33b8 #2f50dc #5a7df2 #a6bcff` | Solo el mar y el cielo, siempre tramados |
| Sombra | `--sombra` | `4px 4px 0 #000` (3 en chips, 6 en paneles) | Dura, sin desenfoque |
| Tiempo | `--paso` | `steps(6,end)` | Todas las transiciones van a saltos |

Sin esquinas redondeadas, sin degradados suaves, sin sombras difusas. La única excepción es el velo de la barra
superior, que deja ver el mar.

### Color con significado

- **Oro**: trofeos, cifras del marcador y la acción principal. Nada más es dorado.
- **Verde**: en directo y visitado. **Rosa**: la fase o época de una isla. **Cian**: numeración y nombre de isla en tablas.
- El acento de cada isla (`spec.md` §7) solo aparece en su cuadrado de la bitácora, en el minimapa cuando está
  visitada y en su arte.

## 3. Tipografía

| Papel | Familia | Tamaños | Regla |
|---|---|---|---|
| Titulares | Bricolage Grotesque 700 | `clamp(2.1rem, 6.2vw, 4.6rem)` en inicio; 1,7 rem en ficha | Interlineado 0,96–1,05; espaciado −0,03 a −0,045 em |
| Texto | Inter 400–600 | 16 px base; 0,92 rem en hitos | Máximo 46–60 caracteres por línea |
| Rótulos de juego | Silkscreen 700 | 8–13 px | Siempre mayúsculas, nunca más de una línea ni una frase |
| Datos | JetBrains Mono 500–700 | 11 px en pies; 0,8–0,95 rem en tablas | Fechas, cifras, pies de foto |

En producción las cuatro van alojadas en el propio sitio, con subconjunto latino.

## 4. Componentes

| Pieza | Qué es | Estados |
|---|---|---|
| **Chip** | La pieza base: rótulo en Silkscreen sobre fondo noche, borde de 2 px y sombra de 3 | Reposo · encima (fondo `--linea`) · pulsado (se hunde 2 px) · foco (contorno oro de 3 px) |
| **Botón** | Acción. `a` dorado (una por pantalla), `b` oscuro | Igual que el chip; desactivado en verde «✓ VISITADA» |
| **Marcador** | `1UP ÁLVARO · TROFEOS 03/06 · ISLAS 02/07`, centrado en la barra | La cifra salta al cambiar; `TROFEOS` abre la vitrina |
| **Ficha de isla** | Panel a la derecha (344 px); en móvil, hoja inferior de 46 % de alto | Entra a saltos; `X` la cierra y no vuelve hasta salir de la isla |
| **Hito** | Una frase con copa dorada (trofeo) o cuadrado tenue, y pie en mono | — |
| **Instantánea** | Foto con marco blanco. En la ficha llega tramada en azul y pasa a color al pasar por encima | Vacía: rayado azul con «FOTO · PENDIENTE» |
| **Collage** | Las 2 o 3 instantáneas de la isla, superpuestas y giradas; al pasar por encima se abren un poco, y debajo «3 PHOTOS · TAP TO OPEN» | Al pulsar, **explosión**: salen a pantalla completa con un rebote y chispas de píxel; pulsar o Esc las devuelve |
| **Vitrina** | Tabla de récords con los 6 trofeos, en el mismo hueco que la ficha | Los no recogidos, en tenue pero legibles |
| **Paseo con Álvaro** | Al llegar a una isla bajas del barco (un marinero de 8 × 12 px, tú) y Álvaro sale a recibirte a la orilla. Habla en primera persona y te pregunta «¿Adónde vamos?»: cada opción es un objeto de la isla que representa un hito. Vais los dos andando hasta él y allí te lo cuenta, con los datos del hito tal cual. «Volver al barco» os lleva de vuelta a la orilla, donde te dice qué isla toca y se despide. Los guiones van en frases llanas, sin enumeraciones con remate, y explican lo que alguien de fuera no sabe (qué es ICAI, BCG, private equity, Baby VC). En cada isla hay además un vecino que pasea, sin diálogo | **Modo cine**: franjas negras, foco de luz, zoom ×2,1 (×1,8 en móvil) y la cámara os sigue de cerca; al llegar encuadra también el objeto, señalado con flecha y esquinas doradas · se ocultan ficha, etiquetas y minimapa · «!» sobre Álvaro hasta que hablas con él · bocadillo «…» mientras habla y «?» en el menú · texto a máquina con pausas · el primer toque solo completa la frase, mientras andáis no se pasa de frase y el menú recién salido no se elige · ↑↓ o 1–9 eligen; Esc, ✕, las flechas o tocar el mar te devuelven al barco |
| **Aviso** | Franja dorada bajo la barra: «★ TROFEO 05 · …» | En cola, 3 s cada uno; se aparta si el panel está abierto |
| **Etiqueta de isla** | Año en cian (si la isla tiene fecha), nombre y estrellas | Lejos: oculta · descubierta · seleccionada (oro) · visitada (borde verde) · niebla (discontinua) |
| **Minimapa** | 120 × 57 px lógicos; ruta cronológica punteada, islas visitadas con su acento, baliza de Projects, marco de la vista | Pulsar una isla = viaje rápido con fundido |
| **Brújula** | Flecha que apunta siempre a «Mi startup», la isla de la niebla, en pasos de 22,5° | — |
| **Ruta** | Línea punteada animada sobre el mar que une las islas con fecha, de la más antigua a la niebla | — |
| **En directo** | Chip con cuadrado verde que parpadea: «AHORA · repositorio · hace 3 h» | Sin dato o con más de 7 días: no se muestra |

## 5. Disposición

- **Escritorio**: barra arriba (56 px); panel a la derecha; brújula y minimapa abajo a la derecha; en directo abajo
  a la izquierda; ayuda de controles abajo en el centro hasta el primer movimiento.
- **Móvil** (≤ 760 px): la barra se queda con sello, trofeos, islas y bitácora; minimapa y brújula suben bajo la
  barra; la ficha es hoja inferior.
- **Nada tapa el barco**: con el panel abierto la cámara corre su ancla (180 px a la izquierda en escritorio, un
  20 % hacia arriba en móvil).
- Margen exterior: 16 px (10 en móvil).

## 6. Movimiento

- **Entrada**: 2,6 s. El mar se ve en perspectiva mirando al este; la cámara gira 90° y sube hasta quedar cenital,
  sin corte. Al terminar, edificios y etiquetas aparecen por disolución tramada.
- **Mar**: animado a 8 pasos por segundo. Tramado anclado al mundo, no a la pantalla.
- **Barco**: inercia, derrape corto, escora al virar, estela, y cabeceo de un píxel.
- **Llegada a una isla**: al tocar la orilla deja de avanzar hacia tierra y resbala por la costa. Ni choque ni
  amarra; la isla queda visitada al llegar (ver `SISTEMA.md` §8).
- **Cámara**: se adelanta hacia el rumbo y se arrima a la isla cercana.
- **Interfaz**: todo a saltos (`steps`), entre 0,24 y 0,6 s.
- Con «reducir movimiento»: sin giro de entrada, sin adelanto de cámara, sin cabeceo ni parpadeos.

## 7. Accesibilidad

- Todo se alcanza con teclado: flechas o WASD, `E` rumbo a la isla, `T` vitrina, `B` bitácora, `Esc` cierra.
- Foco siempre visible (contorno oro). Marcador, avisos y ficha anuncian sus cambios (`aria-live="polite"`).
- Contraste AA en todo el texto; el tenue `#6f7fd6` solo para pies de 11 px o más sobre `--noche`.
- La bitácora se abre como un cuaderno en 3D a doble página (una en móvil) que se escribe a boli, con la mano izquierda. `←` `→`,
  deslizar o tocar una página, para pasar; `Intro` o `Espacio` terminan la escritura (unos 5 s por página) y, a la segunda, pasan la página. Con movimiento
  reducido sale ya escrito. En la portada tiene su propia tarjeta, junto a zarpar.
- El texto plano de la bitácora ya no tiene botón (Álvaro, 27-dic-2026): es la versión completa sin JavaScript o sin WebGL y lleva hoja de impresión a una página.

## 8. Qué no hacer

- Frases en Silkscreen. Dorado decorativo. Ventanas centradas que tapen el mar.
- Mezclar tamaños de píxel en el arte final (el prototipo lo hace en los edificios porque son de relleno).
- Logotipos de empresas: nombre en texto y color.
