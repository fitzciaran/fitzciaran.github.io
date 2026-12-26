import { defaultTrack } from "./tracks.mjs";
import { createRacer, raceEnded, STEP, updateRacer } from "./circuit.mjs";
import { createGhostRecorder } from "./ghost.mjs";

export function raceCountdown(elapsed) {
  return elapsed < 0 ? String(Math.min(3, Math.ceil(-elapsed))) : elapsed < .65 ? "GO" : "";
}

export function createTimeTrial({ start, profile, course = defaultTrack }) {
  const player = createRacer(profile.pilot, 0, course, profile.setup);
  player.name = profile.name;
  player.hazardsEnabled = false;
  const recorder = createGhostRecorder(player);
  // Only solo circuits can publish. Keep the controls, never a client-claimed result.
  const inputs = [];
  let accumulated = 0;
  let pausedAt = null;

  function advance(now, dt, readInput) {
    const realElapsed = ((pausedAt ?? now) - start) / 1000;
    const elapsed = Math.max(0, realElapsed);
    const previouslyEnded = raceEnded(player);
    if (pausedAt === null && realElapsed >= 0 && !previouslyEnded) {
      accumulated += Math.min(dt, elapsed);
      while (accumulated >= STEP) {
        accumulated -= STEP;
        const stepElapsed = elapsed - accumulated;
        const input = readInput();
        if (!course.open && stepElapsed <= 180 + STEP) {
          const flags = (input.throttle ? 1 : 0) | (input.brake ? 2 : 0) | (input.boost ? 4 : 0) |
            (input.reset ? 8 : 0) | (input.polarity ? 16 : 0);
          inputs.push([stepElapsed, flags, input.turn ?? 0, input.aim ?? null]);
        }
        updateRacer(player, input, stepElapsed, STEP, [], course);
        recorder.sample(stepElapsed);
        if (raceEnded(player)) break;
      }
    }
    return { player, renderPlayer: player, elapsed, countdown: raceCountdown(realElapsed), rivals: [],
      justEnded: !previouslyEnded && raceEnded(player) };
  }

  return {
    submission: () => !course.open && player.finish !== null && player.finish <= 180
      ? { track: course.id, pilot: player.pilot, setup: player.setup, inputs } : null,
    course, advance, finishGhost: recorder.finish, checkpointTimes: recorder.splits,
    pause(now) { pausedAt ??= now; },
    resume(now) {
      if (pausedAt === null) return;
      start += now - pausedAt;
      pausedAt = null;
    },
    get result() { return raceEnded(player) ? player : null; },
  };
}

export function raceOrder(player, rivals) {
  return [player, ...rivals].sort((a, b) => {
    if (a.finish !== null || b.finish !== null) return (a.finish ?? Infinity) - (b.finish ?? Infinity);
    if (a.eliminatedAt !== null || b.eliminatedAt !== null) {
      return (b.eliminatedAt ?? Infinity) - (a.eliminatedAt ?? Infinity) || a.slot - b.slot;
    }
    return b.progress - a.progress || a.slot - b.slot;
  });
}
