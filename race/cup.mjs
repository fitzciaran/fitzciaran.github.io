import { createCollection } from "./collection.mjs";
import { rivalReply, stories, endings } from "./stories.mjs";
import { cups, createArcadeRace, cupStandings, roundMultiplier, scoreRound } from "./arcade.mjs";
import { pilots, drawPortrait } from "./portraits.mjs";

import { drawHull, hullNames } from "./hulls.mjs";

function routeCard(track, active) {
  const card = document.createElement("span");
  if (active) card.setAttribute("aria-current", "step");
  const map = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const { x, y, width, height } = track.bounds;
  map.setAttribute("viewBox", [x, y, width, height].join(" "));
  map.setAttribute("aria-hidden", "true");
  const line = document.createElementNS(map.namespaceURI, "polygon");
  line.setAttribute("points", track.centerline.map(p => p.x + "," + p.y).join(" "));
  map.append(line);
  card.append(map, track.name);
  return card;
}


const wins = [
  "Breakfast is on me!", "One more bow for the crowd.", "Still got a few laps in her.",
  "I’m writing the next manual!", "New benchmark saved.", "First class. As promised.",
];

const places = ["1st", "2nd", "3rd", "4th", "5th", "6th"];

export function createCup(el, preferences, equipment, begin, exit) {
  const panel = el("arcade");
  const event = el("arcade-event");
  const driver = el("arcade-pilot");
  const pace = el("arcade-pace");
  const go = el("arcade-go");
  const names = pilots.map(p => p.name);
  const collection = createCollection(preferences);
  const gallery = el("gallery");
  let reading = false;
  function refreshCount() {
    const total = cups.length * pilots.length;
    const count = cups.reduce((n, c) => n + pilots.filter((_, i) => collection.seen(c.id, i)).length, 0);
    el("ending-count").textContent = count + " / " + total + " endings";
  }
  refreshCount();
  function showGallery() {
    refreshCount();
    el("shelves").replaceChildren(...cups.map(c => {
      const row = document.createElement("section");
      const heading = document.createElement("h3");
      const found = pilots.filter((_, i) => collection.seen(c.id, i)).length;
      heading.textContent = collection.available(c) ? c.name + " · " + found + " / " + pilots.length :
        c.name + " · Locked · " + collection.completed() + " / " + c.requires + " original cups";
      if (c.requires && collection.available(c)) {
        const medal = document.createElement("i");
        medal.className = "cup-medal " + c.id;
        medal.setAttribute("aria-hidden", "true");
        heading.prepend(medal);
      }
      row.append(heading);
      pilots.forEach((p, index) => {
        const card = document.createElement("button");
        const seen = collection.seen(c.id, index);
        card.disabled = !seen;
        card.style.setProperty("--team", p.color);
        const face = document.createElement("canvas");
        face.setAttribute("aria-hidden", "true");
        drawPortrait(face, index, null, seen ? "pose" : "idle");
        const title = document.createElement("strong");
        title.textContent = p.name;
        const caption = document.createElement("span");
        caption.textContent = seen ? endings[c.id][index][0] : "Locked";
        card.append(face, title, caption);
        card.onclick = () => {
          if (!collection.seen(c.id, index)) return;
          reading = complete = true;
          single = undefined;
          cup = c;
          order = [index];
          round = c.courses.length;
          paint();
          panel.showModal();
          go.focus();
        };
        card.setAttribute("aria-label", c.name + " · " + p.name + " · " + caption.textContent);
        row.append(card);
      });
      return row;
    }));
    gallery.showModal();
    gallery.scrollTop = 0;
  }
  el("launch-gallery").onclick = showGallery;
  el("gallery-close").onclick = () => gallery.close();
  let lastFinish, round, scores, nextScores, order, single, pilot, difficulty, complete;
  const bonuses = cups.filter(c => c.requires);
  function refreshEvents() {
    const finished = collection.completed();
    const options = cups.map(c => {
      const locked = !collection.available(c);
      const option = new Option(c.name + " · " + (locked ? "Locked " + finished + "/" + c.requires : c.level), c.id);
      option.disabled = locked;
      return option;
    });
    event.replaceChildren(...options, ...collection.availableTracks().map(t => new Option("Single · " + t.name, t.id)));
    el("bonus-progress").textContent = bonuses.map(c =>
      c.name + (collection.available(c) ? " ✓" : " " + finished + "/" + c.requires)).join("   ·   ") +
      (finished < bonuses.at(-1).requires ? "   ·   Finish different original cups" : "");
  }
  driver.replaceChildren(...names.map(name => new Option(name)));
  let cup;
  const course = () => single || cup.courses[round];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const preview = el("grid-ship").querySelector("canvas").getContext("2d");
  const editor = el("arcade-equipment");
  const showEquipment = equipment.bind(editor, configure);
  const featuredHull = () => featured === pilot && !reading ? equipment.get(pilot).hull : featured;
  function paintShip(t) {
    preview.clearRect(0, 0, 200, 120);
    preview.save();
    const roll = Math.sin(t * 2);
    preview.translate(complete ? 125 : 103, 60 + Math.sin(t * 3) * 4);
    preview.rotate(roll * .09);
    preview.scale(complete ? 2.65 : 3, 3 - Math.abs(roll) * .36);
    drawHull(preview, featuredHull(), pilots[featured].color, roll, complete, 1, t);
    preview.restore();
  }

  let featured, speaker, poseStart, lastDraw;
  function animate(now) {
    if (now - lastDraw < 1000 / 30) return;
    lastDraw = now;
    if (!reduced.matches) paintShip(now / 1000);
    const age = (now - poseStart) / 1000;
    drawPortrait(el("comic-pilot"), speaker, age, "pose");
    if (!el("radio-reply").hidden) drawPortrait(el("reply-face"), respondent, age, age < 1.8 ? "idle" : "pose");
  }

  function speak(index, text) {
    speaker = index;
    poseStart = lastDraw = performance.now();
    el("speaker").textContent = names[index];
    el("speaker").style.background = pilots[index].color;
    el("dialogue").textContent = text;
    drawPortrait(el("comic-pilot"), index, null, "pose");
  }

  let respondent;
  function reply(index, text) {
    respondent = index;
    el("radio-reply").hidden = false;
    el("radio-reply").style.setProperty("--voice", pilots[index].color);
    el("reply-name").textContent = names[index];
    el("reply-line").textContent = text;
    drawPortrait(el("reply-face"), index, null, "pose");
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
    el("radio-reply").hidden = true;
    el("arcade-setup").hidden = editor.hidden = !setup;
    if (setup) showEquipment(pilot);
    el("bonus-progress").hidden = !setup || bonuses.every(collection.available);
    el("cup-scores").hidden = setup || reading;
    if (!setup && !reading) standings();
    const scene = el("comic-scene");
    featured = complete ? order[0] : pilot;
    const badge = el("grid-ship");
    badge.classList.toggle("champion", complete);
    badge.style.setProperty("--team", pilots[featured].color);
    badge.title = names[featured] + " · " + hullNames[featuredHull()];
    badge.querySelector("strong").textContent = complete ? "★ " + names[featured] : hullNames[featuredHull()];
    paintShip(0);
    el("cup-route").replaceChildren(...(single ? [single] : cup.courses).map((t, i) => routeCard(t, i === round)));
    const episode = single || complete ? null : stories[cup.id][round];
    const artwork = single ? cups.find(c => c.courses.includes(single)) : cup;
    scene.dataset.story = artwork.id;
    scene.classList.toggle("bonus", !!artwork.requires);
    scene.dataset.panel = single ? artwork.courses.indexOf(single) : round;
    if (complete) {
      const place = order.indexOf(pilot);
      el("arcade-title").textContent = place === 0 ? "Cup champion!" : cup.name + " · " + places[place];
      const [chapter, line, rival, reaction] = endings[cup.id][featured];
      el("chapter").textContent = chapter;
      speak(featured, line);
      reply(rival, reaction);
      if (reading) {
        el("arcade-title").textContent = cup.name;
        el("arcade-tip").textContent = "Ending gallery · " + names[featured] + " wins";
        go.textContent = "Back to gallery";
        return;
      }
      el("arcade-tip").textContent = names[featured] + " wins the " + cup.name + " · " +
        scores[featured] + " points" + (scores[featured] === scores[order[1]] ? " · Decided by the last race" : "");
      go.textContent = "Play again";
    } else {
      const [chapter, speaker, text] = episode ?? [single.name, pilot, single.description];
      el("arcade-title").textContent = single ? "Single race" : cup.name;
      el("chapter").textContent = single ? single.name : (round + 1) + " / 4   " + chapter;
      speak(speaker, text);
      if (!single) reply(...rivalReply(cup.id, round, lastFinish));
      el("arcade-tip").textContent = single ? "Three laps against the other pilots. Collect orange diamonds to drop trails." :
        setup ? "Four races · 9 / 6 / 4 / 2 / 1 / 0 points by place. " + (difficulty ? "Knockouts score zero." : "No knockouts on Rookie.") :
          "Next up · " + course().name + " · " + course().description;
      if (cup?.rule) el("arcade-tip").textContent = setup ? cup.rule : cup.rule + " · " + course().description;
      go.textContent = "Race " + course().name;
    }
  }

  function configure() {
    if (event.selectedOptions[0]?.disabled) event.selectedIndex = 0;
    cup = cups.find(c => c.id === event.value);
    single = collection.availableTracks().find(t => t.id === event.value);
    pilot = driver.selectedIndex;
    difficulty = pace.selectedIndex;
    paint();
  }
  event.onchange = driver.onchange = pace.onchange = configure;
  function open(selectedPilot) {
    round = 0;
    lastFinish = undefined;
    reading = complete = false;
    scores = names.map(() => 0);
    refreshEvents();
    event.value = preferences("slipstream-event") || cups[0].id;
    if (event.selectedIndex < 0) event.selectedIndex = 0;
    driver.selectedIndex = selectedPilot;
    pace.selectedIndex = Math.min(2, Math.max(0, Number(preferences("slipstream-pace")) || 0));
    configure();
    panel.showModal();
    go.focus({ preventScroll: true });
  }
  function launch(delay = 3000) {
    panel.close();
    preferences("slipstream-event", event.value);
    preferences("slipstream-pace", String(difficulty));
    begin(createArcadeRace({ start: performance.now() + delay, course: course(), pilot, setup: equipment.get(pilot), names, difficulty, cup }));
  }
  go.onclick = () => reading ? panel.close() : complete ? open(pilot) : launch();
  function leave() {
    panel.close();
    if (reading) gallery.close();
    else exit();
  }
  panel.oncancel = e => { e.preventDefault(); reading ? panel.close() : leave(); };
  el("arcade-exit").onclick = leave;

  function finish(race) {
    const place = race.order.indexOf(race.result);
    nextScores = scoreRound(scores, race.order, roundMultiplier(cup, round));
    lastFinish = race.order.map(r => r.pilot);
    order = cupStandings(nextScores, lastFinish);
    if (race.result.finish !== null) el("results-title").textContent = places[place] + " place";
    el("finish-mode").textContent = single ? "Arcade" : cup.name + " · " + (round + 1) + " / 4";
    el("finish-comparison").hidden = !!single;
    el("finish-comparison").textContent = "+" + (nextScores[pilot] - scores[pilot]) + " points · " +
      places[order.indexOf(pilot)] + " in cup";
    el("finish-comparison").dataset.record = place === 0;
    const report = el("flag-report");
    report.hidden = race.result.finish == null;
    if (!report.hidden) {
      const ahead = race.order[place - 1];
      const delta = ahead ? Math.floor(race.result.finish*1000) - Math.floor(ahead.finish*1000) : 0;
      const gained = race.finalLapPlace - (place + 1);
      const highlight = ahead && delta <= 500
        ? "Photo finish · " + (delta / 1000).toFixed(3) + " s behind " + ahead.name
        : gained > 0 ? "Final lap · " + places[race.finalLapPlace - 1] + " → " + places[place]
        : ahead ? (delta / 1000).toFixed(3) + " s behind " + ahead.name
        : names[pilot] + " · “" + wins[pilot] + "”";
      report.textContent = highlight;
      if (place === 0) el("finish-line").textContent = names[pilot] + " · “" + wins[pilot] + "”";
    }
    el("arcade-next").hidden = !!single;
    if (single) return;
    el("arcade-next").textContent = round === cup.courses.length - 1 ? "Final standings" : "Next · " + cup.courses[round + 1].name;
  }

  el("arcade-next").onclick = () => {
    if (single || complete || panel.open) return;
    scores = nextScores;
    complete = ++round === cup.courses.length;
    paint();
    panel.showModal();
    go.focus({ preventScroll: true });
    if (!complete) return;
    const locked = bonuses.filter(c => !collection.available(c));
    if (collection.unlock(cup.id, order[0])) {
      const reward = locked.find(c => collection.available(c));
      el("arcade-tip").textContent += reward ? " · Unlocked " + reward.name + "!" : " · New gallery ending";
      refreshCount();
    }
  };
  return { availableTracks: collection.availableTracks, open, finish, animate, retry: () => launch(1000), visible: () => panel.open };
}
