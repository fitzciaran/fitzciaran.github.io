import assert from "node:assert/strict";
import test from "node:test";
import { createRaceAudio, readAudioSettings } from "./audio.mjs";
import { createRacer, PICKUP_COOLDOWN } from "./circuit.mjs";

test("audio volumes are independent, persist at zero, and validate saved values", () => {
  let saved = JSON.stringify({ music: 2, effects: "bad" });
  const preferences = (_, value) => value === undefined ? saved : (saved = value);
  assert.deepEqual(readAudioSettings(preferences), { music: 1, effects: .65 });
  const audio = createRaceAudio(preferences);
  audio.setVolume("music", 0);
  audio.setVolume("effects", .48);
  assert.deepEqual(readAudioSettings(preferences), { music: 0, effects: .48 });
  saved = "corrupt";
  assert.deepEqual(readAudioSettings(preferences), { music: .36, effects: .65 });
});

function setupAudio(t) {
  const pitches = [];
  const node = {
    connect: () => node,
    gain: { setTargetAtTime() {}, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} },
  };
  let clock, schedule;
  class SilentAudioContext {
    constructor() { clock = this; }
    state = "running";
    currentTime = 0;
    sampleRate = 1;
    createGain() { return node; }
    createBiquadFilter() { return { ...node, frequency: {} }; }
    createBufferSource() { return { ...node, start() {}, stop() {} }; }
    createDynamicsCompressor() { return node; }
    createBuffer() { return { getChannelData: () => new Float32Array(1) }; }
    createOscillator() {
      return {
        connect: () => node, start() {}, stop() {}, detune: {},
        frequency: { setValueAtTime: pitch => pitches.push(pitch), exponentialRampToValueAtTime() {} },
      };
    }
  }
  globalThis.window = { AudioContext: SilentAudioContext, setInterval(callback) { schedule = callback; } };
  t.after(() => { delete globalThis.window; });
  const audio = createRaceAudio(() => null);
  function bar() {
    pitches.length = 0;
    for (let i = 0; i < 16; i++) {
      schedule();
      clock.currentTime += .15;
    }
    return pitches.join(",");
  }
  return { audio, pitches, bar };
}

test("pilot sound effects are distinct and respect mute and race state", t => {
  const { audio, pitches } = setupAudio(t);
  const signatures = new Set();
  for (let pilot = 0; pilot < 4; pilot++) {
    audio.selectPilot(pilot);
    assert.ok(pitches.length);
    signatures.add(pitches.splice(0).join(","));
  }
  assert.equal(signatures.size, 4);
  audio.setVolume("effects", 0);
  audio.selectPilot(0);
  audio.setVolume("effects", .5);
  audio.beginRace();
  audio.selectPilot(1);
  assert.deepEqual(pitches, []);
});

test("strip entry and confirmed trail pickups play distinct cues once per event", t => {
  const { audio, pitches } = setupAudio(t);
  audio.unlock();
  audio.beginRace();
  const confirmed = createRacer();
  const player = { ...confirmed, recharging: true, pickupReady: PICKUP_COOLDOWN + 1, armed: true };
  audio.updateRace("", player, confirmed, false);
  audio.updateRace("", player, confirmed, false);
  assert.deepEqual(pitches, [185, 370]);
  confirmed.pickupReady = player.pickupReady;
  audio.updateRace("", player, confirmed, false);
  audio.updateRace("", player, confirmed, false);
  assert.deepEqual(pitches, [185, 370, 659, 988, 1318]);
});

test("pilot instruments follow the menu clock independently of the selection effects", t => {
  const signatures = new Set();
  for (const index of [null, 0, 1, 2, 3]) {
    const { audio, bar } = setupAudio(t);
    audio.setVolume("effects", 0);
    audio.featurePilot(index);
    audio.unlock();
    signatures.add(bar());
    audio.setVolume("music", 0);
    assert.equal(bar(), "");
  }
  assert.equal(signatures.size, 5);
});

test("leaving the garage drops the featured layer without restarting the song", t => {
  const base = setupAudio(t);
  base.audio.unlock();
  const first = base.bar();
  const second = base.bar();
  const garage = setupAudio(t);
  garage.audio.unlock();
  garage.audio.featurePilot(1);
  assert.notEqual(garage.bar(), first);
  garage.audio.featurePilot(null);
  assert.equal(garage.bar(), second);
});

test("polarity changes and boost exhaustion play only on transitions", t => {
  const { audio, pitches } = setupAudio(t);
  audio.unlock();
  audio.beginRace();
  const ship = { ...createRacer(), polarity: "cyan", boosting: true };
  const frame = () => audio.updateRace("", ship, ship, false);
  frame();
  pitches.length = 0;
  Object.assign(ship, { polarity: "amber", boosting: false, energy: 0 });
  frame();
  frame();
  assert.deepEqual(pitches, [490, 184]);
  ship.polarity = "cyan";
  frame();
  assert.deepEqual(pitches, [490, 184, 490]);
});

test("final lap has its own signal and the finish silences further race events", t => {
  const { audio, pitches } = setupAudio(t);
  audio.unlock();
  audio.beginRace();
  const ship = createRacer();
  ship.laps = 1;
  audio.updateRace("", ship, ship, false);
  const first = pitches.splice(0);
  ship.laps++;
  audio.updateRace("", ship, ship, false);
  assert.notDeepEqual(pitches.splice(0), first);
  audio.updateRace("", ship, ship, true);
  ship.boosting = true;
  audio.updateRace("", ship, ship, false);
  assert.deepEqual(pitches, []);
});
