import { cels, preparePortrait, forgetPortrait } from "./portrait-cels.mjs";
import { drawNova } from "./nova.mjs";
import { drawPip, drawSable } from "./rookies.mjs";
import { drawEmber, piece, pivot, shine } from "./pilot-poses.mjs";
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
    name: "Nova", role: "Ace", color: "#dcfa81", draw: drawNova,
  },
  {
    lines: ["Try to keep up, darling.", "Miss me already?", "You go first. I insist."],
    intro: "By all means, darling. Take the lead for a while.",
    record: "Oh, was that your record?",
    retry: "One more dance?",
    out: "Our little secret. Agreed?",
    name: "Ember", role: "Siren", color: "#ff9d77", singer: true,
  },
  {
    lines: ["Hear that rattle? That’s character.", "Brakes? In my day, we had a parachute!", "Move over, son. I’ll drive."],
    intro: "I flew this heap before they put the brakes in.",
    record: "Not bad for a rust bucket.",
    retry: "Nearly. Give her another go.",
    out: "Fetch the spanner. The big one.",
    name: "Moss", role: "Veteran", color: "#76e3dc", suit: "#355454", light: "#e39d51", shade: "#994729", greens: "#61897c",
    leaves: "M60 43 Q45 36 42 21 L63 28 L62 13 L77 28 L80 9 L92 25 L100 14 L101 34 L116 24 Q114 40 103 49Z",
    jacket: "M12 145L20 114L30 105L62 95L81 89L116 94L140 106L149 114L157 145Z",
    face: "M43 48 L56 32 Q81 22 112 34 L125 47 L122 78 L110 107 L91 117 L67 108 L50 81Z",
    collar: "M43 100 L60 94 L74 108 L75 126 L53 124Z M111 95 L127 100 L117 123 L98 125 L98 110Z",
    eyes: [[99, 59, 8, 4.2, .07]],
    brows: "M91 52 L101 49 L110 53 M90 65 Q99 69 107 65",
    mouth: "M76 89 Q88 86 98 89 L95 94 Q87 91 79 94Z",
    boostMouth: "M72 89 Q85 84 102 88 Q100 98 89 98 Q78 98 72 89Z",
    boostBrows: "M89 50 L101 53 L110 49 M91 65 Q99 68 107 64",
    details: [
      ["#302a30", "M44 44 L80 54 L112 34 L118 39 L81 61 L44 52Z M51 53 Q66 47 82 56 L82 68 L70 77 Q54 75 51 62Z"],
      ["#64878a", "M56 56Q64 54 75 58L60 57L63 60L56 61Z M57 64L62 63L63 65L59 67Z"],
      ["#ece1c5", "M50 71L65 82L78 80L75 91L87 99L99 92L98 84L111 85L120 74L117 99L111 95L108 110L103 107L90 122L82 114L79 119L61 102L57 106Z", "beard"],
      ["#fff2d2", "M87 77 Q72 71 61 81 L47 79 Q51 91 67 91 L61 95 Q81 94 87 83 Q95 91 111 90 L107 87 Q120 89 128 76 L114 80 Q98 71 87 77Z", "moustache"],
      ["#fff2d2", "M87 49 Q98 38 116 43 L109 48 L114 50 L93 53Z", "brow"],
      ["#774330", "M72 36 L101 34 L87 38Z M74 41 L95 39 L85 43Z M110 59 L119 56 L112 62Z M111 64 L120 68 L111 67Z"],
      ["#f3c291", "M111 72 L104 83 L109 80 L113 72Z M105 73 L113 77 L114 75 L106 71Z"],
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
    jacket: "M17 145L24 118Q27 111 42 106L67 91L107 91L132 105Q144 111 146 119L152 145Z",
    face: "M48 56Q50 30 88 30Q123 30 124 59Q124 77 103 95Q93 105 85 105Q76 105 63 91Q45 74 48 56Z",
    collar: "M40 107L59 94L81 112L76 124L51 116Z M112 94L130 107L117 117L94 124L89 112Z",
    eyes: [[70, 65, 10, 9.5, -.07], [102, 64, 10, 9.5, .1]],
    brows: "M61 53 Q69 48 78 52 M94 52 Q102 46 111 51",
    mouth: "M74 84 Q86 89 100 81 Q97 93 88 95 Q79 92 74 84Z",
    boostMouth: "M76 82 Q87 88 101 79 Q101 92 89 99 Q78 96 76 82Z",
    boostBrows: "M63 54 Q71 48 80 53 M93 50 Q102 43 111 49",
    teeth: ["#fbecdf", "M79 86 Q90 89 98 83 Q94 89 86 89Z"],
    details: [
      ["#ed7d78", "M60 76 Q64 73 69 78 Q67 81 62 80Z M105 75 Q112 71 115 76 Q112 79 107 79Z"],
    ],
    goggles: true,
  },
];

