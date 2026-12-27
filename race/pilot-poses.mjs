// Articulated parts are drawn in the same 168 × 126 space as the race HUD.
const parts = new Map();
export function piece(ctx, color, path, width = 0) {
  if (!parts.has(path)) parts.set(path, new Path2D(path));
  const shape = parts.get(path);
  ctx.fillStyle = color;
  ctx.fill(shape);
  if (width) {
    ctx.strokeStyle = "#230f29";
    ctx.lineWidth = width;
    ctx.stroke(shape);
  }
}
export function pivot(ctx, x, y, angle) {
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.translate(-x, -y);
}

export function shine(ctx, x, y, size, color = "#fff3ad") {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  piece(ctx, color, "M0 -8L1.7 -1.7L7 0L1.7 1.7L0 8L-1.7 1.7L-7 0L-1.7 -1.7Z");
  ctx.restore();
}

// Fix the mic to a stand so Ember can lean towards it as she sings.
function microphone(ctx) {
  ctx.save();
  ctx.translate(30, 82);
  piece(ctx, "#495269", "M-3 15H3V69H-3Z", 2);
  piece(ctx, "#b0c1cb", "M-2 23H0V69H-2Z");
  piece(ctx, "#ffc65e", "M-5 25H5V31H-5Z", 1.8);
  piece(ctx, "#ffc65e", "M-15 -1H-12V9Q0 24 12 9V-1H15V11Q0 30 -15 11Z", 1.6);
  ctx.rotate(.17);
  piece(ctx, "#ffe8a6", "M-11 -7Q-11 -16 0 -16Q11 -16 11 -7V6Q11 14 0 14Q-11 14 -11 6Z", 2);
  piece(ctx, "#9d5450", "M2 -15Q11 -15 11 -7V5Q11 14 2 13Z");
  ctx.fillStyle = "#2c1e39";
  for (let y = -9; y <= 7; y += 5) {
    ctx.fillRect(-10,y,8,2.7);
    ctx.fillRect(2,y,8,2.7);
  }
  shine(ctx,-8,-11,.7);
  ctx.restore();
}

