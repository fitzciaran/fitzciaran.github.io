import assert from "node:assert/strict";
import test from "node:test";
import { checkCheckpoint, CHECKPOINT_EXTENSION } from "./checkpoints.mjs";
import { createRacer, STEP, updateRacer } from "./circuit.mjs";
import { IDLE_INPUT } from "./netcode.mjs";
import { defaultTrack, getTrack, tracks, TRACK_SHOULDER } from "./tracks.mjs";

const course = {
  length: 1000,
  radius: 80,
  gates: [{ x: 0, y: 0, angle: 0 }, { x: 250, y: 0, angle: 0 }],
  nearestTrack(x, y) { return { progress: (x + 1000) % 1000, distance: Math.abs(y) }; },
};

test("a contact correction between ticks does not erase a forward gate crossing", () => {
  const racer = { crossed: 0, x: -4, y: 40, nextGate: 0, gateProbe: null };
  assert.equal(checkCheckpoint(racer, -9, 40, course.nearestTrack(racer.x, racer.y), course), null);
  // The next physics step starts on the far side because another ship pushed this one.
  racer.x = 12;
  assert.notEqual(checkCheckpoint(racer, 10, 40, course.nearestTrack(racer.x, racer.y), course), null);
});

test("forward travel counts through a scrape even outside the painted checkpoint", () => {
  const shoulder = course.radius + TRACK_SHOULDER + 40;
  const racer = { crossed: 0, x: 7, y: shoulder, nextGate: 0, gateProbe: null };
  assert.notEqual(checkCheckpoint(racer, -4, shoulder, course.nearestTrack(racer.x, racer.y), course), null);
  assert.equal(racer.missedGate, false);
});

test("the swept checkpoint counts before a wall correction moves the ship behind it", () => {
  const wall = course.radius + TRACK_SHOULDER;
  const crossingEdge = wall + CHECKPOINT_EXTENSION - 4;
  const racer = { crossed: 0, x: -3, y: wall, gateProbe: { x: -5, y: wall, progress: -5 } };
  const approach = { progress: -3, distance: crossingEdge };
  assert.equal(checkCheckpoint(racer, -5, wall, approach, course, 5, crossingEdge), .5);
  assert.equal(racer.gateProbe.progress, 0);
  assert.equal(racer.missedGate, false);
});

test("a forward sweep from the wrong course branch cannot claim the extended checkpoint", () => {
  const wall = course.radius + TRACK_SHOULDER;
  const racer = { crossed: 0, x: 5, y: wall, gateProbe: { x: -5, y: wall, progress: -240 } };
  const nearest = { progress: 5, distance: wall + CHECKPOINT_EXTENSION - 4 };
  assert.equal(checkCheckpoint(racer, -5, wall, nearest, course), null);
  assert.equal(racer.missedGate, true);
  assert.equal(racer.gateProbe.progress, -240);
});

test("Kepler's inner shoulder counts the sector gate even when the centerline projection stays on the approach", () => {
  const track = getTrack("kepler");
  const gate = 3;
  const distance = gate * track.length / track.gates.length;
  const before = track.pointAt(distance - 13);
  const after = track.pointAt(distance + 55);
  const dx = Math.cos(before.angle);
  const dy = Math.sin(before.angle);
  const edge = track.radius + TRACK_SHOULDER - 5;
  const racer = Object.assign(createRacer(0, 0, track), {
    x: before.x + dy * edge, y: before.y - dx * edge, angle: before.angle,
    vx: dx * 260 + dy * 140, vy: dy * 260 - dx * 140, crossed: gate, nextGate: gate,
  });
  const aim = Math.atan2(after.y - racer.y, after.x - racer.x);
  updateRacer(racer, { ...IDLE_INPUT, aim, throttle: true }, STEP, STEP, [], track);
  assert.equal(racer.nextGate, gate + 1);
  assert.equal(racer.missedGate, false);
});

