'use strict';

// ---- Hold (reserva de pieza) ----
const holdCanvas = document.getElementById('hold-canvas');
const holdCtx = holdCanvas.getContext('2d');

let held, holdUsed;

function drawHold() {
  drawPreview(holdCtx, held);
  holdCanvas.classList.toggle('locked', holdUsed);
}

// force: ignora el límite de un uso por pieza
function holdPiece(force) {
  if (holdUsed && !force) return;
  const stored = held;
  held = freshPiece(current); // vuelve a su orientación inicial
  holdUsed = true;
  enterPiece(stored || takeNext());
  dropAccum = 0;
  drawHold();
}

on('reset', () => {
  held = null;
  holdUsed = false;
  drawHold();
});

on('locked', () => {
  holdUsed = false;
  drawHold();
});

on('theme', drawHold);

on('snapshot', snap => {
  snap.held = held && freshPiece(held);
  snap.holdUsed = holdUsed;
});

on('restore', snap => {
  held = snap.held;
  holdUsed = snap.holdUsed;
  drawHold();
});

document.addEventListener('keydown', e => {
  if (paused || gameOver || e.repeat) return;
  if (e.code === 'KeyC' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') holdPiece(false);
});
