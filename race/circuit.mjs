import { checkCheckpoint } from "./checkpoints.mjs";
import { chargingBridge, courseObstacleContact, FALL_DURATION, missionRespawn, updateCourseAbilities, updateJump, withinSurface } from "./mission-physics.mjs";
import { statsForPilot, setupFor } from "./pilots.mjs";
import { LAP_COUNT, recordTimingGate } from "./timing.mjs";
import { defaultTrack, RECHARGE_STRIP_LENGTH, RECHARGE_STRIP_WIDTH, TRACK_SHOULDER } from "./tracks.mjs";
export { LAP_COUNT } from "./timing.mjs";

export const TOP_SPEED = statsForPilot(0).topSpeed;
const BOOST_DRAIN = .46;
const BOOST_RECHARGE_DELAY = .75;
const ENERGY_REFILL = .055;
const STRIP_REFILL = .95;
export const STEP = 1 / 60;
export const PICKUP_COOLDOWN = 9;
export const OVERDRIVE_BOOST_FACTOR = 1.2;
export const SPEED_PAD_FACTOR = 1.3;
const COAST_DRAG = .115;
const THROTTLE_BUILD = 5 / 60;
const THROTTLE_RELEASE = 6 / 60;

export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const angleDelta = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

export function createRacer(pilot = 0, slot = 0, course = defaultTrack, setup) {
  const start = course.pointAt((course.gateOrigin ?? 0) - 65 - Math.floor(slot / 2) * 44);
  const offset = course.open ? 0 : slot % 2 === 0 ? -24 : 24;
  return {
    ...start, x: start.x - Math.sin(start.angle) * offset, y: start.y + Math.cos(start.angle) * offset,
    vx: 0, vy: 0, pilot, setup: setupFor(pilot, setup), nextGate: 0, crossed: 0, laps: 0, finish: null, eliminatedAt: null, eliminatedBy: null, elapsed: 0,
    lapStart: null, sectorStart: null, sectorTimes: [], lapTimes: [], lastSector: null,
    bestLap: null, offTrack: false, throttle: false, engineThrottle: 0,
    boosting: false, energy: .5, boostLocked: false, energyRechargeAt: 0, energyBlockedUntil: 0,
    recharging: false, impactAt: null, impactSeverity: 0,
    ...(course.speedPads.length && { speedPad: -1, speedPadAt: null }),
    ...(course.zones.length && { polarity: "cyan", polarityMismatch: false }),
    armed: false, trailUntil: 0, trail: [], sampleAt: 0, pickupReady: 0, recoveryUntil: 0,
    progress: 0, gateProbe: null, checkpointAt: null, missedGate: false, slot, wrecks: 0,
    ...(course.gaps.length && { jump: null, fall: null, missionHint: "", missionHintUntil: 0 }),
    ...(course.open && { phaseReadyAt: 0, phaseUntil: 0, missionResets: 0 }),
    ...(course.dragTest && { acceleration: 0, peakSpeed: 0, zeroTo400: null, driveMode: "Coast" }),
  };
}

export function raceEnded(racer) {
  return racer.finish !== null || racer.eliminatedAt !== null;
}

function recover(racer, elapsed, course) {
  const { gates, length, pointAt } = course;
  const index = (racer.nextGate + gates.length - 1) % gates.length;
  const point = course.open ? missionRespawn(course, racer.crossed) :
    pointAt(racer.crossed ? index * length / gates.length + 28 : -65);
  Object.assign(racer, point, {
    vx: 0, vy: 0, offTrack: false, throttle: false, engineThrottle: 0,
    boosting: false, recharging: false, recoveryUntil: elapsed + 1.2,
    gateProbe: null, missedGate: false,
  });
  if (course.gaps.length) {
    racer.touchdown = null;
    racer.jump = null;
    racer.fall = null;
  }
  if (course.open) {
    racer.phaseUntil = 0;
    racer.phaseReadyAt = elapsed;
    racer.missionResets++;
  }
}

function hitsTrail(racer, trails, elapsed, own = false) {
  for (let i = 1; i < trails.length; i++) {
    const a = trails[i - 1];
    const b = trails[i];
    if (a.until < elapsed || b.until < elapsed || b.break || b.at >= elapsed || (own && elapsed - b.at < 0.48)) continue;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const length = dx * dx + dy * dy;
    if (length === 0) continue;
    const t = clamp(((racer.x - a.x) * dx + (racer.y - a.y) * dy) / length, 0, 1);
    if ((racer.x - a.x - t * dx) ** 2 + (racer.y - a.y - t * dy) ** 2 < 14 ** 2) return true;
  }
  return false;
}

