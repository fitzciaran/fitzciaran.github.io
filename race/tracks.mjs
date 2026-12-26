import { relayCourses, auroraCourses } from "./bonus-tracks.mjs";
import { GATES_PER_SECTOR, SECTOR_COUNT } from "./timing.mjs";

export const TRACK_SHOULDER = 18;
export const RECHARGE_STRIP_LENGTH = 152;
export const RECHARGE_STRIP_WIDTH = 60;

const definitions = [
  {
    id: "faraday", name: "Faraday Loop", description: "Lift off the accelerator over the lime pads. Recharge on the bends.",
    radius: 102, surface: "#20343e", edge: "#516a70",
    medalTimes: [22.6, 26, 30], sectorPace: [.310, .650, 1],
    anchors: [
      [470, 855], [880, 855], [1270, 904], [1570, 816], [1640, 626],
      [1530, 473], [1630, 284], [1414, 159], [1150, 260], [915, 250],
      [647, 164], [353, 263], [223, 467], [264, 698],
    ],
    strips: [[.235, -45], [.465, -38], [.89, -55]],
    pads: [[.105, 40], [.608, 36]],
  },
  {
    id: "kepler", name: "Kepler Bend", description: "Land the right jump for a speed burst or take the slower charging bridge on the left.",
    radius: 84, surface: "#333344", edge: "#786883",
    medalTimes: [32.9, 36, 40], sectorPace: [.299, .713, 1],
    anchors: [
      [565, 930], [1080, 930], [1435, 917], [1603, 810], [1550, 690],
      [1280, 665], [1135, 560], [1250, 450], [1530, 425], [1665, 302],
      [1540, 165], [1210, 155], [900, 245], [590, 155], [330, 235],
      [204, 460], [238, 710], [360, 885],
    ],
    strips: [[.126, -34], [.45, 35], [.78, -39]],
    // Bring the accelerator up to the lip and cover the straight line off the grid.
    pads: [[.0935, 35, 64]],
    jumpLanes: [[.126, 61, 214, 108, .45, { bridgeSpeed: 360, landingSpeed: 645 }]],
    obstacles: [[.245, 55, 24], [.393, -54, 25], [.758, 51, 26]],
  },
  {
    id: "periapsis", name: "Periapsis Weave", description: "Match the colored lanes to carry speed through the chicanes, or take the clear side.",
    radius: 74, surface: "#263b39", edge: "#628379",
    medalTimes: [25.3, 29.5, 36], sectorPace: [.343, .655, 1],
    anchors: [
      [500, 945], [840, 930], [1040, 833], [1240, 960], [1450, 910],
      [1660, 742], [1690, 560], [1540, 485], [1700, 370], [1550, 205],
      [1290, 205], [1080, 322], [850, 228], [615, 192], [392, 330],
      [306, 530], [160, 700], [260, 875],
    ],
    strips: [[.09, 33], [.50, -34], [.73, 30]],
    polarityLanes: [[.047, -26, 182, 62, "cyan"], [.545, 29, 174, 59, "amber"], [.705, -27, 165, 58, "cyan"]],
    pads: [[.26, 0]],
  },
  {
    id: "ion-causeway", name: "Ion Causeway",
    description: "Three long straights and wide exits. Link the lime pads or use the outer recharge line.",
    radius: 110, surface: "#22384d", edge: "#668bab",
    medalTimes: [24.3, 26.5, 30], sectorPace: [.331, .695, 1],
    anchors: [
      [390, 914], [760, 935], [1195, 935], [1610, 890], [1780, 762],
      [1750, 590], [1555, 455], [1220, 248], [870, 104], [630, 124],
      [485, 294], [335, 540], [228, 752], [250, 855],
    ],
    strips: [[.145, 48], [.505, 50], [.80, 40]],
    pads: [[.06, -25], [.145, -30], [.505, -30], [.785, -25]],
  },
  {
    id: "cinder-switchback", name: "Cinder Switchback",
    description: "Brake for the infield hairpin. Recharge on the outside and save boost for the exit.",
    radius: 76, surface: "#422d29", edge: "#a27261",
    medalTimes: [36.3, 38, 41.5], sectorPace: [.304, .634, 1],
    anchors: [
      [500, 970], [1000, 975], [1450, 1000], [1740, 902], [1840, 693],
      [1740, 476], [1490, 330], [1170, 329], [910, 461], [725, 587],
      [558, 555], [491, 422], [594, 244], [801, 125], [500, 104],
      [232, 230], [155, 487], [210, 744], [310, 894],
    ],
    strips: [[.09, -34], [.52, -38], [.80, 29]],
    pads: [[.19, 22]],
    obstacles: [[.39, 50, 22], [.82, -49, 23]],
  },
  {
    id: "umbra-docks", name: "Umbra Docks",
    description: "Take the ramp across the loading gap or recharge on the service lane. Match amber on the return.",
    radius: 94, surface: "#372c47", edge: "#907bab",
    medalTimes: [23.8, 27, 30], sectorPace: [.314, .671, 1],
    anchors: [
      [465, 910], [819, 867], [1175, 809], [1515, 753], [1695, 625],
      [1705, 398], [1555, 225], [1210, 175], [955, 236], [760, 409],
      [505, 331], [255, 372], [157, 556], [205, 785], [305, 903],
    ],
    strips: [[.095, -42], [.53, 43], [.86, -38]],
    pads: [[.082, 37], [.70, 14]],
    jumpLanes: [[.12, 64, 210, 112, .435]],
    polarityLanes: [[.585, 28, 155, 56, "amber"]],
  },
  {
    id: "halo-run", name: "Halo Run",
    description: "Coast across the twin pads. Cut inside the long bank or run wide to recharge.",
    radius: 112, surface: "#23344a", edge: "#79accf",
    medalTimes: [33, 36.5, 40.5], sectorPace: [.356, .683, 1],
    anchors: [
      [500, 1050], [930, 1050], [1440, 1050], [1920, 1050], [2220, 925],
      [2320, 625], [2200, 310], [1900, 175], [1630, 235], [1370, 470],
      [1140, 510], [900, 390], [620, 175], [350, 180], [145, 395],
      [120, 710], [240, 945],
    ],
    strips: [[.17, 58], [.38, 53], [.61, -48], [.88, 48]],
    pads: [[.072, -25], [.158, -25], [.45, -24], [.665, 11], [.815, -26]],
  },
  {
    id: "eclipse-crown", name: "Eclipse Crown",
    description: "Jump right or charge left. Switch to amber at the first peak and cyan at the second.",
    radius: 92, surface: "#382841", edge: "#bb779e",
    medalTimes: [32.5, 37.5, 45], sectorPace: [.30, .658, 1],
    anchors: [
      [510, 1150], [940, 1150], [1370, 1150], [1840, 1150], [2060, 1010],
      [2080, 775], [1870, 610], [1840, 360], [1690, 165], [1460, 180],
      [1280, 490], [1110, 660], [930, 585], [770, 270], [560, 145],
      [360, 245], [325, 515], [160, 725], [125, 940], [260, 1105],
    ],
    strips: [[.126, -43], [.32, 43], [.55, -40], [.84, 38]],
    pads: [[.094, 39], [.455, -20], [.755, -25]],
    jumpLanes: [[.126, 62, 218, 108, .45]],
    polarityLanes: [[.415, -19, 170, 85, "amber"], [.713, -18, 164, 86, "cyan"]],
    obstacles: [[.282, 61, 23], [.58, -63, 22], [.865, 63, 24]],
  },
  {
    id: "solar-speedway", name: "Solar Speedway",
    description: "Coast over the paired pads. Ride the long bank into the dogleg.",
    radius: 115, surface: "#413431", edge: "#d69452",
    medalTimes: [24.9, 27, 31], sectorPace: [.33,.67,1],
    anchors: [
      [490,950],[970,950],[1520,950],[1840,840],[1960,570],[1850,295],
      [1550,165],[1200,195],[860,335],[500,350],[235,440],[160,650],[245,865],
    ],
    strips: [[.21,52],[.54,44],[.87,48]],
    pads: [[.068,0],[.15,0],[.49,-26],[.71,-18]],
  },
  {
    id: "tidal-quay", name: "Tidal Quay",
    description: "Hug the harbour wall, then hold cyan for the sweeping return.",
    radius: 96, surface: "#153946", edge: "#44afad",
    medalTimes: [28.8, 33, 38], sectorPace: [.33,.67,1],
    anchors: [
      [450,1030],[900,1030],[1210,990],[1440,810],[1740,760],[1930,610],
      [1890,330],[1660,180],[1400,240],[1260,465],[1050,560],[810,470],
      [570,235],[330,190],[155,365],[205,630],[200,880],
    ],
    strips: [[.175,40],[.42,42],[.79,42]],
    pads: [[.065,0],[.31,-8],[.87,-18]],
    polarityLanes: [[.62,20,180,72,"cyan"]],
  },
  {
    id: "vector-park", name: "Vector Park",
    description: "Thread the esses. Take amber on entry and flick back to cyan before the last bend.",
    radius: 86, surface: "#253b34", edge: "#88b566",
    medalTimes: [30.4, 35, 42], sectorPace: [.33,.67,1],
    anchors: [
      [465,1080],[900,1080],[1220,930],[1490,1010],[1770,950],[1900,730],
      [1810,505],[1580,365],[1450,165],[1210,155],[1080,350],[940,615],
      [730,590],[640,340],[435,200],[205,325],[170,580],[285,805],
    ],
    strips: [[.15,42],[.45,39],[.79,40]],
    pads: [[.074,0],[.335,0]],
    polarityLanes: [[.37,-18,160,76,"amber"],[.88,-14,155,72,"cyan"]],
  },
  {
    id: "rift-ridge", name: "Rift Ridge",
    description: "Launch right over the fault or take the left bridge. Save boost for the canyon exit.",
    radius: 90, surface: "#362844", edge: "#b580dc",
    medalTimes: [35, 42.5, 49], sectorPace: [.33,.67,1],
    anchors: [
      [490,1190],[980,1190],[1450,1190],[1910,1190],[2140,1010],[2070,745],
      [1740,625],[1600,440],[1700,220],[1470,130],[1160,280],[1110,630],
      [910,800],[675,680],[595,400],[405,255],[165,420],[185,740],[215,1020],
    ],
    strips: [[.12,-42],[.37,36],[.7,40],[.885,38]],
    pads: [[.092,38],[.52,-10],[.82,-15]],
    jumpLanes: [[.12,62,216,108,.45]],
    obstacles: [[.305,62,22],[.74,62,22]],
  },
  {
    id: "lunar-mint", name: "Lunar Mint",
    description: "Follow the inside curve of the coin press. Coast over the triple pads.",
    radius: 108, surface: "#30304b", edge: "#c399ff",
    medalTimes: [24.7, 26.5, 31], sectorPace: [.315, .645, 1],
    anchors: [
      [510,1030],[940,1030],[1340,1030],[1710,935],[1900,650],[1860,340],
      [1580,160],[1230,185],[900,390],[650,575],[315,610],[175,785],[260,960],
    ],
    strips: [[.125,55],[.435,44],[.82,42]],
    pads: [[.065,-12],[.123,-12],[.181,-12],[.625,-21]],
  },
  {
    id: "echo-basin", name: "Echo Basin",
    description: "Cut between the radar dishes. Ride amber through the back straight and return on cyan.",
    radius: 96, surface: "#173d48", edge: "#77e3fb",
    medalTimes: [29, 32, 35], sectorPace: [.33, .675, 1],
    anchors: [
      [525,1020],[890,990],[1190,810],[1440,840],[1720,1000],[1960,930],
      [2060,710],[1920,460],[1550,270],[1230,210],[940,300],[560,135],
      [285,210],[185,450],[255,805],
    ],
    strips: [[.2,45],[.51,42],[.79,44]],
    pads: [[.065,0],[.4,0],[.71,-18]],
    polarityLanes: [[.54,-28,185,69,"amber"],[.906,-20,155,72,"cyan"]],
  },
  {
    id: "gate-nine", name: "Gate Nine",
    description: "Take the right ramp into the shipyard. Brake early for the double hairpin.",
    radius: 88, surface: "#412c37", edge: "#ea9265",
    medalTimes: [32.5, 41, 48], sectorPace: [.331, .656, 1],
    anchors: [
      [510,1130],[920,1130],[1340,1130],[1750,1110],[1930,945],[1890,735],
      [1660,550],[1860,340],[1740,140],[1430,200],[1170,535],[980,695],
      [795,570],[655,240],[410,175],[185,315],[195,580],[355,805],[320,1010],
    ],
    strips: [[.114,-38],[.35,37],[.61,38],[.86,40]],
    pads: [[.09,36],[.48,0],[.805,0]],
    jumpLanes: [[.114,60,208,108,.45,{ bridgeSpeed: 360, landingSpeed: 645 }]],
  },
  {
    id: "zero-hour", name: "Zero Hour",
    description: "Thread the clock hands and switch from cyan to amber before the final S.",
    radius: 82, surface: "#39244b", edge: "#ef82ca",
    medalTimes: [29.2, 35, 45], sectorPace: [.33, .655, 1],
    anchors: [
      [520,1120],[970,1100],[1230,915],[1460,750],[1710,840],[1950,740],
      [1920,470],[1650,275],[1400,130],[1140,195],[960,475],[740,540],
      [525,340],[285,300],[155,495],[300,705],[195,970],
    ],
    strips: [[.18,37],[.445,34],[.688,40],[.89,38]],
    pads: [[.07,0],[.37,-12],[.56,0]],
    polarityLanes: [[.215,-22,162,70,"cyan"],[.79,-20,148,65,"amber"]],
    obstacles: [[.31,55,22],[.68,-54,22]],
  },
];

