'use strict';

// ---- Modos de juego y desafíos ----
const GARBAGE = 14, FIXED = 15;
const GARBAGE_EVERY_MS = 10000;

COLORS[GARBAGE] = '#78788c';
COLORS_LIGHT[GARBAGE] = '#9092a8';
COLORS[FIXED] = '#b0895a';
COLORS_LIGHT[FIXED] = '#795548';

const MODES = {
  classic: {},
  sprint: { goal: 'Limpia 40 líneas en 2 minutos', lineGoal: 40, timeLimit: 120000 },
  garbage: { goal: 'Sobrevive 2 minutos; sube basura cada 10 s', surviveFor: 120000, garbage: true },
  fixed: { goal: 'Elimina los bloques fijos', fixed: true },
  invisible: { goal: 'Limpia 20 líneas sin ver lo colocado', lineGoal: 20, invisible: true },
  reverse: { goal: 'Limpia 30 líneas; desde el nivel 6 se rota al revés', lineGoal: 30, startLevel: 5, reverseFrom: 6 },
};

// Columnas con bloque fijo en cada fila
const FIXED_LAYOUT = { 15: [4, 5], 17: [1, 8], 19: [0, 3, 6, 9] };

const modeMenu = document.getElementById('mode-menu');
const objectiveSection = document.getElementById('objective-section');
const objectiveText = document.getElementById('objective-text');
const objectiveProgress = document.getElementById('objective-progress');

// El modo no forma parte del estado de partida: Reiniciar lo conserva
let mode = MODES.classic;
let elapsed, garbageTimer, garbageRows;

const countFixed = () => board.flat().filter(v => v === FIXED).length;
const formatTime = ms => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const reversed = () => Boolean(mode.reverseFrom) && level >= mode.reverseFrom;

isProtected = v => v === FIXED;
boardVisible = () => !mode.invisible || gameOver;
rotateShape = shape => (reversed() ? rotateCW(rotateCW(rotateCW(shape))) : rotateCW(shape));

function updateObjective() {
  objectiveSection.classList.toggle('hidden', !mode.goal);
  if (!mode.goal) return;
  objectiveText.textContent = mode.goal;
  const parts = [];
  if (mode.lineGoal) parts.push(`${lines}/${mode.lineGoal}`);
  if (mode.timeLimit) parts.push(formatTime(mode.timeLimit - elapsed));
  if (mode.surviveFor) parts.push(formatTime(mode.surviveFor - elapsed));
  if (mode.fixed) parts.push(`Quedan ${countFixed()}`);
  if (reversed()) parts.push('⟲ invertida');
  objectiveProgress.textContent = parts.join(' · ');
}

function win() {
  endGame('¡SUPERADO!', true);
}

// Sube una fila desde abajo; false si empuja bloques fuera del tablero
function pushRow(row) {
  const overflow = board[0].some(v => v);
  board.shift();
  board.push([...row]);
  return !overflow;
}

function addGarbage() {
  const row = new Array(COLS).fill(GARBAGE);
  row[Math.floor(Math.random() * COLS)] = 0;
  garbageRows.push(row);
  const fits = pushRow(row);
  // la pieza en juego sube con el tablero si la fila nueva la alcanza
  if (collide(current.shape, current.x, current.y) && current.y > 0) current.y--;
  if (!fits || collide(current.shape, current.x, current.y)) endGame();
}

function openModeMenu() {
  suspendGame();
  overlay.classList.add('hidden');
  abilityMenu.classList.add('hidden');
  modeMenu.classList.remove('hidden');
}

function selectMode(id) {
  mode = MODES[id];
  startLevel = mode.startLevel || 1;
  modeMenu.classList.add('hidden');
  init();
}

on('reset', () => {
  elapsed = 0;
  garbageTimer = 0;
  garbageRows = [];
  if (mode.fixed) {
    for (const [row, cols] of Object.entries(FIXED_LAYOUT))
      cols.forEach(c => { board[row][c] = FIXED; });
  }
});

on('tick', dt => {
  elapsed += dt;
  if (mode.timeLimit && elapsed >= mode.timeLimit) endGame('SIN TIEMPO');
  if (mode.surviveFor && elapsed >= mode.surviveFor) win();
  if (mode.garbage && !gameOver) {
    garbageTimer += dt;
    if (garbageTimer >= GARBAGE_EVERY_MS) {
      garbageTimer -= GARBAGE_EVERY_MS;
      addGarbage();
    }
  }
});

on('locked', () => {
  if ((mode.lineGoal && lines >= mode.lineGoal) || (mode.fixed && !countFixed())) win();
});

// Deshacer no borra la basura que haya subido desde esa colocación
on('snapshot', snap => { snap.garbageCount = garbageRows.length; });
on('restore', snap => { garbageRows.slice(snap.garbageCount).forEach(pushRow); });

on('draw', updateObjective);
on('hud', updateObjective);

Object.keys(MODES).forEach(id => {
  document.getElementById(`mode-${id}`).addEventListener('click', () => selectMode(id));
});
document.getElementById('menu-btn').addEventListener('click', openModeMenu);

document.addEventListener('keydown', e => {
  if (e.repeat || modeMenu.classList.contains('hidden')) return;
  const index = Object.keys(MODES).findIndex((_, i) => e.code === `Digit${i + 1}` || e.code === `Numpad${i + 1}`);
  if (index >= 0) selectMode(Object.keys(MODES)[index]);
});
