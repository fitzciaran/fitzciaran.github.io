import { createRaceAudio } from "./audio.mjs";
import { OVERDRIVE_BOOST_FACTOR, PICKUP_COOLDOWN } from "./circuit.mjs";
import { circuitTour, paintTourBoard } from "./circuit-tour.mjs";
import { createControls } from "./controls.mjs";
import { checkpointGap, createGhostRecords, ghostCheckpointTimes, ghostPose } from "./ghost.mjs";
import { createRaceHud, fillMedalTargets, showGhostSplits } from "./hud.mjs";
import { inviteLink, readInvite } from "./invites.mjs";
import { ghostOptions, resolveGhost } from "./medal-ghosts.mjs";
import { paintMissionBoard } from "./mission-board.mjs";
import { createMissionRecords } from "./mission-records.mjs";
import { createFlightRun, flightMissions, flightSetId } from "./missions.mjs";
import { statsForPilot } from "./pilots.mjs";
import { drawPortrait, pilots } from "./portraits.mjs";
import { createRenderer } from "./render.mjs";
import { createTrackRecords, recordAchievements } from "./records.mjs";
import { connectRoom } from "./room.mjs";
import { createNetworkRace } from "./network-race.mjs";
import { createTimeTrial } from "./session.mjs";
import { bestTimedLap, displayMilliseconds, displayTime, medalFor } from "./timing.mjs";
import { defaultTrack, getTrack, tracks } from "./tracks.mjs";

const el = id => document.getElementById(id);
const renderer = createRenderer(el("world"), el("minimap"));
const controls = createControls(el("world"), el("brake"), el("boost"), el("hazard"), el("mission-polarity"), el("mission-phase"));
const hud = createRaceHud(document);
const audio = createRaceAudio(preferences);
const settings = el("audio-settings");
const shareDialog = el("share-link");
const pauseMenu = el("pause-menu");
const records = createTrackRecords(preferences);
const ghostRecords = createGhostRecords(preferences);
const missionRecords = createMissionRecords(preferences, flightSetId);
const invite = readInvite(location.href);
const trackPicker = el("track-select");
const ghostPicker = el("ghost-select");
const ghostChoices = new Map();
const pilotButtons = [...document.querySelectorAll("[data-pilot]")];
let pilot = 0;
let race;
let room;
let selfId;
let busy = false;
let acceptRoom = false;
let raceMessage = "";
let lastFrame = performance.now();
let lastHud = -Infinity;
let recordAtStart = null;
let selectedTrack = defaultTrack;
let recordedLaps = 0;
let resultsAt = Infinity;
let timeTrial;
let setRun;
let missionElapsed = 0;
const rechargeGuide = "Cyan strips · Release boost";

function preferences(key, value) {
  try {
    if (value === undefined) return localStorage.getItem(key);
    localStorage.setItem(key, value);
  } catch { /* Racing still works without access to browser storage. */ }
}

function showTrackMenu() {
  const record = records.read(selectedTrack.id);
  trackPicker.value = selectedTrack.id;
  el("game-title").textContent = selectedTrack.name;
  el("track-description").textContent = selectedTrack.description;
  el("track-best-finish").textContent = displayTime(record.finish);
  el("track-best-lap").textContent = displayTime(record.lap?.duration ?? null);
  showGhostMenu(selectedTrack, ghostPicker, el("ghost-preview"));
  showTourMenu();
  renderer.setTrack(selectedTrack);
}

const tourProgress = () => circuitTour(tracks, id => records.read(id).finish);

function showTourMenu() {
  const progress = tourProgress();
  const { completed, total, next } = progress;
  el("tour-count").textContent = completed + " / " + total;
  el("tour-target").textContent = next
    ? next.course.name + " · " + next.name + " · " + displayTime(next.time) : "All circuit medals earned";
  const button = el("tour-play");
  button.textContent = !next ? "View medals" : completed ? "Continue tour" : "Start tour";
  paintTourBoard(el("tour-board-rows"), progress, startTourTarget);
}