function spline(a, b, c, d, t) {
  return 0.5 * (2 * b + (c - a) * t +
    (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3);
}

export function courseOffset(progress, reference, length) {
  return ((progress - reference + length / 2) % length + length) % length - length / 2;
}

export function buildTrack({
  anchors, strips, open = false, pads = [], obstacles = [], polarityLanes = [], jumpLanes = [],
  zones = [], bumpers = [], gaps = [], shutters = [], ...course
}) {
  const centerline = [];
  for (let i = 0; i < anchors.length - Number(open); i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map(offset =>
      anchors[open ? Math.max(0, Math.min(i + offset, anchors.length - 1)) :
        (i + offset + anchors.length) % anchors.length]);
    for (let j = 0; j < 14; j++) {
      centerline.push({ x: spline(a[0], b[0], c[0], d[0], j / 14), y: spline(a[1], b[1], c[1], d[1], j / 14) });
    }
  }
  if (open) centerline.push({ x: anchors.at(-1)[0], y: anchors.at(-1)[1] });

  let trackLength = 0;
  const segmentStarts = open ? centerline.slice(0, -1) : centerline;
  const segments = segmentStarts.map((point, index) => {
    const next = centerline[(index + 1) % centerline.length];
    const dx = next.x - point.x;
    const dy = next.y - point.y;
    const length = Math.hypot(dx, dy);
    const segment = { ...point, dx, dy, length, start: trackLength, angle: Math.atan2(dy, dx) };
    trackLength += length;
    return segment;
  });

  function pointAt(distance) {
    const wrapped = open ? Math.max(0, Math.min(distance, trackLength)) :
      (distance % trackLength + trackLength) % trackLength;
    const segment = segments.find(({ start, length }) => wrapped < start + length) ?? segments.at(-1);
    const fraction = (wrapped - segment.start) / segment.length;
    return { x: segment.x + segment.dx * fraction, y: segment.y + segment.dy * fraction, angle: segment.angle };
  }

  function nearestTrack(x, y, reference, window) {
    let bestDistance = Infinity;
    let bestX;
    let bestY;
    let progress;
    for (const segment of segments) {
      const projection = ((x - segment.x) * segment.dx + (y - segment.y) * segment.dy) / segment.length ** 2;
      const t = Math.max(0, Math.min(1, projection));
      const distanceAlongCourse = segment.start + segment.length * t;
      if (reference !== undefined &&
          Math.abs(open ? distanceAlongCourse - reference : courseOffset(distanceAlongCourse, reference, trackLength)) > window) continue;
      const px = segment.x + segment.dx * t;
      const py = segment.y + segment.dy * t;
      const squared = (x - px) ** 2 + (y - py) ** 2;
      if (squared < bestDistance) {
        bestDistance = squared;
        bestX = px;
        bestY = py;
        progress = distanceAlongCourse;
      }
    }
    return { x: bestX, y: bestY, distance: Math.sqrt(bestDistance), progress };
  }

  const gateCount = open ? 5 : GATES_PER_SECTOR * SECTOR_COUNT;
  const gateOrigin = open ? 130 : 0;
  const gateSpacing = open ? (trackLength - gateOrigin - 95) / (gateCount - 1) : trackLength / gateCount;
  const gates = Array.from({ length: gateCount }, (_, index) => pointAt(gateOrigin + index * gateSpacing));
  const pickups = open ? [] : [.16, .39, .62, .85].map(fraction => pointAt(fraction * trackLength));
  function featureAt(fraction, offset) {
    const point = pointAt(fraction * trackLength);
    const cos = Math.cos(point.angle);
    const sin = Math.sin(point.angle);
    return { ...point, x: point.x - sin * offset, y: point.y + cos * offset, cos, sin };
  }
  const rechargeStrips = strips.map(([fraction, offset]) => featureAt(fraction, offset));
  const speedPads = pads.map(([fraction, offset, width = 48]) => ({ ...featureAt(fraction, offset), length: 92, width }));
  const polarity = polarityLanes.map(([fraction, offset, length, width, polarity]) =>
    ({ ...featureAt(fraction, offset), progress: trackLength * fraction, length, width, polarity }));
  const barriers = obstacles.map(([fraction, offset, radius]) => ({ ...featureAt(fraction, offset), radius }));
  const ramps = jumpLanes.map(([fraction, offset, length, width, flightTime, rewards]) =>
    ({ ...featureAt(fraction, offset), progress: trackLength * fraction, start: -length / 2, end: length / 2,
      width, offset, flightTime, ...rewards }));

  const padding = course.radius + TRACK_SHOULDER + 1;
  const xs = centerline.map(point => point.x);
  const ys = centerline.map(point => point.y);
  const x = Math.floor(Math.min(...xs) - padding);
  const y = Math.floor(Math.min(...ys) - padding);
  const bounds = {
    x, y, width: Math.ceil(Math.max(...xs) + padding) - x, height: Math.ceil(Math.max(...ys) + padding) - y,
  };

  return { ...course, open, centerline, length: trackLength, pointAt, nearestTrack,
    gateOrigin, gateSpacing, gates, pickups, rechargeStrips, speedPads, gaps: [...gaps, ...ramps], shutters,
    bumpers: [...bumpers, ...barriers], zones: [...zones, ...polarity], bounds };
}

export const tracks = definitions.map(buildTrack);
export const defaultTrack = tracks[0];
// The original championship and its overall rankings keep their fixed roster.
export const bonusTracks = [
  ...relayCourses.map(def => buildTrack({ ...def, cupId: "relay" })),
  ...auroraCourses.map(def => buildTrack({ ...def, cupId: "aurora" })),
];
export const allTracks = [...tracks, ...bonusTracks];
const trackIndex = new Map(allTracks.map(track => [track.id, track]));
export const getTrack = id => trackIndex.get(id);
