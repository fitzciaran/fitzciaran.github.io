import test from "node:test";
import assert from "node:assert/strict";
import { createArcadeRace, cupTracks, scoreRound } from "./arcade.mjs";
import { tracks } from "./tracks.mjs";

const names = ["Nova", "Ember", "Moss", "Violet"];
const rookie = course => createArcadeRace({ start: 0, course, names, pilot: 1, difficulty: 0 });
const idle = () => ({ turn: 0 });

test("Arcade freezes all pilots on pause and resumes without catch-up", () => {
  const race = rookie(cupTracks[0]);
  const { elapsed, player, rivals } = race.advance(100, .1, idle);
  assert.deepEqual([player, ...rivals].map(r => r.name), ["Ember", "Moss", "Violet", "Nova"]);
  race.pause(100);
  assert.equal(race.advance(8100, .1, idle).elapsed, elapsed);
  race.resume(8100);
  assert.equal(race.advance(8200, .1, idle).elapsed, .2);
});

test("Rookie rivals finish every circuit with the player idle", () => {
  for (const track of tracks) {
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
  assert.equal(race.order.length, 4);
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
