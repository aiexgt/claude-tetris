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

`index.html` holds the DOM and `style.css` the themes. The logic is split into plain scripts (not modules) that share one global scope and look up elements by ID at load time, so renaming IDs in the HTML breaks them.

Load order matters: `game.js` (core) → `hold.js`, `pieces.js`, `powerups.js`, `combo.js`, `effects.js`, `abilities.js`, `challenges.js` → `main.js` (calls `init()`). Handlers for the same event run in that order.

**Extension points** (all declared in the core or an earlier script):

- Events via `on`/`emit`: `reset`, `beforeLock`, `merged`, `scoring` (may change `result.points`), `locked`, `spawned`, `rotated`, `tick`, `gravity` (may change `gravity.dt`), `draw`, `drawPiece`, `hud`, `theme`, `snapshot`/`restore` (undo), `fx`.
- Reassignable functions: `randomType`, `rotateShape`, `isRowComplete`, `boardVisible`, `isProtected`.

**State** lives in module-level `let` variables. `init()` is also the restart handler: new state must be reset in a `reset` handler, and state that undo should revert must be saved and restored through `snapshot`/`restore`. The selected mode and `startLevel` survive `init()` on purpose.

**Piece encoding:** the value in a shape matrix is also the color index and what `merge()` writes into `board` (`0` is empty). Indices: 1–7 standard, 8–12 special pieces, 13 wildcard, 14 garbage, 15 fixed, 16 power-up. Add colors to both `COLORS` and `COLORS_LIGHT`.

**Queue:** `queue[0]` is the NEXT piece. Forced pieces (rewards, power-ups) are unshifted on `spawned` so they show in NEXT first. Use `freshPiece()` to copy a piece; pieces are mutated once in play.

**Two drivers mutate state:** the `requestAnimationFrame` loop (gravity, timers) and `keydown` handlers (one per script, each checking `paused`/`gameOver`). `lockPiece()` and `enterPiece()` can call `endGame()` from either. Menus use `suspendGame()`/`resumeGame()`.

**Canvas sizing** is duplicated: if you change `COLS`, `ROWS` or `BLOCK`, update `width`/`height` of `<canvas id="board">` in `index.html` to match. `drawPreview()` assumes a 4×4 grid of 30px cells on 120×120 canvases.

## Conventions

The README, code comments and most user-facing strings are in Spanish (HUD labels such as `SCORE` and `NEXT` are in English). Keep the README in sync when changing controls, scoring, speed or the tunable constants.
