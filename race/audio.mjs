import { createDriveAudio } from "./drive-audio.mjs";
import { LAP_COUNT } from "./timing.mjs";

const SETTINGS_KEY = "slipstream-audio";
const pilotSounds = [
  { id: "nova", engine: 152 },
  { id: "ember", engine: 206 },
  { id: "moss", engine: 84 },
  { id: "violet", engine: 255 },
  { id: "pip", engine: 110 },
  { id: "sable", engine: 229 },
];

const DEFAULT_VOLUMES = { music: .36, effects: .65 };

function normalizeVolume(value, fallback) {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : fallback;
}

export function readAudioSettings(preferences) {
  try {
    const saved = JSON.parse(preferences(SETTINGS_KEY) ?? "{}");
    return {
      music: normalizeVolume(saved?.music, DEFAULT_VOLUMES.music),
      effects: normalizeVolume(saved?.effects, DEFAULT_VOLUMES.effects),
    };
  } catch {
    return { ...DEFAULT_VOLUMES };
  }
}

export function createRaceAudio(preferences) {
  const volumes = readAudioSettings(preferences);
  let context;
  let music;
  let effects;
  let noiseBuffer;
  let drive;
  let gateIndex = 0;
  let scene = "menu";
  let visible = true;
  let nextNote = 0;
  let noteIndex = 0;
  let eventState;
  let finalLap = false;
  let featured = null;
  let parts = [];

  function featurePilot(index) {
    if (featured === index) return;
    featured = index;
    if (!context) return;
    parts.forEach((part, i) => part.gain.setTargetAtTime(i === index ? 1 : 0, context.currentTime, .065));
  }

  function selectPilot(index) {
    if (!visible || !volumes.effects || scene !== "menu") return;
    unlock();
    if (!context) return;
    const now = context.currentTime + .01;
    const pilot = pilotSounds[index];
    switch (pilot.id) {
      case "nova":
        tone(effects, now, 195, .17, .19, "triangle", 392);
        tone(effects, now + .085, 587, .22, .15, "triangle", 784);
        break;
      case "ember":
        tone(effects, now, 740, .27, .10, "sine", 554);
        tone(effects, now + .075, 494, .37, .11, "sine", 440);
        tone(effects, now + .095, 1760, .25, .034);
        break;
      case "moss":
        for (const offset of [0, .105]) {
          tone(effects, now + offset, 156, .16, .22, "triangle", 61);
          noise(effects, now + offset, .1, .17, 740, "bandpass");
        }
        break;
      case "pip":
        tone(effects, now, 540, .09, .12, "square", 290);
        tone(effects, now + .11, 900, .08, .07, "square", 1060);
        break;
      case "sable":
        noise(effects, now, .24, .12, 2100, "bandpass");
        tone(effects, now, 225, .27, .12, "triangle", 987);
        break;
      case "violet":
        [659, 988, 1318, 1760].forEach((pitch, i) =>
          tone(effects, now + .045 * i, pitch, .135, .1, "sine", pitch * 1.03));
        break;
    }
  }

  function updateMix() {
    if (!context) return;
    const now = context.currentTime;
    const sceneLevel = scene === "race" ? .85 : scene === "pause" ? .30 : .66;
    music.gain.setTargetAtTime(volumes.music * sceneLevel, now, .07);
    effects.gain.setTargetAtTime(scene === "pause" ? 0 : volumes.effects * .82, now, .04);
  }

  function tone(bus, at, pitch, duration, volume, type = "sine", end = pitch) {
    const oscillator = context.createOscillator();
    const level = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(pitch, at);
    if (end !== pitch) oscillator.frequency.exponentialRampToValueAtTime(end, at + duration);
    level.gain.setValueAtTime(.0001, at);
    level.gain.linearRampToValueAtTime(volume, at + .012);
    level.gain.exponentialRampToValueAtTime(.0001, at + duration);
    oscillator.connect(level).connect(bus);
    oscillator.start(at);
    oscillator.stop(at + duration);
    oscillator.onended = () => { oscillator.disconnect(); level.disconnect(); };
  }

  function noise(bus, at, duration, volume, cutoff, type = "highpass") {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const level = context.createGain();
    source.buffer = noiseBuffer;
    filter.type = type;
    filter.frequency.value = cutoff;
    level.gain.setValueAtTime(volume, at);
    level.gain.exponentialRampToValueAtTime(.0001, at + duration);
    source.connect(filter).connect(level).connect(bus);
    source.start(at);
    source.stop(at + duration);
    source.onended = () => { source.disconnect(); filter.disconnect(); level.disconnect(); };
  }

  const chords = [[38, 45, 50, 53], [34, 41, 46, 50], [41, 48, 53, 57], [36, 43, 48, 55]];
  const bassline = [0, null, 2, null, 0, 0, 1, null, 0, null, 2, 1, 0, null, 1, null];
  const arpeggio = [null, 2, 3, null, null, 1, null, 3, null, 2, null, 1, null, 3, 2, null];
  const hz = midi => 440 * 2 ** ((midi - 69) / 12);

  // Both variations stay on the main theme’s 16-step clock and chord changes.
  const sprintLead = [2, null, null, 3, null, null, 1, null, 2, null, 3, null, null, 1, null, null];
  const cooldown = [3, null, null, null, null, 2, null, null, null, null, 1, null, 2, null, null, null];

  // Match each pilot's instrumental part to the existing bar and harmony.
  function playFeature(step, chord, at, beat) {
    const bus = parts[featured];
    if (!bus) return;
    const pitch = (degree, octave = 1) => hz(chord[degree] + 12 * octave);
    if (featured === 0) {
      // Nova • clipped brass stabs with a quick scoop into each attack.
      if (![0, 3, 6, 10, 12, 15].includes(step)) return;
      const f = pitch(step === 6 || step === 12 ? 3 : 2);
      tone(bus, at, f * .975, beat * 2.2, .119, "triangle", f);
      tone(bus, at, f * 2, beat * 1.65, .041, "square");
      tone(bus, at, pitch(1), beat * 2, .08, "triangle");
    } else if (featured === 1) {
      // Ember • sustained, vowel-shaped lead with a little pitch vibrato.
      if (![0, 3, 8, 11].includes(step)) return;
      const f = pitch([3, 2, 1, 2][[0, 3, 8, 11].indexOf(step)]);
      const duration = beat * (step % 8 ? 5 : 3);
      const voice = context.createOscillator();
      const envelope = context.createGain();
      const vibrato = context.createOscillator();
      const depth = context.createGain();
      voice.type = "triangle";
      voice.frequency.setValueAtTime(f * .93, at);
      voice.frequency.exponentialRampToValueAtTime(f, at + .08);
      vibrato.frequency.value = 5.6;
      depth.gain.value = 15;
      vibrato.connect(depth).connect(voice.detune);
      envelope.gain.setValueAtTime(0, at);
      envelope.gain.linearRampToValueAtTime(.148, at + .08);
      envelope.gain.linearRampToValueAtTime(.106, at + duration * .78);
      envelope.gain.linearRampToValueAtTime(0, at + duration + .06);
      voice.connect(envelope).connect(bus);
      for (const oscillator of [voice, vibrato]) {
        oscillator.start(at);
        oscillator.stop(at + duration + .07);
      }
      voice.onended = () => { for (const n of [voice, envelope, vibrato, depth]) n.disconnect(); };
      tone(bus, at, f * 3, duration, .04);
      tone(bus, at + .05, f * 2, duration, .052);
    } else if (featured === 2) {
      // Moss • low toms and the metallic snap of a workshop backbeat.
      if ([0, 3, 7, 8, 10, 14].includes(step)) tone(bus, at, 156, .29, .29, "sine", pitch(0, 0));
      if (step % 8 === 4) noise(bus, at, .24, .18, 1150, "bandpass");
      if (step % 4 === 2) {
        tone(bus, at, 790, .11, .047);
        tone(bus, at, 1253, .09, .029);
      }
    } else if (step % 2 === 0) {
      // Violet • glass mallets with a delayed answer.
      const f = pitch([1, 2, 3, 1, 2, 3, 2, 1][step / 2], 2);
      tone(bus, at, f, .43, .115);
      tone(bus, at, f * 3.01, .09, .043);
      tone(bus, at + beat, f * 2, .29, .046);
    }
  }

  function scheduleMusic() {
    if (!context || context.state !== "running" || !visible) return;
    const beat = scene === "race" ? .12 : .15;
    if (nextNote < context.currentTime) nextNote = context.currentTime + .04;
    while (nextNote < context.currentTime + .13) {
      const step = noteIndex % 16;
      const chord = chords[Math.floor(noteIndex / 16) % chords.length];
      const bass = bassline[step];
      const melody = arpeggio[step];
      if (volumes.music > 0) {
        if (step === 0) {
          for (const note of chord.slice(1)) tone(music, nextNote, hz(note + 12), beat * 15, .038, "sine");
        }
        if (scene === "menu" && featured !== null) playFeature(step, chord, nextNote, beat);
        if (scene === "results") {
          // Let the drums drop out for a softer reprise under the debrief.
          if (step === 0 || step === 8) tone(music, nextNote, hz(chord[step === 0 ? 0 : 1]), beat * 9, .115, "triangle");
          const note = cooldown[step];
          if (note !== null) {
            tone(music, nextNote, hz(chord[note] + 24), beat * 6, .085);
            tone(music, nextNote + beat * 1.5, hz(chord[note] + 12), beat * 4, .048, "triangle");
          }
        } else {
          if (bass !== null) tone(music, nextNote, hz(chord[bass]), beat * 1.4, .13, "triangle");
          if (melody !== null) tone(music, nextNote, hz(chord[melody] + 24), beat * 2.2, .053, "triangle");
        }
        if (scene === "race") {
          if (finalLap && sprintLead[step] !== null) {
            const pitch = hz(chord[sprintLead[step]] + 12);
            tone(music, nextNote, pitch, beat * 3.4, .085, "triangle", pitch * 1.004);
            tone(music, nextNote + beat, pitch * 2, beat * 2, .035);
          }
          if ([0, 6, 8, 14].includes(step)) tone(music, nextNote, 115, .21, .24, "sine", 42);
          if (step === 4 || step === 12) noise(music, nextNote, .14, .095, 1350, "bandpass");
          if (step % 2) noise(music, nextNote, .045, .04, 6500);
        }
      }
      nextNote += beat;
      noteIndex++;
    }
  }

  function unlock() {
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext || !visible) return;
    if (!context) {
      context = new AudioContext();
      music = context.createGain();
      effects = context.createGain();
      if (context.decodeAudioData) drive = createDriveAudio(context, effects);
      parts = pilotSounds.map((_, i) => {
        const part = context.createGain();
        part.gain.value = featured === i ? 1 : 0;
        part.connect(music);
        return part;
      });
      const output = context.createDynamicsCompressor();
      music.connect(output);
      effects.connect(output);
      output.connect(context.destination);

      noiseBuffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const samples = noiseBuffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      music.gain.value = 0;
      effects.gain.value = 0;
      updateMix();
      window.setInterval(scheduleMusic, 35);
    }
    if (context.state === "suspended") context.resume().catch(() => {});
  }

  function setVisible(value) {
    visible = value;
    if (!context) return;
    if (!visible) context.suspend().catch(() => {});
    else unlock();
  }

  function setScene(value) {
    if (value !== "race") drive?.stop();
    scene = value;
    updateMix();
  }

  function setVolume(channel, value) {
    volumes[channel] = normalizeVolume(value, volumes[channel]);
    if (!volumes.effects) drive?.stop();
    preferences(SETTINGS_KEY, JSON.stringify(volumes));
    updateMix();
  }

  function play(sound, pilot = 0) {
    if (!context || context.state !== "running" || !visible || !volumes.effects) return;
    const now = context.currentTime + .012;
    drive?.cue(sound, pilot);
    switch (sound) {
      case "browse":
        tone(effects, now, 920, .065, .092, "sine", 680);
        break;
      case "open":
        tone(effects, now, 330, .13, .14, "triangle", 660);
        tone(effects, now + .045, 990, .14, .06);
        break;
      case "empty":
        tone(effects, now, 184, .21, .15, "triangle", 78);
        noise(effects, now, .24, .085, 2600, "bandpass");
        break;
      case "cyan":
      case "amber":
        tone(effects, now, 490, .17, .15, "triangle", sound === "cyan" ? 980 : 245);
        break;
      case "final-lap":
        [659, 784, 988, 1318].forEach((pitch, i) => tone(effects, now + i * .074, pitch, .31, .17, "triangle"));
        tone(effects, now, 165, .5, .2, "sine", 330);
        break;
      case "count": tone(effects, now, 392, .14, .25, "triangle"); break;
      case "go": tone(effects, now, 660, .26, .25, "triangle", 880); break;
      case "gate": tone(effects, now, [587, 659, 784, 659][gateIndex++ % 4], .091, .105); break;
      case "sector":
        tone(effects, now, 660, .15, .19, "triangle");
        tone(effects, now + .10, 880, .19, .17, "triangle");
        break;
      case "lap":
        [523, 659, 784].forEach((pitch, index) => tone(effects, now + index * .085, pitch, .27, .19, "triangle"));
        break;
      case "finish":
        [523, 659, 784, 1047].forEach((pitch, index) => tone(effects, now + index * .12, pitch, .45, .22, "triangle"));
        break;
      case "record":
        [587, 740, 880, 1175, 1480].forEach((pitch, index) => tone(effects, now + index * .09, pitch, .40, .21, "triangle"));
        tone(effects, now + .27, 294, .55, .13, "sine");
        break;
      case "missed":
        tone(effects, now, 490, .21, .25, "triangle", 245);
        tone(effects, now + .18, 245, .24, .19, "sine");
        break;
      case "boost":
        noise(effects, now, .36, .11, 1100, "bandpass");
        tone(effects, now, pilotSounds[pilot].engine, .32, .16, "triangle", pilotSounds[pilot].engine * 2.65);
        tone(effects, now + .045, 104, .25, .12, "sine", 53);
        break;
      case "speed-pad":
        tone(effects, now, 290, .18, .19, "triangle", 690);
        tone(effects, now + .06, 585, .21, .12, "sine", 990);
        break;
      case "takeoff":
        tone(effects, now, 114, .22, .21, "triangle", 285);
        tone(effects, now, 85, .17, .18, "sine", 46);
        break;
      case "landing":
        noise(effects, now, .13, .10, 510, "bandpass");
        tone(effects, now, 126, .31, .29, "sine", 42);
        noise(effects, now + .06, .21, .065, 1800, "bandpass");
        break;
      case "charge":
        tone(effects, now, 185, .40, .22, "sine", 370);
        tone(effects, now + .04, 370, .34, .15, "triangle", 740);
        break;
      case "pickup":
        [659, 988, 1318].forEach((pitch, index) => tone(effects, now + index * .065, pitch, .25, .23, "triangle"));
        break;
      case "hazard": tone(effects, now, 270, .2, .18, "triangle", 115); break;
      case "scrape": noise(effects, now, .14, .22, 1800, "bandpass"); break;
      case "impact":
      case "knockout":
        noise(effects, now, sound === "knockout" ? .52 : .27, .36, 980, "lowpass");
        tone(effects, now, 138, .32, .38, "triangle", 35);
        if (sound === "knockout") noise(effects, now + .06, .22, .19, 2600);
        break;
    }
  }

  function beginRace() {
    drive?.stop();
    gateIndex = 0;
    finalLap = false;
    eventState = { countdown: "", crossed: 0, sectorAt: 0, laps: 0, impactAt: -Infinity, boosting: false,
      recharging: false, missedGate: false, pickupReady: 0, trailUntil: 0, speedPadAt: -Infinity, airborne: false };
    setScene("race");
  }

  function updateRace(countdown, player, confirmed, ended, rivals = []) {
    const previous = eventState;
    if (!previous || previous.done || scene !== "race") return;
    if (ended) {
      previous.done = true;
      drive?.stop();
      if (player.eliminatedAt !== null) play("knockout");
      return;
    }
    if (visible && volumes.effects) drive?.update(player, rivals);
    finalLap = confirmed.laps === LAP_COUNT - 1;
    if (countdown && countdown !== previous.countdown) play(countdown === "GO" ? "go" : "count");
    if (confirmed.impactAt !== null && confirmed.impactAt > previous.impactAt) {
      play(confirmed.impactSeverity === 1 ? "scrape" : "impact");
    } else if (confirmed.missedGate && !previous.missedGate) play("missed");
    else if (confirmed.laps > previous.laps) play(finalLap ? "final-lap" : "lap");
    else if ((confirmed.lastSector?.elapsed ?? 0) > previous.sectorAt) play("sector");
    else if (confirmed.crossed > previous.crossed) play("gate");
    if (previous.polarity && confirmed.polarity && confirmed.polarity !== previous.polarity) play(confirmed.polarity);
    if (previous.boosting && !player.boosting && player.energy === 0 &&
        (confirmed.impactAt ?? -Infinity) === previous.impactAt) play("empty");
    if (player.boosting && !previous.boosting) play("boost", player.pilot);
    if (player.recharging && !previous.recharging) play("charge");
    if (confirmed.speedPadAt != null && confirmed.speedPadAt > previous.speedPadAt) play("speed-pad");
    const airborne = Boolean(confirmed.jump);
    if (airborne && !previous.airborne) play("takeoff");
    if (!airborne && previous.airborne && !confirmed.fall && confirmed.recoveryUntil <= confirmed.elapsed) play("landing");
    if (confirmed.pickupReady > previous.pickupReady) play("pickup");
    if (confirmed.trailUntil > previous.trailUntil) play("hazard");
    Object.assign(previous, {
      countdown, polarity: confirmed.polarity, crossed: confirmed.crossed, sectorAt: confirmed.lastSector?.elapsed ?? 0, laps: confirmed.laps,
      impactAt: confirmed.impactAt ?? previous.impactAt, missedGate: confirmed.missedGate,
      boosting: player.boosting, recharging: player.recharging, pickupReady: confirmed.pickupReady, trailUntil: confirmed.trailUntil,
      speedPadAt: confirmed.speedPadAt ?? previous.speedPadAt, airborne,
    });
  }

  return { volumes, featurePilot, selectPilot, unlock, setVisible, setVolume, setScene, beginRace, updateRace, play };
}