function openTourBoard() {
  const board = el("tour-board");
  board.open = true;
  board.querySelector("summary").focus();
}

function startTourTarget({ course, name, time }) {
  startTimeTrial({ course, targetMs: Math.round(time * 1000), tourMedal: name });
}

function startTour() {
  const { next } = tourProgress();
  if (next) startTourTarget(next);
  else {
    if (race) showMenu();
    openTourBoard();
  }
}

const ghostKey = course => "slipstream-ghost-choice:" + course.id;

function availableGhosts(course) {
  const best = course.open ? missionRecords.read(course.id).time : records.read(course.id).finish;
  return ghostOptions(course, best, ghostRecords.read(course.id));
}

function selectedGhost(course) {
  return ghostChoices.get(course.id) ?? preferences(ghostKey(course));
}

function showGhostMenu(course, picker, preview) {
  const options = availableGhosts(course);
  const choice = resolveGhost(options, selectedGhost(course));
  picker.replaceChildren(...options.map(({ id, label, ghost }) => {
    const entry = new Option(label, id);
    entry.disabled = id === "personal" && !ghost;
    return entry;
  }));
  picker.value = choice.id;
  preview.textContent = choice.label || "Ghosts hidden";
}

function bindGhostMenu(getCourse, picker, preview) {
  picker.addEventListener("change", () => {
    const course = getCourse();
    ghostChoices.set(course.id, picker.value);
    preferences(ghostKey(course), picker.value);
    showGhostMenu(course, picker, preview);
  });
}

function selectPilot(index) {
  pilot = index;
  pilotButtons.forEach((button, i) => button.setAttribute("aria-pressed", i === pilot));
  preferences("slipstream-pilot", String(pilot));
  const stats = statsForPilot(pilot);
  el("stat-acceleration").textContent = stats.acceleration + " u/s²";
  el("stat-speed").textContent = stats.topSpeed + " u/s";
  el("stat-boost").textContent = Math.round(stats.boostSpeed * OVERDRIVE_BOOST_FACTOR) + " u/s";
  el("stat-weight").textContent = stats.weight + " kg";
}

function paintPortraits() {
  for (const [index, button] of pilotButtons.entries()) {
    drawPortrait(button.querySelector("canvas"), index);
    button.querySelector(".pilot-role").textContent = pilots[index].role;
  }
}

function onDisconnect() {
  acceptRoom = false;
  if (!room) return;
  room = undefined;
  if (race) {
    race.continueLocally?.(performance.now());
    raceMessage = race.result ? "Server disconnected" : "Disconnected · Practice mode";
    updateReplay();
  } else {
    showMenu("Lost the connection to the race server.");
  }
}

function onMessage(message) {
  switch (message.type) {
    case "notice":
      if (!room) acceptRoom = false;
      el(race ? "results-notice" : room ? "lobby-notice" : "menu-notice").textContent = message.text;
      break;
    case "joined":
      selfId = message.id;
      break;
    case "roster":
      if (!acceptRoom) {
        connection.send({ type: "leave" });
        return;
      }
      room = message;
      if (race) {
        race.retainMembers(room.players);
        updateReplay();
      } else {
        showLobby();
      }
      break;
    case "start":
      if (room && acceptRoom) {
        startRace(createNetworkRace({
          id: message.id, start: performance.now() + message.start - connection.now(),
          grid: message.grid, members: room.players, selfId,
          course: getTrack(message.track ?? room.track) ?? defaultTrack,
        }));
      }
      break;
    case "snapshot":
      race?.receiveSnapshot?.(message);
      break;
  }
}

const connection = connectRoom(onMessage, onDisconnect);

