// Vinyl: rounded collectible heads. All geometry is in the portrait's
// 168 x 126 design space. Palettes run from key light to reflected light.
const orange = ["#ffdb68", "#ff9527", "#e34b1b", "#982551"];
const green = ["#f1ff97", "#9ada49", "#2f9f56", "#10535a"];
const leaf = ["#9afbb0", "#3bbe83", "#18766a", "#1f3562"];
const rose = ["#fff09f", "#ff8590", "#e13260", "#972050"];
const ruby = ["#ff9166", "#fa3a43", "#bc1646", "#631541"];
const peach = ["#fff3c8", "#ffbe8e", "#ed775f", "#ab4156"];
const cream = ["#fffef4", "#fff0ca", "#e8aa80", "#9f6272"];
const brass = ["#fffbb0", "#ffd338", "#ff9220", "#ac4636"];
const teal = ["#e2ffff", "#4cf3ed", "#2592d6", "#303c93"];
const slate = ["#6766a1", "#3b3865", "#211d43", "#10152f"];
const iris = ["#ffe2ff", "#ca8dff", "#754ddd", "#463490"];
const cocoa = ["#ffca73", "#c97c3b", "#91432f", "#5d2740"];
const dark = "#341c37";
const white = "#fffff8";
const pinkCheek = "#ff6982";
const bg = [
  ["#f8ffba", "#83e0af", "#3da5a2"],
  ["#fff6b8", "#ffb5a2", "#ee708c"],
  ["#fff4c4", "#82dddc", "#5187bf"],
  ["#fff1ff", "#dabaff", "#8d7ce2"],
  ["#eafff8", "#8ee3ff", "#737be1"],
  ["#fff8dd", "#ffda86", "#ff965e"],
];
const paths = new Map();
function path(d) {
  if (!paths.has(d)) paths.set(d, new Path2D(d));
  return paths.get(d);
}
function paint(c, color, d) {
  c.fillStyle = color;
  c.fill(path(d));
}
function oval(c, color, x, y, a, b, r = 0) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, a, b, r, 0, Math.PI * 2);
  c.fill();
}
function gradient(c, palette, x, y, r) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  palette.forEach((v, i) => g.addColorStop([0, 0.52, 0.86, 1][i], v));
  return g;
}
function ball(c, p, x, y, a, b, r = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(r);
  c.scale(a, b);
  oval(c, gradient(c, p, -0.31, -0.5, 1.65), 0, 0, 1, 1);
  c.restore();
}
function form(c, p, x, y, r, d) {
  paint(c, gradient(c, p, x, y, r), d);
}
function gloss(c, x, y, r, angle = -0.5) {
  oval(c, "#ffffff61", x, y, r, r * 0.41, angle);
  oval(c, "#ffffffb5", x - r * 0.36, y + 0.35 * r, r * 0.37, r * 0.22, angle);
}
function flare(c, x, y, r, color) {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  paint(c, color, "M0 -1Q.1 -.08 .84 0Q.1 .08 0 1Q-.1 .08 -.84 0Q-.1 -.08 0 -1");
  c.restore();
}

function leaves(c, i, lag) {
  c.save();
  c.translate(0, -29);
  c.rotate(lag);
  const old = i === 2;
  for (const s of [-1, 1, 0]) {
    c.save();
    c.translate(s * 11, 0);
    c.rotate(0.77 * s - 0.25);
    form(c, old ? leaf : green, -5, -19, 30, "M0 5C-21 -10 -10 -23 2 -28C10 -19 20 -2 0 5Z");
    paint(c, "#03695461", "M0 3Q-3 -8 2 -23Q1 -10 4 3Z");
    gloss(c, -6, -14, 4, -1.2);
    c.restore();
  }
  c.restore();
}

