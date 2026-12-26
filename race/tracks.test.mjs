import assert from "node:assert/strict";
import test from "node:test";
import { circuitRoutes, driveCircuit } from "../scripts/drive-circuit.mjs";
import { angleDelta, createRacer, STEP, updateRacer } from "./circuit.mjs";
import { circuitTour } from "./circuit-tour.mjs";
import { createGhostRecords, ghostCheckpointTimes } from "./ghost.mjs";
import { ghostOptions, resolveGhost } from "./medal-ghosts.mjs";
import { approachingLane, flightArc } from "./mission-physics.mjs";
import { IDLE_INPUT } from "./netcode.mjs";
import { createTrackRecords } from "./records.mjs";
import { bestSectors, goldSplit, LAP_COUNT, medalFor } from "./timing.mjs";
import { defaultTrack, getTrack, tracks } from "./tracks.mjs";

test("Faraday speed pads accelerate once per entry without drawing energy", () => {
  const pad = defaultTrack.speedPads[0];
  const start = () => Object.assign(createRacer(), pad, { vx: pad.cos * 220, vy: pad.sin * 220 });
  const racer = start();
  updateRacer(racer, IDLE_INPUT, STEP, STEP);
  assert.equal(racer.speedPadAt, STEP);
  assert.ok(Math.hypot(racer.vx, racer.vy) > 420);
  assert.equal(racer.boosting, false);
  assert.ok(racer.energy >= .5);
  updateRacer(racer, IDLE_INPUT, STEP * 2, STEP);
  assert.equal(racer.speedPadAt, STEP);
  const backward = start();
  backward.vx *= -1;
  backward.vy *= -1;
  updateRacer(backward, IDLE_INPUT, STEP, STEP);
  assert.equal(backward.speedPadAt, null);
});

test("Faraday pads can push past manual boost speed and the recharge strips occupy separate sections", () => {
  const pad = defaultTrack.speedPads[0];
  const racer = Object.assign(createRacer(), pad, { vx: pad.cos * 560, vy: pad.sin * 560 });
  updateRacer(racer, IDLE_INPUT, STEP, STEP);
  assert.ok(Math.abs(Math.hypot(racer.vx, racer.vy) - 715) < .01);
  for (const pad of defaultTrack.speedPads) {
    assert.ok(defaultTrack.rechargeStrips.every(strip => Math.hypot(pad.x - strip.x, pad.y - strip.y) > 240));
  }
});

test("Kepler bumpers bounce and damage the ship with the shared obstacle rules", () => {
  const course = getTrack("kepler");
  const bumper = course.bumpers[0];
  const distance = bumper.radius + 15;
  const racer = Object.assign(createRacer(0, 0, course), {
    x: bumper.x - bumper.cos * distance, y: bumper.y - bumper.sin * distance,
    angle: bumper.angle, vx: bumper.cos * 300, vy: bumper.sin * 300,
  });
  updateRacer(racer, IDLE_INPUT, STEP, STEP, [], course);
  assert.equal(racer.impactAt, STEP);
  assert.ok(racer.energy < .5);
  assert.ok(racer.vx * bumper.cos + racer.vy * bumper.sin < 0);
});

test("Kepler's straight opening launches every pilot and settles on the far lip", () => {
  const course = getTrack("kepler");
  for (const pilot of [0, 1, 2, 3, 4, 5]) {
    for (const boost of [false, true]) {
      const racer = createRacer(pilot, 0, course);
      let flight;
      for (let tick = 1; tick <= 145 && !racer.touchdown; tick++) {
        updateRacer(racer, { ...IDLE_INPUT, throttle: true, boost }, tick * STEP, STEP, [], course);
        assert.equal(racer.fall, null);
        flight ??= racer.jump;
      }
      assert.ok(racer.speedPadAt > 0 && racer.speedPadAt < flight.launch);
      assert.ok(racer.touchdown && flight.deckAt < flight.landBy);
      assert.ok(Math.abs(flight.deckAt - racer.touchdown.at) < 1e-8);
      assert.equal(flightArc(flight, flight.launch), 0);
      assert.ok(flightArc(flight, (flight.launch + flight.deckAt) / 2) > .999);
      assert.equal(flightArc(flight, flight.deckAt), 0);
      assert.equal(flightArc(flight, flight.landBy), 0);
    }
  }
});

