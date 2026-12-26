import { cupTracks, createArcadeRace, scoreRound, prizes } from "./arcade.mjs";
import { tracks } from "./tracks.mjs";
import { pilots, drawPortrait } from "./portraits.mjs";

const chapters = [
  ["Blackout", 2, "The beacon’s dead. Each circuit feeds one of its coils. Four races to light it up again. Winner keeps the cup!"],
  ["Live wire", 0, "One coil down! Those orange diamonds leave a nasty trail. Drop one on the straight and watch your mirrors."],
  ["Mind the gap", 3, "Hit the lime ramp on the right and stick the landing for a speed burst! The left bridge slows you down, but it charges your ship."],
  ["Last light", 1, "One more coil, darling. When that light comes on, the whole city will see who took the crown."],
];
const places = ["1st", "2nd", "3rd", "4th"];

export function createCup(el, preferences, begin, exit) {
  const panel = el("arcade");
  const event = el("arcade-event");
  const driver = el("arcade-pilot");
  const pace = el("arcade-pace");
  const go = el("arcade-go");
  const names = pilots.map(p => p.name);
  let round, scores, nextScores, order, single, pilot, difficulty, complete;
  event.replaceChildren(new Option("Beacon Cup · 4 races", ""), ...tracks.map(t => new Option("Single · " + t.name, t.id)));
  driver.replaceChildren(...names.map(name => new Option(name)));
  const course = () => single || cupTracks[round];

  let speaker, poseStart, lastDraw;
  function animate(now) {
    if (now - lastDraw < 1000 / 30) return;
    lastDraw = now;
    drawPortrait(el("comic-pilot"), speaker, (now - poseStart) / 1000, "pose");
  }

  function speak(index, text) {
    speaker = index;
    poseStart = lastDraw = performance.now();
    el("speaker").textContent = names[index];
    el("dialogue").textContent = text;
    drawPortrait(el("comic-pilot"), index, null, "pose");
  }

  function standings() {
    el("cup-scores").replaceChildren(...order.map((index, i) => {
      const row = document.createElement("span");
      row.classList.toggle("human", pilot === index);
      row.textContent = places[i] + "  " + names[index] + "  ·  " + scores[index];
      return row;
    }));
  }

  function paint() {
    const setup = round === 0;
    el("arcade-setup").hidden = !setup;
    el("cup-scores").hidden = setup;
    if (!setup) standings();
    const scene = el("comic-scene");
    scene.dataset.panel = complete ? 4 : round;
    if (complete) {
      const place = order.indexOf(pilot);
      el("arcade-title").textContent = place === 0 ? "Cup champion!" : "Beacon Cup · " + places[place];
      el("chapter").textContent = "The city lights up";
      speak(order[0], place === 0 ? "Look at that skyline! We brought the city back. And I’m taking the cup home." :
        "The beacon’s burning bright. I’ll keep the cup warm for your rematch!");
      el("arcade-tip").textContent = "Final standings · Ties go to the better finish in the last race.";
      go.textContent = "Play again";
    } else {
      const [chapter, speaker, text] = chapters[round];
      el("arcade-title").textContent = single ? "Single race" : "Beacon Cup";
      el("chapter").textContent = single ? single.name : (round + 1) + " / 4   " + chapter;
      speak(single ? pilot : speaker, single ? single.description : text);
      el("arcade-tip").textContent = single ? "Three laps against the other pilots. Collect orange diamonds to drop trails." :
        setup ? "Four races · 9 / 6 / 4 / 2 points by place. " + (difficulty ? "Knockouts score zero." : "No knockouts on Rookie.") :
          "Next up · " + course().name + " · " + course().description;
      go.textContent = "Race " + course().name;
    }
  }

  function configure() {
    single = tracks.find(t => t.id === event.value);
    pilot = driver.selectedIndex;
    difficulty = pace.selectedIndex;
    paint();
  }
  event.onchange = driver.onchange = pace.onchange = configure;
  function open(selectedPilot) {
    round = 0;
    complete = false;
    scores = names.map(() => 0);
    event.selectedIndex = 0;
    driver.selectedIndex = selectedPilot;
    pace.selectedIndex = Math.min(2, Math.max(0, Number(preferences("slipstream-pace")) || 0));
    configure();
    panel.showModal();
    go.focus({ preventScroll: true });
  }
  function launch(delay = 3000) {
    panel.close();
    preferences("slipstream-pace", String(difficulty));
    begin(createArcadeRace({ start: performance.now() + delay, course: course(), pilot, names, difficulty }));
  }
  go.onclick = () => complete ? open(pilot) : launch();
  function leave() {
    panel.close();
    exit();
  }
  panel.oncancel = e => { e.preventDefault(); leave(); };
  el("arcade-exit").onclick = leave;

  function finish(race) {
    const place = race.order.indexOf(race.result);
    nextScores = scoreRound(scores, race.order);
    order = race.order.map(r => r.pilot).sort((a,b) => nextScores[b] - nextScores[a]);
    if (race.result.finish !== null) el("results-title").textContent = places[place] + " place";
    el("finish-mode").textContent = single ? "Arcade" : "Beacon Cup · " + (round + 1) + " / 4";
    el("finish-comparison").hidden = !!single;
    el("finish-comparison").textContent = "+" + (nextScores[pilot] - scores[pilot]) + " points · " +
      places[order.indexOf(pilot)] + " in cup";
    el("finish-comparison").dataset.record = place === 0;
    el("arcade-next").hidden = !!single;
    el("arcade-next").textContent = round === cupTracks.length - 1 ? "Final standings" : "Continue";
  }

  el("arcade-next").onclick = () => {
    scores = nextScores;
    complete = ++round === cupTracks.length;
    paint();
    panel.showModal();
    go.focus({ preventScroll: true });
  };
  return { open, finish, animate, retry: () => launch(1000), visible: () => panel.open };
}
