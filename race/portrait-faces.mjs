// Painted eye and mouth regions in source pixels (one 591 x 443 panel).
// Each pilot may blink independently of the dialogue. Moss has only one
// visible eye. The bottom row is Ember, Pip and Sable in atlas order.
const regions = {
  idle: [
    [
      [228, 203, 65, 41],
      [355, 188, 61, 44],
      [304, 276, 60, 37],
    ],
    [
      [267, 209, 59, 46],
      [380, 202, 56, 46],
      [339, 287, 47, 29],
    ],
    [
      [385, 167, 61, 39],
      [316, 291, 58, 30],
    ],
    [
      [234, 211, 59, 40],
      [365, 187, 66, 42],
      [316, 289, 51, 33],
    ],
    [
      [257, 201, 49, 44],
      [387, 202, 50, 44],
      [324, 249, 59, 26],
    ],
    [
      [230, 201, 71, 41],
      [396, 192, 74, 45],
      [317, 302, 51, 32],
    ],
  ],
  pose: [
    [
      [200, 214, 44, 49],
      [313, 162, 63, 53],
      [282, 255, 90, 65],
    ],
    [
      [312, 193, 63, 55],
      [422, 174, 42, 49],
      [387, 272, 55, 49],
    ],
    [
      [347, 150, 56, 38],
      [291, 277, 64, 43],
    ],
    [
      [204, 202, 44, 35],
      [301, 147, 61, 35],
      [270, 259, 62, 54],
    ],
    [
      [297, 175, 59, 46],
      [425, 210, 56, 45],
      [357, 244, 56, 34],
    ],
    [
      [206, 200, 50, 51],
      [335, 155, 71, 55],
      [291, 282, 82, 57],
    ],
  ],
  uneasy: [
    [
      [227, 207, 67, 40],
      [353, 186, 63, 42],
      [299, 287, 40, 25],
    ],
    [
      [266, 213, 64, 40],
      [390, 204, 53, 42],
      [338, 293, 39, 26],
    ],
    [
      [389, 174, 59, 33],
      [314, 288, 51, 26],
    ],
    [
      [233, 218, 58, 37],
      [361, 186, 63, 41],
      [316, 289, 39, 26],
    ],
    [
      [263, 209, 48, 47],
      [396, 209, 48, 47],
      [325, 260, 55, 23],
    ],
    [
      [236, 201, 72, 49],
      [394, 198, 70, 50],
      [317, 305, 41, 26],
    ],
  ],
  dread: [
    [
      [228, 197, 67, 53],
      [359, 182, 58, 51],
      [313, 284, 39, 24],
    ],
    [
      [267, 200, 65, 52],
      [397, 196, 51, 50],
      [348, 287, 40, 25],
    ],
    [
      [392, 169, 58, 46],
      [318, 283, 50, 28],
    ],
    [
      [235, 202, 65, 45],
      [372, 181, 64, 47],
      [328, 290, 43, 27],
    ],
    [
      [261, 194, 61, 52],
      [390, 194, 61, 52],
      [326, 255, 60, 29],
    ],
    [
      [234, 194, 76, 51],
      [395, 192, 70, 52],
      [327, 301, 43, 27],
    ],
  ],
};

export const hasFace = (mode) => Object.hasOwn(regions, mode);
const patches = new WeakMap();

// Feather the perimeter once, then reuse the small transparent cels.
// Only the features change. Hair, jawline and backdrop stay registered.
function patch(sheet, cell, rect) {
  if (!patches.has(sheet)) patches.set(sheet, new Map());
  const cache = patches.get(sheet);
  if (!cache.has(rect)) {
    const [x, y, w, h] = rect;
    const canvas = document.createElement("canvas");
    canvas.width = 2 * w;
    canvas.height = 2 * h;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(
      sheet,
      ((cell % 3) * sheet.width) / 3 + x - w,
      (Math.floor(cell / 3) * sheet.height) / 2 + y - h,
      w * 2,
      h * 2,
      0,
      0,
      w * 2,
      h * 2,
    );
    ctx.scale(w, h);
    const mask = ctx.createRadialGradient(1, 1, 0.8, 1, 1, 1);
    mask.addColorStop(0, "black");
    mask.addColorStop(1, "transparent");
    ctx.globalCompositeOperation = "destination-in";
    ctx.fillStyle = mask;
    ctx.fillRect(0, 0, 2, 2);
    cache.set(rect, canvas);
  }
  return cache.get(rect);
}

// A comic line has no audio track. Use the actual words and punctuation
// to leave natural spaces between short runs of mouth movement.
export function speechCues(text, start = 0) {
  const beats = [];
  let at = start;
  for (const word of text.match(/\S+/g) ?? []) {
    const count = Math.max(1, Math.ceil(word.replace(/[^a-z0-9]/gi, "").length / 4));
    for (let j = 0; j < count; j++) {
      const length = 0.125 + ((word.charCodeAt(0) + j) % 4) * 0.026;
      beats.push([at, at + length * 0.7]);
      at += length;
    }
    at += /[.!?…]$/.test(word) ? 0.26 : /[,—]$/.test(word) ? 0.16 : 0.03;
  }
  return { start, end: at, beats };
}

export function paintFace(ctx, sheet, cell, mode, time, speech) {
  const parts = regions[mode][cell];
  // Cut on a frame boundary. Crossfading two ink outlines produces double eyes.
  const phase = (time + cell * 0.39) % (3.27 + cell * 0.14);
  const blink = Math.abs(phase - 1.42) < 0.07 || (cell % 2 && Math.abs(phase - 1.7) < 0.052);
  const wink = mode === "pose" && (cell === 0 || cell === 5) && time > 0.35 && time < 0.64;
  const talk = speech
    ? speech.beats.some(([a, b]) => time >= a && time < b)
    : mode === "pose" && (time % 3.4 < 1.38 || cell === 3) && Math.sin(time * 18 + cell) > 0.24;
  // In the celebratory portraits the base painting is already speaking.
  const mouth = mode === "pose" && speech ? !talk : talk;
  if (!blink && !wink && !mouth) return;
  ctx.save();
  ctx.scale(168 / (sheet.width / 3 - 6), 126 / (sheet.height / 2 - 6));
  ctx.translate(-3, -3);
  parts.forEach((rect, i) => {
    const show = i === parts.length - 1 ? mouth : blink || (wink && i === 0);
    if (!show) return;
    ctx.drawImage(patch(sheet, cell, rect), rect[0] - rect[2], rect[1] - rect[3]);
  });
  ctx.restore();
}