function ears(c, t, mode) {
  for (const s of [-1, 1]) {
    c.save();
    c.translate(s * 26, -16);
    c.scale(s, 1);
    const twitch = s > 0 && mode === "pose" ? Math.max(0, Math.sin(t * 7)) ** 5 : 0;
    c.rotate(mode === "wreck" ? 0.95 : mode === "boost" ? 0.52 : 0.05 * Math.sin(t * 4 + s) + twitch * 0.33);
    form(c, rose, 12, -30, 42, "M-13 -6Q-8 -22 14 -33Q23 -38 22 -26Q21 2 12 10Z");
    form(c, ruby, 16, -24, 31, "M-3 -11Q4 -21 16 -26Q17 -7 11 2Z");
    paint(c, "#ffab9c", "M1 -9L13 -20L11 0Z");
    c.restore();
  }
}

function curls(c, red, lag) {
  const p = red ? ruby : leaf;
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    c.translate(30, -18);
    c.rotate(-lag * s);
    ball(c, p, 5, 21, 20, 39, -0.18);
    ball(c, p, 7, 40, 22, 17, 0.4);
    if (!red) {
      ball(c, green, 12, 15, 12, 25, -0.25);
      ball(c, green, 12, 34, 11, 16, 0.47);
      ball(c, iris, 2, -7, 12, 12);
      gloss(c, 14, 2, 5, -1.08);
    } else {
      ball(c, ruby, 13, 9, 13, 26, -0.45);
      gloss(c, 17, 8, 7, 1.15);
    }
    c.restore();
  }
}

function goggles(c, drop) {
  c.save();
  c.translate(0, -23 + drop * 25);
  paint(c, slate[2], "M-42 -5Q0 -11 42 -5V5Q0 -1 -42 5Z");
  for (const s of [-1, 1]) {
    c.save();
    c.translate(s * 17, 0);
    c.rotate(s * 0.1);
    ball(c, slate, 0, 2, 17, 16);
    ball(c, iris, 0, 0, 16, 15);
    ball(c, slate, 0, 0, 13, 12);
    ball(c, teal, 0, -1, 11, 10);
    gloss(c, -4, -5, 6);
    oval(c, white, 3, -7, 1.6, 1.2);
    c.restore();
  }
  c.restore();
}

function robot(c, mode, t, lag) {
  c.save();
  c.translate(0, -29);
  c.rotate(mode === "wreck" ? 1.1 : lag);
  paint(c, slate[1], "M-3 0L-2 -18H2L3 0Z");
  ball(c, ruby, 0, -17, 9, 9);
  gloss(c, -3, -21, 3);
  c.restore();
  for (const s of [-1, 1]) {
    ball(c, slate, s * 47, 4, 9, 17);
    ball(c, brass, s * 49, 4, 8, 14);
    oval(c, mode === "wreck" ? ruby[1] : teal[1], s * 53, 4, 2, 6 + Math.sin(t * 5));
  }
  form(
    c,
    brass,
    -26,
    -29,
    99,
    "M-48 -7Q-48 -33 -24 -34Q0 -36 24 -34Q48 -33 48 -7V17Q48 42 23 43H-23Q-48 42 -48 17Z",
  );
  gloss(c, -28, -29, 10, -0.18);
  form(c, slate, -25, -19, 82, "M-40 1Q-40 -23 -19 -23H19Q40 -23 40 1V12Q40 34 19 34H-19Q-40 34 -40 12Z");
  paint(c, "#96d9ff21", "M-37 3Q-37 -20 -17 -20H1L-30 20Q-37 17 -37 3Z");
}

