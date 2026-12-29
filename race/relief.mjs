// Optional Cycles bakes. A slow or missing file leaves the vector art in place.
// Share decoded images across the picker, demo and race renderers.
export let artRevision = 0;
const images = new Map();
function image(name) {
  if (!images.has(name)) {
    const source = new Image();
    images.set(name, null);
    source.src = new URL(`../images/race-${name}.webp`, import.meta.url);
    // Keep both a failed request and an incomplete decode on the vector path.
    source.decode().then(() => {
      images.set(name, source);
      artRevision++;
    }, () => {});
  }
  return images.get(name);
}

export const bonusTerrain = {
  "copper-spine": "matrix", "gantry-row": "sea", "breaker-span": "sea", masthead: "rift",
  "vulpine-orbit": "lunar", "mirror-floe": "frost", "split-second": "matrix", "lantern-gate": "frost",
};

export function prepareRelief(id, kind) {
  const name = bonusTerrain[id] ?? {
    city: "city", grid: "matrix", embers: "rift", orbit: "lunar", suns: "lunar", water: "sea",
  }[kind];
  image("works");
  if (name) image("traffic");
  image("hulls");
  if (name) image(name);
  return name;
}

export function relief(ctx, name, left, top, w, h, opacity, time) {
  const tile = image(name);
  if (!tile) return false;
  const drift = name === "sea" ? time * 14 : 0;
  // Share each snapped pixel boundary with its neighbour to avoid hairline
  // gaps. Use larger tiles in the zoomed-out menu to bound draw calls.
  const scale = ctx.getTransform().a;
  const size = Math.max(Math.round(896 * scale), 240) / scale;
  const offset = n => Math.round(((n % size + size) % size) * scale) / scale;
  const x0 = left - offset(left * .61 - drift);
  const y0 = top - offset(top * .61);
  ctx.save();
  ctx.globalAlpha *= opacity;
  for (let x=x0; x<left+w; x+=size) {
    for (let y=y0; y<top+h; y+=size) {
      ctx.drawImage(tile, x, y, size, size);
    }
  }
  ctx.restore();
  return true;
}

// Four rows in bake.py, all pivoting about their cell centre.
export const parts = {
  rotor: 0, housing: 1, coil: 2, iris: 3,
  station: 4, skiff: 5, beacon: 6, cargo: 7,
  planet: 8, rocks: 9, floe: 10, vent: 11,
  engine: 12, canopy: 13, grille: 14, dial: 15,
};

export function part(ctx, index, size, x = 0, y = 0) {
  const atlas = image("works");
  if (!atlas) return false;
  ctx.drawImage(atlas, index % 4 * 256, Math.floor(index / 4) * 256, 256, 256,
    x-size/2, y-size/2, size, size);
  return true;
}

// Six 48-unit airframes, four pixels per unit. The live silhouette clip
// retains the original outlines, pilot colour, ghost opacity and hit flash.
export function armour(ctx, index) {
  const atlas = image("hulls");
  if (!atlas) return;
  ctx.save();
  ctx.globalAlpha *= .36;
  ctx.drawImage(atlas, index % 3 * 192, 96 + Math.floor(index / 3) * 192, 192, 192, -24, -24, 48, 48);
  ctx.restore();
}

const halos = new Map();
export function halo(ctx, color, x, y, radius, strength) {
  if (!halos.has(color)) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 96;
    const g = canvas.getContext("2d");
    const glow = g.createRadialGradient(48,48,0,48,48,48);
    glow.addColorStop(0,color);
    glow.addColorStop(.4,color+"66");
    glow.addColorStop(1,color+"00");
    g.fillStyle = glow;
    g.fillRect(0,0,96,96);
    halos.set(color,canvas);
  }
  ctx.save();
  ctx.globalAlpha *= strength;
  ctx.drawImage(halos.get(color),x-radius,y-radius,radius*2,radius*2);
  ctx.restore();
}

// Three rows in bake.py. A missing prop leaves its lights and trail intact.
export function prop(ctx, index, size, x = 0, y = 0) {
  const atlas = image("traffic");
  if (atlas) ctx.drawImage(atlas, index % 3 * 192, Math.floor(index / 3) * 192, 192, 192,
    x-size/2, y-size/2, size, size);
}