test("Kepler rewards the jump through the bend even if the bridge pilot boosts on exit", () => {
  const course = getTrack("kepler");
  function run(pilot, lane, boostOnExit) {
    const ship = createRacer(pilot, 0, course);
    ship.hazardsEnabled = false;
    let charged = false;
    for (let tick = 1; tick <= 240 && ship.crossed < 4; tick++) {
      const d = course.nearestTrack(ship.x, ship.y).progress;
      const ahead = course.pointAt(d + 195);
      const bend = angleDelta(course.pointAt(d + 68).angle, course.pointAt(d + 235).angle);
      const offset = d > 710 && d < course.length - 90 ? Math.min(50, Math.max(-50, bend * 100)) : lane;
      const aim = Math.atan2(ahead.y + offset * Math.cos(ahead.angle) - ship.y,
        ahead.x - offset * Math.sin(ahead.angle) - ship.x);
      const boost = boostOnExit && d > 690 && d < 805;
      updateRacer(ship, { aim, boost, throttle: !boost }, tick * STEP, STEP, [], course);
      charged ||= ship.recharging;
      assert.equal(ship.fall, null);
    }
    assert.equal(ship.crossed, 4);
    assert.equal(ship.impactAt, null);
    assert.equal(charged, lane < 0);
    assert.equal(Boolean(ship.touchdown?.boosted), lane > 0);
    return ship;
  }
  for (const pilot of [0, 1, 2, 3, 4, 5]) {
    const jump = run(pilot, 32, false);
    for (const boost of [false, true]) {
      const bridge = run(pilot, -32, boost);
      assert.ok(bridge.checkpointAt - jump.checkpointAt > .12);
      assert.ok(bridge.energy - jump.energy > .15);
    }
  }
});

test("Kepler's ramp can be cleared at boost pace, bypassed on the left, or missed at low speed", () => {
  const course = getTrack("kepler");
  const ramp = course.gaps[0];
  const start = (speed, lateral) => {
    const before = ramp.start - 2;
    return Object.assign(createRacer(0, 0, course), {
      x: ramp.x + ramp.cos * before - ramp.sin * lateral,
      y: ramp.y + ramp.sin * before + ramp.cos * lateral,
      angle: ramp.angle, vx: ramp.cos * speed, vy: ramp.sin * speed, nextGate: 2, crossed: 2,
    });
  };
  const fast = start(550, -19);
  const slow = start(300, -19);
  const bypass = start(340, -89);
  for (const racer of [fast, slow, bypass]) updateRacer(racer, IDLE_INPUT, STEP, STEP, [], course);
  assert.ok(fast.jump && slow.jump);
  assert.equal(bypass.jump, null);
  for (let tick = 2; tick <= 42; tick++) {
    for (const racer of [fast, slow, bypass]) updateRacer(racer, IDLE_INPUT, tick * STEP, STEP, [], course);
  }
  assert.equal(fast.jump, null);
  assert.equal(fast.fall, null);
  assert.equal(bypass.fall, null);
  assert.match(slow.fall?.reason, /Short jump/);
  assert.equal(slow.crossed, 2);
  for (let tick = 43; tick <= 70; tick++) updateRacer(slow, IDLE_INPUT, tick * STEP, STEP, [], course);
  assert.equal(slow.fall, null);
  assert.equal(slow.crossed, 2);
  assert.ok(slow.recoveryUntil > 1);
});