function pathShape(value) {
  return new Path2D(value);
}

profiles.push(
  { name: "Pip", role: "Mechanic", color: "#ffce55", draw: drawPip,
    record: "Calibration complete. Faster than factory spec!",
    retry: "One loose bolt. One more run.",
    out: "Please collect all my pieces before restarting.",
    intro: "Warranty void at the sound of the starting horn.",
    lines: ["I fixed the brakes. Please try them.", "Sable owes me a new antenna.", "Repair estimate… one victory lap."] },
  { name: "Sable", role: "Courier", color: "#ff8ab5", draw: drawSable,
    record: "That’s a new express route. Keep it between us.",
    retry: "Same address. Faster delivery next time.",
    out: "Return to sender. Gently.",
    intro: "Signed, sealed and already over the line.",
    lines: ["Pip says the short cut is illegal. It’s just very, very short.", "No signature? I’ll take a trophy.", "My next delivery was due yesterday. Perfect."] }
);

export const pilots = profiles.map(profile => profile.singer || profile.draw ? profile : ({
  ...profile,
  leaves: pathShape(profile.leaves), jacket: pathShape(profile.jacket),
  face: pathShape(profile.face), collar: pathShape(profile.collar),
  brows: pathShape(profile.brows), mouth: pathShape(profile.mouth),
  boostMouth: pathShape(profile.boostMouth), boostBrows: pathShape(profile.boostBrows),
  longLeaves: profile.longLeaves && pathShape(profile.longLeaves),
  teeth: profile.teeth && [profile.teeth[0], pathShape(profile.teeth[1])],
  details: profile.details.map(([color, shape, part]) => [color, pathShape(shape), part]),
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
      ellipse(ctx, x + look, y + .3, rx * .67, lid * .97, pilot.goggles ? "#604399" : "#345559");
      ellipse(ctx, x + look + .45, y + .55, rx * .42, lid * .78, "#161820");
      ellipse(ctx, x + look - 2, y - 2, 1.8, 1.8, "#fff9ed");
    }
  }
  ctx.strokeStyle = "#583330";
  ctx.lineCap = "round";
  ctx.lineWidth = 2.6;
  ctx.stroke(mood === "boost" ? pilot.boostBrows : pilot.brows);
}

function drawGoggles(ctx, drop) {
  ctx.save();
  ctx.translate(0, -4 + 28 * drop);
  piece(ctx, "#453b68", "M46 37H126V45H46Z", 2);
  for (const x of [70, 102]) {
    ellipse(ctx, x, 41, 15, 13, outline);
    ellipse(ctx, x, 41, 13, 11, "#8c7db7");
    ellipse(ctx, x, 41, 11.5, 10, outline);
    ellipse(ctx, x, 41, 10, 8.5, "#3ac6db");
    ellipse(ctx, x, 43, 9, 6, "#2270a0");
    ellipse(ctx, x-3, 38, 6, 2.4, "#d0fffa", -.64);
    ellipse(ctx, x+5, 45, 2, 1, "#70ffeb", -.5);
  }
  ctx.restore();
}

const scrapeMouth = pathShape("M72 82 L80 76 Q88 81 100 77 L96 86 L85 87 L78 84Z");
const heavyMouth = pathShape("M75 86 Q79 77 88 78 Q99 78 103 88 L95 91 L82 90Z");
const clench = pathShape("M76 82 L80 78 Q89 82 98 79 L96 83 Q84 85 76 82Z");
const spark = pathShape("M0 -6 L2 -2 L6 0 L2 2 L0 6 L-2 2 L-6 0 L-2 -2Z");

function portraitContext(canvas) {
  const scale = ["pilot-star", "comic-pilot", "trial-portrait", "duel-player", "duel-rival"].includes(canvas.id) ? 4 : 2;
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
  forgetPortrait(canvas);
  staticStrip ??= makeStaticStrip();
  const ctx = portraitContext(canvas);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(staticStrip, 0, frame * staticScroll, staticWidth, staticHeight,
    0, 0, designWidth, designHeight);
  ctx.restore();
}

