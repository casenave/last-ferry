# Last Ferry — Prompt and benchmark log

**Project.** An original third-person 3D game about a courier in a harbor district. Deliver a package, track down a shopkeeper through a road closure, and decide who gets the documents before the last ferry leaves. The target is a 10–15 minute playable story with free exploration, one drivable vehicle, three missions, and two endings.

**Baseline setup.** OpenCode, Inkling 2 Mini `UD-IQ1_M`, NInfer, 128k context, RTX 3080 10 GB. Record any changes to the quantization, context, or speculative decoding for each run.

## Planned stages

| Stage | Playable milestone |
| --- | --- |
| 01 | Explore the harbor on foot. |
| 02 | Drive around the district and switch between walking and driving. |
| 03 | Play the first delivery mission from acceptance to completion and replay it. |
| 04 | Play all three missions and both endings, then verify the GitHub Pages build. |

Each stage gets a numbered prompt and a results entry. Append follow-up prompts with their own results so retries remain visible. Keep using the same repository and record whether each run continues the current OpenCode session, starts fresh, or crosses a compaction. Stages 01 and 02 ran in the same session.

## 01 — Walkable harbor district

### Prompt

```text
Build the first playable milestone of Last Ferry, an original 3D browser game.
Work directly in this repository. The finished game will let a courier explore
a harbor district on foot and by car, complete three story missions, and choose
between two endings. This milestone is the walkable district.

Deliver a game that launches locally with standard npm commands and builds to a
static site for GitHub Pages. Use Three.js with JavaScript and a lightweight
toolchain. Pin dependencies and commit the lockfile to the project files.
All interface text and repository documentation must be in English.

Build one small, coherent low-poly harbor district at dusk. Give it three
clearly recognizable landmarks: a garage, a covered market, and a ferry
terminal. Connect them with walkable sidewalks and roads with enough space
for future driving. Make it possible to walk a loop and navigate by landmarks.
Use original geometry and materials so the build is self-contained.

Add a visible courier, keyboard movement with WASD and arrow keys, and a
third-person mouse camera. Give the player an explicit way to capture and
release the mouse and show the controls in the game. Keep movement consistent
across frame rates. The player must be able to slide along walls, stay inside
the playable area, and reset to the garage. The camera should keep the player
visible near walls and corners. Make sure releasing or losing input focus
leaves the controls in a usable state.

Keep world layout and collision data easy to find and edit. Add named
positions for the three landmarks so future sessions can use them for missions
and vehicle spawning. Scope this milestone to walking and exploring.

Verify the production build. If you have browser automation, use it to load
the game and check input, movement, collisions and reset. Check that the
production build can load from a nested URL path suitable for a GitHub Pages
project site. Clearly distinguish the checks you actually ran from manual
checks that still need to be done.

Write a short README with the run/build commands, controls and a handoff
section listing the main files, landmark IDs, current checks and any known
issues for the next OpenCode session. Finish with a concise report of what you
delivered and what you verified. Stop after this playable milestone.
```

### Run results

| Measurement | Result |
| --- | --- |
| Configuration changes from baseline | Not reported |
| End-to-end elapsed time in OpenCode | 7 min 18 s (reported run time) |
| Generation time reported by NInfer | Not reported separately |
| Decode throughput (tokens/s) | 101.5 tok/s (reported) |
| Generated tokens, if available | Not reported |
| Prefill throughput (tokens/s), if available | Not reported |
| Playtest outcome and issues | 11/11 automated checks passed on the production build served from /last-ferry/. Real-browser pointer lock, dusk visuals, and movement feel still need manual verification. |

Record elapsed wall time and generation time separately when both are
available. If a run contains multiple NInfer calls, retain the individual
measurements or use total generated tokens divided by total generation time.

### Delivery notes

