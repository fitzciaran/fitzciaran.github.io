import { createRacer, STEP, updateRacer, raceEnded } from "../race/circuit.mjs";
import { createGhostRecorder } from "../race/ghost.mjs";
import { getTrack } from "../race/tracks.mjs";
import { pilotStats } from "../race/pilots.mjs";

export function verifyRun({ track, pilot, setup, inputs }) {
  const course = getTrack(track);
  if (!course || !Number.isInteger(pilot) || !pilotStats[pilot] ||
      !Array.isArray(inputs) || !inputs.length || inputs.length > 180 / STEP + 1) return null;
  const racer = createRacer(pilot, 0, course, setup);
  racer.hazardsEnabled = false;
  const recorder = createGhostRecorder(racer);
  let last = 0;
  for (const tick of inputs) {
    if (!Array.isArray(tick) || tick.length !== 4 || raceEnded(racer)) return null;
    const [elapsed, flags, turn, aim] = tick;
    // Slow frames may cost time but cannot buy extra physics steps.
    if (!Number.isFinite(elapsed) || elapsed - last < STEP - 1e-9 || elapsed > 180 + STEP ||
        !Number.isInteger(flags) || flags < 0 || flags > 31 ||
        ![-1, 0, 1].includes(turn) || (aim !== null && (!Number.isFinite(aim) || Math.abs(aim) > Math.PI))) return null;
    last = elapsed;
    updateRacer(racer, { turn, aim, throttle: !!(flags & 1), brake: !!(flags & 2),
      boost: !!(flags & 4), reset: !!(flags & 8), polarity: !!(flags & 16) }, elapsed, STEP, [], course);
    recorder.sample(elapsed);
  }
  const ghost = recorder.finish();
  if (!ghost) return null;
  // Match the HUD's millisecond precision even when the recorder rounded up.
  const ms = Math.floor(racer.finish * 1000);
  ghost.finishMs = ms;
  ghost.checkpointTimes[ghost.checkpointTimes.length - 1] = ms;
  ghost.frames.at(-1)[0] = ms;
  if (ghost.frames.at(-2)[0] === ms) ghost.frames.splice(-2, 1);
  return { ms, ghost };
}
