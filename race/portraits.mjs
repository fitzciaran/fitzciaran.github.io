const designWidth = 168;
const designHeight = 126;
const outline = "#211a25";

const profiles = [
  {
    lines: ["Watch this! No, seriously, watch!", "Last one home buys breakfast!", "Oh yeah! We’re going for gold!"],
    intro: "Last one home buys breakfast. I’m starving.",
    record: "Did you see that? Tell me you got it!",
    retry: "I can take that turn tighter. Again!",
    out: "Ouch! Yeah, that one’s on me.",
    name: "Nova", role: "Ace", color: "#dcfa81", suit: "#40583b", light: "#ffbc60", shade: "#ca541e", greens: "#92c85c",
    leaves: "M67 42 L32 28 L56 26 L35 7 Q70 9 78 24 L72 3 Q94 6 95 27 L115 13 L104 40Z",
    jacket: "M14 126 L29 103 Q47 91 70 93 L102 92 Q128 94 144 112 L155 126Z",
    face: "M51 59 Q49 36 74 32 Q95 27 113 37 Q123 44 119 67 Q115 84 98 106 Q92 116 84 111 Q68 100 59 80Z",
    collar: "M43 103 L64 96 L81 111 L70 125Z M105 96 L130 106 L111 125 L93 113Z",
    eyes: [[72, 59, 7, 6, -.12], [100, 58, 7.6, 6.3, .1]],
    brows: "M60 46 Q71 46 80 52 M92 51 Q102 42 112 44",
    mouth: "M67 76 Q83 82 108 72 Q100 94 84 92 Q74 89 67 76Z",
    boostMouth: "M74 76 Q84 80 101 74 Q103 86 91 93 Q78 91 74 76Z",
    boostBrows: "M63 51 Q71 44 79 52 M91 51 Q99 44 108 51",
    teeth: ["#fff4c9", "M70 78 Q85 83 105 75 Q96 86 78 85Z"],
    details: [
      ["#bd3329", "M50 104 L12 88 L29 103 L2 106 L48 117 L79 126 L113 109 L111 99 L85 113Z"],
      ["#ffca54", "M40 105 L70 115 L82 124 L54 116Z M120 100 L125 105 L120 110 L115 105Z"],
      ["#a14b2d", "M58 68 L64 70 L59 71Z M108 69 L116 66 L111 71Z M81 95 L87 97 L83 98Z"],
      ["#b8dd7c", "M28 115 L35 106 L49 104 L44 111Z M121 114 L130 113 L138 118 L129 119Z"],
    ],
  },
  {
    lines: ["Try to keep up, darling.", "Miss me already?", "You go first. I insist."],
    intro: "By all means, darling. Take the lead for a while.",
    record: "Oh, was that your record?",
    retry: "One more dance?",
    out: "Our little secret. Agreed?",
    name: "Ember", role: "Siren", color: "#ff9d77", suit: "#24172f", light: "#ffce99", shade: "#db5e4a", greens: "#821632",
    leaves: "M24 111 Q9 92 28 69 Q14 30 53 21 C66 -2 101 -3 113 16 Q143 14 141 55 Q134 81 160 88 Q153 105 126 103 L87 114Z",
    jacket: "M4 126 Q23 98 60 99 L76 89 L103 90 L110 98 Q146 98 165 126Z",
    face: "M49 54 Q57 21 94 23 Q126 24 125 53 L119 72 Q111 90 91 105 Q86 109 78 102 L53 80Z",
    collar: "M8 126 L43 109 L30 80 Q56 85 82 115 L94 126Z M96 126 Q110 94 156 77 L132 108 L161 126Z",
    eyes: [[69, 57, 9, 4, .18], [104, 55, 10, 4.6, -.21]],
    brows: "M56 45 Q68 39 80 49 M92 47 Q110 34 119 42",
    mouth: "M71 79 Q80 77 84 75 L89 77 Q99 72 107 71 Q96 84 87 85 Q79 85 71 79Z",
    boostMouth: "M71 78 Q82 75 88 77 Q98 73 106 70 Q99 88 88 88 Q77 87 71 78Z",
    boostBrows: "M56 42 Q67 41 80 48 M93 48 Q105 35 118 39",
    teeth: ["#ff9694", "M81 81 Q89 80 99 76 Q90 83 81 81Z"],
    details: [
      ["#522139", "M94 54 Q102 44 116 46 L127 40 L118 53 L113 56 Q110 47 94 54Z M96 52 Q110 48 121 39 L117 49Z"],
      ["#260f28", "M92 55 Q102 47 115 48 L126 43 L113 55 Q111 49 92 55Z M96 58 Q106 60 114 54 Q111 61 96 58Z"],
      ["#ef786c", "M100 65 L120 58 L112 68Z"],
      ["#8c3945", "M88 60 L84 69 L92 69 L89 67Z"],
      ["#47112b", "M96 15 C125 6 152 35 135 64 Q127 79 150 80 Q114 91 120 60 Q130 32 96 15Z"],
      ["#d14349", "M105 17 Q144 16 134 53 Q133 26 105 17Z"],
      ["#4b1029", "M102 18 Q71 0 41 25 Q15 41 34 70 C48 88 32 104 10 96 Q25 119 56 110 Q79 100 65 79 Q60 68 82 50Z"],
      ["#a11937", "M111 20 C91 -7 36 8 33 40 Q29 54 43 72 Q51 89 34 100 Q58 100 59 80 Q60 67 79 58 Q106 45 111 20Z"],
      ["#e13840", "M111 20 Q83 13 58 42 Q54 50 46 69 Q71 48 83 47 Q105 38 111 20Z"],
      ["#ff8463", "M43 42 Q49 13 91 15 Q65 18 43 42Z M68 45 Q84 25 104 25 L91 31Z"],
      ["#351128", "M73 99 L88 106 L103 98 L101 107 L88 114 L74 107Z"],
      ["#ffd285", "M32 108 L70 121 L62 126Z M110 123 L146 93 L128 114Z M87 103 L94 110 L87 121 L80 110Z"],
      ["#dc1e40", "M87 106 L91 110 L87 117 L83 110Z"],
    ],
    jewelry: true,
  },
  {
    lines: ["Hear that rattle? That’s character.", "Brakes? In my day, we had a parachute!", "Move over, son. I’ll drive."],
    intro: "I flew this heap before they put the brakes in.",
    record: "Not bad for a rust bucket.",
    retry: "Nearly. Give her another go.",
    out: "Fetch the spanner. The big one.",
    name: "Moss", role: "Veteran", color: "#76e3dc", suit: "#355454", light: "#e39d51", shade: "#994729", greens: "#61897c",
    leaves: "M60 43 Q45 36 42 21 L63 28 L62 13 L77 28 L80 9 L92 25 L100 14 L101 34 L116 24 Q114 40 103 49Z",
    jacket: "M9 126 L16 112 L33 98 L59 95 L72 89 L110 90 L136 100 L154 110 L162 126Z",
    face: "M43 48 L56 32 Q81 22 112 34 L125 47 L122 78 L110 107 L91 117 L67 108 L50 81Z",
    collar: "M43 100 L60 94 L74 108 L75 126 L53 124Z M111 95 L127 100 L117 123 L98 125 L98 110Z",
    eyes: [[99, 59, 8, 4.2, .07]],
    brows: "M91 52 L101 49 L110 53 M90 65 Q99 69 107 65",
    mouth: "M76 89 Q88 86 98 89 L95 94 Q87 91 79 94Z",
    boostMouth: "M72 89 Q85 84 102 88 Q100 98 89 98 Q78 98 72 89Z",
    boostBrows: "M89 50 L101 53 L110 49 M91 65 Q99 68 107 64",
    details: [
      ["#302a30", "M44 44 L80 54 L120 30 L124 37 L81 61 L44 52Z M51 53 Q66 47 82 56 L82 68 L70 77 Q54 75 51 62Z"],
      ["#64878a", "M59 61 Q68 56 78 61 L77 62 Q67 60 60 64Z"],
      ["#ece1c5", "M50 71 L64 84 L72 82 L68 95 L80 91 L87 100 L98 94 L109 97 L120 74 L118 97 L110 94 L109 110 L103 107 L90 122 L82 114 L79 119 L61 102 L57 106Z"],
      ["#fff2d2", "M87 77 Q72 71 61 81 L47 79 Q51 91 67 91 L61 95 Q81 94 87 83 Q95 91 111 90 L107 87 Q120 89 128 76 L114 80 Q98 71 87 77Z M87 50 Q98 39 116 44 L109 50 L114 52 L93 55Z"],
      ["#774330", "M72 36 L101 34 L87 38Z M74 41 L95 39 L85 43Z M110 59 L119 56 L112 62Z M111 64 L120 68 L111 67Z"],
      ["#f3c291", "M111 72 L104 83 L109 80 L113 72Z M105 73 L113 77 L114 75 L106 71Z M79 99 L84 102 L85 100 L80 97Z"],
      ["#a7b39b", "M22 111 L31 104 L41 103 L35 111Z M27 116 L33 113 L40 113 L37 118Z"],
    ],
  },
  {
    lines: ["Oh! Oh, pick me!", "Can we go upside down?", "I’ve read the manual. Twice!"],
    intro: "I read the manual twice. Can we go upside down?",
    record: "Wait, that’s MY time?!",
    retry: "Okay, okay… I’ve got it now!",
    out: "I think that bit was important.",
    name: "Violet", role: "Rookie", color: "#bcb0ff", suit: "#4d467b", light: "#ffbf79", shade: "#b95139", greens: "#82a86e",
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
    const openness = mood === "scrape" && index === (pilot.jewelry ? 1 : 0) ? .13 : eyeScale;
    const lid = Math.max(.8, ry * openness);
    ellipse(ctx, x, y, rx + 1.5, lid + 1.25, outline, tilt);
    if (openness > .25) {
      ellipse(ctx, x, y, rx, lid, "#fff2cf", tilt);
      ellipse(ctx, x + look, y + .3, Math.min(3.7, rx / 2), lid * .95, pilot.jewelry ? "#058578" : "#3b5959");
      ellipse(ctx, x + look + .45, y + .55, 1.6, lid * .65, "#161820");
      ellipse(ctx, x + look - .65, y - .65, .85, .85, "#fff9ed");
    }
  }
  ctx.strokeStyle = "#583330";
  ctx.lineCap = "round";
  ctx.lineWidth = 2.6;
  ctx.stroke(mood === "boost" ? pilot.boostBrows : pilot.brows);
}

