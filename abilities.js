'use strict';

// ---- Habilidades cargables ----
const ENERGY_MAX = 100;
const ENERGY_PER_LINE = 20;
const PREVIEW_PIECES = 5;
const SLOW_MS = 10000;
const SLOW_FACTOR = 3;

const abilityMenu = document.getElementById('ability-menu');
const energyFill = document.getElementById('energy-fill');
const energyHint = document.getElementById('energy-hint');
const previewSection = document.getElementById('preview-section');
const previewCtx = document.getElementById('preview-canvas').getContext('2d');

let energy, previewLeft, slowLeft, lastSnapshot;

// Orden = tecla del menú (1–5). can() decide si se puede aplicar ahora.
const ABILITIES = [
  { id: 'preview', can: () => true, use: () => { previewLeft = PREVIEW_PIECES; } },
  { id: 'swap', can: canSwap, use: swapPiece },
  { id: 'slow', can: () => true, use: () => { slowLeft = SLOW_MS; } },
  { id: 'undo', can: () => lastSnapshot !== null, use: undo },
  { id: 'hold', can: () => true, use: () => holdPiece(true) },
];

// Piezas estándar distintas de la actual que caben en la posición de salida
function swapCandidates() {
  return Array.from({ length: STANDARD_TYPES }, (_, i) => createPiece(i + 1))
    .filter(p => p.type !== current.type && !collide(p.shape, p.x, p.y));
}

function canSwap() {
  return !current.power && swapCandidates().length > 0;
}

function swapPiece() {
  const pool = swapCandidates();
  enterPiece(pool[Math.floor(Math.random() * pool.length)]);
  dropAccum = 0;
}

function undo() {
  const snap = lastSnapshot;
  lastSnapshot = null;
  board = snap.board;
  queue = snap.queue;
  ({ score, lines, level, dropInterval } = snap);
  emit('restore', snap);
  enterPiece(snap.piece);
  dropAccum = 0;
  updateHUD();
}

function updateEnergy() {
  energyFill.style.width = `${(energy / ENERGY_MAX) * 100}%`;
  energyHint.textContent = energy >= ENERGY_MAX ? '¡Lista! Pulsa E' : `${energy}%`;
}

function openAbilityMenu() {
  if (energy < ENERGY_MAX || paused || gameOver) return;
  suspendGame();
  ABILITIES.forEach(a => {
    document.getElementById(`ability-${a.id}`).disabled = !a.can();
  });
  abilityMenu.classList.remove('hidden');
}

function closeAbilityMenu() {
  abilityMenu.classList.add('hidden');
  resumeGame();
}

function chooseAbility(ability) {
  if (!ability.can()) return;
  energy = 0;
  updateEnergy();
  closeAbilityMenu();
  ability.use();
}

on('reset', () => {
  energy = 0;
  previewLeft = 0;
  slowLeft = 0;
  lastSnapshot = null;
  abilityMenu.classList.add('hidden');
  previewSection.classList.add('hidden');
  updateEnergy();
});

on('beforeLock', () => {
  lastSnapshot = {
    board: board.map(row => [...row]),
    queue: queue.map(freshPiece),
    piece: freshPiece(current),
    score: score - (current.dropScore || 0),
    lines, level, dropInterval,
    previewLeft,
  };
  emit('snapshot', lastSnapshot);
});

on('restore', snap => { previewLeft = snap.previewLeft; });

on('locked', ({ cleared }) => {
  if (!cleared) return;
  energy = Math.min(ENERGY_MAX, energy + cleared * ENERGY_PER_LINE);
  updateEnergy();
});

on('spawned', () => { previewLeft = Math.max(0, previewLeft - 1); });

on('tick', dt => { slowLeft = Math.max(0, slowLeft - dt); });
on('gravity', gravity => { if (slowLeft > 0) gravity.dt /= SLOW_FACTOR; });

on('draw', () => {
  previewSection.classList.toggle('hidden', previewLeft === 0);
  if (previewLeft > 0) {
    previewCtx.clearRect(0, 0, 48, 240);
    queue.slice(0, PREVIEW_PIECES).forEach((p, i) => drawPiece(previewCtx, p, (4 - p.shape[0].length) / 2, i * 4, 12));
  }
  if (slowLeft > 0) {
    ctx.fillStyle = theme === 'light' ? '#22232e' : '#e0e0e0';
    ctx.font = 'bold 13px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`LENTO ${Math.ceil(slowLeft / 1000)}s`, canvas.width / 2, canvas.height - 6);
  }
});

ABILITIES.forEach(a => {
  document.getElementById(`ability-${a.id}`).addEventListener('click', () => chooseAbility(a));
});
document.getElementById('ability-cancel').addEventListener('click', closeAbilityMenu);

document.addEventListener('keydown', e => {
  if (e.repeat) return;
  if (!abilityMenu.classList.contains('hidden')) {
    if (e.code === 'Escape') closeAbilityMenu();
    const index = ['1', '2', '3', '4', '5'].findIndex(n => e.code === `Digit${n}` || e.code === `Numpad${n}`);
    if (index >= 0) chooseAbility(ABILITIES[index]);
    return;
  }
  if (e.code === 'KeyE') openAbilityMenu();
});
