import assert from "node:assert/strict";
import test from "node:test";
import { createRacer, STEP, updateRacer } from "./circuit.mjs";
import { createGhostRecords } from "./ghost.mjs";
import { ghostOptions, resolveGhost } from "./medal-ghosts.mjs";
import { createMissionRecords } from "./mission-records.mjs";
import { createFlightRun, dragTest, flightMissions, flightSetId, missions } from "./missions.mjs";
import { IDLE_INPUT } from "./netcode.mjs";
import { medalFor } from "./timing.mjs";
import { missionGoldRoutes, pilotMission } from "../scripts/drive-mission.mjs";

test("every starter mission can be cleared with its intended abilities and within bronze pace", () => {
  for (const course of missions) {
    const { player, jumped, phased } = pilotMission(course);
    assert.notEqual(player.finish, null, course.name);
    assert.ok(player.finish <= course.medalTimes[2], course.name);
    assert.ok(player.finish > course.medalTimes[0], course.name);
    assert.equal(player.crossed, course.gates.length);
    assert.equal(player.laps, 0);
    assert.equal(jumped, Boolean(course.gaps.length), course.name);
    assert.equal(phased, Boolean(course.shutters.length), course.name);
  }
  assert.equal(flightMissions.some(course => course.shutters.length), false);
});

test("Nova can beat every mission's gold target with a clean route", () => {
  for (const course of missions) {
    const { player } = pilotMission(course, missionGoldRoutes[course.id]);
    assert.ok(player.finish !== null && player.finish <= course.medalTimes[0], `${course.name}: ${player.finish}`);
    assert.equal(player.impactAt, null, course.name);
    assert.equal(player.missionResets, 0, course.name);
  }
});

test("Drag Test saves sprint PBs and offers the next medal ghost", () => {
  const storage = new Map();
  const preferences = (key, value) => value === undefined ? storage.get(key) : storage.set(key, value);
  const records = createMissionRecords(preferences, flightSetId);
  const ghosts = createGhostRecords(preferences);
  const course = dragTest;
  assert.ok(missions.includes(course));
  assert.equal(resolveGhost(ghostOptions(course, null), "auto").ghost.finishMs, 7500);
  const { player, replay } = pilotMission(course);
  assert.equal(medalFor(player.finish, course), "Bronze");
  assert.ok(player.peakSpeed > 0 && player.zeroTo400 !== null);
  records.begin(course.id);
  assert.equal(records.finish(course.id, player.finish, player.missionResets), true);
  ghosts.save(course.id, replay);
  records.begin(course.id);
  assert.equal(records.finish(course.id, player.finish + .5, 0), false);
  const saved = createMissionRecords(preferences, flightSetId).read(course.id);
  assert.equal(saved.time, player.finish);
  const options = ghostOptions(course, saved.time, createGhostRecords(preferences).read(course.id));
  assert.equal(resolveGhost(options, "auto").ghost.finishMs, 6650);
  assert.deepEqual(resolveGhost(options, "personal").ghost, replay);
});

test("a slow launch flies over the gap and falls short before the ship resets", () => {
  const course = flightMissions[0];
  const gap = course.gaps[0];
  const player = Object.assign(createRacer(0, 0, course), { x: gap.start - 2, y: gap.y, vx: 300, energy: .2 });
  updateRacer(player, IDLE_INPUT, STEP, STEP, [], course);
  assert.ok(player.jump);
  assert.ok(player.x >= gap.start);
  assert.equal(player.missionResets, 0);
  for (let tick = 2; tick < 60 && !player.fall; tick++) updateRacer(player, IDLE_INPUT, tick * STEP, STEP, [], course);
  assert.ok(player.fall);
  assert.ok(player.x > gap.start + 80 && player.x < gap.end);
  assert.equal(player.missionResets, 0);
  const fellAt = player.fall.at;
  updateRacer(player, IDLE_INPUT, fellAt + .25, STEP, [], course);
  assert.equal(player.missionResets, 0);
  const energy = player.energy;
  updateRacer(player, IDLE_INPUT, fellAt + .65, STEP, [], course);
  assert.equal(player.fall, null);
  assert.equal(player.missionResets, 1);
  assert.ok(player.x < gap.start - 200);
  assert.ok(player.energy > energy && player.energy < .5);
});

