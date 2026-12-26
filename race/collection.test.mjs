import test from "node:test";
import assert from "node:assert/strict";
import { createCollection } from "./collection.mjs";

test("discoveries survive reopening, preserve old saves and do not overwrite other pilots", () => {
  const data = new Map([["slipstream-pilot", "2"], ["slipstream-ending-apex-0", "bad"]]);
  const open = () => createCollection((k,v) => v === undefined ? data.get(k) : data.set(k,v));
  const a = open(), b = open();
  assert.equal(a.seen("apex", 0), false);
  assert.ok(a.unlock("apex", 1));
  assert.ok(b.unlock("apex", 2));
  assert.equal(b.unlock("apex", 1), false);
  assert.ok(open().seen("apex", 1) && open().seen("apex", 2));
  assert.equal(open().seen("beacon", 1), false);
  assert.equal(data.get("slipstream-pilot"), "2");
});

test("discovery works for the current session when persistence is unavailable", () => {
  const book = createCollection(() => undefined);
  book.unlock("paradox", 3);
  assert.ok(book.seen("paradox", 3));
});
