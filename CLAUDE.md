# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Vanilla JavaScript Tetris with no dependencies, no `package.json` and no build step. There is no linter or test suite.

```bash
open index.html              # run directly from disk
python3 -m http.server 8000  # or serve at http://localhost:8000
node --check game.js         # syntax check only
```

Verify behavior changes by playing in the browser.

## Architecture

`index.html` holds the DOM, `style.css` the dark theme, and `game.js` all the logic. `game.js` is a plain script (not a module) that looks up elements by ID at load time and calls `init()` at the end, so renaming IDs in the HTML breaks it.

**State** lives in module-level `let` variables, all reset by `init()`, which also serves as the restart handler. New state must be reset there.

**Piece encoding:** a piece's type (1–7) is also its color index and the value in its shape matrix. `merge()` copies those values into `board`, where `0` means empty. `PIECES` and `COLORS` are parallel arrays with `null` at index 0; changing the number of pieces also means updating the hardcoded `7` in `randomPiece()`.

**Two drivers mutate state:** the `requestAnimationFrame` loop (gravity) and the `keydown` handler (movement, rotation, drops). Both reach `lockPiece()` → `merge()` → `clearLines()` → `spawn()`, and `spawn()` can call `endGame()`. So game over or pause logic has to work whether it is triggered from inside a frame or from a key event.

**Rendering:** `draw()` repaints the whole board every frame (grid, locked cells, ghost, current piece). The next-piece canvas is only redrawn from `spawn()`. The HUD is DOM text, updated only when `updateHUD()` is called.

**Canvas sizing** is duplicated: if you change `COLS`, `ROWS` or `BLOCK`, update `width`/`height` of `<canvas id="board">` in `index.html` to match. `drawNext()` assumes a 4×4 grid of 30px cells on the 120×120 `#next-canvas`.

## Conventions

The README, code comments and most user-facing strings are in Spanish (HUD labels such as `SCORE` and `NEXT` are in English). Keep the README in sync when changing controls, scoring, speed or the tunable constants.
