const designWidth = 168;
const designHeight = 126;
const outline = "#211a25";

const profiles = [
  {
    name: "Nova", role: "Test pilot", color: "#dcfa81", suit: "#40583b", light: "#ffbc60", shade: "#ca541e", greens: "#92c85c",
    leaves: "M74 41 Q55 27 50 13 Q66 14 78 29 Q70 12 83 3 Q93 13 87 31 Q102 13 117 18 Q107 33 94 42Z",
    jacket: "M14 126 L29 103 Q47 91 70 93 L102 92 Q128 94 144 112 L155 126Z",
    face: "M51 59 Q49 36 74 32 Q95 27 113 37 Q123 44 119 67 Q115 84 98 106 Q92 116 84 111 Q68 100 59 80Z",
    collar: "M43 103 L64 96 L81 111 L70 125Z M105 96 L130 106 L111 125 L93 113Z",
    eyes: [[72, 59, 7, 6, -.12], [100, 58, 7.6, 6.3, .1]],
    brows: "M63 51 Q70 45 79 49 M92 48 Q100 44 108 50",
    mouth: "M71 78 Q86 84 103 76 Q94 91 82 88 Q75 86 71 78Z",
    boostMouth: "M74 76 Q84 80 101 74 Q103 86 91 93 Q78 91 74 76Z",
    boostBrows: "M63 51 Q71 44 79 52 M91 51 Q99 44 108 51",
    teeth: ["#fff4c9", "M75 80 Q88 84 99 78 Q94 84 83 84Z"],
    details: [
      ["#a14b2d", "M58 68 L64 70 L59 71Z M108 69 L116 66 L111 71Z M81 95 L87 97 L83 98Z"],
      ["#b8dd7c", "M28 115 L35 106 L49 104 L44 111Z M121 114 L130 113 L138 118 L129 119Z"],
    ],
  },
  {
    name: "Ember", role: "Showboat", color: "#ff9d77", suit: "#622e44", light: "#ffad7a", shade: "#c94c49", greens: "#757d51",
    leaves: "M64 45 Q43 41 36 29 Q55 34 53 18 Q68 21 74 31 Q74 11 93 8 Q100 15 93 29 Q114 13 133 27 Q117 27 107 42 L92 51Z",
    jacket: "M9 126 Q24 109 53 99 L68 93 L100 90 Q133 95 153 112 L161 126Z",
    face: "M55 53 Q66 29 98 33 Q116 37 119 57 Q124 74 109 88 L93 110 Q86 119 80 107 L64 83 Q52 71 55 53Z",
    collar: "M44 102 L68 93 Q69 112 82 126 L66 126Z M108 95 L128 103 L108 126 L91 126Z",
    eyes: [[73, 61, 7, 3.8, .13], [102, 58, 8, 3.5, -.18]],
    brows: "M65 54 Q72 49 81 53 M93 52 Q103 43 111 48",
    mouth: "M75 81 Q82 78 88 81 Q96 78 105 76 Q96 90 86 87 Q79 87 75 81Z",
    boostMouth: "M73 83 Q83 79 91 82 Q103 77 107 73 Q107 84 95 91 L85 90 Q75 89 73 83Z",
    boostBrows: "M65 55 Q73 49 81 54 M93 48 Q103 39 112 46",
    teeth: ["#ffe1b0", "M81 82 Q95 82 101 78 Q94 84 87 85Z"],
    details: [
      ["#371d30", "M64 60 L59 55 L67 57 Q74 55 80 60 Q71 57 64 60Z M94 58 Q104 53 110 55 L116 50 L111 57 Q106 55 94 58Z"],
      ["#ec7278", "M102 68 Q113 65 115 68 Q110 73 103 71Z"],
    ],
    jewelry: true,
  },
  {
    name: "Moss", role: "Veteran", color: "#76e3dc", suit: "#355454", light: "#e39d51", shade: "#994729", greens: "#61897c",
    leaves: "M60 43 Q45 36 42 21 L63 28 L62 13 L77 28 L80 9 L92 25 L100 14 L101 34 L116 24 Q114 40 103 49Z",
    jacket: "M9 126 L16 112 L33 98 L59 95 L72 89 L110 90 L136 100 L154 110 L162 126Z",
    face: "M50 48 L60 36 Q81 27 107 35 L119 47 L115 73 Q111 88 99 106 L89 114 L79 108 L67 94 L59 79 L52 70Z",
    collar: "M43 100 L60 94 L74 108 L75 126 L53 124Z M111 95 L127 100 L117 123 L98 125 L98 110Z",
    eyes: [[99, 59, 8, 4.2, .07]],
    brows: "M91 52 L101 49 L110 53 M90 65 Q99 69 107 65",
    mouth: "M76 89 Q88 86 98 89 L95 94 Q87 91 79 94Z",
    boostMouth: "M72 89 Q85 84 102 88 Q100 98 89 98 Q78 98 72 89Z",
    boostBrows: "M89 50 L101 53 L110 49 M91 65 Q99 68 107 64",
    details: [
      ["#302a30", "M51 48 L118 65 L118 70 L52 54Z M58 58 Q68 53 79 59 L81 67 L71 75 Q61 73 57 65Z"],
      ["#64878a", "M59 61 Q68 56 78 61 L77 62 Q67 60 60 64Z"],
      ["#ece1c5", "M66 81 Q77 75 86 79 Q96 75 106 80 L107 85 Q97 83 89 86 L86 84 L81 87 Q72 84 65 86Z"],
      ["#f3c291", "M111 72 L104 83 L109 80 L113 72Z M105 73 L113 77 L114 75 L106 71Z M79 99 L84 102 L85 100 L80 97Z"],
      ["#a7b39b", "M22 111 L31 104 L41 103 L35 111Z M27 116 L33 113 L40 113 L37 118Z"],
    ],
  },
  {
    name: "Violet", role: "Fleet rookie", color: "#bcb0ff", suit: "#4d467b", light: "#ffbf79", shade: "#b95139", greens: "#82a86e",
    leaves: "M67 43 Q55 26 37 31 Q39 20 55 20 L47 11 Q65 10 72 26 Q71 12 84 8 Q91 15 86 29 Q99 10 119 13 L112 22 Q129 18 137 29 Q119 32 107 44Z",
    longLeaves: "M61 25 Q37 21 26 43 Q18 62 32 78 Q42 91 17 110 Q44 109 48 96 Q51 87 43 75 Q40 66 49 53 Q58 44 61 25Z M110 25 Q138 27 143 48 Q147 62 135 77 Q124 92 153 107 Q127 111 116 95 Q110 85 120 73 Q129 58 114 46Z",
    jacket: "M13 126 Q24 108 52 102 L67 91 L107 91 L121 98 Q147 102 156 126Z",
    face: "M53 54 Q61 34 89 33 Q116 34 119 58 Q119 79 102 94 Q94 110 84 112 Q73 102 68 91 Q50 76 53 54Z",
    collar: "M41 108 L61 98 L82 113 L77 126 L59 118Z M118 99 L138 107 L109 124 L93 116Z",
    eyes: [[72, 66, 7, 7, -.07], [102, 64, 7.5, 7.4, .1]],
    brows: "M63 57 Q71 52 79 56 M93 54 Q101 49 109 54",
    mouth: "M74 84 Q86 89 100 81 Q97 93 88 95 Q79 92 74 84Z",
    boostMouth: "M76 82 Q87 88 101 79 Q101 92 89 99 Q78 96 76 82Z",
    boostBrows: "M63 54 Q71 48 80 53 M93 50 Q102 43 111 49",
    teeth: ["#fbecdf", "M79 86 Q90 89 98 83 Q94 89 86 89Z"],
    details: [
      ["#ed7d78", "M60 76 Q64 73 69 78 Q67 81 62 80Z M105 75 Q112 71 115 76 Q112 79 107 79Z"],
      ["#d6c9fe", "M38 110 L43 109 L48 116 L43 117Z M125 110 L130 109 L125 118 L120 117Z"],
    ],
    goggles: true,
  },
];

