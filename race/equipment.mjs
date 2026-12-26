import { cores, engines, setupFor, statsForPilot } from "./pilots.mjs";
import { hullNames, drawHull } from "./hulls.mjs";
import { pilots } from "./portraits.mjs";
import { displayTime } from "./timing.mjs";
import { OVERDRIVE_BOOST_FACTOR } from "./circuit.mjs";

export function setupLabel(by) {
  if (!pilots[by?.pilot]) return "Setup unknown";
  const { hull, engine, core } = setupFor(by.pilot, by.setup);
  return [pilots[by.pilot].name, hullNames[hull], engines[engine], cores[core]].join(" · ");
}

export function statLine(pilot, setup) {
  const s = statsForPilot(pilot, setup);
  return "Accel " + s.acceleration + " · Speed " + s.topSpeed + "\nBoost " + s.boostSpeed +
    " · Thrust " + s.boostThrust + "\n" + s.weight + " kg";
}

export function createEquipment(preferences, records) {
  const key = i => "slipstream-setup:" + i;
  const setups = pilots.map((_, i) => {
    try { return setupFor(i, JSON.parse(preferences(key(i)))); }
    catch { return setupFor(i); }
  });
  const get = i => setups[i];

  function bind(panel, onChange) {
    let pilot, track;
    const controls = document.createElement("div");
    controls.className = "parts";
    const canvas = document.createElement("canvas");
    canvas.width = 160;
    canvas.height = 100;
    canvas.setAttribute("aria-hidden", "true");
    controls.append(canvas);
    const fields = [["hull", "Vehicle", hullNames], ["engine", "Engine", engines], ["core", "Boost core", cores]];
    const selects = fields.map(([field, title, names]) => {
      const label = document.createElement("label");
      label.textContent = title;
      const select = document.createElement("select");
      select.replaceChildren(...names.map(name => new Option(name)));
      select.onchange = () => {
        setups[pilot] = { ...get(pilot), [field]: select.selectedIndex };
        preferences(key(pilot), JSON.stringify(get(pilot)));
        show(pilot, track);
        onChange(pilot);
      };
      label.append(select);
      controls.append(label);
      return select;
    });
    const stats = document.createElement("dl");
    stats.className = "tune-stats";
    stats.setAttribute("aria-live", "polite");
    const times = document.createElement("div");
    times.className = "tune-times";
    panel.append(controls, stats, times);

    function show(index, course) {
      pilot = index;
      track = course;
      const setup = get(index);
      panel.style.setProperty("--team", pilots[index].color);
      selects.forEach((select, i) => select.selectedIndex = setup[fields[i][0]]);
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, 160, 100);
      ctx.save();
      ctx.translate(76, 50);
      ctx.scale(3, 3);
      drawHull(ctx, setup.hull, pilots[index].color, 0, false, 0, 0);
      ctx.restore();
      const s = statsForPilot(index, setup);
      stats.replaceChildren(...[
        ["Accel", s.acceleration, "u/s²"], ["Top speed", s.topSpeed, "u/s"],
        ["Boost", s.boostSpeed, "u/s"], ["Boost alone", Math.round(s.boostSpeed * OVERDRIVE_BOOST_FACTOR), "u/s"],
        ["Boost thrust", s.boostThrust, "u/s²"], ["Weight", s.weight, "kg"],
      ].map(([label, value, unit]) => {
        const cell = document.createElement("div");
        const dt = document.createElement("dt");
        const dd = document.createElement("dd");
        dt.textContent = label;
        dd.textContent = value + " " + unit;
        cell.append(dt, dd);
        return cell;
      }));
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
    return show;
  }
  return { get, bind };
}
