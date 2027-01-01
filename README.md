# Tetris

Implementación del clásico **Tetris** en JavaScript vanilla, usando HTML5 Canvas y CSS. Sin dependencias externas, sin frameworks, sin proceso de build: solo abrir y jugar.

![Tech](https://img.shields.io/badge/HTML5-Canvas-orange)
![Tech](https://img.shields.io/badge/CSS3-blueviolet)
![Tech](https://img.shields.io/badge/JavaScript-Vanilla-yellow)

---

## Tabla de contenidos

- [Tetris](#tetris)
  - [Tabla de contenidos](#tabla-de-contenidos)
  - [Qué hace el proyecto](#qué-hace-el-proyecto)
  - [Cómo ejecutar el juego](#cómo-ejecutar-el-juego)
    - [Opción 1: abrir el archivo directamente](#opción-1-abrir-el-archivo-directamente)
    - [Opción 2: servidor local (recomendado)](#opción-2-servidor-local-recomendado)
  - [Controles](#controles)
  - [Cómo funciona](#cómo-funciona)
    - [1. `index.html`](#1-indexhtml)
    - [2. `style.css`](#2-stylecss)
    - [3. `game.js`](#3-gamejs)
    - [Flujo del juego](#flujo-del-juego)
  - [Tecnologías](#tecnologías)
  - [Estructura del proyecto](#estructura-del-proyecto)
  - [Personalización](#personalización)
  - [Licencia](#licencia)

---

## Qué hace el proyecto

Es una versión jugable del Tetris clásico con todas las mecánicas que esperarías:

- Tablero de **10 × 20** celdas.
- Las **7 piezas estándar** (I, O, T, S, Z, J, L) con colores diferenciados.
- **Piezas especiales**: pentominós `+`, `U`, `Y`, un bloque `1×1` de recompensa y un `3×3` hueco de reto.
- **Rotación** con _wall kicks_ básicos (pequeños desplazamientos para que la pieza pueda rotar pegada a la pared).
- **Soft drop** (bajada acelerada) y **hard drop** (caída instantánea).
- **Pieza fantasma** (_ghost piece_): muestra dónde aterrizará la pieza actual.
- **Vista previa** de la siguiente pieza.
- **Power-ups**: bomba, rayo, tinte, gravedad y congelar.
- **Modo desafío**: cinco retos con objetivo, además del modo clásico.
- **Habilidades**: una barra de energía que se gasta en ventajas puntuales.
- **Hold**: reserva la pieza actual para usarla más tarde.
- **Sistema de puntuación** clásico de Tetris (100 / 300 / 500 / 800 multiplicado por nivel).
- **Combos y bonus**: multiplicador encadenado, T-spin, B2B Tetris y Perfect Clear, con efectos visuales y sonoros.
- **Niveles** que aumentan cada 10 líneas y aceleran la caída.
- **Pausa** y **Game Over** con opción de reinicio.
- **Modo oscuro / claro**: arranca en oscuro y un interruptor (arriba a la derecha) cambia el tema.

---

## Cómo ejecutar el juego

No hay nada que instalar ni compilar. Tienes dos opciones:

### Opción 1: abrir el archivo directamente

```bash
open index.html        # macOS
xdg-open index.html    # Linux
start index.html       # Windows
```

### Opción 2: servidor local (recomendado)

Cualquier servidor estático funciona. Algunos ejemplos:

```bash
# Con Python 3
python3 -m http.server 8000

# Con Node.js (npx)
npx serve .

# Con PHP
php -S localhost:8000
```

Después abre `http://localhost:8000` en el navegador.

---

## Controles

| Tecla     | Acción                            |
| --------- | --------------------------------- |
| `←` / `→` | Mover la pieza horizontalmente    |
| `↑` o `X` | Rotar la pieza en sentido horario |
| `↓`       | Soft drop (bajar más rápido)      |
| `Espacio` | Hard drop (caída instantánea)     |
| `P`       | Pausar / reanudar                 |
| `C` o `Shift` | Reservar / intercambiar pieza (hold) |
| `M`       | Activar / silenciar el sonido     |
| `E`       | Usar una habilidad (energía llena) |

Además, el botón **Modo claro / Modo oscuro** (esquina superior derecha) alterna el tema. Por defecto el juego usa el modo oscuro; el tema no se guarda entre visitas y Reiniciar no lo modifica. Los colores de cada tema son variables CSS en `style.css` (`:root` y `[data-theme="light"]`).

---

## Funcionalidades

### Hold

`C` o `Shift` guarda la pieza actual en el panel **HOLD**; si ya había una, se intercambian. La pieza guardada vuelve en su orientación inicial. Solo se puede usar una vez por pieza: el panel se atenúa hasta que la pieza actual se fija.

### Piezas especiales

| Pieza     | Cuándo aparece                                   |
| --------- | ------------------------------------------------ |
| `+` `U` `Y` | Al azar (8 % en conjunto)                      |
| `1×1`     | Como siguiente pieza tras un Tetris (recompensa) |
| `3×3` hueca | Cada 20 líneas (reto)                          |

Se configuran en `pieces.js` (`PENTOMINO_CHANCE`, `HOLLOW_EVERY`).

### Power-ups

Cada 5 líneas (`POWER_EVERY` en `powerups.js`), la siguiente pieza es un bloque `1×1` especial. El efecto se activa al fijarse:

| Icono | Power-up | Efecto |
| ----- | -------- | ------ |
| 💣 | Bomba | Destruye el área 3×3 alrededor del bloque |
| ↔ / ↕ | Rayo | Borra la fila o la columna completa; la tecla de rotar alterna |
| 🎨 | Tinte | El color del bloque de debajo (o el más común) se convierte en comodín |
| ⬇ | Gravedad | Compacta los huecos de cada columna |
| ❄ | Congelar | Detiene la caída automática durante 5 s |

Una fila con al menos un **comodín** se limpia aunque le falte una celda. Las filas que borran la bomba o el rayo no cuentan como líneas.

### Combos y multiplicadores

| Mecánica      | Regla |
| ------------- | ----- |
| Combo         | Colocaciones seguidas que limpian líneas multiplican sus puntos: x1, x2, x3… |
| T-spin        | Pieza T cuyo último movimiento fue rotar, con 3 de las 4 esquinas ocupadas: 400 / 800 / 1200 / 1600 × nivel (0–3 líneas) en lugar de la puntuación normal |
| B2B Tetris    | Un Tetris tras otro vale ×1,5. Lo rompe limpiar menos de 4 líneas; colocar sin limpiar no |
| Perfect Clear | Dejar el tablero vacío suma 2000 × nivel |

Los encadenados muestran texto flotante, destello y sacudida, y suenan con tonos generados con WebAudio (`M` silencia).

### Habilidades

Cada línea limpiada llena un 20 % de la barra **ENERGY**. Con la barra llena, `E` pausa la partida y abre un menú (`1`–`5`, o `Esc` para cancelar):

| Tecla | Habilidad | Efecto |
| ----- | --------- | ------ |
| `1` | Ver siguientes 5 | Muestra las 5 piezas siguientes durante 5 piezas |
| `2` | Intercambiar | Cambia la pieza actual por otra estándar al azar |
| `3` | Ralentizar | La caída va 3 veces más lenta durante 10 s |
| `4` | Deshacer | Deshace la última colocación y devuelve esa pieza |
| `5` | Hold extra | Hace hold aunque ya lo hayas usado en este turno |

La energía solo se gasta si la habilidad se puede aplicar (las que no, aparecen desactivadas).

### Modos de juego

Al abrir el juego se elige el modo (clic o teclas `1`–`6`). **Reiniciar** repite el mismo modo y **Cambiar de modo** vuelve al menú.

| Modo | Objetivo | Reglas |
| ---- | -------- | ------ |
| Clásico | Sin objetivo | Partida libre |
| 40 líneas | Limpiar 40 líneas | Se pierde si pasan 2 minutos |
| Basura ascendente | Sobrevivir 2 minutos | Cada 10 s sube una fila con un hueco |
| Bloques fijos | Eliminar los bloques pre-colocados | Solo desaparecen al completar su fila; bomba, rayo y gravedad no los afectan |
| Piezas invisibles | Limpiar 20 líneas | Las piezas fijadas no se ven hasta terminar |
| Rotación inversa | Limpiar 30 líneas | Empieza en nivel 5; desde el nivel 6 se rota al revés |

Los tiempos se detienen en pausa. Hold, power-ups, combos y habilidades funcionan en todos los modos.

---

## Cómo funciona

Los scripts son clásicos (sin módulos) y comparten el ámbito global:

### 1. `index.html`

Define la estructura visual:

- Un `<canvas id="board">` de **300 × 600** píxeles donde se renderiza el tablero.
- Un panel lateral con `SCORE`, `LINES`, `LEVEL`, vista de la siguiente pieza y la lista de controles.
- Overlays para el menú de modos, el menú de habilidades, la **PAUSA** y el final de partida.

### 2. `style.css`

Aporta el aspecto visual con estética _dark / retro arcade_: fondo oscuro, tipografía monoespaciada para los marcadores y _backdrop blur_ en los overlays.

### 3. Scripts

- `game.js`: núcleo del juego y registro de eventos (`on` / `emit`).
- `hold.js`: sistema de Hold.
- `pieces.js`: piezas especiales y cuándo aparecen.
- `powerups.js`: power-ups y comodines.
- `combo.js`: puntuación encadenada y bonus.
- `effects.js`: efectos visuales y sonido.
- `abilities.js`: energía y habilidades.
- `challenges.js`: menú de modos y desafíos.
- `main.js`: se carga el último y arranca la partida.

El núcleo, a grandes rasgos:

- **Modelo del tablero**: una matriz `ROWS × COLS` donde cada celda guarda `0` (vacía) o un índice de color que identifica la pieza.
- **Piezas**: definidas como matrices cuadradas. Para rotar se calcula la transposición + reverso de filas (`rotateCW`).
- **Detección de colisiones** (`collide`): comprueba que ninguna celda de la pieza salga del tablero ni se solape con bloques ya fijados.
- **Wall kicks** (`tryRotate`): si la rotación choca, intenta desplazar la pieza ±1 y ±2 columnas antes de descartar el giro.
- **Game loop** (`loop`): basado en `requestAnimationFrame`, acumula el tiempo transcurrido y baja la pieza una fila cuando se supera `dropInterval`.
- **Limpieza de líneas** (`clearLines`): recorre el tablero de abajo hacia arriba; cada fila completa se elimina y se inserta una vacía en la cima.
- **Puntuación**: usa la tabla clásica `[0, 100, 300, 500, 800]` multiplicada por el nivel actual; el hard drop suma 2 puntos por celda recorrida y el soft drop 1 punto por fila.
- **Nivel y velocidad**: el nivel sube cada 10 líneas (desde el nivel inicial del modo); la velocidad de caída se calcula como `max(100, 1000 − (level − 1) × 90)` milisegundos.
- **Ghost piece** (`ghostY`): proyecta la posición final de la pieza actual hacia abajo y la dibuja con `globalAlpha = 0.2`.

### Flujo del juego

```
init()
  ├─ createBoard()                  → matriz vacía
  ├─ emit('reset')                  → cada script reinicia su estado
  ├─ fillQueue()                    → cola de piezas siguientes
  ├─ spawn()                        → saca la primera de la cola
  └─ requestAnimationFrame(loop)
        ↓
   loop(timestamp)
     ├─ acumula dt
     ├─ si dt ≥ dropInterval → baja la pieza o llama a lockPiece()
     ├─ draw()  (grid + tablero + ghost + pieza actual)
     └─ requestAnimationFrame(loop)

   keydown → mover / rotar / soft-drop / hard-drop / pausa
```

Cuando una pieza recién generada ya colisiona al aparecer (`spawn`), se dispara `endGame()` y se muestra el overlay de **Game Over**.

---

## Tecnologías

- **HTML5** — marcado y dos elementos `<canvas>` (tablero y vista previa).
- **CSS3** — _flexbox_, variables de color, `backdrop-filter` y `box-shadow`.
- **JavaScript (ES6+) vanilla** — `const`/`let`, _arrow functions_, _spread operator_, `Array.from`, _template literals_…
- **Canvas 2D API** — para todo el renderizado del juego.
- **`requestAnimationFrame`** — para el bucle de juego sincronizado con el navegador.

**Sin dependencias.** No hay `package.json`, ni bundler, ni transpilador.

---

## Estructura del proyecto

```
03-tetris/
├── index.html      # Estructura del DOM y canvas
├── style.css       # Estilos del juego (dark theme)
├── game.js         # Núcleo del Tetris y eventos
├── hold.js         # Reserva de pieza
├── pieces.js       # Piezas especiales
├── powerups.js     # Power-ups
├── combo.js        # Combos y bonus
├── effects.js      # Efectos y sonido
├── abilities.js    # Habilidades
├── challenges.js   # Modos de juego
├── main.js         # Arranque
└── README.md
```

---

## Personalización

Algunos parámetros fáciles de tunear en `game.js`:

| Constante      | Significado                              | Por defecto           |
| -------------- | ---------------------------------------- | --------------------- |
| `COLS`         | Columnas del tablero                     | `10`                  |
| `ROWS`         | Filas del tablero                        | `20`                  |
| `BLOCK`        | Tamaño en píxeles de cada celda          | `30`                  |
| `COLORS`       | Paleta de colores por tipo de pieza      | 7 colores             |
| `LINE_SCORES`  | Puntos por 1, 2, 3 o 4 líneas eliminadas | `[0,100,300,500,800]` |
| `dropInterval` | Velocidad inicial de caída en ms         | `1000`                |

> Si cambias `COLS`, `ROWS` o `BLOCK`, recuerda ajustar también `width` y `height` del `<canvas id="board">` en `index.html` para que coincida (`COLS × BLOCK` × `ROWS × BLOCK`).

---

## Licencia

Proyecto de uso libre con fines educativos y de práctica.
