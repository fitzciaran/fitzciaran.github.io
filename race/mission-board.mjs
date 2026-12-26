import { setupLabel } from "./equipment.mjs";
import { pilots } from "./portraits.mjs";
import { flightMissions, missions } from "./missions.mjs";
import { displayTime, medalFor } from "./timing.mjs";

function drawRoute(canvas, course) {
  const ctx = canvas.getContext("2d");
  const { x, y, width, height } = course.bounds;
  const scale = Math.min((canvas.width - 20) / width, (canvas.height - 12) / height);
  ctx.translate((canvas.width - width * scale) / 2 - x * scale, (canvas.height - height * scale) / 2 - y * scale);
  ctx.scale(scale, scale);
  ctx.strokeStyle = "#63838b";
  ctx.lineWidth = course.radius * 1.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  let drawing = false;
  for (const point of course.centerline) {
    if (course.gaps.some(gap => point.x > gap.start && point.x < gap.end)) {
      drawing = false;
      continue;
    }
    if (drawing) ctx.lineTo(point.x, point.y);
    else ctx.moveTo(point.x, point.y);
    drawing = true;
  }
  ctx.stroke();
  for (const zone of course.zones) {
    ctx.fillStyle = zone.polarity === "amber" ? "#db904f" : "#72c7db";
    ctx.fillRect(zone.start, 540 - 49, zone.end - zone.start, 98);
  }
  ctx.fillStyle = "#e89161";
  for (const bumper of course.bumpers) {
    ctx.beginPath();
    ctx.arc(bumper.x, bumper.y, bumper.radius + 12, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.fillStyle = "#cf99ed";
  for (const shutter of course.shutters) ctx.fillRect(shutter.x, shutter.top, shutter.width, shutter.bottom - shutter.top);
  const finish = course.gates.at(-1);
  ctx.fillStyle = "#e4fa83";
  ctx.fillRect(finish.x - 10, finish.y - course.radius, 20, course.radius * 2);
}

export function paintMissionBoard(document, records, play, setupGhostPicker, pilot) {
  const bestTime = document.getElementById("mission-set-best");
  bestTime.textContent = displayTime(records.setBest);
  const set = records.setRecord();
  document.getElementById("mission-driver").textContent = pilots[pilot].name + " · Flight set " +
    displayTime(records.setRecord(pilot).time) + (set.time ? "  /  Overall " + setupLabel(set.by) : "");
  const completed = missions.filter(course => records.read(course.id).time !== null).length;
  document.getElementById("mission-completed").textContent = completed + " / " + missions.length;
  document.getElementById("mission-medals").textContent = missions.filter(course => {
    const time = records.read(course.id).time;
    return time !== null && medalFor(time, course);
  }).length;
  document.getElementById("mission-set-count").textContent = String(flightMissions.length);

  for (const group of ["flight", "puzzle", "sprint"]) {
    const list = document.getElementById(group + "-missions");
    list.replaceChildren(...missions.filter(course => course.group === group).map(course => {
      const record = records.read(course.id);
      const medal = record.time === null ? null : medalFor(record.time, course);
      const item = document.createElement("li");
      const card = document.createElement("button");
      card.type = "button";
      card.className = "mission-card";
      const graphic = document.createElement("canvas");
      graphic.width = 300;
      graphic.height = 76;
      graphic.setAttribute("aria-hidden", "true");
      drawRoute(graphic, course);
      const name = document.createElement("strong");
      name.textContent = course.name;
      const description = document.createElement("span");
      description.textContent = course.description;
      const stats = document.createElement("span");
      stats.className = "mission-card-stats";
      const award = document.createElement("b");
      award.textContent = medal ?? (record.time === null ? "Uncleared" : "Cleared");
      award.dataset.medal = medal?.toLowerCase() ?? "";
      const pb = document.createElement("span");
      pb.textContent = "PB " + displayTime(record.time);
      stats.append(award, pb);
      const attempts = document.createElement("small");
      attempts.textContent = record.attempts + (record.attempts === 1 ? " attempt" : " attempts") +
        (record.resets === null ? "" : " · Best resets " + record.resets + " · " + setupLabel(record.resetsBy));
      card.append(graphic, name, description, stats, attempts);
      if (record.time) {
        const owner = document.createElement("small");
        owner.textContent = "Overall · " + setupLabel(record.by) + " / " + pilots[pilot].name +
          " PB " + displayTime(records.read(course.id, pilot).time);
        card.append(owner);
      }
      card.addEventListener("click", () => play(course));
      const ghost = document.createElement("div");
      ghost.className = "ghost-picker mission-ghost-picker";
      const label = document.createElement("label");
      label.className = "field-label";
      label.textContent = "Ghost";
      const picker = document.createElement("select");
      picker.id = course.id + "-ghost-select";
      label.htmlFor = picker.id;
      picker.setAttribute("aria-label", course.name + " ghost");
      const preview = document.createElement("p");
      preview.id = course.id + "-ghost-preview";
      preview.setAttribute("aria-live", "polite");
      picker.setAttribute("aria-describedby", preview.id);
      ghost.append(label, picker, preview);
      setupGhostPicker(course, picker, preview);
      item.append(card, ghost);
      return item;
    }));
  }
}
