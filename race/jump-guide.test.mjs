import test from "node:test";
import assert from "node:assert/strict";
import { allTracks, getTrack } from "./tracks.mjs";
import { missions } from "./missions.mjs";
import { jumpApproach, updateJump } from "./mission-physics.mjs";

function approach(course, forward, sideways = 0, offset = 0) {
  const gap = course.gaps[0];
  const cos = gap.cos ?? 1, sin = gap.sin ?? 0;
  const along = gap.start - 75;
  const across = offset - (gap.offset ?? 0);
  return {
    x: (gap.x ?? 0) + along*cos - across*sin, y: gap.y + along*sin + across*cos,
    vx: forward*cos - sideways*sin, vy: forward*sin + sideways*cos,
    progress: course.open ? 0 : gap.progress + along,
  };
}

for (const course of [...allTracks, ...missions].filter(t => t.gaps.length)) {
  test(course.name + " jump preview agrees with unsteered flight on both sides of the cutoff", () => {
    const gap = course.gaps[0];
    const minimum = (gap.end - gap.start) / gap.flightTime;
    for (const speed of [minimum - 5, minimum + 5]) {
      const racer = approach(course, speed, 0, gap.width ? 36 : 0);
      const guide = jumpApproach(course, racer);
      assert.equal(guide.minimum, Math.ceil(minimum));
      assert.equal(guide.state, speed < minimum ? "short" : "ready");
      const dt = 1 / 120;
      for (let frame = 1; frame <= 100 && !racer.touchdown && !racer.fall; frame++) {
        const { x, y } = racer;
        racer.x += racer.vx * dt;
        racer.y += racer.vy * dt;
        updateJump(racer, x, y, course.nearestTrack(racer.x, racer.y), course, frame * dt, dt);
        if (racer.jump) assert.equal(jumpApproach(course, racer), undefined);
      }
      assert.equal(Boolean(racer.touchdown), guide.state === "ready");
      assert.equal(Boolean(racer.fall), guide.state === "short");
    }
  });
}

test("ramp cues distinguish a bypass, sideways drift and a reversed ship on later laps", () => {
  const course = getTrack("lantern-gate");
  const racer = approach(course, 520, 0, -30);
  racer.progress += 2 * course.length;
  assert.equal(jumpApproach(course, racer).state, "bypass");
  assert.equal(jumpApproach(course, approach(course, 520, 135, 36)).state, "align");
  assert.equal(jumpApproach(course, approach(course, -200)), undefined);
  assert.equal(jumpApproach(course, { ...racer, missedGate: true }), undefined);
  assert.equal(jumpApproach(course, { ...racer, finish: 40 }), undefined);
});
