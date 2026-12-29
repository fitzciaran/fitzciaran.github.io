import { LAP_COUNT } from "./timing.mjs";
import { finishFlags, lightTrack, sampleWake, paintWake } from "./track-lights.mjs";
import { makeBackdrop } from "./districts.mjs";
import { auroraBackdrop } from "./aurora.mjs";
import { stormBackdrop } from "./storm.mjs";
import { paintScenery } from "./scenery.mjs";
import { drawHull, silhouette } from "./hulls.mjs";
import { angleDelta, clamp } from "./circuit.mjs";
import { CHECKPOINT_EXTENSION } from "./checkpoints.mjs";
import { clipCourseDeck, paintCourseFeatures } from "./mission-art.mjs";
import { FALL_DURATION, flightArc, jumpApproach } from "./mission-physics.mjs";
import { baseRaceZoom, createCamera } from "./camera.mjs";
import { pilots } from "./portraits.mjs";
import { allTracks, defaultTrack, RECHARGE_STRIP_LENGTH, RECHARGE_STRIP_WIDTH, TRACK_SHOULDER } from "./tracks.mjs";

const JUMP_HEIGHT = 43;
const trailIcon = new Path2D("M -13 7 L -6 -2 L 0 5 L 11 -8 M 5 -8 L 11 -8 L 11 -2");
const bolt = new Path2D("M 6 -20 L -13 3 L -2 3 L -6 20 L 13 -3 L 2 -3 Z");
const diamond = new Path2D("M 0 -1 L 1 0 L 0 1 L -1 0 Z");
function makeTrackPaths(track) {
  const centerPath = new Path2D();
  const railMarkers = new Path2D();
  track.centerline.forEach((point, index) => {
    if (index === 0) centerPath.moveTo(point.x, point.y);
    else centerPath.lineTo(point.x, point.y);
    if (index % 4 !== 0) return;
    if (track.open && index + 1 === track.centerline.length) return;
    const next = track.centerline[(index + 1) % track.centerline.length];
    const angle = Math.atan2(next.y - point.y, next.x - point.x);
    for (const sign of [-1, 1]) {
      const x = point.x - Math.sin(angle) * (track.radius + 9) * sign;
      const y = point.y + Math.cos(angle) * (track.radius + 9) * sign;
      railMarkers.moveTo(x, y);
      railMarkers.lineTo(x + Math.cos(angle) * 8, y + Math.sin(angle) * 8);
    }
  });
  if (!track.open) centerPath.closePath();
  return { centerPath, railMarkers };
}

const starLayers = [0.035, 0.12, 0.28].map((parallax, layer) => {
  let seed = 420 + layer * 53;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  return {
    parallax,
    color: ["#2d4056", "#526780", "#879aa7"][layer],
    stars: Array.from({ length: [170, 97, 32][layer] }, () => [random() * 800, random() * 800, .65 + random() * (layer + 1) / 2]),
  };
});

