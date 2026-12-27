import { createMenuInput, readGamepads } from "./menu-input.mjs";
import { createEquipment, setupLabel } from "./equipment.mjs";
import { hullNames } from "./hulls.mjs";
import { createAttract } from "./attract.mjs";
import { createOnlineBoards } from "./online.mjs";
import { rankings, rivalGhost, paintRankings, chaseLabel } from "./rankings.mjs";
import { createTrialMenu } from "./trial.mjs";
import { createTrackSelect, drawRoute } from "./track-select.mjs";
import { createCup } from "./cup.mjs";
import { createTitle } from "./title.mjs";
import { createRaceAudio } from "./audio.mjs";
import { OVERDRIVE_BOOST_FACTOR, PICKUP_COOLDOWN } from "./circuit.mjs";
import { circuitTour, paintTourBoard } from "./circuit-tour.mjs";
import { createControls } from "./controls.mjs";
import { createBindings, padInputs } from "./bindings.mjs";
import { createControlEditor } from "./control-editor.mjs";
import { checkpointGap, createGhostRecords, ghostCheckpointTimes, ghostPose } from "./ghost.mjs";
import { createRaceHud, fillMedalTargets, showGhostSplits } from "./hud.mjs";
import { inviteLink, readInvite } from "./invites.mjs";
import { ghostOptions, resolveGhost } from "./medal-ghosts.mjs";
import { paintMissionBoard } from "./mission-board.mjs";
import { createMissionRecords } from "./mission-records.mjs";
import { createFlightRun, dragTest, flightMissions, flightSetId } from "./missions.mjs";
import { setupFor, statsForPilot } from "./pilots.mjs";
import { speechCues } from "./portrait-faces.mjs";
import { drawPortrait, drawSpeakingPortrait, pilots } from "./portraits.mjs";
import { createRenderer } from "./render.mjs";
import { createTrackRecords, recordAchievements } from "./records.mjs";
import { connectRoom } from "./room.mjs";
import { createNetworkRace } from "./network-race.mjs";
import { createTimeTrial } from "./session.mjs";
import { bestTimedLap, displayMilliseconds, displayTime, LAP_COUNT, medalFor, medalTargets } from "./timing.mjs";
import { defaultTrack, getTrack, tracks } from "./tracks.mjs";

const el = id => document.getElementById(id);
const renderer = createRenderer(el("world"), el("minimap"));
const bindings = createBindings(preferences);
const { key } = bindings;
const controls = createControls(el("world"), el("brake"), el("boost"), el("hazard"), el("mission-polarity"), el("mission-phase"),
  bindings, () => race.id ? controls.reset() : quickRestart());
const hud = createRaceHud(document, key);
const audio = createRaceAudio(preferences, blocked => { el("enable-sound").hidden = !blocked; });
const title = createTitle(el, audio);
const records = createTrackRecords(preferences);
const equipment = createEquipment(el, preferences, records, audio);
function showEquipment(index, course) {
  el("garage-equipment").textContent = "Pilot setup › " + setupLabel({ pilot: index, setup: equipment.get(index) });
  equipment.showTimes(el("garage-times"), index, course);
}
el("garage-equipment").onclick = () => equipment.open(pilot, selectedTrack, index => {
  endSpotlight();
  selectPilot(index);
});
const trackSelect = createTrackSelect(el, audio, records);
const cup = createCup(el, preferences, equipment, trackSelect, session => startRace(session, null), () => {
  showMenu();
  showTitle();
});
let fromTitle = false;
const settings = el("audio-settings");
const shareDialog = el("share-link");
const pauseMenu = el("pause-menu");
const ghostRecords = createGhostRecords(preferences);
const missionRecords = createMissionRecords(preferences, flightSetId);
const githubPages = location.hostname.endsWith(".github.io");
const incoming = readInvite(location.href);
const lockedInvite = incoming?.course && !cup.availableTracks().includes(incoming.course);
const invite = lockedInvite || (githubPages && incoming?.code) ? null : incoming;
el("open-room").hidden = githubPages;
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

function drivingKeys(brake = false) {
  return key("throttle") + " thrust · " + key("left") + "/" + key("right") + " steer · " +
    (brake ? key("brake") + " brake · " : "") + key("boost") + " boost";
}

function updateRaceSummary() {
  if (!invite) el("quick-start-detail").textContent =
    [pilots[pilot].name, LAP_COUNT + " laps", matchMedia("(pointer: coarse)").matches
      ? "Drag to steer · Hold Boost" : drivingKeys()].join(" · ");
}

function updateShortcuts() {
  updateRaceSummary();
  el("boost-shortcut").textContent = el("lesson-boost").textContent = key("boost");
  el("lesson-thrust").textContent = key("throttle");
  el("hazard-shortcut").textContent = key("power");
  for (const [action, label] of [["reset", "Return to checkpoint"], ["restart", "Restart race"]]) {
    el(action).title = label + " (" + key(action) + ")";
    el(action).setAttribute("aria-keyshortcuts", bindings.layouts.keyboard[action].map(code =>
      code.replace(/^(Key|Digit)/, "")).join(" "));
  }
  if (race && !race.result && !el("race-guide").hidden) showDrivingGuide();
}