function updateBoost(racer, input, elapsed, dt, rechargeStrips, grounded, bridge) {
  if (!input.boost) racer.boostLocked = false;
  racer.recharging = false;
  racer.boosting = Boolean(grounded && !bridge && input.boost && !input.brake && !racer.boostLocked && racer.energy > 0);
  racer.boostOnly = racer.boosting && !input.throttle;
  if (racer.boosting) {
    racer.energy = Math.max(0, racer.energy - BOOST_DRAIN * dt);
    racer.energyRechargeAt = elapsed + BOOST_RECHARGE_DELAY;
    if (racer.energy === 0) racer.boostLocked = true;
    return;
  }
  if (elapsed < racer.energyBlockedUntil || racer.energy >= 1) return;

  const moving = racer.vx ** 2 + racer.vy ** 2 > 55 ** 2;
  racer.recharging = grounded && moving && rechargeStrips.some(strip =>
    withinSurface(racer.x, racer.y, strip, RECHARGE_STRIP_LENGTH, RECHARGE_STRIP_WIDTH));
  if (racer.recharging || elapsed >= racer.energyRechargeAt) {
    const refill = racer.recharging ? STRIP_REFILL : ENERGY_REFILL;
    racer.energy = Math.min(1, racer.energy + refill * dt);
  }
}

function updateSpeedPad(racer, course, elapsed) {
  const index = course.speedPads.findIndex(pad => withinSurface(racer.x, racer.y, pad));
  const entered = index !== -1 && racer.speedPad !== index;
  racer.speedPad = index;
  if (!entered || (racer.speedPadAt !== null && elapsed - racer.speedPadAt < .7)) return;
  const pad = course.speedPads[index];
  const forward = racer.vx * pad.cos + racer.vy * pad.sin;
  if (forward < 110) return;
  const speed = Math.hypot(racer.vx, racer.vy);
  const cap = statsForPilot(racer.pilot, racer.setup).boostSpeed * SPEED_PAD_FACTOR;
  const multiplier = Math.max(1, Math.min(speed + 205, cap) / speed);
  racer.vx *= multiplier;
  racer.vy *= multiplier;
  racer.speedPadAt = elapsed;
}

function stopShip(racer) {
  racer.vx = 0;
  racer.vy = 0;
  racer.throttle = false;
  racer.engineThrottle = 0;
  racer.boosting = false;
  racer.recharging = false;
  racer.trailUntil = 0;
}

function recordImpact(racer, elapsed, severity, source, damage, angle, allowElimination = true) {
  if (racer.impactAt !== null && elapsed - racer.impactAt < .24 && severity <= racer.impactSeverity) return;
  racer.impactAt = elapsed;
  racer.impactSeverity = severity;
  racer.impactX = racer.x;
  racer.impactY = racer.y;
  racer.impactAngle = angle;
  if (racer.energy <= 0 && allowElimination && !racer.knockoutProtection) {
    racer.eliminatedAt = elapsed;
    racer.eliminatedBy = source;
    racer.impactSeverity = 2;
    racer.armed = false;
    stopShip(racer);
    return;
  }

  racer.energy = Math.max(0, racer.energy - damage);
  if (severity === 2) {
    racer.energyBlockedUntil = elapsed + 1.45;
    racer.boosting = false;
    racer.boostLocked = true;
    racer.recharging = false;
  } else if (racer.energy === 0) {
    racer.boosting = false;
    racer.boostLocked = true;
  }
}

export function resolveShipContact(first, second, elapsed, allowElimination = true) {
  if (raceEnded(first) || raceEnded(second) || elapsed < first.recoveryUntil || elapsed < second.recoveryUntil) return;
  if (first.jump || second.jump || first.fall || second.fall) return;
  const diameter = 34;
  const deltaX = second.x - first.x;
  const deltaY = second.y - first.y;
  const distance = Math.hypot(deltaX, deltaY);
  if (distance >= diameter) return;
  const velocityX = first.vx - second.vx;
  const velocityY = first.vy - second.vy;
  const relativeSpeed = Math.hypot(velocityX, velocityY);
  const nx = distance ? deltaX / distance : relativeSpeed ? velocityX / relativeSpeed : 1;
  const ny = distance ? deltaY / distance : relativeSpeed ? velocityY / relativeSpeed : 0;
  const firstInverseMass = 1 / statsForPilot(first.pilot, first.setup).weight;
  const secondInverseMass = 1 / statsForPilot(second.pilot, second.setup).weight;
  const inverseMass = firstInverseMass + secondInverseMass;
  const separation = (diameter - distance + .01) / inverseMass;
  first.x -= nx * separation * firstInverseMass;
  first.y -= ny * separation * firstInverseMass;
  second.x += nx * separation * secondInverseMass;
  second.y += ny * separation * secondInverseMass;

  const closing = velocityX * nx + velocityY * ny;
  if (closing <= 0) return;
  const impulse = 1.28 * closing / inverseMass;
  const firstRecoil = impulse * firstInverseMass;
  const secondRecoil = impulse * secondInverseMass;
  first.vx -= nx * firstRecoil;
  first.vy -= ny * firstRecoil;
  second.vx += nx * secondRecoil;
  second.vy += ny * secondRecoil;
  const contactAngle = Math.atan2(ny, nx);
  const damage = (racer, recoil, angle) => {
    if (recoil < 35) return;
    const severity = recoil >= 125 ? 2 : 1;
    recordImpact(racer, elapsed, severity, "ship", clamp(recoil / 420, .08, .45), angle, allowElimination);
  };
  damage(first, firstRecoil, contactAngle);
  damage(second, secondRecoil, contactAngle + Math.PI);
}

