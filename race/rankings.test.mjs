import test from "node:test";
import assert from "node:assert/strict";
import { rankings, rivalGhost } from "./rankings.mjs";
import { circuitTour } from "./circuit-tour.mjs";
import { allTracks, tracks } from "./tracks.mjs";
import { ghostCheckpointTimes, ghostPose } from "./ghost.mjs";
import { circuitRoutes, driveCircuit } from "../scripts/drive-circuit.mjs";

const board = read => rankings(circuitTour(tracks, read).standings);

test("finishing below bronze advances the tour and missing times never count as zero", () => {
  const tour = circuitTour(tracks, id => id === tracks[0].id ? 68 : null);
  const { rows, overall, finished, focus } = rankings(tour.standings);
  assert.equal(tour.next.course, tracks[1]);
  assert.equal(focus.course, tracks[1]);
  assert.equal(finished, 1);
  assert.equal(overall.place, null);
  assert.equal(rows[0].place, 25);
  assert.equal(rows[0].gap, 20000);
  assert.equal(rows[1].place, null);
});

test("overall sums displayed PBs, awards ties and suggests the biggest deficit", () => {
  const silver = id => tracks.find(t => t.id === id).medalTimes[1];
  const tied = board(id => silver(id) + .0009);
  assert.equal(tied.overall.place, 10);
  assert.equal(tied.overall.ms, tied.overall.rivals[9].ms);
  const slower = board(id => silver(id) + (id === tracks[3].id ? .0021 : 0));
  assert.equal(slower.overall.place, 11);
  assert.equal(slower.overall.gap, 2);
  assert.equal(slower.focus.course, tracks[3]);
  const first = board(() => 20);
  assert.equal(first.overall.place, 1);
  assert.equal(first.overall.next, undefined);
});

test("unlocked tracks add local rivals while preserving original overall scores", () => {
  const saved = board(() => 30);
  const expanded = rankings(allTracks.map(course => ({ course, best: course.cupId ? null : 30 })));
  assert.deepEqual(expanded.overall, saved.overall);
  assert.equal(expanded.focus.course, saved.focus.course);
  assert.equal(expanded.finished, 16);
  assert.equal(expanded.rows.length, 24);
});

test("all ranked ghosts are ordered, finish on target and keep every timing gate", () => {
  for (const { course, rivals } of rankings(allTracks.map(course => ({ course, best: null }))).rows) {
    assert.equal(rivals.length, 24);
    const { player } = driveCircuit(course, circuitRoutes[course.id][0]);
    assert.ok(player.finish !== null && player.finish * 1000 <= rivals[0].ms);
    for (const [i, rival] of rivals.entries()) {
      if (i) assert.ok(rival.ms > rivals[i - 1].ms);
      const ghost = rivalGhost(course, rival);
      assert.equal(ghost.frames.at(-1)[0], rival.ms);
      assert.ok(ghost.frames.every(([ms], j) => !j || ms > ghost.frames[j - 1][0]));
      assert.ok(Number.isFinite(ghostPose(ghost, rival.ms / 1000 - 1e-6).x));
      const times = ghostCheckpointTimes(ghost, course);
      assert.equal(times.length, course.gates.length * 3 + 1);
      assert.equal(times.at(-1), rival.ms);
    }
  }
});
