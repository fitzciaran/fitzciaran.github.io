import { buildTrack } from "./tracks.mjs";

const straight = end => [[-160, 540], [280, 540], [760, 540], [end, 540]];

function mission(id, name, group, description, anchors, rules) {
  const { medalTimes, strips = [], radius = 91, gaps = [], bumpers = [], zones = [], shutters = [] } = rules;
  return buildTrack({
    id, name, group, description, radius, medalTimes, anchors, strips, open: true,
    surface: "#203640", edge: "#5b7e87", gaps, bumpers, zones, shutters,
  });
}

export const dragTest = {
  ...mission("drag-test", "Drag Test", "sprint", "Build speed, then release the accelerator while boosting.", straight(2910), {
    radius: 87, medalTimes: [5.95, 6.65, 7.5],
  }),
  dragTest: true,
};

export const missions = [
  mission("first-jump", "First Jump", "flight", "Line up straight. Boost just before the ramp.",
    straight(1510), {
      medalTimes: [3.35, 3.85, 5.3],
      gaps: [{ start: 748, end: 970, y: 540, flightTime: .455, resetX: 360 }],
    }),
  mission("bumper-lane", "Bumper Lane", "flight", "Weave through the bumpers. A hit costs speed.",
    [[-160, 540], [210, 540], [510, 475], [830, 548], [1150, 608], [1450, 535], [1780, 535]], {
      medalTimes: [4.55, 5.6, 7.4], radius: 96,
      bumpers: [{ x: 460, y: 458, radius: 36 }, { x: 789, y: 557, radius: 37 },
        { x: 1145, y: 594, radius: 39 }, { x: 1500, y: 556, radius: 34 }],
    }),
  mission("cross-current", "Cross Current", "flight", "Match the lane symbol to keep your speed.",
    straight(1590), {
      medalTimes: [3.45, 4.25, 5.6],
      zones: [{ start: 230, end: 505, polarity: "cyan" }, { start: 535, end: 884, polarity: "amber" },
        { start: 915, end: 1260, polarity: "cyan" }],
    }),
  mission("relay", "Relay", "flight", "Land the jump, match polarity, then find a line through the bumpers.",
    straight(2070), {
      medalTimes: [4.75, 5.2, 7.6], strips: [[.53, 0]],
      gaps: [{ start: 580, end: 799, y: 540, flightTime: .455, resetX: 225 }],
      zones: [{ start: 910, end: 1210, polarity: "amber" }, { start: 1250, end: 1575, polarity: "cyan" },
        { start: 1620, end: 1890, polarity: "amber" }],
      bumpers: [{ x: 1110, y: 509, radius: 33 }, { x: 1485, y: 573, radius: 37 }, { x: 1810, y: 517, radius: 34 }],
    }),
  mission("ghost-key", "Ghost Key", "puzzle", "Phase through the first shutter. Take the upper gap at the second.",
    straight(1650), {
      medalTimes: [4.15, 4.9, 7.3], radius: 98,
      shutters: [{ x: 700, width: 42, top: 399, bottom: 681 }, { x: 1225, width: 42, top: 509, bottom: 681 }],
    }),
  dragTest,
];

export const flightMissions = missions.filter(course => course.group === "flight");
export const flightSetId = flightMissions.map(course => course.id).join("/");

export function createFlightRun() {
  let index = 0;
  let time = 0;
  let stageTime = 0;
  let stageCleared = false;
  const splits = [];
  const hasNext = () => stageCleared && index < flightMissions.length - 1;
  return {
    get course() { return flightMissions[index]; },
    get time() { return time; },
    get splits() { return splits; },
    get stageCleared() { return stageCleared; },
    get hasNext() { return hasNext(); },
    get complete() { return stageCleared && !hasNext(); },
    countAttempt(seconds, cleared = false) {
      if (stageCleared) return;
      time += seconds;
      stageTime += seconds;
      stageCleared = cleared;
      if (cleared) splits.push({ course: flightMissions[index], time: stageTime, total: time });
    },
    next() {
      if (!hasNext()) return null;
      index++;
      stageTime = 0;
      stageCleared = false;
      return flightMissions[index];
    },
  };
}
