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

// Draw the whole folded sleeve as a single silhouette. The short inner
// crease separates the forearm from the upper arm without cutting the elbow.
// Leave the origin at the cuff for the hand and anything it carries.
export function bentSleeve(ctx, suit, shade, light, trim) {
  piece(ctx, suit, "M55 86Q42 80 31 94L27 80L6 86C7 101 9 121 25 122Q46 125 53 100", 2.6);
  piece(ctx, shade, "M54 101Q46 120 29 121L17 118Q39 119 35 103L32 92Q42 103 41 110L48 105L45 111Z");
  piece(ctx, light, "M33 93Q41 84 54 87L45 89L49 91L37 96Z");
  piece(ctx, light, "M10 92Q10 110 21 115L18 106L23 109L17 91Z");
  piece(ctx, "#230f29", "M26 84Q43 102 34 113Q38 104 26 91Z");
  piece(ctx, shade, "M9 96L11 103Q23 106 31 95L29 90Z");
  piece(ctx, trim, "M10 95Q25 95 31 88L32 93Q23 101 11 100Z");
  ctx.translate(16, 82);
  ctx.rotate(-.27);
  piece(ctx, shade, "M-12 -3Q0 -1 12 -3L13 7Q0 10 -13 7Z", 2.2);
  piece(ctx, trim, "M-11 0Q0 2 11 0V4Q0 7 -11 4Z");
  piece(ctx, "#ffffff80", "M-9 0L-5 1L-7 5L-10 4Z");
}

function microphone(ctx, lift) {
  ctx.save();
  // The opera glove folds back over the upper arm. Turn the whole grip
  // around the shoulder, then tilt the microphone inside the fist.
  pivot(ctx, 55, 107, -.23 * (1 - lift));
  piece(ctx,"#772f84","M58 106Q43 93 34 104L30 91L14 95Q7 121 23 125Q40 132 51 116L58 106Z",2.4);
  piece(ctx,"#481854","M49 105Q41 110 40 117L38 110Q36 124 18 121Q33 135 54 110Z");
  piece(ctx,"#e68eff","M16 99Q11 110 17 117L18 109L22 111L21 99ZM36 106Q41 97 51 104L45 104L38 110Z");
  piece(ctx,"#411240","M28 95Q39 109 30 118Q35 109 25 99Z");
  piece(ctx,"#ffcf55","M10 98Q20 100 31 94L33 99Q22 105 10 103Z",1.6);
  piece(ctx,"#38ebcb","M18 98L24 100L20 106L15 102Z",1.5);
  ctx.translate(21, 88);
  ctx.rotate(.43 + lift * .26);
  ctx.scale(.87, .87);
  ctx.translate(0, -30);
  piece(ctx, "#53607c", "M-3 14H3V57H-3Z", 2);
  piece(ctx, "#ffc65e", "M-15 -1H-12V9Q0 24 12 9V-1H15V11Q0 30 -15 11Z", 1.6);
  piece(ctx, "#ffe8a6", "M-11 -7Q-11 -16 0 -16Q11 -16 11 -7V6Q11 14 0 14Q-11 14 -11 6Z", 2);
  piece(ctx, "#9d5450", "M2 -15Q11 -15 11 -7V5Q11 14 2 13Z");
  ctx.fillStyle = "#2c1e39";
  for (let y = -9; y <= 7; y += 5) {
    ctx.fillRect(-10,y,8,2.7);
    ctx.fillRect(2,y,8,2.7);
  }
  piece(ctx, "#8d44ac", "M-8 43Q-16 32 -9 24Q-6 19 6 22Q16 22 10 28Q16 32 10 35Q13 41 6 42Z", 1.8);
  piece(ctx, "#e29cfa", "M-9 25H8L-5 28L-9 38ZM-2 30L8 29L1 32ZM1 35H9L2 37Z");
  shine(ctx,-8,-11,.7);
  ctx.restore();
}

