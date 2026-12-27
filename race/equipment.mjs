import { cores, engines, setupFor, statsForPilot } from "./pilots.mjs";
import { hullNames, drawHull } from "./hulls.mjs";
import { drawPortrait, pilots } from "./portraits.mjs";
import { displayTime } from "./timing.mjs";
import { OVERDRIVE_BOOST_FACTOR } from "./circuit.mjs";

export function setupLabel(by) {
  if (!pilots[by?.pilot]) return "Setup unknown";
  const { hull, engine, core } = setupFor(by.pilot, by.setup);
  return [pilots[by.pilot].name, hullNames[hull], engines[engine], cores[core]].join(" · ");
}

export function createEquipment(el, preferences, records, audio) {
  const key = i => "slipstream-setup:" + i;
  const setups = pilots.map((_, i) => {
    try { return setupFor(i, JSON.parse(preferences(key(i)))); }
    catch { return setupFor(i); }
  });
  const get = i => setups[i];

  function showTimes(times, index, course) {
    times.replaceChildren();
    if (!course) return;
    for (const owner of [index, null]) {
      const best = records.read(course.id, owner);
      const row = document.createElement("div");
      const name = document.createElement("b");
      name.textContent = owner === null ? "Overall" : pilots[index].name;
      row.append(name);
      for (const [label, time, by] of [["Race", best.finish, best.finishBy], ["Lap", best.lap?.duration, best.lapBy]]) {
        const cell = document.createElement("span");
        cell.textContent = label + " " + displayTime(time ?? null);
        if (time) {
          const detail = document.createElement("small");
          detail.textContent = setupLabel(by);
          cell.append(detail);
        }
        row.append(cell);
      }
      times.append(row);
    }
  }

  const panel = el("hangar");
  const crew = el("crew");
  const ctx = el("hull-view").getContext("2d");
  const fields = [["hull", "Vehicle", hullNames], ["engine", "Engine", engines], ["core", "Boost core", cores]];
  let pilot, drafts, track, confirm, since, lastDraw;

  pilots.forEach(({ name, color }, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.style.setProperty("--paint", color);
    const face = document.createElement("canvas");
    face.setAttribute("aria-hidden", "true");
    drawPortrait(face, index);
    button.append(face, name);
    button.onclick = () => {
      audio.selectPilot(index);
      select(index);
    };
    button.onfocus = () => {
      if (document.body.classList.contains("menu-focus") && index !== pilot) select(index);
    };
    crew.append(button);
  });

  const parts = fields.map(([field, title, names]) => {
    const row = document.createElement("div");
    const label = document.createElement("span");
    const value = document.createElement("b");
    const count = document.createElement("small");
    label.append(title, count, value);
    function arrow(step) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = step < 0 ? "‹" : "›";
      button.setAttribute("aria-label", (step < 0 ? "Previous " : "Next ") + title.toLowerCase());
      button.onclick = () => {
        const draft = drafts[pilot];
        draft[field] = (draft[field] + step + names.length) % names.length;
        audio.play("gate");
        paint();
      };
      return button;
    }
    row.append(arrow(-1), label, arrow(1));
    el("parts").append(row);
    return () => {
      const index = drafts[pilot][field];
      value.textContent = names[index];
      count.textContent = (index + 1) + "/" + names.length;
      row.classList.toggle("changed", index !== get(pilot)[field]);
    };
  });

  function select(index) {
    if (pilot != null) drawPortrait(crew.children[pilot].firstChild, pilot);
    pilot = index;
    since = performance.now();
    lastDraw = -Infinity;
    panel.style.setProperty("--team", pilots[pilot].color);
    [...crew.children].forEach((button, i) => button.setAttribute("aria-pressed", i === pilot));
    drawPortrait(crew.children[pilot].firstChild, pilot, null, "pose");
    const best = records.read(track.id, pilot);
    el("hangar-best").textContent = track.name + "  ·  PB " + displayTime(best.finish) +
      "  /  Lap " + displayTime(best.lap?.duration ?? null);
    paint();
  }

  function drawShip(time) {
    ctx.clearRect(0, 0, 840, 520);
    ctx.save();
    ctx.translate(453, 250 + 9 * Math.sin(time * 2));
    ctx.rotate(-.27 + .04 * Math.sin(time));
    ctx.scale(14, 14);
    drawHull(ctx, drafts[pilot].hull, pilots[pilot].color, .25 * Math.sin(time), false, .65, time);
    ctx.restore();
  }

  function animate(now) {
    if (now - lastDraw < 1000 / 30) return;
    lastDraw = now;
    const time = (now - since) / 1000;
    drawShip(time);
    for (const index of pilots.keys()) {
      const selected = index === pilot;
      drawPortrait(crew.children[index].firstChild, index, selected ? time : now / 1000, selected ? "pose" : "idle");
    }
  }

  function paint() {
    parts.forEach(update => update());
    const draft = drafts[pilot];
    el("hangar-name").textContent = hullNames[draft.hull];
    el("hangar-role").textContent = pilots[pilot].name + " / " + pilots[pilot].role;
    el("hangar-baseline").textContent = "Equipped  /  " + setupLabel({ pilot, setup: get(pilot) });
    el("hangar-reset").disabled = fields.every(([key]) => draft[key] === get(pilot)[key]);
    drawShip(0);
    const base = statsForPilot(pilot, get(pilot));
    const next = statsForPilot(pilot, draft);
    el("meters").replaceChildren(...meters.map(([key, title, unit, low, high]) => {
      const read = stats => key === "overdrive" ? Math.round(stats.boostSpeed * OVERDRIVE_BOOST_FACTOR) : stats[key];
      const before = read(base), after = read(next);
      const delta = after - before;
      const row = document.createElement("div");
      const label = document.createElement("span");
      const value = document.createElement("b");
      const diff = document.createElement("em");
      const bar = document.createElement("div");
      label.textContent = title;
      value.textContent = after + " " + unit;
      diff.textContent = delta ? (delta > 0 ? "▲ +" : "▼ −") + Math.abs(delta) : "";
      row.dataset.change = delta > 0 ? "up" : delta < 0 ? "down" : "same";
      bar.className = "meter";
      const percent = n => (n - low) * 100 / (high - low) + "%";
      bar.style.setProperty("--start", percent(Math.min(before, after)));
      bar.style.setProperty("--end", percent(Math.max(before, after)));
      bar.style.setProperty("--current", percent(after));
      row.append(label, value, diff, bar);
      return row;
    }));
  }

  el("hangar-reset").onclick = () => {
    drafts[pilot] = { ...get(pilot) };
    paint();
    el("hangar-save").focus();
  };
  el("hangar-back").onclick = () => panel.close();
  el("hangar-save").onclick = () => {
    setups[pilot] = drafts[pilot];
    preferences(key(pilot), JSON.stringify(get(pilot)));
    panel.close();
    audio.play("gate");
    confirm(pilot);
  };
  function open(index, course, onConfirm) {
    drafts = setups.map(setup => ({ ...setup }));
    track = course;
    confirm = onConfirm;
    select(index);
    audio.play("open");
    panel.showModal();
    panel.scrollTop = 0;
    crew.children[pilot].focus({ preventScroll: true });
  }
  return { get, showTimes, open, animate };
}

// Fixed scales across all pilots and builds make small tuning differences visible.
const meters = [
  ["acceleration", "Acceleration", "u/s²", 450, 680],
  ["topSpeed", "Top speed", "u/s", 410, 500],
  ["boostSpeed", "Boost speed", "u/s", 500, 600],
  ["overdrive", "Boost alone", "u/s", 600, 720],
  ["boostThrust", "Boost thrust", "u/s²", 270, 510],
  ["weight", "Weight", "kg", 700, 1300],
];
