import assert from "node:assert/strict";
import test from "node:test";
import { movingBackwards } from "./checkpoints.mjs";
import { createRacer } from "./circuit.mjs";
import { lostStretch } from "./ghost.mjs";
import { splitComparison } from "./timing.mjs";
import { tracks } from "./tracks.mjs";

const lap = { duration: 12, sectors: [4, 3, 5] };
const times = Array.from({ length: 37 }, (_, i) => 800 + i * 1000);

test("sector feedback excludes launch and uses the matching ghost interval", () => {
  const player = { lastSector: { lap: 1, sector: 1, duration: 3.5 }, lapTimes: [] };
  assert.deepEqual(splitComparison(player, null, times),
    { lapEnd: false, duration: 3.5, bestDelta: null, ghostDelta: -.5 });
  player.lastSector = { lap: 2, sector: 2, duration: 4 };
  player.lapTimes.push(lap);
  const slower = times.map((time, i) => i >= 20 ? time + 500 : time);
  assert.deepEqual(splitComparison(player, null, slower),
    { lapEnd: false, duration: 4, bestDelta: 1, ghostDelta: -.5 });
  assert.equal(splitComparison(player, null, []).ghostDelta, null);
});

test("lap feedback compares whole laps and excludes the new lap from the reference", () => {
  const player = { lastSector: { lap: 2, sector: 3, duration: 3 },
    lapTimes: [lap, { duration: 10, sectors: [3, 4, 3] }] };
  assert.deepEqual(splitComparison(player, null, times),
    { lapEnd: true, duration: 10, bestDelta: -2, ghostDelta: -2 });
  assert.equal(splitComparison(player, { duration: 9 }, times).bestDelta, 1);
});

test("the highlighted loss ends at the reported gate on every lap", () => {
  for (const track of tracks) {
    assert.equal(lostStretch(track, 0), null);
    for (let index = 1; index <= track.gates.length * 3; index++) {
      const points = lostStretch(track, index);
      for (const [point, gate] of [[points[0], index - 1], [points.at(-1), index]]) {
        const expected = track.gates[gate % track.gates.length];
        assert.ok(Math.hypot(point.x - expected.x, point.y - expected.y) < .001);
      }
    }
  }
});

test("wrong way uses travel along the local bend and ignores lateral slides and resets", () => {
  for (const track of tracks) {
    const racer = createRacer(0, 0, track);
    const progress = track.length * 1.45;
    racer.gateProbe = { progress };
    const { angle } = track.pointAt(progress);
    const moving = (direction, speed) => movingBackwards({
      ...racer, vx: Math.cos(direction) * speed, vy: Math.sin(direction) * speed,
    }, track);
    assert.equal(moving(angle, 440), false);
    assert.equal(moving(angle + Math.PI / 2, 320), false);
    assert.equal(moving(angle, -15), false);
    assert.equal(moving(angle, -190), true);
    racer.recoveryUntil = 1;
    assert.equal(moving(angle, -190), false);
  }
});