const pendant = pathShape("M121 69 L129 80 L121 95 L113 80Z");
const ruby = pathShape("M121 73 L126 80 L121 90 L116 80Z");

function drawAccessories(ctx, pilot) {
  if (pilot.jewelry) {
    ellipse(ctx, 121, 68, 3, 3, "#ffe099");
    fill(ctx, pendant, "#ffd584", 1.5);
    fill(ctx, ruby, "#e8274e");
    ellipse(ctx, 119, 79, 1.3, 3, "#ffe9d0", .35);
    ellipse(ctx, 108, 66, 2, 2, "#47112b");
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

const boostEyes = [.82, .67, .52, 1.38];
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
  background.addColorStop(0, shocked ? "#62404b" : scrape ? "#554335" : active ? "#31556a" : pilot.jewelry ? "#b45151" : "#283841");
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
  if (mood === "pose") {
    ctx.translate(84, 68);
    ctx.rotate([-.08, -.10, -.035, .09][index]);
    ctx.scale(1.08, 1.08);
    ctx.translate(-84, -68);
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
  const look = active ? 2 : pilot.jewelry ? -2.5 : 1;
  drawEyes(ctx, pilot, blink ? .12 : active ? boostEyes[index] : 1, look, mood);
  const mouth = shocked ? heavyMouth : scrape ? scrapeMouth : active ? pilot.boostMouth : pilot.mouth;
  fill(ctx, mouth, pilot.jewelry ? "#c30835" : "#68263c", 1.35);
  if ((mood === "idle" || mood === "pose") && pilot.teeth) fill(ctx, pilot.teeth[1], pilot.teeth[0]);
  if (scrape) fill(ctx, clench, "#fff1cc");
  for (const [color, shape] of pilot.details) fill(ctx, shape, color);
  drawAccessories(ctx, pilot);
  ctx.restore();
  if (mood === "pose") {
    ctx.save();
    ctx.translate(138, 27);
    fill(ctx, spark, pilot.color);
    ctx.restore();
  }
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
