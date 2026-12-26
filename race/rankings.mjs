import { displayMilliseconds } from "./timing.mjs";
import { ghostOptions } from "./medal-ghosts.mjs";

const names = [
  "Zenith", "Vega", "Rigel", "Sol", "Altair", "Echo", "Kite", "Atlas",
  "Orion", "Luna", "Dusk", "Juno", "Flare", "Cosmo", "Aster", "Mars",
  "Io", "Ripple", "Rook", "Dash", "Scout", "Pip", "Orbit", "Comet",
];

// Round the reference driver's fastest route up to a reachable tenth.
const pole = {
  faraday: 21400, kepler: 31300, periapsis: 24600, "ion-causeway": 22900,
  "cinder-switchback": 36000, "umbra-docks": 22600, "halo-run": 32800, "eclipse-crown": 32200,
};

function field(course) {
  const [gold, silver, bronze] = course.medalTimes.map(t => Math.round(t * 1000));
  const anchors = [[0, pole[course.id] ?? gold * .995], [3, gold], [9, silver], [15, bronze], [23, bronze * 1.6]];
  return names.map((name, i) => {
    const end = anchors.findIndex(([index]) => index >= i);
    const [b, high] = anchors[end];
    const [a, low] = anchors[end - 1] ?? [-1, high];
    return { name, ms: Math.round(low + (high - low) * (i - a) / (b - a)) };
  });
}

// Use the exact milliseconds shown on the clock, with ties in the player's favour.
function classify(ms, rivals) {
  const ahead = ms == null ? [] : rivals.filter(r => r.ms < ms);
  const next = ahead.at(-1);
  return { ms, rivals, place: ms == null ? null : ahead.length + 1, next,
    gap: next ? ms - next.ms : null };
}

export function rankings(standings) {
  const rows = standings.map(({ course, best }) => ({
    course, ...classify(best == null ? null : Math.floor(best * 1000), field(course)),
  }));
  const tour = rows.filter(row => !row.course.cupId);
  const finished = tour.filter(row => row.place).length;
  const total = finished === tour.length ? tour.reduce((sum, row) => sum + row.ms, 0) : null;
  const overall = classify(total, names.map((name, i) => ({
    name, ms: tour.reduce((sum, row) => sum + row.rivals[i].ms, 0),
  })));
  // Improve where the next overall rival has the largest advantage.
  const index = Math.max(0, overall.place - 2);
  const loss = row => row.ms - row.rivals[index].ms;
  const focus = tour.find(row => !row.place) ?? tour.reduce((a, b) => loss(a) >= loss(b) ? a : b);
  return { rows, overall, finished, focus, totalCourses: tour.length };
}

export function rivalGhost(course, rival) {
  const medals = ghostOptions(course).filter(option => option.ghost);
  const distance = option => Math.abs(option.ghost.finishMs - rival.ms);
  const { ghost } = medals.reduce((a, b) => distance(a) <= distance(b) ? a : b);
  const scale = ms => Math.round(ms * rival.ms / ghost.finishMs);
  return { ...ghost, finishMs: rival.ms,
    frames: ghost.frames.map(([ms, ...pose]) => [scale(ms), ...pose]),
    checkpointTimes: ghost.checkpointTimes?.map(scale),
    jumps: ghost.jumps?.map(jump => jump.map(scale)) };
}

export function chaseLabel(rank) {
  return rank.next ? "Cut " + (rank.gap / 1000).toFixed(3) + " s for #" + (rank.place - 1) :
    rank.place ? "Pole position" : "Set a time";
}

export function paintRankings(dialog, board, selected, race) {
  const find = id => dialog.querySelector("#" + id);
  const picker = find("rank-picker");
  const { rows, overall, finished, focus } = board;
  picker.replaceChildren(new Option("Overall standings", ""), ...rows.map(row =>
    new Option((row.place ? "#" + row.place : "—") + " · " + row.course.name, row.course.id)));
  picker.value = selected ?? "";
  function render() {
    const rank = rows.find(r => r.course.id === picker.value) ?? overall;
    const row = rank === overall ? focus : rank;
    const target = row.next ?? row.rivals[row.place ? 0 : row.rivals.length - 1];
    find("rank-summary").textContent = rank.place
      ? "#" + rank.place + "   ·   " + displayMilliseconds(rank.ms) + "   ·   " + chaseLabel(rank)
      : rank === overall ? finished + " / " + board.totalCourses + " original circuits finished" : "No finish yet";
    const play = find("rank-play");
    play.textContent = row.course.name + "  ·  Race " + target.name + "  " + displayMilliseconds(target.ms);
    play.onclick = () => { dialog.close(); race(row.course, target); };
    const entries = [...rank.rivals];
    if (rank.place) entries.splice(rank.place - 1, 0, { name: "You", ms: rank.ms });
    const list = find("rank-list");
    list.replaceChildren(...entries.map((entry, i) => {
      const item = document.createElement("li");
      const you = entry.name === "You";
      item.classList.toggle("you", you);
      const line = document.createElement(rank === overall || you ? "div" : "button");
      line.textContent = entry.name;
      if (line.tagName === "BUTTON") {
        line.title = "Race " + entry.name;
        line.onclick = () => { dialog.close(); race(row.course, entry); };
      }
      const place = document.createElement("b");
      place.textContent = "#" + (i + 1);
      const time = document.createElement("span");
      time.textContent = displayMilliseconds(entry.ms);
      line.prepend(place);
      line.append(time);
      item.append(line);
      return item;
    }));
    list.scrollTop = Math.max(0, ((rank.place ?? 1) - 4) * list.firstElementChild.offsetHeight);
  }
  picker.onchange = render;
  dialog.showModal();
  render();
}
