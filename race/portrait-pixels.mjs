// A 64 x 48 sprite stage. Rasterise on integer rows so no antialiasing
// enters the palette, even when the preview is much larger than the HUD.
const ink = "#19132f",
  white = "#fff6cf",
  red = "#ee394e",
  wine = "#932144";
const gold = "#ffc33c",
  mint = "#6efbdb",
  sky = "#6be9ff",
  pink = "#ff86a9";
const sets = [
  ["#f78a27", "#ce4223", "#ffbf42", "#467341", "#274239", "#b6e451"],
  ["#ffad78", "#dc6359", "#ffe49a", "#ac1e43", "#5c2140", gold],
  ["#c27037", "#914431", "#eea449", "#376073", "#1d394e", "#94dccc"],
  ["#ffab60", "#db5945", "#ffda86", "#7150b6", "#442b73", "#d2abff"],
  [gold, "#d67225", "#fff597", "#52577b", "#333454", sky],
  ["#eb486a", "#a02957", "#ff8782", "#3b4e89", "#21315c", "#81ccff"],
];
const skies = [
  ["#263769", "#c54d86", "#ffc062"],
  ["#4c195e", "#ed4268", "#ffb65f"],
  ["#192750", "#227997", "#7cdec5"],
  ["#44267a", "#b265dc", "#ffabd7"],
  ["#202e7c", "#316bdd", "#7df8fa"],
  ["#652464", "#ed596c", "#ffdb69"],
];

function raster(c) {
  function box(col, x, y, w, h) {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  }
  function oval(col, x, y, rx, ry) {
    for (let d = -ry; d <= ry; d++) {
      const w = Math.round(rx * Math.sqrt(1 - (d / (ry + 0.35)) ** 2));
      box(col, x - w, y + d, 2 * w + 1, 1);
    }
  }
  function poly(col, ...p) {
    const rows = p.filter((_, i) => i % 2);
    const bottom = Math.max(...rows);
    for (let y = Math.min(...rows); y < bottom; y++) {
      const xs = [];
      for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
        const a = p[i + 1],
          b = p[j + 1];
        if (a <= y === b <= y) continue;
        xs.push(Math.round(p[i] + ((y + 0.5 - a) * (p[j] - p[i])) / (b - a)));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i < xs.length; i += 2) box(col, xs[i], y, xs[i + 1] - xs[i], 1);
    }
  }
  function star(col, x, y, r) {
    box(col, x - r, y, r * 2 + 1, 1);
    box(col, x, y - r, 1, 2 * r + 1);
    if (r > 2) box(col, x - 1, y - 1, 3, 3);
    box(white, x, y, 1, 1);
  }
  return { box, oval, poly, star };
}

function skyline(draw, i, t, mode) {
  const { box, oval, poly, star } = draw;
  const [a, b, d] =
    mode === "wreck"
      ? ["#511537", "#ca3242", "#ff952d"]
      : mode === "boost"
        ? ["#171653", "#325bec", sky]
        : skies[i];
  box(a, 0, 0, 64, 48);
  box(b, 0, 16, 64, 32);
  for (let y = 9; y < 16; y++) for (let x = y % 2; x < 64; x += 2) if (y >= 13 || x % 4 < 2) box(b, x, y, 1, 1);
  oval(d, 49, 22, 10, 10);
  for (const y of [22, 25, 28]) box(b, 36, y, 28, 1);
  for (let k = 0; k < 8; k++) {
    const x = (k * 13 + 2) % 64,
      y = (k * 7 + 3) % 14;
    if ((k + Math.floor(t * 2)) % 6 === 0) star(white, x, y, 1);
    else box(d, x, y, 1, 1);
  }
  const pace = mode === "boost" ? 42 : 4;
  for (let k = 0; k < 18; k++) {
    const x = ((k * 4 + Math.floor(t * pace)) % 72) - 4,
      y = 19 + ((k * 7) % 11);
    box(a, x, y, 4, 16);
    box(a, x + 1, y - 2, 1, 2);
    box(ink, x + 3, y, 1, 14);
    for (let row = y + 2; row < 32; row += 3) box(row % 2 ? d : b, x + 1, row, 1, 1);
  }
  box(ink, 0, 33, 64, 15);
  box(d, 0, 33, 64, 1);
  for (let x = -32; x < 100; x += 10) poly(b, 32, 33, x, 48, x + 2, 48);
  for (let n = 0; n < 4; n++) box(a, 0, 34 + Math.floor(((n + t * 1.6) % 4) ** 2), 64, 1);
  if (mode === "boost")
    for (let k = 0; k < 12; k++)
      box(k % 2 ? mint : white, ((k * 9 + Math.floor(t * 120)) % 82) - 18, 3 + k * 4, 8 + k, 1);
}

