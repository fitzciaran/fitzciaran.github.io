import { defaultTrack } from "./tracks.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { angleDelta, createRacer, LAP_COUNT, STEP, updateRacer } from "./circuit.mjs";

const { gates, nearestTrack, pickups, pointAt } = defaultTrack;
const coast = { turn: 0, throttle: false, brake: false, power: false, reset: false };

test("a complete circuit with ordered checkpoints produces exactly three laps", () => {
  const player = createRacer();
  const passing = [];
  for (let tick = 1; tick < 60 * 120 && player.finish === null; tick++) {
    const distance = nearestTrack(player.x, player.y).progress;
    const ahead = pointAt(distance + 72);
    const oldGate = player.nextGate;
    const aim = Math.atan2(ahead.y - player.y, ahead.x - player.x);
    const angle = Math.abs(angleDelta(player.angle, aim));
    updateRacer(player, { ...coast, aim, throttle: angle < .65, brake: angle > 1 }, tick * STEP, STEP);
    if (player.nextGate !== oldGate) passing.push(oldGate);
  }
  assert.equal(player.laps, LAP_COUNT);
  assert.ok(player.finish > 20 && player.finish < 55, "the circuit should be short");
  assert.ok(player.bestLap > 5 && player.bestLap < 18);
  assert.equal(passing.length, gates.length * LAP_COUNT + 1);
  assert.ok(passing.every((gate, index) => gate === index % gates.length));
});

test("backwards crossings and out-of-order gates cannot advance the lap", () => {
  const racer = createRacer();
  for (const [gateIndex, direction] of [[0, -1], [1, 1]]) {
    const gate = gates[gateIndex];
    const dx = Math.cos(gate.angle) * direction;
    const dy = Math.sin(gate.angle) * direction;
    Object.assign(racer, {
      x: gate.x - dx, y: gate.y - dy, vx: dx * 300, vy: dy * 300,
      angle: gate.angle + (direction < 0 ? Math.PI : 0),
    });
    updateRacer(racer, coast, 1, STEP);
    assert.equal(racer.crossed, 0);
  }
});

test("pickup creates a temporary trail that can wreck a rival", () => {
  const racer = Object.assign(createRacer(), pickups[0]);
  updateRacer(racer, coast, 1, STEP);
  assert.equal(racer.armed, true);
  for (let tick = 0; tick < 45; tick++) {
    updateRacer(racer, { ...coast, power: tick === 0, throttle: true }, 2 + tick * STEP, STEP);
  }
  assert.equal(racer.armed, false);
  assert.equal(racer.wrecks, 0, "a ship should be clear of its just-deployed trail");
  assert.ok(racer.trail.length > 4);
  const rival = Object.assign(createRacer(), { x: racer.trail[2].x, y: racer.trail[2].y });
  updateRacer(rival, coast, 2.8, STEP, [racer]);
  assert.equal(rival.wrecks, 1);
  assert.equal(rival.crossed, 0);
  assert.ok(rival.recoveryUntil > 2.8);
  updateRacer(racer, coast, 10, STEP);
  assert.equal(racer.trail.length, 0);
});
