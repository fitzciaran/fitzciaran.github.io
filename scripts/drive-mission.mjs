import { angleDelta, STEP } from "../race/circuit.mjs";
import { IDLE_INPUT } from "../race/netcode.mjs";
import { createTimeTrial } from "../race/session.mjs";

export function pilotMission(course, {
  boostAfterLaunch = false, boostReserve = .02, overdrive = false, rampApproach = 250,
  lookahead = 108, bumperClearance = 66, bumperLookahead = 235, speedLimit = Infinity,
} = {}) {
  const session = createTimeTrial({ start: 0, course, profile: { pilot: 0, name: "Nova" } });
  let { player } = session.advance(0, 0, () => IDLE_INPUT);
  let jumped = false;
  let phased = false;
  for (let tick = 1; tick <= 60 * 18 && !session.result; tick++) {
    const elapsed = tick * STEP;
    const near = course.nearestTrack(player.x, player.y);
    const ahead = course.pointAt(near.progress + lookahead);
    let targetY = ahead.y;
    for (const bumper of course.bumpers) {
      if (player.x > bumper.x - bumperLookahead && player.x < bumper.x + 55) {
        targetY = bumper.y + (bumper.y > ahead.y ? -bumperClearance : bumperClearance);
      }
    }
    if (course.shutters.length && player.x > 920) targetY = 455;
    const aim = Math.atan2(targetY - player.y, ahead.x - player.x);
    const turn = Math.abs(angleDelta(player.angle, aim));
    const zone = course.zones.find(zone => player.x >= zone.start - 14 && player.x < zone.end - 14);
    const rampBoost = course.gaps.some(gap => player.x >= gap.start - rampApproach && player.x < gap.start + 5);
    const pastGap = !course.gaps.length || player.x > course.gaps.at(-1).end;
    const boost = rampBoost || (boostAfterLaunch && pastGap && player.energy > boostReserve);
    const limit = rampBoost ? Infinity : speedLimit;
    const coast = Math.hypot(player.vx, player.vy) >= Math.min(limit, overdrive ? 470 : Infinity);
    const shutter = course.shutters.find(shutter => player.x > shutter.x - 250 && player.x < shutter.x + shutter.width);
    ({ player } = session.advance(elapsed * 1000, STEP, () => ({
      aim, throttle: turn < .95 && !coast && !(overdrive && boost), brake: turn > 1.18, boost,
      polarity: Boolean(zone && zone.polarity !== player.polarity),
      phase: Boolean(shutter && elapsed >= player.phaseReadyAt),
    })));
    jumped ||= Boolean(player.jump);
    phased ||= player.phaseUntil > elapsed;
  }
  return { player, jumped, phased, replay: session.finishGhost() };
}

export const missionGoldRoutes = {
  "first-jump": { boostAfterLaunch: true, overdrive: true, rampApproach: 340 },
  "bumper-lane": { boostAfterLaunch: true, lookahead: 92, bumperClearance: 57, bumperLookahead: 210 },
  "cross-current": { boostAfterLaunch: true, boostReserve: .12, overdrive: true },
  relay: { boostAfterLaunch: true, rampApproach: 170, lookahead: 85, bumperClearance: 54, bumperLookahead: 210 },
  "ghost-key": { boostAfterLaunch: true, boostReserve: .12, overdrive: true },
  "drag-test": { boostAfterLaunch: true, overdrive: true },
};
