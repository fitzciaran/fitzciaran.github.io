// Distances for lane features are fractions of one lap, measured from the grid.
export const relayCourses = [
  {
    id: "copper-spine", name: "Copper Spine", signs: ["COAST THE PADS", "HIGH VOLTAGE", "COIL 03"],
    description: "Coast across the capacitor pads. Hold the inside of the long bend or recharge wide.",
    radius: 110, surface: "#233148", edge: "#ffb14d",
    medalTimes: [26.6, 28.5, 32], sectorPace: [.336, .667, 1],
    anchors: [
      [470,945],[865,945],[1210,880],[1490,695],[1770,620],[1950,465],
      [1930,215],[1660,105],[1420,190],[1130,440],[865,498],[545,355],
      [267,375],[140,630],[239,856],
    ],
    strips: [[.15,55],[.435,44],[.74,46]],
    pads: [[.07,0],[.15,-28],[.28,-18],[.59,-24],[.84,-25]],
  },
  {
    id: "gantry-row", name: "Gantry Row", signs: ["FREIGHT AHEAD", "PIER 12", "QUAY HAIRPIN"],
    description: "Weave between freight buffers, then square off the quay hairpin for the exit pad.",
    radius: 91, surface: "#18364b", edge: "#61cef1",
    medalTimes: [33, 38, 46], sectorPace: [.309, .67, 1],
    anchors: [
      [510,1090],[920,1080],[1340,1070],[1570,895],[1850,905],[2020,770],
      [1960,565],[1620,522],[1440,372],[1220,395],[960,660],[720,665],
      [660,478],[787,259],[667,124],[350,155],[194,356],[242,691],[202,912],
    ],
    strips: [[.18,38],[.43,40],[.77,-37],[.912,31]],
    pads: [[.083,0],[.32,0],[.812,-9]],
    obstacles: [[.16,62,20],[.375,65,21],[.56,-67,19]],
  },
  {
    id: "breaker-span", name: "Breaker Span", signs: ["JUMP RIGHT", "BRIDGE OUT", "PILOTS ONLY"],
    description: "Launch from the right edge of the broken span. The left service deck trades speed for charge.",
    radius: 96, surface: "#303650", edge: "#91aefb",
    medalTimes: [32, 38.5, 44], sectorPace: [.302, .657, 1],
    anchors: [
      [465,1080],[970,1080],[1450,1080],[1790,1060],[2025,880],[1990,590],
      [1830,345],[1530,181],[1300,270],[1240,543],[1040,712],[805,598],
      [730,290],[510,115],[240,190],[145,482],[300,712],[250,935],
    ],
    strips: [[.117,-39],[.375,44],[.59,39],[.846,38]],
    pads: [[.092,36],[.318,-14],[.686,-16]],
    jumpLanes: [[.117,64,210,112,.45,{ bridgeSpeed: 360, landingSpeed: 645 }]],
  },
  {
    id: "masthead", name: "Masthead Summit", signs: ["JUMP RIGHT", "AMBER NEXT", "CYAN NEXT"],
    description: "Jump the gorge. Follow amber past the mast, then take cyan through the downhill esses.",
    radius: 87, surface: "#362d49", edge: "#d298ff",
    medalTimes: [32.4, 41, 49], sectorPace: [.33, .665, 1],
    anchors: [
      [500,1170],[990,1170],[1440,1170],[1820,1160],[2100,952],[2010,681],
      [1670,620],[1460,790],[1230,674],[1270,385],[1110,150],[811,127],
      [568,268],[355,197],[153,344],[203,580],[487,713],[350,941],
    ],
    strips: [[.11,-38],[.28,37],[.58,-36],[.855,34]],
    pads: [[.087,36],[.37,0],[.669,0]],
    jumpLanes: [[.11,60,208,108,.45,{ bridgeSpeed: 360, landingSpeed: 645 }]],
    polarityLanes: [[.51,-18,160,63,"amber"],[.79,-18,160,65,"cyan"]],
  },
];