export function drawSpeakingPortrait(canvas, index, time, mood, speech) {
  drawPortrait(canvas, index, time, mood, time, 0, 0, speech);
}

export function drawPortrait(canvas, index, time = null, mood = "idle", impactAge = time, bank = 0, landing = 0, speech = null) {
  const ctx = portraitContext(canvas);
  const state = preparePortrait(canvas, mood, time !== null,
    () => drawPortrait(canvas, index, time, mood, impactAge, bank, landing, speech));
  if (state === "loading") return;
  if (state === "ready") {
    cels(ctx, index, time, mood, speech, bank, landing, impactAge);
    return;
  }
  // The original vector portraits remain available if a sheet fails to load.
  const pilot = pilots[index] ?? pilots[0];
  const active = mood === "boost";
  const shocked = mood === "wreck";
  const scrape = mood === "scrape";
  const phase = time ?? 0;
  const motion = time !== null;
  const background = ctx.createRadialGradient(84, 56, 8, 84, 56, 96);
  background.addColorStop(0, shocked ? "#62404b" : scrape ? "#554335" : active ? "#31556a" : pilot.singer ? "#cf647d" : "#283841");
  background.addColorStop(1, "#09151c");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, designWidth, designHeight);

  if (pilot.draw === drawPip) {
    ctx.strokeStyle = active ? "#89d9e6a8" : pilot.color + "44";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(84, 65, 60, 49, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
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
    ctx.translate(84 + shudder + bank * 4, 70 + bob + landing * 9 + (shocked ? 3 * decay : 0));
    ctx.rotate(lean + bank * .095);
    ctx.translate(-84, -70);
  }

  const pose = mood === "pose";
  const blink = motion && (phase + index * .73) % 3.8 > 3.66;
  const t = motion ? phase : 1.65;
  if (pilot.draw) {
    pilot.draw(ctx, t, mood, blink);
  } else if (pilot.singer) {
    drawEmber(ctx, t, mood, blink);
  } else {
    drawPilot(ctx, pilot, index, t, mood, blink);
  }
  ctx.restore();
  if (pose && !pilot.singer) {
    for (const [x, y, offset] of [[14, 23, 0], [147, 12, 2], [index === 2 || index === 5 ? 13 : 155, 67, 5]]) {
      ctx.save();
      ctx.translate(x, y);
      const size = .68 + .27 * Math.sin(phase * 5 + offset);
      ctx.scale(size, size);
      ctx.rotate(phase * .7);
      fill(ctx, spark, pilot.color);
      ctx.restore();
    }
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

function drawPilot(ctx, pilot, index, t, mood, blink) {
  const pose = mood === "pose";
  const beat = t * Math.PI / .6;
  const wave = pose ? Math.sin(beat) : 0;
  const sprint = mood === "boost";
  const moss = index === 2;
  ctx.lineJoin = "round";
  ctx.save();
  ctx.translate(0, moss ? 1 : -2);
  fill(ctx, pilot.jacket, pilot.suit, 2.4);
  piece(ctx,"#22173568","M34 152L47 109L84 125L126 104L135 149Z");
  piece(ctx,"#faf7ba", "M81 118H87V145H81Z",1.5);
  fill(ctx, pilot.collar, moss ? "#436663" : "#7866b0", 2.2);
  if (moss) {
    piece(ctx, "#223b43", "M21 117L42 106L46 119L20 126ZM126 106L147 117L149 126L122 119Z");
    piece(ctx, pilot.color, "M25 117L41 109L42 112L24 121ZM127 109L143 117L144 121L126 112Z");
    piece(ctx, "#84a995", "M46 101L51 99L55 120ZM122 101L112 120L119 99Z");
  } else {
    piece(ctx, "#b4a1ef", "M44 107L57 98L53 105L62 112ZM113 98L126 107L110 113L117 106Z");
    piece(ctx, "#65e2df", "M27 117L42 110L45 113L26 122ZM128 110L143 117L145 122L125 113Z");
    piece(ctx, "#ffcb68", "M85 109L91 116L85 124L79 116Z", 1.6);
  }
  ctx.restore();

  // The chin stays at the collar as Moss nods and Violet leans in.
  ctx.save();
  if (pose && moss) {
    const nod = Math.sin(beat - .6);
    ctx.translate(0, 2 * nod - 3);
    pivot(ctx, 84, 97, -.06 + .055 * wave);
  } else if (pose) {
    ctx.translate(0, -2 * wave);
    pivot(ctx, 84, 100, -.11 * Math.sin(beat * .6));
  }
  ctx.save();
  pivot(ctx, 84, 38, sprint ? -.22 + Math.sin(t * 15) * .06 : wave * (moss ? .05 : .09));
  if (pilot.longLeaves) {
    fill(ctx, pilot.longLeaves, "#61815e", 2);
    piece(ctx, "#37554d", "M55 32Q28 52 41 74Q57 102 23 108Q44 95 32 73Q20 52 55 32ZM114 32Q151 53 131 78Q119 93 146 106Q106 106 120 76Q133 60 114 32Z");
    piece(ctx, "#98bd62", "M29 61Q25 37 53 30Q37 37 36 52L34 45ZM121 31Q144 41 141 56L135 45L136 52Z");
  }
  fill(ctx, pilot.leaves, pilot.greens, 2.4);
  piece(ctx, pilot.longLeaves ? "#c4e477" : "#91b78d", pilot.longLeaves ?
    "M44 27Q56 19 67 27L58 25L60 28ZM75 26Q74 16 83 11L79 22L78 18ZM94 25Q100 17 114 16L109 20L106 19Z" :
    "M48 25L59 30L55 31ZM66 20L74 28L68 28ZM81 16L87 25L82 24Z");
  ctx.restore();
  const root = ctx.createLinearGradient(53, 46, 112, 103);
  root.addColorStop(0, pilot.light);
  root.addColorStop(1, pilot.shade);
  fill(ctx, pilot.face, root, 2.5);
  if (pilot.goggles) {
    piece(ctx, "#a4423666", "M112 39Q139 65 96 99L84 104L69 94Q84 102 106 82Q121 63 112 39Z");
    piece(ctx, "#ffe9a8", "M51 62Q48 50 61 39L56 51L54 49Z");
  }
  const openness = blink ? .12 : sprint && moss ? .52 : 1 + .06 * wave;
  drawEyes(ctx, pilot, openness, sprint ? 2 : 1 - wave * 2, mood);
  const talking = pose && (wave > .25 || wave < -.65);
  const mouth = mood === "wreck" ? heavyMouth : mood === "scrape" ? scrapeMouth :
    mood === "boost" || talking ? pilot.boostMouth : pilot.mouth;
  fill(ctx, mouth, "#68263c", 1.35);
  if (pilot.goggles && mouth === pilot.boostMouth) {
    piece(ctx, "#fff3cc", "M79 84Q90 87 99 81L96 86Q86 90 79 84Z");
    piece(ctx, "#fc7888", "M83 94Q87 90 94 93L89 97Z");
  }
  if (mouth === pilot.mouth && pilot.teeth) fill(ctx, pilot.teeth[1], pilot.teeth[0]);
  if (mood === "scrape") fill(ctx, clench, "#fff1cc");
  for (const [color, shape, part] of pilot.details) {
    ctx.save();
    if (sprint && (part === "beard" || part === "moustache")) {
      const lag = part === "beard" ? 2 : 3;
      pivot(ctx, 84, 90, .08 * (1 + .46*Math.sin(t*18-lag)));
    } else if (pose && part === "moustache") {
      ctx.translate(0, -1.6 * Math.abs(wave));
    } else if (pose && part === "brow") {
      pivot(ctx, 90, 50, -.14 * wave);
    }
    fill(ctx, shape, color);
    if (part === "beard") {
      piece(ctx, "#d0b694", "M60 94L72 98L69 100L80 110L76 103L81 105ZM92 115L98 101L100 105L105 100L102 106Z");
      piece(ctx, "#fff5d5", "M85 105L89 108L94 102L90 116Z");
    }
    ctx.restore();
  }
  if (pilot.goggles) {
    const phase = t % 2.4;
    const drop = pose ? Math.max(0, Math.min(1, (phase - .8)*6, (1.45 - phase)*6)) : 0;
    drawGoggles(ctx, sprint ? 1 : drop * drop * (3 - 2 * drop));
    if (pose && drop > .9) shine(ctx, 109, 59, drop * (.8 + .35 * wave), "#e8ffff");
  }
  ctx.restore();
}
