import { defaultTrack } from "./tracks.mjs";
import { createRacer, raceEnded, resolveShipContact, STEP, updateRacer } from "./circuit.mjs";
import { IDLE_INPUT, INPUT_BUFFER_TICKS, MAX_INPUT_BATCH, SNAPSHOT_INTERVAL, TICK_MS, normalizeInput } from "./netcode.mjs";

const MAX_QUEUED_TICKS = 60;
const HOLD_INPUT_TICKS = 12;
const MAX_STEPS_PER_PUMP = 12;

export function createAuthoritativeRace({ id, start, startAt, members, course = defaultTrack }) {
  const entrants = new Map(members.map((member, slot) => [
    member.id, { state: createRacer(member.pilot, slot, course, member.setup), frames: new Map(), held: IDLE_INPUT, lastInput: 0 },
  ]));
  let tick = 0;
  let published = 0;

  function receive(id, frames) {
    const entrant = entrants.get(id);
    if (!entrant || !Array.isArray(frames) || frames.length > MAX_INPUT_BATCH) return;
    for (const frame of frames) {
      if (!frame || !Number.isSafeInteger(frame.tick) || frame.tick <= tick ||
        frame.tick > tick + MAX_QUEUED_TICKS || !frame.input || typeof frame.input !== "object" ||
        entrant.frames.has(frame.tick)) continue;
      entrant.frames.set(frame.tick, normalizeInput(frame.input));
    }
  }

  function snapshot() {
    return { type: "snapshot", race: id, tick, states: Object.fromEntries(
      [...entrants].map(([playerId, entrant]) => [playerId, entrant.state]),
    ) };
  }

  function advance(now) {
    const target = Math.min(tick + MAX_STEPS_PER_PUMP, Math.floor((now - startAt) / TICK_MS) - INPUT_BUFFER_TICKS);
    if (target <= tick) return;
    const racers = [...entrants.values()];
    const opponents = racers.map(entrant => racers.filter(rival => rival !== entrant).map(rival => rival.state));
    const activeBefore = racers.filter(entrant => !raceEnded(entrant.state)).length;
    while (tick < target) {
      tick++;
      for (const [index, entrant] of racers.entries()) {
        const { frames, state } = entrant;
        const input = frames.get(tick);
        if (input) {
          frames.delete(tick);
          entrant.lastInput = tick;
          const { polarity, phase, ...held } = input;
          entrant.held = { ...held, power: false, reset: false };
        }
        const fallback = tick - entrant.lastInput <= HOLD_INPUT_TICKS ? entrant.held : IDLE_INPUT;
        updateRacer(state, input ?? fallback, tick * STEP, STEP, opponents[index], course);
      }
      for (let first = 0; first < racers.length - 1; first++) {
        for (let second = first + 1; second < racers.length; second++) {
          resolveShipContact(racers[first].state, racers[second].state, tick * STEP);
        }
      }
    }
    const someoneEnded = racers.filter(entrant => !raceEnded(entrant.state)).length < activeBefore;
    if (someoneEnded || tick - published >= SNAPSHOT_INTERVAL) {
      published = tick;
      return snapshot();
    }
  }

  return {
    id, start, grid: [...entrants.keys()], receive, advance, snapshot,
    remove: id => entrants.delete(id),
    finished: () => [...entrants.values()].every(entrant => raceEnded(entrant.state)),
  };
}
