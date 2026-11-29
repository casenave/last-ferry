# Last Ferry — Walkable District + Driving + Mission (Milestone 3)

An original low-poly 3D harbor district at dusk. The player is a courier who can
walk the streets between three landmarks — the **Garage**, the **Covered Market**
and the **Ferry Terminal** — and ride a low-poly courier car.

Milestone 3 adds the first story mission, **The Last Delivery**: the courier
accepts a sealed parcel from the garage dispatcher and delivers it to the market
recipient (the final delivery for the shopkeeper about to lose their stall — a
setup for the next mission). Scope: one mission, free exploration, and a clear
handoff for later missions.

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

## Controls (walk mode)

- **WASD / Arrow keys** — walk the courier (camera-relative)
- **Mouse drag** — look around (when the scene is captured, mouse is locked)
- **Click the scene** — capture the mouse (pointer lock)
- **Esc** or the **Capture Mouse** button — release the mouse (toggles capture)
- **E** — enter the car (when the courier is within reach of it)
- **R** — reset the courier to the garage spawn point
- The HUD shows controls, the current mode and the mouse-capture state

## Controls (drive mode)

- **W / Up** — accelerate
- **S / Down** — brake (or reverse once stopped)
- **A / D / Left / Right** — steer
- **E** — exit the car (only once the car is nearly stopped)
- **F** — mission interaction is on-foot only
- **R** — reset the car and driver to the road spawn and stop the car
  (preserves mission progress)
- The compact speed display shows km/h; the HUD shows the current mode and
  the controls relevant to that mode

## Mission controls (walk mode)

- **F** — interact with the mission (on foot, near the dispatcher or the recipient)
- **R** — reset the courier to the garage spawn (preserves mission progress)
- After completing the job, a clearly labeled **Replay Mission** action is added
  to the HUD — it deliberately resets the mission, courier, car and HUD to the
  starting setup without reloading the page

## The Last Delivery — mission walkthrough & state transitions

Objective states (held in `src/mission.js`, independent of input/rendering):

1. **available** — The courier starts near the garage. Press **F** near the
   garage dispatcher. The dispatcher hands over the sealed parcel and the HUD
   objective updates to "Carry the parcel to the market recipient"; the world
   beacon moves to the market recipient; the parcel appears on the courier.
2. **carrying** — The courier may carry the parcel on foot or in the car. The
   beacon tracks the recipient. Press **F** near the market recipient to complete;
   a short confirmation and the recipient's hint line appear; the beacon and
   the parcel disappear; the job is complete and free exploration resumes; the
   Replay action appears.
3. **complete** — Repeated F presses are inert; the recipient does not accept
   a delivery from the car. Until the player presses **Replay Mission**, the
   mission stays complete.

Guards:
- One press = one transition (holding a key cannot advance multiple states).
- The recipient will not accept a delivery before the job starts, from inside
  the car, or twice in the same run.
- **R** is a recovery control that preserves the mission state and parcel.
- After completion the Replay action deliberately resets mission, player, car
  and HUD to a valid starting setup (no page reload).

## Driving rules (milestone 2)

- The parked car blocks walking (collision footprint).
- One press of **E** triggers one enter/exit attempt. Exit requires the car to
  be nearly stopped; if the car is still rolling, the hint says to slow down.
- On exit the courier appears beside the car (both sides checked for a clear
  spot; if none is clear, the courier stays in the car and the reason is shown).
- The car keeps the same static collision data and bounds as the district; its
  rotated footprint is approximated by two axle circles for stability.

## Project layout

| Path | Purpose |
| --- | --- |
| `index.html` | HUD, canvas mount, controls overlay |
| `src/main.js` | Renderer, camera, loop, HUD wiring, mode state (walk/drive), mission flow |
| `src/mission.js` | **Mission definitions & state** — the story data structure (dispatcher/recipient, lines, objectives) and the explicit `available` / `carrying` / `complete` transitions with guards. Editing this is the intended way to extend the story. |
| `src/characters.js` | Low-poly dispatcher & recipient (+ beacon marker) — built from mission definitions |
| `src/world.js` | **World layout & collision data** — bounds, roads, landmark positions, car spawn, colliders. Editing this is the intended way to change the district. |
| `src/world_visual.js` | Low-poly geometry built from `world.js` data |
| `src/player.js` | Courier actor, movement (fixed-timestep, frame-rate independent), collision resolution, reset/placement |
| `src/vehicle.js` | Courier car: mesh, arcade physics (fixed-timestep), collision (two axle circles), exit-spot placement, reset |
| `src/input.js` | Keyboard + pointer-lock mouse input, focus-loss safety |
| `scripts/serve-dist.mjs` | Static server for `dist/` under a nested path (GitHub Pages simulation) |
| `scripts/check.mjs` | Browser verification of build (movement, collisions, bounds, reset) |
| `vite.config.js` | Build config (`base: './'` for nested GitHub Pages) |
| `package.json` / `package-lock.json` | Pinned dependencies (three 0.170.0, vite 5.4.19, playwright 1.65.1) |

