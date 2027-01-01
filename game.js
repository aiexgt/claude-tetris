'use strict';

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

const COLORS = [
  null,
  '#4dd0e1', // I - cyan
  '#ffd54f', // O - yellow
  '#ba68c8', // T - purple
  '#81c784', // S - green
  '#e57373', // Z - red
  '#90caf9', // J - azul pálido
  '#ffb74d', // L - orange
];

// Paleta con más contraste para el tema claro
const COLORS_LIGHT = [
  null,
  '#00acc1', // I
  '#f9a825', // O
  '#8e24aa', // T
  '#43a047', // S
  '#e53935', // Z
  '#1e88e5', // J
  '#fb8c00', // L
];

const PIECES = [
  null,
  [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], // I
  [[2,2],[2,2]],                               // O
  [[0,3,0],[3,3,3],[0,0,0]],                  // T
  [[0,4,4],[4,4,0],[0,0,0]],                  // S
  [[5,5,0],[0,5,5],[0,0,0]],                  // Z
  [[6,0,0],[6,6,6],[0,0,0]],                  // J
  [[0,0,7],[7,7,7],[0,0,0]],                  // L
];

const LINE_SCORES = [0, 100, 300, 500, 800];
const QUEUE_SIZE = 5;
const STANDARD_TYPES = 7;
const MAX_FRAME_MS = 250; // evita saltos al volver de otra pestaña

// ---- Eventos ----
// Cada funcionalidad vive en su propio script y se engancha aquí.
const listeners = {};
function on(event, fn) { (listeners[event] ||= []).push(fn); }
function emit(event, data) { (listeners[event] || []).forEach(fn => fn(data)); }

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-canvas');
const nextCtx = nextCanvas.getContext('2d');
const scoreEl = document.getElementById('score');
const linesEl = document.getElementById('lines');
const levelEl = document.getElementById('level');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayScore = document.getElementById('overlay-score');
const restartBtn = document.getElementById('restart-btn');
const themeToggle = document.getElementById('theme-toggle');
const themeIcon = document.getElementById('theme-icon');
const themeText = document.getElementById('theme-text');

// El tema no forma parte del estado de partida: init() no lo reinicia.
let theme = 'dark';
let gridColor = '#22222e';
let ghostAlpha = 0.2;

// Nivel de partida; un desafío puede cambiarlo antes de init()
let startLevel = 1;
const speedFor = lv => Math.max(100, 1000 - (lv - 1) * 90);

let board, current, queue, score, lines, level, paused, menuOpen, gameOver, lastTime, dropAccum, dropInterval, animId;

function createBoard() {
  return Array.from({ length: ROWS }, () => new Array(COLS).fill(0));
}

// Tipo de la próxima pieza aleatoria; otros scripts pueden sustituirlo
let randomType = () => Math.floor(Math.random() * STANDARD_TYPES) + 1;

function createPiece(type) {
  const shape = PIECES[type].map(row => [...row]);
  return { type, shape, x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2), y: 0 };
}

// Copia en la posición y orientación iniciales
function freshPiece({ type, power }) {
  const piece = createPiece(type);
  if (power) piece.power = power;
  return piece;
}

function fillQueue() {
  while (queue.length < QUEUE_SIZE) queue.push(createPiece(randomType()));
}

function takeNext() {
  const piece = queue.shift();
  fillQueue();
  return piece;
}

function collide(shape, ox, oy) {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const nx = ox + c;
      const ny = oy + r;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
  }
  return false;
}

function rotateCW(shape) {
  const rows = shape.length, cols = shape[0].length;
  const result = Array.from({ length: cols }, () => new Array(rows).fill(0));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      result[c][rows - 1 - r] = shape[r][c];
  return result;
}

function moveCurrent(dx, dy) {
  if (collide(current.shape, current.x + dx, current.y + dy)) return false;
  current.x += dx;
  current.y += dy;
  current.spun = false;
  return true;
}

// Giro aplicado al pulsar rotar; otros scripts pueden sustituirlo
let rotateShape = rotateCW;

function tryRotate() {
  const rotated = rotateShape(current.shape);
  const kicks = [0, -1, 1, -2, 2];
  for (const kick of kicks) {
    if (!collide(rotated, current.x + kick, current.y)) {
      current.shape = rotated;
      current.x += kick;
      current.spun = true; // lo último que hizo la pieza fue rotar
      emit('rotated', current);
      return;
    }
  }
}

