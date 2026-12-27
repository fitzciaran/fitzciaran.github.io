const original = {
  chords: [[38,45,50,53], [34,41,46,50], [41,48,53,57], [36,43,48,55]],
  bass: "0-2-001-0-210-1-", lead: "-23--1-3-2-1-32-", kicks: [0,6,8,14],
  beat: .12, voice: "triangle",
};
const tide = {
  chords: [[36,43,47,52], [40,47,50,55], [33,40,43,48], [38,45,48,53]],
  bass: "0--1--2-0--1-2--", lead: "3--2-1----23--1-", kicks: [0,7,10],
  beat: .128, voice: "sine",
};
const forge = {
  chords: [[35,42,47,50], [35,42,45,50], [31,38,43,47], [33,40,45,49]],
  bass: "002-0-1-002-0-21", lead: "--1---2-3--2-1--", kicks: [0,4,8,12,15],
  beat: .11, voice: "square",
};
const orbit = {
  chords: [[33,40,48,52], [41,48,52,57], [36,43,50,52], [43,50,53,59]],
  bass: "0--2-1--0-2--1--", lead: "1-23-21-2-13-2-1", kicks: [0,3,8,10],
  beat: .116, voice: "triangle",
};

export function scoreFor(id) {
  switch (id) {
    case "tidal-quay": case "echo-basin": case "gantry-row": case "mirror-floe": return tide;
    case "cinder-switchback": case "rift-ridge": case "solar-speedway": case "zero-hour":
    case "copper-spine": case "breaker-span": case "split-second": return forge;
    case "kepler": case "halo-run": case "lunar-mint": case "gate-nine":
    case "vulpine-orbit": case "lantern-gate": return orbit;
    default: return original;
  }
}

// Fractions of the lap along the harbour wall and the two basin shores.
const shores = {
  "tidal-quay": [[.18,.48], [.78,.96]],
  "echo-basin": [[.05,.30], [.46,.73]],
};

export function waterDepth(course, progress) {
  const ranges = shores[course?.id];
  if (!ranges || !Number.isFinite(progress)) return 0;
  const position = (progress / course.length % 1 + 1) % 1;
  for (const [start, end] of ranges) {
    if (position > start && position < end) return Math.min(1, (position - start) / .05, (end - position) / .05);
  }
  return 0;
}

// Filter the score before the volume fader. A single dotted-eighth reflection
// stays in time even when entering a shore halfway through a bar.
export function createMusicSpace(context, output) {
  const filter = context.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 20000;
  filter.Q.value = -.5;
  filter.connect(output);
  const delay = context.createDelay();
  const echo = context.createGain();
  echo.gain.value = 0;
  filter.connect(delay).connect(echo).connect(output);
  let depth = 0;
  function setDepth(value) {
    if (value === depth) return;
    depth = value;
    filter.frequency.setTargetAtTime(20000 * .048 ** depth, context.currentTime, .065);
    echo.gain.setTargetAtTime(depth * .32, context.currentTime, .08);
  }
  return { input: filter, setDepth, setBeat(beat) { delay.delayTime.value = beat * 3; } };
}
