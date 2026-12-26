// Portraits share the existing 168 × 126 stage. Keep the ink contours
// independent of display scale and animate the antenna and ears at their pivots.
const paths = new Map();
const ink = "#180f2b";
function shape(ctx, d, fill, width = 2.4) {
  if (!paths.has(d)) paths.set(d, new Path2D(d));
  const path = paths.get(d);
  ctx.fillStyle = fill;
  ctx.fill(path);
  if (width) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = width;
    ctx.stroke(path);
  }
}
function oval(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawPip(ctx, t, mood, blink) {
  const yellow = "#ffcc46", metal = "#464b76";
  const hurt = mood === "wreck" || mood === "scrape";
  const light = hurt ? "#ff7154" : mood === "boost" ? "#fffeac" : "#62fff0";
  ctx.lineJoin = "round";
  shape(ctx, "M25 132 L32 106 64 92 103 92 137 107 145 132Z", metal);
  shape(ctx, "M44 130 L49 103 119 103 125 130Z", yellow);
  shape(ctx, "M71 117 H99 V127 H71Z", ink);
  ctx.fillStyle = light;
  ctx.fillRect(74, 120, 4 + 18 * (.5 + .5 * Math.sin(t * 3)), 4);
  ctx.save();
  ctx.translate(84, 66);
  ctx.rotate(mood === "pose" ? .16 * Math.sin(t * 3) : hurt ? -.14 : 0);
  ctx.translate(-84, -66);
  ctx.save();
  ctx.translate(89, 34);
  ctx.rotate(.3 * Math.sin(4 * t));
  shape(ctx, "M-3 0 L-2 -20 H2 L4 0Z", metal);
  oval(ctx, 0, -21, 8, 8, ink);
  oval(ctx, 0, -21, 6, 6, "#ff674b");
  oval(ctx, -2, -23, 2, 2, "#fff8d8");
  ctx.restore();
  shape(ctx, "M24 50 H144 V82 H24Z", metal);
  shape(ctx, "M34 47 Q36 26 63 26 H105 Q134 26 134 50 V82 Q134 106 110 107 H58 Q34 106 34 82Z", yellow, 3.4);
  shape(ctx, "M39 46 Q41 30 63 30 H98 L89 36 H56Z", "#fff4b7", 0);
  shape(ctx, "M44 62 Q44 46 61 46 H108 Q124 46 124 62 V76 Q124 93 106 93 H61 Q44 93 44 76Z", "#172341", 3);
  shape(ctx, "M49 61 Q49 50 61 50 H88 L53 83Z", "#29395b", 0);
  for (const x of [65, 103]) {
    if (hurt) {
      ctx.save();
      ctx.translate(x, 66);
      shape(ctx, "M-8 -5 L-5 -8 0 -3 5 -8 8 -5 3 0 8 5 5 8 0 3 -5 8 -8 5 -3 0Z", light, 0);
      ctx.restore();
    } else oval(ctx, x, 66, 5, blink ? 1 : 10, light);
  }
  shape(ctx, hurt ? "M76 84 Q84 72 92 84 L91 87 Q84 79 77 87Z" :
    "M74 77 Q84 82 94 77 Q84 95 74 77Z", light, 0);
  ctx.restore();
}

export function drawSable(ctx, t, mood, blink) {
  const coat = "#cc496a", cream = "#ffe6b1", dark = "#63284b";
  const hurt = mood === "wreck" || mood === "scrape";
  ctx.lineJoin = "round";
  shape(ctx, "M25 135 Q27 100 74 93 H98 Q142 106 143 135Z", "#35436d");
  shape(ctx, "M30 115 L49 106 60 125 39 130Z M137 115 L119 106 108 125 128 130Z", "#85e1fc");
  shape(ctx, "M45 95 L117 90 125 106 70 128 49 113Z", "#e63857");
  shape(ctx, "M49 105 L111 111 123 102 121 94Z", "#ff947a", 0);
  ctx.save();
  ctx.translate(84, 68);
  ctx.rotate(mood === "pose" ? -.15 + Math.sin(t * 3) * .06 : hurt ? .13 : 0);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.translate(28, -24);
    ctx.rotate(hurt ? .65 : .11 * Math.sin(t * 4 + side));
    shape(ctx, "M-18 -1 Q10 -33 29 -35 L17 17Z", dark, 3);
    shape(ctx, "M-9 -2 L22 -24 12 10Z", "#ff9b94", 0);
    ctx.restore();
  }
  shape(ctx, "M-45 0 Q-44 -37 -11 -37 L5 -46 1 -37 20 -41 16 -34 Q45 -29 45 0 L56 -3 49 9 57 13 Q24 40 0 40 Q-26 39 -56 13 L-48 9 -55 -3Z", coat, 3);
  shape(ctx, "M-48 11 Q-24 6 0 21 Q22 6 48 11 Q25 35 0 38 Q-26 35 -48 11Z", cream, 0);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.translate(22, -2);
    ctx.rotate(mood === "boost" ? -.45 : -.2);
    const shut = blink || hurt || (side === 1 && mood === "pose" && t % 2 < .6);
    oval(ctx, 0, 0, 12, shut ? 2 : 10, ink);
    if (!shut) {
      oval(ctx, -2, 1, 8, 8, "#85e1fc");
      oval(ctx, -4, 1, 4, 7, ink);
      oval(ctx, -6, -2, 2, 2, "white");
    }
    shape(ctx, "M-11 -16 Q0 -23 12 -17 L8 -14Z", cream, 0);
    ctx.restore();
  }
  shape(ctx, "M-7 12 Q0 8 7 12 Q2 24 -7 12Z", ink);
  shape(ctx, hurt ? "M-9 29 Q0 19 9 29 L0 26Z" : "M-11 23 Q0 28 14 21 Q4 35 -11 23Z", dark, 1.6);
  ctx.restore();
}
