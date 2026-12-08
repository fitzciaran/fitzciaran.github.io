import { createRacer } from "./race/circuit.mjs";
import { getTrack } from "./race/tracks.mjs";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { WebSocket } from "ws";

function peer(url) {
  const socket = new WebSocket(url);
  const messages = [];
  socket.on("message", data => messages.push(JSON.parse(data)));
  return {
    socket,
    ready: once(socket, "open"),
    post: message => socket.send(JSON.stringify(message)),
    async receive(type, matches = () => true) {
      for (let i = 0; i < 200; i++) {
        const index = messages.findIndex(message => message.type === type && matches(message));
        if (index !== -1) return messages.splice(index, 1)[0];
        await new Promise(resolve => setTimeout(resolve, 20));
      }
      assert.fail("Timed out waiting for " + type);
    },
  };
}

test("room members share the starting grid and race state, and a guest can become host", { timeout: 25_000 }, async t => {
  const server = spawn(process.execPath, [fileURLToPath(new URL("./serve.mjs", import.meta.url))], {
    env: { ...process.env, HOST: "127.0.0.1", PORT: "0" },
  });
  t.after(() => server.kill());
  const [output] = await once(server.stdout, "data");
  const url = output.toString().match(/http:\/\/127\.0\.0\.1:\d+\//)?.[0];
  assert.ok(url);
  assert.equal((await fetch(url)).status, 200);
  assert.equal((await fetch(new URL("classic.html", url))).status, 200);

  const endpoint = url.replace(/^http/, "ws") + "race-socket";
  const host = peer(endpoint);
  const guest = peer(endpoint);
  t.after(() => { guest.socket.terminate(); host.socket.terminate(); });
  await Promise.all([host.ready, guest.ready]);
  guest.post({ type: "join", code: "00000" });
  assert.match((await guest.receive("notice")).text, /not found/);
  host.post({ type: "create", name: "Host", pilot: 1, track: "missing" });
  assert.match((await host.receive("notice")).text, /Circuit not found/);
  host.post({ type: "create", name: "Host", pilot: 1, track: "umbra-docks" });
  const hostId = (await host.receive("joined")).id;
  const { code, track } = await host.receive("roster");
  assert.equal(track, "umbra-docks");
  guest.post({ type: "join", code, name: "Guest", pilot: 2, track: "periapsis" });
  const guestId = (await guest.receive("joined")).id;
  await host.receive("roster", message => message.players.length === 2);
  const guestRoom = await guest.receive("roster", message => message.players.length === 2);
  assert.equal(guestRoom.track, track);

  host.post({ type: "start" });
  const start = await host.receive("start");
  assert.deepEqual(await guest.receive("start"), start);
  assert.deepEqual(start.grid, [hostId, guestId]);
  assert.equal(start.track, track);
  assert.ok(start.start > Date.now());

  const gridSnapshot = await guest.receive("snapshot");
  assert.equal(gridSnapshot.tick, 0);
  assert.deepEqual(Object.keys(gridSnapshot.states), [hostId, guestId]);
  assert.deepEqual(gridSnapshot.states[hostId], createRacer(1, 0, getTrack(track)));

  host.post({ type: "state", race: start.id, state: { x: 9000, laps: 3, finish: 0 } });
  host.post({ type: "inputs", race: "old-race", frames: [{ tick: 1, input: { turn: -1 } }] });
  host.post({ type: "inputs", race: start.id, frames: Array.from({ length: 16 }, (_, index) => ({
    tick: index + 1, input: { throttle: true, turn: 0, x: 9000, finish: 0 },
  })) });
  const remote = await guest.receive("snapshot", message => message.tick >= 9);
  const mirrored = await host.receive("snapshot", message => message.tick === remote.tick);
  assert.deepEqual(remote, mirrored);
  const hostState = remote.states[hostId];
  const guestState = remote.states[guestId];
  assert.ok(hostState.x > gridSnapshot.states[hostId].x);
  assert.ok(hostState.x < 1000);
  assert.equal(hostState.angle, gridSnapshot.states[hostId].angle);
  assert.equal(hostState.finish, null);
  assert.equal(guestState.x, gridSnapshot.states[guestId].x);

  host.post({ type: "leave" });
  const afterLeave = await guest.receive("roster", message => message.host === guestId);
  assert.deepEqual(afterLeave.players.map(player => player.name), ["Guest"]);
  assert.equal(afterLeave.running, true);
  const afterLeaveState = await guest.receive("snapshot", message => !message.states[hostId]);
  assert.equal(afterLeaveState.states[guestId].finish, null);
});