function showLobby() {
  const course = getTrack(room.track) ?? defaultTrack;
  el("lobby-title").textContent = course.name;
  renderer.setTrack(course);
  el("menu").hidden = true;
  el("lobby").hidden = false;
  el("room-display").value = room.code;
  el("start").hidden = room.host !== selfId;
  el("lobby-notice").textContent = room.host === selfId
    ? "Invite up to five other pilots." : "Waiting for the host to start.";
  el("roster").replaceChildren(...room.players.map(member => {
    const item = document.createElement("li");
    item.textContent = member.name + (member.id === room.host ? " · Host" : "");
    return item;
  }));
}

function showMenu(message = "") {
  if (pauseMenu.open) pauseMenu.close();
  acceptRoom = false;
  if (room) connection.send({ type: "leave" });
  room = undefined;
  race = undefined;
  timeTrial = undefined;
  setRun = undefined;
  controls.enable(false);
  hud.hide();
  audio.setScene("menu");
  el("shell").hidden = false;
  el("menu").hidden = false;
  el("mission-board").hidden = true;
  el("mission-results").hidden = true;
  el("lobby").hidden = true;
  el("menu-notice").textContent = message;
  document.body.classList.remove("playing");
  showTrackMenu();
}

function startRace(session, trial) {
  if (pauseMenu.open) pauseMenu.close();
  if (shareDialog.open) shareDialog.close();
  race = session;
  timeTrial = trial;
  recordAtStart = race.id || race.course.open ? null : records.read(race.course.id);
  recordedLaps = 0;
  resultsAt = Infinity;
  renderer.setTrack(race.course);
  raceMessage = "";
  lastHud = -Infinity;
  controls.enable(!settings.open);
  renderer.snap();
  el("shell").hidden = true;
  el("mission-results").hidden = true;
  const cues = [];
  if (trial?.tourMedal) cues.push("Circuit Tour");
  else if (trial?.targetMs) cues.push("Target " + displayMilliseconds(trial.targetMs));
  if (trial?.ghost) cues.push(trial.ghostLabel);
  el("ghost-label").textContent = cues.join(" · ");
  el("ghost-label").hidden = !cues.length;
  el("race-guide").hidden = !trial?.guide;
  if (trial?.guide) {
    el("race-guide").textContent = matchMedia("(pointer: coarse)").matches
      ? "Drag to drive · Hold Boost"
      : "W thrust · A/D steer · Space boost";
  }
  hud.start(Boolean(race.id), Boolean(trial?.ghost), race.course, Boolean(setRun && race.course.open));
  audio.beginRace();
  document.body.classList.add("playing");
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
}

function showMissionBoard() {
  showMenu();
  el("menu").hidden = true;
  el("mission-board").hidden = false;
  renderer.setTrack(flightMissions[0]);
  paintMissionBoard(document, missionRecords, startMission, (course, picker, preview) => {
    showGhostMenu(course, picker, preview);
    bindGhostMenu(() => course, picker, preview);
  });
  el("mission-board-title").focus();
}

function startMission(course, countdownMs = 1800) {
  missionElapsed = 0;
  missionRecords.begin(course.id);
  startTimeTrial({ course }, countdownMs);
}

