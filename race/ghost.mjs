import { angleDelta, raceEnded } from "./circuit.mjs";
import { checkCheckpoint } from "./checkpoints.mjs";
import { pilotStats, setupFor } from "./pilots.mjs";
import { LAP_COUNT } from "./timing.mjs";

const sampleInterval = .05;
const maxDuration = 180;
const maxFrames = maxDuration / sampleInterval + 2;

export function createGhostRecorder(player) {
  const frames = [];
  const checkpointTimes = [];
  const jumps = [];
  let nextSample = sampleInterval;
  let airborne = false;

  function capture(elapsed) {
    frames.push([Math.round(elapsed * 1000), Math.round(player.x * 10),
      Math.round(player.y * 10), Math.round(angleDelta(0, player.angle) * 1000)]);
  }

  capture(0);
  return {
    splits: () => [...checkpointTimes],
    sample(elapsed) {
      if (player.crossed > checkpointTimes.length) checkpointTimes.push(Math.round(player.checkpointAt * 1000));
      if (player.jump && !airborne) {
        jumps.push([player.jump.launch, player.jump.landBy, player.jump.landBy].map(time => Math.round(time * 1000)));
      } else if (!player.jump && airborne) {
        jumps.at(-1)[2] = Math.min(jumps.at(-1)[1], Math.round((player.touchdown?.at ?? elapsed) * 1000));
      }
      airborne = Boolean(player.jump);
      if (elapsed + 1e-8 < nextSample || elapsed >= maxDuration || raceEnded(player)) return;
      capture(elapsed);
      nextSample = (Math.floor((elapsed + 1e-8) / sampleInterval) + 1) * sampleInterval;
    },
    finish() {
      if (player.finish === null || player.finish > maxDuration) return null;
      const finishMs = Math.round(player.finish * 1000);
      while (frames.length && frames.at(-1)[0] >= finishMs) frames.pop();
      capture(player.finish);
      return { pilot: player.pilot, setup: player.setup, finishMs, frames, checkpointTimes: [...checkpointTimes],
        ...(jumps.length ? { jumps } : {}) };
    },
  };
}

function replayJump(start, end, dx, dy) {
  return Math.hypot(dx, dy) > (end - start) * 10 + 300;
}

export function ghostPose(ghost, elapsed) {
  const time = elapsed * 1000;
  if (!ghost || time < 0 || time > ghost.finishMs) return null;
  const { frames } = ghost;
  let low = 0;
  let high = frames.length - 1;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (frames[middle][0] <= time) low = middle;
    else high = middle;
  }
  const [start, x, y, angle] = frames[low];
  const [end, nextX, nextY, nextAngle] = frames[high];
  // A reset jumps to a checkpoint. Keep the ghost in place until the jump.
  const jump = replayJump(start, end, nextX - x, nextY - y);
  const fraction = jump && time < end ? 0 : (time - start) / (end - start);
  const flight = ghost.jumps?.find(([launch, , landing]) => launch <= time && time < landing);
  return {
    x: (x + (nextX - x) * fraction) / 10,
    y: (y + (nextY - y) * fraction) / 10,
    angle: angle / 1000 + angleDelta(angle / 1000, nextAngle / 1000) * fraction,
    pilot: ghost.pilot,
    ...(ghost.setup && { setup: setupFor(ghost.pilot, ghost.setup) }),
    ...(flight ? { jump: { launch: flight[0] / 1000, landBy: flight[1] / 1000, deckAt: flight[2] / 1000 } } : {}),
  };
}

