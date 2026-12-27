import { hasFace, paintFace } from "./portrait-faces.mjs";
// Atlas order follows the art sheet rather than the game's pilot IDs.
const cells = [0, 3, 2, 1, 4, 5];
const sheets = new Map();
export async function loadCels(urls) {
  await Promise.all(
    Object.entries(urls).map(async ([state, url]) => {
      const image = new Image();
      image.src = url;
      await image.decode();
      sheets.set(state, image);
    }),
  );
}

// Request only the states that actually appear, including optional face
// layers for moving portraits. One decode per sheet, even across canvases.
const pending = new Map();
const failed = new Set();
const waiting = new Map();
function request(name) {
  if (sheets.has(name) || pending.has(name) || failed.has(name)) return;
  const url = new URL("../images/pilots-" + name + ".webp", import.meta.url);
  pending.set(
    name,
    loadCels({ [name]: url })
      .catch(() => failed.add(name))
      .finally(() => {
        pending.delete(name);
        for (const [canvas, job] of waiting) {
          if (job.mode !== name) continue;
          waiting.delete(canvas);
          job.repaint();
        }
      }),
  );
}

export function loadRacePortraits() {
  for (const name of ["boost", "scrape", "wreck", "uneasy"]) request(name);
}

export function forgetPortrait(canvas) {
  waiting.delete(canvas);
}

export function preparePortrait(canvas, mode, motion, repaint) {
  waiting.delete(canvas);
  request(mode);
  if (motion && hasFace(mode)) request(mode + "-face");
  if (pending.has(mode)) {
    waiting.set(canvas, { mode, repaint });
    return "loading";
  }
  return sheets.has(mode) ? "ready" : "failed";
}

const glints = [
  [87, 44],
  [119, 80],
  [95, 40],
  [76, 19],
  [120, 8],
  [118, 108],
];
function flare(c, x, y, size) {
  if (size < 0.1) return;
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1.8);
  g.addColorStop(0, "#fff9d8");
  g.addColorStop(1, "#fff5b900");
  c.fillStyle = g;
  c.fillRect(-2, -2, 4, 4);
  c.fillStyle = "#fff";
  c.rotate(0.23);
  c.beginPath();
  c.moveTo(-2, 0);
  c.lineTo(-0.16, -0.16);
  c.lineTo(0, -1.45);
  c.lineTo(0.16, -0.16);
  c.lineTo(2, 0);
  c.lineTo(0.16, 0.16);
  c.lineTo(0, 1.45);
  c.lineTo(-0.16, 0.16);
  c.fill();
  c.restore();
}

function trails(c, index, t, dash, impact) {
  c.save();
  c.globalCompositeOperation = "lighter";
  const direction = index === 3 ? -1 : 1;
  for (let n = 0; n < 27; n++) {
    const speed = (dash ? 2.1 : impact ? 1.15 : 0.13) * (0.55 + (n % 7) * 0.12);
    const p = (n * 0.371 + t * speed) % 1;
    const x = direction === 1 ? p * 210 - 21 : 189 - p * 210;
    const y = dash ? ((n * 17) % 137) + 6 - 13 * p : impact ? 132 - p * (62 + n * 9) + p * p * 27 : 133 - p * 151;
    if (x > 37 && x < 133 && y > 20 && y < 105) continue;
    const length = dash ? 15 + (n % 5) * 5 : impact ? 4 + (n % 6) : 0;
    c.globalAlpha = (0.4 + 0.4 * Math.sin(n * 2 + t * 4)) * (dash ? 0.72 : 1);
    c.strokeStyle = dash ? "#7edcff" : impact ? "#ff9625" : "#ffdcac";
    c.lineWidth = 0.4 + 0.5 * (n % 3);
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x - direction * (length || 1), y + (impact ? length * 0.6 : length * 0.09));
    c.stroke();
  }
  c.restore();
}

export function cels(c, index, time, mode, speech = null, bank = 0, landing = 0, impactAge = time) {
  const t = Math.max(0, time ?? 0);
  if (time === null) bank = landing = 0;
  const img = sheets.get(mode);
  const cell = cells[index],
    w = img.width / 3,
    h = img.height / 2;
  const pose = mode === "pose",
    dash = mode === "boost",
    impact = mode === "scrape" || mode === "wreck";
  const kick = impact && time !== null ? Math.exp(-5 * Math.max(0, impactAge)) : 0;
  // A short lean into the line, followed by a smaller nod at its end.
  const beat = (at) => (at > 0 ? at * 8 * Math.exp(1 - at * 8) : 0);
  const nod = speech && time !== null ? beat(t - speech.start) + 0.62 * beat(t - speech.end) : 0;
  // Camera moves are rigid cuts and push-ins. Each expression is its own painting.
  const scale =
    time === null
      ? 1
      : 1.008 +
        nod * 0.047 +
        Math.abs(bank) * 0.07 +
        Math.abs(landing) * 0.12 +
        (pose
          ? 0.088 * Math.exp(-4 * t) + 0.028 * (1 - Math.cos(2 * t))
          : dash
            ? 0.06 + 0.012 * Math.sin(24 * t)
            : impact
              ? 0.11 * kick
              : 0.018 * (1 + Math.sin(1.65 * t)));
  c.save();
  c.translate(84 + 5 * kick * Math.sin(44 * t), 63 + 2 * kick * Math.cos(39 * t) + landing * 6 + nod * 1.6);
  c.rotate(bank * 0.045 + (index % 2 ? -0.015 : 0.015) * nod);
  c.scale(scale, scale);
  c.translate(-84, -63);
  c.drawImage(img, (cell % 3) * w + 3, Math.floor(cell / 3) * h + 3, w - 6, h - 6, 0, 0, 168, 126);
  const face = sheets.get(mode + "-face");
  if (face && time !== null) paintFace(c, face, cell, mode, t, speech);
  if (pose) {
    const [x, y] = glints[index];
    flare(c, x, y, 6 * Math.max(0, Math.sin((t - 0.18) * 3.1)) ** 6);
  }
  c.restore();
  if (time === null) return;
  if (mode === "dread" || mode === "uneasy") {
    const shade = c.createLinearGradient(0, 0, 168, 0);
    shade.addColorStop(0, mode === "dread" ? "#ff142a" : "#1ed4ff");
    shade.addColorStop(1, "transparent");
    c.save();
    c.globalCompositeOperation = "screen";
    c.globalAlpha = 0.065 + 0.05 * Math.sin(t * 4);
    c.fillStyle = shade;
    c.fillRect(0, 0, 168, 126);
    c.restore();
    return;
  }
  trails(c, index, t, dash, impact);
  if (pose || dash) {
    const x = ((t * (dash ? 1.54 : 0.51)) % 1) * 390 - 100;
    const band = c.createLinearGradient(x - 46, 0, x + 40, 40);
    band.addColorStop(0, "#b7eeff00");
    band.addColorStop(0.52, "#ebfcff38");
    band.addColorStop(0.56, "#d1eeff1a");
    band.addColorStop(1, "#d1eeff00");
    c.fillStyle = band;
    c.fillRect(0, 0, 168, 126);
  }
  if (impact) {
    c.fillStyle = "rgba(255,230,190," + kick * 0.46 + ")";
    c.fillRect(0, 0, 168, 126);
  }
}
