# Last Ferry — Walkable District (Milestone 1)

An original low-poly 3D harbor district at dusk. The player is a courier who can
walk the streets between three landmarks: the **Garage**, the **Covered Market**
and the **Ferry Terminal**. Scope of this milestone: walking and exploring
(vehicles, story missions and endings follow in later milestones).

## Requirements

- Node.js 18+ and npm 9+

## Run

```bash
npm ci              # install pinned dependencies
npm run dev         # start the dev server (Vite)
```

Open the URL Vite prints (default `http://localhost:5173/`).

## Build & preview

```bash
npm run build       # production build -> dist/
npm run preview     # serve dist/ locally
```

The build is configured with a relative `base: './'` (`vite.config.js`), so the
output works from a nested GitHub Pages project path
(`https://<user>.github.io/<repo>/`), as required by the static-site deployment.

## Controls

- **WASD / Arrow keys** — move the courier (camera-relative)
- **Mouse drag** — look around (when the scene is captured, mouse is locked)
- **Click the scene** — capture the mouse (pointer lock)
- **Esc** or the **Capture Mouse** button — release the mouse (toggles capture)
- **R** — reset the courier to the garage spawn point
- The HUD shows controls and the current mouse-capture state

## Project layout

| Path | Purpose |
| --- | --- |
| `index.html` | HUD, canvas mount, controls overlay |
| `src/main.js` | Renderer, camera, loop, HUD wiring |
| `src/world.js` | **World layout & collision data** — bounds, landmark positions, colliders. Editing this is the intended way to change the district. |
| `src/world_visual.js` | Low-poly geometry built from `world.js` data |
| `src/player.js` | Courier actor, movement (frame-rate independent), collision resolution, reset |
| `src/input.js` | Keyboard + pointer-lock mouse input, focus-loss safety |
| `scripts/serve-dist.mjs` | Static server for `dist/` under a nested path (GitHub Pages simulation) |
| `scripts/check.mjs` | Browser verification of build (movement, collisions, bounds, reset) |
| `vite.config.js` | Build config (`base: './'` for nested GitHub Pages) |
| `package.json` / `package-lock.json` | Pinned dependencies (three 0.170.0, vite 5.4.19, playwright 1.65.1) |

## Named landmark positions

All values in meters, located in `src/world.js` (`WORLD.landmarks`):

- `garage` — `x: -42, z: -42` (spawn also at `{ x: -42, z: -30 }`)
- `market` — `x: 42, z: -42`
- `ferry` — `x: 0, z: 46`

## Verification already run

Automated browser check (Playwright/Chromium, `scripts/check.mjs`) against the
**production build** served from a nested path (`/last-ferry/`):
- canvas renders, courier spawns at the garage
- three named landmarks present in world data
- WASD movement works (camera-relative)
- wall collision keeps the courier out of the garage building
- bounds clamp keeps the courier inside the playable area
- `R` resets to the garage
- focus-loss release (window blur) clears stuck keys
- controls and capture/release button are visible

Run it yourself:

```bash
npm run build
node scripts/serve-dist.mjs 4174 /last-ferry &
node scripts/check.mjs
```

## Known issues / next steps

- Pointer lock is not fully exercised headless (mouse-capture toggle is only
  visually verified via the button); test capture/release and mouse-look in a
  real browser.
- Move-speed damping is tuned by feel; re-tune with real input.
- No map, HUD, scoring or missions yet. Future milestones: vehicle spawn at
  the garage, mission system, two endings.
- Screenshot verification of the dusk aesthetic is not automated.

## Handoff (next session)

Start by checking `src/world.js` — that is the single source of layout,
collision and landmark data. Reuse `WORLD.landmarks.*` for missions and for
vehicle spawning. Do not touch the `scripts/` verification unless the layout
changes.
