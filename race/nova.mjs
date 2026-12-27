import { piece, pivot, shine } from "./pilot-poses.mjs";

const ink = "#230f29";
const jacket = "#477052";
const shadow = "#233e3c";
const gold = "#ffca52";

function flightSuit(ctx, flutter) {
  // The scarf trails behind the collar as Nova leans into the turn.
  ctx.save();
  pivot(ctx, 110, 91, flutter);
  piece(ctx, "#d83433", "M102 91C125 91 135 72 151 76L143 84L152 90Q145 87 133 96L111 102Z", 2);
  piece(ctx, "#ff7960", "M116 91Q138 77 149 78L133 86L139 85Q128 93 116 91Z");
  piece(ctx, "#952538", "M126 94Q132 87 146 84L150 89Q139 86 126 94Z");
  ctx.restore();

  // Short, angled lapels frame the scarf.
  piece(ctx, jacket, "M19 150L27 114Q29 107 38 103L61 89H107L134 103Q140 106 142 114L150 150Z", 2.8);
  piece(ctx, shadow, "M39 142Q56 123 49 101L73 111L88 124L112 104L125 97L117 114L129 110Q121 121 124 144Z");
  piece(ctx, "#739851", "M29 115Q32 106 49 99L46 105Z");
  piece(ctx, "#99b85b", "M121 98L136 106L140 114L128 105Z");
  piece(ctx, "#6a935a", "M47 98L62 89L82 122L53 110L56 105Z", 2);
  piece(ctx, jacket, "M113 90L123 100L114 103L116 108L89 123Z", 2);
  // Matching gold piping runs down the two shoulder seams.
  piece(ctx, gold, "M32 113L47 106L47 111L30 120ZM124 106L139 113L141 120L124 111Z");
  piece(ctx, "#fff3aa", "M33 114L44 108L40 112ZM125 107L135 113L126 110Z");

  piece(ctx, "#ab2832", "M53 82Q84 71 116 83L112 95L114 98Q99 107 84 114Q60 104 54 94L56 91Z", 2.4);
  piece(ctx, "#f94a38", "M55 84L78 96Q96 100 113 86L111 94Q97 105 79 105L58 92Z");
  piece(ctx, "#ff9863", "M58 88Q77 100 91 99Q74 103 58 88Z");
  piece(ctx, "#702038", "M56 93Q70 101 86 103L76 104L84 111Z");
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
  const lean = posing ? 1 - Math.exp(-7 * Math.max(0, t)) * Math.cos(10 * t) : 0;
  const wink = posing && t % 2.4 > .26 && t % 2.4 < .72;
  ctx.lineJoin = "round";
  ctx.translate(84 + 2 * beat, 3);
  ctx.scale(1.04, 1.04);
  ctx.translate(-84, 0);
  flightSuit(ctx, boost ? -.28 + .08 * Math.sin(t * 18) : -.14 * lean + .1 * Math.sin(phase - .4));
  ctx.save();
  pivot(ctx, 84, 92, -.085 * lean - .07 * beat);
  head(ctx, mood, blink, wink, beat, boost ? -.22 : .055 * Math.sin(phase - .7));
  ctx.restore();
  if (wink) shine(ctx, 32, 54, 1.35 * Math.sin((t % 2.4 - .26) * Math.PI / .46));
}