export function ghostCheckpointTimes(ghost, course) {
  if (!ghost) return [];
  const count = course.open ? course.gates.length : course.gates.length * LAP_COUNT + 1;
  const saved = ghost.checkpointTimes;
  if (Array.isArray(saved) && saved.length === count && saved.at(-1) === ghost.finishMs &&
      saved.every((time, index) => Number.isSafeInteger(time) && time >= 0 && (!index || time > saved[index - 1]))) {
    return saved;
  }

  // Older replays recorded poses only. Recover splits using the same route
  // checks as the simulation and restart the route probe after a reset jump.
  const splits = [];
  const probe = { crossed: 0, gateProbe: null, x: 0, y: 0 };
  for (let index = 1; index < ghost.frames.length && splits.length < count; index++) {
    const [start, x, y] = ghost.frames[index - 1];
    const [end, nextX, nextY] = ghost.frames[index];
    if (replayJump(start, end, nextX - x, nextY - y)) {
      probe.gateProbe = null;
      continue;
    }
    probe.x = nextX / 10;
    probe.y = nextY / 10;
    const nearest = course.nearestTrack(probe.x, probe.y);
    const crossing = checkCheckpoint(probe, x / 10, y / 10, nearest, course);
    if (crossing === null) continue;
    splits.push(Math.round(start + crossing * (end - start)));
    probe.crossed++;
  }
  splits[count - 1] = ghost.finishMs;
  return splits;
}

export function checkpointGap(checkpointTimes, player) {
  const targetMs = checkpointTimes[player.crossed - 1];
  if (targetMs === undefined || player.checkpointAt === null) return null;
  return (Math.round(player.checkpointAt * 1000) - targetMs) / 1000;
}

export function biggestCheckpointLoss(playerTimes, ghostTimes) {
  let largest = null;
  for (let index = 0; index < playerTimes.length; index++) {
    const target = ghostTimes[index];
    const previousTarget = index === 0 ? 0 : ghostTimes[index - 1];
    if (target === undefined || previousTarget === undefined) continue;
    const previousTime = index === 0 ? 0 : playerTimes[index - 1];
    const loss = (playerTimes[index] - previousTime) - (target - previousTarget);
    if (loss > (largest?.ms ?? 0)) largest = { index, ms: loss };
  }
  return largest;
}

// Checkpoint zero is the start line. Each later split ends one gate interval.
export function lostStretch(course, index) {
  if (course.open || index <= 0) return null;
  const start = (index - 1) * course.gateSpacing;
  return Array.from({ length: 25 }, (_, i) => course.pointAt(start + course.gateSpacing * i / 24));
}

function parseGhost(value) {
  try {
    const ghost = JSON.parse(value);
    if (!ghost || !Number.isInteger(ghost.pilot) || !pilotStats[ghost.pilot] ||
        !Number.isInteger(ghost.finishMs) || ghost.finishMs > maxDuration * 1000 ||
        !Array.isArray(ghost.frames) || ghost.frames.length < 2 || ghost.frames.length > maxFrames) return null;
    if (ghost.frames[0]?.[0] !== 0 || ghost.frames.at(-1)?.[0] !== ghost.finishMs) return null;
    if (ghost.jumps !== undefined && (!Array.isArray(ghost.jumps) || !ghost.jumps.every(flight =>
      Array.isArray(flight) && flight.length === 3 && flight.every(Number.isSafeInteger) &&
      flight[0] >= 0 && flight[0] < flight[2] && flight[2] <= flight[1]))) return null;
    const valid = ghost.frames.every((frame, index, frames) => Array.isArray(frame) &&
      frame.length === 4 && frame.every(Number.isSafeInteger) && (!index || frame[0] > frames[index - 1][0]));
    return valid ? ghost : null;
  } catch {
    return null;
  }
}

export function createGhostRecords(preferences) {
  const cache = new Map();
  function read(track) {
    const saved = parseGhost(preferences("slipstream-ghost:" + track));
    const remembered = cache.get(track);
    return saved && (!remembered || saved.finishMs < remembered.finishMs) ? saved : remembered;
  }
  function save(track, ghost) {
    if (!ghost || ghost.finishMs >= (read(track)?.finishMs ?? Infinity)) return;
    cache.set(track, ghost);
    preferences("slipstream-ghost:" + track, JSON.stringify(ghost));
  }
  return { read, save };
}

