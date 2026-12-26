import { LAP_COUNT } from "./timing.mjs";
import { angleDelta, clamp, createRacer, raceEnded, resolveShipContact, STEP, updateRacer } from "./circuit.mjs";
import { polarityZoneAt } from "./mission-physics.mjs";
import { raceCountdown, raceOrder } from "./session.mjs";
import { bonusTracks, courseOffset, getTrack } from "./tracks.mjs";

export const cupTracks = ["faraday", "ion-causeway", "kepler", "eclipse-crown"].map(getTrack);
export const baseCups = [
  { id: "beacon", name: "Beacon Cup", level: "Story", courses: cupTracks },
  { id: "horizon", name: "Horizon Cup", level: "Speed",
    courses: ["solar-speedway", "tidal-quay", "halo-run", "umbra-docks"].map(getTrack) },
  { id: "apex", name: "Apex Cup", level: "Technical",
    courses: ["vector-park", "periapsis", "cinder-switchback", "rift-ridge"].map(getTrack) },
  { id: "paradox", name: "Paradox Cup", level: "Time warp",
    courses: ["lunar-mint", "echo-basin", "zero-hour", "gate-nine"].map(getTrack) },
];
export const cups = [
  ...baseCups,
  { id: "relay", name: "Relay Cup", level: "Storm run", requires: 1,
    rule: "Full batteries at launch · No trail pickups",
    courses: bonusTracks.filter(t => t.cupId === "relay") },
  { id: "aurora", name: "Aurora Cup", level: "Fox hunt", requires: 3,
    rule: "Double points at Lantern Gate",
    courses: bonusTracks.filter(t => t.cupId === "aurora") },
];

export function roundMultiplier(cup, round) {
  return cup?.id === "aurora" && round === cup.courses.length - 1 ? 2 : 1;
}

export const prizes = [9, 6, 4, 2, 1, 0];

// The driver steers toward a point on the road. It has the same steering,
// energy, checkpoint and impact rules as the human pilot.
function driver(ship, course, difficulty) {
  const lane = [0, -26, 22, -4, 35, -36][ship.slot];
  let lastGate = 0;
  let lastAdvance = 0;
  let lastDrop = 0;
  return (elapsed, field) => {
    if (ship.crossed !== lastGate) {
      lastGate = ship.crossed;
      lastAdvance = elapsed;
    }
    if ((ship.missedGate || elapsed - lastAdvance > 4) && elapsed > ship.recoveryUntil) {
      lastAdvance = elapsed;
      return { reset: true };
    }
    const progress = ship.gateProbe?.progress ?? course.nearestTrack(ship.x, ship.y).progress;
    const speed = Math.hypot(ship.vx, ship.vy);
    const bend = angleDelta(course.pointAt(progress + 55).angle, course.pointAt(progress + 235).angle);
    const recovering = elapsed < ship.recoveryUntil + 1 && ship.recoveryUntil > 0;
    const look = recovering ? 110 : clamp(55 + speed * .29, 90, 200);
    const ahead = course.pointAt(progress + look);
    let offset = recovering ? 0 : lane + clamp(bend * 34, -22, 22);
    const ramp = course.gaps[0];
    // Send one rival down the jump lane. Leave room to turn after touchdown.
    const attackRamp = ramp?.landingSpeed && difficulty > 0 && ship.slot === 1 && !recovering;
    const toRamp = ramp ? courseOffset(ramp.progress, progress, course.length) : Infinity;
    const onApproach = attackRamp && toRamp < 540 && toRamp > -ramp.start;
    if (onApproach) offset = 32;
    else if (!attackRamp && Math.abs(toRamp) < 440) offset = -34;
    for (const other of field) {
      if (other === ship || raceEnded(other)) continue;
      const dx = other.x - ship.x, dy = other.y - ship.y;
      const along = dx * Math.cos(ship.angle) + dy * Math.sin(ship.angle);
      const side = dy * Math.cos(ship.angle) - dx * Math.sin(ship.angle);
      if (along > 0 && along < 105 && Math.abs(side) < 38) offset += side >= 0 ? -28 : 28;
    }
    offset = clamp(offset, -48, 48);
    const aim = Math.atan2(ahead.y + Math.cos(ahead.angle) * offset - ship.y,
      ahead.x - Math.sin(ahead.angle) * offset - ship.x);
    const error = Math.abs(angleDelta(ship.angle, aim));
    const pace = [310, 388, 485][difficulty] + [0, 32, 0, -32, 14, -14][ship.slot];
    const target = onApproach ? 540 : pace - Math.min(95, Math.abs(bend) * 55);
    const boost = difficulty > 0 && ship.energy > .23 && speed > 300 && speed < target + 40 &&
      Math.abs(bend) < .24 && error < .15;
    const power = ship.armed && elapsed - lastDrop > 8 && Math.abs(bend) < .35 &&
      field.some(other => !raceEnded(other) && ship.progress > other.progress && ship.progress - other.progress < 260);
    if (power) lastDrop = elapsed;
    const zone = polarityZoneAt(course, ship);
    return { aim, throttle: error < .9 && speed < target && !boost, boost, power,
      brake: error > 1 || (!onApproach && speed > target + 65), polarity: !!zone && zone.polarity !== ship.polarity };
  };
}

