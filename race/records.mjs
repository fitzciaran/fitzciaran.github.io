import { pilotStats, setupFor } from "./pilots.mjs";
import { SECTOR_COUNT } from "./timing.mjs";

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
  const keyFor = (id, pilot) => "slipstream-records:" + id + (pilot == null ? "" : ":pilot:" + pilot);

  function merge(previous, candidate) {
    const next = { ...previous };
    for (const key of ["finish", "lap"]) {
      const time = value => key === "finish" ? validTime(value) : validLap(value)?.duration;
      if ((time(candidate?.[key]) ?? Infinity) >= (time(previous[key]) ?? Infinity)) continue;
      next[key] = candidate[key];
      const field = key + "By";
      const by = candidate[field];
      if (Number.isInteger(by?.pilot) && pilotStats[by.pilot]) {
        next[field] = { pilot: by.pilot, setup: setupFor(by.pilot, by.setup) };
      } else delete next[field];
    }
    return next;
  }

  function read(id, pilot) {
    const key = keyFor(id, pilot);
    let best = merge({ finish: null, lap: null }, parse(preferences(key)));
    best = merge(best, memory.get(key));
    if (pilot == null && id === "faraday") {
      best = merge(best, {
        finish: Number(preferences("slipstream-faraday-best")),
        lap: parse(preferences("slipstream-faraday-best-lap")),
      });
    }
    return best;
  }

  function save(id, { finish, lap, pilot, setup }) {
    const by = Number.isInteger(pilot) && pilotStats[pilot] ? { pilot, setup } : null;
    function update(index) {
      const key = keyFor(id, index);
      const record = merge(read(id, index), { finish, lap, finishBy: by, lapBy: by });
      memory.set(key, record);
      preferences(key, JSON.stringify(record));
      return record;
    }
    if (by) update(pilot);
    return update();
  }

  return { read, save };
}
