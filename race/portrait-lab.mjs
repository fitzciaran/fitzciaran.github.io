import { pilots } from "./portraits.mjs";
import { loadCels, cels } from "./portrait-cels.mjs";
import { pixels } from "./portrait-pixels.mjs";
import { vinyl } from "./portrait-vinyl.mjs";

const styles = [
  { title: "Trackside", description: "Painted cels, camera moves and track lights", render: cels },
  { title: "Pocket GP", description: "64 × 48 sprites, stepped at 10 fps", render: pixels },
  { title: "Vinyl", description: "Floating miniatures with soft shading", render: vinyl },
];
const modes = ["pose", "idle", "boost", "scrape", "wreck"];
const labels = { cycle: "Race loop", pose: "Pose", idle: "Idle", boost: "Boost", scrape: "Scrape", wreck: "Wreck" };
const files = Object.fromEntries([...modes, "idle-face", "pose-face"].map((mode) => [mode, "../images/pilots-" + mode + ".webp"]));
const order = [0, 3, 2, 1, 4, 5];
const durations = { pose: 3.4, idle: 2.4, boost: 2.2, scrape: 1.2, wreck: 2.2 };
durations.cycle = modes.reduce((total, m) => total + durations[m], 0);
const $ = (id) => document.getElementById(id);
const dialog = $("detail");
const range = $("frame");
let playing = !matchMedia("(prefers-reduced-motion: reduce)").matches;
let selected = 0,
  mode = playing ? "cycle" : "pose",
  elapsed = 0.42;
let cards = [],
  inspected = null,
  last = 0;
const cinema = $("big");

function make(tag, parent, text) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  parent.append(node);
  return node;
}

function paint(canvas, style, index, state, time) {
  const ctx = canvas.getContext("2d");
  ctx.save();
  ctx.setTransform(canvas.width / 168, 0, 0, canvas.height / 126, 0, 0);
  style.render(ctx, index, time, state);
  ctx.restore();
}

function clock() {
  let time = elapsed;
  if (mode === "cycle") {
    for (const state of modes) {
      if (time < durations[state] || state === modes.at(-1)) return { time, state };
      time -= durations[state];
    }
  }
  return { time, state: mode };
}

function update() {
  const { state, time } = clock();
  for (const entry of inspected ? [inspected] : cards) {
    const { style, index, canvas } = entry;
    const frame = style.render === pixels ? Math.floor(time * 10) : time;
    if (!inspected && entry.frame === frame && entry.state === state) continue;
    paint(inspected ? cinema : canvas, style, index, state, time);
    if (!inspected) Object.assign(entry, { frame, state });
  }
  if (inspected)
    $("caption").textContent = pilots[inspected.index].name + " / " + inspected.style.title + " / " + labels[state];
  for (const button of $("modes").children) button.classList.toggle("active", button.value === state);
  range.value = elapsed;
  $("clock").textContent = elapsed.toFixed(2) + " s";
}

function playback(value) {
  playing = value;
  last = 0;
  $("play").textContent = playing ? "Ⅱ" : "▶";
  $("play").setAttribute("aria-label", playing ? "Pause" : "Play");
  $("toggle").textContent = playing ? "Ⅱ  Pause" : "▶  Play";
}

function setMode(state, offset = 0) {
  mode = state;
  elapsed = offset;
  range.max = durations[mode];
  for (const button of $("modes").children) button.setAttribute("aria-pressed", button.value === mode);
  update();
}

function inspect(card) {
  inspected = card;
  cinema.classList.toggle("pixel", card.style.render === pixels);
  update();
  dialog.showModal();
}

function choose(id) {
  selected = id;
  for (const button of $("roster").children) button.setAttribute("aria-pressed", Number(button.value) === id);
  $("grid").replaceChildren();
  cards = [];
  for (const index of id < 0 ? order : [id]) {
    const pilot = pilots[index];
    if (id < 0) make("h3", $("grid"), pilot.name).style.setProperty("--accent", pilot.color);
    const row = make("div", $("grid"));
    row.className = "columns";
    for (const style of styles) {
      const button = make("button", row);
      button.className = "tile";
      button.setAttribute("aria-label", "Inspect " + pilot.name + " · " + style.title);
      make("span", button, style.title);
      const canvas = make("canvas", button);
      const pixel = style.render === pixels;
      canvas.width = pixel ? 64 : id < 0 ? 432 : 576;
      canvas.height = canvas.width * 0.75;
      canvas.classList.toggle("pixel", pixel);
      const card = { style, index, canvas };
      cards.push(card);
      button.onclick = () => inspect(card);
    }
  }
  update();
}

function tick(now) {
  if (playing && now - last >= 1000 / 30 - 1) {
    if (last) elapsed = (elapsed + Math.min(0.1, (now - last) / 1000)) % durations[mode];
    last = now;
    update();
  }
  requestAnimationFrame(tick);
}

function setup() {
  for (const index of order) {
    const pilot = pilots[index],
      button = make("button", $("roster"));
    button.value = index;
    const icon = make("canvas", button);
    icon.width = 160;
    icon.height = 120;
    paint(icon, styles[0], index, "idle", 0);
    make("small", make("span", button, pilot.name), pilot.role);
    button.onclick = () => choose(index);
  }
  const all = make("button", $("roster"), "All six");
  all.id = "all";
  all.value = -1;
  all.onclick = () => choose(-1);
  styles.forEach(({ title, description }, i) => {
    const col = make("div", $("styles"));
    const heading = make("h2", col);
    make("b", heading, "0" + (i + 1));
    heading.append(title);
    make("p", col, description);
  });
  for (const [state, label] of Object.entries(labels)) {
    const button = make("button", $("modes"), label);
    button.value = state;
    button.onclick = () => setMode(state, playing ? 0 : 0.45);
  }
  $("play").onclick = $("toggle").onclick = () => playback(!playing);
  range.oninput = () => {
    playback(false);
    elapsed = Number(range.value);
    update();
  };
  for (const id of ["large", "hud"])
    $(id).onclick = () => {
      document.body.classList.toggle("compact", id === "hud");
      $("large").setAttribute("aria-pressed", id === "large");
      $("hud").setAttribute("aria-pressed", id === "hud");
    };
  $("save").onclick = () => {
    const a = document.createElement("a");
    a.download =
      [pilots[inspected.index].name, inspected.style.title, clock().state]
        .join("-")
        .replaceAll(" ", "-")
        .toLowerCase() + ".png";
    a.href = cinema.toDataURL();
    a.click();
  };
  $("close").onclick = () => dialog.close();
  dialog.onclose = () => {
    inspected = null;
    update();
  };
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target === range) return;
    if (event.code === "Space" && !event.repeat && event.target.tagName !== "BUTTON") {
      event.preventDefault();
      playback(!playing);
    }
    if (!inspected && ["ArrowRight", "ArrowLeft"].includes(event.key)) {
      event.preventDefault();
      const direction = event.key === "ArrowRight" ? 1 : -1;
      choose(order[(Math.max(0, order.indexOf(selected)) + order.length + direction) % order.length]);
    }
  });
  $("controls").hidden = false;
  $("status").hidden = true;
  $("stage").hidden = false;
  setMode(mode, elapsed);
  choose(selected);
  playback(playing);
  requestAnimationFrame(tick);
}
loadCels(files)
  .then(setup)
  .catch((error) => {
    $("status").textContent = "The portrait sheets could not load. Check the image files and reload.";
    console.error(error);
  });