function makePlanet() {
  const sprite = document.createElement("canvas");
  sprite.width = 600;
  sprite.height = 480;
  const ctx = sprite.getContext("2d");
  const radius = 155;
  ctx.translate(300, 240);
  ctx.rotate(-.36);
  ctx.strokeStyle = "#718c9825";
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.ellipse(0, 0, 237, 54, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#95bcc021";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 257, 63, 0, 0, Math.PI * 2);
  ctx.stroke();

  const surface = ctx.createRadialGradient(-63, -67, 8, 9, 6, 187);
  surface.addColorStop(0, "#45626e");
  surface.addColorStop(.48, "#263e4e");
  surface.addColorStop(.79, "#142330");
  surface.addColorStop(1, "#090f18");
  ctx.fillStyle = surface;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.clip();
  for (let i = -6; i < 6; i++) {
    const y = i * 25;
    ctx.strokeStyle = i % 2 ? "#c0d7dd0d" : "#080f1634";
    ctx.lineWidth = 5 + Math.abs(i);
    ctx.beginPath();
    ctx.moveTo(-radius, y - 12);
    ctx.bezierCurveTo(-45, y + 22, 75, y - 13, radius, y + 18);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = "#8aaeb234";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 237, 54, 0, 0, Math.PI);
  ctx.stroke();
  return sprite;
}

function resizeCanvas(canvas, width, height, dpr) {
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
}

export function createRenderer(canvas, minimap, { preview } = {}) {
  const ctx = canvas.getContext("2d", { alpha: false });
  const map = minimap?.getContext("2d");
  const { camera, update: updateCamera, snap } = createCamera();
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let width;
  let height;
  let dpr;
  let glow;
  let trackScale;
  const trackSurface = document.createElement("canvas");
  const planet = makePlanet();
  let track = preview ?? defaultTrack;
  let paths = makeTrackPaths(track);
  let backdrop = makeBackdrop(track);
  const wake = [];

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(5_000_000 / Math.max(1, width * height)));
    resizeCanvas(canvas, width, height, dpr);
    if (minimap) resizeCanvas(minimap, 186, 110, Math.min(devicePixelRatio || 1, 2));
    glow = ctx.createRadialGradient(width * .76, height * .33, 8, width * .76, height * .33, Math.max(width, height) * .64);
    glow.addColorStop(0, "#20383f");
    glow.addColorStop(.4, "#172431");
    glow.addColorStop(1, "#080d14");
    cacheTrack();
  }

  function cacheTrack() {
    const trackBounds = track.bounds;
    const scale = Math.min(1.85, Math.max(.7, baseRaceZoom(width, height) * dpr));
    if (trackScale !== scale) {
      trackScale = scale;
      resizeCanvas(trackSurface, trackBounds.width, trackBounds.height, scale);
      const surface = trackSurface.getContext("2d");
      surface.setTransform(scale, 0, 0, scale, -trackBounds.x * scale, -trackBounds.y * scale);
      surface.save();
      paintScenery(surface, track, allTracks.indexOf(track));
      clipCourseDeck(surface, track);
      paintTrack(surface);
      surface.restore();
      paintCourseFeatures(surface, track);
    }
  }

  function setTrack(next) {
    if (track === next) return;
    wake.length = 0;
    track = next;
    backdrop = makeBackdrop(track);
    paths = makeTrackPaths(track);
    trackScale = undefined;
    cacheTrack();
    snap();
  }

  function drawSky() {
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
    const planetWidth = clamp(width * .36, 210, 520);
    if (!backdrop) ctx.drawImage(planet, width * .88 - planetWidth / 2 - (camera.x - 930) * .055,
      height * .15 - planetWidth * .4 - (camera.y - 540) * .055, planetWidth, planetWidth * .8);
    for (const layer of starLayers) {
      ctx.fillStyle = layer.color;
      const size = 800;
      const offsetX = -((camera.x * layer.parallax % size + size) % size);
      const offsetY = -((camera.y * layer.parallax % size + size) % size);
      for (let tileY = offsetY; tileY < height; tileY += size) {
        for (let tileX = offsetX; tileX < width; tileX += size) {
          for (const [x, y, r] of layer.stars) {
            const sx = tileX + x;
            const sy = tileY + y;
            if (sx >= 0 && sx < width && sy >= 0 && sy < height) ctx.fillRect(sx, sy, r, r);
          }
        }
      }
    }
  }

  function paintTrack(ctx) {
    const layers = [
      [track.radius * 2 + 32, "#080e16"],
      [track.radius * 2 + 13, "#365158"],
      [track.radius * 2 + 9, "#14252f"],
      [track.radius * 2, track.edge],
      [track.radius * 2 - 3, "#182a34"],
      [track.radius * 2 - 24, track.surface],
    ];
    for (const [width, color] of layers) {
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke(paths.centerPath);
    }
    // Recessed shoulder, panel joints and running lights bake once into
    // the clipped road. Leave gaps, hazard colours and line markings intact.
    ctx.save();
    for (let d = 0; d < track.length; d += 24) {
      const p = track.pointAt(d);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      if (d % 96 === 0) {
        const half = track.radius - 12;
        ctx.fillStyle = "#050f2144";
        ctx.fillRect(-1, -half, 2, 2 * half);
        ctx.fillStyle = "#b4e1fc12";
        ctx.fillRect(1, -half, 1, 2 * half);
      }
      for (const sign of [-1, 1]) {
        const y = sign * (track.radius + 6);
        ctx.fillStyle = "#102032";
        ctx.fillRect(-10, y-4, 20, 8);
        ctx.fillStyle = d % 96 ? track.edge : "#a8ebe5";
        ctx.fillRect(-8, y-2, 16, 3);
        ctx.fillStyle = "#b4e1fc19";
        ctx.fillRect(-11, sign * (track.radius - 16), 23, 2);
      }
      ctx.restore();
    }
    ctx.restore();
    ctx.strokeStyle = "#8aa5aa";
    ctx.lineWidth = 2;
    ctx.setLineDash([9, 22]);
    ctx.stroke(paths.centerPath);
    ctx.setLineDash([]);
    ctx.strokeStyle = "#67908e";
    ctx.lineWidth = 3;
    ctx.stroke(paths.railMarkers);
    // Point down-course along the outside rail so turns read before the apex.
    if (!track.open) {
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#d4edeeaa";
      for (let d = 45; d < track.length; d += 76) {
        const point = track.pointAt(d);
        const bend = angleDelta(point.angle, track.pointAt(d + 145).angle);
        if (Math.abs(bend) < .46) continue;
        ctx.save();
        ctx.translate(point.x, point.y);
        ctx.rotate(point.angle);
        ctx.translate(0, -Math.sign(bend) * (track.radius - 6));
        const tight = Math.abs(bend) > .75;
        ctx.fillStyle = "#0b1325";
        ctx.fillRect(-18, -9, 36, 18);
        ctx.strokeStyle = tight ? "#ffac63" : "#c2eeff";
        ctx.beginPath();
        for (const x of [-7, 5]) {
          ctx.moveTo(x - 4, -5);
          ctx.lineTo(x + 3, 0);
          ctx.lineTo(x - 4, 5);
        }
        ctx.stroke();
        ctx.restore();
      }
    }
    for (const strip of track.rechargeStrips) {
      ctx.save();
      ctx.translate(strip.x, strip.y);
      ctx.rotate(strip.angle);
      ctx.beginPath();
      ctx.roundRect(-RECHARGE_STRIP_LENGTH / 2, -RECHARGE_STRIP_WIDTH / 2,
        RECHARGE_STRIP_LENGTH, RECHARGE_STRIP_WIDTH, 14);
      ctx.fillStyle = "#235e69";
      ctx.fill();
      ctx.strokeStyle = "#7be1d4";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#59b7bc";
      for (const side of [-1, 1]) {
        for (let x = 24; x <= 60; x += 12) ctx.fillRect(side * x - 3, -18, 6, 36);
      }
      ctx.fillStyle = "#bbfff2";
      ctx.fill(bolt);
      ctx.restore();
    }
    for (const pad of track.speedPads) {
      ctx.save();
      ctx.translate(pad.x, pad.y);
      ctx.rotate(pad.angle);
      ctx.beginPath();
      ctx.roundRect(-pad.length / 2, -pad.width / 2, pad.length, pad.width, 6);
      ctx.fillStyle = "#334c28";
      ctx.fill();
      ctx.strokeStyle = "#dcff8b";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      for (const x of [-31, -9, 13]) {
        ctx.moveTo(x, -13);
        ctx.lineTo(x + 13, 0);
        ctx.lineTo(x, 13);
      }
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawLandingGuide({ gap, launch, reach, offset, state }) {
    if (reach === undefined) return;
    const ready = state === "ready";
    const color = ready ? "#e4ff83" : "#ff9c6e";
    ctx.save();
    ctx.translate(gap.x ?? 0, gap.y);
    ctx.rotate(gap.angle ?? 0);
    ctx.translate(gap.start, 0);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.moveTo(0, launch);
    ctx.lineTo(reach, offset);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.translate(reach, offset);
    ctx.scale(1 / camera.zoom, 1 / camera.zoom);
    ctx.lineWidth = 2;
    ctx.fillStyle = "#071126e6";
    ctx.beginPath();
    ctx.arc(0,0,10,0,Math.PI*2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    if (ready) {
      ctx.moveTo(-5,0);
      ctx.lineTo(-1,4);
      ctx.lineTo(5,-4);
    } else {
      ctx.moveTo(-4,-4); ctx.lineTo(4,4);
      ctx.moveTo(4,-4); ctx.lineTo(-4,4);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawTrack(racer, elapsed) {
    const activeGate = racer?.nextGate;
    const missedGate = racer?.missedGate;
    const trackBounds = track.bounds;
    const left = Math.max(trackBounds.x, camera.x - camera.screenX / camera.zoom);
    const top = Math.max(trackBounds.y, camera.y - camera.screenY / camera.zoom);
    const right = Math.min(trackBounds.x + trackBounds.width, camera.x + (width - camera.screenX) / camera.zoom);
    const bottom = Math.min(trackBounds.y + trackBounds.height, camera.y + (height - camera.screenY) / camera.zoom);
    if (right > left && bottom > top) {
      const visibleWidth = right - left;
      const visibleHeight = bottom - top;
      const scaleX = trackSurface.width / trackBounds.width;
      const scaleY = trackSurface.height / trackBounds.height;
      ctx.drawImage(trackSurface, (left - trackBounds.x) * scaleX, (top - trackBounds.y) * scaleY,
        visibleWidth * scaleX, visibleHeight * scaleY, left, top, visibleWidth, visibleHeight);
    }

    if (!reduceMotion.matches) lightTrack(ctx, track, racer, elapsed, left, top, right, bottom);
    if (!track.open && racer?.laps >= LAP_COUNT - 1) {
      const gate = track.gates[0];
      if (gate.x >= left-240 && gate.x <= right+240 && gate.y >= top-240 && gate.y <= bottom+240) {
        finishFlags(ctx, gate, track.radius, reduceMotion.matches ? 0 : elapsed);
      }
    }
    const gateHalfWidth = track.radius + TRACK_SHOULDER;
    for (let index = 0; index < track.gates.length; index++) {
      const gate = track.gates[index];
      ctx.save();
      ctx.translate(gate.x, gate.y);
      ctx.rotate(gate.angle);
      if (index === 0 || (track.open && index === track.gates.length - 1)) {
        const size = gateHalfWidth / 8;
        ctx.fillStyle = "#b9d2d3";
        for (let row = 0; row < 16; row++) {
          ctx.fillRect((row % 2) * size - size, row * size - 8 * size, size, size);
        }
      } else {
        ctx.fillStyle = index === activeGate ? (missedGate ? "#ff8e77a0" : "#dafa8380") : "#86b1bf46";
        ctx.fillRect(-1.5, -gateHalfWidth, 3, gateHalfWidth * 2);
      }
      ctx.strokeStyle = activeGate === index ? (missedGate ? "#ff8e77a0" : "#e4fa83a8") : "#86b1bf46";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(0, -gateHalfWidth - CHECKPOINT_EXTENSION);
      ctx.lineTo(0, -gateHalfWidth);
      ctx.moveTo(0, gateHalfWidth);
      ctx.lineTo(0, gateHalfWidth + CHECKPOINT_EXTENSION);
      ctx.stroke();
      ctx.fillStyle = activeGate === index ? (missedGate ? "#ff8e77" : "#e4fa83") : "#6b9b9d";
      ctx.fillRect(-4, -gateHalfWidth, 8, 10);
      ctx.fillRect(-4, gateHalfWidth - 10, 8, 10);
      ctx.restore();
    }

    const approach = racer && track.gaps.length && jumpApproach(track, racer);
    if (approach) drawLandingGuide(approach);
    if (racer?.hazardsEnabled === false) return;
    const available = !racer || (!racer.armed && elapsed >= racer.pickupReady);
    for (const pickup of track.pickups) {
      ctx.save();
      ctx.translate(pickup.x, pickup.y);
      ctx.globalAlpha = available ? 1 : .28;
      ctx.save();
      ctx.scale(26, 26);
      ctx.fillStyle = "#422923";
      ctx.strokeStyle = "#ffca83";
      ctx.lineWidth = .105;
      ctx.fill(diamond);
      ctx.stroke(diamond);
      ctx.restore();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#fff0bc";
      ctx.lineWidth = 3;
      ctx.stroke(trailIcon);
      if (available && !reduceMotion.matches) {
        const pulse = (elapsed * 1.25) % 1;
        ctx.scale(28 + pulse * 10, 28 + pulse * 10);
        ctx.strokeStyle = "#ffd595";
        ctx.globalAlpha = .6 * (1 - pulse);
        ctx.lineWidth = .055;
        ctx.stroke(diamond);
      }
      ctx.restore();
    }
  }

  function drawTrail(racer, elapsed) {
    if (!racer.trail.length) return;
    const path = new Path2D();
    let started = false;
    for (const point of racer.trail) {
      if (point.until < elapsed) continue;
      if (point.break || !started) path.moveTo(point.x, point.y);
      else path.lineTo(point.x, point.y);
      started = true;
    }
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.strokeStyle = "#ff87475c";
    ctx.lineWidth = 14;
    ctx.stroke(path);
    ctx.strokeStyle = "#ffc17b";
    ctx.lineWidth = 3;
    ctx.stroke(path);
  }

  function drawImpact(racer, elapsed) {
    if (racer.impactAt === null) return;
    const knockout = racer.eliminatedAt !== null;
    const heavy = racer.impactSeverity === 2;
    const age = elapsed - racer.impactAt;
    const duration = knockout ? 1.25 : heavy ? .52 : .29;
    if (age < 0 || age >= duration) return;
    const progress = age / duration;
    if (reduceMotion.matches) return;
    const rays = knockout ? 18 : heavy ? 11 : 6;
    const reach = knockout ? 124 : heavy ? 49 : 23;
    ctx.save();
    ctx.translate(racer.impactX, racer.impactY);
    ctx.lineCap = "round";
    if (heavy) {
      ctx.globalAlpha = (1 - progress) * .78;
      ctx.lineWidth = knockout ? 4 : 2;
      ctx.strokeStyle = knockout ? "#ffd292" : "#ffe9af";
      ctx.beginPath();
      ctx.arc(0, 0, 6 + reach * progress, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (let i = 0; i < rays; i++) {
      const angle = knockout || !Number.isFinite(racer.impactAngle)
        ? i * Math.PI * 2 / rays + racer.slot * .79
        : racer.impactAngle + (i / (rays - 1) - .5) * 2.75;
      const distance = (8 + progress * reach) * (.66 + (i % 4) * .14);
      const tail = (knockout ? 14 : 7) * (1 - progress * .6);
      const x = Math.cos(angle);
      const y = Math.sin(angle);
      ctx.globalAlpha = (1 - progress) * (.66 + (i % 3) * .16);
      ctx.strokeStyle = i % 3 ? "#ffad74" : "#fff2c4";
      ctx.lineWidth = knockout ? 3.4 : 2.3;
      ctx.beginPath();
      ctx.moveTo(x * (distance - tail), y * (distance - tail));
      ctx.lineTo(x * distance, y * distance);
      ctx.stroke();
    }
    if (knockout && progress < .26) {
      ctx.globalAlpha = (.26 - progress) * 3;
      ctx.fillStyle = "#fff4c2";
      ctx.beginPath();
      ctx.arc(0, 0, 16 + progress * 24, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFlight(racer, elapsed, lift, color) {
    ctx.save();
    ctx.translate(racer.x, racer.y);
    ctx.rotate(racer.angle);
    ctx.scale(1 - .22 * lift, 1 - .22 * lift);
    ctx.fillStyle = "#030712cb";
    ctx.strokeStyle = "#92dfff66";
    ctx.lineWidth = 1.5;
    ctx.fill(silhouette(racer.setup?.hull ?? racer.pilot));
    ctx.stroke(silhouette(racer.setup?.hull ?? racer.pilot));
    ctx.restore();
    if (reduceMotion.matches || (!racer.vx && !racer.vy)) return;
    // Trace the wingtips back along the actual parabola.
    ctx.save();
    ctx.strokeStyle = color;
    for (const side of [-1, 1]) {
      const wingX = -11 * Math.cos(racer.angle) - side * 12 * Math.sin(racer.angle);
      const wingY = -11 * Math.sin(racer.angle) + side * 12 * Math.cos(racer.angle);
      let x = racer.x + wingX, y = racer.y + wingY - lift * JUMP_HEIGHT;
      for (let i = 1; i <= 10; i++) {
        const age = i * .013;
        if (elapsed - age < racer.jump.launch) break;
        ctx.globalAlpha = .94 * (1 - i / 11);
        ctx.lineWidth = 4.2 - .33 * i;
        ctx.beginPath();
        ctx.moveTo(x, y);
        x = racer.x - racer.vx * age + wingX;
        y = racer.y - racer.vy * age + wingY - flightArc(racer.jump, elapsed - age) * JUMP_HEIGHT;
        ctx.lineTo(x, y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawTouchdown(hit, age) {
    ctx.save();
    ctx.translate(hit.x, hit.y);
    ctx.rotate(hit.angle);
    const t = age / .32;
    ctx.globalAlpha = .84 * (1 - t) ** 2;
    ctx.strokeStyle = "#c9fffa";
    ctx.lineWidth = 4 - t * 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10 + t * 35, 15 + t * 60, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#d3ffff";
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const x = -6 - (i * 13 + 25) * t;
        const y = side * (10 + (62 - i * 9) * t);
        ctx.fillRect(x, y, 14 - 8 * t, 2.5);
      }
    }
    ctx.restore();
  }

  // Lay out labels above clear space only. The dense starting grid and
  // polarity lanes make ship colour alone unreliable for finding the player.
  function drawMarkers(player, rivals, elapsed) {
    const field = [player, ...rivals].filter(ship => ship.eliminatedAt == null && !ship.fall);
    const labels = [];
    const size = clamp(13 / camera.zoom, 12, 19);
    ctx.save();
    ctx.font = "700 " + size + "px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.lineJoin = "round";
    for (const ship of field) {
      const x = ship.x;
      const y = ship.y - flightArc(ship.jump, elapsed) * (reduceMotion.matches ? 14 : JUMP_HEIGHT);
      if (ship === player) {
        ctx.beginPath();
        ctx.moveTo(x - 7, y - 32);
        ctx.lineTo(x + 7, y - 32);
        ctx.lineTo(x, y - 24);
        ctx.closePath();
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#081123";
        ctx.stroke();
        ctx.fillStyle = "#ecff74";
        ctx.fill();
        labels.push({ x, y: y - 28, half: 9 });
        continue;
      }
      if (!ship.name) continue;
      const half = Math.min(60, ctx.measureText(ship.name).width / 2) + 4;
      const top = y - 32;
      if (field.some(other => other !== ship && Math.abs(other.x - x) < half + 20 &&
          Math.abs(other.y - top) < 20 + size / 2)) continue;
      if (labels.some(l => Math.abs(l.x - x) < half + l.half && Math.abs(l.y - top) < size + 4)) continue;
      labels.push({ x, y: top, half });
      ctx.strokeStyle = "#081123";
      ctx.lineWidth = 4;
      ctx.fillStyle = "#f4fbff";
      ctx.strokeText(ship.name, x, top + size / 3, 120);
      ctx.fillText(ship.name, x, top + size / 3, 120);
    }
    ctx.restore();
  }

  function drawShip(racer, elapsed, isLocal, ghost = false) {
    if (racer.eliminatedAt != null) return;
    const color = ghost ? "#b2d8fa" : (pilots[racer.pilot] ?? pilots[0]).color;
    const polarity = !ghost && track.zones.length ? (racer.polarity === "amber" ? "#ffb167" : "#85e9fa") : null;
    ctx.save();
    if (ghost) ctx.globalAlpha = .64;
    const lift = flightArc(racer.jump, elapsed);
    if (racer.jump) drawFlight(racer, elapsed, lift, color);
    const jumpHeight = lift * (reduceMotion.matches ? 14 : JUMP_HEIGHT);
    const age = elapsed - (racer.touchdown?.at ?? -Infinity);
    if (age >= 0 && age < .32 && !reduceMotion.matches) drawTouchdown(racer.touchdown, age);
    const fall = racer.fall ? clamp((elapsed - racer.fall.at) / FALL_DURATION, 0, 1) : 0;
    if (elapsed < racer.phaseUntil) ctx.globalAlpha = .45;
    ctx.translate(racer.x, racer.y - jumpHeight + (reduceMotion.matches ? 0 : 47 * fall ** 2));
    if (fall) {
      ctx.globalAlpha *= 1 - fall;
      if (!reduceMotion.matches) ctx.scale(1 - fall * .6, 1 - fall * .6);
    }

    if (isLocal && racer.recoveryUntil > elapsed && ctx.globalAlpha === 1) ctx.globalAlpha = reduceMotion.matches ? .7 : .55 + .2 * Math.sin(elapsed * 22);
    const still = reduceMotion.matches;
    const settle = !still && age >= 0 && age < .28 ? Math.sin(age * 35) * Math.exp(-age * 14) : 0;
    const sinceHit = elapsed - (racer.impactAt ?? -Infinity);
    const hit = sinceHit >= 0 ? Math.max(0, 1 - sinceHit / .22) : 0;
    const recoil = hit && !still ? Math.sin((racer.impactAngle ?? racer.angle) - racer.angle) * hit * .22 : 0;
    ctx.rotate(racer.angle - recoil);
    if (!still) {
      const scale = 1 + .52 * lift;
      ctx.scale(scale + .11 * settle, scale - .22 * settle);
    }
    const padBurst = (racer.speedPadAt != null && elapsed - racer.speedPadAt < .28) ||
      (racer.touchdown?.boosted && age >= 0 && age < .24);
    if (racer.throttle || padBurst) {
      const boostOnly = racer.boosting && racer.boostOnly;
      const flameWidth = boostOnly ? 9 : 5;
      const flameLength = padBurst ? 82 : boostOnly ? 72 : racer.boosting ? 48 :
        12 + 17 * (racer.engineThrottle ?? 1);
      const tip = -flameLength - (reduceMotion.matches ? 0 : Math.sin(elapsed * 48) * 4);
      ctx.fillStyle = padBurst ? "#d9ff8ded" : boostOnly ? "#8cc5ffc4" : racer.boosting ? "#72e8ffae" : color + "66";
      ctx.beginPath();
      ctx.moveTo(-10, -flameWidth);
      ctx.lineTo(tip, 0);
      ctx.lineTo(-10, flameWidth);
      ctx.fill();
      if (racer.boosting && !still) {
        // A pair of shock diamonds travels down the core.
        ctx.fillStyle = "#e7ffffba";
        for (const phase of [0, .5]) {
          const u = (elapsed * 3 + phase) % 1;
          const x = -17 + (tip + 17) * u;
          const r = 3.5 * (1 - u);
          ctx.beginPath();
          ctx.moveTo(x-6,0);
          ctx.lineTo(x,r);
          ctx.lineTo(x+6,0);
          ctx.lineTo(x,-r);
          ctx.fill();
        }
      }
      if (boostOnly) {
        ctx.fillStyle = "#cdf8ffe3";
        ctx.beginPath();
        ctx.moveTo(-13, -4);
        ctx.lineTo(tip * .69, 0);
        ctx.lineTo(-13, 4);
        ctx.fill();
      }
      ctx.fillStyle = racer.boosting ? "#e4fbff" : "#f9f8cf";
      ctx.fillRect(-17, -1.5, 7, 3);
    }
    const speed = Math.hypot(racer.vx, racer.vy);
    const slip = speed > 30 ? angleDelta(Math.atan2(racer.vy, racer.vx), racer.angle) : 0;
    const bank = reduceMotion.matches ? 0 : clamp(slip * 2.5, -1, 1);
    ctx.scale(1, 1 - .16 * Math.abs(bank));
    drawHull(ctx, racer.setup?.hull ?? racer.pilot, color, bank, racer.boosting || padBurst,
      racer.boosting || padBurst ? 1 : racer.throttle ? racer.engineThrottle ?? 1 : 0,
      still ? 0 : elapsed, polarity, settle * 1.6, hit);
    ctx.restore();
  }

  function drawShield(racer, elapsed) {
    const destroyed = racer.eliminatedAt !== null;
    const charging = racer.recharging && !destroyed;
    const age = elapsed - (racer.impactAt ?? -Infinity);
    const duration = destroyed ? .24 : racer.impactSeverity === 2 ? .48 : .29;
    const impact = age >= 0 && age < duration;
    if (!charging && !impact) return;

    const ripple = impact ? age / duration : 0;
    const hit = impact ? (1 - ripple) ** 1.5 : 0;
    const still = reduceMotion.matches;
    const phase = still ? 0 : elapsed * 6;
    const radiusX = 31 + (still ? 0 : 3 * hit);
    const radiusY = 23 + (still ? 0 : 3 * hit);
    const atContact = destroyed || (impact && racer.recoveryUntil > elapsed);
    ctx.save();
    ctx.translate(atContact ? racer.impactX : racer.x, atContact ? racer.impactY : racer.y);
    ctx.rotate(racer.angle);
    ctx.globalAlpha = Math.max(charging ? .86 : 0, hit);
    const field = ctx.createRadialGradient(0, 0, 9, 0, 0, radiusX);
    field.addColorStop(0, "#549dd400");
    field.addColorStop(.63, charging ? "#53d8c027" : "#8ab7ff20");
    field.addColorStop(1, charging ? "#83ffe881" : "#9bc7ff99");
    ctx.fillStyle = field;
    ctx.strokeStyle = charging ? "#a2ffe5" : "#bfd8ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, radiusX, radiusY, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (charging) {
      ctx.lineCap = "round";
      ctx.strokeStyle = "#ddfff5";
      ctx.globalAlpha = .65 + .18 * Math.cos(phase);
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, radiusX - 4, radiusY - 4, 0, phase, phase + .95);
      ctx.moveTo(-(radiusX - 4) * Math.cos(phase), -(radiusY - 4) * Math.sin(phase));
      ctx.ellipse(0, 0, radiusX - 4, radiusY - 4, 0, phase + Math.PI, phase + Math.PI + .95);
      ctx.stroke();
    }

    if (impact) {
      const hasDirection = Number.isFinite(racer.impactAngle);
      const direction = hasDirection ? racer.impactAngle - racer.angle : 0;
      const from = Math.atan2(radiusX * Math.sin(direction), radiusY * Math.cos(direction));
      const extent = hasDirection ? .5 + ripple * 1.3 : Math.PI;
      const spread = still ? 0 : ripple * (destroyed ? 24 : 13);
      ctx.lineCap = "round";
      ctx.strokeStyle = "#a6ccff";
      ctx.globalAlpha = hit * .65;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, radiusX + spread + 3, radiusY + spread + 3, 0, from - extent, from + extent);
      ctx.stroke();
      ctx.globalAlpha = hit;
      ctx.strokeStyle = "#ebf8ff";
      ctx.lineWidth = 2.5 + hit * 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, radiusX, radiusY, 0, from - extent, from + extent);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPickupBurst(racer, age) {
    if (age < 0 || age >= .72 || racer.eliminatedAt !== null) return;
    ctx.save();
    ctx.translate(racer.x, racer.y);
    ctx.strokeStyle = "#ffd08f";
    const fade = 1 - age / .72;
    const size = reduceMotion.matches ? 31 : 22 + age * 50;
    ctx.globalAlpha = fade;
    ctx.save();
    ctx.scale(size, size);
    ctx.lineWidth = .09;
    ctx.stroke(diamond);
    ctx.restore();
    ctx.translate(0, -42);
    ctx.strokeStyle = "#fff0bc";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 3;
    ctx.stroke(trailIcon);
    ctx.restore();
  }

  // Follow the bronze route near the player's position, independent of the race clock.
  function drawRacingLine(racer, { frames, checkpointTimes }) {
    let nearest = 0;
    let distance = Infinity;
    // Use one complete flying lap so the line wraps cleanly through the start.
    const gates = track.gates.length;
    for (let i = 0; i < frames.length; i++) {
      if (frames[i][0] < checkpointTimes[gates]) continue;
      if (frames[i][0] >= checkpointTimes[2 * gates]) break;
      const [, x, y] = frames[i];
      const d = (x / 10 - racer.x) ** 2 + (y / 10 - racer.y) ** 2;
      if (d < distance) {
        nearest = i;
        distance = d;
      }
    }
    let ahead = 0;
    ctx.save();
    ctx.strokeStyle = "#b7f9ff";
    ctx.lineWidth = 2.8;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (let i = nearest + 1; i < frames.length && ahead < 355; i++) {
      const [, x, y] = frames[i];
      const dx = (x - frames[i - 1][1]) / 10;
      const dy = (y - frames[i - 1][2]) / 10;
      const length = Math.hypot(dx, dy);
      if (length > 100) break;
      ahead += length;
      if (ahead < 35 || length < 10) continue;
      ctx.save();
      ctx.translate(x / 10, y / 10);
      ctx.rotate(Math.atan2(dy, dx));
      ctx.globalAlpha = .75 * (1 - ahead / 400);
      ctx.beginPath();
      ctx.moveTo(-5, -6);
      ctx.lineTo(3, 0);
      ctx.lineTo(-5, 6);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function draw(now, racer, rivals, elapsed, dt, ghost, pickupAge = Infinity, line) {
    if (!racer && reduceMotion.matches) now = 0;
    const age = elapsed - (racer?.touchdown?.at ?? -Infinity);
    const bump = !reduceMotion.matches && age >= 0 && age < .22 ? Math.sin(age * 40) * Math.exp(-age * 13) : 0;
    if (preview) {
      // The circuit picker shows the entire course, centered without menu camera drift.
      const bounds = track.bounds;
      camera.x = bounds.x + bounds.width / 2;
      camera.y = bounds.y + bounds.height / 2;
      camera.screenX = width / 2;
      camera.screenY = height / 2;
      camera.zoom = .95 * Math.min(width / bounds.width, height / bounds.height);
    } else {
      updateCamera(width, height, now, dt, racer, track.bounds, reduceMotion.matches ? 0 : flightArc(racer?.jump, elapsed), bump);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!track.cupId) drawSky();
    ctx.translate(camera.screenX, camera.screenY);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);
    const clock = racer ? elapsed : now / 1000;
    backdrop?.(ctx, camera, width, height, reduceMotion.matches ? 0 : clock);
    if (track.cupId === "relay") stormBackdrop(ctx, track, camera, width, height, reduceMotion.matches ? null : clock);
    if (track.cupId === "aurora") auroraBackdrop(ctx, track, camera, width, height, reduceMotion.matches ? 0 : clock);
    drawTrack(racer, clock);
    sampleWake(wake, reduceMotion.matches ? null : racer, clock);
    if (!racer) {
      for (let i = 0; i < pilots.length; i++) {
        if (track.open) break;
        const distance = now * .34 + track.length * i / pilots.length;
        const nose = track.pointAt(distance);
        ctx.save();
        ctx.strokeStyle = pilots[i].color;
        ctx.lineCap = "round";
        ctx.shadowColor = pilots[i].color;
        ctx.shadowBlur = 9;
        let last = nose;
        for (let j = 1; j <= 12; j++) {
          const point = track.pointAt(distance - j * 14);
          ctx.globalAlpha = (13 - j) / 15;
          ctx.lineWidth = (14 - j) * .85;
          ctx.beginPath();
          ctx.moveTo(last.x, last.y);
          ctx.lineTo(point.x, point.y);
          ctx.stroke();
          last = point;
        }
        ctx.restore();
        drawShip({ ...nose, pilot: i, throttle: true }, clock, false);
      }
      return;
    }
    if (line && !racer.missedGate) drawRacingLine(racer, line);
    paintWake(ctx, wake, elapsed, pilots[racer.pilot].color);
    for (const rival of rivals) drawTrail(rival, elapsed);
    drawTrail(racer, elapsed);
    for (const rival of rivals) drawShip(rival, elapsed, false);
    if (ghost) drawShip(ghost, elapsed, false, true);
    drawShip(racer, elapsed, true);
    for (const rival of rivals) drawShield(rival, elapsed);
    drawShield(racer, elapsed);
    drawPickupBurst(racer, pickupAge);
    for (const rival of rivals) drawImpact(rival, elapsed);
    drawImpact(racer, elapsed);
    if (rivals.length) drawMarkers(racer, rivals, elapsed);
  }

  function drawMap(racer, rivals, ghost) {
    map.setTransform(minimap.width / 186, 0, 0, minimap.height / 110, 0, 0);
    map.clearRect(0, 0, 186, 110);
    const { x, y, width, height } = track.bounds;
    const scale = Math.min(174 / width, 100 / height);
    map.translate((186 - width * scale) / 2 - x * scale, (110 - height * scale) / 2 - y * scale);
    map.scale(scale, scale);
    map.strokeStyle = "#59747f";
    map.lineWidth = 32;
    map.stroke(paths.centerPath);
    // Highlight the stretch ahead, even when the next gate is off screen.
    const position = racer.gateProbe?.progress ?? racer.progress;
    map.beginPath();
    for (let i = 0; i <= 16; i++) {
      const point = track.pointAt(position + i * 28);
      if (!i) map.moveTo(point.x, point.y);
      else map.lineTo(point.x, point.y);
    }
    map.strokeStyle = "#b1d9dc";
    map.stroke();
    map.fillStyle = "#7be1d4";
    for (const strip of track.rechargeStrips) map.fillRect(strip.x - 16, strip.y - 16, 32, 32);
    map.fillStyle = "#dcff8b";
    for (const pad of track.speedPads) map.fillRect(pad.x - 14, pad.y - 14, 28, 28);
    for (const zone of track.zones) {
      if (zone.angle === undefined) continue;
      map.fillStyle = zone.polarity === "cyan" ? "#81eaf4" : "#ffba69";
      map.fillRect(zone.x - 24, zone.y - 24, 48, 48);
    }
    for (const gap of track.gaps) {
      map.save();
      map.translate(gap.x ?? 0, gap.y);
      map.rotate(gap.angle ?? 0);
      map.translate(gap.start, 0);
      map.scale(1 / scale, 1 / scale);
      map.beginPath();
      map.moveTo(-4,-4); map.lineTo(0,0); map.lineTo(-4,4);
      map.moveTo(0,-4); map.lineTo(4,0); map.lineTo(0,4);
      map.strokeStyle = "#071525";
      map.lineWidth = 4;
      map.stroke();
      map.strokeStyle = "#fff09a";
      map.lineWidth = 2;
      map.stroke();
      map.restore();
    }
    const gate = track.gates[racer.nextGate];
    map.fillStyle = racer.missedGate ? "#ff8e77" : "#e4fa83";
    map.fillRect(gate.x - 23, gate.y - 23, 46, 46);
    if (ghost) {
      map.strokeStyle = "#b2d8fa";
      map.lineWidth = 1.8 / scale;
      map.beginPath();
      map.arc(ghost.x, ghost.y, 4 / scale, 0, Math.PI * 2);
      map.stroke();
    }
    for (const entity of [...rivals, racer]) {
      if (entity.eliminatedAt !== null) continue;
      map.fillStyle = pilots[entity.pilot]?.color ?? "#fff";
      map.beginPath();
      if (entity === racer) {
        map.save();
        map.translate(entity.x, entity.y);
        map.rotate(entity.angle);
        map.scale(.42 / scale, .42 / scale);
        map.strokeStyle = "#07131c";
        map.lineWidth = 5;
        map.stroke(silhouette(entity.setup?.hull ?? entity.pilot));
        map.fill(silhouette(entity.setup?.hull ?? entity.pilot));
        map.restore();
      } else {
        map.arc(entity.x, entity.y, 3 / scale, 0, Math.PI * 2);
        map.fill();
      }
    }
  }

  resize();
  if (!preview) window.addEventListener("resize", resize);
  return { draw, drawMap, setTrack, snap, resize };
}