function expression(c, i, t, mode) {
  const robotFace = i === 4,
    old = i === 2,
    diva = i === 1;
  const pose = mode === "pose",
    dash = mode === "boost",
    hit = mode === "scrape",
    out = mode === "wreck";
  const blink = Math.max(0, 1 - Math.abs(((t + 0.38 * i) % 3.1) - 2.88) * 11);
  const wink = pose && t % 2.6 > 0.33 && t % 2.6 < 1.03;
  const paintColor = robotFace ? (out ? "#ff636a" : hit ? "#ffe06c" : "#5effed") : dark;
  for (const side of [-1, 1]) {
    if (old && side < 0) continue;
    c.save();
    c.translate(side * (i === 5 ? 21 : 17), 6);
    if (!robotFace && !old) {
      oval(c, "#ef475f64", 3 * side, 10, 7, 3.8);
      if (i === 0 || i === 3) for (let j = 0; j < 3; j++) oval(c, "#a03235a6", j * 3, 11 - (j % 2) * 2, 0.77, 0.77);
    }
    if (out) {
      paint(c, paintColor, "M-9 -5L-5 -9L0 -4L5 -9L9 -5L4 0L9 5L5 9L0 4L-5 9L-9 5L-4 0Z");
    } else if (wink && (side < 0 || robotFace || diva)) {
      paint(c, paintColor, "M-9 3Q0 -12 9 3Q10 7 6 6Q0 -1 -6 6Q-10 7 -9 3Z");
    } else {
      c.save();
      c.scale(1, (1 - 0.9 * blink) * (dash ? 0.72 : old ? 0.8 : 1));
      if (robotFace) {
        c.rotate(dash ? -0.5 * side : 0);
        oval(c, paintColor, 0, 0, dash ? 10 : 5.7, dash ? 5 : 10);
      } else {
        const look = dash ? 2 : 1.55 * Math.sin(t * 2.7 + i) - side * 0.68;
        const tint = diva || i === 0 ? leaf : i === 3 ? iris : teal;
        ball(c, cream, 0, 0, hit ? 11 : 9, hit ? 12 : 10);
        if (diva || i === 3) {
          c.save();
          c.scale(side, 1);
          paint(c, dark, "M-9 0Q-5 -14 7 -10L13 -12L9 -5L13 -6L8 0Q1 -12 -9 0Z");
          c.restore();
        }
        c.translate(look, 0);
        c.scale(hit ? 0.5 : 1, hit ? 0.55 : 1);
        oval(c, "#211733", 0, 0, 7.6, 9.3);
        oval(c, tint[1], 0, 2, 6.1, 6.5);
        oval(c, "#211733", 0, -1, 5.6, 7.3);
        oval(c, white, -2.5, -4, 2.7, 2.8);
        oval(c, white, 3, 0.8, 1.2, 1.2);
      }
      c.restore();
    }
    if (!robotFace && i !== 3) {
      c.translate(0, hit ? -17 : -14);
      c.rotate(side * (dash ? -0.52 : old ? -0.3 : i === 0 ? -0.2 : 0.05));
      if (old) ball(c, cream, 0, -1, 13, 5);
      else
        paint(c, i === 5 ? cream[1] : diva ? ruby[3] : "#692a30", "M-8 1Q0 -6 8 0Q10 4 6 3Q0 1 -6 4Q-10 4 -8 1Z");
    }
    c.restore();
  }
  if (i === 5) ball(c, slate, 0, 13, 6, 4.6);
  c.save();
  c.translate(0, i === 3 ? 25 : 22);
  if (robotFace && hit) {
    oval(c, paintColor, 0, 0, 5, 6);
    oval(c, slate[2], 0, 0, 2.4, 3.8);
  } else if (hit || (pose && diva && Math.sin(t * 6) > 0.2)) {
    ball(c, slate, 0, 0, 5, 6);
    oval(c, pinkCheek, 0, 3, 3, 2);
  } else if (out || dash) {
    paint(c, paintColor, out ? "M-9 3Q0 -9 9 3L8 6Q0 0 -8 6Z" : "M-7 0L8 -3Q9 3 -6 3Z");
  } else if (pose || i === 0 || robotFace) {
    c.scale(1, pose ? 0.87 + 0.19 * Math.sin(t * 6) : 0.68);
    paint(c, paintColor, "M-11 -3Q0 0 11 -3Q8 9 0 9Q-8 9 -11 -3Z");
    if (!robotFace) {
      paint(c, white, "M-9 -2Q0 1 9 -2L7 1Q0 4 -7 1Z");
      oval(c, pinkCheek, 0, 6, 4.6, 2.2);
    }
  } else paint(c, diva ? ruby[2] : paintColor, "M-8 -2Q0 3 8 -2Q1 8 -8 -2Z");
  c.restore();
}

