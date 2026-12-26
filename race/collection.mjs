import { tracks } from "./tracks.mjs";
import { baseCups, cups } from "./arcade.mjs";
import { pilotStats } from "./pilots.mjs";

// Store each discovery independently so two open tabs can't undo each other.
export function createCollection(preferences) {
  const session = new Set();
  const key = (cup, pilot) => "slipstream-ending-" + cup + "-" + pilot;
  const seen = (cup, pilot) => session.has(key(cup, pilot)) || preferences(key(cup, pilot)) === "1";
  function unlock(cup, pilot) {
    if (seen(cup, pilot)) return false;
    const id = key(cup, pilot);
    session.add(id);
    preferences(id, "1");
    return true;
  }
  function completed() {
    return baseCups.filter(c => pilotStats.some((_, i) => seen(c.id, i))).length;
  }
  const available = cup => !cup.requires || completed() >= cup.requires;
  function availableTracks() {
    const extras = cups.filter(c => c.requires && available(c));
    return [...tracks, ...extras.flatMap(c => c.courses)];
  }
  return { seen, unlock, completed, available, availableTracks };
}