function merge() {
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        board[current.y + r][current.x + c] = current.shape[r][c];
  current.merged = true;
}

let isRowComplete = row => row.every(v => v !== 0);

// Devuelve cuántas líneas se eliminaron; los puntos se calculan en lockPiece()
function clearLines() {
  let cleared = 0;
  for (let r = ROWS - 1; r >= 0; r--) {
    if (isRowComplete(board[r])) {
      board.splice(r, 1);
      board.unshift(new Array(COLS).fill(0));
      cleared++;
      r++;
    }
  }
  if (cleared) {
    lines += cleared;
    level = startLevel + Math.floor(lines / 10);
    dropInterval = speedFor(level);
  }
  return cleared;
}

function ghostY() {
  let gy = current.y;
  while (!collide(current.shape, current.x, gy + 1)) gy++;
  return gy;
}

// Se anota en la pieza para poder descontarlo si se deshace su colocación
function addDropScore(points) {
  score += points;
  current.dropScore = (current.dropScore || 0) + points;
}

function hardDrop() {
  const gy = ghostY();
  addDropScore((gy - current.y) * 2);
  if (gy !== current.y) current.spun = false;
  current.y = gy;
  lockPiece();
}

function softDrop() {
  if (moveCurrent(0, 1)) {
    addDropScore(1);
    updateHUD();
  } else {
    lockPiece();
  }
}

function lockPiece() {
  const piece = current;
  emit('beforeLock', piece);
  merge();
  emit('merged', piece);
  const levelBefore = level;
  const cleared = clearLines();
  const result = {
    piece,
    cleared,
    level: levelBefore,
    points: LINE_SCORES[Math.min(cleared, 4)] * levelBefore,
  };
  emit('scoring', result);
  score += result.points;
  updateHUD();
  emit('locked', result);
  if (gameOver) return;
  spawn();
  emit('spawned');
}

function enterPiece(piece) {
  current = piece;
  if (collide(current.shape, current.x, current.y)) {
    endGame();
  }
  drawNext();
}

function spawn() {
  enterPiece(takeNext());
}

function updateHUD() {
  scoreEl.textContent = score.toLocaleString();
  linesEl.textContent = lines;
  levelEl.textContent = level;
  emit('hud');
}

function drawBlock(context, x, y, colorIndex, size, alpha) {
  if (!colorIndex) return;
  const color = (theme === 'light' ? COLORS_LIGHT : COLORS)[colorIndex];
  context.globalAlpha = alpha ?? 1;
  context.fillStyle = color;
  context.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
  // highlight
  context.fillStyle = 'rgba(255,255,255,0.12)';
  context.fillRect(x * size + 1, y * size + 1, size - 2, 4);
  context.globalAlpha = 1;
}

function drawGrid() {
  ctx.strokeStyle = gridColor;
  ctx.lineWidth = 0.5;
  for (let c = 1; c < COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * BLOCK, 0);
    ctx.lineTo(c * BLOCK, ROWS * BLOCK);
    ctx.stroke();
  }
  for (let r = 1; r < ROWS; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * BLOCK);
    ctx.lineTo(COLS * BLOCK, r * BLOCK);
    ctx.stroke();
  }
}

let boardVisible = () => true;

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawGrid();

  // board
  if (boardVisible()) {
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++)
        drawBlock(ctx, c, r, board[r][c], BLOCK);
  }

  // Una pieza ya fijada (partida ganada) no se vuelve a pintar
  if (!current.merged) {
    // ghost
    drawPiece(ctx, current, current.x, ghostY(), BLOCK, ghostAlpha);

    // current piece
    drawPiece(ctx, current, current.x, current.y, BLOCK);
  }

  emit('draw');
}

function drawPiece(context, piece, x, y, size, alpha) {
  const { shape } = piece;
  for (let r = 0; r < shape.length; r++)
    for (let c = 0; c < shape[r].length; c++)
      drawBlock(context, x + c, y + r, shape[r][c], size, alpha);
  emit('drawPiece', { context, piece, x, y, size, alpha });
}

