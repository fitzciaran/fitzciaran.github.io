import test from "node:test";
import assert from "node:assert/strict";
import { bonusTracks, allTracks } from "./tracks.mjs";
import { cups, createArcadeRace } from "./arcade.mjs";
import { pilotStats } from "./pilots.mjs";
import { circuitRoutes, driveCircuit } from "../scripts/drive-circuit.mjs";
import { medalFor } from "./timing.mjs";

test("each bonus circuit has a unique layout and belongs to its own cup", () => {
  assert.equal(allTracks.length, 24);
  for (const cup of cups) assert.equal(cup.courses.length, 4);
  assert.equal(new Set(allTracks.map(t => t.id)).size, allTracks.length);
  assert.equal(new Set(allTracks.map(t => JSON.stringify(t.centerline))).size, allTracks.length);
  for (const track of bonusTracks) {
    assert.deepEqual(cups.filter(c => c.courses.includes(track)).map(c => c.id), [track.cupId]);
  }
});

for (const course of bonusTracks) {
  test(course.name + " supports all six pilots under its cup rules", () => {
    const cup = cups.find(c => c.id === course.cupId);
    for (const pilot of pilotStats.keys()) {
      const session = createArcadeRace({ start: 0, course, cup, pilot, difficulty: 1,
        names: pilotStats.map((_, i) => String(i)), exhibition: true });
      for (let frame = 1; frame <= 750 && !session.result; frame++) session.advance(frame * 100, .1);
      assert.ok(session.result?.finish > 0, "pilot " + pilot);
      assert.equal(session.result.laps, 3);
    }
  });
  test(course.name + " has clean lines for all medal tiers", () => {
    for (const [tier, route] of circuitRoutes[course.id].entries()) {
      const { clean, player } = driveCircuit(course, route);
      assert.ok(clean);
      assert.equal(medalFor(player.finish, course), ["Gold","Silver","Bronze"][tier]);
    }
  });
}
