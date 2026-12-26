import test from "node:test";
import assert from "node:assert/strict";
import { cups } from "./arcade.mjs";
import { rivalReply, stories } from "./stories.mjs";

for (const cup of cups) {
  test(cup.name + " rivals react to both finishing orders", () => {
    for (const [round] of cup.courses.entries()) {
      const [, speaker] = stories[cup.id][round];
      const [rival, first] = rivalReply(cup.id, round, [0, 1, 2, 3]);
      const [, second] = rivalReply(cup.id, round, [3, 2, 1, 0]);
      assert.notEqual(speaker, rival);
      assert.ok(first && second);
      assert.equal(first === second, round === 0);
    }
  });
}