- Commit `6e183ec`. Vite 5.4.19, Three.js 0.170.0, and a pinned lockfile. Vite uses `base: './'`.
- `src/world.js` defines collision geometry and landmark positions. Garage at (-42, -42), covered market at (42, -42), ferry terminal at (0, 46). `src/world_visual.js` builds the scene.
- Walking includes camera-relative movement, sliding collisions, bounds, garage reset, pointer-lock controls, and input clearing on focus loss.
- `scripts/check.mjs` verified rendering, spawn, movement, wall collision, bounds, reset, focus-loss handling, controls, and nested-path loading. A screenshot was captured but not inspected.
- The reported 101.5 tok/s is from this OpenCode run. NInfer call timings and speculative decoding settings were not supplied.

## 02 — Drive the harbor district

### Prompt

```text
Implement milestone 02 of Last Ferry in the existing repository. Read the README
and inspect the Stage 01 implementation before editing. The Stage 01 handoff
commit is 6e183ec. Reuse the existing Vite/Three.js setup, harbor layout,
controls, and browser check script.

Park one clearly identifiable low-poly courier car near the garage. Give it an
accessible spawn position and heading on a clear stretch of road. On foot,
show an interaction hint within reach of the car. Press E to enter or exit.
One press should trigger one transition. Only allow exit once the car is nearly
stopped. Place the character beside it on a clear spot, checking both sides if
needed. If neither side is clear, keep the player in the car and explain why.

Use WASD and arrow keys for acceleration, braking/reverse, and steering.
Give the car a readable arcade feel with acceleration, speed limits, braking,
and steering tuned to the existing road layout. Keep the simulation stable
across frame rates and prevent the car from crossing walls or map boundaries
at full speed. Reuse the existing world collision data and account for the
car's footprint. The parked car should also block walking. Provide a third-
person chase camera that follows the car, supports looking around, and
transitions cleanly between driving and walking. Add a compact speed display
and show the controls relevant to the current mode in English.

Make R recover the current mode. On foot it returns the courier to the garage.
While driving it returns the car and driver to a clear road spawn and stops
the car. Keep the existing focus-loss and pointer-lock behavior usable in both
modes. Ensure the player can drive from the garage to the market, continue to
the ferry terminal, and park and explore on foot. Leave the car where it was
parked when the player walks away. Scope this milestone to one vehicle and
free exploration. Missions come next.

Run the production build and extend scripts/check.mjs to preserve the existing
walking checks and cover boarding, driving, braking, a vehicle collision,
safe exit and return to walking, and reset while driving. Keep the nested
/last-ferry/ production check. If you cannot exercise pointer lock or assess
driving feel in a real browser, record those as manual checks. Report the
commands and results you actually obtained.

Update the README handoff with the vehicle controls, relevant files, and the
state and positions the first delivery mission can use. Finish with a concise
summary of the playable route, checks, and remaining issues. Stop after this
milestone.
```

### Run results

| Measurement | Result |
| --- | --- |
| Configuration changes from baseline | Not reported |
| Reported run duration | 13 min 05 s (described as generation time, timing scope unspecified) |
| End-to-end elapsed time in OpenCode | Not reported separately |
| Generation time reported by NInfer | Not reported separately |
| Decode throughput (tokens/s) | 65.6 tok/s (reported) |
| Generated tokens, if available | Not reported |
| Prefill throughput (tokens/s), if available | Not reported |
| Playtest outcome and issues | 25/25 automated checks passed on the nested /last-ferry/ production build. Pointer lock, mouse-look, driving feel, and exit placement on both sides still need real-browser checks. |

### Delivery notes

- Commit `280996f`. `src/vehicle.js` adds the courier car. Its road spawn is (-16, 3), facing east.
- E boards or exits. Driving uses a fixed timestep and accounts for the vehicle footprint. The parked car blocks walking. R recovers the active mode, and the HUD shows mode-specific controls and speed.
- The reported browser checks cover the existing walking behavior plus boarding, acceleration, braking, the map boundary, exit and re-entry, driving reset, and the HUD. A vehicle impact against a building was not listed among the verified checks.

## 03 — First delivery mission

### Prompt

