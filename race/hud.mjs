import { OVERDRIVE_BOOST_FACTOR, raceEnded, SPEED_PAD_FACTOR } from "./circuit.mjs";
import { biggestCheckpointLoss } from "./ghost.mjs";
import { statsForPilot } from "./pilots.mjs";
import { drawPortrait, drawPortraitStatic, pilots, staticLastFrame } from "./portraits.mjs";
import { raceOrder } from "./session.mjs";
import { bestTimedLap, displayMilliseconds, displayTime, goldSplit, LAP_COUNT, medalFor, medalTargets, SECTOR_COUNT } from "./timing.mjs";

function displaySeconds(seconds) {
  return seconds === null ? "—" : Math.max(0, seconds).toFixed(3) + " s";
}

function displayDelta(element, seconds) {
  const rounded = seconds === null ? null : Math.round(seconds * 1000);
  const text = rounded === null ? "—" :
    (rounded < 0 ? "−" : rounded > 0 ? "+" : "") + displaySeconds(Math.abs(rounded) / 1000);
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
  panel.querySelector("summary").textContent = loss?.ms >= 50
    ? "Biggest loss: " + checkpointLabel(loss.index) + " · +" + displaySeconds(loss.ms / 1000)
    : "Ghost checkpoint splits";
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

export function createRaceHud(document) {
  const el = id => document.getElementById(id);
  let countdownShown = "";
  let previousStandings = "";
  let previousPortrait = "";
  let previousStaticFrame = -1;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const touch = window.matchMedia("(pointer: coarse)");

  function countdown(value) {
    if (value === countdownShown) return;
    countdownShown = value;
    el("countdown").textContent = value;
    el("countdown").hidden = value === "";
  }

  function start(multiplayer, hasGhost, course, speedrun = false) {
    const mission = course.open;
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
    el("position-data").hidden = !multiplayer;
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
    el("hazard").hidden = !multiplayer;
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
    const celebration = el("record-celebration");
    celebration.hidden = !newRace && !newLap;
    celebration.textContent = newRace && newLap ? "New race and lap records!" :
      newRace ? "New race record!" : newLap ? "New lap record!" : "";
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
      el("medal-result").textContent = medal ? medal + " medal" : "Time trial medal targets";
      fillMedalTargets(el("medal-targets"), course, medal);
    }
    el("lap-breakdown").closest("table").hidden = player.lapTimes.length === 0;
    const recordLapIndex = newLap ? player.lapTimes.findIndex(lap => lap.duration === player.bestLap) : -1;
    el("lap-breakdown").replaceChildren(...player.lapTimes.map((lap, index) => {
      const row = document.createElement("tr");
      const label = document.createElement("th");
      label.scope = "row";
      label.textContent = String(index + 1);
      row.append(label);
      for (const time of [...lap.sectors.map(seconds => seconds.toFixed(3)), displayTime(lap.duration)]) {
        const cell = document.createElement("td");
        cell.textContent = time;
        row.append(cell);
      }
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
    el("results-title").focus();
  }

  function updateTiming(player, elapsed, multiplayer, referenceLap, course, runTime) {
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
    el("lap").textContent = Math.min(player.laps + 1, LAP_COUNT) + " / " + LAP_COUNT;
    el("sector").textContent = sector + " / " + SECTOR_COUNT;
    el("lap-time").textContent = displayTime(finish ? finalLap?.duration ?? null :
      player.lapStart === null ? null : clock - player.lapStart);
    el("sector-time").textContent = displaySeconds(finish ? player.lastSector?.duration ?? null :
      player.sectorStart === null ? null : clock - player.sectorStart);

    const split = player.lastSector;
    el("split").hidden = split === null;
    if (!split) return;
    el("split-sector").textContent = "Lap " + split.lap + " · S" + split.sector;
    el("split-time").textContent = displaySeconds(split.duration);
    const best = bestTimedLap(player.lapTimes.slice(0, split.lap - 1), referenceLap);
    displayDelta(el("split-best"), best ? split.duration - best.sectors[split.sector - 1] : null);
    el("split-gold-row").hidden = multiplayer;
    if (!multiplayer) displayDelta(el("split-gold"), goldSplit(split, course));
  }

  function updatePilot(player, elapsed, now) {
    const pilot = pilots[player.pilot] ?? pilots[0];
    const signalLost = player.eliminatedAt !== null;
    const age = player.impactAt === null ? Infinity : Math.max(0, elapsed - player.impactAt);
    const heavy = player.impactSeverity === 2 && age < .95;
    const light = player.impactSeverity === 1 && age < .43;
    const recovering = heavy || player.recoveryUntil > elapsed;
    const mood = signalLost ? "signal-lost" : recovering ? "wreck" : light ? "scrape" : player.boosting ? "boost" : "idle";
    const portrait = el("race-portrait");
    const signature = pilot.name + mood;
    if (signature !== previousPortrait) {
      el("race-pilot-name").textContent = pilot.name;
      el("race-pilot-role").textContent = signalLost ? "Signal lost" : pilot.role;
      portrait.parentElement.dataset.mood = mood;
    }
    if (signalLost) {
      const frame = reduceMotion.matches ? 0 : Math.min(staticLastFrame, Math.floor(Math.max(0, elapsed - player.eliminatedAt) * 12));
      if (signature !== previousPortrait || frame !== previousStaticFrame) drawPortraitStatic(portrait, frame);
      previousStaticFrame = frame;
    } else if (!reduceMotion.matches || signature !== previousPortrait) {
      const reactionAge = heavy || light ? age : mood === "wreck" ? Math.max(0, elapsed + 1.2 - player.recoveryUntil) : 0;
      drawPortrait(portrait, player.pilot, reduceMotion.matches ? null : now / 1000, mood, reactionAge);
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
    boostStatus.hidden = !player.recharging && !blocked && !empty;
    boostStatus.textContent = player.recharging ? "Charging" : empty ? "Empty" : "Regen paused";
    boostStatus.dataset.blocked = blocked || empty;
    el("boost-shortcut").hidden = !boostStatus.hidden;
  }

  function update({ player, rivals, elapsed, multiplayer, connectionNotice, referenceLap, now, course, pickupAge, ghostGap, runTime }) {
    updateTiming(player, elapsed, multiplayer, referenceLap, course, runTime);
    if (course.open || course.gaps.length) {
      const hint = el("mission-hint");
      hint.textContent = player.fall ? player.fall.reason : player.jump ? "Airborne" :
        elapsed < player.missionHintUntil ? player.missionHint : course.open ? course.description : "";
    }
    if (course.open) {
      if (course.dragTest) {
        const accel = Math.round(player.acceleration);
        el("drag-telemetry").textContent = player.driveMode + " · " + (accel > 0 ? "+" : "") + accel +
          " u/s² · Peak " + Math.round(player.peakSpeed) + " u/s";
      }
    }
    const ability = el("mission-ability");
    if (course.zones.length) {
      const polarity = player.polarity === "amber" ? "Amber −" : "Cyan +";
      ability.dataset.polarity = player.polarity;
      ability.textContent = polarity + (player.polarityMismatch ? " · Mismatch" : "") + (touch.matches ? "" : " · Q");
    } else if (course.shutters.length) {
      const wait = player.phaseReadyAt - elapsed;
      ability.dataset.polarity = "";
      ability.textContent = elapsed < player.phaseUntil ? "Phased" : wait > 0 ? "Phase " + wait.toFixed(1) + " s" :
        touch.matches ? "Phase ready" : "Phase ready · E";
      el("mission-phase").disabled = wait > 0;
    }
    if (!el("ghost-data").hidden) displayDelta(el("ghost-gap"), ghostGap);
    const warning = el("gate-warning");
    warning.hidden = !player.missedGate || raceEnded(player);
    const hint = warning.hidden ? "" : "Route interrupted · " + (touch.matches ? "Tap Reset" : "C to reset");
    if (warning.textContent !== hint) warning.textContent = hint;
    updatePilot(player, elapsed, now);
    const speed = Math.hypot(player.vx, player.vy);
    el("speed").firstChild.textContent = Math.round(speed) + " ";
    const gaugeMax = statsForPilot(player.pilot).boostSpeed * (course.speedPads.length ? SPEED_PAD_FACTOR : OVERDRIVE_BOOST_FACTOR);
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

    if (!multiplayer) return;
    const standings = raceOrder(player, rivals);
    el("position").textContent = (standings.indexOf(player) + 1) + " / " + standings.length;
    if (!raceEnded(player)) return;
    const entries = standings.map(racer => racer.name + " · " +
      (racer.eliminatedAt !== null ? "Knocked out" : racer.finish === null ? "Racing" : displayTime(racer.finish)));
    const signature = JSON.stringify(entries);
    if (signature === previousStandings) return;
    previousStandings = signature;
    el("standings").replaceChildren(...entries.map(entry => {
      const item = document.createElement("li");
      item.textContent = entry;
      return item;
    }));
  }

  return { countdown, start, hide, replay, showResults, update };
}