function showMissionResults() {
  const { course, result } = race;
  const cleared = result.finish !== null;
  const time = result.finish ?? result.eliminatedAt;
  const newPB = cleared && missionRecords.finish(course.id, time, result.missionResets);
  const medal = cleared ? medalFor(time, course) : null;
  let setComplete = false;
  let setPB = false;
  if (setRun) {
    setRun.countAttempt(time, cleared);
    setComplete = setRun.complete;
    if (setComplete) setPB = missionRecords.finishSet(setRun.time);
  }
  hud.hide();
  el("mission-result-name").textContent = course.name;
  el("mission-result-title").textContent = setComplete ? "Flight set complete" :
    cleared ? (course.dragTest ? "Drag test complete" : "Mission cleared") : "Ship lost";
  const awards = [medal && medal + " medal", setPB ? "New Flight set PB" : newPB && "New mission PB"].filter(Boolean);
  const award = el("mission-result-award");
  award.hidden = awards.length === 0;
  award.textContent = awards.join(" · ");
  el("mission-result-time").textContent = displayTime(time);
  el("mission-result-resets").textContent = result.missionResets;
  const pb = missionRecords.read(course.id).time;
  el("mission-result-pb-box").hidden = pb === null;
  el("mission-result-pb").textContent = displayTime(pb);
  fillMedalTargets(el("mission-medal-targets"), course, medal);
  el("drag-peak-box").hidden = !course.dragTest;
  el("drag-acceleration-box").hidden = !course.dragTest;
  if (course.dragTest) {
    el("drag-peak").textContent = Math.round(result.peakSpeed) + " u/s";
    el("drag-acceleration").textContent = result.zeroTo400 === null ? "—" : result.zeroTo400.toFixed(3) + " s";
  }
  el("mission-result-total-box").hidden = !setRun;
  if (setRun) el("mission-result-total").textContent = displayTime(setRun.time);
  const splits = el("mission-set-splits");
  splits.hidden = !setComplete;
  if (setComplete) {
    splits.tBodies[0].replaceChildren(...setRun.splits.map(split => {
      const row = document.createElement("tr");
      const name = document.createElement("th");
      name.scope = "row";
      name.textContent = split.course.name;
      row.append(name);
      for (const time of [split.time, split.total]) {
        const cell = row.insertCell();
        cell.textContent = displayTime(time);
      }
      return row;
    }));
  }
  el("mission-next").hidden = !setRun?.hasNext;
  el("mission-retry").hidden = Boolean(setRun && cleared);
  el("mission-results").hidden = false;
  el("mission-result-title").focus();
  if (setPB || newPB) audio.play("record");
  else if (cleared) audio.play("finish");
}

function startTimeTrial({
  course = selectedTrack, racerPilot = pilot, targetMs = null, guide = false, tourMedal = null,
} = {}, countdownMs = 3000) {
  acceptRoom = false;
  const { ghost, hudLabel: ghostLabel } =
    resolveGhost(availableGhosts(course), tourMedal?.toLowerCase() ?? selectedGhost(course));
  const ghostSplits = ghostCheckpointTimes(ghost, course);
  startRace(createTimeTrial({
    start: performance.now() + countdownMs, course,
    profile: { pilot: racerPilot, name: el("pilot-name").value.trim() || "Pilot" },
  }), { course, racerPilot, targetMs, ghost, ghostLabel, ghostSplits, guide, tourMedal });
}

function quickRestart() {
  if (race?.course.open) {
    if (race.result && el("mission-results").hidden) return;
    if (setRun?.stageCleared) return;
    if (setRun && !race.result) setRun.countAttempt(missionElapsed);
    startMission(race.course, 1000);
  } else if (timeTrial) startTimeTrial(timeTrial, 1000);
}

function pauseTrial() {
  if (!race?.pause || race.result || pauseMenu.open) return;
  race.pause(performance.now());
  controls.enable(false);
  audio.setScene("pause");
  pauseMenu.showModal();
}

function resumeTrial() {
  if (!pauseMenu.open) return;
  const now = performance.now();
  race.resume(now);
  pauseMenu.close();
  lastFrame = now;
  controls.enable(true);
  audio.setScene("race");
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
}

function updateReplay() {
  hud.replay({
    disabled: Boolean(room && (room.host !== selfId || room.running)),
    message: !room ? raceMessage : room.running ? "Waiting for the other pilots to finish." :
      room.host !== selfId ? "The host can start another race." : "",
  });
}