export function drawEmber(ctx, t, mood, blink) {
  const singing = mood === "pose";
  const beat = t * Math.PI / .6;
  const lift = singing ? Math.min(1, t * 3) * (.8 + .2 * Math.sin(beat - 1)) : 0;
  const phrase = singing ? (t % 2.4) : 0;
  const belt = phrase > .46 && phrase < 1.18;
  const wave = Math.sin(beat);
  const gold = "#ffcc58";
  const ink = "#2c1029";
  const p = (color, path, width) => piece(ctx,color,path,width);
  ctx.lineJoin = "round";
  const tilt = singing ? -.065 - .135 * wave : -.056 + .024 * wave;
  const shift = singing ? 2 * Math.sin(beat - .6) : 0;
  function followHead() {
    pivot(ctx,86,92,tilt);
    ctx.translate(shift, belt ? -2 : 1);
  }
  // Root the rear hair at the crown. The ends lag behind each head turn.
  ctx.save();
  followHead();
  const drag = mood === "boost" ? -.24 + .04 * Math.sin(beat*3) : Math.sin(beat - .9) * (singing ? .19 : .046);
  ctx.transform(1,0,drag,1,-drag * 19,0);
  p("#660b34","M29 117Q5 104 25 76Q34 61 26 42C16 9 69 -8 102 10C145 2 143 44 137 62C132 87 169 73 157 103L139 128H26Z",2);
  p("#d71a3d","M119 18Q145 21 133 65C129 89 162 78 153 102Q148 87 127 93L116 58Z");
  p("#f13f48","M127 33C167 81 110 89 143 112C103 108 126 78 127 33Z");
  p("#f13f48","M31 40Q43 60 28 81Q20 95 39 104Q6 96 24 76Z");
  ctx.restore();
  p("#ffb079","M78 77L101 71Q97 97 110 98Q143 101 146 132H24Q30 100 62 101Q81 100 78 77Z",2);
  p("#c44d50","M76 84L101 75L81 105L63 101Q78 101 76 84Z");
  p("#e51a49","M17 130L25 116Q46 105 74 124Q98 99 133 115L149 130Z",2);
  p("#72226d","M117 137L138 104Q155 111 161 137Z",2);
  p("#c55cd5","M137 109Q149 112 155 127L148 120L148 125Z");
  p(gold,"M70 98L82 103L103 96L83 108Z");
  p("#48edcf","M81 103L87 107L81 115L76 107Z",1);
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
  microphone(ctx,lift);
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
    shine(ctx,139,32,1 + wave * .5);
    shine(ctx,17,60,.75 - wave * .5);
    shine(ctx,105,114,.62 + wave * .4);
  }
}

export function drawGesture(ctx, index, t, suit) {
  const pulse = Math.sin(t * Math.PI / .6);
  const p = (color, path, width = 1.8) => piece(ctx,color,path,width);
  const moss = index === 2;
  const windup = Math.max(0, 1 - t * 3.4) ** 2;
  ctx.save();
  ctx.lineJoin = "round";
  if (moss) {
    ctx.translate(158, 0);
    ctx.scale(-1, 1);
    pivot(ctx, 55, 94, .03 * pulse - .18 * windup);
    bentSleeve(ctx, suit, "#1c333d", "#689889", "#89c7bc");
    ctx.scale(-1, 1);
    ctx.translate(0, -1);
    ctx.rotate(-.30 + .13 * pulse - .32 * windup);
    ctx.scale(.9, .88);
    p("#89a4af","M-5 12V-33Q-23 -45 -7 -60L-7 -47L1 -43L9 -47L8 -60Q24 -46 6 -33V12Z",2);
    p("#d4f6ed","M-11 -53Q-17 -41 -2 -35V-20L1 -36Q-12 -42 -11 -53Z",0);
    p("#477383","M1 -32H4V-17H1Z",0);
    p("#376665","M-8 4Q-16 -3 -12 -11Q-16 -18 -9 -21L7 -22Q13 -21 11 -16Q16 -13 12 -7Q13 2 7 4Z");
    p("#96c2a6","M-10 -18L7 -18L-6 -14L9 -12L-7 -9L8 -6L-7 -4Z",0);
    shine(ctx,-9,-52,1+.7*pulse,"#ccfdff");
  } else {
    ctx.translate(13, 0);
    pivot(ctx, 55, 94, .05 * Math.sin(t * 9) - .18 * windup);
    bentSleeve(ctx, suit, "#322855", "#9180c7", "#68e9e3");
    ctx.translate(0, -1);
    ctx.rotate(.22 + .30 * Math.sin(t * 9 - .45) + .36 * windup);
    ctx.scale(.9, .92);
    // Padded glove. The palm turns with the fingers at the cuff.
    p("#bf9af3","M-9 2Q-17 -5 -17 -16L-19 -26C-20 -32 -14 -33 -12 -27L-9 -19L-11 -34C-12 -41 -4 -42 -3 -35L-2 -21L-1 -39C0 -45 7 -44 7 -38L6 -21L11 -33C13 -39 20 -36 18 -30L13 -12L18 -16C23 -20 27 -14 22 -9L10 3Z",2.4);
    p("#ebd8ff","M-14 -12L-17 -27Q-15 -31 -14 -24L-10 -16L-7 -16L-9 -35Q-8 -38 -6 -35L-4 -16L1 -17L1 -38Q3 -42 4 -37L3 -15L7 -15L14 -33L10 -12Q-1 -17 -14 -8Z",0);
    p("#8051a7","M-11 0L-14 -6Q-5 -1 1 -5Q2 -11 12 -12L9 -8L16 -6L10 2Z",0);
    shine(ctx, -13, -43, .8 + pulse*.4);
  }
  ctx.restore();
}
