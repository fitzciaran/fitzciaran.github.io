import { bestTimedLap, SECTOR_COUNT } from "./timing.mjs";

function validTime(time) {
  return Number.isFinite(time) && time > 0 ? time : null;
}

function validLap(lap) {
  return lap && validTime(lap.duration) && Array.isArray(lap.sectors) &&
    lap.sectors.length === SECTOR_COUNT && lap.sectors.every(validTime) ? lap : null;
}

function parse(value) {
  try { return JSON.parse(value ?? "null"); } catch { return null; }
}

function lowerTime(first, second) {
  if (first === null) return second;
  if (second === null) return first;
  return Math.min(first, second);
}

export function recordAchievements(before, current, saved) {
  function brokeRecord(candidate, prior, record) {
    return validTime(candidate) !== null && candidate === record && (prior === null || candidate < prior);
  }
  return {
    race: brokeRecord(current.finish, before.finish, saved.finish),
    lap: brokeRecord(current.lap?.duration ?? null, before.lap?.duration ?? null, saved.lap?.duration ?? null),
  };
}

export function createTrackRecords(preferences) {
  const memory = new Map();
  const keyFor = id => "slipstream-records:" + id;

  function read(id) {
    const saved = parse(preferences(keyFor(id)));
    const cached = memory.get(id);
    const legacyFinish = id === "faraday" ? validTime(Number(preferences("slipstream-faraday-best"))) : null;
    const legacyLap = id === "faraday" ? validLap(parse(preferences("slipstream-faraday-best-lap"))) : null;
    const laps = [validLap(saved?.lap), validLap(cached?.lap)].filter(Boolean);
    return {
      finish: lowerTime(lowerTime(validTime(saved?.finish), validTime(cached?.finish)), legacyFinish),
      lap: bestTimedLap(laps, legacyLap),
    };
  }

  function save(id, { finish = null, lap = null }) {
    const current = read(id);
    const candidate = validLap(lap);
    const record = {
      finish: lowerTime(current.finish, validTime(finish)),
      lap: candidate ? bestTimedLap([candidate], current.lap) : current.lap,
    };
    memory.set(id, record);
    preferences(keyFor(id), JSON.stringify(record));
    return record;
  }

  return { read, save };
}