function showResults() {
  resultsAt = Infinity;
  const { course } = race;
  if (timeTrial && race.result.finish !== null) {
    ghostRecords.save(course.id, race.finishGhost());
  }
  showGhostSplits(el(course.open ? "mission-ghost-splits" : "trial-ghost-splits"), course,
    timeTrial?.ghost ? race.checkpointTimes() : [], timeTrial?.ghostSplits, timeTrial?.ghostLabel);
  if (course.open) {
    showMissionResults();
    return;
  }
  const current = { finish: race.result.finish, lap: bestTimedLap(race.result.lapTimes) };
  const record = recordAtStart ? records.save(race.course.id, current) : null;
  const achievements = record ? recordAchievements(recordAtStart, current, record) : null;
  hud.showResults(race.result, record, race.practiceFinish, Boolean(race.id), race.course, achievements);
  el("share-challenge").hidden = !timeTrial || current.finish === null;
  const challenge = el("challenge-result");
  const tourNext = el("tour-next");
  tourNext.hidden = true;
  challenge.hidden = !timeTrial?.targetMs;
  if (timeTrial?.targetMs) {
    const { targetMs } = timeTrial;
    const delta = current.finish === null ? null : Math.floor(current.finish * 1000) - targetMs;
    const outcome = delta === null ? "Challenge unfinished" : delta === 0 ? "Challenge matched" :
      delta < 0 ? "Challenge beaten" : "Challenge missed";
    const split = delta ? " · " + (Math.abs(delta) / 1000).toFixed(3) + " s " + (delta < 0 ? "ahead" : "behind") : "";
    if (timeTrial.tourMedal) {
      const passed = current.finish !== null && current.finish <= targetMs / 1000;
      const { next, completed, total } = tourProgress();
      challenge.textContent = passed
        ? next ? medalFor(current.finish, course) + " earned · Tour " + completed + " / " + total : "Circuit Tour complete · All medals earned"
        : timeTrial.tourMedal + " target " + displayMilliseconds(targetMs) + split;
      tourNext.textContent = next ? next.course.name + " · " + next.name : "View tour medals";
      tourNext.hidden = !passed;
    } else challenge.textContent = outcome + " · Target " + displayMilliseconds(targetMs) + split;
  }
  el("again").classList.toggle("primary", tourNext.hidden);
  if (achievements?.race || achievements?.lap) audio.play("record");
  else if (race.result.finish !== null) audio.play("finish");
  updateReplay();
}

async function enterRoom(type, code) {
  if (busy) return;
  busy = true;
  acceptRoom = true;
  el("menu-notice").textContent = "Connecting to the race server…";
  try {
    await connection.connect();
    if (acceptRoom && !el("menu").hidden && !race) {
      if (!connection.send({ type, code, name: el("pilot-name").value, pilot, track: selectedTrack.id })) throw new Error();
      el("menu-notice").textContent = "";
    }
  } catch {
    acceptRoom = false;
    if (!race) el("menu-notice").textContent = "Race server unavailable. Time trial is still available.";
  } finally {
    busy = false;
  }
}

