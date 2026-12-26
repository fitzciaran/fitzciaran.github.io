import { displayTime, medalTargets } from "./timing.mjs";

export function circuitTour(courses, readFinish) {
  const standings = courses.map(course => ({
    course, best: readFinish(course.id), targets: medalTargets(course),
  }));
  let completed = 0;
  const unplayed = standings.find(row => row.best == null);
  let next = unplayed ? { course: unplayed.course, ...unplayed.targets[2] } : null;
  for (const index of [2, 1, 0]) {
    for (const { course, best, targets } of standings) {
      const target = targets[index];
      if (best != null && best <= target.time) completed++;
      else next ??= { course, ...target };
    }
  }
  return { completed, total: courses.length * 3, next, standings };
}

export function paintTourBoard(body, { standings, next }, raceTarget) {
  const document = body.ownerDocument;
  body.replaceChildren(...standings.map(({ course, best, targets }) => {
    const row = document.createElement("tr");
    const name = document.createElement("th");
    name.scope = "row";
    name.textContent = course.name;
    const pb = document.createElement("small");
    pb.textContent = "PB " + displayTime(best ?? null);
    name.append(pb);
    row.append(name);
    for (const target of targets.toReversed()) {
      const button = document.createElement("button");
      button.type = "button";
      const earned = best != null && best <= target.time;
      button.dataset.earned = earned;
      button.dataset.medal = target.name.toLowerCase();
      button.textContent = displayTime(target.time);
      button.setAttribute("aria-label", [course.name, target.name, displayTime(target.time), earned && "earned"].filter(Boolean).join(", "));
      if (next?.course.id === course.id && next.name === target.name) button.setAttribute("aria-current", "step");
      button.addEventListener("click", () => raceTarget({ course, ...target }));
      row.insertCell().append(button);
    }
    return row;
  }));
}
