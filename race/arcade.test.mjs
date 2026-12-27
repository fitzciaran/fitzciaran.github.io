import { stories } from "./stories.mjs";
import { demoReel } from "./demo.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { baseCups, createArcadeRace, cups, roundMultiplier, cupTracks, scoreRound } from "./arcade.mjs";
import { allTracks, tracks } from "./tracks.mjs";

const names = ["Nova", "Ember", "Moss", "Violet", "Pip", "Sable"];
const rookie = course => createArcadeRace({ start: 0, course, names, pilot: 1, difficulty: 0 });
const idle = () => ({ turn: 0 });

test("Arcade freezes all pilots on pause and resumes without catch-up", () => {
  const race = rookie(cupTracks[0]);
  const { elapsed, player, rivals } = race.advance(100, .1, idle);
  assert.deepEqual([player, ...rivals].map(r => r.name), ["Ember", "Moss", "Violet", "Pip", "Sable", "Nova"]);
  race.pause(100);
  assert.equal(race.advance(8100, .1, idle).elapsed, elapsed);
  race.resume(8100);
  assert.equal(race.advance(8200, .1, idle).elapsed, .2);
});

test("Rookie rivals finish every circuit with the player idle", () => {
  for (const track of allTracks) {
    const race = rookie(track);
    let rivals;
    for (let i = 1; i <= 1000; i++) {
      rivals = race.advance(i * 100, .1, idle).rivals;
      if (rivals.every(r => r.finish !== null)) break;
    }
    for (const ship of rivals) assert.ok(ship.finish > 0, track.id + " " + ship.name);
  }
});

test("the flag freezes the order and announces the result once", () => {
  const course = cupTracks[0];
  const race = rookie(course);
  const { player } = race.advance(0, 0, idle);
  const read = () => {
    const ahead = course.pointAt((player.gateProbe?.progress ?? 0) + 145);
    return { aim: Math.atan2(ahead.y - player.y, ahead.x - player.x), throttle: true };
  };
  let frame;
  for (let i = 1; i <= 1000 && !race.result; i++) frame = race.advance(i * 100, .1, read);
  assert.ok(frame.justEnded);
  assert.ok(player.finish > 0);
  assert.equal(race.order.length, 6);
  assert.ok(race.finalLapPlace >= 1 && race.finalLapPlace <= 6);
  const next = race.advance(101000, .1, idle);
  assert.equal(next.justEnded, false);
  assert.equal(next.elapsed, frame.elapsed);
});

test("a retry can replace a result without banking it twice and knockouts earn zero", () => {
  const scores = [2, 4, 6, 9];
  const order = [2, 0, 3, 1].map(pilot => ({ pilot, eliminatedAt: pilot === 1 ? 12 : null }));
  assert.deepEqual(scoreRound(scores, order), [8, 4, 15, 13]);
  assert.deepEqual(scoreRound(scores, order), [8, 4, 15, 13]);
  assert.deepEqual(scores, [2, 4, 6, 9]);
});

test("each arcade circuit appears in exactly one original cup", () => {
  const ids = baseCups.flatMap(cup => {
    assert.equal(cup.courses.length, 4);
    return cup.courses.map(course => course.id);
  });
  assert.deepEqual(ids.sort(), tracks.map(track => track.id).sort());
});

test("each cup race has a story chapter and a speaker", () => {
  for (const cup of cups) {
    assert.equal(stories[cup.id].length, cup.courses.length);
    for (const [chapter, pilot, line] of stories[cup.id]) assert.ok(chapter && names[pilot] && line);
  }
});

test("the full cast and the Gate Nine cliffhanger play even with bonus cups locked", () => {
  for (const available of [tracks, [...tracks, ...cups[4].courses], allTracks]) {
    const reel = demoReel(available);
    assert.deepEqual(reel.map(s => s.course.id).sort(), available.map(t => t.id).sort());
    assert.equal(reel.at(-1).course.id, "gate-nine");
    const lines = reel.flatMap(s => s.lines);
    assert.deepEqual(new Set(lines.map(l => names[l.pilot])), new Set(names));
    assert.ok(lines.some(l => /accelerator/i.test(l.text) && /boost/i.test(l.text)));
    assert.ok(lines.some(l => /polarity/i.test(l.text)));
  }
});

test("each exhibition keeps racing through the exchange and leaves a clear view before the cut", () => {
  for (const { cup, course, lines, end, duration } of demoReel(allTracks)) {
    assert.ok(lines.length >= 2 && lines[0].start === 0);
    for (const [i, line] of lines.entries()) {
      assert.notEqual(line.pilot, lines[i - 1]?.pilot);
      const time = (lines[i + 1]?.start ?? end) - line.start;
      assert.ok(time >= 1.5 && line.speech.beats.length, line.text);
      if (!line.text.endsWith("—")) assert.ok(time >= line.speech.end, line.text);
    }
    assert.ok(duration - end >= 1);
    const pilot = lines[0].pilot;
    const race = createArcadeRace({ start: 0, course, cup, names, pilot, difficulty: 2, exhibition: true });
    let frame;
    for (let tick = 1; tick <= duration * 10; tick++) frame = race.advance(tick * 100, .1);
    assert.equal(frame.player.eliminatedAt, null, course.name);
    assert.ok(frame.player.crossed >= 8, course.name);
    assert.equal(race.result, null);
  }
});

test("Relay charges the whole field and Aurora doubles only finale points", () => {
  const [relay, aurora] = cups.slice(4);
  const race = createArcadeRace({ start: 0, course: relay.courses[0], cup: relay, names, pilot: 4, difficulty: 1 });
  const { player, rivals } = race.advance(0,0,idle);
  for (const ship of [player,...rivals]) {
    assert.equal(ship.energy, 1);
    assert.equal(ship.hazardsEnabled, false);
  }
  assert.equal(roundMultiplier(relay, 3), 1);
  assert.equal(roundMultiplier(aurora, 2), 1);
  const field = [player,...rivals];
  assert.deepEqual(scoreRound(names.map(() => 0), field, roundMultiplier(aurora, 3)), [8,4,2,0,18,12]);
});
