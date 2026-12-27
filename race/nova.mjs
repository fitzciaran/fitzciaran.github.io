import { bentSleeve, piece, pivot, shine } from "./pilot-poses.mjs";

const ink = "#230f29";
const jacket = "#477052";
const shadow = "#233e3c";
const gold = "#ffca52";

function flightSuit(ctx, flutter) {
  // The scarf streams behind the far shoulder, clear of the raised hand.
  ctx.save();
  pivot(ctx, 110, 91, flutter);
  piece(ctx, "#d83433", "M102 91C125 91 135 72 151 76L143 84L152 90Q145 87 133 96L111 102Z", 2);
  piece(ctx, "#ff7960", "M116 91Q138 77 149 78L133 86L139 85Q128 93 116 91Z");
  piece(ctx, "#952538", "M126 94Q132 87 146 84L150 89Q139 86 126 94Z");
  ctx.restore();

  // One silhouette from the near sleeve across the back to the far sleeve.
  piece(ctx, jacket, "M14 145C16 105 27 90 55 87L78 84L110 87Q146 91 151 145Z", 2.8);
  piece(ctx, shadow, "M39 142Q56 123 49 101L73 111L88 124L112 104L125 97L117 114L129 110Q121 121 124 144Z");
  piece(ctx, "#739851", "M21 117Q27 95 50 90L47 97Q36 98 21 117Z");
  piece(ctx, "#99b85b", "M123 94Q138 100 143 118Q135 107 126 106Z");
  piece(ctx, "#304839", "M49 85L78 88L112 82L122 95L102 112L86 129L59 112Z", 2);
  piece(ctx, "#6a935a", "M47 87L62 89L82 122L53 105L56 100Z", 2);
  piece(ctx, jacket, "M112 87L122 95L113 99L115 104L89 123Z", 2);
  piece(ctx, gold, "M82 116H88V142H82Z", 1.8);
  piece(ctx, "#ffef95", "M84 118H86V124H84Z");
  // Wing badge and racing stripe.
  piece(ctx, gold, "M99 117L110 111L108 115L119 111L113 118L105 119L102 123Z", 1.4);
  piece(ctx, gold, "M126 107Q138 110 142 118L144 124Q138 117 126 114Z");
  piece(ctx, "#fff3aa", "M127 109L135 113L127 112Z");

  piece(ctx, "#ab2832", "M53 82Q84 71 116 83L112 95L114 98Q99 107 84 114Q60 104 54 94L56 91Z", 2.4);
  piece(ctx, "#f94a38", "M55 84L78 96Q96 100 113 86L111 94Q97 105 79 105L58 92Z");
  piece(ctx, "#ff9863", "M58 88Q77 100 91 99Q74 103 58 88Z");
  piece(ctx, "#702038", "M56 93Q70 101 86 103L76 104L84 111Z");
}

function thumbsUp(ctx, lift, beat) {
  ctx.save();
  pivot(ctx, 55, 94, -.16 * (1 - lift) + .043 * beat);
  bentSleeve(ctx, jacket, shadow, "#85ac5b", gold);
  ctx.translate(0, -4);
  ctx.rotate(.21 + beat * .035 + .41 * (1 - lift));
  ctx.scale(.95, .95);
  piece(ctx, "#fa9533", "M-9 5C-9 -1 -16 -4 -16 -13C-16 -19 -12 -22 -9 -26Q-6 -30 -6 -37C-6 -43 1 -42 4 -37Q7 -32 4 -23L14 -23Q23 -22 18 -15Q22 -11 17 -7Q19 -2 12 0L9 4Z", 2.5);
  piece(ctx, "#ffc65e", "M-13 -10C-18 -21 -5 -20 -4 -37Q-2 -41 1 -35Q3 -29 -3 -20L4 -17Q-6 -18 -13 -10Z");
  piece(ctx, "#fff0a5", "M-4 -31Q-5 -41 0 -36L1 -34L-2 -35Z");
  piece(ctx, "#bf5027", "M-9 -2Q-1 0 6 -4L3 -15L6 -22L16 -22Q21 -21 17 -16L10 -15L17 -13Q21 -10 15 -8L8 -8L16 -6Q18 -2 11 -1L8 3H-7Z");
  piece(ctx, "#ffb145", "M7 -22H15Q19 -21 17 -19L6 -18ZM7 -14H16L7 -11ZM8 -7H14L9 -4Z");
  piece(ctx, "#833526", "M2 -20Q9 -16 3 -8Q5 -15 -3 -17Q2 -17 2 -20ZM18 -16L7 -15L18 -13ZM16 -9L7 -8L16 -6Z");
  ctx.restore();
}

