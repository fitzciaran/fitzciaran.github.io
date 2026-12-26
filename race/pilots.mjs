export const pilotStats = [
  { acceleration: 570, topSpeed: 460, boostSpeed: 550, boostThrust: 400, weight: 1000 },
  { acceleration: 605, topSpeed: 455, boostSpeed: 570, boostThrust: 450, weight: 910 },
  { acceleration: 525, topSpeed: 478, boostSpeed: 543, boostThrust: 350, weight: 1240 },
  { acceleration: 630, topSpeed: 440, boostSpeed: 535, boostThrust: 385, weight: 830 },
  { acceleration: 555, topSpeed: 469, boostSpeed: 557, boostThrust: 365, weight: 1150 },
  { acceleration: 617, topSpeed: 448, boostSpeed: 562, boostThrust: 425, weight: 870 },
];

export function statsForPilot(index) {
  return pilotStats[index] ?? pilotStats[0];
}
