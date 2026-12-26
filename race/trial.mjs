import { pilots, drawPortrait } from "./portraits.mjs";
import { cups } from "./arcade.mjs";
import { hullNames } from "./hulls.mjs";
import { displayTime, medalFor, medalTargets } from "./timing.mjs";

function decorate(button, track) {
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

export function createTrialMenu(el, audio, { availableTracks, chooseTrack, choosePilot, best, ghosts, start }) {
  const panel = el("trial");
  const grid = el("trial-grid");
  const filter = el("trial-filter");
  const targets = el("trial-targets");
  const ghost = el("trial-ghost");
  const pair = el("trial-pair");
  const go = el("trial-start");
  const back = el("trial-back");
  const portrait = el("trial-portrait");
  let tracks, course, pilot, pickingPilot, active, poseStart, lastDraw;

  function feature(index) {
    active = index;
    poseStart = performance.now();
    lastDraw = -Infinity;
    audio.featurePilot(index);
  }

  function markGhost() {
    for (const button of targets.children) {
      button.setAttribute("aria-pressed", button.value === ghost.value);
    }
  }
  ghost.addEventListener("change", markGhost);

  function review() {
    panel.scrollTop = 0;
    filter.hidden = true;
    targets.hidden = false;
    grid.hidden = true;
    pair.hidden = el("trial-actions").hidden = false;
    el("trial-heading").textContent = "Time trial";
    back.textContent = "‹ Main menu";
    el("trial-number").textContent = decorate(el("trial-course"), course);
    el("trial-name").textContent = course.name;
    drawRoute(pair.querySelector("svg"), course, true);
    el("trial-role").textContent = pilots[pilot].role + " · " + hullNames[pilot];
    el("trial-pilot").textContent = pilots[pilot].name;
    el("trial-driver").style.setProperty("--tint", pilots[pilot].color);
    const pb = best(course);
    el("trial-best").textContent = displayTime(pb);
    ghosts(course);
    targets.replaceChildren(...medalTargets(course).map(({ name, time }) => {
      const button = document.createElement("button");
      button.type = "button";
      button.value = name.toLowerCase();
      const earned = pb != null && pb <= time;
      button.setAttribute("aria-label", "Race " + name + " ghost, " + time + " seconds" + (earned ? ", earned" : ""));
      const label = document.createElement("span");
      label.textContent = name + (earned ? " ✓" : "");
      button.append(label, displayTime(time));
      button.onclick = () => {
        ghost.value = button.value;
        ghost.dispatchEvent(new Event("change"));
        audio.play("gate");
      };
      return button;
    }));
    markGhost();
    feature(pilot);
    drawPortrait(portrait, pilot, null, "pose");
    go.focus();
  }

  function browse(drivers) {
    audio.play("open");
    pickingPilot = drivers;
    targets.hidden = true;
    filter.hidden = drivers;
    if (!drivers) {
      filter.replaceChildren(new Option("All cups", ""), ...cups
        .filter(c => tracks.includes(c.courses[0])).map(c => new Option(c.name, c.id)));
    }
    pair.hidden = el("trial-actions").hidden = true;
    grid.hidden = false;
    back.textContent = "‹ Back";
    el("trial-heading").textContent = drivers ? "Choose pilot" : "Choose track";
    populate(drivers ? pilots : tracks);
  }

  filter.onchange = () => {
    panel.scrollTop = 0;
    populate(cups.find(c => c.id === filter.value)?.courses ?? tracks, false);
  };

  function populate(items, focus = true) {
    const drivers = pickingPilot;
    const selected = drivers ? pilot : items.indexOf(course);
    grid.replaceChildren(...items.map((item, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-pressed", index === selected);
      const art = drivers ? document.createElement("canvas") : pair.querySelector("svg").cloneNode(true);
      art.setAttribute("aria-hidden", "true");
      if (drivers) {
        button.style.setProperty("--tint", item.color);
        drawPortrait(art, index, null, "idle");
        const highlight = () => {
          if (active !== index) drawPortrait(grid.children[active].querySelector("canvas"), active, null, "idle");
          feature(index);
          drawPortrait(art, index, null, "pose");
        };
        button.onfocus = highlight;
        button.onpointerenter = highlight;
      } else {
        const banner = document.createElement("span");
        banner.className = "cup-art";
        banner.setAttribute("aria-hidden", "true");
        const label = document.createElement("small");
        button.append(banner, label);
        label.textContent = decorate(button, item);
        drawRoute(art, item, true);
      }
      const name = document.createElement("strong");
      name.textContent = item.name;
      const detail = document.createElement("small");
      if (drivers) detail.textContent = item.role + " · " + hullNames[index];
      else {
        const pb = best(item);
        const medal = pb == null ? null : medalFor(pb, item);
        detail.textContent = pb == null ? "Bronze " + displayTime(item.medalTimes[2]) :
          (medal ?? "PB") + " " + displayTime(pb);
      }
      button.append(art, name, detail);
      button.onclick = () => {
        if (drivers) {
          pilot = index;
          choosePilot(index);
          audio.selectPilot(index);
        } else {
          course = item;
          chooseTrack(item);
          audio.play("gate");
        }
        review();
      };
      return button;
    }));
    if (focus) grid.children[selected].focus();
  }

  function close() {
    audio.featurePilot(null);
    panel.close();
  }
  back.onclick = () => grid.hidden ? close() : review();
  panel.oncancel = event => { event.preventDefault(); back.click(); };
  el("trial-course").onclick = () => browse(false);
  el("trial-driver").onclick = () => browse(true);
  go.onclick = () => { close(); start(); };
  panel.onkeydown = event => {
    if (event.code === "Escape") {
      event.preventDefault();
      if (!event.repeat) back.click();
      return;
    }
    if (event.code === "Enter" && event.repeat) event.preventDefault();
    if (!event.code.startsWith("Arrow") || event.target === filter) return;
    if (grid.hidden && pair.contains(event.target) && event.code === "ArrowDown") {
      event.preventDefault();
      targets.children[event.target === pair.firstElementChild ? 0 : 2].focus();
      return;
    }
    if (targets.contains(event.target)) {
      event.preventDefault();
      if (event.code === "ArrowDown") go.focus();
      else if (event.code === "ArrowUp") pair.firstElementChild.focus();
      else {
        const step = event.code === "ArrowRight" ? 1 : -1;
        targets.children[([...targets.children].indexOf(event.target) + step + 3) % 3].focus();
      }
      return;
    }
    if (event.target.tagName === "SELECT" && ["ArrowUp", "ArrowDown"].includes(event.code)) return;
    event.preventDefault();
    const buttons = grid.hidden ? [...pair.children, el("trial-ghost"), go] : [...grid.children];
    const index = buttons.indexOf(event.target);
    const columns = grid.hidden ? 2 : getComputedStyle(grid).gridTemplateColumns.split(" ").length;
    const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: columns, ArrowUp: -columns }[event.code];
    buttons[(Math.max(0, index) + delta + buttons.length) % buttons.length].focus();
  };

  return {
    open(track, index) {
      const unlocked = availableTracks();
      tracks = cups.flatMap(c => c.courses).filter(track => unlocked.includes(track));
      course = track;
      pilot = index;
      panel.showModal();
      review();
    },
    animate(now) {
      if ((!grid.hidden && !pickingPilot) || now - lastDraw < 1000 / 30) return;
      lastDraw = now;
      const canvas = grid.hidden ? portrait : grid.children[active].querySelector("canvas");
      drawPortrait(canvas, active, (now - poseStart) / 1000, "pose");
    },
  };
}