export function createArcadeRace({ start, course, pilot, setup, names, difficulty, cup, exhibition = false }) {
  const field = names.map((_, slot) => {
    const index = (pilot + slot) % names.length;
    const ship = createRacer(index, slot, course, slot === 0 ? setup : undefined);
    if (cup?.id === "relay") Object.assign(ship, { energy: 1, hazardsEnabled: false });
    return Object.assign(ship, { name: names[index], knockoutProtection: exhibition || difficulty === 0 });
  });
  const [player, ...rivals] = field;
  const drivers = field.map(ship => driver(ship, course, difficulty));
  const opponents = field.map(ship => field.filter(other => ship !== other));
  let tick = 0;
  let pausedAt = null;
  let order, finalLapPlace;
  function advance(now, dt, read) {
    const clock = ((pausedAt ?? now) - start) / 1000;
    const target = Math.min(tick + 8, Math.floor(clock / STEP));
    while (!order && pausedAt === null && tick < target) {
      const elapsed = ++tick * STEP;
      for (const [i, ship] of field.entries()) {
        if (raceEnded(ship)) continue;
        const input = i === 0 && !exhibition ? read() : drivers[i](elapsed, field);
        updateRacer(ship, input, elapsed, STEP, opponents[i], course);
      }
      for (let i = 0; i < field.length; i++) {
        for (let j = i + 1; j < field.length; j++) resolveShipContact(field[i], field[j], elapsed);
      }
      if (finalLapPlace === undefined && player.laps === LAP_COUNT - 1) {
        finalLapPlace = raceOrder(player, rivals).indexOf(player) + 1;
      }
      if (raceEnded(player)) {
        // Score the field as it stands at the player's finish, with no waiting.
        order = raceOrder(player, rivals);
        break;
      }
    }
    const justEnded = !!order && !reported;
    if (justEnded) reported = true;
    return { player, rivals, renderPlayer: player, countdown: raceCountdown(clock), elapsed: tick * STEP, justEnded };
  }
  let reported = false;
  return {
    arcade: true, course, cup, advance,
    pause(now) { pausedAt ??= now; },
    resume(now) {
      if (pausedAt !== null) start += now - pausedAt;
      pausedAt = null;
    },
    get result() { return order ? player : null; },
    get order() { return order; },
    get finalLapPlace() { return finalLapPlace; },
  };
}

export function scoreRound(scores, order, multiplier = 1) {
  const next = scores.slice();
  order.forEach((ship, i) => { if (ship.eliminatedAt === null) next[ship.pilot] += prizes[i] * multiplier; });
  return next;
}

// Stable sort keeps the final race order for pilots tied on points.
export function cupStandings(scores, finish) {
  return [...finish].sort((a, b) => scores[b] - scores[a]);
}
