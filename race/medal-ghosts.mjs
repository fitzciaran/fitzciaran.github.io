import { medalReplays } from "./medal-ghost-data.mjs";
import { displayMilliseconds, medalTargets } from "./timing.mjs";

export function ghostOptions(course, personalBest, recorded) {
  const medals = medalTargets(course).map(({ name, time }, index) => ({
    id: name.toLowerCase(), label: name + " ghost",
    ghost: { ...medalReplays[course.id][index], finishMs: Math.round(time * 1000) },
  })).reverse();
  const matchesPB = recorded?.finishMs === Math.round(personalBest * 1000);
  const personal = {
    id: "personal",
    label: recorded && !matchesPB ? "Best recorded ghost" : "Personal-best ghost",
    hudLabel: matchesPB ? "PB ghost" : "Recorded ghost",
    ghost: recorded,
  };
  const next = medals.find(({ ghost }) => ghost.finishMs / 1000 < (personalBest ?? Infinity));
  return [
    { id: "auto", label: "Auto (next medal)", target: next ?? (recorded ? personal : medals.at(-1)) },
    ...medals,
    personal,
    { id: "off", label: "Off" },
  ];
}

export function resolveGhost(options, choice) {
  const option = options.find(option => option.id === choice &&
    (option.id !== "personal" || option.ghost)) ?? options[0];
  const active = option.target ?? option;
  const time = active.ghost ? " · " + displayMilliseconds(active.ghost.finishMs) : "";
  return {
    id: option.id,
    ghost: active.ghost,
    label: time && active.label + time,
    hudLabel: time && (active.hudLabel ?? active.label) + time,
  };
}
