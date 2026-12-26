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
  ctx.translate(35 + 8 * lift, 95 - lift * 12);
  ctx.rotate(.27 - .52 * lift);
  piece(ctx, "#53607c", "M-3 14H3V74H-3Z", 2);
  piece(ctx, "#ffc65e", "M-15 -1H-12V9Q0 24 12 9V-1H15V11Q0 30 -15 11Z", 1.6);
  piece(ctx, "#ffe8a6", "M-11 -7Q-11 -16 0 -16Q11 -16 11 -7V6Q11 14 0 14Q-11 14 -11 6Z", 2);
  piece(ctx, "#9d5450", "M2 -15Q11 -15 11 -7V5Q11 14 2 13Z");
  ctx.fillStyle = "#2c1e39";
  for (let y = -9; y <= 7; y += 5) {
    ctx.fillRect(-10,y,8,2.7);
    ctx.fillRect(2,y,8,2.7);
  }
  piece(ctx, "#8d44ac", "M-11 58L-8 39Q-12 29 -6 22L5 22Q13 24 7 28Q13 31 7 34Q10 38 3 40L1 58Z", 1.8);
  piece(ctx, "#e29cfa", "M-7 24H6L-5 27L-7 37Z");
  shine(ctx,-8,-11,.7);
  ctx.restore();
}

