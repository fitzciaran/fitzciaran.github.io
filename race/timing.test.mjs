import { tracks } from "./tracks.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { createRacer } from "./circuit.mjs";
import { bestTimedLap, goldSplit, medalFor, recordTimingGate } from "./timing.mjs";

test("sector clocks begin at the start line and sum to their completed lap", () => {
  const racer = createRacer();
  assert.equal(racer.sectorStart, null);
  recordTimingGate(racer, 0, 0.8);
  recordTimingGate(racer, 1, 1.8);
  assert.equal(racer.lastSector, null);

  recordTimingGate(racer, 4, 4.2);
  recordTimingGate(racer, 8, 7.5);
  recordTimingGate(racer, 0, 11.2);
  const [lap] = racer.lapTimes;
  assert.equal(racer.laps, 1);
  assert.equal(lap.sectors.length, 3);
  assert.ok(Math.abs(lap.sectors.reduce((total, split) => total + split, 0) - lap.duration) < 1e-9);
  assert.equal(racer.lastSector.lap, 1);
  assert.equal(racer.lastSector.sector, 3);
  assert.equal(racer.sectorStart, 11.2);
  assert.deepEqual(racer.sectorTimes, []);
  assert.equal(bestTimedLap(racer.lapTimes, { duration: 30 }), lap);
});

test("medal targets include exact cutoffs and gold pace reaches the gold target at the finish", () => {
  for (const course of tracks) {
    const [gold, silver, bronze] = course.medalTimes;
    assert.equal(medalFor(gold, course), "Gold");
    assert.equal(medalFor(gold + .001, course), "Silver");
    assert.equal(medalFor(silver, course), "Silver");
    assert.equal(medalFor(silver + .001, course), "Bronze");
    assert.equal(medalFor(bronze, course), "Bronze");
    assert.equal(medalFor(bronze + .001, course), null);
    assert.ok(Math.abs(goldSplit({ lap: 3, sector: 3, elapsed: gold }, course)) < 1e-9);
  }
});