for (const course of tracks) trackPicker.add(new Option(course.name, course.id));
selectedTrack = getTrack(preferences("slipstream-track")) ?? defaultTrack;
if (invite?.course) selectedTrack = invite.course;
showTrackMenu();
trackPicker.addEventListener("change", () => {
  selectedTrack = getTrack(trackPicker.value) ?? defaultTrack;
  preferences("slipstream-track", selectedTrack.id);
  showTrackMenu();
});
bindGhostMenu(() => selectedTrack, ghostPicker, el("ghost-preview"));
paintPortraits();
window.addEventListener("resize", paintPortraits);
const savedPilot = Number(preferences("slipstream-pilot"));
selectPilot(pilots[savedPilot] ? savedPilot : 0);
for (const [index, button] of pilotButtons.entries()) button.addEventListener("click", () => selectPilot(index));
el("pilot-name").value = preferences("slipstream-name") ?? "";
el("pilot-name").addEventListener("input", () => preferences("slipstream-name", el("pilot-name").value));
if (invite?.code) {
  el("room-code").value = invite.code;
  el("race-now").textContent = "Join invited room";
  el("quick-start-detail").textContent = "Multiplayer · Room " + invite.code;
} else if (invite?.course) {
  el("race-now").textContent = "Race challenge";
  el("quick-start-detail").textContent = [
    invite.course.name, pilots[invite.pilot].name, "Target " + displayMilliseconds(invite.targetMs),
  ].join(" · ");
}
el("race-now").addEventListener("click", () => {
  if (invite?.code) enterRoom("join", invite.code);
  else if (invite?.course) startTimeTrial({ ...invite, racerPilot: invite.pilot });
  else startTimeTrial({ course: defaultTrack, racerPilot: 0, guide: true });
});
el("solo").addEventListener("click", () => startTimeTrial());
el("tour-play").addEventListener("click", startTour);
el("tour-next").addEventListener("click", startTour);
el("open-missions").addEventListener("click", showMissionBoard);
el("mission-back").addEventListener("click", () => showMenu());
el("mission-result-board").addEventListener("click", showMissionBoard);
el("start-flight-set").addEventListener("click", () => {
  setRun = createFlightRun();
  startMission(setRun.course);
});
el("mission-next").addEventListener("click", () => {
  const course = setRun?.next();
  if (course) startMission(course, 1000);
});
el("mission-retry").addEventListener("click", quickRestart);
el("host").addEventListener("click", () => enterRoom("create"));
el("join-form").addEventListener("submit", event => {
  event.preventDefault();
  const code = el("room-code").value.trim().toUpperCase();
  if (!/^[A-Z2-9]{5}$/.test(code)) {
    el("menu-notice").textContent = "Enter the five-character room code.";
    return;
  }
  enterRoom("join", code);
});
async function shareLink(title, details) {
  const field = el("share-url");
  const status = el("share-status");
  const url = inviteLink(location.href, details);
  el("share-title").textContent = title;
  field.value = url;
  status.textContent = "";
  shareDialog.showModal();
  field.select();
  try {
    await navigator.clipboard.writeText(url);
    if (shareDialog.open && field.value === url) status.textContent = "Link copied.";
  } catch {
    if (shareDialog.open && field.value === url) status.textContent = "Copy the selected link to share it.";
  }
}
el("copy-code").addEventListener("click", async () => {
  const field = el("room-display");
  try {
    await navigator.clipboard.writeText(field.value);
    el("lobby-notice").textContent = "Room code copied.";
  } catch {
    field.select();
    el("lobby-notice").textContent = "Copy the selected room code.";
  }
});
el("copy-invite").addEventListener("click", () => shareLink("Invite to live room", { code: room.code }));
el("share-challenge").addEventListener("click", () => {
  shareLink("Challenge a friend", {
    course: race.course, pilot: race.result.pilot, targetMs: Math.floor(race.result.finish * 1000),
  });
});
el("restart").addEventListener("click", quickRestart);
el("pause").addEventListener("click", pauseTrial);
el("resume").addEventListener("click", resumeTrial);
el("pause-restart").addEventListener("click", quickRestart);
pauseMenu.addEventListener("cancel", event => {
  event.preventDefault();
  resumeTrial();
});
el("reset").addEventListener("click", controls.reset);
el("start").addEventListener("click", () => connection.send({ type: "start" }));
el("again").addEventListener("click", () => {
  if (room) connection.send({ type: "start" });
  else if (race?.id) startTimeTrial({ course: race.course });
  else quickRestart();
});
for (const button of document.querySelectorAll("[data-leave]")) {
  button.addEventListener("click", () => race?.course.open ? showMissionBoard() : showMenu());
}
window.addEventListener("keydown", event => {
  if (pauseMenu.open) {
    if (event.code === "Escape") {
      event.preventDefault();
      if (!event.repeat) resumeTrial();
    }
    return;
  }
  if (settings.open || shareDialog.open) return;
  if (event.code === "Escape" && (race || room)) {
    if (event.repeat) return;
    event.preventDefault();
    if (race?.pause && !race.result) pauseTrial();
    else if (race?.course.open) showMissionBoard();
    else showMenu();
    return;
  }
  if (!race || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.code === "KeyR") {
    event.preventDefault();
    if (race.id) controls.reset();
    else quickRestart();
  } else if (event.code === "KeyC") {
    event.preventDefault();
    controls.reset();
  }
});

