import { defaultTrack, getTrack } from "./tracks.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { createAuthoritativeRace } from "./authoritative.mjs";
import { angleDelta, STEP } from "./circuit.mjs";
import { IDLE_INPUT, INPUT_BUFFER_TICKS, TICK_MS } from "./netcode.mjs";
import { createNetworkRace } from "./network-race.mjs";

const { nearestTrack, pointAt } = defaultTrack;
const members = [{ id: "host", pilot: 0, name: "Nova" }, { id: "peer", pilot: 1, name: "Ember" }];
const thrust = { ...IDLE_INPUT, throttle: true };
const timeAt = tick => (tick + .01) * TICK_MS;

function setup(racers = members, course = defaultTrack) {
  const server = createAuthoritativeRace({ id: "race", start: 0, startAt: 0, members: racers, course });
  const client = createNetworkRace({ id: server.id, start: 0, grid: server.grid, members: racers, selfId: "host", course });
  client.receiveSnapshot(structuredClone(server.snapshot()));
  return { server, client };
}

function sameMotion(left, right) {
  for (const field of ["x", "y", "vx", "vy", "angle", "engineThrottle", "progress", "laps", "finish", "wrecks"]) {
    assert.equal(left[field], right[field], field);
  }
}

test("late input is corrected by rolling back to the confirmed tick and replaying later inputs", () => {
  const { server, client } = setup();
  const predicted = client.advance(timeAt(3), STEP, () => thrust).player;
  assert.ok(predicted.vx > 0 && predicted.engineThrottle > 0,
    "movement must begin before the server has sent feedback");
  const packets = [];
  client.flushInputs(packet => { packets.push(packet); return true; });
  assert.deepEqual(packets[0].frames.map(frame => frame.tick), [1, 2, 3]);

  server.advance(timeAt(1 + INPUT_BUFFER_TICKS));
  server.receive("host", packets[0].frames);
  const confirmed = structuredClone(server.snapshot());
  assert.equal(confirmed.states.host.vx, 0);
  client.receiveSnapshot(confirmed);

  const replayed = client.advance(timeAt(3), 0, () => assert.fail("read fresh input during replay")).player;
  assert.ok(replayed.vx > 0 && replayed.vx < predicted.vx);
  server.advance(timeAt(3 + INPUT_BUFFER_TICKS));
  const settled = client.advance(timeAt(3), 0, () => IDLE_INPUT);
  sameMotion(settled.player, server.snapshot().states.host);
  assert.ok(Math.abs(settled.renderPlayer.x - predicted.x) < 0.01, "small corrections should ease in visually");

  client.receiveSnapshot(structuredClone(server.snapshot()));
  client.receiveSnapshot(confirmed);
  sameMotion(client.advance(timeAt(3), 0, () => IDLE_INPUT).player, server.snapshot().states.host);
  client.flushInputs(() => assert.fail("acknowledged inputs were sent again"));
});

test("two clients converge on server movement under variable input and snapshot delays", () => {
  const { server, client } = setup();
  const peer = createNetworkRace({ id: server.id, start: 0, grid: server.grid, members, selfId: "peer" });
  const clients = [["host", client], ["peer", peer]];
  const packets = [];
  const replies = [];
  for (let clock = 1; clock <= 300 + INPUT_BUFFER_TICKS + 8; clock++) {
    if (clock <= 300) {
      for (const [id, racer] of clients) {
        const steer = id === "host" ? .33 : -.27;
        racer.advance(timeAt(clock), STEP, () => ({ ...thrust, turn: steer * (clock % 50 < 25 ? 1 : -1) }));
        racer.flushInputs(message => {
          packets.push({ id, message, due: clock + 1 + (clock * 7 % 5) });
          return true;
        });
      }
    }
    for (const packet of packets.filter(packet => packet.due === clock)) {
      server.receive(packet.id, packet.message.frames);
    }
    const snapshot = server.advance(timeAt(Math.min(clock, 300 + INPUT_BUFFER_TICKS)));
    if (snapshot) replies.push({ value: structuredClone(snapshot), due: clock + 1 + (clock % 4) });
    for (const reply of replies.filter(reply => reply.due === clock)) {
      for (const [, racer] of clients) racer.receiveSnapshot(reply.value);
    }
  }
  const final = server.snapshot();
  assert.equal(final.tick, 300);
  for (const [id, racer] of clients) {
    const frame = racer.advance(timeAt(300), 0, () => IDLE_INPUT);
    sameMotion(frame.player, final.states[id]);
    const opponent = id === "host" ? "peer" : "host";
    assert.equal(frame.rivals[0].progress, final.states[opponent].progress);
  }
});

