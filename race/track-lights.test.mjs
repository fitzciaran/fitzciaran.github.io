import test from "node:test";
import assert from "node:assert/strict";
import { sampleWake } from "./track-lights.mjs";

const ship = { x: 0, y: 0, vx: 585, vy: 0, angle: 0, boosting: true };

test("wingtip history is bounded at high refresh rates and frozen while paused", () => {
  const samples = [];
  for(let i=0;i<2400;i++) sampleWake(samples, { ...ship, x:i*585/240 }, i/240);
  assert.ok(samples.length > 10 && samples.length <= 24);
  const last = samples.at(-1);
  const paused = samples.slice();
  sampleWake(samples, { ...ship, x:last.x }, last.time);
  assert.deepEqual(samples, paused);
  sampleWake(samples, ship, 0);
  assert.equal(samples.length, 1);
});

test("jumps, resets, knockouts, falls and reduced motion break the wake", () => {
  for (const change of [{ jump:{} }, { recoveryUntil:3 }, { eliminatedAt:1 }, { fall:{} }, null]) {
    const samples = [];
    sampleWake(samples, ship, 1);
    sampleWake(samples, change && { ...ship, ...change }, 1.05);
    assert.deepEqual(samples, []);
  }
  const samples = [];
  sampleWake(samples, ship, 1);
  sampleWake(samples, { ...ship, x:800 }, 1.06);
  assert.equal(samples.length, 1);
});

test("slow driving leaves no wake and speed pads give full intensity", () => {
  const samples=[];
  sampleWake(samples, { ...ship, vx:180 }, 2);
  assert.equal(samples.length,0);
  sampleWake(samples, { ...ship, speedPadAt:2, boosting:false }, 2.1);
  assert.equal(samples[0].power,1);
  assert.ok(samples[0].pad);
});
