import { defaultTrack } from "./tracks.mjs";
import { angleDelta, clamp, createRacer, raceEnded, resolveShipContact, STEP, updateRacer } from "./circuit.mjs";
import { IDLE_INPUT, INPUT_BUFFER_TICKS, MAX_INPUT_BATCH, TICK_MS, normalizeInput } from "./netcode.mjs";
import { raceCountdown } from "./session.mjs";

const INTERPOLATION_TICKS = 5;
const MAX_PREDICTION_TICKS = 30;
const MAX_SNAPSHOTS = 8;

export function createNetworkRace({ id, start, grid, members, selfId, course = defaultTrack }) {
  const roster = new Map(members.map(member => [member.id, member]));
  const self = roster.get(selfId);
  const activeRivals = new Set(grid.filter(peer => peer !== selfId && roster.has(peer)));
  const history = [{
    tick: 0,
    states: Object.fromEntries([...activeRivals].map(peer => [peer, createRacer(roster.get(peer).pilot, grid.indexOf(peer), course, roster.get(peer).setup)])),
  }];
  const pending = new Map();
  let player = createRacer(self.pilot, grid.indexOf(selfId), course, self.setup);
  let confirmedTick = -1;
  let predictedTick = 0;
  let sentTick = 0;
  let officialResult = null;
  let confirmedPlayer;
  let reportedEnd = false;
  let practiceFinish = false;
  let connected = true;
  let startTime = start;
  let visualOffsetX = 0;
  let visualOffsetY = 0;

  function retainMembers(members) {
    const ids = new Set(members.map(member => member.id));
    for (const peer of activeRivals) if (!ids.has(peer)) activeRivals.delete(peer);
  }

  function remoteStates() {
    const { states } = history.at(-1);
    return [...activeRivals].map(peer => states[peer]).filter(Boolean);
  }

  function predict(tick, input, rivals) {
    const elapsed = tick * STEP;
    updateRacer(player, input, elapsed, STEP, rivals, course);
    const lead = clamp((tick - confirmedTick) * STEP, 0, .13);
    for (const rival of rivals) {
      const body = { ...rival, x: rival.x + rival.vx * lead, y: rival.y + rival.vy * lead };
      resolveShipContact(player, body, elapsed, false);
    }
  }

  function receiveSnapshot(snapshot) {
    const state = snapshot.states[selfId];
    if (!connected || snapshot.race !== id || !state || snapshot.tick <= confirmedTick) return;
    confirmedTick = snapshot.tick;
    confirmedPlayer = state;
    history.push(snapshot);
    if (history.length > MAX_SNAPSHOTS) history.shift();

    if (raceEnded(state)) officialResult = state;
    const previous = player;
    player = { ...state, trail: [...state.trail], sectorTimes: [...state.sectorTimes], lapTimes: [...state.lapTimes] };
    for (const tick of pending.keys()) {
      if (tick <= confirmedTick) pending.delete(tick);
    }

    const rivals = remoteStates();
    for (let tick = confirmedTick + 1; tick <= predictedTick && !officialResult; tick++) {
      predict(tick, pending.get(tick) ?? IDLE_INPUT, rivals);
    }
    predictedTick = Math.max(predictedTick, confirmedTick);

    const dx = previous.x + visualOffsetX - player.x;
    const dy = previous.y + visualOffsetY - player.y;
    const smooth = previous.recoveryUntil === player.recoveryUntil && Math.hypot(dx, dy) < 80;
    visualOffsetX = smooth ? dx : 0;
    visualOffsetY = smooth ? dy : 0;
  }

  function remoteView(time) {
    const sample = Math.max(0, time - INPUT_BUFFER_TICKS - INTERPOLATION_TICKS);
    const nextIndex = history.findIndex(snapshot => snapshot.tick >= sample);
    const latest = history.at(-1);
    const next = nextIndex === -1 ? latest : history[nextIndex];
    const previous = nextIndex > 0 ? history[nextIndex - 1] : next;
    const interpolate = next.tick > previous.tick;
    const fraction = interpolate ? clamp((sample - previous.tick) / (next.tick - previous.tick), 0, 1) : 1;
    const extrapolation = nextIndex === -1 ? clamp(sample - latest.tick, 0, 3) * STEP : 0;

    return [...activeRivals].flatMap(peer => {
      const state = latest.states[peer];
      const target = next.states[peer];
      if (!state || !target) return [];
      const source = previous.states[peer] ?? target;
      const canBlend = source.recoveryUntil === target.recoveryUntil;
      const pose = canBlend || fraction === 1 ? target : source;
      const drift = raceEnded(target) ? 0 : extrapolation;
      return [{
        ...state, name: roster.get(peer).name,
        x: canBlend ? source.x + (target.x - source.x) * fraction + target.vx * drift : pose.x,
        y: canBlend ? source.y + (target.y - source.y) * fraction + target.vy * drift : pose.y,
        angle: canBlend ? source.angle + angleDelta(source.angle, target.angle) * fraction : pose.angle,
      }];
    });
  }

  function advance(now, dt, readInput) {
    const realElapsed = (now - startTime) / 1000;
    const elapsed = Math.max(0, realElapsed);
    const time = elapsed * 1000 / TICK_MS;
    const maxTick = connected ? Math.max(confirmedTick, 0) + MAX_PREDICTION_TICKS : predictedTick + MAX_INPUT_BATCH;
    const target = Math.min(Math.floor(time), maxTick);
    const rivals = remoteStates();
    while (predictedTick < target && !officialResult) {
      predictedTick++;
      const input = normalizeInput(readInput());
      if (connected) pending.set(predictedTick, input);
      predict(predictedTick, input, rivals);
    }
    if (!connected && raceEnded(player) && !officialResult) {
      officialResult = player;
      practiceFinish = true;
    }
    const justEnded = !reportedEnd && officialResult !== null;
    reportedEnd ||= justEnded;
    const decay = Math.exp(-dt * 18);
    visualOffsetX *= decay;
    visualOffsetY *= decay;
    return {
      elapsed, countdown: raceCountdown(realElapsed), rivals: remoteView(time), justEnded,
      audioPlayer: connected ? confirmedPlayer ?? player : player,
      player: { ...player, name: self.name, finish: officialResult?.finish ?? null, eliminatedAt: officialResult?.eliminatedAt ?? null },
      renderPlayer: { ...player, x: player.x + visualOffsetX, y: player.y + visualOffsetY, eliminatedAt: officialResult?.eliminatedAt ?? null },
    };
  }

  function flushInputs(send) {
    if (!connected || officialResult || sentTick >= predictedTick) return;
    const frames = [];
    for (const [tick, input] of pending) {
      if (tick <= sentTick) continue;
      frames.push({ tick, input });
      if (frames.length === MAX_INPUT_BATCH) break;
    }
    if (frames.length && send({ type: "inputs", race: id, frames })) sentTick = frames.at(-1).tick;
  }

  function continueLocally(now) {
    if (now >= startTime) startTime = now - predictedTick * TICK_MS;
    connected = false;
    activeRivals.clear();
    pending.clear();
  }

  return { id, course, advance, retainMembers, receiveSnapshot, flushInputs, continueLocally,
    get result() { return officialResult; },
    get practiceFinish() { return practiceFinish; },
  };
}
