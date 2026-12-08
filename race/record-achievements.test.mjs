import assert from "node:assert/strict";
import test from "node:test";
import { createTrackRecords, recordAchievements } from "./records.mjs";

const lap = duration => ({ duration, sectors: [duration / 3, duration / 3, duration / 3] });

test("a first completed time trial earns both records", () => {
  const before = { finish: null, lap: null };
  const run = { finish: 24, lap: lap(7.7) };
  assert.deepEqual(recordAchievements(before, run, run), { race: true, lap: true });
});

test("a lap saved during the race is still a new record on the results screen", () => {
  const storage = new Map();
  const records = createTrackRecords((key, value) => value === undefined ? storage.get(key) : storage.set(key, value));
  records.save("kepler", { finish: 36, lap: lap(11) });
  const before = records.read("kepler");
  const improved = lap(10.4);
  records.save("kepler", { lap: improved });
  const run = { finish: null, lap: improved };
  assert.deepEqual(recordAchievements(before, run, records.save("kepler", run)), { race: false, lap: true });
});

test("race-only records, ties, and a faster record from another tab are distinguished", () => {
  const before = { finish: 24, lap: lap(7.5) };
  const run = { finish: 23.5, lap: lap(7.5) };
  assert.deepEqual(recordAchievements(before, run, run), { race: true, lap: false });
  assert.deepEqual(recordAchievements(before, before, before), { race: false, lap: false });
  assert.deepEqual(recordAchievements(before, run, { finish: 23, lap: lap(7) }), { race: false, lap: false });
});