function pathShape(value) {
  return new Path2D(value);
}

export const pilots = profiles.map(profile => ({
  ...profile,
  leaves: pathShape(profile.leaves), jacket: pathShape(profile.jacket),
  face: pathShape(profile.face), collar: pathShape(profile.collar),
  brows: pathShape(profile.brows), mouth: pathShape(profile.mouth),
  boostMouth: pathShape(profile.boostMouth), boostBrows: pathShape(profile.boostBrows),
  longLeaves: profile.longLeaves && pathShape(profile.longLeaves),
  teeth: profile.teeth && [profile.teeth[0], pathShape(profile.teeth[1])],
  details: profile.details.map(([color, shape]) => [color, pathShape(shape)]),
}));

function fill(ctx, path, color, line = 0) {
  ctx.fillStyle = color;
  ctx.fill(path);
  if (line) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = line;
    ctx.stroke(path);
  }
}

function ellipse(ctx, x, y, rx, ry, color, rotation = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  ctx.fill();
}

function drawEyes(ctx, pilot, eyeScale, look, mood) {
  for (const [index, [x, y, rx, ry, tilt]] of pilot.eyes.entries()) {
    if (mood === "wreck") {
      ctx.strokeStyle = outline;
      ctx.lineCap = "round";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(x - 4, y - 3);
      ctx.lineTo(x + 4, y + 3);
      ctx.moveTo(x + 4, y - 3);
      ctx.lineTo(x - 4, y + 3);
      ctx.stroke();
      continue;
    }
    const openness = mood === "scrape" && index === 0 ? .13 : eyeScale;
    const lid = Math.max(.8, ry * openness);
    ellipse(ctx, x, y, rx + 1.5, lid + 1.25, outline, tilt);
    if (openness > .25) {
      ellipse(ctx, x, y, rx, lid, "#fff2cf", tilt);
      ellipse(ctx, x + look, y + .3, Math.min(3.1, rx / 2), lid * .91, "#3b5959");
      ellipse(ctx, x + look + .45, y + .55, 1.6, lid * .65, "#161820");
      ellipse(ctx, x + look - .65, y - .65, .85, .85, "#fff9ed");
    }
  }
  ctx.strokeStyle = "#583330";
  ctx.lineCap = "round";
  ctx.lineWidth = 2.6;
  ctx.stroke(mood === "boost" ? pilot.boostBrows : pilot.brows);
}

