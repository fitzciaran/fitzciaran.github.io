import { pilots, drawPortrait } from "./portraits.mjs";

export function drawRoute(svg, course) {
  const { x, y, width, height } = course.bounds;
  svg.setAttribute("viewBox", [x, y, width, height].join(" "));
  svg.querySelector("polygon").setAttribute("points", course.centerline.map(p => p.x + "," + p.y).join(" "));
}

export function createTrialMenu(el, audio, { availableTracks, chooseTrack, choosePilot, best, ghosts, start }) {
  const panel = el("trial");
  const grid = el("trial-grid");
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

  function review() {
    grid.hidden = true;
    pair.hidden = el("trial-actions").hidden = false;
    el("trial-heading").textContent = "Time trial";
    back.textContent = "‹ Main menu";
    el("trial-number").textContent = "Circuit " + (tracks.indexOf(course) + 1) + " / " + tracks.length;
    el("trial-name").textContent = course.name;
    drawRoute(pair.querySelector("svg"), course);
    el("trial-role").textContent = pilots[pilot].role;
    el("trial-pilot").textContent = pilots[pilot].name;
    el("trial-driver").style.setProperty("--tint", pilots[pilot].color);
    el("trial-best").textContent = best(course);
    ghosts(course);
    feature(pilot);
    drawPortrait(portrait, pilot, null, "pose");
    go.focus({ preventScroll: true });
  }

  function browse(drivers) {
    audio.play("open");
    pickingPilot = drivers;
    pair.hidden = el("trial-actions").hidden = true;
    grid.hidden = false;
    back.textContent = "‹ Back";
    el("trial-heading").textContent = drivers ? "Choose pilot" : "Choose track";
    const items = drivers ? pilots : tracks;
    const selected = drivers ? pilot : tracks.indexOf(course);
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
      } else drawRoute(art, item);
      const name = document.createElement("strong");
      name.textContent = item.name;
      const detail = document.createElement("small");
      detail.textContent = drivers ? item.role : best(item);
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
    grid.children[selected].focus();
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
    if (!event.code.startsWith("Arrow")) return;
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
      tracks = availableTracks();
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
