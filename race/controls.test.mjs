import assert from "node:assert/strict";
import test from "node:test";
import { createControls } from "./controls.mjs";

test("a drag shows the steering ring, centring coasts, and cancellation clears it", t => {
  const steering = { hidden: true, style: {}, firstElementChild: { style: {} } };
  const canvas = Object.assign(new EventTarget(), {
    ownerDocument: { getElementById: () => steering }, setPointerCapture() {},
  });
  globalThis.window = new EventTarget();
  globalThis.document = new EventTarget();
  t.after(() => {
    delete globalThis.window;
    delete globalThis.document;
  });
  const controls = createControls(canvas, ...Array.from({ length: 5 }, () => new EventTarget()));
  controls.enable(true);
  const drag = (type, x) => canvas.dispatchEvent(Object.assign(new Event(type), {
    pointerType: "touch", pointerId: 1, clientX: x, clientY: 240,
  }));
  drag("pointerdown", 70);
  assert.equal(steering.hidden, false);
  assert.equal(steering.style.left, "70px");
  drag("pointermove", 80);
  assert.equal(controls.read().throttle, false);
  drag("pointermove", 155);
  drag("pointermove", 80);
  assert.equal(controls.read().aim, 0);
  assert.equal(controls.read().throttle, true);
  drag("pointermove", 72);
  assert.equal(controls.read().throttle, false);
  drag("pointermove", 30);
  drag("pointercancel", 30);
  assert.equal(steering.hidden, true);
  assert.equal(controls.read().aim, undefined);
});