export function drawEmber(ctx, t, mood, blink) {
  const singing = mood === "pose";
  const beat = t * Math.PI / .6;
  const phrase = singing ? (t % 2.4) : 0;
  const belt = phrase > .46 && phrase < 1.18;
  const lean = Math.max(0, Math.min(1, (phrase - .25) / .32, (1.38 - phrase) / .32));
  const reach = lean * lean * (3 - 2 * lean);
  const wave = Math.sin(beat);
  const gold = "#ffcc58";
  const ink = "#2c1029";
  const p = (color, path, width) => piece(ctx,color,path,width);
  ctx.lineJoin = "round";
  const tilt = singing ? -.065 - .135 * wave : -.056 + .024 * wave;
  const shift = singing ? 2 * Math.sin(beat - .6) : 0;
  function followHead() {
    pivot(ctx,86,92,tilt);
    ctx.translate(shift - 4 * reach, 2 - 2 * reach);
  }
  // Root the rear hair at the crown. The ends lag behind each head turn.
  ctx.save();
  followHead();
  const drag = mood === "boost" ? -.24 + .04 * Math.sin(beat*3) : Math.sin(beat - .9) * (singing ? .125 : .046);
  ctx.transform(1,0,drag,1,-drag * 19,0);
  p("#660b34","M29 117Q5 104 25 76Q34 61 26 42C16 9 69 -8 102 10C145 2 143 44 137 62C132 87 169 73 157 103Q146 116 147 141H17L29 117Z",2);
  p("#d71a3d","M119 18Q145 21 133 65C129 89 162 78 153 102Q148 87 127 93L116 58Z");
  p("#f13f48","M127 33C167 81 110 89 143 112C103 108 126 78 127 33Z");
  p("#f13f48","M31 40Q43 60 28 81Q20 95 39 104Q6 96 24 76Z");
  ctx.restore();
  // A single neckline runs between the hair and the dress.
  p("#ffb079","M76 78L101 71Q97 96 107 99L128 107Q139 112 144 142H30Q33 115 45 109L66 101Q78 97 76 78Z",2);
  p("#c44d50","M76 84L100 76L82 103L62 103Q78 99 76 84Z");
  p("#8c1248","M30 142L38 116L52 106Q64 118 82 123Q105 114 114 102L130 109Q142 115 145 142Z",2);
  p("#e51a49","M44 134L53 110Q65 120 82 125Q102 119 115 104L125 109L116 135Z");
  p("#ff7972","M91 125L116 107L119 109Z");
  p(gold,"M63 101L82 106L106 98L104 102L82 111L64 105Z");
  p("#48edcf","M82 105L88 110L82 119L76 110Z",1.3);
  p("#e2fff9","M82 107L79 110L82 115Z");
  ctx.save();
  followHead();
  p("#ffbf89","M47 48Q52 16 93 21Q127 25 116 62Q113 75 93 86Q75 104 66 91Q45 73 47 48Z",2);
  p("#e9695c","M113 38Q120 61 94 83L110 77L121 57Z");
  p("#f89276","M70 55L59 69L72 69Z");
  p("#a84148","M60 68L69 70L66 72Z");
  p("#f27969","M88 66Q103 59 108 63Q99 72 88 66Z");
  p("#bb4966","M78 53Q92 32 112 42L101 56Z");
  p("#76365b","M78 54Q94 39 113 43L101 55Z");
  p("#feb284","M78 48Q94 32 108 40Q96 36 78 48Z");
  p(ink,"M78 39Q98 24 109 40Q98 32 78 42Z");
  const closed = blink || belt || (singing && phrase > 2.04 && phrase < 2.23) || mood === "scrape";
  if (mood === "wreck") {
    p(ink,"M82 44L91 51L100 44L94 54L101 62L91 57L82 62L88 53Z");
  } else if (closed) {
    p(ink,"M77 54Q98 60 113 44L110 51L116 49Q100 63 77 54Z");
  } else {
    p("#fff5db","M76 55Q93 49 108 47Q96 63 76 55Z",1);
    ctx.save();
    ctx.translate(1 + 3 * Math.sin(beat * .5),0);
    p("#008e8f","M83 52L96 48Q97 61 87 59Z");
    p(ink,"M85 52L92 50Q94 58 87 57Z");
    shine(ctx,91,53,.28,"#fff");
    ctx.restore();
    p(ink,"M74 56Q86 46 102 46L115 37L110 44L119 40L112 47L118 46Q109 51 98 51Q89 51 74 56Z");
  }
  p(ink,"M103 61a1.8 1.8 0 1 0 .1 0");
  if (belt || mood === "boost") {
    ctx.save();
    ctx.translate(74,79);
    ctx.scale(1, .83 + wave * .22);
    p("#cf0737","M-11 -3Q-7 -10 -2 -7Q7 -11 10 -5Q12 6 0 9Q-10 9 -11 -3Z",1);
    p(ink,"M-8 -3Q0 -7 7 -4Q7 5 -1 5Q-7 6 -8 -3Z");
    p("#ff9a93","M-6 3Q0 -1 4 3Q0 7 -6 3Z");
    ctx.restore();
  } else {
    p("#d4073b","M59 77Q64 72 70 75Q74 71 81 74L88 72Q81 78 79 82Q70 91 59 77Z",1);
    p("#fff3da","M62 77Q74 79 85 74Q78 80 62 77Z");
    p("#ff8c90","M67 81Q74 80 78 80Q72 85 67 81Z");
  }
  // Marquee wave over one eye. The ends follow the head a beat late.
  ctx.save();
  pivot(ctx,94,23,singing ? .115 * Math.sin(beat - .8) : .03 * wave);
  p("#a30e34","M111 20C92 -10 28 1 24 37C18 62 50 70 26 85Q50 94 60 71C63 44 98 50 105 19Z",2);
  p("#fa3034","M105 19C85 3 31 10 31 42Q31 54 44 66Q44 50 72 42Q94 38 102 19Z");
  p("#ff8559","M37 43Q40 13 83 16Q61 17 51 31L62 25Z");
  p("#ffb373","M46 39Q65 21 90 21L72 25L77 25Z");
  p("#750a31","M42 70Q50 54 78 44Q55 54 53 73Q47 84 38 83Z");
  ctx.restore();
  ctx.save();
  pivot(ctx,105,22,drag * .72);
  p("#a30e34","M104 21Q138 3 126 57Q124 66 136 70Q112 74 111 46Z",1.5);
  p("#ff4a38","M108 20Q128 11 124 43Q119 26 108 20Z");
  ctx.restore();
  pivot(ctx,115,64,.18 * wave);
  p(gold,"M115 60L121 68L115 75L123 84L115 96L107 84L114 75L109 68Z",1.3);
  p("#23bfc6","M115 78L120 84L115 92L110 84Z");
  shine(ctx,113,82,.6);
  ctx.restore();
  microphone(ctx);
  if (singing) {
    for (const delay of [0,.5]) {
      const age = (t / 1.4 + delay) % 1;
      ctx.save();
      ctx.translate(143+6*Math.sin(beat+delay*6),83-58*age);
      ctx.rotate(.2);
      ctx.globalAlpha *= Math.sin(age*Math.PI);
      p(gold,"M-1 0 V-16 L10 -12 V-7 L2 -11 V3 C0 11 -13 7 -9 1 Q-7 -2 -1 0Z",1.5);
      ctx.restore();
    }
    shine(ctx,147,19,.8 + wave * .4);
    shine(ctx,17,60,.75 - wave * .5);
    shine(ctx,105,114,.62 + wave * .4);
  }
}