function drawAccessories(ctx, pilot) {
  if (pilot.jewelry) {
    ctx.strokeStyle = "#efc781";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(112, 79, 4.5, 7, -.17, 0, Math.PI * 2);
    ctx.stroke();
    ellipse(ctx, 105, 69, 1, 1, "#682342");
  }
  if (pilot.goggles) {
    ellipse(ctx, 69, 44, 12, 8, outline, -.16);
    ellipse(ctx, 99, 42, 12.5, 8, outline, .15);
    ellipse(ctx, 69, 43, 8.7, 5.5, "#93deec", -.16);
    ellipse(ctx, 99, 41, 9.1, 5.5, "#93deec", .15);
    ellipse(ctx, 66, 41, 4, 1.1, "#e4faf7", -.35);
    ellipse(ctx, 96, 39, 4, 1.1, "#e4faf7", -.35);
    ctx.fillStyle = outline;
    ctx.fillRect(79, 41, 8, 3);
  }
}

const scrapeMouth = pathShape("M72 82 L80 76 Q88 81 100 77 L96 86 L85 87 L78 84Z");
const heavyMouth = pathShape("M75 86 Q79 77 88 78 Q99 78 103 88 L95 91 L82 90Z");
const clench = pathShape("M76 82 L80 78 Q89 82 98 79 L96 83 Q84 85 76 82Z");
const spark = pathShape("M0 -6 L2 -2 L6 0 L2 2 L0 6 L-2 2 L-6 0 L-2 -2Z");