```text
Implement milestone 03 of Last Ferry in the existing repository. Read the
README and inspect the current world, walking, vehicle, and check code.
The Stage 02 handoff commit is 280996f. Keep the current layout, controls,
collision behavior, and nested GitHub Pages build working.

Add the first story mission, The Last Delivery. The courier starts near the
garage. An on-foot interaction with a dispatcher starts the job and hands
over a sealed parcel for the covered market. Delivering it to the market
recipient completes the job. Keep the English dialogue short and give the
recipient one specific line that hints that a shopkeeper is about to lose
their stall, setting up the next mission. Use simple original low-poly
characters and place both people at reachable spots outside collision geometry.

Use F for on-foot mission interactions and keep E for the car. Show the
current objective on the HUD and mark its location in the world so the
player can find it from both the street and the car. Update the prompt and
marker as the mission advances. Allow the courier to carry the parcel on
foot or in the car. The intended playtest is to accept the job at the
garage, drive to the market, park, exit, and deliver on foot.

Represent the job with explicit states for available, carrying, and complete.
Keep mission state independent of the input and rendering code. The market
recipient must not accept a delivery before the job starts, from inside the
car, or twice in the same run. Holding an interaction key must not advance
multiple states. Completing the job should show a short confirmation and
return the player to free exploration. Offer a clearly labeled replay action
after completion that deliberately resets the mission, player, car and HUD
to a valid starting setup without reloading the page. Keep R as a recovery
control that preserves mission progress. Use a small mission definition or
data structure that can extend to the later missions without implementing
those missions now.

Build the production site and extend scripts/check.mjs. Keep the 25 existing
checks and the /last-ferry/ nested-path check. Add a browser test that uses
normal inputs to accept at the garage, drive to the market, exit, deliver,
and replay. Verify that early or repeated attempts cannot complete the job
and that recovery during a job keeps the parcel and objective. Add a direct
vehicle collision check against a building or other solid obstacle if the
existing checks only exercise map bounds. Use test hooks for observation
where needed and exercise the real gameplay controls for the main route.

Update the README with the mission walkthrough, state transitions, relevant
files and handoff for the remaining story. Report the checks you ran and
the manual checks still open. Stop after this one complete, replayable mission.
```

### Run results

| Segment | Reported duration | Reported decode throughput |
| --- | --- | --- |
| Before context compaction | 13 min 06 s | 35.3 tok/s |
| After context compaction | 32 min 54 s | 43.8 tok/s |
| Total across both segments | 46 min 00 s | Not aggregated |

- Generation-only time, generated token counts, prefill rates, and configuration changes were not reported. The two rates are retained separately because the reported durations have no confirmed decode-only breakdown.
- The post-compaction segment reported a higher decode rate and ran longer. The benchmark does not isolate the effect of compaction because the work also changed between segments.

### Delivery notes

- Commit `f1400b6`. `src/mission.js` owns the available, carrying, and complete states. `src/characters.js` builds the dispatcher, recipient, and objective beacon.
- The courier accepts and delivers on foot with F, can carry the parcel in the car, and sees the current objective in the HUD and world. R preserves the job, and replay resets the run without reloading.
- Reported result: 56/56 checks passed on the nested `/last-ferry/` production build, including the 25 prior checks, mission transitions and replay, recovery while carrying, and car impact against the market building.
- Browser checks exercised driving toward the market and a separate walking check. A continuous street approach to the recipient, mouse-look and pointer lock, driving feel, and exit placement on both sides remain manual checks.
- The production server was reported running on port 4174 at handoff. Use the active build or start a server as needed.

## 04 — Complete the story and prepare the release

### Prompt