test("boost alone raises top speed, and releasing thrust preserves overdrive speed longer", () => {
  function drive(course, throttle, boost, from = 460, steps = 60) {
    const racer = Object.assign(createRacer(0, 0, course), { vx: from, energy: 1 });
    for (let tick = 1; tick <= steps; tick++) {
      updateRacer(racer, { ...IDLE_INPUT, throttle, boost }, tick * STEP, STEP, [], course);
    }
    return racer;
  }
  const overdrive = drive(dragTest, false, true);
  const withThrottle = drive(dragTest, true, true);
  assert.equal(overdrive.peakSpeed, 660);
  assert.equal(withThrottle.peakSpeed, 550);
  assert.equal(overdrive.driveMode, "Boost only");
  const coast = drive(dragTest, false, false, 660);
  assert.ok(coast.vx > drive(dragTest, true, false, 660).vx + 45);
  assert.equal(drive(dragTest, true, false, 0).zeroTo400, null);
  assert.ok(drive(dragTest, false, true, 0).zeroTo400 < 1);
});

test("matching a polarity zone preserves forward speed, and a shutter requires phase on its closed side", () => {
  const polarity = missions.find(course => course.zones.length);
  const zone = polarity.zones[0];
  const racer = Object.assign(createRacer(0, 0, polarity), { x: zone.start + 50, y: 540, vx: 440, polarity: "amber" });
  updateRacer(racer, IDLE_INPUT, STEP, STEP, [], polarity);
  assert.ok(racer.vx < 300 && racer.polarityMismatch);
  updateRacer(racer, { ...IDLE_INPUT, polarity: true }, 2 * STEP, STEP, [], polarity);
  assert.equal(racer.polarity, "cyan");
  assert.equal(racer.polarityMismatch, false);

  const puzzle = missions.find(course => course.shutters.length);
  const { x } = puzzle.shutters[0];
  const approach = { x: x - 16, y: 540, vx: 380 };
  const solid = Object.assign(createRacer(0, 0, puzzle), approach);
  const phased = Object.assign(createRacer(0, 0, puzzle), approach);
  updateRacer(solid, IDLE_INPUT, STEP, STEP, [], puzzle);
  updateRacer(phased, { ...IDLE_INPUT, phase: true }, STEP, STEP, [], puzzle);
  assert.ok(solid.vx < 0);
  for (let tick = 2; tick < 18; tick++) updateRacer(phased, IDLE_INPUT, tick * STEP, STEP, [], puzzle);
  assert.ok(phased.x > x + puzzle.shutters[0].width);
});

test("mission medals can use PBs independently of the persistent Flight set total", () => {
  let saved = null;
  const preferences = (key, data) => data === undefined ? saved : (saved = data);
  const records = createMissionRecords(preferences, flightSetId);
  records.begin("first-jump");
  records.finish("first-jump", 4.9, 1);
  records.begin("first-jump");
  assert.equal(records.finish("first-jump", 4.5, 0), true);
  records.finishSet(23);
  assert.equal(records.finishSet(25), false);
  const restored = createMissionRecords(preferences, flightSetId);
  assert.deepEqual(restored.read("first-jump"), { attempts: 2, clears: 2, time: 4.5, resets: 0 });
  assert.equal(restored.setBest, 23);
  assert.equal(restored.read("ghost-key").time, null);
  assert.equal(createMissionRecords(preferences, flightSetId + "/new-mission").setBest, null);
});

test("a full Flight set counts retries and clears each mission in order", () => {
  const run = createFlightRun();
  assert.equal(run.next(), null);
  run.countAttempt(2.5);
  assert.equal(run.course, flightMissions[0]);
  assert.equal(run.time, 2.5);
  assert.equal(run.next(), null);
  let expected = 2.5;
  for (const [index, course] of flightMissions.entries()) {
    assert.equal(run.course, course);
    const { player } = pilotMission(course);
    assert.notEqual(player.finish, null);
    expected += player.finish;
    run.countAttempt(player.finish, true);
    assert.equal(run.time, expected);
    assert.deepEqual(run.splits[index], { course, time: player.finish + (index === 0 ? 2.5 : 0), total: expected });
    assert.equal(run.next(), flightMissions[index + 1] ?? null);
  }
  assert.equal(run.complete, true);
  run.countAttempt(3);
  assert.equal(run.time, expected);
});
