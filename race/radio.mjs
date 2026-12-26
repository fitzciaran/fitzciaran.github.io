import { LAP_COUNT } from "./timing.mjs";

// A pass must cross a full ship length. Race progress includes completed laps,
// so a lapped ship at the same corner cannot trigger a position call.
const clearance = 18;
function competing(ship, time) {
  return ship.crossed > 0 && !ship.missedGate && !ship.fall &&
    ship.finish == null && ship.eliminatedAt == null && !(ship.recoveryUntil > time);
}

export function createRaceRadio() {
  const history = new Map();
  let finalCalled = false;
  let nextCall = 1.6;
  let nextWarning = 5;
  let current;
  return (player, rivals, time, place) => {
    if (!competing(player, time)) {
      history.clear();
      current = undefined;
      return;
    }
    const final = player.laps === LAP_COUNT - 1;
    let passed, lost, closing;
    for (const other of rivals) {
      if (!competing(other, time)) {
        history.delete(other.slot);
        continue;
      }
      const gap = other.progress - player.progress;
      const previous = history.get(other.slot);
      const side = Math.abs(gap) >= clearance ? Math.sign(gap) : previous?.side;
      const nearby = previous && time - previous.at < .35 && Math.abs(gap) < 160 &&
        Math.abs(gap - previous.gap) < 120 && Math.hypot(player.x-other.x,player.y-other.y) < 215;
      if (nearby && previous.side && side !== previous.side) {
        if (side < 0) passed = other;
        else lost = other;
      }
      if (nearby && gap < -36 && gap > -115 && previous.gap < gap - 2 &&
          Math.hypot(other.vx,other.vy) > Math.hypot(player.vx,player.vy) + 35) closing = other;
      history.set(other.slot, { gap, side, at:time });
    }

    function call(type, speaker) {
      current = { type, speaker, at:time };
      nextCall = time + 2.4;
      nextWarning = time + 6;
    }
    // Clear a stale message if the other pilot immediately retakes the place.
    if (current && current.type !== "final") {
      const expected = current.type === "lost" ? 1 : -1;
      const recent = history.get(current.speaker.slot);
      if (recent?.at !== time || recent.side !== expected) current = undefined;
    }
    if (final && !finalCalled) {
      finalCalled = true;
      call("final",player);
    } else if (time >= nextCall) {
      if (passed && !lost) call(place === 1 ? "lead" : "pass",passed);
      else if (lost && !passed) call("lost",lost);
      else if (closing && time >= nextWarning) call("closing",closing);
    }
    if (current && time - current.at < 1.85) return current;
  };
}

// A rival has a different line when overtaking and when being overtaken.
const calls = [
  ["Hey! I was using that line!", "Breakfast is on you!", "Last one buys breakfast!"],
  ["You stole my spotlight.", "Mind the high notes!", "Time for the encore."],
  ["Right past my good eye.", "Still got it.", "Bring her home in one piece."],
  ["Wait, that was legal?", "Page nine. Overtaking!", "Just like the simulator!"],
  ["Updating my calculations.", "Factory spec. Almost.", "No spare parts left."],
  ["Express delivery, huh?", "Special delivery!", "One last delivery."],
];

export function radioText(event, arcade) {
  const { type, speaker } = event;
  const name = speaker.name;
  const lines = calls[speaker.pilot];
  switch (type) {
    case "final": return ["Final lap", arcade ? lines[2] : "One lap to the flag"];
    case "closing": return ["Closing fast", name + " behind you"];
    case "lead": return ["You took the lead", arcade ? lines[0] : "Passed " + name];
    case "pass": return ["Passed " + name, arcade ? lines[0] : "Position gained"];
    case "lost": return [name + " passed you", arcade ? lines[1] : "Position lost"];
  }
}
