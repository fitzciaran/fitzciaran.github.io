import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { allTracks, bonusTracks } from "./tracks.mjs";
import { makeBackdrop } from "./districts.mjs";
import { artRevision, bonusTerrain, part, parts, relief } from "./relief.mjs";

test("the course roster loads shared bakes once and falls back until decode succeeds", async t => {
  const requests = [];
  const original = globalThis.Image;
  globalThis.Image = class {
    decode() {
      requests.push(this.src);
      return this.src.pathname.endsWith("race-works.webp") ? Promise.reject(new Error("offline")) : Promise.resolve();
    }
  };
  t.after(() => {
    if (original) globalThis.Image = original;
    else delete globalThis.Image;
  });
  assert.deepEqual(Object.keys(bonusTerrain).sort(), bonusTracks.map(track => track.id).sort());
  for (const track of allTracks) makeBackdrop(track);
  assert.equal(artRevision, 0);
  assert.equal(relief(null, "city"), false);
  assert.equal(part(null, parts.rotor), false);
  await Promise.resolve();
  assert.equal(artRevision, requests.length - 1);
  assert.equal(part(null, parts.rotor), false);
  assert.equal(new Set(requests.map(url => url.href)).size, requests.length);
  for (const url of requests) {
    assert.equal(readFileSync(url).toString("ascii", 8, 12), "WEBP");
  }

  // Tile edges must meet on device pixels during a pan at either zoom.
  for (const scale of [.19, 1.37, 2.45]) {
    const left = -318.15, top = 33.25;
    const rects = [];
    const ctx = {
      globalAlpha: 1, save() {}, restore() {}, getTransform: () => ({ a: scale }),
      drawImage(tile, x, y, w, h) {
        assert.match(tile.src.pathname, /race-sea\.webp$/);
        const box = [(x-left)*scale, (y-top)*scale, w*scale, h*scale];
        for (const v of box) assert.ok(Math.abs(v-Math.round(v)) < 1e-6);
        rects.push(box.map(Math.round));
      },
    };
    assert.ok(relief(ctx, "sea", left, top, 1920/scale, 1080/scale, .5, 37));
    for (const [axis, extent] of [[0, 1920], [1, 1080]]) {
      const starts = [...new Set(rects.map(box => box[axis]))];
      const size = rects[0][axis+2];
      assert.ok(starts[0] <= 0 && starts.at(-1)+size >= extent);
      for (let i=1; i<starts.length; i++) assert.equal(starts[i]-starts[i-1], size);
    }
  }
});
