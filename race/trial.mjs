import { pilots, drawPortrait } from "./portraits.mjs";
import { decorate, drawRoute } from "./track-select.mjs";
import { hullNames } from "./hulls.mjs";
import { displayTime, medalTargets } from "./timing.mjs";

export function createTrialMenu(el, audio, { trackSelect, availableTracks, chooseTrack, choosePilot, equipment, best, ghosts, start }) {
  const panel = el("trial");
  const targets = el("trial-targets");
  const ghost = el("trial-ghost");
  const pair = el("trial-pair");
  const go = el("trial-start");
  const back = el("trial-back");
  const portrait = el("trial-portrait");
  let course, pilot, poseStart, lastDraw;

  function markGhost() {
    for (const button of targets.children) {
      button.setAttribute("aria-pressed", button.value === ghost.value);
    }
  }
  ghost.addEventListener("change", markGhost);

  function review() {
    panel.scrollTop = 0;
    el("trial-number").textContent = decorate(el("trial-course"), course);
    el("trial-name").textContent = course.name;
    drawRoute(pair.querySelector("svg"), course, true);
    equipment.showTimes(el("trial-times"), pilot, course);
    el("trial-role").textContent = pilots[pilot].role + " · " + hullNames[equipment.get(pilot).hull];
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
    poseStart = performance.now();
    lastDraw = -Infinity;
    audio.featurePilot(pilot);
    drawPortrait(portrait, pilot, null, "pose");
    go.focus();
  }

  function close() {
    audio.featurePilot(null);
    panel.close();
  }
  back.onclick = close;
  panel.oncancel = event => { event.preventDefault(); back.click(); };
  el("trial-course").onclick = () => trackSelect.open(course, pilot, availableTracks(), item => {
    course = item;
    chooseTrack(item);
    review();
  });
  el("trial-driver").onclick = () => equipment.open(pilot, course, index => {
    pilot = index;
    choosePilot(index);
    review();
  });
  go.onclick = () => { close(); start(); };

  return {
    open(track, index) {
      course = track;
      pilot = index;
      panel.showModal();
      review();
    },
    animate(now) {
      if (now - lastDraw < 1000 / 30) return;
      lastDraw = now;
      drawPortrait(portrait, pilot, (now - poseStart) / 1000, "pose");
    },
  };
}
