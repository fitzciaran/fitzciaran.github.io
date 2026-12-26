import assert from "node:assert/strict";
import test from "node:test";
import { createRacer } from "./circuit.mjs";
import { biggestCheckpointLoss, checkpointGap, createGhostRecorder, createGhostRecords, ghostCheckpointTimes, ghostPose } from "./ghost.mjs";
import { inviteLink, readInvite } from "./invites.mjs";
import { ghostOptions, resolveGhost } from "./medal-ghosts.mjs";
import { missions } from "./missions.mjs";
import { LAP_COUNT } from "./timing.mjs";
import { defaultTrack, getTrack, allTracks as tracks, TRACK_SHOULDER } from "./tracks.mjs";

test("each selectable medal ghost follows its circuit and reaches its medal cutoff", () => {
  for (const course of tracks) {
    const options = ghostOptions(course, null);
    assert.notDeepEqual(resolveGhost(options, "gold").ghost.frames, resolveGhost(options, "silver").ghost.frames);
    for (const [index, id] of ["gold", "silver", "bronze"].entries()) {
      const { ghost } = resolveGhost(options, id);
      assert.equal(ghost.finishMs, course.medalTimes[index] * 1000);
      assert.equal(ghost.frames.at(-1)[0], ghost.finishMs);
      const splits = ghostCheckpointTimes(ghost, course);
      assert.equal(splits.length, course.gates.length * LAP_COUNT + 1);
      assert.equal(splits, ghost.checkpointTimes);
      const { checkpointTimes, ...legacy } = ghost;
      const recovered = ghostCheckpointTimes(legacy, course);
      for (const [gate, split] of checkpointTimes.entries()) {
        assert.ok(Math.abs(recovered[gate] - split) < 20, `${course.id} ${id}, checkpoint ${gate}`);
      }
      for (let time = 0; time < ghost.finishMs; time += 29) {
        const pose = ghostPose(ghost, time / 1000);
        assert.ok(course.nearestTrack(pose.x, pose.y).distance <= course.radius + TRACK_SHOULDER + 2,
          `${course.id} ${id} left the circuit at ${time} ms`);
      }
      const finish = ghostPose(ghost, ghost.finishMs / 1000);
      const gate = course.pointAt(0);
      assert.ok(Math.hypot(finish.x - gate.x, finish.y - gate.y) < course.radius);
      assert.equal(ghostPose(ghost, ghost.finishMs / 1000 + .001), null);
    }
  }
});

test("ghost gaps compare cumulative elapsed times at the same checkpoint on the same lap", () => {
  const { ghost } = resolveGhost(ghostOptions(defaultTrack, null), "silver");
  const splits = ghostCheckpointTimes(ghost, defaultTrack);
  const secondLapStart = defaultTrack.gates.length + 1;
  assert.equal(checkpointGap(splits, { crossed: 0, checkpointAt: null }), null);
  assert.equal(checkpointGap(splits, { crossed: 2, checkpointAt: (splits[1] - 285) / 1000 }), -.285);
  assert.equal(checkpointGap(splits, { crossed: secondLapStart, checkpointAt: (splits[secondLapStart - 1] + 143) / 1000 }), .143);
  assert.equal(checkpointGap(splits, { crossed: splits.length, checkpointAt: ghost.finishMs / 1000 }), 0);
});

test("circuit jump ghosts demonstrate the ramp at gold pace and the grounded route at bronze pace", () => {
  for (const course of tracks.filter(track => track.gaps.length)) {
    const options = ghostOptions(course, null);
    const gold = resolveGhost(options, "gold").ghost;
    const bronze = resolveGhost(options, "bronze").ghost;
    assert.equal(gold.jumps.length, LAP_COUNT, course.name);
    assert.equal(bronze.jumps, undefined, course.name);
    for (const [launch, , landing] of gold.jumps) {
      assert.ok(ghostPose(gold, (launch + landing) / 2000).jump, course.name);
    }
  }
});

test("the largest split loss measures time lost between gates, independent of the cumulative lead", () => {
  assert.deepEqual(biggestCheckpointLoss([300, 530, 575, 690], [400, 480, 560, 650]), { index: 1, ms: 150 });
  assert.equal(biggestCheckpointLoss([300, 350], [400, 480]), null);
  assert.equal(biggestCheckpointLoss([300, 650], [400, , 900]), null);
});