function stepThrottle(racer, accelerator, dt) {
  racer.engineThrottle = clamp(racer.engineThrottle + dt * (accelerator ? 1 / THROTTLE_BUILD : -1 / THROTTLE_RELEASE), 0, 1);
}

function drive(racer, input, dt, factor) {
  const rate = input.brake ? 3.65 : 3.0;
  const turn = Number.isFinite(input.aim) ? clamp(angleDelta(racer.angle, input.aim) / (rate * dt), -1, 1) : input.turn;
  racer.angle += turn * rate * dt;
  stepThrottle(racer, input.throttle && !input.brake, dt);
  racer.throttle = (racer.engineThrottle > 0 || racer.boosting) && !input.brake;
  const fx = Math.cos(racer.angle);
  const fy = Math.sin(racer.angle);
  const stats = statsForPilot(racer.pilot, racer.setup);
  const thrust = stats.acceleration * (racer.offTrack ? 275 / 570 : 1);
  const boostThrust = racer.boosting ? stats.boostThrust * (racer.offTrack ? .45 : 1) : 0;
  const priorForward = racer.vx * fx + racer.vy * fy;
  const power = racer.boosting ? 1 : racer.engineThrottle;
  const forward = priorForward + (input.brake ? 0 : (thrust * power + boostThrust) * dt);
  const lateral = (racer.vy * fx - racer.vx * fy) * Math.exp(-dt * (input.brake ? 7.8 : 4.25));
  let drag = input.brake ? 4.2 : racer.offTrack ? 2.1 : input.throttle || racer.boosting ? .75 : COAST_DRAG;
  // Engine braking follows the button immediately, independently of engine power.
  if (!input.brake && !racer.offTrack && input.throttle && priorForward > stats.topSpeed) {
    drag = racer.boosting ? 1.1 : 1.65;
  }
  const target = racer.boostOnly ? stats.boostSpeed * OVERDRIVE_BOOST_FACTOR :
    racer.boosting ? stats.boostSpeed : stats.topSpeed;
  const limit = Math.max(target, priorForward * Math.exp(-dt * drag));
  const speed = clamp(forward * Math.exp(-dt * drag), -80, limit * factor);
  racer.vx = fx * speed - fy * lateral;
  racer.vy = fy * speed + fx * lateral;
}