function portraitContext(canvas) {
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  const width = designWidth * scale;
  const height = designHeight * scale;
  if (canvas.width !== Math.round(width) || canvas.height !== Math.round(height)) {
    canvas.width = Math.round(width);
    canvas.height = Math.round(height);
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(canvas.width / designWidth, 0, 0, canvas.height / designHeight, 0, 0);
  return ctx;
}

const staticWidth = 84;
const staticHeight = 63;
const staticScroll = 11;
export const staticLastFrame = 9;
let staticStrip;

function makeStaticStrip() {
  const canvas = document.createElement("canvas");
  canvas.width = staticWidth;
  canvas.height = staticHeight + staticLastFrame * staticScroll;
  const ctx = canvas.getContext("2d");
  const noise = ctx.createImageData(canvas.width, canvas.height);
  let seed = 401;
  for (let row = 0; row < canvas.height; row++) {
    const scanline = row % 3 === 0 ? 18 : 0;
    for (let col = 0; col < canvas.width; col++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const level = 29 + (seed >>> 25) - scanline;
      const grain = level + ((seed >>> 16) & 63);
      const pixel = (row * canvas.width + col) * 4;
      noise.data[pixel] = grain;
      noise.data[pixel + 1] = grain + 5;
      noise.data[pixel + 2] = grain + 9;
      noise.data[pixel + 3] = 255;
    }
  }
  ctx.putImageData(noise, 0, 0);
  return canvas;
}

export function drawPortraitStatic(canvas, frame) {
  staticStrip ??= makeStaticStrip();
  const ctx = portraitContext(canvas);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(staticStrip, 0, frame * staticScroll, staticWidth, staticHeight,
    0, 0, designWidth, designHeight);
  ctx.restore();
}

export function drawPortrait(canvas, index, time = null, mood = "idle", impactAge = 0) {
  const ctx = portraitContext(canvas);
  const pilot = pilots[index] ?? pilots[0];
  const active = mood === "boost";
  const shocked = mood === "wreck";
  const scrape = mood === "scrape";
  const phase = time ?? 0;
  const motion = time !== null;
  const background = ctx.createRadialGradient(84, 56, 8, 84, 56, 96);
  background.addColorStop(0, shocked ? "#62404b" : scrape ? "#554335" : active ? "#31556a" : "#283841");
  background.addColorStop(1, "#09151c");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, designWidth, designHeight);

  ctx.strokeStyle = active ? "#89d9e6a8" : pilot.color + "44";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(84, 65, 60, 49, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (active) {
    ctx.strokeStyle = "#a8eaffb2";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let stripe = 0; stripe < 5; stripe++) {
      const offset = (phase * 85 + stripe * 35) % 172;
      ctx.moveTo(offset, 16 + stripe * 23);
      ctx.lineTo(offset - 21, 22 + stripe * 23);
    }
    ctx.stroke();
  }

  ctx.save();
  if (motion) {
    const decay = Math.exp(-impactAge * (shocked ? 3 : 7));
    const hit = shocked ? 8 : scrape ? 3 : 0;
    const shudder = Math.cos(impactAge * 37) * hit * decay;
    const bob = Math.sin(phase * (active ? 12 : 2.7)) * (active ? 1.45 : 1.5);
    const lean = active ? -.085 : hit ? shudder * .022 : Math.sin(phase * 1.3) * .014;
    ctx.translate(84 + shudder, 70 + bob + (shocked ? 3 * decay : 0));
    ctx.rotate(lean);
    ctx.translate(-84, -70);
  }
  fill(ctx, pilot.jacket, pilot.suit, 2.2);
  if (pilot.longLeaves) fill(ctx, pilot.longLeaves, "#61815e", 2);
  fill(ctx, pilot.leaves, pilot.greens, 2);
  const root = ctx.createLinearGradient(53, 46, 112, 103);
  root.addColorStop(0, pilot.light);
  root.addColorStop(1, pilot.shade);
  fill(ctx, pilot.face, root, 2.5);
  fill(ctx, pilot.collar, pilot.suit, 2.2);
  const blink = mood === "idle" && motion && (phase + index * .73) % 3.8 > 3.66;
  drawEyes(ctx, pilot, blink ? .12 : active ? (pilot.name === "Moss" ? .62 : 1.25) : 1, active ? 2 : 1, mood);
  const mouth = shocked ? heavyMouth : scrape ? scrapeMouth : active ? pilot.boostMouth : pilot.mouth;
  fill(ctx, mouth, "#68263c", 1.35);
  if (mood === "idle" && pilot.teeth) fill(ctx, pilot.teeth[1], pilot.teeth[0]);
  if (scrape) fill(ctx, clench, "#fff1cc");
  for (const [color, shape] of pilot.details) fill(ctx, shape, color);
  drawAccessories(ctx, pilot);
  ctx.restore();
  if (scrape || shocked) {
    const sparks = shocked ? [[32, 35], [131, 23], [145, 65]] : [[128, 35]];
    for (const [index, [x, y]] of sparks.entries()) {
      ctx.save();
      const motionOffset = motion ? Math.sin(impactAge * 17 + index) * (shocked ? 5 : 2) : 0;
      ctx.translate(x + motionOffset, y - motionOffset);
      ctx.rotate(.2 * index + (motion ? impactAge * 4 : 0));
      fill(ctx, spark, shocked ? "#ffe5a3" : "#fdc498");
      ctx.restore();
    }
  }
}
