import test from "node:test";
import assert from "node:assert/strict";
import { createPadReader, neighbor, padAction } from "./menu-input.mjs";

const rect = (x, y, width = 100, height = 50) => ({ x, y, width, height });

test("navigation prefers the neighboring card over a closer diagonal medal", () => {
  const layout = [rect(0, 0, 340, 240), rect(360, 0, 340, 240),
    rect(0, 260, 220), rect(240, 260, 220), rect(480, 260, 220)];
  assert.equal(neighbor(layout, 1, "left"), 0);
  assert.equal(neighbor(layout, 0, "right"), 1);
  assert.equal(neighbor(layout, 1, "down"), 4);
  assert.equal(neighbor(layout, 4, "up"), 1);
});

test("grid movement follows the rendered columns and wraps at the ends", () => {
  const grid = [rect(0, 0), rect(110, 0), rect(0, 60), rect(110, 60)];
  assert.equal(neighbor(grid, 0, "down"), 2);
  assert.equal(neighbor(grid, 3, "up"), 1);
  assert.equal(neighbor(grid, 3, "right"), 0);
  assert.equal(neighbor(grid, 0, "left"), 3);
  assert.equal(neighbor([grid[0]], 0, "up"), 0);
});

test("standard gamepad buttons take priority over stick movement", () => {
  for (const [index, action] of Object.entries({
    0: "accept", 1: "back", 4: "previous", 5: "next", 9: "start",
    12: "up", 13: "down", 14: "left", 15: "right",
  })) {
    const buttons = [];
    buttons[index] = { pressed: true };
    assert.equal(padAction({ buttons, axes: [-1, 0] }), action);
  }
});

test("left stick uses a dead zone and only moves along its dominant axis", () => {
  const stick = (...axes) => padAction({ buttons: [], axes });
  assert.equal(stick(.3, -.35), undefined);
  assert.equal(stick(.8, -.6), "right");
  assert.equal(stick(-.9, .8), "left");
  assert.equal(stick(0, -.7), "up");
  assert.equal(stick(.1, .9), "down");
  assert.equal(stick(), undefined);
});

test("holding a direction repeats after a delay, holding a command never repeats", () => {
  const read = createPadReader();
  const press = (now, index) => read(now, [null, { axes: [], buttons: { [index]: { pressed: true } } }]);
  assert.equal(press(0, 13), "down");
  assert.equal(press(200, 13), undefined);
  assert.equal(press(400, 13), "down");
  assert.equal(press(450, 13), undefined);
  assert.equal(press(540, 13), "down");
  assert.equal(press(550, 12), "up");
  for (const [index, command] of [[0, "accept"], [1, "back"], [9, "start"]]) {
    assert.equal(press(600, index), command);
    assert.equal(press(2000, index), undefined);
    assert.equal(read(2010, []), undefined);
    assert.equal(press(2020, index), command);
  }
});
