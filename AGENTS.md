# Sorting Express

## Project Summary
A portrait mobile 2D conveyor-belt sorting game where players tap and drag items (Chips, Soap, Milk) into the correct of three bins. Correct drops earn points and combo, while wrong drops return the item to the belt. Items reaching the end fall into the Overflow Container.

## Implementation Patterns
- Pure Vanilla JS and Canvas API for lightweight, responsive 2D rendering.
- `index.html` handles UI overlays (Score, Combo, Overflow) and the Start Screen.
- `main.js` bootstraps the game, loads assets, and handles the initial user interaction to unlock audio.
- `game.js` manages the core game loop (`requestAnimationFrame`), state (score, items array, conveyor speed), and touch input for drag-and-drop (`pointerdown`, `pointermove`, `pointerup`).

## Asset Conventions
- Assets are stored under `assets/` and `assets/audio/`.
- Paths are relative to the root (`assets/item_chips.webp`).
- Images and audio elements are preloaded in `main.js` before the Play button becomes active.
- `audio.cloneNode()` is used for overlapping sound effects like grabbing and sorting.

## Guidance for Future Agents
- Read `/art_direction.md` before generating or modifying visual assets.
- Read `/sound_direction.md` before generating or modifying audio assets.
- The game relies on `window.innerWidth` and `window.innerHeight` for responsive positioning. When adding new UI or gameplay elements, ensure they calculate their positions relative to the screen dimensions or the `conveyorY`/`binY` coordinates defined in `game.resize()`.
- Use generated asset metadata as lightweight evidence only; inspect with `view_asset` and base exact gameplay bounds on visual testing if needed. The generous hitboxes currently used (`itemSize * 0.6` and `binSize * 1.2`) are designed for mobile touch input.
