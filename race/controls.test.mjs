import assert from "node:assert/strict";
import test from "node:test";
import { createControls } from "./controls.mjs";
import { assign, createBindings, padInputs } from "./bindings.mjs";

function setup(t, bindings, restart) {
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
  const controls = createControls(canvas, ...Array.from({ length: 5 }, () => new EventTarget()), bindings, restart);
  controls.enable(true);
  return { steering, canvas, controls };
}

test("a drag shows the steering ring, centring coasts, and cancellation clears it", t => {
  const { steering, canvas, controls } = setup(t);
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

test("occupied bindings swap without leaving another action unbound", () => {
  const { keyboard } = createBindings().layouts;
  assert.equal(assign(keyboard, "boost", 0, "KeyW"), true);
  assert.deepEqual(keyboard.throttle, ["Space", "ArrowUp"]);
  assert.deepEqual(keyboard.boost, ["KeyW"]);
  assert.equal(assign(keyboard, "boost", 1, "KeyA"), false);
  assert.deepEqual(keyboard.left, ["KeyA", "ArrowLeft"]);
  assert.equal(assign(keyboard, "boost", 1, "ArrowUp"), true);
  assert.deepEqual(keyboard.throttle, ["Space"]);
  assert.deepEqual(keyboard.boost, ["KeyW", "ArrowUp"]);
});

test("layouts persist independently and invalid or reserved bindings fall back to defaults", () => {
  const store = new Map();
  const preferences = (key, value) => value === undefined ? store.get(key) : store.set(key, value);
  const bindings = createBindings(preferences);
  const { keyboard, gamepad } = bindings.layouts;
  assign(keyboard, "phase", 0, "KeyP");
  assign(gamepad, "boost", 0, "Pad1");
  bindings.save("keyboard", keyboard);
  bindings.save("gamepad", gamepad);
  assert.deepEqual(createBindings(preferences).layouts, bindings.layouts);
  bindings.save("keyboard");
  assert.equal(createBindings(preferences).key("phase"), "E");
  assert.deepEqual(createBindings(preferences).layouts.gamepad.boost, ["Pad1"]);
  for (const code of ["Escape", "Tab", "KeyW"]) {
    store.set("slipstream-keyboard", JSON.stringify({ ...keyboard, phase: [code] }));
    assert.equal(createBindings(preferences).key("phase"), "E");
  }
  store.set("slipstream-gamepad", "{");
  assert.deepEqual(createBindings(preferences).layouts.gamepad.boost, ["Pad0"]);
});

test("remapped keys drive held and one-shot actions and release on blur", t => {
  const bindings = createBindings();
  let restarts = 0;
  const { controls } = setup(t, bindings, () => restarts++);
  const send = (code, repeat = false) => window.dispatchEvent(Object.assign(new Event("keydown"), { code, repeat }));
  assign(bindings.layouts.keyboard, "throttle", 0, "KeyI");
  assign(bindings.layouts.keyboard, "restart", 0, "KeyX");
  send("KeyW");
  assert.equal(controls.read().throttle, false);
  for (const code of ["KeyI", "ArrowLeft", "Space", "KeyR", "KeyC", "KeyQ", "KeyE", "KeyX"]) send(code);
  assert.deepEqual(controls.read(), { turn: -1, aim: undefined, throttle: true, brake: false, boost: true,
    power: true, reset: true, polarity: true, phase: true });
  send("KeyX", true);
  send("KeyR", true);
  assert.equal(restarts, 1);
  assert.equal(controls.read().power, false);
  assert.equal(controls.read().boost, true);
  window.dispatchEvent(new Event("blur"));
  assert.equal(controls.read().boost, false);
  assert.equal(controls.read().turn, 0);
});

test("gamepad steering has a dead zone and actions fire once per press, including across menus", t => {
  const bindings = createBindings();
  assign(bindings.layouts.gamepad, "power", 0, "Pad1");
  const { controls } = setup(t, bindings);
  const input = padInputs([null, { axes: [-.8, .2], buttons: [{ pressed: true }, { pressed: true }] }]);
  assert.deepEqual(input, new Set(["Pad0", "Pad1", "StickLeft"]));
  controls.updatePad(input);
  const first = controls.read();
  assert.equal(first.power, true);
  assert.equal(first.turn, -1);
  assert.equal(first.boost, true);
  controls.updatePad(input);
  assert.equal(controls.read().power, false);
  controls.enable(false);
  controls.updatePad(input);
  assert.equal(controls.read().boost, false);
  controls.enable(true);
  controls.updatePad(input);
  assert.equal(controls.read().power, false);
  controls.updatePad(padInputs([]));
  assert.equal(controls.read().turn, 0);
  controls.updatePad(input);
  assert.equal(controls.read().power, true);
});
