import assert from "node:assert/strict";
import test from "node:test";
import { baseRaceZoom, createCamera } from "./camera.mjs";
import { STEP, TOP_SPEED } from "./circuit.mjs";
import { createTimeTrial } from "./session.mjs";
import { defaultTrack } from "./tracks.mjs";

test("a time trial holds inputs through the countdown", () => {
  const session = createTimeTrial({ start: 3000, profile: { pilot: 2, name: "Local" } });
  let steps = 0;
  const thrust = () => {
    steps++;
    return { throttle: true, turn: 0 };
  };
  assert.equal(session.advance(1000, STEP, thrust).countdown, "2");
  assert.equal(steps, 0);
  const running = session.advance(3050, .05, thrust);
  assert.equal(running.countdown, "GO");
  assert.equal(steps, 3);
  assert.equal(running.player.name, "Local");
  assert.ok(Math.hypot(running.player.vx, running.player.vy) > 0);
});

test("a time trial ignores trail pickups and hazard input while keeping boost", () => {
  const session = createTimeTrial({ start: 0, profile: { pilot: 0, name: "Local" } });
  const input = () => ({ turn: 0, power: true, boost: true });
  const { player } = session.advance(0, 0, input);
  Object.assign(player, defaultTrack.pickups[0]);
  session.advance(50, .05, input);
  assert.equal(player.armed, false);
  assert.equal(player.pickupReady, 0);
  assert.equal(player.trailUntil, 0);
  assert.equal(player.boosting, true);
  assert.ok(player.energy < .5);
});

test("pausing freezes the countdown, ship, and elapsed race clock until resume", () => {
  const session = createTimeTrial({ start: 3000, profile: { pilot: 0, name: "Local" } });
  let steps = 0;
  const thrust = () => { steps++; return { throttle: true, turn: 0 }; };

  session.pause(1500);
  assert.equal(session.advance(11000, STEP, thrust).countdown, "2");
  assert.equal(steps, 0);
  session.resume(11500);
  const running = session.advance(13100, .1, thrust);
  assert.equal(running.countdown, "GO");
  assert.ok(steps > 0);

  const { x, y } = running.player;
  session.pause(13100);
  const previousSteps = steps;
  const paused = session.advance(27000, .1, thrust);
  assert.equal(paused.elapsed, running.elapsed);
  assert.equal(paused.player.x, x);
  assert.equal(paused.player.y, y);
  assert.equal(steps, previousSteps);

  session.resume(27000);
  const resumed = session.advance(27040, .04, thrust);
  assert.equal(resumed.elapsed, .14);
  assert.notEqual(resumed.player.x, x);
});

test("the racing view stays close at speed while keeping the ship inside the viewport", () => {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const { camera, update, snap } = createCamera();
    update(width, height, 0, STEP);
    const menuZoom = camera.zoom;
    for (const angle of [0, Math.PI / 2]) {
      const racer = { x: 400, y: 500, angle, vx: TOP_SPEED * Math.cos(angle), vy: TOP_SPEED * Math.sin(angle) };
      snap();
      update(width, height, 0, STEP, racer);
      assert.ok(camera.zoom >= baseRaceZoom(width, height) * .89);
      assert.ok(camera.zoom > menuZoom);
      const shipScreenX = camera.screenX + (racer.x - camera.x) * camera.zoom;
      const shipScreenY = camera.screenY + (racer.y - camera.y) * camera.zoom;
      assert.ok(shipScreenX > width * .2 && shipScreenX < width * .8);
      assert.ok(shipScreenY > height * .2 && shipScreenY < height * .8);
      const forwardView = angle === 0 ? (width - shipScreenX) : (height - shipScreenY);
      assert.ok(forwardView / camera.zoom / TOP_SPEED > 1);
    }
  }
});
