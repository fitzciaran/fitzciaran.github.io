export const LAP_COUNT = 3;
export const SECTOR_COUNT = 3;
export const GATES_PER_SECTOR = 4;
const medalNames = ["Gold", "Silver", "Bronze"];

export function medalTargets(track) {
  return medalNames.map((name, index) => ({ name, time: track.medalTimes[index] }));
}

export function displayTime(seconds) {
  if (seconds === null) return "—";
  return displayMilliseconds(Math.max(0, Math.floor(seconds * 1000)));
}

export function displayMilliseconds(ms) {
  return Math.floor(ms / 60_000) + ":" + String(Math.floor(ms / 1000) % 60).padStart(2, "0") +
    "." + String(ms % 1000).padStart(3, "0");
}

export function recordTimingGate(racer, gate, elapsed) {
  if (gate % GATES_PER_SECTOR !== 0) return;
  if (racer.sectorStart !== null) {
    const sector = racer.sectorTimes.length + 1;
    const duration = elapsed - racer.sectorStart;
    racer.sectorTimes.push(duration);
    racer.lastSector = { lap: racer.laps + 1, sector, duration, elapsed };
  }
  racer.sectorStart = elapsed;
  if (gate !== 0) return;

  if (racer.lapStart !== null) {
    racer.laps++;
    const duration = elapsed - racer.lapStart;
    racer.lapTimes.push({ duration, sectors: racer.sectorTimes });
    racer.bestLap = Math.min(racer.bestLap ?? Infinity, duration);
    racer.sectorTimes = [];
  }
  racer.lapStart = elapsed;
}

export function bestTimedLap(laps, reference = null) {
  return laps.reduce((best, lap) => !best || lap.duration < best.duration ? lap : best, reference);
}

export function medalFor(time, track) {
  return medalTargets(track).find(target => time <= target.time)?.name ?? null;
}

export function goldSplit(split, track) {
  const launchAllowance = 0.6;
  const completed = split.lap - 1 + track.sectorPace[split.sector - 1];
  const target = launchAllowance + (track.medalTimes[0] - launchAllowance) * completed / LAP_COUNT;
  return split.elapsed - target;
}

export function bestSectors(laps) {
  if (!laps.length) return null;
  const sectors = Array.from({ length: SECTOR_COUNT }, (_, i) =>
    Math.min(...laps.map(lap => lap.sectors[i])));
  return { sectors, duration: sectors.reduce((sum, time) => sum + time, 0) };
}

// Both intervals start at a timing gate. The launch only counts toward the race clock.
export function splitComparison(player, referenceLap, ghostTimes) {
  const split = player.lastSector;
  if (!split) return null;
  const lapEnd = split.sector === SECTOR_COUNT;
  const duration = lapEnd ? player.lapTimes[split.lap - 1].duration : split.duration;
  const best = bestTimedLap(player.lapTimes.slice(0, split.lap - 1), referenceLap);
  const end = ((split.lap - 1) * SECTOR_COUNT + split.sector) * GATES_PER_SECTOR;
  const start = end - (lapEnd ? SECTOR_COUNT : 1) * GATES_PER_SECTOR;
  const ghostDuration = (ghostTimes[end] - ghostTimes[start]) / 1000;
  return {
    lapEnd, duration,
    bestDelta: best ? duration - (lapEnd ? best.duration : best.sectors[split.sector - 1]) : null,
    ghostDelta: ghostDuration > 0 ? duration - ghostDuration : null,
  };
}
