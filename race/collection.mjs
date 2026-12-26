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
  return { seen, unlock };
}
