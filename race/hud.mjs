import { loadRacePortraits } from "./portrait-cels.mjs";
import { speechCues } from "./portrait-faces.mjs";
import { createRaceRadio, radioText } from "./radio.mjs";
import { movingBackwards } from "./checkpoints.mjs";
import { approachingLane, chargingBridge, jumpApproach } from "./mission-physics.mjs";
import { OVERDRIVE_BOOST_FACTOR, raceEnded, SPEED_PAD_FACTOR } from "./circuit.mjs";
import { biggestCheckpointLoss, lostStretch } from "./ghost.mjs";
import { statsForPilot } from "./pilots.mjs";
import { drawPortrait, drawSpeakingPortrait, drawPortraitStatic, pilots, staticLastFrame } from "./portraits.mjs";
import { raceOrder } from "./session.mjs";
import { bestSectors, displayMilliseconds, displayTime, splitComparison, LAP_COUNT, medalFor, medalTargets, SECTOR_COUNT } from "./timing.mjs";

function displaySeconds(seconds) {
  return seconds === null ? "—" : Math.max(0, seconds).toFixed(3) + " s";
}

function displayDelta(element, seconds, compact = false) {
  const rounded = seconds === null ? null : Math.round(seconds * 1000);
  const text = rounded === null ? "—" :
    (rounded < 0 ? "−" : rounded > 0 ? "+" : "") + (compact ? (Math.abs(rounded) / 1000).toFixed(3) : displaySeconds(Math.abs(rounded) / 1000));
  if (element.textContent !== text) element.textContent = text;
  element.dataset.delta = rounded < 0 ? "ahead" : rounded > 0 ? "behind" : "";
}

export function fillMedalTargets(list, course, earned) {
  const document = list.ownerDocument;
  list.replaceChildren(...medalTargets(course).map(target => {
    const item = document.createElement("li");
    const name = document.createElement("strong");
    name.textContent = target.name;
    const time = document.createElement("span");
    time.textContent = displayTime(target.time);
    if (target.name === earned) item.classList.add("earned");
    item.append(name, time);
    return item;
  }));
}

export function showGhostSplits(panel, course, playerTimes, ghostTimes, ghostLabel) {
  const table = panel.querySelector("table");
  const gates = course.gates.length;
  const finish = course.open ? gates - 1 : gates * LAP_COUNT;
  panel.open = false;
  panel.hidden = !ghostLabel || !playerTimes.length;
  panel.querySelector("caption").textContent = ghostLabel ?? "";
  const checkpointLabel = index => {
    if (index === 0) return "Start";
    if (index === finish) return "Finish";
    if (course.open) return "Checkpoint " + index;
    if (index % gates === 0) return "Lap " + index / gates + " finish";
    return "Lap " + (Math.floor(index / gates) + 1) + " · Gate " + index % gates;
  };
  const loss = panel.hidden ? null : biggestCheckpointLoss(playerTimes, ghostTimes);
  const summary = panel.querySelector("summary");
  const showLoss = loss?.ms >= 50;
  const stretch = showLoss && lostStretch(course, loss.index);
  const text = showLoss
    ? "Biggest loss · " + checkpointLabel(loss.index) + " · +" + displaySeconds(loss.ms / 1000)
    : "Ghost checkpoint splits";
  summary.replaceChildren(text);
  if (stretch) {
    const map = document.getElementById("loss-map").content.firstElementChild.cloneNode(true);
    const { x, y, width, height } = course.bounds;
    map.setAttribute("viewBox", [x, y, width, height].join(" "));
    const points = path => path.map(p => p.x + "," + p.y).join(" ");
    map.querySelector("polygon").setAttribute("points", points(course.centerline));
    map.querySelector("polyline").setAttribute("points", points(stretch));
    const gate = stretch.at(-1);
    map.querySelector("circle").setAttribute("cx", gate.x);
    map.querySelector("circle").setAttribute("cy", gate.y);
    summary.prepend(map);
  }
  table.tBodies[0].replaceChildren(...(panel.hidden ? [] : playerTimes.map((time, index) => {
    const row = table.ownerDocument.createElement("tr");
    const label = table.ownerDocument.createElement("th");
    label.scope = "row";
    label.textContent = checkpointLabel(index);
    row.append(label);
    row.insertCell().textContent = displayMilliseconds(time);
    const target = ghostTimes[index];
    displayDelta(row.insertCell(), target === undefined ? null : (time - target) / 1000);
    return row;
  })));
}

