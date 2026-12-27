// Articulated parts are drawn in the same 168 × 126 space as the race HUD.
const parts = new Map();
function piece(ctx, color, path, width = 0) {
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
function pivot(ctx, x, y, angle) {
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.translate(-x, -y);
}

function shine(ctx, x, y, size, color = "#fff3ad") {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  piece(ctx, color, "M0 -8L1.7 -1.7L7 0L1.7 1.7L0 8L-1.7 1.7L-7 0L-1.7 -1.7Z");
  ctx.restore();
}

function microphone(ctx, lift) {
  ctx.save();
  const x = 30 + 13 * lift;
  const y = 84 - lift * 11;
  const tilt = .16 + lift * .29;
  const wrist = [x - 37 * Math.sin(tilt), y + 37 * Math.cos(tilt)];
  const dx = wrist[0] - 14, dy = 139 - wrist[1];
  forearm(ctx, 14, 139, Math.atan2(dx,dy), Math.hypot(dx,dy), "#72226d", "#ee86d5", 16);
  ctx.translate(x, y);
  ctx.rotate(tilt);
  piece(ctx, "#53607c", "M-3 14H3V74H-3Z", 2);
  piece(ctx, "#ffc65e", "M-15 -1H-12V9Q0 24 12 9V-1H15V11Q0 30 -15 11Z", 1.6);
  piece(ctx, "#ffe8a6", "M-11 -7Q-11 -16 0 -16Q11 -16 11 -7V6Q11 14 0 14Q-11 14 -11 6Z", 2);
  piece(ctx, "#9d5450", "M2 -15Q11 -15 11 -7V5Q11 14 2 13Z");
  ctx.fillStyle = "#2c1e39";
  for (let y = -9; y <= 7; y += 5) {
    ctx.fillRect(-10,y,8,2.7);
    ctx.fillRect(2,y,8,2.7);
  }
  piece(ctx, "#8d44ac", "M-7 38Q-12 29 -6 22L5 22Q13 24 7 28Q13 31 7 34Q10 38 3 40Z", 1.8);
  piece(ctx, "#e29cfa", "M-7 24H6L-5 27L-7 37Z");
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
  p("#72226d","M5 133Q8 110 30 105Q41 110 50 120L45 137ZM117 137L138 104Q155 111 161 137Z",2);
  p("#ee86d5","M18 113L30 108L42 116Q30 111 18 116Z");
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
// Leave the shoulder open at the chest. The collar and hair overlap it.
export function drawShoulder(ctx, index, suit) {
  ctx.save();
  if (index === 2) {
    ctx.translate(168, 0);
    ctx.scale(-1, 1);
  }
  ctx.beginPath();
  ctx.moveTo(60, index === 3 ? 101 : 94);
  ctx.bezierCurveTo(35, 91, 13, 105, 8, 126);
  ctx.quadraticCurveTo(10, 142, 30, 134);
  ctx.quadraticCurveTo(42, 128, 45, 114);
  ctx.strokeStyle = "#211a25";
  ctx.lineWidth = 3.8;
  ctx.stroke();
  ctx.fillStyle = suit;
  ctx.fill();
  piece(ctx,"#170e333f","M45 108Q42 124 29 133L18 133Q36 125 45 108Z");
  piece(ctx,"#ffffff40","M21 109Q31 98 49 98L45 102Q33 102 21 112Z");
  ctx.restore();
}

function forearm(ctx, x, y, angle, length, base, trim, width) {
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  ctx.scale(width / 20, length / 34);
  piece(ctx,base,"M-8 6Q-13 1 -11 -10L-8 -34H8L11 -9Q13 4 6 8Q-3 12 -8 6Z",2.2);
  piece(ctx,"#170e334d","M5 -31L10 -9Q12 6 0 8Q7 3 5 -10Z");
  piece(ctx,trim,"M-6 -29L-2 -29L-5 -3Q-9 0 -8 -7Z");
  piece(ctx,trim,"M-10 -35H10L11 -28Q0 -25 -11 -28Z",2);
  ctx.restore();
}

export function drawGesture(ctx, index, t, suit) {
  const pulse = Math.sin(t * Math.PI / .6);
  const p = (color, path, width = 1.8) => piece(ctx,color,path,width);
  const moss = index === 2;
  const windup = Math.max(0, 1 - t * 3.4) ** 2;
  const swing = windup * (moss ? -.38 : .51);
  const x = moss ? 153 : 15;
  const y = 126 + 4 * windup + 1.5 * pulse;
  const angle = swing + (moss ? -.26 : .25) + .09 * pulse;
  const trim = moss ? "#89c7bc" : index === 3 ? "#68e9e3" : "#ffc94c";
  ctx.save();
  ctx.lineJoin = "round";
  forearm(ctx, x, y, angle, 35, suit, trim, 20);
  ctx.translate(x + Math.sin(angle)*35, y - Math.cos(angle)*35);
  if (index === 0) {
    ctx.rotate(.19 * pulse + swing);
    p("#f39b45","M-7 1Q-16 -7 -12 -18L-6 -26L-4 -39C-2 -46 6 -40 5 -34L3 -24L13 -24Q21 -23 16 -16Q21 -12 15 -8Q17 -2 8 1Z");
    p("#ffd67a","M-8 -8Q-12 -17 -4 -24L-1 -38L2 -37L0 -25L5 -19L-5 -14Z",0);
    p("#9b4825","M2 -17H16L4 -14L3 -11H15L4 -8L6 -4L13 -3H2L-2 -13Z",0);
    shine(ctx,10,-43,1.1 + .4 * pulse);
  } else if (moss) {
    ctx.rotate(.21 + .12*pulse + swing * .52);
    p("#89a4af","M-5 12V-33Q-23 -45 -7 -60L-7 -47L1 -43L9 -47L8 -60Q24 -46 6 -33V12Z",2);
    p("#d4f6ed","M-11 -53Q-17 -41 -2 -35V-20L1 -36Q-12 -42 -11 -53Z",0);
    p("#477383","M1 -32H4V-17H1Z",0);
    p("#376665","M-8 1Q-16 -3 -12 -11Q-16 -18 -9 -21L7 -22Q13 -21 11 -16Q16 -13 12 -7Q13 1 7 2Z");
    p("#96c2a6","M-10 -18L7 -18L-6 -14L9 -12L-7 -9L8 -6L-7 -4Z",0);
    shine(ctx,-9,-52,1+.7*pulse,"#ccfdff");
  } else {
    ctx.rotate(.41*Math.sin(t * Math.PI / .3) + swing);
    p("#c8b3fa","M-7 2L-16 -17Q-17 -25 -11 -20L-8 -16L-12 -33Q-11 -40 -6 -35L-2 -21L-3 -39Q1 -46 4 -38L4 -21L9 -35Q14 -39 15 -32L11 -18L18 -23Q23 -23 19 -16L7 1Z");
    p("#8c67be","M-8 -13Q7 -19 8 -4Q0 -11 -8 -13Z",0);
    shine(ctx,-14,-50,1+pulse*.5);
  }
  ctx.restore();
}
