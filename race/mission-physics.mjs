import { courseOffset, TRACK_SHOULDER } from "./tracks.mjs";

export const PHASE_DURATION = 1.05;
export const PHASE_COOLDOWN = 3;
export const SHIP_CLEARANCE = 14;
export const FALL_DURATION = .62;

export function missionRespawn(course, crossed) {
  const progress = crossed ? course.gateOrigin + (crossed - 1) * course.gateSpacing + 24 : course.gateOrigin - 65;
  const point = course.pointAt(progress);
  const gap = course.gaps.find(gap => point.x > gap.resetX && point.x <= gap.end + 24);
  return gap ? course.pointAt(course.nearestTrack(gap.resetX, gap.y).progress) : point;
}

export function withinSurface(x, y, area, length = area.length, width = area.width) {
  const dx = x - area.x;
  const dy = y - area.y;
  return Math.abs(dx * area.cos + dy * area.sin) < length / 2 &&
    Math.abs(dy * area.cos - dx * area.sin) < width / 2;
}

export function polarityZoneAt(course, racer) {
  return course.zones.find(zone => zone.start === undefined ? withinSurface(racer.x, racer.y, zone) :
    racer.x >= zone.start && racer.x < zone.end);
}

// Closed circuits have optional lanes. Preview the nearest one, including across the lap line.
export function approachingLane(course, progress) {
  if (course.open) return null;
  let nearest = null;
  let distance = 420;
  for (const zone of course.zones) {
    const ahead = courseOffset(zone.progress, progress, course.length) - zone.length / 2;
    if (ahead >= 0 && ahead < distance) {
      nearest = zone;
      distance = ahead;
    }
  }
  return nearest;
}

export function updateCourseAbilities(racer, input, elapsed, course) {
  if (input.polarity && course.zones.length) racer.polarity = racer.polarity === "amber" ? "cyan" : "amber";
  if (input.phase && course.shutters.length && elapsed >= racer.phaseReadyAt) {
    racer.phaseUntil = elapsed + PHASE_DURATION;
    racer.phaseReadyAt = elapsed + PHASE_COOLDOWN;
  }
  const zone = polarityZoneAt(course, racer);
  racer.polarityMismatch = Boolean(zone && zone.polarity !== racer.polarity);
  return racer.polarityMismatch ? .6 : 1;
}

function alongGap(x, y, gap) {
  return gap.angle === undefined ? x : (x - gap.x) * gap.cos + (y - gap.y) * gap.sin;
}

function acrossGap(x, y, gap) {
  return gap.angle === undefined ? y - gap.y : (y - gap.y) * gap.cos - (x - gap.x) * gap.sin;
}

// Forecast at the current velocity only. Steering, pads and rivals can change
// the line until takeoff. Work in the ramp frame, including on angled decks.
export function jumpApproach(course, racer) {
  if (racer.jump || racer.fall || racer.missedGate || racer.finish != null || racer.eliminatedAt != null) return;
  for (const gap of course.gaps) {
    if (!course.open) {
      const along = racer.gateProbe?.progress ?? racer.progress;
      const ahead = courseOffset(gap.progress, along, course.length) + gap.start;
      if (ahead < -50 || ahead > 600) continue;
    }
    const distance = gap.start - alongGap(racer.x, racer.y, gap);
    if (distance <= 0 || distance > 540) continue;
    const cos = gap.cos ?? 1, sin = gap.sin ?? 0;
    const forward = racer.vx * cos + racer.vy * sin;
    if (forward < 0) continue;
    const span = gap.end - gap.start;
    const minimum = Math.ceil(span / gap.flightTime);
    if (forward < 20 || distance > forward * .7) return { gap, minimum, state: "approach" };

    const drift = (racer.vy * cos - racer.vx * sin) / forward;
    const launch = acrossGap(racer.x, racer.y, gap) + distance * drift;
    if (gap.width && launch <= -gap.width / 2) return { gap, minimum, state: "bypass" };
    const landing = launch + span * drift;
    const onDeck = (x, y) => course.nearestTrack((gap.x ?? 0) + cos*x - sin*y,
      gap.y + sin*x + cos*y).distance <= course.radius - SHIP_CLEARANCE;
    if (!onDeck(gap.start, launch) || !onDeck(gap.end, landing)) return { gap, minimum, state: "align" };
    const reach = Math.min(forward * gap.flightTime, span);
    return { gap, minimum, state: reach < span ? "short" : "ready",
      launch, reach, offset: launch + reach * drift };
  }
}

