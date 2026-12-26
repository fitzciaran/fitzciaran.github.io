import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { tracks } from "./race/tracks.mjs";
import { driveCircuit, circuitRoutes } from "./scripts/drive-circuit.mjs";
import { verifyRun } from "./server/verify.mjs";

const drive = (course, tier = 0) => driveCircuit(course, circuitRoutes[course.id][tier]);

test("controls reproduce every circuit and reject invalid or incomplete runs", () => {
  for (const course of tracks) {
    const { submission, player } = drive(course);
    const { ms, ghost } = verifyRun(JSON.parse(JSON.stringify(submission)));
    assert.equal(ms, Math.floor(player.finish * 1000));
    assert.equal(ghost.checkpointTimes.length, 37);
    assert.equal(ghost.checkpointTimes.at(-1), ms);
    assert.equal(ghost.frames.at(-1)[0], ms);
    assert.ok(ghost.frames.every(([t], i) => !i || t > ghost.frames[i - 1][0]));
    assert.equal(verifyRun({ ...submission, inputs: submission.inputs.slice(0, -1) }), null);
    assert.equal(verifyRun({ ...submission, pilot: 99 }), null);
    submission.inputs[0][0] = 0;
    assert.equal(verifyRun(submission), null);
  }
});

test("shared records survive restart, protect callsigns, rank ties and replace ghosts only on improvement", async t => {
  const dir = await mkdtemp(join(tmpdir(), "slipstream-"));
  let child;
  async function stop() {
    if (child && child.exitCode === null && !child.killed) {
      const closed = once(child, "close");
      child.kill();
      await closed;
    }
  }
  t.after(async () => { await stop(); await rm(dir, { recursive: true, force: true, maxRetries: 3 }); });
  async function start() {
    child = spawn(process.execPath, [fileURLToPath(new URL("./serve.mjs", import.meta.url))], {
      env: { ...process.env, HOST: "127.0.0.1", PORT: "0", LEADERBOARD_DB: join(dir, "test.sqlite"), GAME_ORIGIN: "https://game.example" },
    });
    const [line] = await once(child.stdout, "data");
    return line.toString().match(/http:\/\/127\.0\.0\.1:\d+\//)[0];
  }
  let url = await start();
  async function call(path, token, body, expected = 200) {
    const headers = { origin: "https://game.example", "content-type": "application/json" };
    if (token) headers.authorization = "Bearer " + token.repeat(64);
    const response = await fetch(url + "api/" + path, { method: body ? "POST" : "GET", headers, body: body && JSON.stringify(body) });
    assert.equal(response.headers.get("access-control-allow-origin"), headers.origin);
    const data = await response.json();
    assert.equal(response.status, expected, data.error);
    assert.ok(!JSON.stringify(data).includes("owner"));
    return data;
  }
  const course = tracks[0];
  const slow = drive(course, 2).submission;
  const fast = drive(course).submission;
  await call("pilots", "a", { name: "One" });
  await call("pilots", "b", { name: "ONE" }, 400);
  await call("runs", null, { ...fast, name: "X" }, 401);
  await call("runs", "a", { name: "One", track: course.id, ms: 1 }, 400);
  const a = await call("runs", "a", { ...slow, name: "One", ms: 1 });
  assert.ok(a.me.ms > 20000);
  assert.equal((await call("board")).total, 0);
  const b = await call("runs", "b", { ...fast, name: "Two" });
  const first = await call("board?track=faraday", "a");
  assert.equal(first.me.place, 2);
  assert.deepEqual(first.me.setup, slow.setup);
  assert.equal(first.ahead.player, b.me.player);
  assert.equal(first.profile.finished, 1);
  assert.equal((await call("runs", "a", { ...fast, name: "One" })).improved, true);
  assert.equal((await call("runs", "a", { ...slow, name: "One" })).improved, false);
  assert.deepEqual((await call("board?track=faraday")).rows.map(r => r.place), [1, 1]);
  let sum = b.me.ms;
  for (const track of tracks.slice(1)) {
    const result = await call("runs", "a", { ...drive(track).submission, name: "One" });
    sum += result.me.ms;
  }
  await stop();
  url = await start();
  const overall = await call("board", "a");
  assert.deepEqual(overall.rows[0].runs.find(run => run.track === course.id).setup, fast.setup);
  assert.equal(overall.total, 1);
  assert.equal(overall.me.ms, sum);
  assert.equal(overall.profile.finished, tracks.length);
  const replay = await call("ghost?track=faraday&player=" + a.me.player);
  assert.equal(replay.name, "One");
  assert.equal(replay.ghost.finishMs, b.me.ms);
  assert.deepEqual(replay.ghost, JSON.parse(JSON.stringify(verifyRun(fast).ghost)));
});
