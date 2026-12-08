import assert from "node:assert/strict";
import test from "node:test";
import { createAuthoritativeRace } from "./authoritative.mjs";
import { createRacer, raceEnded, resolveShipContact, STEP, updateRacer } from "./circuit.mjs";
import { IDLE_INPUT, INPUT_BUFFER_TICKS, TICK_MS } from "./netcode.mjs";
import { createNetworkRace } from "./network-race.mjs";
import { statsForPilot } from "./pilots.mjs";
import { raceOrder } from "./session.mjs";
import { defaultTrack } from "./tracks.mjs";

test("pilot stats change acceleration and speed on identical starts", () => {
  const moss = Object.assign(createRacer(2), { x: 470, y: 855, angle: 0 });
  const violet = Object.assign(createRacer(3), { x: 470, y: 855, angle: 0 });
  for (let step = 1; step <= 20; step++) {
    for (const ship of [moss, violet]) updateRacer(ship, { ...IDLE_INPUT, throttle: true }, step * STEP, STEP);
  }
  assert.ok(violet.vx > moss.vx);
  assert.ok(statsForPilot(moss.pilot).topSpeed > statsForPilot(violet.pilot).topSpeed);
  assert.ok(statsForPilot(1).boostSpeed > statsForPilot(moss.pilot).boostSpeed);
});

test("the heavier ship takes less recoil and loses less energy in the same collision", () => {
  const moss = Object.assign(createRacer(2), { x: 750, y: 855, vx: 280, energy: 1 });
  const violet = Object.assign(createRacer(3), { x: 779, y: 855, vx: 0, energy: 1 });
  const totalMomentum = () => moss.vx * statsForPilot(moss.pilot).weight + violet.vx * statsForPilot(violet.pilot).weight;
  const incoming = totalMomentum();
  resolveShipContact(moss, violet, 1);
  assert.ok(280 - moss.vx < violet.vx);
  assert.ok(moss.energy > violet.energy);
  assert.ok(Math.abs(totalMomentum() - incoming) < 1e-8);
  assert.ok(violet.x - moss.x >= 34);
  assert.equal(moss.eliminatedAt, null);
  assert.equal(moss.impactAngle, 0);
  assert.equal(violet.impactAngle, Math.PI);
});

test("a wall hit can empty the meter, but it takes another damaging hit to knock the ship out", () => {
  const atWall = { x: 748, y: 857 + defaultTrack.radius + 20, angle: Math.PI / 2, vy: 260 };
  const racer = Object.assign(createRacer(), atWall, { energy: .18 });
  updateRacer(racer, IDLE_INPUT, 1, STEP);
  assert.equal(racer.energy, 0);
  assert.equal(raceEnded(racer), false);
  Object.assign(racer, atWall);
  updateRacer(racer, IDLE_INPUT, 1.1, STEP);
  assert.equal(raceEnded(racer), false, "the same ongoing hit should not count twice");
  Object.assign(racer, atWall);
  updateRacer(racer, IDLE_INPUT, 1.5, STEP);
  assert.equal(racer.eliminatedAt, 1.5);
  assert.equal(racer.eliminatedBy, "wall");
  assert.equal(racer.finish, null);

  const wreck = { x: racer.x, y: racer.y, energy: racer.energy };
  updateRacer(racer, { ...IDLE_INPUT, boost: true, reset: true }, 4, STEP);
  assert.deepEqual({ x: racer.x, y: racer.y, energy: racer.energy }, wreck);
});

test("an empty ship is knocked out by a rival only after server confirmation", () => {
  const members = [{ id: "moss", name: "Moss", pilot: 2 }, { id: "violet", name: "Violet", pilot: 3 }];
  const server = createAuthoritativeRace({ id: "race", start: 0, startAt: 0, members });
  const { states } = server.snapshot();
  Object.assign(states.moss, { x: 745, y: 855, vx: 300, angle: 0 });
  Object.assign(states.violet, { x: 783, y: 855, vx: 0, angle: 0, energy: 0, energyRechargeAt: .45 });

  const client = createNetworkRace({ id: server.id, start: 0, grid: server.grid, members, selfId: "violet" });
  client.receiveSnapshot(structuredClone(server.snapshot()));
  assert.equal(client.advance(1.1 * TICK_MS, STEP, () => IDLE_INPUT).justEnded, false);
  assert.equal(client.result, null);

  const snapshot = server.advance((1.1 + INPUT_BUFFER_TICKS) * TICK_MS);
  assert.equal(snapshot.states.violet.eliminatedBy, "ship");
  assert.equal(snapshot.states.violet.eliminatedAt, STEP);
  assert.equal(server.finished(), false);
  client.receiveSnapshot(structuredClone(snapshot));
  const frame = client.advance(1.1 * TICK_MS, STEP, () => IDLE_INPUT);
  assert.equal(frame.justEnded, true);
  assert.equal(frame.player.eliminatedAt, STEP);
  assert.equal(frame.renderPlayer.eliminatedAt, STEP);
  server.remove("moss");
  assert.equal(server.finished(), true);
});

test("standings place finishers first and knockouts below active racers", () => {
  const finished = Object.assign(createRacer(), { finish: 30 });
  const running = Object.assign(createRacer(), { progress: 400 });
  const firstOut = Object.assign(createRacer(), { eliminatedAt: 16, progress: 800 });
  const lastOut = Object.assign(createRacer(), { eliminatedAt: 20, progress: 600 });
  assert.deepEqual(raceOrder(firstOut, [lastOut, running, finished]), [finished, running, lastOut, firstOut]);
});