function sprite(c, draw, i, t, mode) {
  const { box, oval, poly, star } = draw;
  const [skin, shade, lit, suit, seam, trim] = sets[i];
  const pose = mode === "pose",
    dash = mode === "boost",
    hit = mode === "scrape",
    out = mode === "wreck";
  const cycle = Math.floor(t * 10),
    wave = Math.round(Math.sin(t * 5));
  const blink = (cycle + i * 5) % 32 === 31;
  const bounce = out ? 3 : hit ? -1 : pose ? Math.round(Math.sin(t * 5 + i) * 1.6) : cycle % 24 < 11 ? 0 : 1;
  const visor = i === 3 && (dash || (pose && cycle % 24 >= 11 && cycle % 24 < 18));
  const side = dash ? 3 : hit ? -2 : pose ? wave : 0;
  const look = dash ? 1 : Math.round(Math.sin(t * 2 + i));
  // Collar, racing stripes and neck.
  c.save();
  c.translate(32, 0);
  poly(ink, -23, 48, -19, 42, -8, 37, 8, 37, 19, 42, 23, 48);
  poly(suit, -21, 48, -17, 42, -7, 38, 7, 38, 17, 42, 21, 48);
  poly(seam, -11, 39, 0, 44, 12, 39, 10, 48, -10, 48);
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    poly(trim, 10, 41, 14, 42, 18, 48, 14, 48);
    c.restore();
  }
  box(white, -1, 42, 2, 6);
  if (i === 1) {
    poly(wine, -7, 37, 8, 37, 6, 42, 0, 48, -7, 42);
    box(gold, -3, 43, 7, 1);
    box(mint, -1, 44, 3, 3);
  }
  if (i === 0 || i === 5) {
    const flap = wave * (dash ? 3 : 1);
    poly(ink, -5, 40, -30, 33 + flap, -26, 39 + flap, -32, 41 + flap, -8, 45);
    poly(red, -7, 40, -27, 35 + flap, -24, 39 + flap, -28, 41 + flap, -7, 44);
    poly(wine, -12, 39, 11, 38, 9, 44, -2, 48, -13, 43);
    poly(red, -12, 39, 9, 39, -2, 45, -11, 43);
    box(pink, -10, 41, 6, 1);
  }

  c.translate(side, bounce);
  if (i === 3 || i === 1) {
    const a = i === 3 ? "#284356" : "#70183e",
      b = i === 3 ? "#3f915a" : "#d52348";
    for (const s of [-1, 1]) {
      c.save();
      c.scale(s, 1);
      const fly = dash ? -4 * s : wave * s;
      oval(ink, 12, 20, 9, 14);
      poly(ink, 6, 17, 21, 20, 20 + fly, 32, 26 + fly, 39, 13, 42, 5, 36);
      oval(a, 12, 20, 8, 13);
      poly(a, 8, 18, 20, 21, 19 + fly, 32, 24 + fly, 39, 12, 40, 7, 33);
      poly(b, 15, 12, 20, 18, 17 + fly, 34, 22 + fly, 39, 16, 37, 12, 26);
      box(i === 1 ? "#ff6746" : "#89cb58", 17, 15, 2, 6);
      c.restore();
    }
  }
  if (i === 4) {
    const x = out ? 10 : wave * 2;
    poly(ink, -2, 12, x - 1, 4, x + 2, 4, 2, 12);
    oval(ink, x, 4, 3, 3);
    oval(out ? "#968990" : red, x, 4, 2, 2);
    box(white, x - 1, 3, 2, 1);
    box(ink, -23, 17, 46, 15);
    box(seam, -22, 19, 44, 11);
    box(trim, -22, 21, 44, 3);
    box(ink, -17, 9, 34, 33);
    box(ink, -20, 12, 40, 27);
    box(ink, -19, 10, 38, 31);
    box(skin, -18, 12, 36, 26);
    box(skin, -16, 11, 32, 29);
    box(shade, -16, 37, 32, 3);
    box(lit, -16, 12, 21, 1);
    box(ink, -16, 17, 32, 18);
    box(ink, -14, 15, 28, 22);
    poly("#293957", -14, 17, 3, 17, -14, 31);
  } else if (i === 5) {
    for (const s of [-1, 1]) {
      c.save();
      c.scale(s, 1);
      const ear = out || dash ? 9 : pose && s === 1 && cycle % 12 < 3 ? 4 : 0;
      poly(ink, 3, 14, 22 + ear, 2 + ear, 18, 26);
      poly(skin, 5, 15, 20 + ear, 5 + ear, 17, 24);
      poly("#7c2153", 9, 15, 18 + ear, 8 + ear, 16, 22);
      c.restore();
    }
    for (const [color, p] of [
      [ink, 2],
      [skin, 0],
    ]) {
      oval(color, 0, 24, 17 + p, 14 + p);
      poly(
        color,
        -23 - p,
        25 - p,
        -15,
        26,
        -9,
        16,
        0,
        8 - p,
        3,
        14,
        9,
        10 - p,
        10,
        17,
        16,
        25,
        24 + p,
        23 - p,
        19 + p,
        30,
        23 + p,
        31,
        -1,
        42 + p,
        -23 - p,
        31,
        -18 - p,
        30,
      );
    }
    poly(white, -20, 29, -12, 28, 0, 32, 12, 27, 21, 27, 17, 31, 20, 31, 0, 41, -20, 31, -16, 31);
    poly(lit, -13, 15, -5, 11, 1, 11, -7, 15);
  } else {
    if (i === 0 || i === 2 || i === 3) {
      const leaf = i === 2 ? "#458477" : "#67b736",
        hi = i === 2 ? "#8bcc95" : "#c3ee56";
      c.save();
      c.translate(dash ? -4 : wave, 0);
      poly(ink, -11, 17, -21, 6, -11, 8, -14, 2, -3, 6, 0, 0, 6, 9, 14, 3, 11, 17);
      poly(leaf, -10, 16, -16, 9, -7, 11, -10, 5, -2, 9, 0, 4, 5, 12, 11, 7, 9, 16);
      poly(hi, -7, 7, -4, 8, 0, 13);
      box(hi, 0, 6, 1, 4);
      c.restore();
    }
    const w = i === 2 ? 18 : 15;
    for (const [col, p] of [
      [ink, 2],
      [shade, 0],
    ]) {
      oval(col, 0, 22, w + p, 11 + p);
      poly(col, -w - p, 22, w + p + 1, 22, w - 3 + p, 33, 4, 41 + p, -4, 41 + p, 3 - w - p, 33);
    }
    oval(skin, 0, 22, w - 1, 10);
    poly(skin, 1 - w, 23, w - 2, 21, w - 5, 33, 3, 39, -5, 38, 4 - w, 31);
    poly(lit, 2 - w, 21, 6 - w, 15, 0, 13, 4 - w, 18);
    box(lit, 3 - w, 21, 2, 5);
    if (i === 0) {
      box(shade, -4, 13, 6, 1);
      box(shade, -3, 15, 3, 1);
      box(shade, -10, 30, 2, 1);
      box(shade, 9, 30, 2, 1);
    }
    if (i === 1) {
      oval(ink, 0, 14, 18, 10);
      oval("#db2546", 0, 14, 17, 9);
      poly(skin, -8, 26, 10, 11, 15, 19, 14, 30);
      poly(ink, -20, 32, -18, 12, -10, 6, 11, 8, 6, 17, -8, 25);
      poly("#e62a45", -18, 29, -16, 13, -8, 7, 10, 8, 4, 16, -8, 23);
      poly("#ff6b45", -16, 22, -13, 12, -5, 8, 8, 9, -7, 13);
      box("#ffce78", -11, 12, 4, 1);
      poly(ink, 4, 24, 12, 21, 15, 19, 14, 24, 8, 25);
      poly(gold, 16, 25, 20, 31, 16, 37, 13, 31);
      box(mint, 15, 30, 3, 3);
    }
    if (i === 2) {
      poly(ink, -18, 14, -4, 21, 14, 10, 15, 13, -4, 24, -18, 17);
      oval(ink, -7, 23, 7, 6);
      box("#535070", -11, 21, 5, 1);
      poly(white, -17, 26, -9, 32, 0, 32, 12, 31, 17, 26, 14, 37, 3, 44, -5, 41, -5, 43, -14, 36);
      poly("#ddb995", -11, 34, 0, 38, 6, 36, 3, 42);
    }
    if (i === 3) {
      const g = visor ? 24 : 12;
      box(ink, -17, g - 1, 34, 3);
      for (const x of [-7, 7]) {
        oval(ink, x, g, 6, 5);
        oval("#238db1", x, g, 5, 4);
        oval(sky, x - 1, g - 1, 3, 2);
        box(white, x - 3, g - 2, 3, 1);
      }
    }
  }

  const robot = i === 4,
    color = robot ? (out ? red : hit ? gold : mint) : ink;
  if (!visor)
    for (const s of [-1, 1]) {
      if ((i === 2 || i === 1) && s === -1) continue;
      const x = s * (i === 5 ? 9 : 7),
        y = robot ? 24 : i === 5 ? 23 : 24;
      if (out) {
        for (let j = -3; j <= 3; j++) {
          box(color, x + j, y + j, 2, 2);
          box(color, x - j, y + j, 2, 2);
        }
      } else if (blink || (pose && (robot || (s === -1 && cycle % 22 < 6) || (i === 1 && wave > 0)))) {
        box(color, x - 4, y, 3, 2);
        box(color, x - 2, y - 2, 5, 2);
        box(color, x + 2, y, 3, 2);
      } else if (robot) {
        if (dash) poly(color, x - 4, y - s * 2, x + 4, y + s * 2, x + 4, y + s * 2 + 3, x - 4, y - s * 2 + 3);
        else oval(color, x, y, hit ? 3 : 2, 4);
      } else {
        const h = hit ? 5 : dash || i === 2 ? 2 : 4;
        oval(ink, x, y, 5, h + 1);
        oval(white, x, y, 4, h);
        if (hit) box(ink, x - 1, y - 1, 2, 2);
        else {
          const px = x + look;
          oval(ink, px, y, 2, h);
          box(i === 3 ? "#b582ff" : i === 5 ? sky : "#39c497", px - 1, y + h - 2, 3, 2);
          box("#fff", px - 1, y - h + 1, 2, 2);
          if (i === 1 || i === 3) box(ink, x + s * 5 - 1, y - h, 3, 1);
        }
      }
      if (!robot && !out && !hit) {
        const a = i === 2 ? white : ink;
        if (dash || i === 0 || i === 2)
          poly(a, x - s * 4, y - 4, x + s * 5, y - 8, x + s * 5, y - 6, x - s * 4, y - 2);
        else if (i !== 3) box(i === 5 ? white : ink, x - 3, y - 7, 6, 2);
      }
    }
  const m = robot ? 33 : i === 5 ? 35 : 34;
  if (i === 5) poly(ink, -3, 30, 3, 30, 0, 34);
  if (hit || (i === 1 && pose && wave > 0)) oval(color, 0, m - 1, 2, 3);
  else if (out || dash) {
    box(color, -4, m, 9, 2);
    if (out) {
      box(color, -5, m + 1, 2, 2);
      box(color, 4, m + 1, 2, 2);
    }
  } else if (robot || (pose && wave >= 0) || i === 0) {
    poly(color, -5, m - 2, 5, m - 2, 3, m + 2, 0, m + 3, -3, m + 2);
    if (!robot) {
      box(white, -4, m - 2, 8, 1);
      box(pink, -2, m + 1, 4, 1);
    }
  } else {
    box(i === 1 ? wine : color, -3, m, 6, 2);
    box(color, 3, m - 1, 2, 2);
  }
  if (i === 2) {
    const y = 30 + (pose ? wave : 0);
    poly("#d3ad87", -19, y, 19, y, 10, y + 6, 0, y + 3, -10, y + 6);
    poly(
      white,
      -19,
      y,
      -10,
      y + 1,
      -5,
      y - 2,
      6,
      y - 2,
      11,
      y + 1,
      19,
      y,
      11,
      y + 4,
      4,
      y + 3,
      0,
      y + 1,
      -5,
      y + 4,
      -13,
      y + 4,
    );
  }
  c.restore();
  if (pose) {
    star(white, 8, 9 + wave, cycle % 4);
    star(gold, 55, 17 - wave, 3 - (cycle % 4));
    if (i === 1) {
      const y = 25 - (cycle % 16);
      box(gold, 54, y, 2, 7);
      box(gold, 56, y, 3, 2);
      oval(gold, 53, y + 7, 2, 1);
    }
  }
  if (out || hit)
    for (let j = 0; j < 5; j++)
      star(j % 2 ? gold : white, j % 2 ? 6 : 56, 6 + ((j * 19 + cycle * 2) % 36), (cycle + j) % 3);
}

let buffer;
export function pixels(ctx, index, time, mode) {
  if (!buffer) {
    buffer = document.createElement("canvas");
    buffer.width = 64;
    buffer.height = 48;
  }
  const c = buffer.getContext("2d");
  const t = Math.floor(time * 10) / 10;
  const draw = raster(c);
  skyline(draw, index, t, mode);
  draw.box("#100f3863", 0, 0, 64, 48);
  sprite(c, draw, index, t, mode);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(buffer, 0, 0, 168, 126);
}
