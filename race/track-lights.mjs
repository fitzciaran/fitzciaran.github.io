import { withinSurface } from "./mission-physics.mjs";
import { RECHARGE_STRIP_LENGTH, RECHARGE_STRIP_WIDTH } from "./tracks.mjs";

// Overlay light on the existing painted symbols. Never move a physical feature.
export function lightTrack(ctx, track, racer, time, left, top, right, bottom) {
  function visible({ x, y }) {
    return x >= left - 100 && x <= right + 100 && y >= top - 100 && y <= bottom + 100;
  }
  ctx.save();
  ctx.lineJoin = "round";
  for (const pad of track.speedPads) {
    if (!visible(pad)) continue;
    ctx.save();
    ctx.translate(pad.x, pad.y);
    ctx.rotate(pad.angle);
    const firing = racer && racer.speedPadAt != null && time - racer.speedPadAt < .24 &&
      withinSurface(racer.x, racer.y, pad, pad.length + 240);
    const pulse = (time * 1.65) % 1;
    ctx.lineWidth = 5;
    for (let i=0; i<3; i++) {
      const x = -31 + i*22;
      ctx.globalAlpha = firing ? 1 : .53 + .46*Math.cos((pulse - i/3)*Math.PI*2);
      ctx.strokeStyle = firing ? "#fffed2" : "#f4ffce";
      ctx.beginPath();
      ctx.moveTo(x,-13);
      ctx.lineTo(x+13,0);
      ctx.lineTo(x,13);
      ctx.stroke();
    }
    ctx.fillStyle = "#e9ffad";
    ctx.globalAlpha = firing ? 1 : .75;
    for (const side of [-1,1]) ctx.fillRect(-42 + pulse*68, side*pad.width/2-2, 16, 4);
    ctx.restore();
  }

  for (const strip of track.rechargeStrips) {
    if (!visible(strip)) continue;
    ctx.save();
    ctx.translate(strip.x,strip.y);
    ctx.rotate(strip.angle);
    const active = racer?.recharging &&
      withinSurface(racer.x, racer.y, strip, RECHARGE_STRIP_LENGTH, RECHARGE_STRIP_WIDTH);
    ctx.fillStyle = active ? "#edfffa" : "#90fff5";
    for (let i=0;i<4;i++) {
      ctx.globalAlpha = active ? .96 : .34 + .32*Math.cos(time*7+i*1.35);
      ctx.fillRect(21+i*12,-18,6,36);
      ctx.fillRect(-27-i*12,-18,6,36);
    }
    if (active) {
      ctx.strokeStyle = "#befff4";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-76,-30,152,60,14);
      ctx.stroke();
    }
    ctx.restore();
  }
  for (const bumper of track.bumpers) {
    if (!visible(bumper)) continue;
    ctx.strokeStyle = "#ffe6b4";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for(let i=0;i<3;i++) {
      const a = i * Math.PI*2/3 + time*1.75;
      ctx.moveTo(bumper.x + Math.cos(a)*bumper.radius, bumper.y + Math.sin(a)*bumper.radius);
      ctx.arc(bumper.x,bumper.y,bumper.radius,a,a+.56);
    }
    ctx.stroke();
  }
  ctx.restore();
}

// Sample by race time. Never connect strokes across a reset, fall or replay.
export function sampleWake(samples, racer, time) {
  const last = samples.at(-1);
  if (!racer || racer.jump || racer.fall || racer.eliminatedAt != null || racer.recoveryUntil > time) {
    samples.length = 0;
    return;
  }
  if (last && (time < last.time || Math.hypot(last.x-racer.x,last.y-racer.y) > 95)) samples.length = 0;
  while (samples.length && samples[0].time < time - .23) samples.shift();
  if (samples.length && time - last.time < 1/100) return;
  const speed = Math.hypot(racer.vx,racer.vy);
  const pad = time - (racer.speedPadAt ?? -Infinity) < .3 ||
    (racer.touchdown?.boosted && time - racer.touchdown.at < .25);
  const power = Math.max(0, Math.min(1, (speed-345)/240)) * (pad || racer.boosting ? 1 : .45);
  if (power || samples.at(-1)?.power) {
    samples.push({ time, x: racer.x, y: racer.y, angle: racer.angle, power, pad });
  }
}

export function paintWake(ctx, samples, time, color) {
  if (samples.length < 2) return;
  ctx.save();
  ctx.lineCap = "round";
  for (const side of [-1,1]) {
    let lastX, lastY;
    for (const p of samples) {
      const age = Math.max(0, 1-(time-p.time)/.23);
      const width = side * (11 + (1-age)*7);
      const x = p.x - Math.cos(p.angle)*9 - Math.sin(p.angle)*width;
      const y = p.y - Math.sin(p.angle)*9 + Math.cos(p.angle)*width;
      if (lastX !== undefined && p.power) {
        ctx.globalAlpha = age*p.power*.8;
        ctx.strokeStyle = p.pad ? "#e4ff75" : color;
        ctx.lineWidth = 1+age*3;
        ctx.beginPath();
        ctx.moveTo(lastX,lastY);
        ctx.lineTo(x,y);
        ctx.stroke();
      }
      lastX=x;
      lastY=y;
    }
  }
  ctx.restore();
}

// Fly a pair of cloth flags outside the shoulder on the last lap.
export function finishFlags(ctx, gate, radius, time) {
  ctx.save();
  ctx.translate(gate.x, gate.y);
  ctx.rotate(gate.angle);
  for (const side of [-1,1]) {
    ctx.save();
    ctx.scale(1, side);
    ctx.translate(0,radius+24);
    ctx.fillStyle="#091026";
    ctx.fillRect(-6,-6,12,78);
    ctx.fillStyle="#ffdd70";
    ctx.fillRect(-3,-4,6,74);
    const wave = x => Math.sin(x*.095-time*5+side) * Math.min(7,x*.2);
    for(let i=0;i<8;i++) {
      const x=i*9+3;
      const a=wave(x), b=wave(x+9);
      for(let j=0;j<5;j++) {
        const y=j*9+20;
        ctx.fillStyle=(i+j)%2?"#0c1731":"#fff7d9";
        ctx.beginPath();
        ctx.moveTo(x,y+a);
        ctx.lineTo(x+9.5,y+b);
        ctx.lineTo(x+9.5,y+9.5+b);
        ctx.lineTo(x,y+9.5+a);
        ctx.fill();
      }
    }
    ctx.restore();
  }
  ctx.restore();
}
