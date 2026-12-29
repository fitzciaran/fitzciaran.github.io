import test from "node:test";
import assert from "node:assert/strict";
import { allTracks } from "./tracks.mjs";
import { currents } from "./currents.mjs";

// Record geometry without requiring a GPU. The landscape must animate even
// at a stationary camera, and seeking back to a frozen clock must reproduce it.
test("every circuit has distinct, clock-driven background motion", async t => {
  const gradient = { addColorStop() {} };
  const brush = { createRadialGradient: () => gradient, fillRect() {} };
  const original = { Image: globalThis.Image, document: globalThis.document };
  globalThis.Image = class { async decode() {} };
  globalThis.document = { createElement: () => ({ getContext: () => brush }) };
  t.after(() => {
    for (const [key,value] of Object.entries(original)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  });

  function sample(id, time) {
    const commands = [];
    let depth = 0;
    const ctx = {
      getTransform: () => ({ a: 1 }),
      createLinearGradient: () => gradient,
      save() { depth++; },
      restore() { assert.ok(depth-- > 0); },
    };
    for (const method of ["moveTo","lineTo","arc","translate","rotate","scale","fillRect","drawImage"]) {
      ctx[method] = (...args) => {
        if (method === "drawImage") args.shift();
        assert.ok(args.every(Number.isFinite), id);
        commands.push([method,...args]);
      };
    }
    for (const method of ["stroke","fill","beginPath","setLineDash"]) ctx[method] = () => {};
    currents(ctx,id,-150,317,930,620,time);
    assert.equal(depth,0,id);
    return JSON.stringify(commands);
  }

  for (const {id} of allTracks) sample(id,0);
  await Promise.resolve();
  const scenes = new Set();
  for (const {id} of allTracks) {
    const frozen = sample(id,0);
    assert.notEqual(sample(id,1.3),frozen,id);
    assert.equal(sample(id,0),frozen,id);
    assert.ok(!scenes.has(frozen),id);
    scenes.add(frozen);
  }
});
