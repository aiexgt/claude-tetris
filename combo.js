'use strict';

// ---- Combos y multiplicadores ----
const TSPIN_SCORES = [400, 800, 1200, 1600];
const B2B_MULTIPLIER = 1.5;
const PERFECT_CLEAR_SCORE = 2000;
const T_PIECE = 3;

let combo, b2b, tspin;

function isTSpin(piece) {
  if (piece.type !== T_PIECE || !piece.spun) return false;
  const corners = [[0, 0], [2, 0], [0, 2], [2, 2]];
  const occupied = corners.filter(([dx, dy]) => {
    const x = piece.x + dx, y = piece.y + dy;
    return x < 0 || x >= COLS || y >= ROWS || board[y][x];
  });
  return occupied.length >= 3;
}

on('reset', () => {
  combo = 0;
  b2b = false;
  tspin = false;
});

on('beforeLock', piece => { tspin = isTSpin(piece); });

on('snapshot', snap => { snap.combo = { combo, b2b }; });
on('restore', snap => { ({ combo, b2b } = snap.combo); });

// Ajusta result.points antes de que se sumen a la puntuación
on('scoring', result => {
  const { cleared, level: lv } = result;
  const labels = [];

  if (tspin) {
    result.points = TSPIN_SCORES[Math.min(cleared, 3)] * lv;
    labels.push('T-SPIN');
  }

  if (!cleared) {
    combo = 0;
    if (tspin) emit('fx', { labels, cleared, combo });
    return;
  }

  if (cleared >= 4) {
    if (b2b) {
      result.points *= B2B_MULTIPLIER;
      labels.push('B2B TETRIS');
    } else {
      labels.push('TETRIS');
    }
    b2b = true;
  } else {
    b2b = false;
  }

  combo++;
  result.points *= combo;
  if (combo > 1) labels.push(`COMBO x${combo}`);

  if (board.every(row => row.every(v => !v))) {
    result.points += PERFECT_CLEAR_SCORE * lv;
    labels.push('PERFECT CLEAR');
  }

  emit('fx', { labels, cleared, combo });
});
