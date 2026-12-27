import { bentSleeve, pivot } from "./pilot-poses.mjs";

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
  const posing = mood === "pose";
  if (posing) ctx.translate(12, -3);
  shape(ctx, "M25 132 L32 106 64 92 103 92 137 107 145 132Z", metal);
  shape(ctx, "M117 101L135 105L140 115L124 117Z",yellow);
  shape(ctx, "M126 107L133 107L136 112L129 113Z","#ff9237",0);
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
  ctx.rotate(mood === "boost" ? -.78 + .09 * Math.sin(16*t) : .3 * Math.sin(4 * t));
  shape(ctx, "M-3 0 L-2 -20 H2 L4 0Z", metal);
  oval(ctx, 0, -21, 8, 8, ink);
  oval(ctx, 0, -21, 6, 6, "#ff674b");
  oval(ctx, -2, -23, 2, 2, "#fff8d8");
  ctx.restore();
  shape(ctx, "M24 50 H144 V82 H24Z", metal);
  shape(ctx, "M34 47 Q36 26 63 26 H105 Q134 26 134 50 V82 Q134 106 110 107 H58 Q34 106 34 82Z", yellow, 3.4);
  shape(ctx, "M39 46 Q41 30 63 30 H98 L89 36 H56Z", "#fff4b7", 0);
  shape(ctx, "M38 85Q42 102 63 102H111Q130 100 133 81Q134 105 110 105H58Q41 105 38 85Z","#f48c28",0);
  shape(ctx,"M137 56H143V63H137Z",light,0);
  shape(ctx, "M44 62 Q44 46 61 46 H108 Q124 46 124 62 V76 Q124 93 106 93 H61 Q44 93 44 76Z", "#172341", 3);
  shape(ctx, "M49 61 Q49 50 61 50 H88 L53 83Z", "#29395b", 0);
  for (const x of [65, 103]) {
    if (hurt) {
      ctx.save();
      ctx.translate(x, 66);
      shape(ctx, "M-8 -5 L-5 -8 0 -3 5 -8 8 -5 3 0 8 5 5 8 0 3 -5 8 -8 5 -3 0Z", light, 0);
      ctx.restore();
    } else if (mood === "pose" && !blink) {
      ctx.save();
      ctx.translate(x,66);
      shape(ctx, "M-9 4 L-3 -6 H3 L9 4 6 8 0 0 -6 8Z",light,0);
      ctx.restore();
    } else oval(ctx, x, 66, 5, blink ? 1 : 10, light);
  }
  shape(ctx, hurt ? "M76 84 Q84 72 92 84 L91 87 Q84 79 77 87Z" :
    "M74 77 Q84 82 94 77 Q84 95 74 77Z", light, 0);
  ctx.restore();
  if (posing) {
    ctx.save();
    // A drive link runs from the chassis to the hinge under the claw.
    const windup = Math.max(0,1-t*3) ** 2;
    pivot(ctx, 37, 105, -.22*windup + .045*Math.sin(t*5));
    shape(ctx,"M45 109L17 123L7 110L33 95Z",metal);
    shape(ctx,"M18 111L34 100L39 108L23 117Z","#9aafd5",1.8);
    oval(ctx,37,106,13,13,ink);
    oval(ctx,37,106,10,10,yellow);
    oval(ctx,37,106,6,6,metal);
    shape(ctx,"M33 106L40 102L41 105L34 109Z","#b6e4ff",0);
    ctx.translate(12,114);
    ctx.rotate(.08 + .1*Math.sin(t*5-.6) + .42*windup);
    shape(ctx,"M-8 0L-10 -25H10L8 0Z",metal);
    shape(ctx,"M-6 -22L-5 -3H-2L-1 -22Z","#9aafd5",0);
    oval(ctx,0,0,11,11,ink);
    oval(ctx,0,0,8.5,8.5,yellow);
    oval(ctx,0,0,5,5,ink);
    oval(ctx,0,0,3,3,light);
    ctx.translate(0,-44);
    shape(ctx,"M-12 25V16H12V25Z",yellow);
    shape(ctx,"M-8 22V19H8V22Z",ink,0);
    shape(ctx,"M-6 22V19H3V22Z",light,0);
    shape(ctx,"M-9 18 L-20 1 -16 -12 -10 -10 -11 0 -5 8 H5 L11 0 10 -10 16 -12 20 1 9 18Z",yellow);
    ctx.translate(0,-5);
    ctx.rotate(t*2.7);
    shape(ctx,"M-13 0 L-7 -11 H7 L13 0 7 11 H-7Z","#b6e4ff");
    oval(ctx,0,0,6,6,ink);
    shape(ctx,"M-8 -8H6L-4 -6L-11 0Z","#ffffff",0);
    ctx.restore();
  }
}

