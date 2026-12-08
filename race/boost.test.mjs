import { defaultTrack } from "./tracks.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { createAuthoritativeRace } from "./authoritative.mjs";
import { createRacer, STEP, TOP_SPEED, updateRacer } from "./circuit.mjs";
import { IDLE_INPUT, INPUT_BUFFER_TICKS, TICK_MS } from "./netcode.mjs";
import { createNetworkRace } from "./network-race.mjs";
import { dragTest, flightMissions } from "./missions.mjs";

test("boost propels the ship without throttle, spends charge, and releases at depletion", () => {
  const racer = Object.assign(createRacer(0, 0, dragTest), { vx: 430, armed: true });
  const step = (input, tick) => updateRacer(racer, input, tick * STEP, STEP, [], dragTest);
  const boost = { ...IDLE_INPUT, boost: true };
  assert.equal(racer.energy, .5);
  for (let tick = 1; tick <= 12; tick++) step(boost, tick);
  assert.ok(racer.vx > TOP_SPEED);
  assert.equal(racer.boosting, true);
  assert.equal(racer.throttle, true);
  assert.equal(racer.trail.length, 0);
  assert.equal(racer.armed, true);

  for (let tick = 13; tick <= 66; tick++) step(boost, tick);
  assert.equal(racer.energy, 0);
  for (let tick = 67; tick <= 140; tick++) step(boost, tick);
  assert.ok(racer.energy > 0);
  assert.equal(racer.boostLocked, true);
  assert.equal(racer.recharging, false);
  step(IDLE_INPUT, 141);
  step({ ...boost, brake: true }, 142);
  assert.equal(racer.boosting, false);
  step(boost, 143);
  assert.equal(racer.boosting, true);
});

test("passive recharge waits 750 ms after boosting, while charging strips refill during the wait", () => {
  const racer = createRacer();
  updateRacer(racer, { ...IDLE_INPUT, boost: true }, 1, STEP);
  const spent = racer.energy;
  updateRacer(racer, IDLE_INPUT, 1.74, STEP);
  assert.equal(racer.energy, spent);
  const strip = defaultTrack.rechargeStrips[0];
  const onStrip = { ...racer, ...strip, vx: strip.cos * 120, vy: strip.sin * 120 };
  updateRacer(onStrip, IDLE_INPUT, 1.74, STEP);
  assert.ok(onStrip.energy > spent && onStrip.recharging);
  updateRacer(racer, IDLE_INPUT, 1.75, STEP);
  assert.ok(racer.energy > spent);
});

test("engine throttle builds and fades over several ticks, with residual thrust after release", () => {
  const create = () => createRacer(0, 0, dragTest);
  const racer = create();
  const accelerator = { ...IDLE_INPUT, throttle: true };
  updateRacer(racer, accelerator, STEP, STEP, [], dragTest);
  assert.ok(racer.engineThrottle > 0 && racer.engineThrottle < .3);
  for (let tick = 2; tick <= 5; tick++) updateRacer(racer, accelerator, tick * STEP, STEP, [], dragTest);
  assert.ok(racer.engineThrottle > .99);
  const beforeRelease = racer.vx;
  updateRacer(racer, IDLE_INPUT, 6 * STEP, STEP, [], dragTest);
  assert.ok(racer.engineThrottle > .7 && racer.engineThrottle < 1);
  assert.ok(racer.vx > beforeRelease);
  for (let tick = 7; tick <= 12; tick++) updateRacer(racer, IDLE_INPUT, tick * STEP, STEP, [], dragTest);
  assert.equal(racer.engineThrottle, 0);
});

test("accelerator brakes above normal top speed on the first tick, while coasting carries speed", () => {
  const atSpeed = () => Object.assign(createRacer(0, 0, dragTest), { vx: 660 });
  const coast = atSpeed();
  const accelerator = atSpeed();
  updateRacer(accelerator, { ...IDLE_INPUT, throttle: true }, STEP, STEP, [], dragTest);
  updateRacer(coast, IDLE_INPUT, STEP, STEP, [], dragTest);
  assert.ok(accelerator.engineThrottle < .3);
  assert.ok(accelerator.vx < coast.vx - 15);
  for (let tick = 2; tick <= 60; tick++) updateRacer(coast, IDLE_INPUT, tick * STEP, STEP, [], dragTest);
  assert.ok(coast.vx > 585 && coast.vx < 600);
});

