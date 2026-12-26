import test from "node:test";
import assert from "node:assert/strict";
import { tracks, bonusTracks } from "./tracks.mjs";
import { missions } from "./missions.mjs";
import { planLandmarks } from "./districts.mjs";

test("every original circuit has two kinds of landmark clear of all road sections", () => {
  for (const track of tracks) {
    const sites = planLandmarks(track);
    assert.deepEqual(planLandmarks(track), sites);
    assert.equal(new Set(sites.map(s => s.variant)).size, 2, track.name);
    assert.ok(sites.length >= 10, track.name);
    for (const site of sites) {
      assert.ok(track.nearestTrack(site.x, site.y).distance >= track.radius + 92, track.name);
    }
  }
});

test("bonus circuits and missions keep their own backdrops", () => {
  for (const track of [...bonusTracks, ...missions]) assert.deepEqual(planLandmarks(track), []);
});
