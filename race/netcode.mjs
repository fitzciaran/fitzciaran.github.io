import { STEP, clamp } from "./circuit.mjs";

export const TICK_MS = STEP * 1000;
export const INPUT_BUFFER_TICKS = 6;
export const SNAPSHOT_INTERVAL = 3;
export const MAX_INPUT_BATCH = 24;
export const IDLE_INPUT = Object.freeze({ turn: 0, throttle: false, brake: false, boost: false, power: false, reset: false });

export function normalizeInput(input) {
  return {
    turn: Number.isFinite(input.turn) ? clamp(input.turn, -1, 1) : 0,
    aim: Number.isFinite(input.aim) ? clamp(input.aim, -Math.PI, Math.PI) : undefined,
    throttle: input.throttle === true,
    brake: input.brake === true,
    boost: input.boost === true,
    power: input.power === true,
    reset: input.reset === true,
    ...(input.polarity === true && { polarity: true }),
    ...(input.phase === true && { phase: true }),
  };
}
