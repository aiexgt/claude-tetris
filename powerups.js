'use strict';

// ---- Power-ups ----
const WILD = 13, POWER = 16;
const POWER_EVERY = 5;
const FREEZE_MS = 5000;

PIECES[POWER] = [[POWER]];
COLORS[WILD] = '#f5f5f5';
COLORS_LIGHT[WILD] = '#546e7a';
COLORS[POWER] = '#5c6bc0';
COLORS_LIGHT[POWER] = '#7986cb';

const POWERS = {
  bomb: { name: 'BOMBA', icon: () => '💣', apply: applyBomb },
  ray: { name: 'RAYO', icon: p => (p.axis === 'col' ? '↕' : '↔'), apply: applyRay },
  tint: { name: 'TINTE', icon: () => '🎨', apply: applyTint },
  gravity: { name: 'GRAVEDAD', icon: () => '⬇', apply: applyGravity },
  freeze: { name: 'CONGELAR', icon: () => '❄', apply: () => { freezeLeft = FREEZE_MS; } },
};

let nextPowerAt, powerPending, freezeLeft;

// Bloques que ningún power-up puede quitar ni mover; un desafío lo sustituye
let isProtected = () => false;

function createPower(power) {
  return freshPiece({ type: POWER, power });
}

function applyBomb({ x, y }) {
  for (let r = y - 1; r <= y + 1; r++)
    for (let c = x - 1; c <= x + 1; c++)
      if (r >= 0 && r < ROWS && c >= 0 && c < COLS && !isProtected(board[r][c])) board[r][c] = 0;
}

function applyRay({ x, y, axis }) {
  if (axis === 'col') {
    for (let r = 0; r < ROWS; r++) if (!isProtected(board[r][x])) board[r][x] = 0;
  } else if (board.slice(0, y + 1).some(row => row.some(isProtected))) {
    // bajar las filas de encima movería bloques protegidos: solo se vacía
    board[y] = board[y].map(v => (isProtected(v) ? v : 0));
  } else {
    board.splice(y, 1);
    board.unshift(new Array(COLS).fill(0));
  }
}

function applyTint({ x, y }) {
  board[y][x] = 0;
  const tintable = v => v && v !== WILD && !isProtected(v);
  let color = board[y + 1]?.[x];
  if (!tintable(color)) {
    const count = {};
    board.flat().filter(tintable).forEach(v => { count[v] = (count[v] || 0) + 1; });
    color = Number(Object.keys(count).sort((a, b) => count[b] - count[a])[0]);
  }
  if (!color) return;
  board.forEach(row => row.forEach((v, c) => { if (v === color) row[c] = WILD; }));
}

function applyGravity({ x, y }) {
  board[y][x] = 0;
  for (let c = 0; c < COLS; c++) {
    let free = ROWS - 1;
    for (let r = ROWS - 1; r >= 0; r--) {
      const v = board[r][c];
      if (!v) continue;
      if (isProtected(v)) {
        free = r - 1;
        continue;
      }
      board[r][c] = 0;
      board[free--][c] = v;
    }
  }
}

isRowComplete = row => {
  const empty = row.filter(v => !v).length;
  return empty === 0 || (empty === 1 && row.includes(WILD));
};

on('reset', () => {
  nextPowerAt = POWER_EVERY;
  powerPending = false;
  freezeLeft = 0;
});

on('merged', piece => {
  if (piece.power) POWERS[piece.power].apply(piece);
});

on('rotated', piece => {
  if (piece.power === 'ray') piece.axis = piece.axis === 'col' ? 'row' : 'col';
});

on('locked', () => {
  if (lines < nextPowerAt) return;
  powerPending = true;
  nextPowerAt = (Math.floor(lines / POWER_EVERY) + 1) * POWER_EVERY;
});

on('spawned', () => {
  if (!powerPending) return;
  powerPending = false;
  const kinds = Object.keys(POWERS);
  queue.unshift(createPower(kinds[Math.floor(Math.random() * kinds.length)]));
  drawNext();
});

on('snapshot', snap => {
  snap.powers = { nextPowerAt, freezeLeft };
});
on('restore', snap => {
  ({ nextPowerAt, freezeLeft } = snap.powers);
  powerPending = false;
});

on('tick', dt => { freezeLeft = Math.max(0, freezeLeft - dt); });
on('gravity', gravity => { if (freezeLeft > 0) gravity.dt = 0; });

on('drawPiece', ({ context, piece, x, y, size, alpha }) => {
  if (!piece.power) return;
  context.globalAlpha = alpha ?? 1;
  context.fillStyle = '#fff';
  context.font = `bold ${Math.round(size * 0.6)}px system-ui`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(POWERS[piece.power].icon(piece), (x + 0.5) * size, (y + 0.5) * size);
  context.globalAlpha = 1;
});

on('draw', () => {
  const labels = [];
  if (current.power) labels.push(POWERS[current.power].name);
  if (freezeLeft > 0) labels.push(`CONGELADO ${Math.ceil(freezeLeft / 1000)}s`);
  if (!labels.length) return;
  ctx.fillStyle = theme === 'light' ? '#22232e' : '#e0e0e0';
  ctx.font = 'bold 13px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(labels.join(' · '), canvas.width / 2, 6);
});