export function updateRacer(racer, input, elapsed, dt, rivals = [], course = defaultTrack) {
  const { gates, pickups, nearestTrack, radius, length } = course;
  const hazardsEnabled = racer.hazardsEnabled !== false && !course.open;
  racer.elapsed = elapsed;
  while (racer.trail.length && racer.trail[0].until < elapsed) racer.trail.shift();
  if (raceEnded(racer)) return;
  if (input.reset) {
    recover(racer, elapsed, course);
    racer.trailUntil = 0;
    return;
  }
  const bridge = course.gaps.length && chargingBridge(course, racer);
  updateBoost(racer, input, elapsed, dt, course.rechargeStrips, !racer.jump && !racer.fall, bridge);
  if (racer.fall) {
    if (elapsed >= racer.fall.at + FALL_DURATION) {
      const hint = racer.fall.reason;
      recover(racer, elapsed, course);
      racer.missionHint = hint;
      racer.missionHintUntil = elapsed + 2;
    }
    return;
  }

  if (hazardsEnabled && input.power && racer.armed) {
    racer.armed = false;
    racer.trailUntil = elapsed + 2.35;
    racer.sampleAt = elapsed;
    racer.newTrail = true;
  }

  const beforeSpeed = course.dragTest ? Math.hypot(racer.vx, racer.vy) : 0;
  const factor = course.zones.length || course.shutters.length ? updateCourseAbilities(racer, input, elapsed, course) : 1;
  if (racer.jump) {
    stepThrottle(racer, false, dt);
    racer.throttle = false;
  } else {
    drive(racer, input, dt, factor);
    if (bridge) {
      const speed = Math.hypot(racer.vx, racer.vy);
      if (speed > bridge.bridgeSpeed) {
        const drag = Math.max(bridge.bridgeSpeed, speed - 2200 * dt) / speed;
        racer.vx *= drag;
        racer.vy *= drag;
      }
    }
  }

  const previousX = racer.x;
  const previousY = racer.y;
  racer.x += racer.vx * dt;
  racer.y += racer.vy * dt;
  const travelX = racer.x;
  const travelY = racer.y;
  const nearest = nearestTrack(travelX, travelY);
  if (course.gaps.length) {
    updateJump(racer, previousX, previousY, nearest, course, elapsed, dt);
    if (racer.fall) {
      stopShip(racer);
      return;
    }
  }
  if (course.speedPads.length && !racer.jump) updateSpeedPad(racer, course, elapsed);
  if (course.bumpers.length || course.shutters.length) {
    const contact = courseObstacleContact(racer, previousX, elapsed, course);
    if (contact) {
      const { nx, ny, recoil } = contact;
      const inward = Math.max(0, -(racer.vx * nx + racer.vy * ny));
      racer.vx += nx * inward * (1 + recoil);
      racer.vy += ny * inward * (1 + recoil);
      if (inward >= 55) recordImpact(racer, elapsed, 1, "obstacle", .08, Math.atan2(-ny, -nx));
      if (raceEnded(racer)) return;
    }
  }
  racer.offTrack = nearest.distance > radius - 11;
  if (!racer.jump && nearest.distance > radius + TRACK_SHOULDER) {
    const nx = (racer.x - nearest.x) / nearest.distance;
    const ny = (racer.y - nearest.y) / nearest.distance;
    const outward = Math.max(0, racer.vx * nx + racer.vy * ny);
    if (outward >= 65) {
      const heavy = outward >= 185;
      recordImpact(racer, elapsed, heavy ? 2 : 1, "wall", heavy ? .36 : .10, Math.atan2(ny, nx));
      if (raceEnded(racer)) return;
    }
    racer.x = nearest.x + nx * (radius + TRACK_SHOULDER);
    racer.y = nearest.y + ny * (radius + TRACK_SHOULDER);
    racer.vx = (racer.vx - nx * outward * 1.18) * 0.84;
    racer.vy = (racer.vy - ny * outward * 1.18) * 0.84;
  }

  if (course.dragTest) {
    const speed = Math.hypot(racer.vx, racer.vy);
    racer.acceleration = (speed - beforeSpeed) / dt;
    racer.peakSpeed = Math.max(racer.peakSpeed, speed);
    if (racer.zeroTo400 === null && beforeSpeed < 400 && speed >= 400) {
      racer.zeroTo400 = elapsed - dt * (speed - 400) / (speed - beforeSpeed);
    }
    racer.driveMode = input.brake ? "Brake" : racer.boostOnly ? "Boost only" :
      racer.boosting ? "Throttle + boost" : input.throttle ? "Throttle" : "Coast";
  }

  const crossing = checkCheckpoint(racer, previousX, previousY, nearest, course, travelX, travelY);
  if (crossing !== null) {
    const crossedAt = elapsed - (1 - crossing) * dt;
    racer.checkpointAt = crossedAt;
    recordTimingGate(racer, racer.nextGate, crossedAt);
    racer.crossed++;
    racer.nextGate = (racer.nextGate + 1) % gates.length;
    racer.missedGate = false;
    if (course.open ? racer.crossed === gates.length : racer.laps === LAP_COUNT) {
      racer.finish = crossedAt;
      stopShip(racer);
      return;
    }
  }

  if (hazardsEnabled && !racer.jump && elapsed >= racer.recoveryUntil &&
    (hitsTrail(racer, racer.trail, elapsed, true) || rivals.some(rival => hitsTrail(racer, rival.trail, elapsed)))) {
    racer.wrecks++;
    recordImpact(racer, elapsed, 2, "trail", .36);
    if (raceEnded(racer)) return;
    racer.armed = false;
    racer.trailUntil = 0;
    recover(racer, elapsed, course);
    return;
  }

  const gateLength = course.gateSpacing ?? length / gates.length;
  const base = (course.gateOrigin ?? 0) + (racer.crossed - 1) * gateLength;
  racer.progress = clamp(racer.gateProbe?.progress ?? base, base, base + gateLength);
  if (hazardsEnabled && !racer.armed && elapsed >= racer.pickupReady &&
    pickups.some(point => (racer.x - point.x) ** 2 + (racer.y - point.y) ** 2 < 37 ** 2)) {
    racer.armed = true;
    racer.pickupReady = elapsed + PICKUP_COOLDOWN;
  }
  if (hazardsEnabled && elapsed <= racer.trailUntil && racer.trailUntil > 0 && elapsed >= racer.sampleAt) {
    racer.trail.push({ x: racer.x, y: racer.y, at: elapsed, until: elapsed + 3.3, break: Boolean(racer.newTrail) });
    racer.newTrail = false;
    racer.sampleAt = elapsed + 0.095;
  }
}