## Named positions (milestone 2)

All values in meters, located in `src/world.js`:

### Landmarks
- `garage` — `x: -42, z: -42` (courier spawn at `{ x: -42, z: -30 }`)
- `market` — `x: 42, z: -42`
- `ferry` — `x: 0, z: 46`

### Courier car
- `WORLD.carSpawn.x = -16`, `WORLD.carSpawn.z = 3`, heading = `Math.PI / 2`
  (facing east along the main east-west road), footprint
  `{ width: 2.2, length: 4.6 }` meters — on a clear stretch of road near the garage.

The car spawn and the three landmark positions are the state the first delivery
mission can use: courier start, garage (car pickup), market, ferry.

## Verification already run

Automated browser check (Playwright/Chromium, `scripts/check.mjs`) against the
**production build** served from a nested path (`/last-ferry/`):
- canvas renders, courier spawns at the garage
- three named landmarks + visible car present in world data
- WASD movement works (camera-relative)
- wall collision keeps the courier out of the garage building
- bounds clamp keeps the courier inside the playable area
- `R` resets to the garage
- focus-loss release (window blur) clears stuck keys
- controls and capture/release button are visible
- boarding with E (one press, one transition), interaction hint when near the car
- driving with W (acceleration, speed readout), braking with S
- the car respects the playable area boundary and cannot cross the fence
- the car stops when released
- E exits near-stopped and the courier is placed beside the car
- re-enter with E, and `R` resets the car to the road spawn and stops it
- **mission checks (milestone 3)**:
  - early/repeated attempts at the recipient cannot complete the job
  - F at the dispatcher accepts the job (one press); objective, beacon, parcel
    and dialogue update
  - courier enters the car with E (real input), drives toward the market
    side, exits with E (real input) — delivery flow starts on foot
  - courier walks after exiting (real W movement)
  - F at the recipient completes the job (one press); objective, beacon
    hidden and parcel gone; confirmation line shown
  - repeated attempts after completion are inert
  - replay action resets mission, player, car and HUD (no page reload)
  - recovery (R) during a job keeps the parcel and carrying objective
  - the car is stopped by the market building (direct obstacle collision,
    not just bounds)

Run it yourself:

```bash
npm run build
node scripts/serve-dist.mjs 4174 /last-ferry &
node scripts/check.mjs
```

## Known issues / next steps

- Pointer lock (capture/release, mouse-look) is not fully exercised in headless
  Chromium: the capture/release toggle and drag fallback are visually verified
  via the button; test in a real browser.
- Driving feel, steering tuned by feel: acceleration, speed limits and turning
  rate are validated in a headless environment but should be re-tuned with real
  input.
- Exit-spot placement uses an axis-aligned enclosing box and a radius check;
  verify on both sides of the parked car in a real browser.
- No map, scoring or missions yet. Next milestone: the first delivery mission
  using the named landmark positions.
- Screenshot/aesthetic verification is not automated.

## Handoff (next session)

Start by checking `src/world.js` — it is the single source of layout, collision,
landmark and car spawn data. The mission state lives in `src/mission.js` as a
data structure built around `available` / `carrying` / `complete`; extending the
story means adding a new definition there and wiring its positions/lines/objective
text (characters/marker are built from the definition). `scripts/check.mjs` covers
walking, driving and the delivery flow; do not touch it unless the layout changes.

Mission-ready state (for the next session):
- courier spawn: `{ x: -42, z: -30 }`
- car spawn: `{ x: -16, z: 3, heading: Math.PI / 2 }` (facing east, on the main road)
- garage / market / ferry landmark positions (see Named positions above)
- dispatcher: `{ x: -42, z: -26 }` (near the garage spawn, within F reach)
- market recipient: `{ x: 42, z: -14 }` (clear of the market building)
- The recipient's hint line (shopkeeper about to lose their stall) sets up the
  next mission — ferry arrival / the rest of the route.