export function drawEmber(ctx, t, mood, blink) {
  const singing = mood === "pose";
  const beat = t * Math.PI / .6;
  const lift = singing ? Math.min(1, t * 4) : 0;
  const phrase = singing ? (t % 2.4) : 0;
  const belt = phrase > .44 && phrase < 1.32;
  const wave = Math.sin(beat);
  const gold = "#ffcc58";
  const ink = "#2c1029";
  const p = (color, path, width) => piece(ctx,color,path,width);
  ctx.lineJoin = "round";
  // A scalloped train of hair behind the shoulders.
  p("#660b34","M29 117Q5 104 25 76Q34 61 26 42C16 9 69 -8 102 10C145 2 143 44 137 62C132 87 169 73 157 103L139 128H26Z",2);
  p("#d71a3d","M119 18Q145 21 133 65C129 89 162 78 153 102Q148 87 127 93L116 58Z");
  p("#ffb079","M78 77L101 71Q97 97 110 98Q143 101 146 132H24Q30 100 62 101Q81 100 78 77Z",2);
  p("#c44d50","M76 84L101 75L81 105L63 101Q78 101 76 84Z");
  p("#e51a49","M17 130L25 116Q46 105 74 124Q98 99 133 115L149 130Z",2);
  p("#72226d","M14 128L26 104L50 120L46 129ZM117 128L138 102L156 128Z",2);
  p(gold,"M70 98L82 103L103 96L83 108Z");
  p("#48edcf","M81 103L87 107L81 115L76 107Z",1);
  ctx.save();
  pivot(ctx,86,92,singing ? -.12 * lift + .076 * wave : -.035);
  ctx.translate(singing ? -4 * lift : 0, belt ? -3 : 0);
  p("#ffbf89","M47 48Q52 16 93 21Q127 25 116 62Q113 75 93 86Q75 104 66 91Q45 73 47 48Z",2);
  p("#e9695c","M113 38Q120 61 94 83L110 77L121 57Z");
  p("#f89276","M70 55L59 69L72 69Z");
  p("#a84148","M60 68L69 70L66 72Z");
  p("#f27969","M88 66Q103 59 108 63Q99 72 88 66Z");
  p("#803959","M79 54Q92 32 111 44L101 56Z");
  p(ink,"M78 39Q98 24 109 40Q98 32 78 42Z");
  const closed = blink || belt || mood === "scrape";
  if (mood === "wreck") {
    p(ink,"M82 44L91 51L100 44L94 54L101 62L91 57L82 62L88 53Z");
  } else if (closed) {
    p(ink,"M77 54Q98 60 113 44L110 51L116 49Q100 63 77 54Z");
  } else {
    p("#fff5db","M77 55Q93 44 106 48Q96 65 77 55Z",1);
    p("#008e8f","M83 52L96 48Q97 61 87 59Z");
    p(ink,"M85 52L92 50Q94 58 87 57Z");
    shine(ctx,91,52,.35,"#fff");
    p(ink,"M76 55Q87 44 102 45L114 39L109 45L117 42L106 51Q96 47 76 55Z");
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
    p("#d4073b","M59 78Q65 73 70 76Q75 72 80 74L91 71Q80 89 68 84Z",1);
    p("#fff3da","M64 78Q76 78 85 74Q78 81 64 78Z");
    p("#ff8c90","M69 81L78 81L73 83Z");
  }
  // Marquee wave over one eye. The ends follow the head a beat late.
  ctx.save();
  pivot(ctx,94,23,singing ? .055 * Math.sin(beat - .8) : 0);
  p("#a30e34","M111 20C92 -10 28 1 24 37C18 62 50 70 26 85Q50 94 60 71C63 44 98 50 105 19Z",2);
  p("#fa3034","M105 19C85 3 31 10 31 42Q31 54 44 66Q44 50 72 42Q94 38 102 19Z");
  p("#ff8559","M37 43Q40 13 83 16Q61 17 51 31L62 25Z");
  p("#ffb373","M46 39Q65 21 90 21L72 25L77 25Z");
  p("#750a31","M42 70Q50 54 78 44Q55 54 53 73Q47 84 38 83Z");
  ctx.restore();
  p("#a30e34","M104 21Q138 3 126 57Q124 66 136 70Q112 74 111 46Z",1.5);
  p("#ff4a38","M108 20Q128 11 124 43Q119 26 108 20Z");
  pivot(ctx,115,64,.18 * wave);
  p(gold,"M115 60L121 68L115 75L123 84L115 96L107 84L114 75L109 68Z",1.3);
  p("#23bfc6","M115 78L120 84L115 92L110 84Z");
  shine(ctx,113,82,.6);
  ctx.restore();
  microphone(ctx,lift);
  if (singing) {
    shine(ctx,139,32,1 + wave * .5);
    shine(ctx,17,60,.75 - wave * .5);
    shine(ctx,105,114,.62 + wave * .4);
  }
}
export function drawGesture(ctx, index, t) {
  const pulse = Math.sin(t * Math.PI / .6);
  const rise = Math.min(1, t * 5);
  const p = (color, path, width = 2) => piece(ctx,color,path,width);
  ctx.save();
  ctx.lineJoin = "round";
  ctx.translate(0, 68 * (1 - rise));
  if (index === 0) {
    // Flight glove, thumb up.
    ctx.translate(4 * pulse, -6 * pulse);
    p("#bb3434","M8 136L14 95L42 95L58 132Z");
    p("#ffc94c","M11 117L14 108L47 106L50 115Z");
    p("#ffde98","M14 101Q3 94 9 77L18 60L21 42C25 35 33 41 33 49L30 66L46 66Q55 69 50 77Q56 82 49 87Q53 94 43 99L41 103Z",2.5);
    p("#d88853","M15 97L12 87L26 78L27 69L32 79L48 78L34 82L47 88L34 88L44 97Z",0);
    shine(ctx,38,33,1.3 + .5 * pulse);
  } else if (index === 2) {
    // Ratchet swings up and locks against his shoulder.
    pivot(ctx,139,112,(1-rise)*1.3 + .1*pulse);
    p("#89a4af","M133 120V62Q111 46 132 27L133 44L141 49L149 44L148 27Q169 39 147 62V120Z",2.5);
    p("#d4f6ed","M128 35Q120 49 137 59V84L140 57Q127 52 128 35Z",0);
    p("#477383","M140 64H145V102H140Z",0);
    p("#28494f","M116 132L123 105Q112 99 121 92Q116 85 127 80H148Q156 80 153 89Q161 100 149 108L150 129Z");
    p("#79ac99","M122 87L147 86L126 91L148 93L125 98L145 100L127 105Z",0);
    shine(ctx,128,40,1+.8*pulse,"#ccfdff");
  } else {
    // Violet waves from the cockpit.
    pivot(ctx,34,114,.3*Math.sin(t * Math.PI / .3));
    p("#7760b3","M9 132L20 99L44 97L54 132Z");
    p("#c8b3fa","M19 104L7 79Q6 68 15 75L20 81L15 58Q16 49 23 55L29 73L28 50Q33 41 37 51L38 73L44 55Q51 49 52 60L47 76L55 70Q63 70 58 79L43 103Z");
    p("#8c67be","M20 84Q39 76 41 95Q30 84 20 84Z",0);
    p("#5cede6","M16 100L48 97L47 108L18 111Z");
    shine(ctx,16,35,1+pulse*.5);
  }
  ctx.restore();
}
