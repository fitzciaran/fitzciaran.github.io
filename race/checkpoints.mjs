import { TRACK_SHOULDER, courseOffset } from "./tracks.mjs";

const MAX_WORLD_STEP = 110;
const CORRECTION_MARGIN = 80;
export const CHECKPOINT_EXTENSION = 36;

function sweepGate(gate, previous, x, y, trackWidth, gateWidth) {
  const forwardX = Math.cos(gate.angle);
  const forwardY = Math.sin(gate.angle);
  const before = (previous.x - gate.x) * forwardX + (previous.y - gate.y) * forwardY;
  const after = (x - gate.x) * forwardX + (y - gate.y) * forwardY;
  if (before >= 0 || after < 0) return null;

  const fraction = -before / (after - before);
  const crossX = previous.x + (x - previous.x) * fraction;
  const crossY = previous.y + (y - previous.y) * fraction;
  const lateral = Math.abs((crossY - gate.y) * forwardX - (crossX - gate.x) * forwardY);
  return lateral >= trackWidth && lateral <= gateWidth ? fraction : null;
}

export function checkCheckpoint(racer, previousX, previousY, nearest, course, travelX = racer.x, travelY = racer.y) {
  const gateLength = course.gateSpacing ?? course.length / course.gates.length;
  const gateDistance = (course.gateOrigin ?? 0) + racer.crossed * gateLength;
  const offsetFrom = (progress, reference) => course.open ? progress - reference : courseOffset(progress, reference, course.length);
  const laneWidth = course.radius + TRACK_SHOULDER;
  const gateWidth = laneWidth + CHECKPOINT_EXTENSION;
  const routeWindow = Math.min(165, gateLength / 2);
  if (!racer.gateProbe) {
    const start = course.nearestTrack(previousX, previousY);
    let offset = offsetFrom(start.progress, gateDistance);
    if (Math.abs(offset) > routeWindow && start.distance <= gateWidth) {
      const gateLane = course.nearestTrack(previousX, previousY, gateDistance, 48);
      if (gateLane.distance <= Math.min(gateWidth, start.distance + CHECKPOINT_EXTENSION)) {
        offset = offsetFrom(gateLane.progress, gateDistance);
      }
    }
    racer.gateProbe = { x: previousX, y: previousY, progress: gateDistance + offset };
  }
  const previous = racer.gateProbe;
  const travel = Math.hypot(travelX - previous.x, travelY - previous.y);
  if (travel > MAX_WORLD_STEP || nearest.distance > laneWidth + CORRECTION_MARGIN) {
    racer.missedGate = true;
    return null;
  }

  // In a tight bend the outside edge can cross the gate while its nearest
  // point still belongs to the approach or the other side of the hairpin.
  if (Math.abs(previous.progress - gateDistance) <= routeWindow) {
    const gate = course.gates[racer.crossed % course.gates.length];
    const crossing = sweepGate(gate, previous, travelX, travelY, course.radius - 11, gateWidth);
    if (crossing !== null) {
      racer.gateProbe = { x: racer.x, y: racer.y, progress: gateDistance };
      racer.missedGate = false;
      return crossing;
    }
  }

  // Track motion along the same stretch of road, even when the globally nearest
  // stretch is on the other side of a hairpin after a collision.
  const nearbyWindow = Math.min(routeWindow, 48 + travel * 3);
  let advance = offsetFrom(nearest.progress, previous.progress);
  if (Math.abs(advance) > nearbyWindow) {
    const local = course.nearestTrack(travelX, travelY, previous.progress, nearbyWindow);
    const localAdvance = offsetFrom(local.progress, previous.progress);
    if (local.distance <= gateWidth && Math.abs(localAdvance) <= nearbyWindow) {
      advance = localAdvance;
    } else if (Math.abs(advance) > routeWindow) {
      racer.missedGate = true;
      return null;
    }
  }
  const progress = previous.progress + advance;
  racer.gateProbe = { x: racer.x, y: racer.y, progress };
  racer.missedGate = false;

  // Gates mark timing boundaries. Continuous route progress supplies the
  // crossing, including when a wall or ship corrects the position at the line.
  if (previous.progress >= gateDistance || progress < gateDistance) return null;
  return (gateDistance - previous.progress) / advance;
}

export function movingBackwards(player, course) {
  if (player.missedGate || player.fall || player.jump || player.elapsed < player.recoveryUntil) return false;
  const distance = player.gateProbe?.progress ?? player.progress;
  const { angle } = course.pointAt(distance);
  const forward = player.vx * Math.cos(angle) + player.vy * Math.sin(angle);
  return forward < -Math.max(65, Math.hypot(player.vx, player.vy) * .55);
}
