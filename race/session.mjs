import { defaultTrack } from "./tracks.mjs";
import { createRacer, raceEnded, STEP, updateRacer } from "./circuit.mjs";
import { createGhostRecorder } from "./ghost.mjs";

export function raceCountdown(elapsed) {
  return elapsed < 0 ? String(Math.min(3, Math.ceil(-elapsed))) : elapsed < .65 ? "GO" : "";
}

export function createTimeTrial({ start, profile, course = defaultTrack }) {
  const player = createRacer(profile.pilot, 0, course);
  player.name = profile.name;
  player.hazardsEnabled = false;
  const recorder = createGhostRecorder(player);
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
        updateRacer(player, readInput(), stepElapsed, STEP, [], course);
        recorder.sample(stepElapsed);
        if (raceEnded(player)) break;
      }
    }
    return { player, renderPlayer: player, elapsed, countdown: raceCountdown(realElapsed), rivals: [],
      justEnded: !previouslyEnded && raceEnded(player) };
  }

  return {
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
