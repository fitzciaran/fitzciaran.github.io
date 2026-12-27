import assert from "node:assert/strict";
import test from "node:test";
import { cups } from "./arcade.mjs";
import { tournamentPanel } from "./tournament.mjs";

const names = ["Nova", "Ember", "Moss", "Violet", "Pip", "Sable"];
const pilots = names.map((_, i) => i);
const finish = winner => [winner, ...pilots.filter(p => p !== winner)];

function check(frame, player) {
  assert.equal(frame.speaker, player);
  assert.ok(names[frame.rival] && frame.rival !== player);
  for (const text of [frame.caption, frame.line, frame.reply]) {
    assert.ok(text && !text.includes("undefined") && text.length <= 135, text);
  }
}

test("every cup opens on a different conversation for each selected pilot", () => {
  const openings = new Set();
  for (const { id } of cups) {
    for (const player of pilots) {
      const frame = tournamentPanel(id, 0, player, undefined, undefined, names);
      check(frame, player);
      openings.add(frame.line);
    }
  }
  assert.equal(openings.size, cups.length * pilots.length);
});

test("between races, pilot and winner each affect the exchange, including a streak", () => {
  const lines = new Set();
  for (const player of pilots) {
    for (const winner of pilots) {
      for (let race = 1; race <= 3; race++) {
        const frame = tournamentPanel("beacon", race, player, finish(winner), undefined, names);
        check(frame, player);
        if (winner !== player) assert.equal(frame.rival, winner);
        assert.ok(frame.caption.includes(names[winner]));
        lines.add(frame.line);
      }
    }
  }
  assert.equal(lines.size, 3 * pilots.length ** 2);
});

test("the final call distinguishes winning the race, winning the cup, both and neither", () => {
  for (const player of pilots) {
    for (const champion of pilots) {
      const calls = new Set();
      for (const winner of pilots) {
        const frame = tournamentPanel("aurora", 4, player, finish(winner), champion, names);
        check(frame, player);
        assert.ok(frame.caption.includes(names[winner]));
        if (winner !== player) assert.equal(frame.rival, winner);
        else if (champion !== player) assert.equal(frame.rival, champion);
        calls.add(frame.line + frame.reply);
      }
      assert.equal(calls.size, pilots.length);
    }
    const other = (player + 1) % pilots.length;
    const outcomes = [player, other].flatMap(champion => [player, other].map(winner =>
      tournamentPanel("beacon", 4, player, finish(winner), champion, names).line));
    assert.equal(new Set(outcomes).size, 4);
  }
});
