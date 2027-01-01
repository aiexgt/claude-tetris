'use strict';

// ---- Efectos visuales y sonoros ----
const TEXT_MS = 1200;
const FLASH_MS = 250;

let texts, flash, muted = false, audio = null;

// El navegador solo permite crear audio tras una interacción del usuario
function unlockAudio() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  audio ||= new Audio();
  if (audio.state === 'suspended') audio.resume();
}

function playNotes(freqs, type = 'square') {
  if (muted || !audio) return;
  freqs.forEach((freq, i) => {
    const start = audio.currentTime + i * 0.07;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.05, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.12);
    osc.connect(gain).connect(audio.destination);
    osc.start(start);
    osc.stop(start + 0.12);
  });
}

function shake() {
  canvas.classList.remove('shake');
  void canvas.offsetWidth; // reinicia la animación
  canvas.classList.add('shake');
}

on('reset', () => {
  texts = [];
  flash = 0;
});

on('fx', ({ labels, cleared, combo: chain }) => {
  labels.forEach((label, i) => texts.push({ label, row: i, left: TEXT_MS }));
  // el tono sube medio tono por cada línea o eslabón del combo
  const base = 330 * 2 ** ((chain + cleared) / 12);
  const big = labels.some(l => l.includes('TETRIS') || l === 'PERFECT CLEAR' || l === 'T-SPIN');
  playNotes(big ? [base, base * 1.25, base * 1.5, base * 2] : [base, base * 1.5]);
  if (chain > 1 || big) {
    flash = FLASH_MS;
    shake();
  }
});

on('tick', dt => {
  flash = Math.max(0, flash - dt);
  texts.forEach(t => { t.left -= dt; });
  texts = texts.filter(t => t.left > 0);
});

on('draw', () => {
  if (flash > 0) {
    ctx.globalAlpha = (flash / FLASH_MS) * 0.35;
    ctx.fillStyle = theme === 'light' ? '#3b5bdb' : '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.font = '800 22px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  texts.forEach(t => {
    const y = canvas.height * 0.35 + t.row * 28 - (1 - t.left / TEXT_MS) * 40;
    ctx.globalAlpha = Math.min(1, t.left / 400);
    ctx.lineWidth = 4;
    ctx.strokeStyle = theme === 'light' ? '#fff' : '#000';
    ctx.strokeText(t.label, canvas.width / 2, y);
    ctx.fillStyle = theme === 'light' ? '#3b5bdb' : '#ffd54f';
    ctx.fillText(t.label, canvas.width / 2, y);
  });
  ctx.globalAlpha = 1;
});

document.addEventListener('keydown', e => {
  unlockAudio();
  if (e.code === 'KeyM' && !e.repeat) muted = !muted;
});
