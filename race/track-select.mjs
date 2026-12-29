import { artRevision } from "./relief.mjs";
import { cups } from "./arcade.mjs";
import { createRenderer } from "./render.mjs";
import { displayTime, medalFor, medalTargets } from "./timing.mjs";
import { setupLabel } from "./equipment.mjs";
import { pilots } from "./portraits.mjs";

export function decorate(button, track) {
  const cup = cups.find(c => c.courses.includes(track));
  const banner = button.querySelector(".cup-art");
  banner.dataset.story = cup.id;
  banner.dataset.panel = cup.courses.indexOf(track);
  banner.classList.toggle("bonus", !!cup.requires);
  button.style.setProperty("--edge", track.edge);
  return cup.name;
}

export function drawRoute(svg, course, direction = false) {
  const { x, y, width, height } = course.bounds;
  svg.setAttribute("viewBox", [x, y, width, height].join(" "));
  svg.querySelector("polygon").setAttribute("points", course.centerline.map(p => p.x + "," + p.y).join(" "));
  if (!direction) return;
  const marker = svg.querySelector("path") ?? document.createElementNS(svg.namespaceURI, "path");
  const start = course.pointAt(0);
  marker.setAttribute("d", "M-1 -1 L1.45 0 -1 1 -.55 0Z");
  marker.setAttribute("transform", "translate(" + start.x + " " + start.y + ") rotate(" +
    start.angle * 180 / Math.PI + ") scale(" + width * .046 + ")");
  svg.append(marker);
}

function node(tag, text) {
  const item = document.createElement(tag);
  item.textContent = text;
  return item;
}

function recordRow(label, record) {
  const row = node("div", label);
  for (const [time, by] of [[record.finish, record.finishBy], [record.lap?.duration, record.lapBy]]) {
    const cell = node("b", displayTime(time ?? null));
    if (time) cell.append(node("small", setupLabel(by)));
    row.append(cell);
  }
  return row;
}

