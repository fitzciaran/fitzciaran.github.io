# Slipstream

Slipstream is a top-down canvas racer based on the original space arena prototype. Choose one of six pilots, race five CPU rivals in Arcade, chase ghosts in three-lap time trials or host a private race for up to six pilots. The four original cups contain 16 circuits. Two unlockable cups bring the total to 24.

## Run locally

```sh
npm ci
npm start
```

Open [http://127.0.0.1:8000/](http://127.0.0.1:8000/). The racing client runs directly in the browser with no build step. Open a second tab to test a room. Host in one tab, open the invite link in the other, and start from the host tab.

The server binds to loopback by default. Set `HOST=0.0.0.0` to make it reachable from other devices through the host machine's LAN address, and set `PORT` to override 8000. Room members must use the same server. Choose the circuit before hosting so everyone in the room shares the same layout. On static hosting, Arcade and Time Trial work and room play requires the WebSocket server.

## Arcade

Select **Arcade** to enter a four-race cup or a single race on any unlocked circuit. Choose your pilot and pace. Rookie allows unlimited recoveries. On Sport and Expert, hitting something with an empty energy bar can knock you out.

In both **Original** and **After Dark**, each cup opens with your pilot talking to a friend or rival about the Grand Tournament. After each race, the winner joins your pilot on the radio. If you win, someone close to you calls instead. Winning the last race and taking the cup can lead to different conversations. Choose **Skip to race** to jump straight to the grid.

| Cup | Race 1 | Race 2 | Race 3 | Race 4 |
| --- | --- | --- | --- | --- |
| Beacon Cup | Faraday Loop | Ion Causeway | Kepler Bend | Eclipse Crown |
| Horizon Cup | Solar Speedway | Tidal Quay | Halo Run | Umbra Docks |
| Apex Cup | Vector Park | Periapsis Weave | Cinder Switchback | Rift Ridge |
| Paradox Cup | Lunar Mint | Echo Basin | Zero Hour | Gate Nine |
| Relay Cup | Copper Spine | Gantry Row | Breaker Span | Masthead Summit |
| Aurora Cup | Vulpine Orbit | Mirror Floe | Split Second | Lantern Gate |

Finishers earn 9, 6, 4, 2, 1 or 0 points in race order. Knocked-out pilots score zero. Retry with R or continue to bank the result and see the next comic. Ties go to the better finish in the last race. Leaving the cup ends the session. Arcade results stay separate from time trials, ghosts and leaderboards.

**Relay Cup** unlocks after you finish any original cup. Deliver the battery through a storm. Everyone starts each round fully charged and trail pickups are disabled. Keep left on the broken crossings to recharge or take the right ramp for a faster landing.

**Aurora Cup** unlocks after you finish three different original cups. Follow the fox across the ice and past the fractured clock. Lantern Gate awards double points. Save enough boost for the opening jump and watch for the switch from cyan to amber.

Rival victories count towards unlocks. Open **Gallery** to replay the champion’s ending for each cup. There are 36 endings to collect. Unlocked circuits also appear in single races, time trials, standings and the idle demo. Each player joining a room or opening a challenge link needs the circuit unlocked in their browser. The special cup rules apply only during the cup.

## Online leaderboards

Use Node 22.8 or newer with built-in SQLite. The game and API run together with `npm start`. Choose **Online leaderboards** to browse the overall or individual boards. Select a circuit entry to race its ghost, or pick an overall player and then a circuit. Each board shows 25 players per page. Equal millisecond times share a rank.

Choose a unique public callsign to opt in before a race or publish from the finish screen. This enables automatic sharing for future solo circuit finishes up to 180 seconds. Stop sharing in the same panel to keep future races local. Clearing site data loses the browser's pilot key. Existing public records remain visible.

The server replays the submitted controls, calculates the finish time and stores the fastest run and its ghost together. This checks physics and gate order but cannot rule out automated driving. Older local records lack the inputs needed for verification. Overall time sums each pilot's best published milliseconds once all 16 original circuits are complete. Bonus circuits have their own boards and do not change that total.

### Hosting

Run one Node service with a persistent writable volume, HTTPS and WebSocket support. Use `HOST=0.0.0.0`, the provider's `PORT` and `LEADERBOARD_DB=/data/records.sqlite` with the volume mounted at `/data`. The development default is `.slipstream/records.sqlite`. Keep the database directory across deployments. Test with `GET /api/board?track=overall`.

For GitHub Pages, host the Node service separately. Set its `GAME_ORIGIN=https://fitzciaran.github.io` and put the service's HTTPS origin in the `leaderboard-origin` meta tag in `index.html`. Leave the tag empty when using the Node service for both. The API accepts up to 40 writes per minute per connecting IP. Reverse proxies sharing an IP also share this limit.

## Missions

Open **Mission board** for four point-to-point Flight missions and the separate **Ghost Key** puzzle. Missions use the pilot selected in the garage and keep their own medals, best times, attempts, and fewest resets in this browser.

- **First Jump** teaches a straight launch. Save boost for the marked ramp. A slow launch still leaves the ramp, then falls short and resets. Steering resumes on a successful landing.
- **Bumper Lane** rewards planning a clean line through obstacles that bounce the ship.
- **Cross Current** introduces polarity. Press Q or tap Switch to match cyan + and amber − sections. A mismatch caps speed.
- **Relay** combines a jump, polarity changes, and bumpers.
- **Ghost Key** lets you phase through a shutter with E or the Phase button. Phase is temporary and has a cooldown. You can steer through the upper gap in the second shutter.

**Speedrun Flight set** runs the four Flight missions in order. The total adds each mission clock, including failed attempts and quick retries. Countdowns, menus, and result screens are outside that total. The board saves your best full set separately from individual mission times.

**Drag Test** is a straight sprint on the Mission Board with its own ghosts, PB, and medal targets. Bronze is 7.50 s, Silver is 6.65 s, and Gold is 5.95 s. With Nova, thrust caps at 460 u/s, thrust plus boost at 550 u/s, and boost alone at 660 u/s. Engine throttle takes a few frames to build and fade. Pressing the accelerator above normal top speed applies engine braking immediately. Release it to carry momentum. Results include 0–400 u/s time and peak speed.

## Controls

Open **Controls** from the title screen or **Settings**. Choose **Keyboard** or **Gamepad**, then select one input to replace it or **+** to add an alternate. **Assign all** walks through the primary inputs. Skip actions you want to keep, finish early to save a partial layout, or cancel to discard the whole sequence. Each device's layout is saved in this browser.

Choose **Start test** to check combinations without moving through menus. The display highlights every held input. Press Esc or Start to stop testing. **Restore defaults** resets the selected device to the layout below.

| Action | Keyboard | Standard gamepad | Touch |
| --- | --- | --- | --- |
| Thrust | W or ↑ | RT or D-pad ↑ | Drag from the centre of the steering ring |
| Steer | A/D or ←/→ | Left stick or D-pad ←/→ | Change drag direction or centre to coast |
| Brake | S or ↓ | LT or D-pad ↓ | Hold Brake |
| Boost | Hold Space | Hold A | Hold Boost |
| Switch polarity | Q | LB | Tap Switch |
| Phase | E | RB | Tap Phase |
| Drop a hazard in Arcade or multiplayer | X | X | Tap Hazard |
| Restart a solo race | R | View | Restart |
| Return to the last checkpoint | C, or R in multiplayer | Y, or View in multiplayer | Reset |
| Pause a solo race | Esc | Start | Pause |
| Exit the race | Exit to menu in solo races, Esc or Exit in multiplayer | Exit to menu in solo races | Exit to menu or Exit |

Open **How to boost** in the garage or Controls for a quick comparison of your pilot’s three speed limits. Hold Boost and release the accelerator to reach the highest limit. On touch, keep holding Boost and lift or centre your steering finger. **Try Drag Test** opens the practice sprint.

Menu controls stay fixed. Navigate with the arrow keys, WASD, D-pad or left stick. Use left/right to adjust lists and sliders. Tab and Shift+Tab or the shoulder buttons cycle through controls. Enter, Space or A selects. Esc or B goes back. Press A in a text field for an on-screen keyboard. Start pauses or resumes a pausable race.

On the title screen, choose **Settings → Start demo** to watch the exhibition immediately. Press a key or controller button, or tap the screen to return.

The title menu supports touch and fullscreen where available. In **Garage**, hover over a pilot or use the left and right arrows to preview their animation and musical part. Click, tap or press Enter to select. Nova brings brass, Ember a vibrato lead, Moss percussion and Violet glass mallets. Reduced motion keeps the poses still.

Each pilot has a distinctive selection sound and on-screen quips for selection, records, retries and knockouts. Short electronic pilot calls vary on boosts, scrapes, crashes and celebrations. Courses share four race themes, each with a final-lap melody. Along the shores of Tidal Quay and Echo Basin, the music softens and echoes while race cues stay clear. Results return to a quieter version of the original theme.

Each pilot's ship has its own acceleration, top speed, boosted speed, and weight. Heavier ships take less recoil and energy damage from contact with a rival.

Energy starts half full except in Relay Cup. Boost and impacts spend the same meter. Passive recharge also works from 0%. It resumes after a short delay from boosting or a heavy hit. Cyan strips refill energy faster while the ship is moving. Checkpoint resets carry your current energy and recharge delays. A damaging hit while already empty ends your race. Release boost to re-arm it after the meter runs out.

## Circuit Tour and standings

Choose **Time trial** to review your saved circuit and pilot. Select either panel to change it. Filter tracks by cup and follow the yellow arrow to see the starting direction. Choose a ghost from the menu or select a medal time to race that ghost, then press **Start race**. Press Enter twice from the title screen to race with your current choices. The pale arrows show the bronze route until your first finish on that circuit. In Settings, change **Time trial racing line** to Always or Off. Press R to retry with a short countdown.

**Circuit Tour** takes you through unplayed circuits first. Any solo finish counts, even outside the medal times. Once you've finished all 16 original circuits, the tour targets remaining bronze, silver and gold medals in order. Open the **Medal board** to race any of the 48 tour targets.

**Standings** compares your saved times with 24 built-in rivals. Overall rank unlocks after all 16 original circuits and uses the sum of your best displayed times, down to the millisecond. Ties favour you. Results and ghosts are local to this browser. Multiplayer and missions are separate.

At the finish, press Enter to race again or Esc to exit. Open **Race analysis** (V) for lap and sector times, the biggest loss against your ghost, rankings and sharing. Esc returns from analysis to the finish screen.

Choose a circuit in Standings to race a rival, or use the shortcut in Race analysis to chase the next place. Rival ghosts follow medal replays adjusted to their target times. Three rivals are faster than gold. The overall board suggests a circuit where the next rival has the biggest advantage.

- **Faraday Loop** uses lime chevrons for the speed pads and solid cyan strips for recharge. The pads are on the straights and the recharge strips are on separate bends. Pads can push Nova up to 715 u/s without spending energy.
- **Kepler Bend** gives you a choice at the end of the main straight. Land the jump on the right for a free speed burst. The cyan bridge on the left slows you down and suspends boost while you recharge. Bumpers guard the infield.
- **Periapsis Weave** brings polarity to one side of the track. Match the lane with Q or Switch, or stay clear of it.
- **Ion Causeway** is a wide, fast triangle. Follow the pad chain for pace or recharge on the outside line.
- **Cinder Switchback** trades high-speed straights for a tight infield hairpin and offset bumpers.
- **Umbra Docks** splits the opening straight into a diagonal ramp and a grounded recharge lane, then brings back amber polarity on the return.
- **Halo Run** opens with two speed pads on a long straight. Carry the extra speed into the sweeping bank or take the outside recharge line.
- **Eclipse Crown** combines a ramp and a safe recharge lane with offset bumpers and two peaks. Watch the polarity readout for amber, then cyan.

Double chevrons mark jumps on the minimap. As you approach a ramp, a dashed line predicts the crossing at your current velocity. A check at the far edge means you can clear it. A cross shows a short jump. Boost before takeoff and straighten up if the landing is too wide. Steering, speed pads and contact can change the forecast until you leave the ramp.

The amber diamonds in Arcade (outside Relay Cup) and multiplayer are pickups. Flying over one arms a trail hazard, which you can deploy with X or the Hazard button. A trail hit sends a ship with energy back to its last checkpoint. Timing gates extend past the shoulder so a forward crossing counts during a wall bounce. A discontinuous jump over the course interrupts progress until you return or reset.

Quick restart keeps the same circuit and pilot and starts a fresh run after a one-second countdown. Race time starts at GO. Lap and sector clocks start at the start line. The bar under the HUD tracks your lap in three sectors. Brief splits compare each completed sector or full lap with your fastest reference lap and the selected ghost. The minimap marks the next stretch of track and shows the ghost as a blue ring. Completed solo laps and races set separate personal records for each circuit in the current browser. Your earlier Faraday Loop records carry over. The fastest saved lap also supplies the reference for live sector comparisons.

**Time trial** uses the selected circuit and pilot. Use the arrows to browse or select the circuit title to open the list. Solo races pause when the tab is hidden or settings open. Results highlight your best sectors and show what they would add up to on one lap.

In Auto, time trials show the closest medal ghost faster than your circuit record, starting with bronze before your first finish. After gold, Auto uses your fastest recorded run when available and shows the gold ghost when that replay is missing. You can also choose any medal ghost, your own recorded ghost, or Off per circuit. The Ghost gap updates at every checkpoint with the cumulative race-time difference. Negative means ahead and positive means behind. The results map highlights the stretch where you lost the most time against the ghost. Race again also compares your finish with the previous completed attempt. After a solo finish, Challenge a friend creates a link with the circuit, pilot, and time to beat. Open it on a reachable copy of the game to race the target. Live invite links require access to the host's running race server.

| Circuit | Gold | Silver | Bronze |
| --- | ---: | ---: | ---: |
| Faraday Loop | 22.6 s | 26 s | 30 s |
| Kepler Bend | 32.9 s | 36 s | 40 s |
| Periapsis Weave | 25.3 s | 29.5 s | 36 s |
| Ion Causeway | 24.3 s | 26.5 s | 30 s |
| Cinder Switchback | 36.3 s | 38 s | 41.5 s |
| Umbra Docks | 23.8 s | 27 s | 30 s |
| Halo Run | 33 s | 36.5 s | 40.5 s |
| Eclipse Crown | 32.5 s | 37.5 s | 45 s |
| Solar Speedway | 24.9 s | 27 s | 31 s |
| Tidal Quay | 28.8 s | 33 s | 38 s |
| Vector Park | 30.4 s | 35 s | 42 s |
| Rift Ridge | 35 s | 42.5 s | 49 s |
| Lunar Mint | 24.7 s | 26.5 s | 31 s |
| Echo Basin | 29 s | 32 s | 35 s |
| Gate Nine | 32.5 s | 41 s | 48 s |
| Zero Hour | 29.2 s | 35 s | 45 s |
| Copper Spine | 26.6 s | 28.5 s | 32 s |
| Gantry Row | 33 s | 38 s | 46 s |
| Breaker Span | 32 s | 38.5 s | 44 s |
| Masthead Summit | 32.4 s | 41 s | 49 s |
| Vulpine Orbit | 29.4 s | 36.5 s | 42 s |
| Mirror Floe | 35.6 s | 45 s | 50 s |
| Split Second | 34 s | 40 s | 45 s |
| Lantern Gate | 41 s | 48 s | 56 s |

The original game is available at [Classic Arena](classic.html). Use `npm run build` to rebuild its tracked Webpack bundle. It retains the original external PeerJS and Firebase dependencies.

Music and sound effects are synthesized in the browser. Open Settings from the menu or race HUD to set their volumes independently.

## Code layout

- `race/tracks.mjs` loads the extra layouts from `race/bonus-tracks.mjs` and builds each circuit's geometry, gates, and pickups.
- `race/circuit.mjs` applies the same handling, boost, and hazard rules on each course.
- `race/records.mjs` reads and writes local time-trial records per circuit.
- `race/medal-ghosts.mjs` chooses the time trial replay. After changing tracks or handling, run `node scripts/generate-medal-ghosts.mjs` to rebuild the medal replays.
- `race/session.mjs` owns solo timing and shared race standings.
- `race/network-race.mjs` predicts local controls, replays inputs after server corrections, and interpolates remote ships.
- `race/authoritative.mjs` advances multiplayer races using the shared handling, checkpoint, and hazard rules. `race/netcode.mjs` shares the tick rate and input format.
- `race/camera.mjs` owns the race framing, zoom, and forward lead. `race/render.mjs` draws the world and minimap.
- `race/hud.mjs` presents lap times, race status, and results as HTML. `race/portraits.mjs` draws the pilot art and cockpit reactions.
- `race/controls.mjs` translates keyboard, gamepad and touch input for the fixed-step simulation. `race/bindings.mjs` stores the mappings and `race/control-editor.mjs` handles remapping and testing.
- `race/app.mjs` wires up input, frame scheduling, menus, and room events. `race/room.mjs` handles the browser connection.
- `serve.mjs` serves the site, manages private rooms and synchronized starts, and carries inputs and snapshots over WebSocket.

## Multiplayer timing

The server is authoritative for ship state, weighted collisions, hazards, checkpoints, knockouts, and finish times. It runs at 60 ticks per second with a six-tick input buffer and normally sends snapshots 20 times per second. The local client applies controls immediately, then rolls back to each confirmed server tick and replays its pending inputs. Other ships are interpolated from buffered snapshots.

Inputs that miss the server tick are discarded. During a short gap the server repeats continuous controls, then releases them. Hazard and reset presses are used only on their original tick. A disconnected client can finish locally in practice mode.

Run `npm test` for simulation, replay, delayed delivery, and room protocol checks.
