# Slipstream

Slipstream is a top-down canvas racer based on the original space arena prototype. Three-lap time trials and private races for up to six pilots are available on Faraday Loop, Kepler Bend, and Periapsis Weave.

## Run locally

```sh
npm ci
npm start
```

Open [http://127.0.0.1:8000/](http://127.0.0.1:8000/). The racing client runs directly in the browser with no build step. Open a second tab to test a room. Host in one tab, open the invite link in the other, and start from the host tab.

The server binds to loopback by default. Set `HOST=0.0.0.0` to make it reachable from other devices through the host machine's LAN address, and set `PORT` to override 8000. Room members must use the same server. Choose the circuit before hosting so everyone in the room shares the same layout. On static hosting, Time Trial works and room play requires the WebSocket server.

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

| Action | Keyboard | Touch |
| --- | --- | --- |
| Thrust | W or ↑ | Drag on the track |
| Steer | A/D or ←/→ | Change drag direction |
| Brake | S or ↓ | Hold Brake |
| Boost | Hold Space | Hold Boost |
| Drop a hazard in multiplayer | X | Tap Hazard |
| Restart a time trial | R | Restart |
| Return to the last checkpoint | C, or R in multiplayer | Reset |
| Pause a time trial | Esc | Pause |
| Exit the race | Exit to menu in time trials, Esc or Exit in multiplayer | Exit to menu or Exit |

Each pilot's ship has its own acceleration, top speed, boosted speed, and weight. Heavier ships take less recoil and energy damage from contact with a rival.

Energy starts half full in every mode. Boost and impacts spend the same meter. Passive recharge also works from 0%. It resumes after a short delay from boosting or a heavy hit. Cyan strips refill energy faster while the ship is moving. Checkpoint resets carry your current energy and recharge delays. A damaging hit while already empty ends your race. Release boost to re-arm it after the meter runs out.

**Circuit Tour** puts the next outstanding medal in front of you, starting with Bronze across all six circuits before Silver and Gold. Open the **Medal board** to see your PBs and all 18 targets. Select any time to race that ghost. Any solo circuit result counts toward Tour progress.

- **Faraday Loop** uses lime chevrons for the speed pads and solid cyan strips for recharge. The pads are on the straights and the recharge strips are on separate bends. Pads can push Nova up to 715 u/s without spending energy.
- **Kepler Bend** gives you a choice at the end of the main straight. Follow the lime pad on the right and jump, or take the grounded recharge line on the left. Bumpers guard the infield.
- **Periapsis Weave** brings polarity to one side of the track. Match the lane with Q or Switch, or stay clear of it.
- **Ion Causeway** is a wide, fast triangle. Follow the pad chain for pace or recharge on the outside line.
- **Cinder Switchback** trades high-speed straights for a tight infield hairpin and offset bumpers.
- **Umbra Docks** splits the opening straight into a diagonal ramp and a grounded recharge lane, then brings back amber polarity on the return.

The amber diamonds in multiplayer are pickups. Flying over one arms a trail hazard, which you can deploy with X or the Hazard button. A trail hit sends a ship with energy back to its last checkpoint. Timing gates extend past the shoulder so a forward crossing counts during a wall bounce. A discontinuous jump over the course interrupts progress until you return or reset.

Quick restart keeps the same circuit and pilot and starts a fresh run after a one-second countdown. Race time starts at GO. Lap and sector clocks start at the start line. The HUD compares each completed sector with the matching sector of your fastest reference lap, and time trials also show the cumulative split against gold pace. Completed solo laps and races set separate personal records for each circuit in the current browser. Your earlier Faraday Loop records carry over. The fastest saved lap also supplies the reference for live sector comparisons.

Race now puts Nova on Faraday Loop. In Auto, time trials show the closest medal ghost faster than your circuit record, starting with bronze before your first finish. After gold, Auto uses your fastest recorded run when available and shows the gold ghost when that replay is missing. You can also choose any medal ghost, your own recorded ghost, or Off per circuit. The Ghost gap updates at every checkpoint with the cumulative race-time difference. Negative means ahead and positive means behind. After a solo finish, Challenge a friend creates a link with the circuit, pilot, and time to beat. Open it on a reachable copy of the game to race the target. Live invite links require access to the host's running race server.

| Circuit | Gold | Silver | Bronze |
| --- | ---: | ---: | ---: |
| Faraday Loop | 22.6 s | 26 s | 30 s |
| Kepler Bend | 32.9 s | 36 s | 40 s |
| Periapsis Weave | 25.3 s | 29.5 s | 36 s |
| Ion Causeway | 24.3 s | 26.5 s | 30 s |
| Cinder Switchback | 36.3 s | 38 s | 41.5 s |
| Umbra Docks | 23.8 s | 27 s | 30 s |

The original game is available at [Classic Arena](classic.html). Use `npm run build` to rebuild its tracked Webpack bundle. It retains the original external PeerJS and Firebase dependencies.

Music and sound effects are synthesized in the browser. Open Settings from the menu or race HUD to set their volumes independently.

## Code layout

- `race/tracks.mjs` defines the courses and builds each circuit's geometry, gates, and pickups.
- `race/circuit.mjs` applies the same handling, boost, and hazard rules on each course.
- `race/records.mjs` reads and writes local time-trial records per circuit.
- `race/medal-ghosts.mjs` chooses the time trial replay. After changing tracks or handling, run `node scripts/generate-medal-ghosts.mjs` to rebuild the medal replays.
- `race/session.mjs` owns solo timing and shared race standings.
- `race/network-race.mjs` predicts local controls, replays inputs after server corrections, and interpolates remote ships.
- `race/authoritative.mjs` advances multiplayer races using the shared handling, checkpoint, and hazard rules. `race/netcode.mjs` shares the tick rate and input format.
- `race/camera.mjs` owns the race framing, zoom, and forward lead. `race/render.mjs` draws the world and minimap.
- `race/hud.mjs` presents lap times, race status, and results as HTML. `race/portraits.mjs` draws the pilot art and cockpit reactions.
- `race/controls.mjs` translates keyboard and touch input for the fixed-step simulation.
- `race/app.mjs` wires up input, frame scheduling, menus, and room events. `race/room.mjs` handles the browser connection.
- `serve.mjs` serves the site, manages private rooms and synchronized starts, and carries inputs and snapshots over WebSocket.

## Multiplayer timing

The server is authoritative for ship state, weighted collisions, hazards, checkpoints, knockouts, and finish times. It runs at 60 ticks per second with a six-tick input buffer and normally sends snapshots 20 times per second. The local client applies controls immediately, then rolls back to each confirmed server tick and replays its pending inputs. Other ships are interpolated from buffered snapshots.

Inputs that miss the server tick are discarded. During a short gap the server repeats continuous controls, then releases them. Hazard and reset presses are used only on their original tick. A disconnected client can finish locally in practice mode.

Run `npm test` for simulation, replay, delayed delivery, and room protocol checks.
