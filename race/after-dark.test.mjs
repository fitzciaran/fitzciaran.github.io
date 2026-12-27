import test from "node:test";
import assert from "node:assert/strict";
import { cups } from "./arcade.mjs";
import { episodes, comicSequence } from "./after-dark.mjs";
import { speechCues } from "./portrait-faces.mjs";
import { pilotStats } from "./pilots.mjs";

const order = pilotStats.map((_, i) => i);

function checkPanel(frame) {
  const { speaker, rival, line, reply, caption, art } = frame;
  assert.ok(order.includes(speaker) && order.includes(rival) && speaker !== rival);
  assert.ok(line && reply && caption);
  assert.ok(art.x >= 0 && art.x <= 100 && art.y >= 0 && art.y <= 100);
}

test("Every cup has an opening, three conversations and a two-part ending with distinct artwork", () => {
  const tiles = new Set();
  for (const { id, courses } of cups) {
    const { title, scenes } = episodes[id];
    assert.ok(title);
    assert.equal(scenes.length, courses.length);
    for (let round = 0; round <= courses.length; round++) {
      const strip = comicSequence(id, round, round ? order : undefined, 0);
      assert.equal(strip.length, round === 0 || round === courses.length ? 2 : 3);
      for (const frame of strip) {
        checkPanel(frame);
        assert.equal(frame.art.sheet === "last-pages", round === courses.length && frame === strip.at(-1));
        const key = JSON.stringify(frame.art);
        assert.ok(!tiles.has(key), "duplicate art for " + id + " " + frame.caption);
        tiles.add(key);
      }
    }
  }
  assert.equal(tiles.size, cups.length * 13);
});

test("The lead exchange reacts to the previous race, then the two pilots continue talking", () => {
  for (const { id, courses } of cups) {
    for (let round = 1; round < courses.length; round++) {
      const { speaker, rival, reply, behind } = episodes[id].scenes[round][0];
      assert.ok(behind && behind !== reply);
      const others = order.filter(i => i !== speaker && i !== rival);
      const a = comicSequence(id, round, [...others, speaker, rival]);
      const b = comicSequence(id, round, [...others, rival, speaker]);
      assert.equal(a[0].reply, behind);
      assert.equal(b[0].reply, reply);
      assert.deepEqual(a.slice(1), b.slice(1));
      assert.deepEqual([a[1].speaker, a[1].rival].sort(), [speaker, rival].sort());
    }
  }
});

test("Each champion has a unique lead-in and payoff, with the reveal reserved for the last panel", () => {
  const titles = new Set(), setups = new Set(), lines = new Set(), reactions = new Set();
  for (const { id, courses } of cups) {
    const { endings } = episodes[id];
    assert.equal(endings.length, order.length);
    for (const pilot of order) {
      const [setup, payoff] = comicSequence(id, courses.length, undefined, pilot);
      checkPanel(setup);
      checkPanel(payoff);
      assert.equal(setup.rival, pilot);
      assert.equal(payoff.speaker, pilot);
      assert.equal(payoff.rival, setup.speaker);
      assert.equal(payoff.caption, endings[pilot].title);
      assert.notEqual(setup.caption, payoff.caption);
      assert.ok(!JSON.stringify(setup).includes(payoff.reply));
      titles.add(payoff.caption);
      setups.add(setup.reply);
      lines.add(payoff.line);
      reactions.add(payoff.reply);
    }
  }
  for (const set of [titles, setups, lines, reactions]) assert.equal(set.size, cups.length * order.length);
});

test("Speech animation starts on cue, pauses at punctuation and ends before a reply", () => {
  const first = speechCues("Wait. Go!", .25);
  const second = speechCues("Why?", first.end + .32);
  assert.equal(first.beats[0][0], first.start);
  assert.ok(first.beats[1][0] > first.beats[0][1] + .25);
  assert.ok(first.beats.at(-1)[1] < first.end);
  assert.ok(second.beats[0][0] > first.end);
  assert.deepEqual(speechCues("   ", .8), { start: .8, end: .8, beats: [] });
});
