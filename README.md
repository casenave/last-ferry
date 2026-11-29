# Last Ferry — Walkable District + Driving + Campaign

An original low-poly 3D harbor district at dusk. The player is a courier who can
walk the streets between three landmarks — the **Garage**, the **Covered Market**
and the **Ferry Terminal** — and ride a low-poly courier car.

A three-mission campaign:

1. **Mission 1 — The Last Delivery.** Accept a sealed parcel from the garage
   dispatcher and deliver it to the market recipient.
2. **Mission 2 — The Closed Road.** After the delivery, the market recipient
   points the courier to the shopkeeper whose stall is scheduled to close. The
   main road is visibly closed (a striped barrier with cones and a hazard sign)
   with working on-foot and driving collision; the open market lane running
   north of the main road is the obvious alternative route for both modes.
   Meeting the shopkeeper reveals what is in the documents and starts the last
   mission.
3. **Mission 3 — The Last Ferry.** At the terminal, the courier hands the
   documents to either the **ferry clerk** (submits them before departure) or
   the **market representative** (uses them to demand a public hearing). Both
   choices are visible — objective markers and named characters — before either
   can be confirmed. Two distinct short epilogues make the consequence of each
   choice clear; a Restart Story action is available after the ending.

## Requirements

- Node.js 18+ and npm 9+

## Launch

```bash
npm ci              # install pinned dependencies
npm run dev         # start the dev server (Vite)
```

Open the URL Vite prints (default `http://localhost:5173/`).

## Build & deploy

```bash
npm run build       # production build -> dist/
npm run preview     # serve dist/ locally at the root
node scripts/serve-dist.mjs 4174 /last-ferry   # serve nested /last-ferry/ path
```

**GitHub Pages deployment:** this is a static Vite build. Publish `dist/` with a
static flow (e.g. `actions/upload-pages-artifact` + `actions/deploy-pages`
against `dist/`, or commit `dist/` to a `gh-pages` branch). The build uses a
relative `base: './'`, so it works from a nested path
`https://<user>.github.io/<repo>/`. Verify locally with the nested path:

```bash
node scripts/serve-dist.mjs 4174 /last-ferry
# open http://127.0.0.1:4174/last-ferry/
```

## Controls (walk mode)

- **WASD / Arrow keys** — walk the courier (camera-relative)
- **Mouse drag** — look around (when the scene is captured, mouse is locked)
- **Click the scene** — capture the mouse (pointer lock)
- **Esc** or the **Capture Mouse** button — release the mouse
- **E** — enter the car (when the courier is within reach of it)
- **F** — talk to a character (dispatcher, recipient, shopkeeper, clerk, representative)
- **R** — reset the courier to the garage spawn (preserves mission progress)
- The HUD shows controls, the current mode, and the mouse-capture state

## Controls (drive mode)

- **W / Up** — accelerate
- **S / Down** — brake (or reverse once stopped)
- **A / D / Left / Right** — steer
- **E** — exit the car (only once the car is nearly stopped)
- **F** — mission interaction is on-foot only
- **R** — reset the car and driver to the road spawn and stop the car
  (preserves mission progress)

## Campaign flow & state

`src/mission.js` holds the campaign state independently of input/rendering;
the three missions advance in order and later interactions are guarded so they
cannot fire early. The three objectives are tracked in one HUD line, and the
beacon marker follows the current objective.

1. **Mission 1** — `available → carrying → complete`. F at the dispatcher
   (parcel appears, beacon to the recipient, parcel is visible on the courier).
   F at the recipient completes the job; the parcel returns to completion, the
   beacon disappears, and the **Replay Mission** action appears (it resets the
   whole campaign without reloading the page).
2. **Mission 2** — after completion, the recipient points the courier to the
   shopkeeper. F at the recipient starts the closed-road mission: a striped
   barrier + cones across the main road appear with working colliders, the
   beacon moves to the shopkeeper, and a short dialogue tells the route. F at
   the shopkeeper reveals the documents (a white packet appears on the courier)
   and starts the last mission.
3. **Mission 3** — at the terminal, F at the ferry clerk submits the documents
   (epilogue A) or F at the market representative uses them for a public
   hearing (epilogue B). Either branch completes the story and shows the ending
   panel with a **Restart Story** action.

The Restart Story action (button in the HUD row and/or the ending panel)
resets the car, courier, road closure, characters, markers, mission state and
HUD to a valid starting setup without reloading the page.

Guards:
- One press = one transition (holding a key cannot advance multiple states).
- Later-mission interactions are guarded: F presses before completion only
  advance the current mission; repeated attempts are inert.
- **R** is a recovery control that preserves the current objective and cargo.
- The car is never stopped by mission-relevant inputs.
- The shopkeeper and either choice at the terminal cannot be triggered from
  inside the car.

## Driving rules

- The parked car blocks walking (collision footprint). The road closure block
  blocks both on-foot and driving movement (same collider list).
- One press of **E** triggers one enter/exit attempt. Exit requires the car to
  be nearly stopped; if the car is still rolling, the hint says to slow down.
- On exit the courier appears beside the car (both sides checked for a clear
  spot; if none is clear, the courier stays in the car and the reason is shown).
- The car keeps the same static collision data and bounds as the district; its
  rotated footprint is approximated by two axle circles for stability.