function showDrivingGuide() {
  const touch = matchMedia("(pointer: coarse)").matches;
  el("race-guide").textContent = race.arcade
    ? race.cup?.rule ?? (touch ? "Drag to steer · Collect diamonds for hazards" : drivingKeys() + " · " + key("power") + " hazard")
    : touch ? "Drag to drive · Hold Boost" : drivingKeys(true);
}

function showTrackMenu() {
  updateRaceSummary();
  const choices = cup.availableTracks();
  const number = String(choices.indexOf(selectedTrack) + 1).padStart(2, "0");
  el("track-number").textContent = "Circuit " + number + " / " + String(choices.length).padStart(2, "0");
  drawRoute(el("route-preview"), selectedTrack);
  showEquipment(pilot, selectedTrack);
  const record = records.read(selectedTrack.id);
  el("game-title").textContent = selectedTrack.name;
  el("track-description").textContent = selectedTrack.description;
  el("track-best-finish").textContent = displayTime(record.finish);
  el("track-best-lap").textContent = displayTime(record.lap?.duration ?? null);
  showGhostMenu(selectedTrack, ghostPicker, el("ghost-preview"));
  showTourMenu();
  renderer.setTrack(selectedTrack);
}

const tourProgress = () => circuitTour(tracks, id => records.read(id).finish);

function raceRival(course, rival) {
  selectedTrack = course;
  preferences("slipstream-track", course.id);
  startTimeTrial({ course, rival, targetMs: rival.ms });
}

const online = createOnlineBoards(el, preferences, raceRival, course => {
  selectedTrack = course;
  preferences("slipstream-track", course.id);
  startTimeTrial({ course });
}, cup.availableTracks);
el("open-online").onclick = () => online.open("overall");

// Bonus times can earn a circuit rank without changing existing tour totals.
function standings() {
  return cup.availableTracks().map(course => ({ course, best: records.read(course.id).finish }));
}

function openRanks(id) {
  paintRankings(el("rankings"), rankings(standings()), id, raceRival);
}

function showTourMenu() {
  const progress = tourProgress();
  const { completed, total, next } = progress;
  const { rows, overall, finished } = rankings(standings());
  const local = rows.find(row => row.course === selectedTrack);
  el("track-place").textContent = local.place
    ? "Circuit #" + local.place + "   ·   " + chaseLabel(local) + " →"
    : "View circuit rivals →";
  el("overall-place").textContent = overall.place
    ? "Local #" + overall.place + "  ·  " + displayMilliseconds(overall.ms)
    : "Local rank  ·  " + finished + " / " + tracks.length;
  el("overall-detail").textContent = overall.place ? chaseLabel(overall) : "Finish all original circuits to rank";
  el("tour-progress").max = total;
  el("tour-progress").value = completed;
  el("tour-count").textContent = completed + " / " + total;
  el("tour-target").textContent = next
    ? next.course.name + " · " + next.name + " · " + displayTime(next.time) : "All tour medals earned";
  const button = el("tour-play");
  button.textContent = !next ? "View medals" : finished ? "Continue tour" : "Start tour";
  paintTourBoard(el("tour-board-rows"), progress, startTourTarget);
}

function openTourBoard() {
  const board = el("tour-board");
  board.open = true;
  board.querySelector("summary").focus();
}

function startTourTarget({ course, name, time }) {
  selectedTrack = course;
  preferences("slipstream-track", course.id);
  startTimeTrial({ course, targetMs: Math.round(time * 1000), tourMedal: name });
}