for (const button of document.querySelectorAll("[data-audio-settings]")) {
  button.addEventListener("click", () => {
    controls.enable(false);
    el("settings-race-note").hidden = !race;
    settings.showModal();
  });
}
settings.addEventListener("close", () => {
  controls.enable(Boolean(race && !race.result));
});
for (const channel of ["music", "effects"]) {
  const slider = el(channel + "-volume");
  const output = el(channel + "-level");
  slider.value = Math.round(audio.volumes[channel] * 100);
  output.value = slider.value + "%";
  slider.addEventListener("input", () => {
    audio.setVolume(channel, slider.valueAsNumber / 100);
    output.value = slider.value + "%";
  });
  if (channel === "effects") slider.addEventListener("change", () => audio.play("sector"));
}
window.addEventListener("click", audio.unlock);
window.addEventListener("keydown", audio.unlock);
document.addEventListener("visibilitychange", () => audio.setVisible(!document.hidden));

function frame(now) {
  const dt = Math.max(0, Math.min(.1, (now - lastFrame) / 1000));
  lastFrame = now;
  if (race) {
    const paused = pauseMenu.open;
    const { elapsed, countdown, player, renderPlayer, rivals, justEnded, audioPlayer = player } = race.advance(now, dt, controls.read);
    if (race.course.open) missionElapsed = elapsed;
    const visibleCountdown = player.eliminatedAt === null ? countdown : "";
    if (timeTrial?.guide) {
      const guide = el("race-guide");
      if (player.recharging || player.laps || justEnded) guide.hidden = true;
      else if (!guide.hidden && player.boosting && guide.textContent !== rechargeGuide) guide.textContent = rechargeGuide;
    }
    hud.countdown(visibleCountdown);
    if (!paused) audio.updateRace(visibleCountdown, player, audioPlayer, justEnded);
    if (justEnded) {
      controls.enable(false);
      lastHud = -Infinity;
      resultsAt = now + (race.result.eliminatedAt === null ? 0 : 1150);
    }
    if (now >= resultsAt) showResults();
    else if (!race.id && !race.course.open && player.lapTimes.length > recordedLaps) {
      recordedLaps = player.lapTimes.length;
      records.save(race.course.id, { lap: bestTimedLap(player.lapTimes) });
    }
    race.flushInputs?.(connection.send);

    const replay = !race.result && timeTrial?.ghost;
    const ghost = ghostPose(replay, elapsed);
    if (replay && !ghost && !timeTrial.ghostFinished) {
      timeTrial.ghostFinished = true;
      el("ghost-label").append(" · Finished");
    }
    const pickupAge = audioPlayer.pickupReady ? elapsed - audioPlayer.pickupReady + PICKUP_COOLDOWN : Infinity;
    renderer.draw(now, renderPlayer, rivals, elapsed, paused ? 0 : dt, ghost, pickupAge);
    if (now - lastHud >= 80) {
      const ghostGap = timeTrial?.ghost ? checkpointGap(timeTrial.ghostSplits, player) : null;
      const runTime = setRun && race.course.open ? setRun.time + (race.result ? 0 : elapsed) : null;
      hud.update({ player, rivals, elapsed, multiplayer: Boolean(race.id), connectionNotice: raceMessage, referenceLap: recordAtStart?.lap ?? null, now: elapsed * 1000, course: race.course, pickupAge, ghostGap, runTime });
      renderer.drawMap(renderPlayer, rivals);
      lastHud = now;
    }
  } else {
    renderer.draw(now, null, [], 0, dt);
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