## Project layout

| Path | Purpose |
| --- | --- |
| `index.html` | HUD, canvas mount, controls overlay, ending panel |
| `src/main.js` | Renderer, camera, loop, HUD wiring, mode state, mission flow |
| `src/mission.js` | **Campaign definitions & state** — the three missions, their transitions and guards |
| `src/characters.js` | Low-poly dispatcher, recipient, shopkeeper, clerk, representative (+ objective beacons) |
| `src/world.js` | **World layout & collision data** — bounds, roads, landmark positions, car spawn, static colliders + road closure |
| `src/world_visual.js` | Low-poly geometry built from `world.js` data |
| `src/player.js` | Courier actor, movement (fixed-timestep, frame-rate independent), collision resolution |
| `src/vehicle.js` | Courier car: mesh, arcade physics, collision (two axle circles), exit-spot placement, reset |
| `src/input.js` | Keyboard + pointer-lock mouse input, focus-loss safety |
| `scripts/serve-dist.mjs` | Static server for `dist/` under a nested path |
| `scripts/check.mjs` | 56 browser checks (walking, driving, bounds, delivery, replay) |
| `scripts/campaign-check.mjs` | 32 campaign checks (missions 2–3, closure activation, epilogues, restart) |
| `vite.config.js` | Build config (`base: './'` for nested GitHub Pages) |

## Named positions

All values in meters, located in `src/world.js` and `src/mission.js`:

### Landmarks
- `garage` — `x: -42, z: -42` (courier spawn at `{ x: -42, z: -30 }`)
- `market` — `x: 42, z: -42`
- `ferry` — `x: 0, z: 46` (terminal wings at `x: -14` and `x: 16`)

### Characters
- Dispatcher `(-42, -26)` · Market recipient `(42, -14)` · Shopkeeper `(46, 10)` ·
  Ferry clerk `(-4, 35)` · Market representative `(4, 35)` (open plaza in front of the terminal wings)

### Courier car
- `WORLD.carSpawn.x = -16`, `z = 3`, heading = `Math.PI / 2`
  (facing east along the main east-west road), footprint
  `{ width: 2.2, length: 4.6 }` meters — on a clear stretch of road near the garage.

### Road closure (Mission 2)
- Box `{ x: 41, z: 0, w: 3.5, d: 13.5 }` across the main east-west road just
  south of the market lane (barrier + cones). The obvious alternative route is
  the open market lane north of the road, reachable on foot and in the car.

## Verification

Automated browser checks (Playwright/Chromium, `scripts/check.mjs` and
`scripts/campaign-check.mjs`) against the **production build** served from the
nested path `/last-ferry/`:

- walking: bounds, wall collision, R reset, focus loss, camera-relative WASD
- driving: acceleration, brake, obstacle collision, exit, R reset, bounds
- first delivery: guards, one-press transitions, beacon/parcel/dialogue,
  completion, replay, recovery (R), replay behavior kept through completion
- campaign: early interactions inert, mission-2 start on F at the recipient,
  closure activation (on-foot courier pushed out of the barrier), shopkeeper
  reveal (documents + mission-3 start), both choices visible, clerk and
  representative epilogues (distinct), Restart Story resets everything headlessly

Run them yourself:

```bash
npm run build
node scripts/serve-dist.mjs 4174 /last-ferry &
node scripts/check.mjs
node scripts/campaign-check.mjs
```

## Manual playtest (both endings)

The automated checks drive the story with position hooks; try the full route
the way the player would:

1. Click the scene to capture the mouse. WASD to walk / E to enter the car /
   W to drive.
2. Walk to the dispatcher (beacon in the beacon at the garage), press F,
   walk or drive to the market recipient, press F — delivery completes.
3. (On foot) Walk to the recipient and press F — the road closes across the
   main lane. Use the open market lane north of the main road (or drive the
   open road east of the barrier) to reach the shopkeeper stall. Press F —
   the documents are revealed and Mission 3 begins.
4. Go to the ferry terminal (beacon markers point at the clerk and the market
   representative). Press F near the **clerk** to submit the documents
   (epilogue A) or near the **representative** to demand a public hearing
   (epilogue B).
5. Click **Restart Story** on the ending panel — state resets without a page
   reload.

Manual checks the automated suite cannot cover:

- Mouse-look and pointer lock in a real browser (headless toggles verified).
- Driving feel and steering tuned with real input.
- Walking the market lane around the road closure on foot (camera yaw is not
  turned by any key in headless mode).
- Exit-spot placement beside the car on both sides.

## Known issues / next steps

- Pointer lock (capture/release, mouse-look) is not fully exercised in headless
  Chromium; test in a real browser.
- Driving feel, steering tuned by feel; re-tune with real input.
- Exit-spot placement uses an axis-aligned enclosing box; verify on both sides
  of the parked car in a real browser.
- Screenshot/aesthetic verification is not automated.

## Handoff (next session)

Start by checking `src/mission.js` — it is the source for the campaign
definitions (missions 1/2/3, transitions, guards) and `src/world.js` — for
layout, collision, landmark and car spawn data. `src/characters.js` builds
the dispatcher, recipient, shopkeeper, clerk, representative and the beacon
markers from mission definitions. `scripts/check.mjs` covers walking, driving
the first delivery and the replay flow; extend it rather than replacing it.