function sculpt(c, i, t, mode, yaw, lag) {
  // Nova's scarf and Sable's courier pin read as parts of the miniature.
  if (i === 0 || i === 5) {
    c.save();
    c.translate(0, i === 5 ? 37 : 35);
    c.rotate(lag * 0.5);
    form(c, ruby, -31, -2, 34, "M-15 -3Q-23 -17 -45 -11L-40 -5L-49 -1Q-32 -2 -17 7Z");
    ball(c, ruby, 0, 3, 26, 10);
    ball(c, ruby, -2, 0, 24, 9, 0.12);
    gloss(c, -17, 2, 5, 0.25);
    if (i === 5) {
      c.translate(17, 7);
      c.rotate(-0.25);
      form(c, brass, -4, -4, 17, "M-8 -5H8V5H-8Z");
      paint(c, cream[0], "M-8 -5L0 1L8 -5Z");
      ball(c, ruby, 0, 0, 2, 2);
    }
    c.restore();
  }
  const chin = "M-42 -2C-43 -28 -25 -37 0 -37Q44 -37 42 0C41 18 21 42 0 42C-18 42 -41 22 -42 -2Z";
  const diva = i === 1,
    old = i === 2,
    violet = i === 3;
  if (diva || violet) curls(c, diva, lag);
  if (i === 5) ears(c, t, mode);
  if (i === 0 || old || violet) leaves(c, i, lag);
  if (i === 4) robot(c, mode, t, lag);
  else if (i === 5) {
    form(
      c,
      rose,
      -12,
      -23,
      76,
      "M-45 0Q-43 -30 -13 -32L0 -41L-1 -34L13 -40L9 -32Q40 -33 45 0L54 8L46 13L52 17Q30 42 0 42Q-28 42 -52 17L-46 12L-54 8Z",
    );
    form(c, cream, -16, 15, 62, "M-47 15Q-27 4 0 16Q27 4 47 15Q31 40 0 40Q-31 40 -47 15Z");
    gloss(c, -21, -22, 7);
  } else {
    form(c, old ? cocoa : diva || violet ? peach : orange, -14, -21, 72, chin);
    if (!diva) gloss(c, -22, -25, 8);
    if (old) {
      form(
        c,
        cream,
        -10,
        14,
        47,
        "M-39 9Q-25 23 0 22Q27 23 39 9Q39 27 30 31L31 36L24 35Q21 44 14 43Q0 54 -14 43Q-23 42 -25 36L-32 37L-30 30Q-39 26 -39 9Z",
      );
      paint(c, "#a9635266", "M-19 31Q-8 39 0 37L-6 39L-2 44Q-13 41 -19 31Z");
    }
  }
  c.save();
  if (old) c.clip(path(chin));
  c.translate(yaw * 8, 0);
  c.scale(1 - Math.abs(yaw) * 0.09, 1);
  if (i === 0) {
    oval(c, "#da4d245c", -8, -19, 8, 1.3, -0.13);
    oval(c, "#da4d245c", -3, -15, 4, 1, -0.13);
  }
  expression(c, i, t, mode);
  if (old) {
    paint(c, slate[2], "M-55 -13L-17 1L36 -27L40 -23L-17 7L-55 -7Z");
    ball(c, slate, -17, 5, 14, 13);
    gloss(c, -21, 0, 6);
    for (const s of [-1, 1]) {
      c.save();
      c.scale(s, 1);
      c.translate(0, 17 + (mode === "pose" ? Math.sin(t * 7) : 0));
      form(c, cream, 12, -4, 26, "M-1 0Q4 -8 19 -3Q30 0 35 -7Q32 6 22 8Q5 10 -1 0Z");
      c.restore();
    }
  }
  c.restore();

  if (diva) {
    for (const s of [-1, 1]) {
      c.save();
      c.translate(39 * s, 10);
      c.rotate(lag * 2);
      ball(c, brass, 0, 1, 4, 5);
      form(c, brass, -2, 7, 17, "M0 2L7 12L0 23L-7 12Z");
      ball(c, teal, 0, 12, 4, 6);
      c.restore();
    }
    c.save();
    c.translate(yaw * 3, 0);
    c.rotate(0.4 * lag);
    ball(c, ruby, 22, -23, 14, 26, -0.77);
    form(c, ruby, -22, -39, 58, "M13 -32C4 -59 -38 -48 -45 -23Q-50 0 -36 9Q-32 -5 -17 -11Q11 -15 13 -32Z");
    paint(c, "#fe7957", "M-40 -9Q-42 -41 -4 -42Q-22 -35 -26 -28L-20 -30Q-33 -23 -40 -9Z");
    gloss(c, -24, -35, 7);
    c.restore();
  }
  if (violet) {
    const p = t % 2.6;
    const drop =
      mode === "boost" ? 1 : mode === "pose" ? Math.max(0, Math.min(1, (p - 0.55) * 6, (1.6 - p) * 6)) : 0;
    goggles(c, drop * drop * (3 - 2 * drop));
  }
}

