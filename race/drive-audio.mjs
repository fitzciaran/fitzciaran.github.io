// Seconds in drive.wav. Each one-shot has a short silent guard after its tail.
const clips = {
  engine: [0, 4.5], boost: [4.55, 1.32], rush: [5.92, 1.28],
  // Start further into the flyby so its crest falls near the jump apex.
  lift: [6.25, .76], thump: [7.25, .47], crack: [7.77, .68], clash: [8.5, .7],
  slam: [9.25, 1.18], charge: [10.48, .99], zap: [11.52, 1.14],
};

export function createDriveAudio(context, bus) {
  let bank, motor, lastPass = -Infinity;
  let crash = 0;
  const last = new Map();
  const pitch = [1, 1.14, .8, 1.26, .9, 1.21];
  const nearby = new Set();

  // A slow connection or missing file must never hold up the race.
  fetch(new URL("./drive.wav", import.meta.url))
    .then(response => response.ok ? response.arrayBuffer() : null)
    .then(data => data && context.decodeAudioData(data))
    .then(buffer => { bank = buffer; })
    .catch(() => { /* The synthesized cues work independently. */ });

  function voice(name, volume, rate, pan = 0) {
    const [offset, length] = clips[name];
    const source = context.createBufferSource();
    source.buffer = bank;
    source.playbackRate.value = rate;
    const gain = context.createGain();
    gain.gain.value = volume;
    if (name === "lift") {
      const now = context.currentTime;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(volume, now + .045);
      gain.gain.setValueAtTime(volume, now + .25);
      gain.gain.linearRampToValueAtTime(0, now + .365);
    }
    source.connect(gain);
    const stereo = pan && context.createStereoPanner ? context.createStereoPanner() : null;
    if (stereo) {
      stereo.pan.value = pan;
      gain.connect(stereo).connect(bus);
    } else gain.connect(bus);
    source.onended = () => { source.disconnect(); gain.disconnect(); stereo?.disconnect(); };
    if (name === "engine") {
      source.loop = true;
      source.loopStart = offset;
      source.loopEnd = offset + length;
      source.start();
    } else source.start(context.currentTime, offset, length);
    return { source, gain: gain.gain };
  }

  function cue(event, pilot) {
    if (!bank) return;
    const now = context.currentTime;
    if (now - (last.get(event) ?? -Infinity) < (event === "boost" ? .80 : event === "charge" ? .72 : .18)) return;
    last.set(event, now);
    const rate = .93 + Math.random() * .14;
    switch (event) {
      case "go": voice("thump", .4, 1); break;
      case "boost": voice("boost", .175, rate * pitch[pilot] * 1.42); break;
      case "takeoff": voice("lift", .23, rate * 1.55); break;
      case "landing": voice("thump", .65, rate * .76); break;
      case "impact": voice(["crack", "clash", "slam"][crash++ % 3], .44, rate); break;
      case "scrape": voice("crack", .13, rate * 1.65); break;
      case "knockout": voice("slam", .72, .68); break;
      case "charge": voice("charge", .115, rate * 1.28); break;
      case "hazard": voice("zap", .49, rate * 1.25); break;
      case "record": voice("slam", .32, 1.4); break;
      case "finish": voice("rush", .34, 1.48); break;
      case "open": voice("thump", .36, 1.7); break;
    }
  }

  function update(player, rivals) {
    if (!bank) return;
    const now = context.currentTime;
    const speed = Math.min(1, Math.hypot(player.vx, player.vy) / 550);
    const rate = (pitch[player.pilot] ?? 1) * (.63 + speed * .74 + (player.boosting ? .16 : 0));
    motor ??= voice("engine", 0, rate);
    motor.source.playbackRate.setTargetAtTime(rate, now, .11);
    motor.gain.setTargetAtTime(player.jump ? .03 : .036 + speed * .102, now, .12);
    // Hysteresis keeps a rival driving alongside from firing a sound every frame.
    for (const other of rivals) {
      const dx = other.x - player.x, dy = other.y - player.y;
      const distance = Math.hypot(dx, dy);
      if (distance > 195) nearby.delete(other.slot);
      if (distance > 117 || nearby.has(other.slot) || other.eliminatedAt != null || other.finish != null) continue;
      nearby.add(other.slot);
      const closing = -(dx * (other.vx - player.vx) + dy * (other.vy - player.vy)) / Math.max(distance, 1);
      if (closing < 100 || now - lastPass < .8) continue;
      voice("rush", .29, 1.7 + Math.min(.9, closing / 500), Math.max(-.8, Math.min(.8, dx / 65)));
      lastPass = now;
    }
  }

  function stop() {
    nearby.clear();
    last.clear();
    lastPass = -Infinity;
    if (!motor) return;
    motor.gain.setTargetAtTime(0, context.currentTime, .036);
    motor.source.stop(context.currentTime + .2);
    motor = null;
  }
  return { update, stop, cue };
}