test("mission medal ghosts spawn immediately, jump where needed, and carry a split for every gate", () => {
  for (const course of missions) {
    const options = ghostOptions(course, null);
    assert.equal(resolveGhost(options, "auto").ghost, resolveGhost(options, "bronze").ghost);
    for (const [index, id] of ["gold", "silver", "bronze"].entries()) {
      const { ghost } = resolveGhost(options, id);
      assert.equal(ghost.finishMs, Math.round(course.medalTimes[index] * 1000));
      assert.deepEqual(ghostPose(ghost, 0), ghostPose(resolveGhost(options, "bronze").ghost, 0));
      const splits = ghostCheckpointTimes(ghost, course);
      assert.equal(splits, ghost.checkpointTimes);
      assert.equal(splits.length, course.gates.length);
      assert.equal(splits.at(-1), ghost.finishMs);
      for (const [gate, time] of splits.entries()) {
        assert.equal(checkpointGap(splits, { crossed: gate + 1, checkpointAt: (time + 100) / 1000 }), .1);
      }
      const { x, y } = ghostPose(ghost, ghost.finishMs / 1000);
      const finish = course.gates.at(-1);
      assert.ok(Math.hypot(x - finish.x, y - finish.y) < course.radius);
      assert.equal(ghostPose(ghost, (ghost.finishMs + 1) / 1000), null);
      assert.equal(ghost.jumps?.length ?? 0, course.gaps.length);
      for (const [launch, , landing] of ghost.jumps ?? []) {
        assert.ok(ghostPose(ghost, (launch + landing) / 2000).jump);
        assert.equal(ghostPose(ghost, landing / 1000).jump, undefined);
      }
    }
  }
});

test("Auto chooses the closest faster medal, and explicit choices override it", () => {
  const pick = (pb, choice = "auto", replay = undefined) =>
    resolveGhost(ghostOptions(defaultTrack, pb, replay), choice);
  const [gold, silver, bronze] = defaultTrack.medalTimes;
  assert.equal(pick(null).ghost.finishMs, bronze * 1000);
  assert.equal(pick(bronze + 1).ghost.finishMs, bronze * 1000);
  assert.equal(pick(bronze).ghost.finishMs, silver * 1000);
  assert.equal(pick(silver).ghost.finishMs, gold * 1000);
  assert.equal(pick(gold).label, pick(null, "gold").label);
  assert.equal(pick(gold - 1).ghost.finishMs, gold * 1000);
  assert.equal(pick(gold - 1, "personal").ghost.finishMs, gold * 1000);
  assert.equal(pick(silver, "bronze").ghost.finishMs, bronze * 1000);
  assert.equal(pick(bronze, "gold").ghost.finishMs, gold * 1000);
  assert.equal(pick(bronze, "off").ghost, undefined);
  const replay = { finishMs: 21123 };
  assert.equal(pick(21.123, "auto", replay).label, "Personal-best ghost · 0:21.123");
  assert.equal(pick(21.123, "auto", replay).hudLabel, "PB ghost · 0:21.123");
  assert.equal(pick(21.123, "personal", replay).ghost, replay);
  assert.equal(pick(21, "personal", replay).label, "Best recorded ghost · 0:21.123");
  assert.equal(pick(21, "personal", replay).hudLabel, "Recorded ghost · 0:21.123");
});

test("recorded ghosts persist per circuit and only improve on a faster finish", () => {
  const values = new Map();
  const preferences = (key, value) => value === undefined ? values.get(key) : values.set(key, value);
  const records = createGhostRecords(preferences);
  const player = createRacer(2);
  const recorder = createGhostRecorder(player);
  player.crossed = 1;
  player.checkpointAt = .041;
  recorder.sample(.05);
  assert.equal(recorder.finish(), null);
  player.x += 10;
  player.finish = .1;
  const replay = recorder.finish();
  assert.deepEqual(replay.checkpointTimes, [41]);
  records.save("faraday", replay);
  records.save("faraday", { ...replay, pilot: 0 });
  const reopened = createGhostRecords(preferences);
  assert.deepEqual(reopened.read("faraday"), replay);
  assert.equal(reopened.read("kepler"), undefined);
  assert.equal(ghostPose(replay, .075).x, Math.round((player.x - 5) * 10) / 10);
});

test("replay interpolation follows the shortest heading and preserves reset jumps", () => {
  const ghost = { finishMs: 100, pilot: 0, frames: [[0, 0, 0, 3100], [50, 10, 0, -3100], [100, 2000, 0, 0]] };
  assert.ok(Math.abs(ghostPose(ghost, .025).angle - Math.PI) < .001);
  assert.equal(ghostPose(ghost, .075).x, 1);
  assert.equal(ghostPose(ghost, .1).x, 200);
});

test("room and challenge links round trip and discard previous query parameters", () => {
  const base = "http://example.test/game/?room=ABCDE#details";
  const challenge = { course: getTrack("kepler"), pilot: 3, targetMs: 32087 };
  const challengeLink = inviteLink(base, challenge);
  assert.equal(new URL(challengeLink).pathname, "/game/");
  assert.deepEqual(readInvite(challengeLink), challenge);
  assert.deepEqual(readInvite(inviteLink(challengeLink, { code: "AB3DE" })), { code: "AB3DE" });
  assert.equal(readInvite("http://example.test/?track=kepler&time=NaN&pilot=2"), null);
  assert.equal(readInvite("http://example.test/?track=kepler&time=32087&pilot=20"), null);
});