test("circuits and missions use identical overdrive and passive recharge for the same pilot and inputs", () => {
  const mission = flightMissions[0];
  const course = { ...defaultTrack, rechargeStrips: [], speedPads: [] };
  const circuit = Object.assign(createRacer(3, 0, course), { x: 490, y: 812, angle: 0, vx: 440, energy: .17 });
  const challenge = Object.assign(createRacer(3, 0, mission), { x: 0, y: 540, angle: 0, vx: 440, energy: .17 });
  let peak = 0;
  for (let tick = 1; tick <= 60; tick++) {
    const input = { ...IDLE_INPUT, boost: tick <= 23, throttle: tick > 45 };
    updateRacer(circuit, input, tick * STEP, STEP, [], course);
    updateRacer(challenge, input, tick * STEP, STEP, [], mission);
    assert.equal(circuit.vx, challenge.vx, `speed at tick ${tick}`);
    assert.equal(circuit.energy, challenge.energy, `energy at tick ${tick}`);
    assert.equal(circuit.boosting, challenge.boosting, `boost at tick ${tick}`);
    peak = Math.max(peak, challenge.vx);
  }
  assert.equal(peak, 642);
  assert.equal(challenge.energy, 0);
});

test("checkpoint resets preserve energy and its timers in both modes", () => {
  for (const course of [defaultTrack, flightMissions[0]]) {
    const racer = Object.assign(createRacer(0, 0, course), { energy: 0, energyBlockedUntil: 2, energyRechargeAt: 1.5 });
    updateRacer(racer, { ...IDLE_INPUT, reset: true }, 1, STEP, [], course);
    assert.equal(racer.energy, 0);
    assert.equal(racer.energyBlockedUntil, 2);
    assert.equal(racer.energyRechargeAt, 1.5);
    updateRacer(racer, IDLE_INPUT, 1.9, STEP, [], course);
    assert.equal(racer.energy, 0);
    updateRacer(racer, IDLE_INPUT, 2, STEP, [], course);
    assert.ok(racer.energy > 0);
  }
});

test("multiplayer predicts boost and the authoritative snapshot confirms the same charge and velocity", () => {
  const members = [{ id: "self", name: "Moss", pilot: 2 }];
  const server = createAuthoritativeRace({ id: "race", start: 0, startAt: 0, members });
  const client = createNetworkRace({ id: server.id, start: 0, grid: server.grid, members, selfId: "self" });
  client.receiveSnapshot(structuredClone(server.snapshot()));
  const now = 10.01 * TICK_MS;
  const predicted = client.advance(now, STEP, () => ({ ...IDLE_INPUT, boost: true })).player;
  assert.equal(predicted.boosting, true);
  client.flushInputs(message => {
    assert.ok(message.frames.every(frame => frame.input.boost));
    server.receive("self", message.frames);
    return true;
  });
  server.advance((10.01 + INPUT_BUFFER_TICKS) * TICK_MS);
  const confirmed = structuredClone(server.snapshot());
  assert.equal(confirmed.states.self.energy, predicted.energy);
  assert.equal(confirmed.states.self.vx, predicted.vx);
  client.receiveSnapshot(confirmed);
  assert.equal(client.advance(now, 0, () => IDLE_INPUT).player.energy, predicted.energy);
});

test("moving across a recharge strip restores boost faster than coasting elsewhere", () => {
  const strip = defaultTrack.rechargeStrips[0];
  const moving = { angle: strip.angle, vx: strip.cos * 120, vy: strip.sin * 120 };
  const onStrip = Object.assign(createRacer(), strip, moving);
  const offStrip = Object.assign(createRacer(), moving);
  const parked = Object.assign(createRacer(), strip);
  for (const racer of [onStrip, offStrip, parked]) updateRacer(racer, IDLE_INPUT, STEP, STEP);
  assert.equal(onStrip.recharging, true);
  assert.equal(parked.recharging, false);
  assert.equal(offStrip.recharging, false);
  assert.ok(onStrip.energy - .5 > (offStrip.energy - .5) * 10);
  assert.equal(parked.energy, offStrip.energy);
});

test("a heavy wall impact drains more boost than a scrape and blocks recharge temporarily", () => {
  const atWall = { x: 748, y: 857 + defaultTrack.radius + 20, angle: Math.PI / 2 };
  const scrape = Object.assign(createRacer(), atWall, { vy: 100 });
  const heavy = Object.assign(createRacer(), atWall, { vy: 260 });
  updateRacer(scrape, IDLE_INPUT, 1, STEP);
  updateRacer(heavy, IDLE_INPUT, 1, STEP);
  assert.equal(scrape.impactSeverity, 1);
  assert.equal(heavy.impactSeverity, 2);
  assert.ok(Math.sin(heavy.impactAngle) > .98);
  assert.ok(scrape.energy - heavy.energy > .23);
  const remaining = heavy.energy;
  const strip = defaultTrack.rechargeStrips[0];
  const moveToStrip = () => Object.assign(heavy, strip, { vx: strip.cos * 120, vy: strip.sin * 120 });
  moveToStrip();
  updateRacer(heavy, IDLE_INPUT, 2, STEP);
  assert.equal(heavy.energy, remaining);
  assert.equal(heavy.recharging, false);
  moveToStrip();
  updateRacer(heavy, IDLE_INPUT, 2.5, STEP);
  assert.ok(heavy.energy > remaining);
  assert.equal(heavy.recharging, true);
});