function eye(ctx, x, y, closed, mood, look) {
  ctx.save();
  ctx.translate(x, y);
  if (mood === "wreck") {
    piece(ctx, ink, "M-8 -5L-5 -8L0 -3L5 -8L8 -5L3 0L8 5L5 8L0 3L-5 8L-8 5L-3 0Z");
  } else if (closed) {
    piece(ctx, ink, "M-11 3Q-3 -8 10 2Q-2 0 -11 5Z", 1);
  } else {
    if (mood === "boost") ctx.scale(1, .77);
    piece(ctx, "#fff5d5", "M-10 0Q-10 -9 0 -9Q10 -9 10 0Q10 9 0 9Q-9 9 -10 0Z", 2);
    piece(ctx, "#e5bd93", "M-9 -1Q-7 -10 4 -8Q8 -7 9 -3Q0 -7 -9 -1Z");
    ctx.translate(look, 0);
    piece(ctx, "#13766a", "M-6 0C-6 -11 6 -11 6 0C6 11 -6 11 -6 0Z", 1.4);
    piece(ctx, ink, "M-4 -1C-4 -10 4 -10 4 -1C4 7 -4 7 -4 -1Z");
    piece(ctx, "#86f4a1", "M-3 5Q0 7 4 3Q2 9 -3 5Z");
    piece(ctx, "#fff", "M-5 -3a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0");
  }
  ctx.restore();
}

function head(ctx, mood, blink, wink, beat, flutter) {
  ctx.save();
  pivot(ctx, 84, 31, flutter);
  piece(ctx, "#599348", "M73 33Q59 22 38 22L54 17L39 6Q65 6 76 17L70 2Q90 2 94 21L110 10L104 32Z", 2.6);
  piece(ctx, "#a9dd54", "M48 9Q72 10 79 25Q65 17 58 16ZM75 5Q89 8 91 23L83 15L85 21ZM97 22L107 14L101 26Z");
  piece(ctx, "#315336", "M51 21L66 20L80 26L90 23L101 21L98 31L74 32Z");
  ctx.restore();

  const orange = ctx.createLinearGradient(64, 32, 99, 95);
  orange.addColorStop(0, "#ffc354");
  orange.addColorStop(1, "#f57a28");
  piece(ctx, orange, "M46 51C45 31 64 25 86 25C110 25 124 33 122 54C121 66 110 83 92 96Q85 101 78 96C60 83 48 69 46 51Z", 2.8);
  piece(ctx, "#cf5025", "M108 31Q124 39 120 57Q116 76 91 95Q85 100 79 95L70 87Q81 94 88 91Q106 81 112 67L105 68L115 62Q122 41 108 31Z");
  piece(ctx, "#ffe18a", "M49 49Q48 29 81 27Q57 31 55 43L52 41Z");
  piece(ctx, "#d77029", "M70 31L86 29L79 32ZM53 63L64 67L56 67ZM82 88L92 86L87 89Z");

  const look = mood === "boost" ? 2 : 1 - beat;
  eye(ctx, 68, 54, blink || wink || mood === "scrape", mood, look + 1);
  eye(ctx, 101, 53, blink, mood, look - 1);
  piece(ctx, "#58242a", wink ? "M55 48Q62 37 78 45Q65 43 55 48Z" :
    "M53 38Q65 34 79 44Q64 39 53 41Z", 1);
  piece(ctx, "#58242a", "M90 45Q103 32 114 38L114 40Q104 38 90 45Z", 1);

  if (mood === "wreck") {
    piece(ctx, "#68263c", "M75 81Q85 60 96 81Q86 78 75 81Z", 2);
  } else if (mood === "scrape") {
    piece(ctx, "#fff3c9", "M71 75Q78 65 101 71L98 78L74 79Z", 2);
  } else {
    ctx.save();
    pivot(ctx, 85, 71, -.035 * beat);
    ctx.translate(0, 71);
    ctx.scale(1, mood === "boost" ? 1.16 : .85 + .15 * beat);
    ctx.translate(0, -71);
    piece(ctx, "#692039", "M65 70Q83 77 105 66Q90 100 65 70Z", 2.1);
    piece(ctx, "#f95a69", "M78 80Q86 76 94 79Q87 85 78 80Z");
    piece(ctx, "#fff7da", "M69 72Q84 77 102 69L97 74Q87 78 74 76Z");
    ctx.restore();
  }
}

export function drawNova(ctx, t, mood, blink) {
  const posing = mood === "pose";
  const boost = mood === "boost";
  const phase = t * Math.PI / .6;
  const beat = posing ? Math.sin(phase) : 0;
  const progress = posing ? Math.max(0, Math.min(1, t / .32)) : 0;
  const lift = progress * progress * (3 - 2 * progress);
  const wink = posing && t % 2.4 > .26 && t % 2.4 < .72;
  ctx.lineJoin = "round";
  ctx.translate(posing ? 9 + 2 * lift : 0, 1 + .85 * beat);
  flightSuit(ctx, boost ? -.23 + .08 * Math.sin(t * 18) : .1 * Math.sin(phase - .4));
  ctx.save();
  pivot(ctx, 84, 92, -.065 * lift - .05 * beat);
  head(ctx, mood, blink, wink, beat, boost ? -.22 : .055 * Math.sin(phase - .7));
  ctx.restore();
  if (posing) {
    thumbsUp(ctx, lift, beat);
    if (wink) shine(ctx, 28, 38, Math.sin((t % 2.4 - .26) * Math.PI / .46));
  }
}
