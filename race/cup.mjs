import { createCollection } from "./collection.mjs";
import { episodes, comicSequence } from "./after-dark.mjs";
import { speechCues } from "./portrait-faces.mjs";
import { rivalReply, stories, endings } from "./stories.mjs";
import { tournamentPanel } from "./tournament.mjs";
import { cups, createArcadeRace, cupStandings, roundMultiplier, scoreRound } from "./arcade.mjs";
import { pilots, drawPortrait, drawSpeakingPortrait } from "./portraits.mjs";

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

export function createCup(el, preferences, equipment, trackSelect, begin, exit) {
  const panel = el("arcade");
  const event = el("arcade-event");
  const driver = el("arcade-pilot");
  const pace = el("arcade-pace");
  const go = el("arcade-go");
  const names = pilots.map(p => p.name);
  const collection = createCollection(preferences);
  const gallery = el("gallery");
  const series = el("arcade-series");
  const gallerySeries = el("gallery-series");
  series.value = gallerySeries.value = preferences("slipstream-series") === "classic" ? "classic" : "dark";
  series.onchange = () => {
    preferences("slipstream-series", series.value);
    gallerySeries.value = series.value;
    paint();
  };
  gallerySeries.onchange = showGallery;
  let reading = false;
  function refreshCount() {
    const total = cups.length * pilots.length;
    const count = cups.reduce((n, c) => n + pilots.filter((_, i) => collection.seen(c.id, i)).length, 0);
    el("ending-count").textContent = count + " / " + total + " endings";
  }
  refreshCount();
  function showGallery() {
    refreshCount();
    const dark = gallerySeries.value === "dark";
    el("shelves").replaceChildren(...cups.map(c => {
      const row = document.createElement("section");
      const heading = document.createElement("h3");
      const found = pilots.filter((_, i) => collection.seen(c.id, i)).length;
      heading.textContent = collection.available(c) ? c.name + " · " + found + " / " + pilots.length :
        c.name + " · Locked · " + collection.completed() + " / " + c.requires + " original cups";
      if (dark && collection.available(c)) heading.textContent += " · " + episodes[c.id].title;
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
        drawPortrait(face, index, null, seen ? (dark ? "uneasy" : "pose") : "idle");
        const title = document.createElement("strong");
        title.textContent = p.name;
        const caption = document.createElement("span");
        caption.textContent = seen ? (dark ? episodes[c.id].endings[index].title : endings[c.id][index][0]) : "Locked";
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
    if (!gallery.open) gallery.showModal();
    gallery.scrollTop = 0;
  }
  el("launch-gallery").onclick = showGallery;
  el("gallery-close").onclick = () => gallery.close();
  let lastFinish, round, scores, nextScores, order, single, pilot, difficulty, complete;
  const bonuses = cups.filter(c => c.requires);
  function refreshEvents() {
    const finished = collection.completed();
    el("bonus-progress").textContent = bonuses.map(c =>
      c.name + (collection.available(c) ? " ✓" : " " + finished + "/" + c.requires)).join("   ·   ") +
      (finished < bonuses.at(-1).requires ? "   ·   Finish different original cups" : "");
  }
  driver.onclick = () => equipment.open(pilot, course(), index => {
    const samePilot = index === pilot;
    pilot = index;
    configure(samePilot);
  });
  let cup;
  const course = () => single || cup.courses[round];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const preview = el("grid-ship").querySelector("canvas").getContext("2d");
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

  let featured, speaker, poseStart, lastDraw, voice, answer, speakerMood, replyMood;
  function animate(now) {
    if (now - lastDraw < 1000 / 30) return;
    lastDraw = now;
    if (!reduced.matches) paintShip(now / 1000);
    const age = (now - poseStart) / 1000;
    const exchange = !el("radio-reply").hidden;
    let mood = speakerMood;
    // The listener reacts as the other pilot delivers the last part of the line.
    if (exchange && age > answer.start + (answer.end - answer.start) * .68) {
      if (speakerMood === "idle") mood = "uneasy";
      if (speakerMood === "uneasy" && replyMood === "dread") mood = "dread";
    }
    drawSpeakingPortrait(el("comic-pilot"), speaker, age, mood, voice);
    if (exchange) {
      const listening = age < answer.start && replyMood === "dread";
      drawSpeakingPortrait(el("reply-face"), respondent, age, listening ? "uneasy" : replyMood, answer);
    }
  }

  function speak(index, text, mood = "pose") {
    speakerMood = mood;
    voice = speechCues(text, .18);
    speaker = index;
    poseStart = lastDraw = performance.now();
    el("speaker").textContent = names[index];
    el("speaker").style.background = pilots[index].color;
    el("dialogue").textContent = text;
    drawPortrait(el("comic-pilot"), index, null, mood);
  }

  let respondent;
  function reply(index, text, mood = "pose") {
    replyMood = mood;
    answer = speechCues(text, voice.end + .32);
    respondent = index;
    el("radio-reply").hidden = false;
    el("radio-reply").style.setProperty("--voice", pilots[index].color);
    el("reply-name").textContent = names[index];
    el("reply-line").textContent = text;
    drawPortrait(el("reply-face"), index, null, mood);
  }

  function standings() {
    el("cup-scores").replaceChildren(...order.map((index, i) => {
      const row = document.createElement("span");
      row.classList.toggle("human", pilot === index);
      row.textContent = places[i] + "  " + names[index] + "  ·  " + scores[index];
      return row;
    }));
  }

  const back = el("comic-back");
  const skip = el("comic-skip");
  let pages = [], page = 0, actionLabel;

  function classicPanel() {
    if (complete) {
      const [caption, line, rival, reply] = endings[cup.id][featured];
      return { caption, speaker: featured, line, rival, reply };
    }
    const [chapter, speaker, line] = stories[cup.id][round];
    const [rival, reply] = rivalReply(cup.id, round, lastFinish);
    return { caption: (round + 1) + " / 4   " + chapter, speaker, line, rival, reply };
  }

  function showPage(index) {
    page = index;
    const frame = pages[page];
    const last = page === pages.length - 1;
    const still = el("dark-panel");
    still.hidden = !frame.art;
    if (frame.art) {
      still.dataset.sheet = frame.art.sheet;
      still.style.backgroundPosition = frame.art.x + "% " + frame.art.y + "%";
    }
    el("duel-panel").hidden = !frame.radio;
    if (frame.radio) {
      drawPortrait(el("duel-player"), frame.speaker, null, "boost");
      drawPortrait(el("duel-rival"), frame.rival, null, "boost");
    }
    el("chapter").textContent = frame.caption;
    el("comic-position").textContent = "Panel " + (page + 1) + " / " + pages.length;
    speak(frame.speaker, frame.line, frame.mood);
    reply(frame.rival, frame.reply, frame.replyMood);
    back.disabled = page === 0;
    skip.hidden = complete || last;
    go.textContent = last ? actionLabel : "Next panel ›";
  }

  back.onclick = () => {
    if (page > 0) showPage(page - 1);
    if (back.disabled) go.focus({ preventScroll: true });
  };
  skip.onclick = () => launch();

  function paint(keepPage = false) {
    const setup = round === 0;
    el("radio-reply").hidden = true;
    el("arcade-setup").hidden = !setup;
    if (setup) driver.textContent = names[pilot] + " · Pilot setup ›";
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
    const selected = reading ? gallerySeries.value : series.value;
    const dark = !single && selected === "dark" ? episodes[cup.id] : null;
    series.hidden = !setup || !!single;
    panel.classList.toggle("after-dark", !!dark);
    el("episode-title").hidden = !dark;
    el("episode-title").textContent = dark ? "After Dark  /  " + dark.title : "";
    pages = single ? [] : dark ? comicSequence(cup.id, round, lastFinish, featured) : [classicPanel()];
    if (!single && !reading) {
      pages.unshift(tournamentPanel(cup.id, round, pilot, lastFinish, complete ? featured : undefined, names));
    }
    el("comic-position").hidden = back.hidden = pages.length < 2;
    skip.hidden = true;
    const artwork = single ? cups.find(c => c.courses.includes(single)) : cup;
    scene.dataset.story = artwork.id;
    scene.classList.toggle("bonus", !!artwork.requires);
    scene.dataset.panel = single ? artwork.courses.indexOf(single) : round;
    if (complete) {
      const place = order.indexOf(pilot);
      el("arcade-title").textContent = place === 0 ? "Cup champion!" : cup.name + " · " + places[place];
      if (reading) {
        el("arcade-title").textContent = cup.name;
        el("arcade-tip").textContent = "Ending gallery · " + names[featured] + " wins";
        actionLabel = "Back to gallery";
      } else {
        el("arcade-tip").textContent = names[featured] + " wins the " + cup.name + " · " +
          scores[featured] + " points" + (scores[featured] === scores[order[1]] ? " · Decided by the last race" : "");
        actionLabel = "Play again";
      }
    } else {
      el("arcade-title").textContent = single ? "Single race" : cup.name;
      el("arcade-tip").textContent = single ? "Three laps against the other pilots. Collect orange diamonds to drop trails." :
        setup ? "Four races · 9 / 6 / 4 / 2 / 1 / 0 points by place. " + (difficulty ? "Knockouts score zero." : "No knockouts on Rookie.") :
          "Next up · " + course().name + " · " + course().description;
      if (cup?.rule) el("arcade-tip").textContent = setup ? cup.rule : cup.rule + " · " + course().description;
      actionLabel = "Race " + course().name;
    }
    if (single) {
      page = 0;
      el("dark-panel").hidden = el("duel-panel").hidden = true;
      el("chapter").textContent = single.name;
      speak(pilot, single.description);
      go.textContent = actionLabel;
    } else showPage(keepPage ? page : 0);
  }

  function configure(keepPage = false) {
    single = collection.availableTracks().find(t => t.id === event.value);
    cup = single ? undefined : cups.find(c => c.id === event.value && collection.available(c)) ?? cups[0];
    event.value = (single ?? cup).id;
    event.textContent = single ? "Single · " + single.name + " ›" : cup.name + " · " + cup.level + " ›";
    difficulty = pace.selectedIndex;
    paint(keepPage);
  }
  function chooseEvent(item) {
    event.value = item.id;
    configure();
  }
  event.onclick = () => trackSelect.open(course(), pilot, collection.availableTracks(), chooseEvent, chooseEvent);
  pace.onchange = () => configure(true);
  function open(selectedPilot) {
    round = 0;
    lastFinish = undefined;
    reading = complete = false;
    scores = names.map(() => 0);
    refreshEvents();
    event.value = preferences("slipstream-event") || cups[0].id;
    pilot = selectedPilot;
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
  go.onclick = () => {
    if (page + 1 < pages.length) showPage(page + 1);
    else if (reading) panel.close();
    else if (complete) open(pilot);
    else launch();
  };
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