test("only confirmation completes a network race", () => {
  const { server, client } = setup([members[0]]);
  let result;
  for (let tick = 1; tick < 3400 && !result; tick++) {
    const state = structuredClone(server.snapshot()).states.host;
    const ahead = pointAt(nearestTrack(state.x, state.y).progress + 72);
    const aim = Math.atan2(ahead.y - state.y, ahead.x - state.x);
    const angle = Math.abs(angleDelta(state.angle, aim));
    const drive = () => ({ ...IDLE_INPUT, aim, throttle: angle < .65, brake: angle > 1 });
    const local = client.advance(timeAt(tick), STEP, drive);
    assert.equal(local.justEnded, false);
    client.flushInputs(packet => { server.receive("host", packet.frames); return true; });
    const snapshot = server.advance(timeAt(tick + INPUT_BUFFER_TICKS));
    if (snapshot) {
      assert.equal(client.result, null);
      client.receiveSnapshot(structuredClone(snapshot));
      result = client.result;
    }
  }
  assert.ok(result && server.finished());
  assert.equal(result.laps, 3);
  assert.equal(result.lapTimes.length, 3);
  assert.ok(result.lapTimes.every(lap => lap.sectors.length === 3));
  assert.deepEqual(result.lapTimes, server.snapshot().states.host.lapTimes);
  const frame = client.advance(timeAt(server.snapshot().tick), STEP, () => IDLE_INPUT);
  assert.equal(frame.justEnded, true);
  assert.equal(frame.player.finish, server.snapshot().states.host.finish);
  assert.equal(client.advance(timeAt(server.snapshot().tick), STEP, () => IDLE_INPUT).justEnded, false);
});

test("missing inputs release steering and do not repeat one-shot actions", () => {
  const { server } = setup([members[0]]);
  server.receive("host", [
    { tick: 1, input: { ...thrust, turn: 1, reset: true } },
    { tick: 9000, input: thrust },
  ]);
  for (let tick = 1; tick <= 15; tick++) server.advance(timeAt(tick + INPUT_BUFFER_TICKS));
  const first = structuredClone(server.snapshot().states.host);
  assert.ok(first.x > 400);
  assert.equal(first.recoveryUntil, STEP + 1.2);
  assert.ok(first.engineThrottle > 0 && first.engineThrottle < 1);
  for (let tick = 16; tick <= 25; tick++) server.advance(timeAt(tick + INPUT_BUFFER_TICKS));
  const last = server.snapshot().states.host;
  assert.equal(last.engineThrottle, 0);
  assert.equal(last.throttle, false);
  assert.equal(last.recoveryUntil, first.recoveryUntil);
  assert.equal(last.angle, first.angle);
});

test("polarity switches once and stays synchronized after the authority fills missing inputs", () => {
  const { server, client } = setup([members[0]], getTrack("periapsis"));
  const first = client.advance(timeAt(1), STEP, () => ({ ...IDLE_INPUT, polarity: true }));
  assert.equal(first.player.polarity, "amber");
  client.flushInputs(packet => {
    server.receive("host", packet.frames);
    return true;
  });
  server.advance(timeAt(9 + INPUT_BUFFER_TICKS));
  const snapshot = structuredClone(server.snapshot());
  assert.equal(snapshot.states.host.polarity, "amber");
  client.receiveSnapshot(snapshot);
  assert.equal(client.advance(timeAt(10), STEP, () => IDLE_INPUT).player.polarity, "amber");
});

test("the authority and local prediction agree across Kepler's takeoff and landing", () => {
  const course = getTrack("kepler");
  const ramp = course.gaps[0];
  const racers = [members[0]];
  const server = createAuthoritativeRace({ id: "race", start: 0, startAt: 0, members: racers, course });
  const before = ramp.start - 2;
  const lateral = -19;
  const state = server.snapshot().states.host;
  Object.assign(state, {
    x: ramp.x + ramp.cos * before - ramp.sin * lateral,
    y: ramp.y + ramp.sin * before + ramp.cos * lateral,
    angle: ramp.angle, vx: ramp.cos * 570, vy: ramp.sin * 570, nextGate: 2, crossed: 2,
  });
  const client = createNetworkRace({
    id: server.id, start: 0, grid: server.grid, members: racers, selfId: "host", course,
  });
  client.receiveSnapshot(structuredClone(server.snapshot()));
  let tookOff = false;
  for (let tick = 1; tick <= 30; tick++) {
    const predicted = client.advance(timeAt(tick), STEP, () => IDLE_INPUT).player;
    client.flushInputs(packet => {
      server.receive("host", packet.frames);
      return true;
    });
    server.advance(timeAt(tick + INPUT_BUFFER_TICKS));
    const confirmed = server.snapshot().states.host;
    tookOff ||= Boolean(confirmed.jump);
    assert.deepEqual(predicted.jump, confirmed.jump);
    assert.equal(predicted.fall, null);
    sameMotion(predicted, confirmed);
  }
  assert.equal(tookOff, true);
  assert.equal(server.snapshot().states.host.jump, null);
});

test("the authoritative simulation applies one pilot's hazard to a rival", () => {
  const { server } = setup();
  for (let tick = 1; tick <= 600; tick++) {
    const { states } = server.snapshot();
    for (const member of members) {
      const racer = states[member.id];
      const ahead = pointAt(nearestTrack(racer.x, racer.y).progress + 72);
      const aim = Math.atan2(ahead.y - racer.y, ahead.x - racer.x);
      const angle = Math.abs(angleDelta(racer.angle, aim));
      server.receive(member.id, [{
        tick, input: { aim, throttle: angle < .65 && (member.id === "host" || tick > 16),
          brake: angle > 1, power: member.id === "host" && racer.armed },
      }]);
    }
    server.advance(timeAt(tick + INPUT_BUFFER_TICKS));
    if (server.snapshot().states.peer.wrecks > 0) {
      assert.equal(server.snapshot().states.host.wrecks, 0);
      assert.ok(server.snapshot().states.peer.recoveryUntil > tick * STEP);
      return;
    }
  }
  assert.fail("the trailing pilot should hit the host's server-owned trail");
});
