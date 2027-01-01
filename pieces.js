'use strict';

// ---- Piezas no estándar ----
const PLUS = 8, U_PIECE = 9, Y_PIECE = 10, SINGLE = 11, HOLLOW = 12;
const PENTOMINOES = [PLUS, U_PIECE, Y_PIECE];
const PENTOMINO_CHANCE = 0.08;
const HOLLOW_EVERY = 20;

PIECES[PLUS] = [[0,8,0],[8,8,8],[0,8,0]];
PIECES[U_PIECE] = [[9,0,9],[9,9,9],[0,0,0]];
PIECES[Y_PIECE] = [[0,0,0,0],[10,10,10,10],[0,10,0,0],[0,0,0,0]];
PIECES[SINGLE] = [[11]];
PIECES[HOLLOW] = [[12,12,12],[12,0,12],[12,12,12]];

Object.assign(COLORS, {
  [PLUS]: '#f06292', [U_PIECE]: '#aed581', [Y_PIECE]: '#4db6ac',
  [SINGLE]: '#fff176', [HOLLOW]: '#a1887f',
});
Object.assign(COLORS_LIGHT, {
  [PLUS]: '#d81b60', [U_PIECE]: '#7cb342', [Y_PIECE]: '#00897b',
  [SINGLE]: '#c0a000', [HOLLOW]: '#6d4c41',
});

randomType = () => Math.random() < PENTOMINO_CHANCE
  ? PENTOMINOES[Math.floor(Math.random() * PENTOMINOES.length)]
  : Math.floor(Math.random() * STANDARD_TYPES) + 1;

let nextHollowAt, rewards;

on('reset', () => {
  nextHollowAt = HOLLOW_EVERY;
  rewards = [];
});

on('locked', ({ cleared }) => {
  if (cleared >= 4) rewards.push(SINGLE);
  if (lines >= nextHollowAt) {
    rewards.push(HOLLOW);
    nextHollowAt = (Math.floor(lines / HOLLOW_EVERY) + 1) * HOLLOW_EVERY;
  }
});

on('snapshot', snap => { snap.nextHollowAt = nextHollowAt; });
on('restore', snap => {
  nextHollowAt = snap.nextHollowAt;
  rewards = [];
});

// Se insertan tras el spawn para que se vean en NEXT antes de salir
on('spawned', () => {
  if (!rewards.length) return;
  queue.unshift(...rewards.map(createPiece));
  rewards = [];
  drawNext();
});
