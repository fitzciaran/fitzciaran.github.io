import { stories } from "./stories.mjs";
import { createArcadeRace, cups } from "./arcade.mjs";
import { speechCues } from "./portrait-faces.mjs";
import { pilots, drawPortrait, drawSpeakingPortrait } from "./portraits.mjs";
import { hullNames } from "./hulls.mjs";

export const IDLE_MS = 25000;
const SCENE_MS = 11500;

export function createAttract(el, renderer, selectedTrack, reduced, availableTracks) {
  const panel = el("exhibition");
  const title = el("title-screen");
  const names = pilots.map(p => p.name);
  let idleSince = performance.now();
  let sceneStart, session, previousFocus, pilot, speech;
  // Lead with the newest cup, then play each story in chapter order.
  let reel;
  const episodes = () => [...cups].reverse().filter(c => availableTracks().includes(c.courses[0])).flatMap(cup =>
    cup.courses.map((course, round) => ({ cup, course, episode: stories[cup.id][round] })));
  let index = 0;
  let suppressClick = false;
  const held = new Set();

  function stop() {
    idleSince = performance.now();
    if (!session) return;
    session = null;
    panel.hidden = true;
    title.inert = false;
    title.style.visibility = "";
    renderer.setTrack(selectedTrack());
    renderer.snap();
    previousFocus?.focus({ preventScroll: true });
  }

  function input(event) {
    idleSince = performance.now();
    if (event.type === "pointermove") return;
    if (event.type === "pointerdown" || event.type === "keydown") suppressClick = false;
    const swallowed = event.type === "click" && suppressClick;
    if (event.type === "click") suppressClick = false;
    if (!session && !swallowed && !held.has(event.code)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.type === "keydown") held.add(event.code);
    if (event.type === "keyup") held.delete(event.code);
    if (event.type === "pointerdown") suppressClick = true;
    stop();
  }
  for (const type of ["keydown", "keyup", "pointerdown", "pointermove", "click", "wheel"]) {
    window.addEventListener(type, input, { capture: true, passive: false });
  }
  window.addEventListener("blur", () => { held.clear(); stop(); });
  document.addEventListener("visibilitychange", stop);

  function startScene(now) {
    if (!session) {
      reel = episodes();
      previousFocus = document.activeElement;
      title.inert = true;
      title.style.visibility = "hidden";
      panel.hidden = false;
      el("demo-skip").focus({ preventScroll: true });
    }
    const { cup, course, episode } = reel[index++ % reel.length];
    pilot = episode[1];
    speech = speechCues(episode[2], .15);
    sceneStart = now;
    session = createArcadeRace({ start: now, cup, course, pilot, names, difficulty: 2, exhibition: true });
    renderer.setTrack(course);
    renderer.snap();
    el("demo-track").textContent = cup.name + " / " + course.name;
    el("demo-pilot").textContent = names[pilot] + "  /  " + hullNames[pilot];
    panel.style.setProperty("--accent", pilots[pilot].color);
    el("demo-line").textContent = episode[2];
    drawPortrait(el("demo-face"), pilot, null, "pose");
  }

  function frame(now, dt, onTitle, pads) {
    if (!onTitle || document.hidden || document.querySelector("dialog[open]")) {
      stop();
      return false;
    }
    if (pads.some(pad =>
      pad?.buttons.some(button => button.pressed) || pad?.axes.some(axis => Math.abs(axis) > .4))) {
      stop();
      return false;
    }
    if (!session && now - idleSince < IDLE_MS) return false;
    if (!session || now - sceneStart >= SCENE_MS) startScene(now);
    const age = (now - sceneStart) / 1000;
    el("demo-strip").hidden = age > 6.5;
    if (!reduced.matches && age <= 6.5) drawSpeakingPortrait(el("demo-face"), pilot, age, "pose", speech);
    const { player, rivals, elapsed } = session.advance(reduced.matches ? sceneStart : now, dt);
    renderer.draw(reduced.matches ? sceneStart : now, player, rivals, elapsed, dt);
    return true;
  }
  return { frame };
}