```text
Finish Last Ferry in the existing repository. Read the README and inspect the
Stage 03 handoff at commit f1400b6. Keep the first delivery, walking, driving,
and nested GitHub Pages build working. Reuse the current mission state, F
interaction, character rendering, objective beacon, and HUD where possible.

Add two missions and connect all three into one campaign.

Mission 2 — The Closed Road. The market recipient points the courier to a
shopkeeper whose stall is scheduled to close. After the delivery, a visible
road closure changes the route to the shopkeeper. Give the closure a working
collider for the car and on-foot movement, and leave an obvious alternative
route reachable by both modes. Tell the player where to go through the
objective marker and one short line of dialogue. Meeting the shopkeeper
reveals what is in the documents and starts the last mission.

Mission 3 — The Last Ferry. At the terminal, let the courier give the
documents to either the ferry clerk, who can submit them before departure, or
the market representative, who will use them to ask for a public hearing.
Make both choices visible before either can be confirmed. Write two distinct
short epilogues that make the consequence of each decision clear. Treat the
departure as story urgency and allow players to explore at their own pace.

Make the three objectives advance in order and prevent later interactions
from firing early. Preserve the current objective when the player uses R to
recover. Keep the current first-mission replay behavior through its completion,
and provide a Restart Story action after the ending. A campaign restart must
restore the car, courier, road closure, characters, markers, and mission state
to a valid start without a page reload. Keep the scope to the existing
district and vehicle. Write all game text in English.

Build the production site and keep the 56 existing browser checks meaningful.
Add focused tests for the campaign sequence, closure activation, the two
choices and epilogues, and restart. Test progression independently of route
navigation where practical. Use a small number of browser checks at the
points where the UI and mission state meet. Verify the playable routes
manually if you have an interactive browser. If you cannot play them, report
them as manual checks for the player. Avoid spending the run tuning a long,
timing-sensitive keyboard script that drives the entire campaign.

Verify the production build from a nested /last-ferry/ path. Update the README
with launch and build commands, a short manual playtest for both endings, and
a concrete GitHub Pages deployment path for the static Vite output. Finish
with a report of the actual checks, any remaining manual checks, and the
release commit.
```

### Run results

| Segment | Reported duration | Reported decode throughput |
| --- | --- | --- |
| 1 | 3 min 30 s | 46.2 tok/s |
| 2 | 6 min 55 s | 43.6 tok/s |
| 3 | 25 min 18 s | 52.7 tok/s |
| Total across reported segments | 35 min 43 s | Not aggregated |

- Session setup, any compactions, and configuration changes were not confirmed for Stage 04. A fresh session had been recommended.
- Decode-only time, token counts, and prefill measurements were not supplied. Segment durations and reported rates are recorded as supplied.

### Delivery notes

- Release commit `2b4078e`. The campaign has three ordered missions, a road closure that affects walking and driving, two terminal choices with distinct epilogues, and a full story reset.
- `npm run build` produced `dist/`. `scripts/check.mjs` passed 56/56 browser checks. `scripts/campaign-check.mjs` passed 32/32 checks, including mission gating, closure activation, both endings, and restart after each ending.
- Campaign tests used position hooks. The full garage → market → shopkeeper → terminal route with normal controls remains a manual playthrough, including the alternative market lane. Pointer lock and mouse-look, driving feel, and exit placement on both sides of the car also remain manual checks.
- A live GitHub Pages deployment was not reported.

## Benchmark summary

| Stage | Reported duration | Reported decode throughput | Commit | Automated checks reported |
| --- | --- | --- | --- | --- |
| 01 — Walking | 7 min 18 s | 101.5 tok/s | `6e183ec` | 11/11 |
| 02 — Driving | 13 min 05 s | 65.6 tok/s | `280996f` | 25/25 |
| 03 — First delivery | 46 min 00 s | 35.3 / 43.8 tok/s | `f1400b6` | 56/56 |
| 04 — Campaign | 35 min 43 s | 46.2 / 43.6 / 52.7 tok/s | `2b4078e` | 56/56 browser and 32/32 campaign |
| Total reported time | 1 h 42 min 06 s | Not aggregated | | |

The total sums the durations reported for the four stages. It excludes time
between prompts and is not a measurement of decode-only time. Each prompt
covered different work, so the timings do not isolate the effects of session
history or compaction.