export function vinyl(c, i, t, mode) {
  const pose = mode === "pose",
    dash = mode === "boost",
    out = mode === "wreck",
    hit = mode === "scrape";
  const [a, b, d] = bg[i];
  const backdrop = c.createLinearGradient(0, 0, 0, 126);
  backdrop.addColorStop(0, out ? "#ff8b89" : b);
  backdrop.addColorStop(0.79, out ? "#ffbf90" : a);
  backdrop.addColorStop(1, out ? "#e85575" : d);
  c.fillStyle = backdrop;
  c.fillRect(0, 0, 168, 126);
  const phase = t * (pose ? 4.8 : 2.4) + i;
  const bob = out ? 4 + Math.sin(phase) : (pose ? 4 : 1.75) * Math.sin(phase);
  for (let n = 0; n < 6; n++) {
    const x = ((n * 43 + t * 5) % 200) - 16;
    oval(c, "#ffffff38", x, 22 + 26 * (n % 3) + 4 * Math.cos(phase + n), 6 + n, 6 + n);
  }
  const shade = c.createRadialGradient(84, 113, 0, 84, 113, 50);
  shade.addColorStop(0, "#32155f77");
  shade.addColorStop(1, "#32155f00");
  c.save();
  c.translate(0, 113);
  c.scale(1, 0.17);
  c.translate(0, -113);
  oval(c, shade, 84, 113, 53 + bob, 55);
  c.restore();
  if (dash)
    for (let j = 0; j < 12; j++) {
      c.fillStyle = "#ffffffaa";
      c.fillRect(168 - ((t * 340 + j * 37) % 201), j * 10 + 4, 18 + j * 2, 2);
    }
  const yaw = dash ? 0.86 : out ? -0.4 : hit ? -0.6 : (pose ? 0.86 : 0.33) * Math.sin(phase * 0.75);
  const lag = dash ? -0.4 : 0.13 * Math.sin(phase - 0.9);
  c.save();
  c.translate(84 + (hit ? Math.cos(t * 49) * 3 * Math.exp(-t * 3) : yaw * 3), 62 + bob);
  c.scale(0.97, 0.97);
  c.rotate(out ? 0.32 : dash ? 0.17 : hit ? -0.15 : yaw * -0.19);
  sculpt(c, i, t, mode, yaw, lag);
  c.restore();
  if (pose || out || hit)
    for (let n = 0; n < 4; n++) {
      const x = n % 2 ? 147 : 21;
      const y = n < 2 ? 32 : 87;
      flare(
        c,
        x + 3 * Math.sin(t * 2 + n),
        y + 5 * Math.sin(t * 3 + n),
        7 + 3 * Math.sin(t * 5 + n),
        out ? "#ffdf3d" : "#fff",
      );
    }
}
