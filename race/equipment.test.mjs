import test from "node:test";
import assert from "node:assert/strict";
import { pilotStats, setupFor, statsForPilot } from "./pilots.mjs";
import { createTrackRecords } from "./records.mjs";
import { createMissionRecords } from "./mission-records.mjs";
import { inviteLink, readInvite } from "./invites.mjs";
import { defaultTrack } from "./tracks.mjs";
import { driveCircuit, circuitRoutes } from "../scripts/drive-circuit.mjs";
import { verifyRun } from "../server/verify.mjs";
import { ghostPose } from "./ghost.mjs";

const setup = { hull: 3, engine: 1, core: 2 };
const nova = { pilot: 0, setup };
const ember = { pilot: 1, setup: setupFor(1) };
function storage() {
  const values = new Map();
  return (key, value) => value === undefined ? values.get(key) : values.set(key, value);
}

test("stock vehicles preserve every pilot and each part changes performance", () => {
  pilotStats.forEach((base, i) => assert.deepEqual(statsForPilot(i, setupFor(i)), base));
  assert.deepEqual(setupFor(2, { hull: -1, engine: 1.5, core: 99 }), setupFor(2));
  const stats = statsForPilot(0, setup);
  assert.notEqual(stats.weight, pilotStats[0].weight);
  assert.ok(stats.acceleration > statsForPilot(0, { hull: 3 }).acceleration);
  assert.ok(stats.topSpeed < statsForPilot(0, { hull: 3 }).topSpeed);
  assert.ok(stats.boostThrust < statsForPilot(0, { hull: 3 }).boostThrust);
  assert.ok(stats.boostSpeed > statsForPilot(0, { hull: 3 }).boostSpeed);
});

test("race and lap holders survive ties, setup changes, mid-race saves and reloads", () => {
  const preferences = storage();
  const records = createTrackRecords(preferences);
  const lap = { duration: 7, sectors: [2, 2, 3] };
  records.save("faraday", { ...nova, finish: 23 });
  records.save("faraday", { ...ember, lap });
  records.save("faraday", { ...ember, finish: 24 });
  records.save("faraday", { pilot: 0, finish: 23, lap });
  const restored = createTrackRecords(preferences);
  assert.deepEqual(restored.read("faraday"), { finish: 23, finishBy: nova, lap, lapBy: ember });
  assert.equal(restored.read("faraday", 1).finish, 24);
  assert.deepEqual(restored.read("faraday", 0).lapBy.setup, setupFor(0));
  assert.equal(restored.read("faraday", 2).lap, null);
});

test("missions and flight sets retain slower pilot bests separately", () => {
  const preferences = storage();
  const records = createMissionRecords(preferences, "set");
  for (const by of [nova, ember]) {
    records.begin("test", by.pilot);
    records.finish("test", 10 + by.pilot, 1 - by.pilot, by);
    records.finishSet(30 + by.pilot, by);
  }
  const saved = createMissionRecords(preferences, "set");
  assert.deepEqual(saved.read("test").by, nova);
  assert.deepEqual(saved.read("test").resetsBy, ember);
  assert.equal(saved.read("test", 1).time, 11);
  assert.equal(saved.setBest, 30);
  assert.deepEqual(saved.setRecord(1), { time: 31, by: ember });
});

test("custom physics replay on the server and carry through ghosts and challenges", () => {
  const course = defaultTrack;
  const { submission, player } = driveCircuit(course, circuitRoutes[course.id][0], setup);
  const { ms, ghost } = verifyRun(submission);
  assert.equal(ms, Math.floor(player.finish * 1000));
  assert.deepEqual(ghostPose(ghost, 0).setup, setup);
  const invite = { course, targetMs: ms, ...nova };
  assert.deepEqual(readInvite(inviteLink("https://example.org", invite)), invite);
});