test("a hairpin correction keeps progress on the same branch when the closest lane changes", () => {
  const racer = { crossed: 0, x: 10, y: 55, nextGate: 0, gateProbe: { x: -4, y: 56, progress: -4 } };
  const hairpin = { ...course, nearestTrack: () => ({ progress: 10, distance: 104 }) };
  assert.notEqual(checkCheckpoint(racer, -4, 56, { progress: 390, distance: 62 }, hairpin), null);
  assert.equal(racer.gateProbe.progress, 10);
  assert.equal(racer.missedGate, false);
});

test("out-of-course and discontinuous displacement stay uncredited until the route is recovered", () => {
  const racer = { crossed: 0, x: 7, y: 20, nextGate: 0, gateProbe: { x: -4, y: 20, progress: -4 } };
  assert.equal(checkCheckpoint(racer, -4, 20, { progress: 7, distance: 250 }, course), null);
  assert.equal(racer.missedGate, true);
  assert.equal(racer.gateProbe.progress, -4);
  racer.x = 210;
  assert.equal(checkCheckpoint(racer, 208, 20, course.nearestTrack(racer.x, racer.y), course), null);
  assert.equal(racer.gateProbe.progress, -4);
  racer.x = 7;
  assert.notEqual(checkCheckpoint(racer, 6, 20, course.nearestTrack(racer.x, racer.y), course), null);
  assert.equal(racer.missedGate, false);
});

test("a teleport across the checkpoint does not count", () => {
  const racer = { crossed: 0, x: 60, y: 0, nextGate: 0, gateProbe: null };
  assert.equal(checkCheckpoint(racer, -60, 0, course.nearestTrack(racer.x, racer.y), course), null);
});

test("a trail crash just across a gate returns the ship to the checkpoint it reached", () => {
  const gate = defaultTrack.gates[0];
  const dx = Math.cos(gate.angle);
  const dy = Math.sin(gate.angle);
  const racer = Object.assign(createRacer(), {
    x: gate.x - dx, y: gate.y - dy, vx: dx * 250, vy: dy * 250, angle: gate.angle, missedGate: true,
  });
  const rival = { trail: [
    { x: gate.x, y: gate.y, at: .3, until: 4 },
    { x: gate.x + dx * 16, y: gate.y + dy * 16, at: .4, until: 4 },
  ] };
  updateRacer(racer, IDLE_INPUT, 1, STEP, [rival]);
  assert.equal(racer.wrecks, 1);
  assert.equal(racer.crossed, 1);
  assert.equal(racer.nextGate, 1);
  assert.equal(racer.missedGate, false);
  assert.equal(racer.gateProbe, null);
  assert.ok(defaultTrack.nearestTrack(racer.x, racer.y).progress < 50);
});

test("real wall bounces at timing gates preserve forward progress on every circuit", () => {
  for (const course of tracks) {
    const distance = course.length / course.gates.length;
    const start = course.pointAt(distance - 16);
    const dx = Math.cos(start.angle);
    const dy = Math.sin(start.angle);
    const shoulder = course.radius + TRACK_SHOULDER - 5;
    const racer = Object.assign(createRacer(0, 0, course), {
      x: start.x - dy * shoulder, y: start.y + dx * shoulder,
      vx: dx * 230 - dy * 160, vy: dy * 230 + dx * 160,
      angle: start.angle, crossed: 1, nextGate: 1,
    });
    const target = course.pointAt(distance + 65);
    for (let tick = 1; tick < 32 && racer.nextGate === 1; tick++) {
      const aim = Math.atan2(target.y - racer.y, target.x - racer.x);
      updateRacer(racer, { ...IDLE_INPUT, aim, throttle: true }, tick * STEP, STEP, [], course);
      assert.equal(racer.missedGate, false, course.name);
    }
    assert.notEqual(racer.impactAt, null, course.name);
    assert.equal(racer.nextGate, 2, course.name);
  }
});
