import { angleDelta, STEP } from "../race/circuit.mjs";
import { polarityZoneAt } from "../race/mission-physics.mjs";
import { IDLE_INPUT } from "../race/netcode.mjs";
import { createTimeTrial } from "../race/session.mjs";
import { courseOffset } from "../race/tracks.mjs";

// Steering lookahead, line bias, and optional overdrive override, in medal order.
export const circuitRoutes = {
  "copper-spine": [[255, 165], [195, 100], [75, 0]],
  "gantry-row": [[225, 100], [185, 0], [100, 0]],
  "breaker-span": [[225, 100], [185, 0], [75, 0]],
  masthead: [[250, 100], [185, 0], [100, 0]],
  "vulpine-orbit": [[255, 165], [185, 0], [100, 0]],
  "mirror-floe": [[230, 100], [185, 0], [150, 0]],
  "split-second": [[255, 100], [185, 0], [150, 0]],
  "lantern-gate": [[255, 165], [230, 0], [150, 0]],
  "lunar-mint": [[255, 165], [195, 100], [75, 0]],
  "echo-basin": [[255, 165], [185, 0], [50, 0]],
  "gate-nine": [[255, 165], [185, 0], [75, 0]],
  "zero-hour": [[220, 100], [185, 0], [50, 0]],
  "solar-speedway": [[255, 165], [150, 100], [75, 0]],
  "tidal-quay": [[255, 165], [185, 0], [50, 0]],
  "vector-park": [[225, 100], [185, 0], [50, 0]],
  "rift-ridge": [[255, 165], [185, 0], [100, 0]],
  faraday: [[155, 100], [185, 0], [85, 0]],
  kepler: [[195, 100], [156, 225, false], [57, 55, false]],
  periapsis: [[225, 100], [143, 165, false], [110, 0]],
  "ion-causeway": [[255, 165], [210, 0], [45, 110, false]],
  "cinder-switchback": [[195, 0, true], [150, 0], [45, 0]],
  "umbra-docks": [[210, 135], [150, 0], [95, 0]],
  "halo-run": [[255, 165], [255, 0], [100, 0]],
  "eclipse-crown": [[255, 100], [255, 0], [50, 0]],
};

export function driveCircuit(course, [lookahead, lineBias, overdrive = lineBias > 0], setup) {
  const session = createTimeTrial({ start: 0, course, profile: { pilot: 0, setup, name: "Nova" } });
  let { player } = session.advance(0, 0, () => IDLE_INPUT);
  for (let tick = 1; tick * STEP < 60 && !session.result; tick++) {
    const elapsed = tick * STEP;
    const { progress } = course.nearestTrack(player.x, player.y);
    const ahead = course.pointAt(progress + lookahead);
    const bend = angleDelta(course.pointAt(progress + 68).angle, course.pointAt(progress + 235).angle);
    const ramp = course.gaps[0];
    const fromRamp = ramp ? courseOffset(progress, ramp.progress, course.length) : Infinity;
    const onApproach = fromRamp > -520 && fromRamp < 120;
    const offset = onApproach ? (overdrive ? 39 : -29) : Math.min(50, Math.max(-50, bend * lineBias));
    const aim = Math.atan2(ahead.y + Math.cos(ahead.angle) * offset - player.y,
      ahead.x - Math.sin(ahead.angle) * offset - player.x);
    const error = Math.abs(angleDelta(player.angle, aim));
    const speed = Math.hypot(player.vx, player.vy);
    const straight = Math.abs(bend) < .33 && error < .23 && speed > 360;
    const boost = overdrive && player.energy > .085 && (elapsed < .56 || straight);
    const coast = overdrive && straight && speed > 490;
    const zone = polarityZoneAt(course, player);
    const polarity = Boolean(zone && zone.polarity !== player.polarity);
    ({ player } = session.advance(elapsed * 1000, STEP, () => ({
      aim, throttle: error < .88 && !boost && !coast, brake: error > 1.02, boost, polarity,
    })));
  }
  return { submission: session.submission(), replay: session.finishGhost(), player, clean: player.impactAt === null };
}