// Dibuja una pieza centrada en un canvas de 4×4 celdas de 30px
function drawPreview(context, piece) {
  context.clearRect(0, 0, context.canvas.width, context.canvas.height);
  if (!piece) return;
  const offX = (4 - piece.shape[0].length) / 2;
  const offY = Math.floor((4 - piece.shape.length) / 2);
  drawPiece(context, piece, offX, offY, 30);
}

function drawNext() {
  drawPreview(nextCtx, queue[0]);
}

function applyTheme(name) {
  theme = name;
  document.documentElement.dataset.theme = name;
  const styles = getComputedStyle(document.documentElement);
  gridColor = styles.getPropertyValue('--grid').trim();
  ghostAlpha = parseFloat(styles.getPropertyValue('--ghost-alpha')) || 0.2;
  const light = name === 'light';
  themeToggle.setAttribute('aria-pressed', String(light));
  themeToggle.setAttribute('aria-label', light ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro');
  themeIcon.textContent = light ? '☾' : '☀';
  themeText.textContent = light ? 'Modo oscuro' : 'Modo claro';
  // Repintar para que el cambio se vea en pausa y en Game Over
  if (current) {
    draw();
    drawNext();
    emit('theme');
  }
}

function endGame(title = 'GAME OVER', won = false) {
  gameOver = true;
  cancelAnimationFrame(animId);
  overlayTitle.textContent = title;
  overlayTitle.classList.toggle('won', won);
  overlayScore.textContent = `Puntuación: ${score.toLocaleString()}`;
  overlay.classList.remove('hidden');
  draw();
}

// Detienen la partida mientras hay un menú abierto (P no la reanuda)
function suspendGame() {
  menuOpen = true;
  paused = true;
  cancelAnimationFrame(animId);
}

function resumeGame() {
  menuOpen = false;
  paused = false;
  lastTime = performance.now();
  animId = requestAnimationFrame(loop);
}

function togglePause() {
  if (gameOver || menuOpen) return;
  paused = !paused;
  if (!paused) {
    overlay.classList.add('hidden');
    lastTime = performance.now();
    loop(lastTime);
  } else {
    cancelAnimationFrame(animId);
    overlayTitle.textContent = 'PAUSA';
    overlayTitle.classList.remove('won');
    overlayScore.textContent = '';
    overlay.classList.remove('hidden');
  }
}

function loop(ts) {
  const dt = Math.min(ts - lastTime, MAX_FRAME_MS);
  lastTime = ts;
  emit('tick', dt);
  if (gameOver) {
    draw();
    return;
  }
  const gravity = { dt }; // los scripts pueden frenar o detener la caída
  emit('gravity', gravity);
  dropAccum += gravity.dt;
  if (dropAccum >= dropInterval) {
    dropAccum = 0;
    if (!moveCurrent(0, 1)) lockPiece();
  }
  draw();
  if (gameOver) return;
  animId = requestAnimationFrame(loop);
}

function init() {
  board = createBoard();
  score = 0;
  lines = 0;
  level = startLevel;
  paused = false;
  menuOpen = false;
  gameOver = false;
  dropInterval = speedFor(level);
  dropAccum = 0;
  lastTime = performance.now();
  queue = [];
  emit('reset');
  fillQueue();
  spawn();
  updateHUD();
  overlay.classList.add('hidden');
  cancelAnimationFrame(animId);
  animId = requestAnimationFrame(loop);
}

document.addEventListener('keydown', e => {
  if (e.code === 'KeyP') { togglePause(); return; }
  if (paused || gameOver) return;
  switch (e.code) {
    case 'ArrowLeft':
      moveCurrent(-1, 0);
      break;
    case 'ArrowRight':
      moveCurrent(1, 0);
      break;
    case 'ArrowDown':
      softDrop();
      break;
    case 'ArrowUp':
    case 'KeyX':
      tryRotate();
      break;
    case 'Space':
      e.preventDefault();
      hardDrop();
      break;
  }
  updateHUD();
});

restartBtn.addEventListener('click', init);

themeToggle.addEventListener('click', () => {
  applyTheme(theme === 'dark' ? 'light' : 'dark');
  themeToggle.blur(); // evita que Space/flechas vuelvan a activar el botón
});