test("Periapsis polarity affects the colored lane and leaves the opposite line open", () => {
  const course = getTrack("periapsis");
  const amber = course.zones.find(zone => zone.polarity === "amber");
  const start = () => Object.assign(createRacer(0, 0, course), amber, {
    polarity: "cyan", vx: amber.cos * 440, vy: amber.sin * 440,
  });
  const mismatch = start();
  const matched = start();
  const clear = start();
  clear.x += amber.sin * 63;
  clear.y -= amber.cos * 63;
  updateRacer(mismatch, IDLE_INPUT, STEP, STEP, [], course);
  updateRacer(matched, { ...IDLE_INPUT, polarity: true }, STEP, STEP, [], course);
  updateRacer(clear, IDLE_INPUT, STEP, STEP, [], course);
  assert.equal(mismatch.polarityMismatch, true);
  assert.equal(matched.polarityMismatch, false);
  assert.equal(clear.polarityMismatch, false);
  assert.ok(Math.hypot(mismatch.vx, mismatch.vy) < 300);
  assert.ok(Math.hypot(matched.vx, matched.vy) > 400 && Math.hypot(clear.vx, clear.vy) > 400);
});

test("the Circuit Tour uses existing records and takes the player through bronze, silver, and gold", () => {
  const saved = new Map();
  const standings = () => circuitTour(tracks, id => saved.get(id));
  assert.equal(standings().next.course, tracks[0]);
  assert.equal(standings().next.name, "Bronze");
  for (const course of tracks) saved.set(course.id, course.medalTimes[2]);
  assert.equal(standings().completed, tracks.length);
  assert.equal(standings().next.name, "Silver");
  saved.set(tracks[0].id, tracks[0].medalTimes[0]);
  assert.equal(standings().completed, tracks.length + 2);
  assert.equal(standings().next.course, tracks[1]);
  for (const course of tracks) saved.set(course.id, course.medalTimes[0]);
  assert.equal(standings().completed, standings().total);
  assert.equal(standings().next, null);
});

test("all Tour medals can be raced and earned in order across saved sessions", () => {
  const storage = new Map();
  const preferences = (key, value) => value === undefined ? storage.get(key) : storage.set(key, value);
  let completed = 0;
  for (const [tier, name] of [[2, "Bronze"], [1, "Silver"], [0, "Gold"]]) {
    for (const course of tracks) {
      const records = createTrackRecords(preferences);
      const replays = createGhostRecords(preferences);
      const progress = () => circuitTour(tracks, id => records.read(id).finish);
      assert.equal(progress().completed, completed);
      assert.deepEqual(progress().next, { course, name, time: course.medalTimes[tier] });
      const best = records.read(course.id).finish;
      const target = resolveGhost(ghostOptions(course, best, replays.read(course.id)), name.toLowerCase());
      assert.equal(target.ghost.finishMs, Math.round(course.medalTimes[tier] * 1000));
      assert.equal(ghostCheckpointTimes(target.ghost, course).length, 1 + course.gates.length * LAP_COUNT);
      const { player, replay } = driveCircuit(course, circuitRoutes[course.id][tier]);
      assert.equal(player.laps, LAP_COUNT, course.name);
      assert.equal(medalFor(player.finish, course), name, `${course.name} ${player.finish}s`);
      records.save(course.id, { finish: player.finish });
      replays.save(course.id, replay);
      assert.equal(progress().completed, ++completed);
    }
  }
  const restored = createTrackRecords(preferences);
  const progress = circuitTour(tracks, id => restored.read(id).finish);
  assert.equal(progress.completed, tracks.length * 3);
  assert.equal(progress.next, null);
  for (const { course, best } of progress.standings) {
    assert.equal(medalFor(best, course), "Gold");
    assert.equal(createGhostRecords(preferences).read(course.id).finishMs, Math.round(best * 1000));
  }
});

for (const course of tracks.slice(1)) {
  test(course.name + " can be completed with the shared physics and an ordered set of gates", () => {
    const racer = createRacer(0, 0, course);
    for (let tick = 1; tick < 3000 && racer.finish === null; tick++) {
      const nearest = course.nearestTrack(racer.x, racer.y);
      const target = course.pointAt(nearest.progress + 72);
      const aim = Math.atan2(target.y - racer.y, target.x - racer.x);
      const angle = Math.abs(angleDelta(racer.angle, aim));
      updateRacer(racer, { aim, turn: 0, throttle: angle < .88, brake: angle > 1.02 }, tick * STEP, STEP, [], course);
    }
    assert.ok(racer.finish > 20 && racer.finish < 50);
    assert.equal(racer.laps, LAP_COUNT);
    assert.equal(racer.crossed, 1 + course.gates.length * LAP_COUNT);
    assert.equal(racer.lapTimes.length, LAP_COUNT);
    assert.ok(racer.lapTimes.every(lap => lap.sectors.length === 3));
    assert.notDeepEqual(course.gates, defaultTrack.gates);
    assert.equal(medalFor(course.medalTimes[0], course), "Gold");
    assert.ok(Math.abs(goldSplit({ lap: 3, sector: 3, elapsed: course.medalTimes[0] }, course)) < 1e-9);
  });
}