function rampCue({ state, gap, minimum }) {
  if (state === "ready") return "Jump ready";
  if (state === "align") return "Straighten for landing";
  if (state === "short") return "Boost to " + minimum + " u/s";
  if (state === "bypass") return gap.bridgeSpeed ? "Charging bridge" : "Ground route";
  if (!gap.width) return "Jump · " + minimum + " u/s";
  return (gap.bridgeSpeed ? "Left charge" : "Left safe") + " · Right jump";
}

export function createRaceHud(document, key) {
  const el = id => document.getElementById(id);
  let radio, lastCall, radioSpeech;
  let backwardsSince = null;
  let countdownShown = "";
  let previousStandings = "";
  let previousPortrait = "";
  let poseBegan = 0, lastPaint = -Infinity;
  let previousStaticFrame = -1;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const touch = window.matchMedia("(pointer: coarse)");

  function countdown(value) {
    if (value === countdownShown) return;
    countdownShown = value;
    el("countdown").textContent = value;
    el("countdown").dataset.go = value === "GO";
    el("countdown").hidden = value === "";
  }

  function start(multiplayer, hasGhost, course, speedrun = false, arcade = false) {
    const mission = course.open;
    radio = createRaceRadio();
    loadRacePortraits();
    lastCall = undefined;
    el("race-radio").hidden = true;
    backwardsSince = null;
    el("lap-progress").hidden = mission;
    el("lap-progress").firstElementChild.style.transform = "scaleX(0)";
    el("pause-course").textContent = course.name;
    el("pause-tip").textContent = course.description;
    countdown("");
    previousStandings = "";
    previousPortrait = "";
    el("standings").replaceChildren();
    el("results").hidden = true;
    el("hud").hidden = false;
    el("hud").inert = false;
    el("split").hidden = true;
    el("gate-warning").hidden = true;
    el("gate-warning").textContent = "";
    el("position-data").hidden = !multiplayer && !arcade;
    el("lap-data").hidden = Boolean(mission);
    el("sector-data").hidden = Boolean(mission);
    el("mission-gates-data").hidden = !mission;
    el("mission-run-data").hidden = !speedrun;
    el("mission-hint").hidden = !mission && !course.gaps.length;
    el("mission-ability").hidden = !course.zones.length && !course.shutters.length;
    el("drag-telemetry").hidden = !course.dragTest;
    el("mission-polarity").hidden = !course.zones.length;
    el("mission-phase").hidden = !course.shutters.length;
    el("pause-title").textContent = mission ? "Mission paused" : "Time trial paused";
    if (arcade) el("pause-title").textContent = "Arcade paused";
    el("pause-restart").textContent = arcade ? "Restart race" : "Restart trial";
    el("pause").setAttribute("aria-label", arcade ? "Pause race" : "Pause time trial");
    el("pause").title = arcade ? "Pause race (Esc)" : "Pause time trial (Esc)";
    el("hazard").hidden = !multiplayer && !arcade;
    el("power-status").hidden = true;
    el("ghost-data").hidden = !hasGhost;
    displayDelta(el("ghost-gap"), null);
    el("restart").hidden = multiplayer;
    el("pause").hidden = multiplayer;
    el("live-exit").hidden = !multiplayer;
  }

  function hide() {
    countdown("");
    el("hud").hidden = true;
    el("results").hidden = true;
  }

  function replay({ disabled, message }) {
    el("again").disabled = disabled;
    el("results-notice").textContent = message;
  }

  function showResults(player, record, practice, multiplayer, course, achievements) {
    const newRace = Boolean(achievements?.race);
    const newLap = Boolean(achievements?.lap);
    el("hud").hidden = true;
    el("finish-stat").classList.toggle("new-record", newRace);
    el("lap-stat").classList.toggle("new-record", newLap);
    el("race-record-badge").hidden = !newRace;
    el("lap-record-badge").hidden = !newLap;
    el("results-track").textContent = course.name;
    const eliminated = player.eliminatedAt !== null;
    el("results-title").textContent = eliminated ? "Knocked out" : practice ? "Practice finish" : "Race complete";
    const knockout = el("knockout-result");
    knockout.hidden = !eliminated;
    if (eliminated) {
      const source = { wall: "Wall impact", ship: "Ship collision", trail: "Trail hit" }[player.eliminatedBy];
      knockout.textContent = source + " at " + displayTime(player.eliminatedAt) + " with no energy left.";
    }
    el("results").hidden = false;
    el("hud").inert = true;
    el("final-time").textContent = eliminated ? "DNF" : displayTime(player.finish);
    el("best-lap").textContent = displayTime(player.bestLap);
    const personalBest = el("personal-best");
    personalBest.hidden = record === null;
    personalBest.querySelector("dd").textContent = displayTime(record?.finish ?? null);
    const personalBestLap = el("personal-best-lap");
    personalBestLap.hidden = record === null;
    personalBestLap.querySelector("dd").textContent = displayTime(record?.lap?.duration ?? null);
    el("standings-section").hidden = !multiplayer || practice;
    el("medals").hidden = multiplayer || eliminated;
    if (!multiplayer && !eliminated) {
      const medal = medalFor(player.finish, course);
      if (medal) el("results-title").textContent = medal + " medal";
      el("medal-result").textContent = "Time trial targets";
      fillMedalTargets(el("medal-targets"), course, medal);
    }
    el("lap-breakdown").closest("table").hidden = player.lapTimes.length === 0;
    const combined = bestSectors(player.lapTimes);
    const potential = el("sector-potential");
    potential.hidden = player.lapTimes.length < 2;
    if (!potential.hidden) {
      const gain = player.bestLap - combined.duration;
      potential.textContent = "Best sectors combined · " + displayTime(combined.duration) +
        (gain >= .001 ? " · " + displaySeconds(gain) + " quicker than your best lap" : " · Matches your best lap");
    }
    const recordLapIndex = newLap ? player.lapTimes.findIndex(lap => lap.duration === player.bestLap) : -1;
    el("lap-breakdown").replaceChildren(...player.lapTimes.map((lap, index) => {
      const row = document.createElement("tr");
      const label = document.createElement("th");
      label.scope = "row";
      label.textContent = String(index + 1);
      row.append(label);
      lap.sectors.forEach((seconds, sector) => {
        const cell = row.insertCell();
        cell.textContent = seconds.toFixed(3);
        if (!potential.hidden && seconds.toFixed(3) === combined.sectors[sector].toFixed(3)) {
          cell.className = "best-sector";
          cell.setAttribute("aria-label", cell.textContent + " seconds, best sector");
        }
      });
      row.insertCell().textContent = displayTime(lap.duration);
      if (lap.duration === player.bestLap) row.classList.add("fastest-lap");
      if (index === recordLapIndex) {
        row.classList.add("record-lap");
        const badge = document.createElement("span");
        badge.className = "record-badge";
        badge.textContent = "Record";
        row.lastElementChild.append(badge);
      }
      return row;
    }));
    el("results").scrollTop = 0;
  }

  function updateTiming(player, elapsed, referenceLap, course, runTime, ghostTimes) {
    const finish = player.laps === LAP_COUNT;
    const clock = player.finish ?? player.eliminatedAt ?? elapsed;
    const finalLap = player.lapTimes.at(-1);
    const sector = finish ? SECTOR_COUNT : Math.min(player.sectorTimes.length + 1, SECTOR_COUNT);
    el("time").textContent = displayTime(clock);
    if (course.open) {
      el("mission-gates").textContent = Math.max(0, player.crossed - 1) + " / " + (course.gates.length - 1);
      if (runTime !== null) el("mission-run-time").textContent = displayTime(runTime);
      return;
    }
    el("lap-data").dataset.final = player.laps === LAP_COUNT - 1;
    el("lap").textContent = Math.min(player.laps + 1, LAP_COUNT) + " / " + LAP_COUNT;
    el("sector").textContent = sector + " / " + SECTOR_COUNT;
    el("lap-time").textContent = displayTime(finish ? finalLap?.duration ?? null :
      player.lapStart === null ? null : clock - player.lapStart);
    el("sector-time").textContent = displaySeconds(finish ? player.lastSector?.duration ?? null :
      player.sectorStart === null ? null : clock - player.sectorStart);

    const fraction = (player.progress - player.laps * course.length) / course.length;
    el("lap-progress").firstElementChild.style.transform = "scaleX(" +
      (finish ? 1 : Math.max(0, Math.min(1, fraction))) + ")";

    const split = player.lastSector;
    const panel = el("split");
    const lapEnd = split?.sector === SECTOR_COUNT;
    panel.hidden = !split || raceEnded(player) || elapsed - split.elapsed > (lapEnd ? 2 : 1.5);
    if (panel.hidden) return;
    const { duration, bestDelta, ghostDelta } = splitComparison(player, referenceLap, ghostTimes);
    panel.dataset.lap = lapEnd;
    const nextLap = split.lap + 1 === LAP_COUNT ? "Final lap" : "Lap " + (split.lap + 1);
    const label = lapEnd ? nextLap + " · Previous" : "Sector " + split.sector;
    if (el("split-sector").textContent !== label) el("split-sector").textContent = label;
    const time = lapEnd ? displayTime(duration) : displaySeconds(duration);
    if (el("split-time").textContent !== time) el("split-time").textContent = time;
    el("split-best-row").hidden = bestDelta === null;
    el("split-ghost-row").hidden = ghostDelta === null;
    displayDelta(el("split-best"), bestDelta);
    displayDelta(el("split-ghost"), ghostDelta);
  }

  function updatePilot(player, elapsed, now) {
    const pilot = pilots[player.pilot] ?? pilots[0];
    const signalLost = player.eliminatedAt !== null;
    const age = player.impactAt === null ? Infinity : Math.max(0, elapsed - player.impactAt);
    const heavy = player.impactSeverity === 2 && age < .95;
    const light = player.impactSeverity === 1 && age < .43;
    const recovering = heavy || player.recoveryUntil > elapsed;
    const cheer = player.finish != null || (player.lastSector?.sector === SECTOR_COUNT && elapsed - player.lastSector.elapsed < 1.15);
    const landingAge = elapsed - (player.touchdown?.at ?? -Infinity);
    const launch = player.touchdown?.boosted && landingAge >= 0 && landingAge < .7;
    const pad = player.speedPadAt != null && elapsed - player.speedPadAt < .65;
    const burst = launch || pad || player.boosting;
    const mood = signalLost ? "signal-lost" : recovering ? "wreck" : light ? "scrape" : cheer ? "pose" : burst ? "boost" : "idle";
    const portrait = el("race-portrait");
    const signature = pilot.name + mood + reduceMotion.matches + (player.finish != null);
    if (signature !== previousPortrait) {
      poseBegan = now;
      el("race-pilot-name").textContent = pilot.name;
      el("race-pilot-role").textContent = signalLost ? "Signal lost" : mood === "pose" ? (player.finish != null ? "Finish!" : "Lap clear") : pilot.role;
      portrait.parentElement.dataset.mood = mood;
    }
    if (signalLost) {
      const frame = reduceMotion.matches ? 0 : Math.min(staticLastFrame, Math.floor(Math.max(0, elapsed - player.eliminatedAt) * 12));
      if (signature !== previousPortrait || frame !== previousStaticFrame) drawPortraitStatic(portrait, frame);
      previousStaticFrame = frame;
    } else if (signature !== previousPortrait || (!reduceMotion.matches && now - lastPaint >= 1000/30)) {
      lastPaint = now;
      const reactionAge = heavy || light ? age : mood === "wreck" ? Math.max(0, elapsed + 1.2 - player.recoveryUntil) : 0;
      // Start each gesture at its first frame, even late in a race.
      const speed = Math.hypot(player.vx, player.vy);
      const bank = speed > 50 ? Math.sin(player.angle - Math.atan2(player.vy, player.vx)) : 0;
      const compression = landingAge >= 0 && landingAge < .32
        ? Math.sin(landingAge * 26) * Math.exp(-landingAge * 9) : 0;
      drawPortrait(portrait, player.pilot, reduceMotion.matches ? null : (now - poseBegan) / 1000,
        mood, reactionAge, bank, compression);
    }
    previousPortrait = signature;
    const charge = el("energy-level");
    charge.value = player.energy;
    el("energy-percent").textContent = Math.round(player.energy * 100) + "%";
    charge.parentElement.dataset.empty = player.energy === 0;
    charge.parentElement.dataset.active = player.boosting;
    charge.parentElement.dataset.charging = player.recharging;
    const boostStatus = el("boost-status");
    const blocked = elapsed < player.energyBlockedUntil;
    const empty = player.energy === 0;
    el("speed-arc").dataset.burst = burst ? "true" : "false";
    boostStatus.hidden = !burst && !player.recharging && !blocked && !empty;
    boostStatus.textContent = launch ? "Landing boost" : pad ? "Speed pad" : player.boosting ? (player.boostOnly ? "Overdrive" : "Boost") : player.recharging ? "Charging" : empty ? "Empty" : "Regen paused";
    boostStatus.dataset.blocked = !burst && (blocked || empty);
    el("boost-shortcut").hidden = !boostStatus.hidden;
  }

  function updateRadio(player, rivals, elapsed, position, arcade) {
    const panel = el("race-radio");
    const call = radio(player, rivals, elapsed, position);
    panel.hidden = !call;
    if (!call) return;
    if (call !== lastCall) {
      const [headline, line] = radioText(call, arcade);
      radioSpeech = speechCues(line);
      el("radio-call").textContent = headline;
      el("radio-line").textContent = line;
      panel.style.setProperty("--team", pilots[call.speaker.pilot].color);
      panel.dataset.type = call.type;
    }
    if (call !== lastCall || !reduceMotion.matches) {
      const age = reduceMotion.matches ? null : elapsed - call.at;
      const mood = ["lost", "final", "closing"].includes(call.type) ? "pose" : "uneasy";
      drawSpeakingPortrait(el("radio-portrait"), call.speaker.pilot, age, mood, radioSpeech);
    }
    lastCall = call;
  }

  function update({ player, rivals, elapsed, multiplayer, arcade, connectionNotice, referenceLap, now, course, pickupAge, ghostGap, runTime, ghostTimes = [] }) {
    updateTiming(player, elapsed, referenceLap, course, runTime, ghostTimes);
    if (course.open || course.gaps.length) {
      const hint = el("mission-hint");
      const approach = elapsed > 0 && jumpApproach(course, player);
      const message = player.fall ? player.fall.reason : player.jump ? "Airborne" :
        chargingBridge(course, player) ? "Charge bridge · Slow lane" :
        elapsed < player.missionHintUntil ? player.missionHint : approach ? rampCue(approach) :
          course.open ? course.description : "";
      if (hint.textContent !== message) hint.textContent = message;
      hint.dataset.approach = approach?.state ?? "";
    }
    if (course.open) {
      if (course.dragTest) {
        const accel = Math.round(player.acceleration);
        const aboveLimit = Math.hypot(player.vx, player.vy) > statsForPilot(player.pilot, player.setup).topSpeed;
        const hint = el("mission-hint");
        if (player.driveMode === "Boost only") hint.textContent = "Boost alone · Highest speed limit";
        else if (aboveLimit && player.driveMode === "Coast") hint.textContent = "Coasting · Carrying speed";
        else if (aboveLimit && player.driveMode !== "Brake") hint.textContent = "Engine braking · Release the accelerator";
        el("drag-telemetry").textContent = player.driveMode + " · " + (accel > 0 ? "+" : "") + accel +
          " u/s² · Peak " + Math.round(player.peakSpeed) + " u/s";
      }
    }
    const ability = el("mission-ability");
    if (course.zones.length) {
      const polarity = player.polarity === "amber" ? "Amber −" : "Cyan +";
      const lane = approachingLane(course, player.progress);
      const change = lane && lane.polarity !== player.polarity;
      ability.dataset.polarity = player.polarity;
      const upcoming = change ? " → " + (lane.polarity === "amber" ? "Amber −" : "Cyan +") : "";
      ability.textContent = polarity + (player.polarityMismatch ? " · Mismatch" : upcoming) +
        (touch.matches ? (change ? " · Switch" : "") : " · " + key("polarity"));
    } else if (course.shutters.length) {
      const wait = player.phaseReadyAt - elapsed;
      ability.dataset.polarity = "";
      ability.textContent = elapsed < player.phaseUntil ? "Phased" : wait > 0 ? "Phase " + wait.toFixed(1) + " s" :
        touch.matches ? "Phase ready" : "Phase ready · " + key("phase");
      el("mission-phase").disabled = wait > 0;
    }
    if (!el("ghost-data").hidden) displayDelta(el("ghost-gap"), ghostGap, true);
    const warning = el("gate-warning");
    if (movingBackwards(player, course)) backwardsSince ??= elapsed;
    else backwardsSince = null;
    const backwards = backwardsSince !== null && elapsed - backwardsSince >= .38;
    warning.hidden = !(player.missedGate || backwards) || raceEnded(player);
    const hint = warning.hidden ? "" : (backwards ? "Wrong way" : "Route interrupted") +
      " · " + (touch.matches ? "Tap Reset" : key("reset") + " to reset");
    if (warning.textContent !== hint) warning.textContent = hint;
    updatePilot(player, elapsed, now);
    const speed = Math.hypot(player.vx, player.vy);
    el("speed").firstChild.textContent = Math.round(speed) + " ";
    const gaugeMax = statsForPilot(player.pilot, player.setup).boostSpeed * (course.speedPads.length ? SPEED_PAD_FACTOR : OVERDRIVE_BOOST_FACTOR);
    el("speed-arc").style.strokeDasharray = Math.min(100, speed * 100 / gaugeMax) + " 100";
    const status = el("power-status");
    status.hidden = !player.armed && player.trailUntil <= elapsed;
    status.dataset.collected = pickupAge >= 0 && pickupAge < .75;
    const hazard = el("hazard-label");
    const hazardLabel = player.armed ? "Trail armed" : "Trail active";
    if (hazard.textContent !== hazardLabel) hazard.textContent = hazardLabel;
    el("hazard-shortcut").hidden = !player.armed;
    el("hazard").disabled = !player.armed || raceEnded(player);
    el("boost").disabled = raceEnded(player);
    const notice = el("race-notice");
    const message = player.eliminatedAt !== null ? "Knocked out" : connectionNotice ||
      (player.recoveryUntil > elapsed && player.wrecks ? "Checkpoint reset" : player.offTrack ? "Track edge" : "");
    if (notice.textContent !== message) notice.textContent = message;

    const standings = multiplayer ? raceOrder(player, rivals) : null;
    const position = standings ? standings.indexOf(player) + 1 : 1;
    if (!course.open) updateRadio(player, rivals, elapsed, position, arcade);
    if (!multiplayer) return;
    el("position").textContent = position + " / " + standings.length;
    el("position-data").dataset.leading = position === 1 && player.eliminatedAt === null;
    if (!raceEnded(player)) return;
    el("standings-title").textContent = arcade ? "Order at the flag" : "Standings";
    const entries = standings.map(racer => ({
      name: racer.name + (arcade && racer === player ? " (You)" : ""),
      score: racer.eliminatedAt !== null ? "Knocked out" : racer.finish !== null ? displayTime(racer.finish) :
        arcade ? "Lap " + (racer.laps + 1) : "Racing",
    }));
    const signature = JSON.stringify(entries);
    if (signature === previousStandings) return;
    previousStandings = signature;
    el("standings").replaceChildren(...entries.map((entry, index) => {
      const item = document.createElement("li");
      const racer = standings[index];
      item.classList.toggle("local-finish", racer === player);
      item.style.setProperty("--team", pilots[racer.pilot]?.color ?? "#c4d4e5");
      if (arcade) {
        const face = document.createElement("canvas");
        face.setAttribute("aria-hidden", "true");
        const label = document.createElement("span");
        label.textContent = entry.name;
        const timing = document.createElement("span");
        timing.textContent = entry.score;
        item.append(face,label,timing);
        drawPortrait(face,racer.pilot,null,racer.eliminatedAt != null ? "wreck" : index === 0 ? "pose" : "idle");
      } else item.textContent = entry.name + " · " + entry.score;
      return item;
    }));
  }

  return { countdown, start, hide, replay, showResults, update };
}
