const key = "slipstream-missions-v1";

export function createMissionRecords(preferences, setId) {
  let saved;
  try { saved = JSON.parse(preferences(key)); } catch { /* Use defaults for damaged saves. */ }
  const state = { missions: saved?.missions ?? {}, sets: saved?.sets ?? {} };
  const persist = () => preferences(key, JSON.stringify(state));
  const read = id => state.missions[id] ?? { attempts: 0, clears: 0, time: null, resets: null };
  const readSetBest = () => state.sets[setId] ?? null;

  function begin(id) {
    const previous = read(id);
    state.missions[id] = { ...previous, attempts: previous.attempts + 1 };
    persist();
  }
  function finish(id, time, resets) {
    const previous = read(id);
    state.missions[id] = {
      ...previous, clears: previous.clears + 1,
      time: Math.min(previous.time ?? Infinity, time),
      resets: Math.min(previous.resets ?? Infinity, resets),
    };
    persist();
    return previous.time === null || time < previous.time;
  }
  function finishSet(time) {
    const improved = time < (readSetBest() ?? Infinity);
    if (improved) {
      state.sets[setId] = time;
      persist();
    }
    return improved;
  }

  return { read, begin, finish, finishSet, get setBest() { return readSetBest(); } };
}