export function createTrackSelect(el, audio, records) {
  const panel = el("circuits");
  const canvas = el("circuit-view");
  const cupList = el("cup-list");
  const courseList = el("course-list");
  const lock = el("choose-course");
  const full = el("choose-cup");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let cup, course, pilot, unlocked, renderer, lastDraw, lastArt;
  const cards = [];
  const wrap = (items, current, step) => items[(items.indexOf(current) + step + items.length) % items.length];

  for (const item of cups) {
    const button = node("button", item.name.replace(/ Cup$/, ""));
    button.onclick = () => select(item.courses[0]);
    cupList.append(button);
  }

  function paintCup() {
    cups.forEach((item, index) => {
      const button = cupList.children[index];
      const locked = !unlocked.includes(item.courses[0]);
      button.setAttribute("aria-pressed", item === cup);
      button.setAttribute("aria-label", item.name + (locked ? " locked" : ""));
      button.classList.toggle("locked", locked);
    });
    cup.courses.forEach((item, index) => {
      if (!cards[index]) {
        const card = document.createElement("button");
        card.innerHTML = '<span class="cup-art" aria-hidden="true"></span><svg aria-hidden="true"><polygon/></svg><span></span>';
        card.onclick = () => select(cup.courses[index]);
        cards.push(card);
        courseList.append(card);
      }
      const card = cards[index];
      decorate(card, item);
      drawRoute(card.querySelector("svg"), item);
      card.lastElementChild.textContent = item.name;
      const best = records.read(item.id).finish;
      card.dataset.medal = best == null ? "" : medalFor(best, item) ?? "";
    });
  }

  function select(item, sound = true) {
    if (sound) audio.play("gate");
    course = item;
    if (!cup?.courses.includes(course)) {
      cup = cups.find(c => c.courses.includes(course));
      paintCup();
    }
    const index = cup.courses.indexOf(course);
    cards.forEach((card, i) => card.setAttribute("aria-pressed", i === index));
    panel.style.setProperty("--edge", course.edge);
    el("circuit-round").textContent = cup.name + "  /  " + cup.level + "  /  " + (index + 1) + " of " + cup.courses.length;
    el("circuit-name").textContent = course.name;
    el("circuit-tip").textContent = course.description;
    const best = records.read(course.id);
    el("circuit-medals").replaceChildren(...medalTargets(course).map(({ name, time }) => {
      const earned = best.finish != null && best.finish <= time;
      const medal = node("div", name + (earned ? " ✓" : ""));
      medal.dataset.medal = name;
      medal.append(node("b", displayTime(time)));
      return medal;
    }));
    const heading = node("div", "Records");
    heading.append(node("span", "Race"), node("span", "Lap"));
    el("circuit-records").replaceChildren(heading, recordRow("Overall", best),
      recordRow(pilots[pilot].name, records.read(course.id, pilot)));
    const locked = !unlocked.includes(course);
    lock.disabled = full.disabled = locked;
    el("circuit-hint").textContent = locked
      ? "Unlock in Arcade · Finish " + cup.requires + (cup.requires === 1 ? " original cup" : " different original cups")
      : matchMedia("(pointer: coarse)").matches ? "Swipe cups or tracks" : "← →  Track     ↑ ↓  Cup";
    lock.textContent = locked ? "Locked" : full.hidden ? "Lock in ›" : "Single race ›";
    lastDraw = -Infinity;
  }

  function moveCup(step) {
    select(wrap(cups, cup, step).courses[0]);
  }
  function moveCourse(step) {
    select(wrap(cup.courses, course, step));
  }
  el("cup-prev").onclick = () => moveCup(-1);
  el("cup-next").onclick = () => moveCup(1);
  el("course-prev").onclick = () => moveCourse(-1);
  el("course-next").onclick = () => moveCourse(1);
  el("circuits-back").onclick = () => panel.close();

  function swipe(area, move) {
    let start, moved;
    area.addEventListener("pointerdown", e => {
      if (!e.isPrimary) return;
      moved = false;
      start = { x: e.clientX, y: e.clientY };
    });
    area.addEventListener("pointerup", e => {
      if (!start || !e.isPrimary) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      start = null;
      moved = Math.abs(dx) > Math.max(35, Math.abs(dy) * 1.4);
      if (moved) move(dx < 0 ? 1 : -1);
    });
    // Touch browsers can deliver a click on the original card after a swipe.
    area.addEventListener("click", e => {
      if (moved && e.detail) e.stopPropagation();
      moved = false;
    }, true);
    area.addEventListener("pointercancel", () => { start = null; });
  }
  swipe(canvas, moveCourse);
  swipe(courseList, moveCourse);
  swipe(cupList, moveCup);

  function open(track, index, available, choose, chooseCup) {
    pilot = index;
    unlocked = available;
    cup = null;
    full.hidden = !chooseCup;
    function commit(callback, item) {
      if (!unlocked.includes(course)) return;
      panel.close();
      audio.play("gate");
      callback(item);
    }
    lock.onclick = () => commit(choose, course);
    full.onclick = chooseCup ? () => commit(chooseCup, cup) : null;
    select(track, false);
    audio.play("open");
    panel.showModal();
    panel.scrollTop = 0;
    lock.focus({ preventScroll: true });
    renderer ??= createRenderer(canvas, null, { preview: course });
    animate(performance.now());
  }

  new ResizeObserver(() => {
    if (!panel.open || !renderer) return;
    renderer.resize();
    lastDraw = -Infinity;
  }).observe(canvas);

  function animate(now) {
    // A still preview also needs one redraw when a pending bake arrives.
    if (lastDraw !== -Infinity && (still.matches ? lastArt === artRevision : now - lastDraw < 1000 / 30)) return;
    lastArt = artRevision;
    renderer.setTrack(course);
    renderer.draw(now, null, [], 0, 0);
    lastDraw = now;
  }

  return { open, animate };
}