// The intact half of the deck beside Kepler's gap is a charging bridge.
export function chargingBridge(course, racer) {
  if (racer.jump || racer.fall) return;
  return course.gaps.find(gap => {
    if (!gap.bridgeSpeed) return false;
    const d = alongGap(racer.x, racer.y, gap);
    const side = acrossGap(racer.x, racer.y, gap);
    return d >= gap.start && d < gap.end && side <= -gap.width / 2 &&
      side >= -gap.offset - course.radius - TRACK_SHOULDER - 4;
  });
}

export function updateJump(racer, previousX, previousY, nearest, course, elapsed, dt) {
  if (racer.jump) {
    const jump = racer.jump;
    const gap = course.gaps[jump.gap];
    const position = alongGap(racer.x, racer.y, gap);
    const before = alongGap(previousX, previousY, gap);
    const reachesDeck = position >= gap.end;
    if (!reachesDeck && elapsed < jump.landBy) return;
    const deckAt = reachesDeck ? elapsed - dt * (position - gap.end) / (position - before) : Infinity;
    racer.jump = null;
    if (deckAt <= jump.landBy && nearest.distance <= course.radius - SHIP_CLEARANCE) {
      const age = elapsed - deckAt;
      racer.touchdown = { at: deckAt, x: racer.x - racer.vx * age, y: racer.y - racer.vy * age, angle: racer.angle };
      if (gap.landingSpeed) {
        const speed = Math.hypot(racer.vx, racer.vy);
        const boost = Math.max(speed + 55, gap.landingSpeed) / speed;
        racer.vx *= boost;
        racer.vy *= boost;
        racer.touchdown.boosted = true;
        racer.missionHint = "Landing boost";
        racer.missionHintUntil = deckAt + .65;
      }
      return;
    }
    racer.fall = { at: elapsed, reason: deckAt > jump.landBy ? "Short jump · Boost before the ramp" : "Missed landing" };
    const overshoot = Math.max(0, position - gap.end + 1);
    racer.x -= overshoot * (gap.cos ?? 1);
    racer.y -= overshoot * (gap.sin ?? 0);
    return;
  }
  const index = course.gaps.findIndex(gap => {
    const position = alongGap(racer.x, racer.y, gap);
    return position >= gap.start && position < gap.end &&
      Math.abs(acrossGap(racer.x, racer.y, gap)) < (gap.width ?? Infinity) / 2;
  });
  if (index === -1) return;
  const gap = course.gaps[index];
  const before = alongGap(previousX, previousY, gap);
  const position = alongGap(racer.x, racer.y, gap);
  if (before >= gap.start || nearest.distance > course.radius - SHIP_CLEARANCE) {
    racer.fall = { at: elapsed, reason: "Missed ramp" };
    return;
  }
  const launch = elapsed - dt * (position - gap.start) / (position - before);
  // Velocity stays constant in flight. A fast ship reaches the deck before
  // the deadline, so animate the whole arc in its actual crossing time.
  const crossing = dt * (gap.end - gap.start) / (position - before);
  racer.touchdown = null;
  racer.jump = { launch, landBy: launch + gap.flightTime, deckAt: launch + Math.min(gap.flightTime, crossing), gap: index };
}

export function flightArc(jump, elapsed) {
  if (!jump) return 0;
  const duration = (jump.deckAt ?? jump.landBy) - jump.launch;
  if (duration <= 0) return 0;
  const t = (elapsed - jump.launch) / duration;
  return Math.max(0, 4 * t * (1 - t));
}

export function courseObstacleContact(racer, previousX, elapsed, course) {
  if (racer.jump || elapsed < racer.phaseUntil) return null;
  for (const bumper of course.bumpers) {
    const x = racer.x - bumper.x;
    const y = racer.y - bumper.y;
    const distance = Math.hypot(x, y);
    const radius = bumper.radius + SHIP_CLEARANCE;
    if (distance >= radius) continue;
    const nx = distance ? x / distance : -Math.cos(racer.angle);
    const ny = distance ? y / distance : -Math.sin(racer.angle);
    racer.x = bumper.x + nx * radius;
    racer.y = bumper.y + ny * radius;
    return { nx, ny, recoil: .8 };
  }
  for (const shutter of course.shutters) {
    const left = shutter.x - SHIP_CLEARANCE;
    const right = shutter.x + shutter.width + SHIP_CLEARANCE;
    if (racer.x <= left || racer.x >= right ||
        racer.y <= shutter.top - SHIP_CLEARANCE || racer.y >= shutter.bottom + SHIP_CLEARANCE) continue;
    const before = previousX <= left || (previousX < right && racer.x < (left + right) / 2);
    racer.x = before ? left : right;
    return { nx: before ? -1 : 1, ny: 0, recoil: .15 };
  }
  return null;
}
