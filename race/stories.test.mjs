import test from "node:test";
import assert from "node:assert/strict";
import { cupStandings, cups, scoreRound } from "./arcade.mjs";
import { endings, rivalReply, stories } from "./stories.mjs";

for (const cup of cups) {
  test(cup.name + " rivals react to both finishing orders", () => {
    for (const [round] of cup.courses.entries()) {
      const [, speaker] = stories[cup.id][round];
      const [rival, first] = rivalReply(cup.id, round, [0, 1, 2, 3, 4, 5]);
      const [, second] = rivalReply(cup.id, round, [5, 4, 3, 2, 1, 0]);
      assert.notEqual(speaker, rival);
      assert.ok(first && second);
      assert.equal(first === second, round === 0);
    }
  });
}

test("each champion gets a unique story, consequence and rival response", () => {
  const chapters = new Set(), lines = new Set(), reactions = new Set();
  for (const { id } of cups) {
    assert.equal(endings[id].length, 6);
    for (const [pilot, [chapter, line, rival, reaction]] of endings[id].entries()) {
      assert.ok(chapter && line && reaction);
      assert.ok(rival >= 0 && rival < 6 && rival !== pilot);
      chapters.add(chapter);
      lines.add(line);
      reactions.add(reaction);
    }
  }
  for (const set of [chapters, lines, reactions]) assert.equal(set.size, cups.length * 6);
});

test("cup points beat a last-race win, with finish order breaking ties", () => {
  const finish = [3, 1, 0, 2];
  const order = finish.map(pilot => ({ pilot, eliminatedAt: null }));
  assert.deepEqual(cupStandings(scoreRound([12, 21, 6, 18], order), finish), [3, 1, 0, 2]);
  assert.deepEqual(cupStandings(scoreRound([12, 24, 6, 15], order), finish), [1, 3, 0, 2]);
  assert.deepEqual(finish, [3, 1, 0, 2]);
});
