export const pilotStats = [
  { acceleration: 570, topSpeed: 460, boostSpeed: 550, boostThrust: 400, weight: 1000 },
  { acceleration: 605, topSpeed: 455, boostSpeed: 570, boostThrust: 450, weight: 910 },
  { acceleration: 525, topSpeed: 478, boostSpeed: 543, boostThrust: 350, weight: 1240 },
  { acceleration: 630, topSpeed: 440, boostSpeed: 535, boostThrust: 385, weight: 830 },
  { acceleration: 555, topSpeed: 469, boostSpeed: 557, boostThrust: 365, weight: 1150 },
  { acceleration: 617, topSpeed: 448, boostSpeed: 562, boostThrust: 425, weight: 870 },
];

export const engines = ["Stock", "Sprint", "Cruise"];
export const cores = ["Standard", "Pulse", "Surge"];

export function setupFor(pilot, setup) {
  const valid = (value, options) => Number.isInteger(value) && value >= 0 && value < options.length;
  return {
    hull: valid(setup?.hull, pilotStats) ? setup.hull : pilot,
    engine: valid(setup?.engine, engines) ? setup.engine : 0,
    core: valid(setup?.core, cores) ? setup.core : 0,
  };
}

export function statsForPilot(index, setup) {
  const base = pilotStats[index] ?? pilotStats[0];
  if (!setup) return base;
  const { hull, engine, core } = setupFor(index, setup);
  // Matching pilot and hull retain their original physics.
  const average = key => Math.round((base[key] + pilotStats[hull][key]) / 2);
  const drive = [0, 1, -1][engine];
  const boost = [0, 1, -1][core];
  return {
    acceleration: average("acceleration") + drive * 35,
    topSpeed: average("topSpeed") - drive * 12,
    boostThrust: average("boostThrust") + boost * 45,
    boostSpeed: average("boostSpeed") - boost * 15,
    weight: average("weight"),
  };
}
