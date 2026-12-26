import { pilots, drawPortrait } from "./portraits.mjs";
import { cups } from "./arcade.mjs";
import { statLine } from "./equipment.mjs";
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

export function createTrialMenu(el, audio, { availableTracks, chooseTrack, choosePilot, equipment, records, best, ghosts, start }) {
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

  const editor = el("trial-equipment");
  const showEquipment = equipment.bind(editor, () => {
    updateRole();
    choosePilot(pilot);
  });
  function updateRole() {
    el("trial-role").textContent = pilots[pilot].role + " · " + hullNames[equipment.get(pilot).hull];
  }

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
    editor.hidden = false;
    showEquipment(pilot, course);
    updateRole();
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
    editor.hidden = true;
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
      if (drivers) {
        const setup = equipment.get(index);
        const record = records.read(course.id, index);
        detail.className = "pilot-comparison";
        detail.textContent = item.role + " · " + hullNames[setup.hull] + "\n" + statLine(index, setup) +
          "\nPB " + displayTime(record.finish) + " · Lap " + displayTime(record.lap?.duration ?? null);
      } else {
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
