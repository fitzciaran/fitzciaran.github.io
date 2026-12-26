const key = "slipstream-missions-v1";

export function createMissionRecords(preferences, setId) {
  let saved;
  try { saved = JSON.parse(preferences(key)); } catch { /* Use defaults for damaged saves. */ }
  const state = { missions: saved?.missions ?? {}, sets: saved?.sets ?? {} };
  const persist = () => preferences(key, JSON.stringify(state));
  const scope = (id, pilot) => pilot == null ? id : id + ":pilot:" + pilot;
  const read = (id, pilot) => state.missions[scope(id, pilot)] ?? { attempts: 0, clears: 0, time: null, resets: null };
  function setRecord(pilot) {
    const saved = state.sets[scope(setId, pilot)];
    return typeof saved === "number" ? { time: saved } : saved ?? { time: null };
  }

  const owners = pilot => pilot == null ? [null] : [null, pilot];

  function begin(id, pilot) {
    for (const owner of owners(pilot)) {
      const previous = read(id, owner);
      state.missions[scope(id, owner)] = { ...previous, attempts: previous.attempts + 1 };
    }
    persist();
  }

  function finish(id, time, resets, by) {
    const improved = time < (read(id).time ?? Infinity);
    for (const owner of owners(by?.pilot)) {
      const previous = read(id, owner);
      state.missions[scope(id, owner)] = {
        ...previous, clears: previous.clears + 1,
        ...(time < (previous.time ?? Infinity) && { time, by }),
        ...(resets < (previous.resets ?? Infinity) && { resets, resetsBy: by }),
      };
    }
    persist();
    return improved;
  }

  function finishSet(time, by) {
    const improved = time < (setRecord().time ?? Infinity);
    for (const owner of owners(by?.pilot)) {
      if (time < (setRecord(owner).time ?? Infinity)) state.sets[scope(setId, owner)] = { time, by };
    }
    persist();
    return improved;
  }

  return { read, begin, finish, finishSet, setRecord, get setBest() { return setRecord().time; } };
}