export function drawSable(ctx, t, mood, blink) {
  const coat = "#cc496a", cream = "#ffe6b1", dark = "#63284b";
  const hurt = mood === "wreck" || mood === "scrape";
  ctx.lineJoin = "round";
  if (mood === "pose") ctx.translate(-12,0);
  shape(ctx, "M25 135 Q27 100 74 93 H98 Q142 106 143 135Z", "#35436d");
  shape(ctx, "M30 115 L49 106 60 125 39 130Z", "#85e1fc");
  if (mood !== "pose") shape(ctx, "M137 115 L119 106 108 125 128 130Z", "#85e1fc");

  if (mood === "boost" || mood === "pose") {
    ctx.save();
    ctx.translate(61,106);
    if (mood === "pose") ctx.scale(.72,1);
    ctx.rotate(.24 + Math.sin(t * (mood === "boost" ? 16 : 5))*.15);
    shape(ctx,"M0 -7 Q-22 -17 -62 -7 L-46 0 -61 11 Q-32 -1 -5 7Z","#eb3857");
    shape(ctx,"M-50 -7 L-39 -8 -33 1 -43 3Z","#ffcf88",0);
    ctx.restore();
  }
  shape(ctx, "M45 95 L117 90 125 106 70 128 49 113Z", "#e63857");
  shape(ctx, "M55 114L70 122L113 106L88 110L96 111Z","#971b46",0);
  shape(ctx, "M49 105 L111 111 123 102 121 94Z", "#ff947a", 0);
  // Put the sleeve behind the cheek and carry its wrist into the foreground.
  let wrist;
  if (mood === "pose") {
    ctx.save();
    ctx.translate(165, 5);
    ctx.scale(-.95, .95);
    pivot(ctx,55,94,.04*Math.sin(t*4) - .12*Math.max(0,1-t*3)**2);
    bentSleeve(ctx,"#35436d","#21213e","#647fb0","#85e1fc");
    wrist = ctx.getTransform();
    ctx.restore();
  }
  ctx.save();
  ctx.translate(84, 68);
  if (mood === "pose") ctx.scale(.95,.95);
  ctx.rotate(mood === "pose" ? -.15 + Math.sin(t * 3) * .06 : hurt ? .13 : 0);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.translate(28, -24);
    ctx.rotate(hurt ? .65 : mood === "boost" ? .47 : .11 * Math.sin(t * 4 + side));
    shape(ctx, "M-18 -1 Q10 -33 29 -35 L17 17Z", dark, 3);
    shape(ctx,"M-11 -7L23 -31L7 -14L10 -20Z","#de5f77",0);
    shape(ctx, "M-9 -2 L22 -24 12 10Z", "#ff9b94", 0);
    ctx.restore();
  }
  shape(ctx, "M-45 0 Q-44 -37 -11 -37 L5 -46 1 -37 20 -41 16 -34 Q45 -29 45 0 L56 -3 49 9 57 13 Q24 40 0 40 Q-26 39 -56 13 L-48 9 -55 -3Z", coat, 3);
  shape(ctx,"M-39 -15Q-27 -34 -13 -33L-7 -37L-9 -28Q-24 -30 -39 -15Z","#fa807a",0);
  shape(ctx,"M37 -20L41 0L51 -1L43 7L49 12L33 17Q44 1 37 -20Z","#9e345e",0);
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
  if (mood === "pose") {
    ctx.save();
    ctx.setTransform(wrist);
    ctx.scale(-1,1);
    ctx.rotate(-.2 + .12*Math.sin(t*4));
    ctx.translate(2,-17);
    shape(ctx,"M-21 -12 H20 V13 H-21Z","#ffeac4");
    shape(ctx,"M-21 -12 L-1 5 20 -12Z","#fff8e4",1.5);
    oval(ctx,0,3,5,5,"#dc3f56");
    shape(ctx,"M-3 2L1 1L0 5Z","#ffdc91",0);
    shape(ctx,"M-10 21Q-17 18 -15 12L-11 6Q-6 1 -5 9H8Q17 10 13 16Q12 22 5 22Z",coat);
    shape(ctx,"M-10 12L-7 7L-6 12H10L1 14L9 16L-6 16Z","#ff9083",0);
    ctx.restore();
  }
}