function startTour() {
  const { next } = tourProgress();
  if (next) startTourTarget(next);
  else {
    if (race || title.visible()) showMenu();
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
  if (preview) preview.textContent = choice.label || "Ghosts hidden";
}

function bindGhostMenu(getCourse, picker, preview) {
  picker.addEventListener("change", () => {
    const course = getCourse();
    ghostChoices.set(course.id, picker.value);
    preferences(ghostKey(course), picker.value);
    showGhostMenu(course, picker, preview);
  });
}

const nextLine = pilots.map(() => 0);
const stage = el("pilot-stage");
const still = matchMedia("(prefers-reduced-motion: reduce)");
let preview = null;
let poseStart = 0, previewSpeech;
let lastPortrait = -Infinity;
let musicPilot = null;
const compactGarage = matchMedia("(max-width: 960px)");
function placeStage() {
  document.querySelector(compactGarage.matches ? ".garage" : ".race-options").prepend(stage);
}
placeStage();
compactGarage.addEventListener("change", placeStage);
stage.addEventListener("click", endSpotlight);

function spotlight(index, quote = pilots[index].intro) {
  preview = index;
  previewSpeech = speechCues(quote, .12);
  poseStart = performance.now();
  const profile = pilots[index];
  stage.style.setProperty("--pilot", profile.color);
  el("star-role").textContent = profile.role + " · " + hullNames[equipment.get(index).hull];
  el("star-name").textContent = profile.name;
  el("star-quote").textContent = "“" + quote + "”";
  stage.hidden = false;
  lastPortrait = -Infinity;
}

function endSpotlight() {
  preview = null;
  stage.hidden = true;
  lastPortrait = -Infinity;
  pilotButtons.forEach(button => button.classList.remove("preview"));
}

function animateGarage(now) {
  const garage = !race && !title.visible() && !el("menu").hidden && !el("shell").hidden;
  if (preview !== null && (!garage || now - poseStart > 3400)) endSpotlight();
  const focused = garage ? pilotButtons.findIndex(button => button.matches(":focus-visible, :hover")) : -1;
  const featured = garage ? (preview ?? (focused >= 0 ? focused : pilot)) : null;
  if (featured !== musicPilot) {
    audio.featurePilot(featured);
    musicPilot = featured;
  }
  if (!garage || (still.matches && lastPortrait !== -Infinity) || now - lastPortrait < 1000 / 30) return;
  lastPortrait = now;
  const elapsed = (now - poseStart) / 1000;
  pilotButtons.forEach((button, index) => {
    const posing = index === preview;
    const canvas = button.querySelector("canvas");
    if (posing) drawSpeakingPortrait(canvas, index, still.matches ? null : elapsed, "pose", previewSpeech);
    else drawPortrait(canvas, index, still.matches ? null : now / 1000);
    button.classList.toggle("preview", posing && index !== pilot);
    if (posing && stage.offsetWidth) drawSpeakingPortrait(el("pilot-star"), index, still.matches ? null : elapsed, "pose", previewSpeech);
  });
}

function selectPilot(index, announce = false) {
  pilot = index;
  updateRaceSummary();
  const profile = pilots[pilot];
  const line = announce ? profile.lines[nextLine[index]] : profile.intro;
  if (announce) {
    spotlight(index, line);
    audio.selectPilot(index);
    nextLine[index] = (nextLine[index] + 1) % profile.lines.length;
  }
  el("pilot-line").textContent = "“" + line + "”";
  el("pilot-line").style.color = pilots[pilot].color;
  paintPortraits();
  pilotButtons.forEach((button, i) => button.setAttribute("aria-pressed", i === pilot));
  preferences("slipstream-pilot", String(pilot));
  showEquipment(pilot, selectedTrack);
}

function paintPortraits() {
  for (const [index, button] of pilotButtons.entries()) {
    button.style.setProperty("--pilot", pilots[index].color);
    drawPortrait(button.querySelector("canvas"), index, null, "idle");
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
      if (!cup.availableTracks().includes(getTrack(message.track))) {
        connection.send({ type: "leave" });
        showMenu("Unlock this room’s circuit in Arcade first.");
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
  const entering = el("lobby").hidden;
  el("lobby").hidden = false;
  el("room-display").value = room.code;
  el("start").hidden = room.host !== selfId;
  if (entering) el(el("start").hidden ? "copy-code" : "start").focus();
  el("lobby-notice").textContent = room.host === selfId
    ? "Invite up to five other pilots." : "Waiting for the host to start.";
  el("roster").replaceChildren(...room.players.map(member => {
    const item = document.createElement("li");
    item.textContent = member.name + (member.id === room.host ? " · Host" : "");
    return item;
  }));
}

function showTitle() {
  fromTitle = true;
  title.show(el("tour-count").textContent);
}

function leaveRace() {
  if (race?.course.open) return showMissionBoard();
  showMenu();
  if (fromTitle) showTitle();
}

function showMenu(message = "") {
  title.hide();
  lastPortrait = -Infinity;
  online.clear();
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
  el("race-now").focus({ preventScroll: true });
}

function startRace(session, trial) {
  title.hide();
  online.clear();
  if (pauseMenu.open) pauseMenu.close();
  if (shareDialog.open) shareDialog.close();
  race = session;
  timeTrial = trial;
  recordAtStart = trial && !race.course.open ? records.read(race.course.id) : null;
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
  if (trial?.tourMedal) cues.push(race.course.name);
  else if (trial?.targetMs && !trial.rival) cues.push("Target " + displayMilliseconds(trial.targetMs));
  if (trial?.ghost) cues.push(trial.ghostLabel);
  el("ghost-label").textContent = cues.join(" · ");
  el("ghost-label").hidden = !cues.length;
  el("race-guide").hidden = !trial?.guide && !race.arcade;
  if (!el("race-guide").hidden) showDrivingGuide();
  hud.start(Boolean(race.id), Boolean(trial?.ghost), race.course, Boolean(setRun && race.course.open), race.arcade);
  if (race.arcade) {
    el("hazard").hidden = race.cup?.id === "relay";
  }
  audio.beginRace(race.course);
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
  }, pilot);
  el("start-flight-set").focus({ preventScroll: true });
}

function startMission(course, countdownMs = 1800) {
  missionElapsed = 0;
  missionRecords.begin(course.id, pilot);
  startTimeTrial({ course }, countdownMs);
}

function showMissionResults() {
  const { course, result } = race;
  const cleared = result.finish !== null;
  const time = result.finish ?? result.eliminatedAt;
  const by = { pilot: result.pilot, setup: result.setup };
  const newPB = cleared && missionRecords.finish(course.id, time, result.missionResets, by);
  const medal = cleared ? medalFor(time, course) : null;
  let setComplete = false;
  let setPB = false;
  if (setRun) {
    setRun.countAttempt(time, cleared);
    setComplete = setRun.complete;
    if (setComplete) setPB = missionRecords.finishSet(setRun.time, by);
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
  const { time: pb, by: holder } = missionRecords.read(course.id);
  el("mission-result-pb-box").hidden = pb === null;
  el("mission-result-pb").textContent = displayTime(pb);
  el("mission-result-holder").textContent = pb === null ? "" : setupLabel(holder);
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
  el("mission-results").querySelector(".actions button:not([hidden])").focus();
  if (setPB || newPB) audio.play("record");
  else if (cleared) audio.play("finish");
}

function startTimeTrial({
  course = selectedTrack, racerPilot = pilot, setup = equipment.get(racerPilot), targetMs = null, rival = null,
  guide = !course.open && !records.read(course.id).finish, tourMedal = null, previousFinish = null,
} = {}, countdownMs = 3000) {
  acceptRoom = false;
  const { ghost, hudLabel: ghostLabel } =
    rival ? { ghost: rival.ghost ?? rivalGhost(course, rival), hudLabel: rival.name + " · " + displayMilliseconds(rival.ms) } :
    resolveGhost(availableGhosts(course), tourMedal?.toLowerCase() ?? selectedGhost(course));
  const ghostSplits = ghostCheckpointTimes(ghost, course);
  const line = course.open ? null : resolveGhost(ghostOptions(course), "bronze").ghost;
  startRace(createTimeTrial({
    start: performance.now() + countdownMs, course,
    profile: { pilot: racerPilot, setup, name: el("pilot-name").value.trim() || "Pilot" },
  }), { course, racerPilot, setup, targetMs, rival, line, ghost, ghostLabel, ghostSplits, guide, tourMedal, previousFinish });
}

function quickRestart() {
  if (race?.arcade) return cup.retry();
  if (race?.course.open) {
    if (race.result && el("mission-results").hidden) return;
    if (setRun?.stageCleared) return;
    if (setRun && !race.result) setRun.countAttempt(missionElapsed);
    startMission(race.course, 1000);
  } else if (timeTrial) {
    startTimeTrial({ ...timeTrial, previousFinish: race.result?.finish ?? timeTrial.previousFinish }, 1000);
  }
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

function setAnalysis(open) {
  el("finish-analysis").hidden = !open;
  el("finish-summary").hidden = open;
  el("finish-analysis").scrollTop = 0;
  const toggle = el("analysis-toggle");
  toggle.textContent = open ? "Back to result" : "Race analysis";
  toggle.setAttribute("aria-expanded", String(open));
  if (open) el("finish-analysis").focus({ preventScroll: true });
  else (el("results").querySelector(".finish-actions button:not([hidden]):enabled") ?? toggle).focus({ preventScroll: true });
}

el("analysis-toggle").onclick = () => setAnalysis(el("finish-analysis").hidden);

function showResults() {
  resultsAt = Infinity;
  const { course } = race;
  audio.setScene("results");
  if (timeTrial && race.result.finish !== null) {
    ghostRecords.save(course.id, race.finishGhost());
  }
  showGhostSplits(el(course.open ? "mission-ghost-splits" : "trial-ghost-splits"), course,
    timeTrial?.ghost ? race.checkpointTimes() : [], timeTrial?.ghostSplits, timeTrial?.ghostLabel);
  if (course.open) {
    showMissionResults();
    return;
  }
  const current = { pilot: race.result.pilot, setup: race.result.setup, finish: race.result.finish, lap: bestTimedLap(race.result.lapTimes) };
  const record = recordAtStart ? records.save(race.course.id, current) : null;
  const achievements = record ? recordAchievements(recordAtStart, current, record) : null;
  hud.showResults(race.result, record, race.practiceFinish, Boolean(race.id || race.arcade), race.course, achievements);
  el("personal-best").querySelector("small").textContent = record?.finish ? setupLabel(record.finishBy) : "";
  el("personal-best-lap").querySelector("small").textContent = record?.lap ? setupLabel(record.lapBy) : "";
  el("arcade-next").hidden = true;
  el("flag-report").hidden = true;
  online.finish(timeTrial && current.finish !== null ? race.submission() : null, course, current.finish);
  el("share-challenge").hidden = !timeTrial || current.finish === null;
  const previous = el("previous-gap");
  previous.hidden = timeTrial?.previousFinish == null || current.finish === null;
  if (!previous.hidden) {
    const delta = Math.floor(current.finish * 1000) - Math.floor(timeTrial.previousFinish * 1000);
    previous.dataset.delta = delta < 0 ? "ahead" : delta > 0 ? "behind" : "";
    previous.textContent = delta === 0 ? "Matched last run" :
      (Math.abs(delta) / 1000).toFixed(3) + " s " + (delta < 0 ? "faster" : "slower") + " than last run";
  }
  const challenge = el("challenge-result");
  const tourNext = el("tour-next");
  const tour = timeTrial ? tourProgress() : null;
  tourNext.hidden = true;
  const award = timeTrial && current.finish !== null ? medalFor(current.finish, course) : null;
  el("results").dataset.medal = award ?? "";
  el("finish-badge").toggleAttribute("hidden", !award);
  el("results").dataset.dnf = current.finish === null;
  const route = el("finish-route");
  route.toggleAttribute("hidden", !timeTrial || Boolean(award));
  if (!route.hasAttribute("hidden")) {
    const { x, y, width, height } = course.bounds;
    route.setAttribute("viewBox", [x, y, width, height].join(" "));
    const path = course.centerline.map(p => p.x + "," + p.y).join(" ");
    for (const line of route.querySelectorAll("polygon")) line.setAttribute("points", path);
    const marker = route.querySelector("circle");
    marker.setAttribute("cx", race.result.x);
    marker.setAttribute("cy", race.result.y);
  }
  el("finish-mode").textContent = !timeTrial ? "Multiplayer" : timeTrial.tourMedal ? "Circuit tour" :
    timeTrial.rival ? "Rival duel" : timeTrial.targetMs ? "Challenge" : "Time trial";
  el("finish-clock").textContent = current.finish === null ? "DNF" : displayTime(current.finish);
  const comparison = el("finish-comparison");
  comparison.hidden = !record || current.finish === null;
  if (!comparison.hidden) {
    const best = recordAtStart.finish;
    const gain = best === null ? 0 : Math.floor(best * 1000) - Math.floor(current.finish * 1000);
    comparison.dataset.record = Boolean(achievements.race);
    comparison.textContent = best === null ? "First finish!" :
      gain === 0 ? "Personal best matched" : gain > 0 ? "New personal best  ·  −" + (gain / 1000).toFixed(3) + " s" :
      "+" + (-gain / 1000).toFixed(3) + " s off your best  ·  " + displayTime(best);
  }

  const chase = el("chase-next");
  chase.hidden = true;
  el("result-rank").hidden = !tour || current.finish === null;
  if (!el("result-rank").hidden) {
    const scores = standings();
    const { rows, overall, finished } = rankings(scores);
    const previousBoard = rankings(scores.map(row => row.course === course
      ? { ...row, best: recordAtStart.finish } : row));
    const local = rows.find(row => row.course === course);
    const old = previousBoard.rows.find(row => row.course === course);
    const gained = old.place ? old.place - local.place : 0;
    const promoted = previousBoard.overall.place ? previousBoard.overall.place - overall.place : 0;
    const unlocked = overall.place && !previousBoard.overall.place;
    const cleanSweep = !course.cupId && !tour.next && (recordAtStart.finish ?? Infinity) > course.medalTimes[0];
    const champion = overall.place === 1 && previousBoard.overall.place !== 1;
    if (unlocked || cleanSweep || champion) {
      el("results-title").textContent = champion ? "Local champion" : cleanSweep ? "All gold!" : "Local rank unlocked";
    }
    el("result-place").textContent = "Circuit #" + local.place + (gained > 0 ? "  ↑" + gained : "") +
      (overall.place ? "   ·   Local overall #" + overall.place + (promoted > 0 ? "  ↑" + promoted : "") :
        "   ·   " + finished + " / " + tracks.length + " circuits");
    el("result-detail").textContent = overall.place
      ? displayMilliseconds(overall.ms) + " total · " + chaseLabel(overall) : chaseLabel(local);
    if (local.next) {
      chase.hidden = false;
      chase.textContent = "Race #" + (local.place - 1) + " · " + local.next.name + " · " + displayMilliseconds(local.next.ms);
      chase.onclick = () => raceRival(course, local.next);
    }
    tourNext.hidden = !!course.cupId || !tour.next || tour.next.course === course;
  }
  challenge.hidden = !timeTrial?.targetMs;
  if (timeTrial?.targetMs) {
    const { targetMs } = timeTrial;
    const delta = current.finish === null ? null : Math.floor(current.finish * 1000) - targetMs;
    const outcome = delta === null ? "Challenge unfinished" : delta === 0 ? "Challenge matched" :
      delta < 0 ? "Challenge beaten" : "Challenge missed";
    const split = delta ? " · " + (Math.abs(delta) / 1000).toFixed(3) + " s " + (delta < 0 ? "ahead" : "behind") : "";
    if (timeTrial.tourMedal) {
      const passed = current.finish !== null && current.finish <= targetMs / 1000;
      const { next, completed, total } = tour;
      challenge.textContent = passed
        ? next ? medalFor(current.finish, course) + " earned · Tour " + completed + " / " + total : "Circuit Tour complete · All medals earned"
        : timeTrial.tourMedal + " target " + displayMilliseconds(targetMs) + split;
      if (passed) tourNext.hidden = false;
    } else if (timeTrial.rival) {
      challenge.textContent = timeTrial.rival.name + " · " + displayMilliseconds(targetMs) + (delta === 0 ? " · Matched" : split);
    } else challenge.textContent = outcome + " · Target " + displayMilliseconds(targetMs) + split;
  }
  const profile = pilots[race.result.pilot];
  const reaction = current.finish === null ? "out" : achievements?.race ? "record" : "retry";
  const line = profile[reaction];
  el("finish-line").textContent = profile.name + "  ·  “" + line + "”";
  el("finish-line").style.color = profile.color;
  const goal = el("next-goal");
  goal.hidden = !record || current.finish === null || Boolean(timeTrial?.targetMs);
  if (!goal.hidden) {
    const target = medalTargets(course).reverse().find(t => t.time < record.finish);
    goal.hidden = !target || !achievements.race;
    if (!goal.hidden) goal.textContent = "Next medal · " + target.name + " at " + displayTime(target.time);
    if (medalFor(current.finish, course)) tourNext.hidden = false;
  }
  if (!tourNext.hidden) {
    const { next } = tour;
    tourNext.textContent = !next ? "Medal board" : next.course === course ? "Go for " + next.name : "Next circuit";
    tourNext.title = next ? next.course.name + " · " + next.name : "All medals";
  }
  if (race.arcade) cup.finish(race);
  updateReplay();
  setAnalysis(false);
  if (achievements?.race || achievements?.lap) audio.play("record");
  else if (race.result.finish !== null) audio.play("finish");
}

async function enterRoom(type, code) {
  if (busy) return;
  el("room-options").close();
  busy = true;
  acceptRoom = true;
  el("menu-notice").textContent = "Connecting to the race server…";
  try {
    await connection.connect();
    if (acceptRoom && !el("menu").hidden && !race) {
      if (!connection.send({ type, code, name: el("pilot-name").value, pilot, setup: equipment.get(pilot), track: selectedTrack.id })) throw new Error();
      el("menu-notice").textContent = "";
    }
  } catch {
    acceptRoom = false;
    if (!race) el("menu-notice").textContent = "Race server unavailable. Time trial is still available.";
  } finally {
    busy = false;
  }
}

const savedTrack = preferences("slipstream-track");
selectedTrack = cup.availableTracks().find(t => t.id === savedTrack) ?? defaultTrack;
if (invite?.course) selectedTrack = invite.course;
showTrackMenu();
function chooseTrack(course) {
  selectedTrack = course;
  preferences("slipstream-track", course.id);
  showTrackMenu();
}
trackPicker.onclick = () => trackSelect.open(selectedTrack, pilot, cup.availableTracks(), chooseTrack);
for (const [id, direction] of [["previous-track", -1], ["next-track", 1]]) {
  el(id).onclick = () => {
    const choices = cup.availableTracks();
    chooseTrack(choices[(choices.indexOf(selectedTrack) + direction + choices.length) % choices.length]);
  };
}
el("open-room").addEventListener("click", () => el("room-options").showModal());
const editor = createControlEditor(el, bindings, updateShortcuts);
updateShortcuts();
for (const id of ["open-controls", "launch-controls", "settings-controls"]) el(id).onclick = editor.open;
const lesson = el("boost-lesson");
for (const button of document.querySelectorAll(".boost-help")) {
  button.addEventListener("click", () => {
    const stats = statsForPilot(pilot, equipment.get(pilot));
    const maximum = stats.boostSpeed * OVERDRIVE_BOOST_FACTOR;
    el("lesson-pilot").textContent = pilots[pilot].name + " · Boost tips";
    el("try-drag").hidden = settings.open;
    el("coast-speed").textContent = stats.topSpeed + " u/s";
    for (const [id, speed] of [["normal", stats.topSpeed], ["both", stats.boostSpeed], ["boost", maximum]]) {
      const limit = el("limit-" + id);
      limit.textContent = Math.round(speed) + " u/s";
      limit.parentElement.style.setProperty("--limit", (100 * speed / maximum) + "%");
    }
    lesson.showModal();
  });
}
el("try-drag").addEventListener("click", () => {
  lesson.close();
  el("controls-card").close();
  startMission(dragTest);
});
el("solo").hidden = !invite;
bindGhostMenu(() => selectedTrack, ghostPicker, el("ghost-preview"));
window.addEventListener("resize", paintPortraits);
const savedPilot = Number(preferences("slipstream-pilot"));
selectPilot(pilots[savedPilot] ? savedPilot : 0);
for (const [index, button] of pilotButtons.entries()) {
  button.addEventListener("click", () => selectPilot(index, true));
  button.addEventListener("pointerenter", event => {
    if (event.pointerType === "mouse") spotlight(index);
  });
  button.addEventListener("pointerleave", () => {
    if (preview === index && index !== pilot && !button.matches(":focus-visible")) endSpotlight();
  });
  button.addEventListener("focus", () => spotlight(index));
}
el("pilot-name").value = preferences("slipstream-name") ?? "";
el("pilot-name").addEventListener("input", () => preferences("slipstream-name", el("pilot-name").value));
if (invite?.code) {
  el("room-code").value = invite.code;
  el("race-now").textContent = "Join invited room";
  el("quick-start-detail").textContent = "Multiplayer · Room " + invite.code;
} else if (invite?.course) {
  el("race-now").textContent = "Race challenge";
  el("quick-start-detail").textContent = [
    invite.course.name, setupLabel(invite), "Target " + displayMilliseconds(invite.targetMs),
  ].join(" · ");
}
el("race-now").addEventListener("click", () => {
  if (invite?.code) enterRoom("join", invite.code);
  else if (invite?.course) startTimeTrial({ ...invite, racerPilot: invite.pilot, setup: setupFor(invite.pilot, invite.setup) });
  else startTimeTrial();
});
el("solo").addEventListener("click", () => startTimeTrial());
el("open-ranks").onclick = () => openRanks();
el("track-place").onclick = () => openRanks(selectedTrack.id);
el("result-rank").onclick = () => openRanks(race.course.id);
el("tour-play").addEventListener("click", startTour);
el("tour-next").addEventListener("click", startTour);
el("open-missions").addEventListener("click", showMissionBoard);
el("mission-back").addEventListener("click", () => {
  showMenu();
  if (fromTitle) showTitle();
});
const trialMenu = createTrialMenu(el, audio, {
  availableTracks: cup.availableTracks,
  trackSelect, chooseTrack,
  choosePilot: selectPilot, equipment,
  best: course => records.read(course.id).finish,
  ghosts: course => showGhostMenu(course, el("trial-ghost")),
  start: () => startTimeTrial(),
});
bindGhostMenu(() => selectedTrack, el("trial-ghost"));
el("launch-race").onclick = () => trialMenu.open(selectedTrack, pilot);
el("launch-arcade").onclick = () => cup.open(pilot);
el("launch-garage").onclick = () => {
  fromTitle = false;
  showMenu();
};
el("launch-missions").onclick = showMissionBoard;
el("launch-tour").onclick = startTour;
el("launch-ranks").onclick = () => openRanks();
el("title-back").onclick = () => {
  if (invite) { location.assign("./"); return; }
  if (room) showMenu();
  showTitle();
};
if (lockedInvite) showMenu("Unlock " + incoming.course.name + " in Arcade to race this challenge.");
else if (invite) showMenu();
else showTitle();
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
el("room-code").addEventListener("input", event => event.target.setCustomValidity(""));
el("join-form").addEventListener("submit", event => {
  event.preventDefault();
  const code = el("room-code").value.trim().toUpperCase();
  if (!/^[A-HJ-NP-Z2-9]{5}$/.test(code)) {
    el("room-code").setCustomValidity("Use five letters or digits, excluding I, O, 0 and 1.");
    el("room-code").reportValidity();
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
    course: race.course, pilot: race.result.pilot, setup: race.result.setup, targetMs: Math.floor(race.result.finish * 1000),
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
  button.addEventListener("click", leaveRace);
}
function menuBack() {
  if (title.visible()) {
    el("launch-options").querySelector(".active").focus();
    return;
  }
  if (!el("results").hidden && !el("finish-analysis").hidden) setAnalysis(false);
  else if (race || room) leaveRace();
  else if (!el("mission-board").hidden) el("mission-back").click();
  else el("title-back").click();
}

const pollMenu = createMenuInput(el, menuBack, pauseTrial);
window.addEventListener("keydown", event => {
  if (event.defaultPrevented || document.querySelector("dialog[open]")) return;
  if (!el("results").hidden && !event.altKey && !event.ctrlKey && !event.metaKey) {
    const analysis = !el("finish-analysis").hidden;
    if (event.code === "KeyV") {
      event.preventDefault();
      if (!event.repeat) setAnalysis(!analysis);
      return;
    }
  }
  if (event.code === "Escape") {
    if (event.repeat) return;
    event.preventDefault();
    if (race?.pause && !race.result) pauseTrial();
    else menuBack();
    return;
  }
  if (race?.result && !event.repeat && !event.altKey && !event.ctrlKey && !event.metaKey &&
      bindings.layouts.keyboard.restart.includes(event.code)) {
    event.preventDefault();
    quickRestart();
  }
});

const guideMode = el("guide-mode");
const savedGuide = preferences("slipstream-guide");
if (["always", "off"].includes(savedGuide)) guideMode.value = savedGuide;
guideMode.onchange = () => preferences("slipstream-guide", guideMode.value);

for (const button of document.querySelectorAll("[data-audio-settings]")) {
  button.addEventListener("click", () => {
    controls.enable(false);
    if (race?.pause && !race.result) pauseTrial();
    el("settings-race-note").hidden = !race?.id || Boolean(race.result);
    el("start-demo").hidden = !canShowDemo();
    settings.showModal();
  });
}
settings.addEventListener("close", () => {
  controls.enable(Boolean(race && !race.result && !pauseMenu.open));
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
// Capture the gesture even when the exhibition consumes it to dismiss the demo.
for (const type of ["pointerdown", "pointerup", "keydown", "click"]) {
  window.addEventListener(type, audio.unlock, true);
}
audio.setVisible(!document.hidden);
document.addEventListener("visibilitychange", () => {
  audio.setVisible(!document.hidden);
  if (document.hidden && race?.pause && !race.result && !settings.open) pauseTrial();
});

const attract = createAttract(el, renderer, () => selectedTrack, still, cup.availableTracks, audio);
function canShowDemo() {
  return !race && !room && !busy && title.visible();
}
el("start-demo").onclick = () => {
  settings.close();
  attract.start();
};

function frame(now) {
  const dt = Math.max(0, Math.min(.1, (now - lastFrame) / 1000));
  lastFrame = now;
  const pads = readGamepads();
  const buttons = padInputs(document.hasFocus() ? pads : []);
  controls.updatePad(buttons);
  pollMenu(now, pads, editor.poll(buttons));
  if (attract.frame(now, dt, canShowDemo(), pads)) {
    requestAnimationFrame(frame);
    return;
  }
  if (el("circuits").open) {
    trackSelect.animate(now);
    requestAnimationFrame(frame);
    return;
  }
  if (el("hangar").open) {
    if (!still.matches) equipment.animate(now);
    requestAnimationFrame(frame);
    return;
  }
  if (cup.visible() || el("trial").open) {
    if (!still.matches) (cup.visible() ? cup : trialMenu).animate(now);
    requestAnimationFrame(frame);
    return;
  }
  animateGarage(now);
  if (race) {
    const paused = pauseMenu.open;
    const { elapsed, countdown, player, renderPlayer, rivals, justEnded, audioPlayer = player } = race.advance(now, dt, controls.read);
    if (race.course.open) missionElapsed = elapsed;
    const visibleCountdown = player.eliminatedAt === null ? countdown : "";
    if (timeTrial?.guide || race.arcade) {
      const guide = el("race-guide");
      if (player.recharging || player.laps || justEnded || (elapsed > 4 && player.crossed)) guide.hidden = true;
      else if (!guide.hidden && race.course.zones.length && elapsed > .4)
        guide.textContent = matchMedia("(pointer: coarse)").matches ? "Tap Switch to match lane colour" : key("polarity") + " · Match lane colour";
      else if (!guide.hidden && player.boosting && guide.textContent !== rechargeGuide) guide.textContent = rechargeGuide;
    }
    hud.countdown(visibleCountdown);
    if (!paused) audio.updateRace(visibleCountdown, player, audioPlayer, justEnded, rivals);
    if (justEnded) {
      controls.enable(false);
      lastHud = -Infinity;
      resultsAt = now + (race.result.eliminatedAt === null ? 0 : 1150);
    }
    if (now >= resultsAt) showResults();
    else if (recordAtStart && player.lapTimes.length > recordedLaps) {
      recordedLaps = player.lapTimes.length;
      records.save(race.course.id, { pilot: player.pilot, setup: player.setup, lap: bestTimedLap(player.lapTimes) });
    }
    race.flushInputs?.(connection.send);

    const replay = !race.result && timeTrial?.ghost;
    const ghost = ghostPose(replay, elapsed);
    if (replay && !ghost && !timeTrial.ghostFinished) {
      timeTrial.ghostFinished = true;
      el("ghost-label").append(" · Finished");
    }
    const pickupAge = audioPlayer.pickupReady ? elapsed - audioPlayer.pickupReady + PICKUP_COOLDOWN : Infinity;
    const showLine = !race.result && (guideMode.value === "always" ||
      (guideMode.value === "auto" && !recordAtStart?.finish));
    renderer.draw(now, renderPlayer, rivals, elapsed, paused ? 0 : dt, ghost, pickupAge, showLine && timeTrial?.line);
    if (now - lastHud >= 80) {
      const ghostGap = timeTrial?.ghost ? checkpointGap(timeTrial.ghostSplits, player) : null;
      const runTime = setRun && race.course.open ? setRun.time + (race.result ? 0 : elapsed) : null;
      hud.update({ player, rivals, elapsed, multiplayer: Boolean(race.id || race.arcade), arcade: race.arcade, connectionNotice: raceMessage, referenceLap: recordAtStart?.lap ?? null, now: elapsed * 1000, course: race.course, pickupAge, ghostGap, runTime, ghostTimes: timeTrial?.ghostSplits });
      renderer.drawMap(renderPlayer, rivals, ghost);
      lastHud = now;
    }
  } else if (!title.visible()) {
    renderer.draw(now, null, [], 0, dt);
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