test("race and lap records persist independently per track and Faraday retains its old records", () => {
  const storage = new Map([
    ["slipstream-faraday-best", "24.6"],
    ["slipstream-faraday-best-lap", JSON.stringify({ duration: 8, sectors: [2, 3, 3] })],
  ]);
  const preferences = (key, value) => value === undefined ? storage.get(key) : storage.set(key, value);
  let records = createTrackRecords(preferences);
  const recordLap = { duration: 9, sectors: [3, 4, 2] };
  const lapFromLaterRun = { duration: 8.5, sectors: [2.5, 4, 2] };
  assert.equal(records.read("faraday").finish, 24.6);
  assert.equal(records.read("faraday").lap.duration, 8);
  assert.deepEqual(records.read("kepler"), { finish: null, lap: null });
  records.save("kepler", { lap: recordLap });
  assert.deepEqual(records.read("kepler"), { finish: null, lap: recordLap });
  records.save("kepler", { finish: 35, lap: recordLap });
  records.save("kepler", { finish: 36, lap: lapFromLaterRun });
  records.save("periapsis", { finish: 30 });
  records.save("faraday", { finish: 25, lap: recordLap });
  records = createTrackRecords(preferences);
  assert.deepEqual(records.read("kepler"), { finish: 35, lap: lapFromLaterRun });
  assert.deepEqual(records.read("periapsis"), { finish: 30, lap: null });
  assert.equal(records.read("faraday").finish, 24.6);
  assert.equal(records.read("faraday").lap.duration, 8);
  assert.equal(getTrack("unrecognized"), undefined);
});

test("Halo Run and Eclipse Crown allow every pilot to finish without taking the jump", () => {
  for (const id of ["halo-run", "eclipse-crown"]) {
    const course = getTrack(id);
    for (let pilot = 0; pilot < 6; pilot++) {
      const racer = createRacer(pilot, 0, course);
      for (let tick = 1; tick < 3600 && !racer.finish; tick++) {
        const { progress } = course.nearestTrack(racer.x, racer.y);
        const point = course.pointAt(progress + 130);
        const aim = Math.atan2(point.y - racer.y, point.x - racer.x);
        updateRacer(racer, { ...IDLE_INPUT, aim, throttle: true }, tick * STEP, STEP, [], course);
        assert.ok(!racer.jump && !racer.fall);
      }
      assert.equal(racer.laps, LAP_COUNT, id + " pilot " + pilot);
    }
  }
});

test("Eclipse Crown rewards jumping on each lap with a clean gold route", () => {
  const course = getTrack("eclipse-crown");
  const { clean, replay, player } = driveCircuit(course, circuitRoutes[course.id][0]);
  assert.ok(clean);
  assert.equal(replay.jumps.length, LAP_COUNT);
  assert.equal(medalFor(player.finish, course), "Gold");
});

test("the polarity preview follows the nearest upcoming lane across the start line", () => {
  const course = getTrack("periapsis");
  const [first, second] = course.zones;
  assert.equal(approachingLane(course, course.length - 80), first);
  assert.equal(approachingLane(course, first.progress), null);
  assert.equal(approachingLane(course, second.progress - 300 + course.length), second);
});

test("combined best sectors come from the current run, including ties", () => {
  assert.equal(bestSectors([]), null);
  assert.deepEqual(bestSectors([{ sectors: [2, 4, 5] }, { sectors: [3, 4, 3] }]),
    { sectors: [2, 4, 3], duration: 9 });
});
